import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useTicketsStore } from './useTicketsStore'
import { useTechniciansStore } from './useTechniciansStore'
import { idbGetCache, idbSetCache } from '../composables/storageShield'
import { enqueueSyncTask } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const HOTLINE_IDB_KEY = 'CACHE_HOTLINE_FORUM_V1'
const READ_MAP_PREFIX = 'EKOEN_HOTLINE_SEEN_V1_'

const isGasEnv = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGas = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (!isGasEnv() || typeof google.script.run[fnName] !== 'function') {
      resolve({ __offlineMock: true, success: true })
      return
    }
    google.script.run
      .withSuccessHandler(raw => {
        const parsed = typeof raw === 'string'
          ? (() => { try { return JSON.parse(raw) } catch (_) { return { success: false, error: raw } } })()
          : (raw || {})
        if (parsed && parsed.success === false) {
          reject(new Error(parsed.error || parsed.message || `Błąd serwera (${fnName})`))
          return
        }
        resolve(parsed)
      })
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

export const useHotlineStore = defineStore('hotline', () => {
  const threads = ref([])
  const mergeCandidates = ref([])
  const isLoading = ref(false)
  const activeThreadId = ref('')
  const activeFilterTab = ref('ALL')
  const searchQuery = ref('')
  const deptFilter = ref('ALL')
  const returnContext = ref(null)
  const seenTimestampsMap = ref({})

  let activeWrites = 0

  const getReadStorageKey = () => {
    const auth = useAuthStore()
    const mail = String(auth.user?.email || 'guest').toLowerCase().trim()
    const dept = String(auth.userDepartment || 'SERWIS').toUpperCase()
    return `${READ_MAP_PREFIX}${dept}_${mail}`
  }

  const loadSeenMap = () => {
    try {
      seenTimestampsMap.value = JSON.parse(localStorage.getItem(getReadStorageKey()) || '{}') || {}
    } catch (_) {
      seenTimestampsMap.value = {}
    }
  }

  const markThreadSeen = (threadObjOrId) => {
    const th = typeof threadObjOrId === 'object'
      ? threadObjOrId
      : threads.value.find(x => x.id === threadObjOrId || x.zgl_number === threadObjOrId)
    if (!th?.id) return
    loadSeenMap()
    const stamp = th.last_activity_at || new Date().toISOString()
    seenTimestampsMap.value = {
      ...seenTimestampsMap.value,
      [th.id]: new Date(stamp).getTime() || Date.now(),
      [`seen_${th.id}`]: Date.now()
    }
    try {
      localStorage.setItem(getReadStorageKey(), JSON.stringify(seenTimestampsMap.value))
    } catch (_) {}
  }

  // Rozwiązuje pełny podpis zalogowanego autora (Imię i Nazwisko technika z Kadr lub z konta + Rola + Dział)
  const resolveMySignature = () => {
    const auth = useAuthStore()
    const techStore = useTechniciansStore()
    const email = String(auth.user?.email || auth.user?.username || '').trim().toLowerCase()
    let fullName = formatAccountName(email)

    const matchedTech = (techStore.technicians || []).find(t => {
      if (t?.email && String(t.email).toLowerCase().trim() === email) return true
      return Boolean(t?.name && String(t.name).toLowerCase().trim() === fullName.toLowerCase().trim())
    })
    if (matchedTech?.name) fullName = matchedTech.name

    return {
      email,
      name: fullName || email || 'Użytkownik',
      roleLabel: auth.activeRoleDef?.label || auth.userRole || 'Pracownik',
      deptKey: auth.userDepartment || 'SERWIS',
      deptLabel: auth.activeDepartmentDef?.name || auth.userDepartment || 'SERWIS'
    }
  }

  const isThreadClosed = (th) => {
    const vs = String(th?.verification_status || '').toUpperCase()
    if (vs === 'REJECTED' || vs === 'MERGED' || vs === 'RESOLVED_DEPT') return true
    const stLow = `${th?.status || ''} ${th?.ticket_status || ''}`.toLowerCase()
    return stLow.includes('zakończ') || stLow.includes('zamknięt') || stLow.includes('rozliczone') || stLow.includes('odrzucon') || stLow.includes('podpięto')
  }

  // Sprawdza, czy wątek przekazany na dział aktualnego użytkownika ma nieodczytane przekazanie lub nowy wpis
  const isThreadUnreadForMyDept = (th) => {
    const auth = useAuthStore()
    if (!th || !auth.user || auth.isClientPortalRole) return false
    if (isThreadClosed(th)) return false

    const myDept = auth.userDepartment || 'SERWIS'
    const myMail = String(auth.user.email || '').toLowerCase()
    const vs = String(th.verification_status || '').toUpperCase()

    // 1. Dla Koordynatora Infolinii: każde nowe zgłoszenie z Call Center w HOTLINE_TRIAGE świeci plakietką
    if (auth.can('hotline', 'dispatch') || auth.can('tickets', 'hotlineTriage')) {
      if (vs === 'HOTLINE_TRIAGE') return true
    }

    // 2. Dla Call Center: zwroty o uzupełnienie świecą plakietką
    if (myDept === 'INFOLINIA' && !auth.can('hotline', 'dispatch')) {
      if (vs === 'HOTLINE_INFO_REQ') return true
    }

    // 3. Dla wszystkich innych działów (Serwis, Handlowy, Księgowość itd.): plakietka gdy przekazano na ich dział!
    if (String(th.target_department || '').toUpperCase() !== myDept) return false
    if (vs === 'HOTLINE_TRIAGE' || vs === 'HOTLINE_INFO_REQ') return false

    const seenAt = Number(seenTimestampsMap.value[`seen_${th.id}`] || 0)
    const lastPost = th.posts?.length ? th.posts[th.posts.length - 1] : null
    if (lastPost && String(lastPost.author_email || '').toLowerCase() === myMail && seenAt > 0) {
      return false
    }

    const actTs = new Date(th.last_activity_at || th.dispatched_at || th.created_at || 0).getTime() || 0
    if (!seenAt) return true
    return actTs > seenAt
  }

  // Liczba wątków wyświetlana na plakietce (Sidebar / Bento / Mobile Dock) dla aktualnego działu
  const deptBadgeCount = computed(() => {
    loadSeenMap()
    return threads.value.filter(th => isThreadUnreadForMyDept(th)).length
  })

  const activeThread = computed(() => {
    if (!activeThreadId.value) return null
    const needle = String(activeThreadId.value).replace(/^#/, '').trim().toLowerCase()
    return threads.value.find(t =>
      String(t.id).toLowerCase() === needle ||
      String(t.zgl_number || '').toLowerCase() === needle ||
      String(t.ticket_number || '').toLowerCase() === needle ||
      String(t.work_order_number || '').toLowerCase() === needle
    ) || null
  })

  const hydrateFromCache = async () => {
    try {
      const cached = await idbGetCache(HOTLINE_IDB_KEY)
      if (cached && Array.isArray(cached.threads) && cached.threads.length > 0) {
        threads.value = cached.threads
        if (Array.isArray(cached.mergeCandidates)) mergeCandidates.value = cached.mergeCandidates
        return true
      }
    } catch (_) {}
    return false
  }

  const persistCache = () => {
    idbSetCache(HOTLINE_IDB_KEY, {
      threads: threads.value,
      mergeCandidates: mergeCandidates.value
    })
  }

  const fetchForumData = async (silent = false) => {
    loadSeenMap()
    if (threads.value.length === 0) {
      const hadCache = await hydrateFromCache()
      if (!hadCache && !silent) isLoading.value = true
    }

    if (silent && activeWrites > 0) return

    try {
      const res = await runGas('getHotlineForumData')
      if (res?.__offlineMock) {
        isLoading.value = false
        return
      }
      if (activeWrites === 0 && Array.isArray(res?.threads)) {
        threads.value = res.threads
        mergeCandidates.value = Array.isArray(res.mergeCandidates) ? res.mergeCandidates : []
        persistCache()
      }
    } catch (err) {
      console.error('[useHotlineStore] Błąd pobierania wątków Infolinii:', err)
    } finally {
      isLoading.value = false
    }
  }

  const getSimulatedRoleParam = () => {
    const auth = useAuthStore()
    return auth.isSimulatingRole ? auth.userRole : ''
  }

  // Dodaje podpisany wpis w 0 ms (Technik / Infolinia / Koordynator / Inny dział)
  const addPostOptimistic = async ({ threadId, message, attachment = null }) => {
    const idx = threads.value.findIndex(t => t.id === threadId || t.zgl_number === threadId)
    if (idx === -1) throw new Error('Nie znaleziono wątku.')

    const targetUuid = threads.value[idx].id
    const sig = resolveMySignature()
    const nowIso = new Date().toISOString()
    const tempPost = {
      id: `tmp_hp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      thread_id: targetUuid,
      zgl_number: threads.value[idx].zgl_number,
      author_email: sig.email,
      author_name: sig.name,
      author_role: sig.roleLabel,
      author_dept: sig.deptKey,
      post_type: 'COMMENT',
      message: String(message || '').trim(),
      attachment_url: attachment?.preview || attachment?.data || '',
      attachment_name: attachment?.name || '',
      created_at: nowIso,
      isPending: true
    }

    threads.value[idx].posts = [...(threads.value[idx].posts || []), tempPost]
    threads.value[idx].last_activity_at = nowIso
    markThreadSeen(threads.value[idx])
    persistCache()

    const simRole = getSimulatedRoleParam()
    activeWrites++
    try {
      const res = await enqueueSyncTask('hotline', () =>
        runGas('addHotlineForumPost', {
          threadId: targetUuid,
          zglNumber: threads.value[idx]?.zgl_number || '',
          message: tempPost.message,
          simulatedRole: simRole,
          attachment: attachment ? { name: attachment.name, mimeType: attachment.mimeType, data: attachment.data } : null
        }),
      {
        onRollback: () => {
          const rIdx = threads.value.findIndex(t => t.id === targetUuid)
          if (rIdx > -1) {
            threads.value[rIdx].posts = (threads.value[rIdx].posts || []).filter(p => p.id !== tempPost.id)
          }
        }
      })

      if (res?.post) {
        const hitIdx = threads.value.findIndex(t => t.id === targetUuid)
        if (hitIdx > -1) {
          threads.value[hitIdx].posts = (threads.value[hitIdx].posts || []).map(p =>
            p.id === tempPost.id ? res.post : p
          )
          persistCache()
        }
      }
      return res
    } finally {
      activeWrites = Math.max(0, activeWrites - 1)
    }
  }

  // Przekazanie wątku jednym kliknięciem z dropdownu na wybrany dział
  const dispatchThreadToDepartment = async ({ threadId, targetDepartment, note = '', overrides = {} }) => {
    const auth = useAuthStore()
    const ticketsStore = useTicketsStore()
    const idx = threads.value.findIndex(t => t.id === threadId)
    if (idx === -1) throw new Error('Nie znaleziono wątku.')

    const backup = JSON.parse(JSON.stringify(threads.value[idx]))
    const sig = resolveMySignature()
    const cleanDept = String(targetDepartment || 'SERWIS').toUpperCase()
    const deptName = cleanDept === 'INFOLINIA'
      ? 'Infolinia / Call Center'
      : (auth.departmentsMap?.[cleanDept]?.name || cleanDept)
    const nowIso = new Date().toISOString()
    const nowShort = nowIso.slice(0, 16).replace('T', ' ')

    const sysPost = {
      id: `tmp_disp_${Date.now()}`,
      thread_id: threadId,
      zgl_number: threads.value[idx].zgl_number,
      author_email: sig.email,
      author_name: sig.name,
      author_role: sig.roleLabel,
      author_dept: sig.deptKey,
      post_type: 'SYSTEM_DISPATCH',
      message: `Przekazano wątek na dział: ${deptName}${note ? '\nUwaga: ' + note : ''}`,
      attachment_url: '',
      attachment_name: '',
      created_at: nowIso
    }

    const nextVerStat = cleanDept === 'INFOLINIA' ? 'HOTLINE_INFO_REQ' : 'PENDING'

    Object.assign(threads.value[idx], overrides, {
      ...(overrides.qp_id !== undefined ? { qp: overrides.qp_id } : {}),
      target_department: cleanDept,
      verification_status: nextVerStat,
      verification_note: note,
      status: cleanDept === 'INFOLINIA' ? 'DO_UZUPELNIENIA_CC' : 'DO_WERYFIKACJI',
      ticket_status: cleanDept === 'INFOLINIA' ? 'Do uzupełnienia (CC)' : 'Do weryfikacji',
      dispatched_at: nowIso,
      last_activity_at: nowIso,
      posts: [...(threads.value[idx].posts || []), sysPost],
      lifecycle: [
        ...(threads.value[idx].lifecycle || []),
        {
          stage: 'DISPATCHED',
          phase: 'ZGL',
          title: `Przekazano na dział: ${deptName}`,
          desc: [note, `Wykonał(a): ${sig.name}`].filter(Boolean).join(' • '),
          at: nowShort
        }
      ]
    })
    persistCache()

    const simRole = getSimulatedRoleParam()
    activeWrites++
    try {
      const res = await runGas('dispatchHotlineThread', {
        threadId,
        targetDepartment: cleanDept,
        note,
        overrides,
        simulatedRole: simRole
      })
      ticketsStore.fetchTicketsData?.(true)
      return res
    } catch (err) {
      threads.value.splice(idx, 1, backup)
      persistCache()
      throw err
    } finally {
      activeWrites = Math.max(0, activeWrites - 1)
    }
  }

  // Podpięcie zgłoszenia pod inne istniejące zgłoszenie ZGL lub zlecenie QP-XXX-001
  const mergeThreadIntoAnother = async ({ sourceThreadId, targetCodeOrId, note = '' }) => {
    const ticketsStore = useTicketsStore()
    const idx = threads.value.findIndex(t => t.id === sourceThreadId)
    if (idx === -1) throw new Error('Nie znaleziono wątku źródłowego.')

    const backup = JSON.parse(JSON.stringify(threads.value[idx]))
    const sig = resolveMySignature()
    const cleanTargetCode = String(targetCodeOrId || '').replace(/^#/, '').trim().toUpperCase()
    const nowIso = new Date().toISOString()
    const nowShort = nowIso.slice(0, 16).replace('T', ' ')

    threads.value[idx] = {
      ...threads.value[idx],
      verification_status: 'MERGED',
      status: 'PODPIETE',
      ticket_status: `Podpięto do #${cleanTargetCode}`,
      merged_into_code: cleanTargetCode,
      last_activity_at: nowIso,
      posts: [
        ...(threads.value[idx].posts || []),
        {
          id: `tmp_mrg_${Date.now()}`,
          thread_id: sourceThreadId,
          zgl_number: threads.value[idx].zgl_number,
          author_email: sig.email,
          author_name: sig.name,
          author_role: sig.roleLabel,
          author_dept: sig.deptKey,
          post_type: 'SYSTEM_MERGE',
          message: `Podpięto ten wątek pod istniejące zgłoszenie / zlecenie #${cleanTargetCode}${note ? '\nUwaga: ' + note : ''}`,
          created_at: nowIso
        }
      ],
      lifecycle: [
        ...(threads.value[idx].lifecycle || []),
        {
          stage: 'MERGED',
          phase: 'ZGL',
          title: `Podpięto pod #${cleanTargetCode}`,
          desc: [note, `Wykonał(a): ${sig.name}`].filter(Boolean).join(' • '),
          at: nowShort
        }
      ]
    }
    persistCache()

    const simRole = getSimulatedRoleParam()
    activeWrites++
    try {
      const res = await runGas('mergeHotlineThread', {
        sourceThreadId,
        targetCodeOrId: cleanTargetCode,
        note,
        simulatedRole: simRole
      })
      await fetchForumData(true)
      ticketsStore.fetchTicketsData?.(true)
      return res
    } catch (err) {
      threads.value.splice(idx, 1, backup)
      persistCache()
      throw err
    } finally {
      activeWrites = Math.max(0, activeWrites - 1)
    }
  }

  // Zamknięcie wątku obsłużonego przez dział docelowy
  const resolveDepartmentThread = async ({ threadId, note = '' }) => {
    const idx = threads.value.findIndex(t => t.id === threadId)
    if (idx === -1) return
    const backup = JSON.parse(JSON.stringify(threads.value[idx]))
    const sig = resolveMySignature()
    const nowIso = new Date().toISOString()
    const nowShort = nowIso.slice(0, 16).replace('T', ' ')

    threads.value[idx] = {
      ...threads.value[idx],
      verification_status: 'RESOLVED_DEPT',
      status: 'ZAKONCZONE',
      ticket_status: 'Obsłużone w dziale',
      verification_note: note,
      last_activity_at: nowIso,
      posts: [
        ...(threads.value[idx].posts || []),
        {
          id: `tmp_res_${Date.now()}`,
          thread_id: threadId,
          zgl_number: threads.value[idx].zgl_number,
          author_email: sig.email,
          author_name: sig.name,
          author_role: sig.roleLabel,
          author_dept: sig.deptKey,
          post_type: 'SYSTEM_STATUS',
          message: `Oznaczono wątek jako obsłużony i zamknięty: ${note || 'Zrealizowano.'}`,
          created_at: nowIso
        }
      ],
      lifecycle: [
        ...(threads.value[idx].lifecycle || []),
        {
          stage: 'RESOLVED_DEPT',
          phase: 'ORDER',
          title: 'Wątek obsłużony i zamknięty',
          desc: [note, `Wykonał(a): ${sig.name}`].filter(Boolean).join(' • '),
          at: nowShort
        }
      ]
    }
    markThreadSeen(threads.value[idx])
    persistCache()

    const simRole = getSimulatedRoleParam()
    activeWrites++
    try {
      return await runGas('resolveHotlineDeptThread', { threadId, note, simulatedRole: simRole })
    } catch (err) {
      threads.value.splice(idx, 1, backup)
      persistCache()
      throw err
    } finally {
      activeWrites = Math.max(0, activeWrites - 1)
    }
  }

  // Bezpośredni skok do wątku po kliknięciu numeru zgłoszenia #ZGL w Serwisie
  const openThreadFromExternal = ({ codeOrId, fromView = 'tickets', returnModule = '', returnLabel = 'Zleceń Serwisu' }) => {
    const clean = String(codeOrId || '').replace(/^#/, '').trim()
    if (!clean) return
    activeThreadId.value = clean
    returnContext.value = { fromView, returnModule, returnLabel, ts: Date.now() }
    window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'hotline' }))
  }

  return {
    threads,
    mergeCandidates,
    isLoading,
    activeThreadId,
    activeThread,
    activeFilterTab,
    searchQuery,
    deptFilter,
    returnContext,
    deptBadgeCount,
    resolveMySignature,
    isThreadClosed,
    isThreadUnreadForMyDept,
    markThreadSeen,
    fetchForumData,
    addPostOptimistic,
    dispatchThreadToDepartment,
    mergeThreadIntoAnother,
    resolveDepartmentThread,
    openThreadFromExternal
  }
})