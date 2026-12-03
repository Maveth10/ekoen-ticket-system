import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const DEV_NOTES_CACHE_KEY = 'CACHE_DEV_NOTES_V1'

const nowStampStr = () => {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const sortNotesList = (arr = []) =>
  [...arr].sort((a, b) => {
    const pinA = Boolean(a.is_pinned)
    const pinB = Boolean(b.is_pinned)
    if (pinA !== pinB) return pinA ? -1 : 1
    return String(b.updated_at || '').localeCompare(String(a.updated_at || ''))
  })

export const useDevNotesStore = defineStore('devNotes', () => {
  const auth = useAuthStore()
  const notes = ref([])
  const isLoading = ref(false)
  const hasLoaded = ref(false)

  let inflightPromise = null
  let activeWrites = 0

  const isGasEnv = () => typeof google !== 'undefined' && Boolean(google.script?.run)

  const runGas = (fnName, ...args) =>
    new Promise((resolve, reject) => {
      if (!isGasEnv()) {
        resolve({ success: true, __localOnly: true })
        return
      }
      google.script.run
        .withSuccessHandler((raw) => {
          try {
            const parsed = typeof raw === 'string' ? JSON.parse(raw) : (raw || { success: false })
            if (parsed && parsed.success === false) {
              reject(new Error(parsed.error || 'Błąd operacji sys_dev_notes'))
              return
            }
            resolve(parsed)
          } catch (e) {
            reject(e)
          }
        })
        .withFailureHandler(err => reject(err))
        [fnName](...args)
    })

  const persistCache = () => {
    if (!auth.isDev) return
    try {
      localStorage.setItem(DEV_NOTES_CACHE_KEY, JSON.stringify(notes.value))
    } catch (_) {}
  }

  const hydrateFromCache = () => {
    if (!auth.isDev) {
      notes.value = []
      return false
    }
    if (notes.value.length > 0) return true
    try {
      const raw = localStorage.getItem(DEV_NOTES_CACHE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        notes.value = sortNotesList(parsed)
        return notes.value.length > 0
      }
    } catch (_) {}
    return false
  }

  const notesByEntityMap = computed(() => {
    const map = new Map()
    if (!auth.isDev) return map
    notes.value.forEach((n) => {
      const key = String(n.entity_key || 'GLOBAL')
      if (!map.has(key)) map.set(key, [])
      map.get(key).push(n)
    })
    return map
  })

  const getNotesForKey = (entityKey) =>
    notesByEntityMap.value.get(String(entityKey || 'GLOBAL')) || []

  const fetchDevNotes = async (silent = true) => {
    if (!auth.isDev) {
      notes.value = []
      return
    }
    const hadCache = hydrateFromCache()
    if (silent && activeWrites > 0) return
    if (inflightPromise) return inflightPromise

    if (!silent && !hadCache) isLoading.value = true

    inflightPromise = (async () => {
      try {
        const res = await runGas('getDevNotesData')
        if (res && !res.__localOnly && Array.isArray(res.notes) && activeWrites === 0) {
          notes.value = sortNotesList(res.notes)
          hasLoaded.value = true
          persistCache()
        }
      } catch (err) {
        console.warn('[useDevNotesStore] Błąd pobierania notatek DEV:', err)
      } finally {
        isLoading.value = false
        inflightPromise = null
      }
    })()

    return inflightPromise
  }

  const saveNote = async (payload) => {
    if (!auth.isDev) return { success: false, error: 'Brak uprawnień DEV.' }
    const cleanContent = String(payload?.content || '').trim()
    if (!cleanContent) return { success: false, error: 'Wpisz treść notatki.' }

    const now = nowStampStr()
    const isEdit = Boolean(payload.id)
    const noteId = payload.id || `DN_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const prevList = JSON.parse(JSON.stringify(notes.value))
    const existing = notes.value.find(n => n.id === noteId)

    const optimistic = {
      id: noteId,
      entity_type: String(payload.entity_type || existing?.entity_type || 'GLOBAL').toUpperCase(),
      entity_key: String(payload.entity_key || existing?.entity_key || 'GLOBAL'),
      entity_label: String(payload.entity_label || existing?.entity_label || 'Ogólny Brudnopis DEV'),
      tag: String(payload.tag || existing?.tag || 'INFO').toUpperCase(),
      content: cleanContent,
      is_pinned: payload.is_pinned !== undefined ? Boolean(payload.is_pinned) : Boolean(existing?.is_pinned),
      author: formatAccountName(auth.user?.email || auth.user?.username) || 'DEV',
      created_at: existing?.created_at || now,
      updated_at: now
    }

    if (isEdit && existing) {
      notes.value = sortNotesList(notes.value.map(n => (n.id === noteId ? optimistic : n)))
    } else {
      notes.value = sortNotesList([optimistic, ...notes.value])
    }
    persistCache()

    if (!isGasEnv()) return { success: true, note: optimistic }

    activeWrites++
    enqueueSyncTask('dev_notes', async () => {
      const res = await runGas('saveDevNoteRecord', optimistic)
      if (res?.note) {
        notes.value = sortNotesList(notes.value.map(n => (n.id === noteId ? res.note : n)))
        persistCache()
      }
      return res
    }, {
      onRollback: () => {
        notes.value = prevList
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true, note: optimistic }
  }

  const togglePinNote = (noteObj) => {
    if (!noteObj || !auth.isDev) return
    return saveNote({
      ...noteObj,
      is_pinned: !noteObj.is_pinned
    })
  }

  const deleteNote = async (noteId) => {
    if (!auth.isDev || !noteId) return
    const prevList = JSON.parse(JSON.stringify(notes.value))
    notes.value = notes.value.filter(n => n.id !== noteId)
    persistCache()

    if (!isGasEnv()) return

    activeWrites++
    enqueueSyncTask('dev_notes', () => runGas('deleteDevNoteRecord', noteId), {
      onRollback: () => {
        notes.value = prevList
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const resetMemory = () => {
    notes.value = []
    hasLoaded.value = false
  }

  return {
    notes,
    isLoading,
    hasLoaded,
    notesByEntityMap,
    getNotesForKey,
    hydrateFromCache,
    fetchDevNotes,
    saveNote,
    togglePinNote,
    deleteNote,
    resetMemory
  }
})