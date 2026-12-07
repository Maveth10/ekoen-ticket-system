import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useTicketsStore } from './useTicketsStore'
import { useTechniciansStore } from './useTechniciansStore'
import { useSettingsStore } from './useSettingsStore'
import { idbGetCache, idbSetCache } from '../composables/storageShield'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const HOTLINE_IDB_KEY = 'CACHE_HOTLINE_FORUM_V1'
const HOTLINE_UI_KEY = 'EKOEN_HOTLINE_UI'
const READ_MAP_PREFIX = 'EKOEN_HOTLINE_SEEN_V1_'

const ICON_TICKETS = 'PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE4IiByeD0iMiIgcnk9IjIiLz48bGluZSB4MT0iMTYiIHkxPSIyIiB4Mj0iMTYiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIyIiB4Mj0iOCIgeTE9IjYiLz48bGluZSB4MT0iMyIgeTE9IjEwIiB4Mj0iMjEiIHkyPSIxMCIvPjwvc3ZnPg=='
const ICON_DUPLICATES = 'PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iOSIgeT0iOSIgd2lkdGg9IjEzIiBoZWlnaHQ9IjEzIiByeD0iMiIgcnk9IjIiLz48cGF0aCBkPSJNNSAxNUg0YTIgMiAwIDAgMS0yLTJWNGEyIDIgMCAwIDEgMi0yaDlhMiAyIDAgMCAxIDIgMnYxIi8+PC9zdmc+'
const ICON_CLOCK = 'PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cG9seWxpbmUgcG9pbnRzPSIxMiA2IDEyIDEyIDE2IDE0Ii8+PC9zdmc+'
const ICON_ALERT = 'PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+'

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

  // Stan dla UniversalKpi oraz UniversalSearch
  const activeScope = ref('active') // 'active' | 'closed' | 'all'
  const activeTabs = ref(['ALL'])
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'hq_m_' + Date.now(), logic: 'AND', text: '' }])
  const deptFilter = ref('ALL')

  const returnContext = ref(null)
  const seenTimestampsMap = ref({})

  let activeWrites = 0
  let writeVersion = 0
  let inflightFetch = null
  let reconcileTimer = null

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

  const isThreadUnreadForMyDept = (th) => {
    const auth = useAuthStore()
    if (!th || !auth.user || auth.isClientPortalRole) return false
    if (isThreadClosed(th)) return false

    const myDept = auth.userDepartment || 'SERWIS'
    const myMail = String(auth.user.email || '').toLowerCase()
    const vs = String(th.verification_status || '').toUpperCase()

    if (auth.can('hotline', 'dispatch') || auth.can('tickets', 'hotlineTriage')) {
      if (vs === 'HOTLINE_TRIAGE') return true
    }

    if (myDept === 'INFOLINIA' && !auth.can('hotline', 'dispatch')) {
      if (vs === 'HOTLINE_INFO_REQ') return true
    }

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

  const deptBadgeCount = computed(() => {
    loadSeenMap()
    return threads.value.filter(th => isThreadUnreadForMyDept(th)).length
  })

  // --- KONFIGURACJA KAFLI KPI DLA PANELU INFOLINII ---
  const getDefaultTabs = () => {
    const auth = useAuthStore()
    const myDept = auth.userDepartment || 'SERWIS'
    const canDispatch = auth.isDev || auth.can('hotline', 'dispatch') || auth.can('tickets', 'hotlineTriage')

    const list = [
      { id: 'ALL', name: 'WSZYSTKIE WĄTKI', filter: 'ALL', color: '#58b347', icon: ICON_TICKETS, customQueries: [] }
    ]

    if (canDispatch || myDept === 'INFOLINIA') {
      list.push({
        id: 'HL_TRIAGE',
        name: 'DO ROZDZIELENIA (CC)',
        filter: 'SYSTEM',
        color: '#f59e0b',
        icon: ICON_CLOCK,
        customQueries: [{ id: 'hq_triage', logic: 'AND', text: 'HL_STATUS:TRIAGE' }]
      })
    }

    if (myDept !== 'INFOLINIA' && myDept !== 'SYSTEM') {
      list.push({
        id: 'HL_MY_DEPT',
        name: 'NA TWÓJ DZIAŁ',
        filter: 'SYSTEM',
        color: '#0ea5e9',
        icon: ICON_TICKETS,
        customQueries: [{ id: 'hq_mydept', logic: 'AND', text: 'HL_STATUS:MY_DEPT' }]
      })
    }

    list.push(
      {
        id: 'HL_UNREAD',
        name: 'NOWE AKTYWNOŚCI',
        filter: 'SYSTEM',
        color: '#ef4444',
        icon: ICON_ALERT,
        customQueries: [{ id: 'hq_unread', logic: 'AND', text: 'HL_STATUS:UNREAD' }]
      },
      {
        id: 'HL_NEEDS_INFO',
        name: 'DO UZUPEŁNIENIA',
        filter: 'SYSTEM',
        color: '#eab308',
        icon: ICON_ALERT,
        customQueries: [{ id: 'hq_info', logic: 'AND', text: 'HL_STATUS:NEEDS_INFO' }]
      },
      {
        id: 'HL_WITH_ORDER',
        name: 'PRZEKAZANE W ZLECENIA',
        filter: 'SYSTEM',
        color: '#10b981',
        icon: ICON_TICKETS,
        customQueries: [{ id: 'hq_ord', logic: 'AND', text: 'HL_STATUS:WITH_ORDER' }]
      },
      {
        id: 'HL_MERGED',
        name: 'PODPIĘTE SPRAWY',
        filter: 'SYSTEM',
        color: '#8b5cf6',
        icon: ICON_DUPLICATES,
        customQueries: [{ id: 'hq_mrg', logic: 'AND', text: 'HL_STATUS:MERGED' }]
      }
    )

    return list
  }

  const loadTabsConfiguration = () => {
    const defaults = getDefaultTabs()
    const validSystemIds = new Set(defaults.map(d => d.id))

    try {
      const localStore = JSON.parse(localStorage.getItem(HOTLINE_UI_KEY) || '{}') || {}
      if (localStore.active_scope) activeScope.value = localStore.active_scope

      let savedTabs = Array.isArray(localStore.kpi_tabs) ? [...localStore.kpi_tabs] : []
      savedTabs = savedTabs.filter(t => t && (t.filter === 'CUSTOM' || validSystemIds.has(t.id)))

      if (savedTabs.length > 0) {
        savedTabs = savedTabs.map(tab => {
          const defEq = defaults.find(d => d.id === tab.id)
          if (defEq && (defEq.filter === 'SYSTEM' || defEq.filter === 'ALL')) {
            return { ...tab, name: defEq.name, filter: defEq.filter, customQueries: defEq.customQueries }
          }
          return tab
        })
        defaults.forEach(dTab => {
          if (!savedTabs.some(s => s.id === dTab.id)) savedTabs.push(dTab)
        })
        kpiTabs.value = savedTabs
      } else {
        kpiTabs.value = defaults
      }

      const allowedTabIds = new Set(kpiTabs.value.map(t => t.id))
      const savedActive = Array.isArray(localStore.active_tabs)
        ? localStore.active_tabs.filter(id => allowedTabIds.has(id))
        : []
      activeTabs.value = savedActive.length > 0 ? savedActive : ['ALL']
    } catch (_) {
      kpiTabs.value = defaults
      activeTabs.value = ['ALL']
    }
  }

  const saveTabsConfiguration = () => {
    try {
      const auth = useAuthStore()
      const existing = JSON.parse(localStorage.getItem(HOTLINE_UI_KEY) || '{}') || {}
      const updated = {
        ...existing,
        active_scope: activeScope.value,
        active_tabs: activeTabs.value,
        kpi_tabs: kpiTabs.value
      }
      localStorage.setItem(HOTLINE_UI_KEY, JSON.stringify(updated))
      if (!auth.isSimulatingRole) {
        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('hotlineUi', updated, HOTLINE_UI_KEY)
      }
    } catch (_) {}
  }

  // Lista bazowa dla useSmartKpiFilters
  const getBaseList = () =>
    (threads.value || []).filter(th => {
      const closed = isThreadClosed(th)
      if (activeScope.value === 'active' && closed) return false
      if (activeScope.value === 'closed' && !closed) return false

      if (deptFilter.value !== 'ALL') {
        const vs = String(th.verification_status || '').toUpperCase()
        if (deptFilter.value === 'INFOLINIA') {
          if (vs !== 'HOTLINE_TRIAGE' && vs !== 'HOTLINE_INFO_REQ' && String(th.target_department).toUpperCase() !== 'INFOLINIA') {
            return false
          }
        } else if (String(th.target_department || '').toUpperCase() !== deptFilter.value) {
          return false
        }
      }
      return true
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

  const scheduleSilentReconcile = (delayMs = 1500) => {
    if (!isGasEnv()) return
    clearTimeout(reconcileTimer)
    reconcileTimer = setTimeout(() => {
      if (activeWrites === 0 && !isChannelBusy('hotline')) {
        fetchForumData(true)
      }
    }, delayMs)
  }

  const fetchForumData = async (silent = false) => {
    loadSeenMap()
    if (kpiTabs.value.length === 0) loadTabsConfiguration()
    if (threads.value.length === 0) {
      const hadCache = await hydrateFromCache()
      if (!hadCache && !silent) isLoading.value = true
    }

    if (silent && (activeWrites > 0 || isChannelBusy('hotline'))) {
      isLoading.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    const fetchStartVer = writeVersion

    inflightFetch = (async () => {
      try {
        const res = await runGas('getHotlineForumData')
        if (res?.__offlineMock) return
        if (activeWrites === 0 && !isChannelBusy('hotline') && writeVersion === fetchStartVer && Array.isArray(res?.threads)) {
          threads.value = res.threads
          mergeCandidates.value = Array.isArray(res.mergeCandidates) ? res.mergeCandidates : []
          persistCache()
        }
      } catch (err) {
        console.error('[useHotlineStore] Błąd pobierania wątków Infolinii:', err)
      } finally {
        isLoading.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  const getSimulatedRoleParam = () => {
    const auth = useAuthStore()
    return auth.isSimulatingRole ? auth.userRole : ''
  }

  const addPostOptimistic = async ({ threadId, message, attachment = null }) => {
    const idx = threads.value.findIndex(t => t.id === threadId || t.zgl_number === threadId)
    if (idx === -1) throw new Error('Nie znaleziono wątku.')

    writeVersion++
    const targetUuid = threads.value[idx].id
    const targetZgl = threads.value[idx].zgl_number || ''
    const sig = resolveMySignature()
    const nowIso = new Date().toISOString()
    const tempPost = {
      id: `tmp_hp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      thread_id: targetUuid,
      zgl_number: targetZgl,
      author_email: sig.email,
      author_name: sig.name,
      author_role: sig.roleLabel,
      author_dept: sig.deptKey,
      post_type: 'COMMENT',
      message: String(message || '').trim(),
      attachment_url: attachment?.preview || attachment?.data || '',
      attachment_name: attachment?.name || '',
      created_at: nowIso,
      isPending: false
    }

    threads.value[idx].posts = [...(threads.value[idx].posts || []), tempPost]
    threads.value[idx].last_activity_at = nowIso
    markThreadSeen(threads.value[idx])
    persistCache()

    const simRole = getSimulatedRoleParam()
    const attPayload = attachment ? { name: attachment.name, mimeType: attachment.mimeType, data: attachment.data } : null

    activeWrites++
    enqueueSyncTask('hotline', async () => {
      const res = await runGas('addHotlineForumPost', {
        threadId: targetUuid,
        zglNumber: targetZgl,
        message: tempPost.message,
        simulatedRole: simRole,
        attachment: attPayload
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
    }, {
      onRollback: () => {
        writeVersion++
        const rIdx = threads.value.findIndex(t => t.id === targetUuid)
        if (rIdx > -1) {
          threads.value[rIdx].posts = (threads.value[rIdx].posts || []).filter(p => p.id !== tempPost.id)
          persistCache()
        }
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      scheduleSilentReconcile()
    })

    return { success: true, post: tempPost }
  }

  const dispatchThreadToDepartment = async ({ threadId, targetDepartment, note = '', overrides = {} }) => {
    const auth = useAuthStore()
    const ticketsStore = useTicketsStore()
    const idx = threads.value.findIndex(t => t.id === threadId)
    if (idx === -1) throw new Error('Nie znaleziono wątku.')

    writeVersion++
    const backup = JSON.parse(JSON.stringify(threads.value[idx]))
    const sig = resolveMySignature()
    const cleanDept = String(targetDepartment || 'SERWIS').toUpperCase()
    const deptName = auth.departmentsMap?.[cleanDept]?.name || cleanDept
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

    const curVs = String(threads.value[idx].verification_status || '').toUpperCase()
    const nextVerStat = cleanDept === 'INFOLINIA'
      ? (curVs === 'HOTLINE_TRIAGE' ? 'HOTLINE_INFO_REQ' : 'HOTLINE_TRIAGE')
      : 'PENDING'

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
    enqueueSyncTask('hotline', async () => {
      const res = await runGas('dispatchHotlineThread', {
        threadId,
        targetDepartment: cleanDept,
        note,
        overrides,
        simulatedRole: simRole
      })
      ticketsStore.fetchTicketsData?.(true)
      return res
    }, {
      onRollback: () => {
        writeVersion++
        const rIdx = threads.value.findIndex(t => t.id === threadId)
        if (rIdx > -1) threads.value.splice(rIdx, 1, backup)
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      scheduleSilentReconcile()
    })

    return {
      success: true,
      id: threadId,
      target_department: cleanDept,
      verification_status: nextVerStat,
      post: sysPost
    }
  }

  const mergeThreadIntoAnother = async ({ sourceThreadId, targetCodeOrId, note = '' }) => {
    const ticketsStore = useTicketsStore()
    const idx = threads.value.findIndex(t => t.id === sourceThreadId)
    if (idx === -1) throw new Error('Nie znaleziono wątku źródłowego.')

    writeVersion++
    const backup = JSON.parse(JSON.stringify(threads.value[idx]))
    const sig = resolveMySignature()
    const cleanTargetCode = String(targetCodeOrId || '').replace(/^#/, '').trim().toUpperCase()
    const nowIso = new Date().toISOString()
    const nowShort = nowIso.slice(0, 16).replace('T', ' ')

    const srcZgl = threads.value[idx].zgl_number || sourceThreadId
    const srcTitle = threads.value[idx].title || ''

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
          zgl_number: srcZgl,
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

    // Optymistyczne dopisanie powiązania również w wątku docelowym (0 ms)
    const tgtIdx = threads.value.findIndex(t =>
      String(t.id).toUpperCase() === cleanTargetCode ||
      String(t.zgl_number || '').toUpperCase() === cleanTargetCode ||
      String(t.ticket_number || '').toUpperCase() === cleanTargetCode ||
      String(t.work_order_number || '').toUpperCase() === cleanTargetCode
    )
    const targetBackup = tgtIdx > -1 ? JSON.parse(JSON.stringify(threads.value[tgtIdx])) : null
    if (tgtIdx > -1 && tgtIdx !== idx) {
      threads.value[tgtIdx] = {
        ...threads.value[tgtIdx],
        last_activity_at: nowIso,
        posts: [
          ...(threads.value[tgtIdx].posts || []),
          {
            id: `tmp_mrg_tgt_${Date.now()}`,
            thread_id: threads.value[tgtIdx].id,
            zgl_number: threads.value[tgtIdx].zgl_number,
            author_email: sig.email,
            author_name: sig.name,
            author_role: sig.roleLabel,
            author_dept: sig.deptKey,
            post_type: 'SYSTEM_MERGE',
            message: `Podpięto powiązane zgłoszenie #${srcZgl} (${srcTitle || 'Bez tytułu'}).${note ? '\nKomentarz: ' + note : ''}`,
            created_at: nowIso
          }
        ]
      }
    }
    persistCache()

    const simRole = getSimulatedRoleParam()
    activeWrites++
    enqueueSyncTask('hotline', async () => {
      const res = await runGas('mergeHotlineThread', {
        sourceThreadId,
        targetCodeOrId: cleanTargetCode,
        note,
        simulatedRole: simRole
      })
      ticketsStore.fetchTicketsData?.(true)
      return res
    }, {
      onRollback: () => {
        writeVersion++
        const rIdx = threads.value.findIndex(t => t.id === sourceThreadId)
        if (rIdx > -1) threads.value.splice(rIdx, 1, backup)
        if (targetBackup) {
          const rtIdx = threads.value.findIndex(t => t.id === targetBackup.id)
          if (rtIdx > -1) threads.value.splice(rtIdx, 1, targetBackup)
        }
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      scheduleSilentReconcile()
    })

    return { success: true, sourceId: sourceThreadId, targetCode: cleanTargetCode }
  }

  const resolveDepartmentThread = async ({ threadId, note = '' }) => {
    const idx = threads.value.findIndex(t => t.id === threadId)
    if (idx === -1) return { success: false }

    writeVersion++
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
    enqueueSyncTask('hotline', () => runGas('resolveHotlineDeptThread', { threadId, note, simulatedRole: simRole }), {
      onRollback: () => {
        writeVersion++
        const rIdx = threads.value.findIndex(t => t.id === threadId)
        if (rIdx > -1) threads.value.splice(rIdx, 1, backup)
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      scheduleSilentReconcile()
    })

    return { success: true, id: threadId }
  }

  const openThreadFromExternal = ({ codeOrId, fromView = 'tickets', returnModule = '', returnLabel = 'Zleceń Serwisu' }) => {
    const clean = String(codeOrId || '').replace(/^#/, '').trim()
    if (!clean) return
    activeThreadId.value = clean
    returnContext.value = { fromView, returnModule, returnLabel, ts: Date.now() }
    window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'hotline' }))
  }

  return {
    threads,
    tickets: threads,
    mergeCandidates,
    isLoading,
    activeThreadId,
    activeThread,
    activeScope,
    activeTabs,
    kpiTabs,
    searchQueriesMain,
    deptFilter,
    returnContext,
    deptBadgeCount,
    getDefaultTabs,
    loadTabsConfiguration,
    saveTabsConfiguration,
    getBaseList,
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