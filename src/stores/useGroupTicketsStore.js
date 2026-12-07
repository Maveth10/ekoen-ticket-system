import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const GT_CACHE_KEY = 'CACHE_GROUP_TICKETS_V1'

const ICON_TICKETS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE4IiByeD0iMiIgcnk9IjIiLz48bGluZSB4MT0iMTYiIHkxPSIyIiB4Mj0iMTYiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIyIiB4Mj0iOCIgeTE9IjYiLz48bGluZSB4MT0iMyIgeTE9IjEwIiB4Mj0iMjEiIHkyPSIxMCIvPjwvc3ZnPg=="
const ICON_CLOCK = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cG9seWxpbmUgcG9pbnRzPSIxMiA2IDEyIDEyIDE2IDE0Ii8+PC9zdmc+"
const ICON_PARTS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTIxIDE2VjhhMiAyIDAgMCAwLTEtMS43M2wtNy00YTIgMiAwIDAgMC0yIDBsLTcgNEEyIDIgMCAwIDAgMyA4djhhMiAyIDAgMCAwIDEgMS43M2w3IDRhMiAyIDAgMCAwIDIgMGw3LTRBMiAyIDAgMCAwIDIxIDE2eiIvPjxwb2x5bGluZSBwb2ludHM9IjMuMjcgNi45NiAxMiAxMi4wMSAyMC43MyA2Ljk2Ii8+PGxpbmUgeDE9IjEyIiB5MT0iMjIuMDgiIHgyPSIxMiIgeTI9IjEyIi8+PC9zdmc+"
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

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
            reject(new Error(parsed.error || 'Błąd operacji GT'))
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

const addMonthsToIso = (startIso, monthsCount) => {
  const d = startIso ? new Date(`${startIso}T12:00:00`) : new Date()
  if (isNaN(d.getTime())) return new Date().toISOString().slice(0, 10)
  d.setMonth(d.getMonth() + Math.max(1, Math.round(Number(monthsCount) || 1)))
  return d.toISOString().slice(0, 10)
}

export const isGroupActionClosed = (g) => {
  const st = String(g?.status || '').toUpperCase().trim()
  return st === 'ZAKOŃCZONA' || st === 'ZAKONCZONA' || st === 'ANULOWANA' || st === 'ZAMKNIĘTA'
}

export const isMaluchDone = (it) => {
  const s = String(it?.ticket_status || '').toLowerCase()
  return s.includes('wykonano') || s.includes('rozlicz') || s.includes('zakończ')
}

export const useGroupTicketsStore = defineStore('groupTickets', () => {
  const auth = useAuthStore()

  const groups = ref([])
  const stations = ref([])
  const clients = ref([])
  const techs = ref([])
  const isLoading = ref(false)
  const hasLoaded = ref(false)
  const pendingFocusGtId = ref('')

  // Wspólny stan dla UniversalKpi oraz UniversalSearch
  const activeTabs = ref(['ALL'])
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'gtq_m_' + Date.now(), logic: 'AND', text: '' }])

  let inflightPromise = null
  let activeWrites = 0
  let reconcileTimer = null
  let autoRefreshTimer = null
  let visibilityListenerBound = false
  let lastSuccessfulFetchAt = 0

  const scheduleSilentReconcile = (delayMs = 1500) => {
    if (!isGasEnv()) return
    clearTimeout(reconcileTimer)
    reconcileTimer = setTimeout(() => {
      if (activeWrites === 0 && !isChannelBusy('group_tickets')) {
        fetchGroupTickets(true)
      }
    }, delayMs)
  }

  const ensureAutoRefreshStarted = () => {
    if (typeof window === 'undefined' || !isGasEnv()) return
    if (!autoRefreshTimer) {
      autoRefreshTimer = setInterval(() => {
        if (
          typeof document !== 'undefined' &&
          document.visibilityState === 'visible' &&
          activeWrites === 0 &&
          !isChannelBusy('group_tickets')
        ) {
          fetchGroupTickets(true)
        }
      }, 45000)
    }
    if (!visibilityListenerBound && typeof document !== 'undefined') {
      visibilityListenerBound = true
      document.addEventListener('visibilitychange', () => {
        if (
          document.visibilityState === 'visible' &&
          Date.now() - lastSuccessfulFetchAt > 15000 &&
          activeWrites === 0 &&
          !isChannelBusy('group_tickets')
        ) {
          fetchGroupTickets(true)
        }
      })
    }
  }

  const getDefaultTabs = () => [
    { id: 'ALL', name: 'WSZYSTKIE AKCJE', filter: 'ALL', color: '#58b347', icon: ICON_TICKETS, customQueries: [] },
    { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
    { id: 'GT_ACTIVE', name: 'W REALIZACJI', filter: 'SYSTEM', color: '#3b82f6', icon: ICON_CLOCK, customQueries: [{ id: 'gt_q1', logic: 'AND', text: 'GT_STATE:ACTIVE' }] },
    { id: 'GT_ATTENTION', name: 'WYMAGA UWAGI', filter: 'SYSTEM', color: '#ef4444', icon: ICON_ALERT, customQueries: [{ id: 'gt_q2', logic: 'AND', text: 'GT_STATE:ATTENTION' }] },
    { id: 'GT_NO_PDF', name: 'BRAK RAPORTU PDF', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_PARTS, customQueries: [{ id: 'gt_q3', logic: 'AND', text: 'GT_STATE:NO_PDF' }] },
    { id: 'GT_DONE', name: 'ZAKOŃCZONE', filter: 'SYSTEM', color: '#10b981', icon: ICON_TICKETS, customQueries: [{ id: 'gt_q4', logic: 'AND', text: 'GT_STATE:CLOSED' }] }
  ]

  const setupTechTabs = (extraTechPool = [], shouldPersist = false) => {
    const mergedTechs = [...techs.value, ...(Array.isArray(extraTechPool) ? extraTechPool : [])]
    if (mergedTechs.length === 0) return

    const toSafeId = (t) =>
      'TECH_' + formatAccountName(t?.name || t || '').toUpperCase().replace(/[^A-Z0-9]/g, '_')

    if (!kpiTabs.value.some(t => t.id === 'GROUP_TECHS')) {
      kpiTabs.value.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
    }

    const seenIds = new Set()
    mergedTechs.forEach((t) => {
      const cleanName = formatAccountName(t?.name || t || '')
      if (!cleanName) return
      const safeId = toSafeId(cleanName)
      if (safeId === 'TECH_' || seenIds.has(safeId)) return
      seenIds.add(safeId)

      const color = t?.zone_color || t?.color || '#0ea5e9'
      const existing = kpiTabs.value.find(tb => tb.id === safeId)
      if (!existing) {
        kpiTabs.value.push({
          id: safeId,
          name: cleanName.toUpperCase(),
          filter: 'SYSTEM',
          color,
          icon: ICON_USER,
          customQueries: [{ id: 'gt_t_' + safeId, logic: 'AND', text: 'TECH_EXACT:' + cleanName }],
          isHidden: true
        })
      } else {
        existing.color = color
        existing.icon = ICON_USER
      }
    })

    if (shouldPersist) saveTabsConfiguration()
  }

  const loadTabsConfiguration = (extraTechPool = []) => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
      let saved = Array.isArray(localStore.tabs_gt) ? localStore.tabs_gt : []
      const defaults = getDefaultTabs()

      if (saved.length > 0) {
        saved = saved.map((tb) => {
          const def = defaults.find(d => d.id === tb.id)
          if (def && (def.filter === 'SYSTEM' || def.filter === 'ALL' || def.filter === 'GROUP')) {
            return { ...tb, filter: def.filter, customQueries: def.customQueries }
          }
          return tb
        })
        defaults.forEach((d) => {
          if (!saved.some(s => s.id === d.id)) saved.push(d)
        })
        kpiTabs.value = saved
      } else {
        kpiTabs.value = defaults
      }

      if (Array.isArray(localStore.active_tabs_gt) && localStore.active_tabs_gt.length > 0) {
        activeTabs.value = localStore.active_tabs_gt
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs()
    }
    setupTechTabs(extraTechPool, false)
  }

  const saveTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
      localStore.tabs_gt = kpiTabs.value
      localStore.active_tabs_gt = activeTabs.value
      localStorage.setItem('EKOEN_TICKETS_UI', JSON.stringify(localStore))

      const settingsStore = useSettingsStore()
      settingsStore.syncModuleState('ticketsUi', localStore, 'EKOEN_TICKETS_UI')
    } catch (_) {}
  }

  const persistCache = () => {
    try {
      localStorage.setItem(GT_CACHE_KEY, JSON.stringify({
        groups: groups.value,
        stations: stations.value,
        clients: clients.value,
        techs: techs.value
      }))
    } catch (_) {}
  }

  const hydrateCache = () => {
    if (groups.value.length > 0) return true
    try {
      const raw = localStorage.getItem(GT_CACHE_KEY)
      if (!raw) return false
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed?.groups)) groups.value = parsed.groups
      if (Array.isArray(parsed?.stations) && !stations.value.length) stations.value = parsed.stations
      if (Array.isArray(parsed?.clients) && !clients.value.length) clients.value = parsed.clients
      if (Array.isArray(parsed?.techs) && !techs.value.length) techs.value = parsed.techs
      setupTechTabs([], false)
      return groups.value.length > 0
    } catch (_) {
      return false
    }
  }

  const fetchGroupTickets = async (silent = false) => {
    ensureAutoRefreshStarted()
    if (kpiTabs.value.length === 0) loadTabsConfiguration()
    const hadCache = hydrateCache()
    if (silent && (activeWrites > 0 || isChannelBusy('group_tickets'))) return
    if (inflightPromise) return inflightPromise

    if (!silent && !hadCache) isLoading.value = true

    inflightPromise = (async () => {
      try {
        const res = await runGas('getGroupTicketsData')
        if (res && !res.__localOnly && res.success) {
          if (activeWrites === 0 && Array.isArray(res.groups)) {
            groups.value = res.groups
          }
          if (Array.isArray(res.stations) && res.stations.length) stations.value = res.stations
          if (Array.isArray(res.clients) && res.clients.length) clients.value = res.clients
          if (Array.isArray(res.techs) && res.techs.length) {
            techs.value = res.techs
            setupTechTabs([], false)
          }
          hasLoaded.value = true
          lastSuccessfulFetchAt = Date.now()
          persistCache()
        }
      } catch (err) {
        console.warn('[useGroupTicketsStore] Błąd pobierania Akcji GT:', err)
      } finally {
        isLoading.value = false
        inflightPromise = null
      }
    })()

    return inflightPromise
  }

  const computeNextLocalGtNumber = () => {
    let max = 0
    groups.value.forEach((g) => {
      const m = String(g.gt_number || '').match(/^GT-(\d+)/i)
      if (m) max = Math.max(max, parseInt(m[1], 10) || 0)
    })
    return `GT-${String(max + 1).padStart(3, '0')}`
  }

  const activeCampaigns = computed(() =>
    groups.value.filter(g => !isGroupActionClosed(g))
  )

  const longTermOccupancyByTechName = computed(() => {
    const map = new Map()
    activeCampaigns.value.forEach((g) => {
      const items = Array.isArray(g.items) ? g.items : []
      const remainingTotal = items.filter(it => !isMaluchDone(it)).length
      const teamSet = new Set((g.techs || []).map(nm => formatAccountName(nm).toLowerCase()).filter(Boolean))

      items.forEach((it) => {
        if (it.technician_id && !isMaluchDone(it)) {
          teamSet.add(formatAccountName(it.technician_id).toLowerCase())
        }
      })

      teamSet.forEach((techLow) => {
        if (!techLow) return
        const myItems = items.filter(it => formatAccountName(it.technician_id || '').toLowerCase() === techLow)
        const myRemaining = myItems.filter(it => !isMaluchDone(it)).length

        if (!map.has(techLow)) map.set(techLow, [])
        map.get(techLow).push({
          id: g.id,
          gt_number: g.gt_number,
          title: g.title,
          client_name: g.client_name,
          planned_months: Number(g.planned_months) || 1,
          start_date: g.start_date,
          end_date: g.end_date,
          totalStations: items.length,
          remainingTotal,
          myTotal: myItems.length,
          myRemaining
        })
      })
    })
    return map
  })

  const getTechLongTermSummary = (techNameRaw) => {
    const key = formatAccountName(techNameRaw || '').toLowerCase()
    const list = longTermOccupancyByTechName.value.get(key) || []
    if (list.length === 0) return null
    const maxMonths = Math.max(...list.map(x => x.planned_months))
    const latestEnd = list.map(x => x.end_date).filter(Boolean).sort().pop() || ''
    const endShort = latestEnd ? `${latestEnd.slice(5, 7)}.${latestEnd.slice(0, 4)}` : ''
    const badgeLabel = list.length === 1
      ? `${list[0].gt_number} • ${maxMonths} mies.`
      : `${list.length}× GT • do ${endShort || `${maxMonths}m`}`
    const tooltip = list
      .map(c => `${c.gt_number} (${c.title}): ${c.planned_months} mies. do ${c.end_date || '-'} • stacje: ${c.myTotal > 0 ? `${c.myRemaining}/${c.myTotal}` : `${c.remainingTotal}/${c.totalStations}`}`)
      .join('\n')

    return { count: list.length, campaigns: list, maxMonths, latestEnd, badgeLabel, tooltip }
  }

  const createGroupAction = async (payload) => {
    const tempId = `GTID_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const gtNumber = computeNextLocalGtNumber()
    const nowIso = new Date().toISOString()
    const startIso = payload.start_date || nowIso.slice(0, 10)
    const months = Math.max(0.5, Number(payload.planned_months) || 1)
    const endIso = payload.end_date || addMonthsToIso(startIso, months)
    const author = formatAccountName(auth.user?.email || auth.user?.username) || 'Koordynator'

    const optimisticItems = (payload.stations || []).map((st, idx) => ({
      id: `GTI_${Date.now()}_${idx}`,
      gt_id: tempId,
      gt_number: gtNumber,
      item_code: `${gtNumber}/${String(idx + 1).padStart(3, '0')}`,
      station_qp: String(st.station_qp || st.qp || '').toUpperCase(),
      client_name: st.client_name || payload.client_name || 'EKOEN',
      city: st.city || '',
      street: st.street || '',
      model: st.model || '',
      technician_id: st.technician_id || '',
      ticket_status: 'Oczekuje na realizację',
      raw_diagnoza: '',
      notes: st.notes || '',
      parts_str: '',
      attention_status: '',
      attention_note: '',
      report_url: '',
      attachments_url: '',
      completed_at: '',
      updated_at: nowIso
    }))

    const optimisticGroup = {
      id: tempId,
      gt_number: gtNumber,
      title: payload.title || `Akcja serwisowa ${gtNumber}`,
      action_type: String(payload.action_type || 'PRZEGLĄD').toUpperCase(),
      client_name: payload.client_name || 'EKOEN',
      status: 'W REALIZACJI',
      techs: Array.isArray(payload.techs) ? [...payload.techs] : [],
      planned_months: months,
      start_date: startIso,
      end_date: endIso,
      description: payload.description || '',
      notes: payload.notes || '',
      folder_url: '',
      summary_url: '',
      author,
      created_at: nowIso,
      updated_at: nowIso,
      items: optimisticItems
    }

    groups.value.unshift(optimisticGroup)
    persistCache()

    if (!isGasEnv()) return { success: true, group: optimisticGroup }

    activeWrites++
    enqueueSyncTask('group_tickets', async () => {
      const res = await runGas('createGroupTicketAction', {
        ...payload,
        id: tempId,
        start_date: startIso,
        end_date: endIso,
        planned_months: months,
        author,
        stations: optimisticItems
      })
      if (res?.group) {
        const idx = groups.value.findIndex(g => g.id === tempId)
        if (idx > -1) {
          groups.value[idx] = {
            ...optimisticGroup,
            ...res.group,
            techs: res.group.techs || optimisticGroup.techs,
            items: Array.isArray(res.group.items) ? res.group.items : optimisticGroup.items
          }
          persistCache()
        }
      }
      return res
    }, {
      onRollback: () => {
        groups.value = groups.value.filter(g => g.id !== tempId)
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      scheduleSilentReconcile()
    })

    return { success: true, group: optimisticGroup }
  }

  const updateGroupHeader = async (payload) => {
    const idx = groups.value.findIndex(g => g.id === payload.id)
    if (idx === -1) return { success: false, error: 'Nie znaleziono akcji GT.' }

    const prevCopy = JSON.parse(JSON.stringify(groups.value[idx]))
    const target = groups.value[idx]

    if (payload.title !== undefined) target.title = payload.title
    if (payload.action_type !== undefined) target.action_type = payload.action_type
    if (payload.client_name !== undefined) target.client_name = payload.client_name
    if (payload.status !== undefined) target.status = payload.status
    if (payload.techs !== undefined) target.techs = [...payload.techs]
    if (payload.planned_months !== undefined) target.planned_months = Number(payload.planned_months) || 1
    if (payload.start_date !== undefined) target.start_date = payload.start_date
    if (payload.end_date !== undefined) target.end_date = payload.end_date
    if (payload.description !== undefined) target.description = payload.description
    if (payload.notes !== undefined) target.notes = payload.notes
    target.updated_at = new Date().toISOString()

    persistCache()
    if (!isGasEnv()) return { success: true }

    activeWrites++
    enqueueSyncTask('group_tickets', async () => {
      const res = await runGas('updateGroupTicketHeader', payload)
      if (Array.isArray(res?.addedItems) && res.addedItems.length > 0) {
        target.items.push(...res.addedItems)
        persistCache()
      }
      return res
    }, {
      onRollback: () => {
        groups.value[idx] = prevCopy
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true }
  }

  const updateSingleMaluch = async (gtId, itemId, patchPayload) => {
    const grp = groups.value.find(g => g.id === gtId || (g.items || []).some(i => i.id === itemId))
    if (!grp) return { success: false }
    const itIdx = (grp.items || []).findIndex(i => i.id === itemId)
    if (itIdx === -1) return { success: false }

    const prevItem = JSON.parse(JSON.stringify(grp.items[itIdx]))
    const merged = {
      ...prevItem,
      ...patchPayload,
      id: prevItem.id,
      gt_id: grp.id,
      gt_number: grp.gt_number,
      item_code: prevItem.item_code,
      updated_at: new Date().toISOString()
    }
    delete merged.parts_operations
    delete merged.parts_array
    delete merged.from_diagnose

    grp.items.splice(itIdx, 1, merged)
    persistCache()

    if (!isGasEnv()) return { success: true }

    const gasPayload = {
      ...merged,
      ...(patchPayload.from_diagnose ? {
        from_diagnose: true,
        parts_operations: patchPayload.parts_operations || [],
        warehouse_type: patchPayload.warehouse_type || '',
        diagnose_tech: patchPayload.diagnose_tech || '',
        diagnose_op_id: `DIAG_GT_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
      } : {})
    }

    activeWrites++
    enqueueSyncTask('group_tickets', () => runGas('saveGroupTicketItem', gasPayload), {
      onRollback: () => {
        grp.items.splice(itIdx, 1, prevItem)
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true }
  }

  const bulkUpdateMaluchy = async (payload) => {
    const grp = groups.value.find(g => g.id === payload.gt_id)
    if (!grp) return { success: false }

    const prevItems = JSON.parse(JSON.stringify(grp.items || []))
    const idSet = new Set((payload.item_ids || []).map(String))
    const applyAll = Boolean(payload.apply_to_all)
    const nowIso = new Date().toISOString()

    grp.items = (grp.items || []).map((it) => {
      if (!applyAll && !idSet.has(String(it.id))) return it
      const next = { ...it, updated_at: nowIso }
      if (payload.ticket_status) {
        next.ticket_status = payload.ticket_status
      }
      if (payload.technician_id !== undefined && payload.technician_id !== '__KEEP__') {
        next.technician_id = payload.technician_id
      }
      if (payload.note_text && String(payload.note_text).trim()) {
        const clean = String(payload.note_text).trim()
        next.notes = (payload.note_mode === 'REPLACE' || !next.notes)
          ? clean
          : `${next.notes}\n${clean}`
      }
      if (payload.attention_status !== undefined && payload.attention_status !== '__KEEP__') {
        next.attention_status = payload.attention_status
        if (payload.attention_note !== undefined) next.attention_note = payload.attention_note
      }
      return next
    })
    persistCache()

    if (!isGasEnv()) return { success: true }

    activeWrites++
    enqueueSyncTask('group_tickets', () => runGas('bulkUpdateGroupTicketItems', payload), {
      onRollback: () => {
        grp.items = prevItems
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true }
  }

  const deleteGroupAction = async (gtId) => {
    const idx = groups.value.findIndex(g => g.id === gtId)
    if (idx === -1) return { success: false }
    const backup = JSON.parse(JSON.stringify(groups.value[idx]))
    groups.value.splice(idx, 1)
    persistCache()

    if (!isGasEnv()) return { success: true }

    activeWrites++
    enqueueSyncTask('group_tickets', () => runGas('deleteGroupTicketAction', gtId), {
      onRollback: () => {
        groups.value.splice(Math.min(idx, groups.value.length), 0, backup)
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true }
  }

  // 5B. Usunięcie pojedynczej stacji z akcji grupowej GT (Admin+)
  const removeSingleMaluch = async (gtId, itemId) => {
    const grp = groups.value.find(g => g.id === gtId || (g.items || []).some(i => i.id === itemId))
    if (!grp) return { success: false }
    const idx = (grp.items || []).findIndex(i => i.id === itemId)
    if (idx === -1) return { success: false }

    const removedItem = JSON.parse(JSON.stringify(grp.items[idx]))
    grp.items.splice(idx, 1)
    persistCache()

    if (!isGasEnv()) return { success: true }

    activeWrites++
    enqueueSyncTask('group_tickets', () => runGas('removeGroupTicketItem', { gt_id: grp.id, item_id: itemId }), {
      onRollback: () => {
        grp.items.splice(Math.min(idx, grp.items.length), 0, removedItem)
        persistCache()
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true }
  }

  // 5C. Odpięcie stacji z akcji grupowej GT -> utworzenie samodzielnego zlecenia QP-XXX-001 (Admin+)
  const detachMaluchToSingleTicket = async (gtId, itemId) => {
    const grp = groups.value.find(g => g.id === gtId || (g.items || []).some(i => i.id === itemId))
    if (!grp) return { success: false, error: 'Nie znaleziono akcji grupowej.' }
    const idx = (grp.items || []).findIndex(i => i.id === itemId)
    if (idx === -1) return { success: false, error: 'Nie znaleziono stacji w akcji.' }

    const detachedItem = JSON.parse(JSON.stringify(grp.items[idx]))
    grp.items.splice(idx, 1)
    persistCache()

    // Optymistyczne utworzenie samodzielnego zlecenia w zakładce Ekoen (0 ms)
    const ticketsStore = useTicketsStore()
    const tempId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `det_${Date.now()}`
    const nextCode = ticketsStore.computeNextStationTicketNumber(detachedItem.station_qp)
    const isDone = isMaluchDone(detachedItem)
    const nowIso = new Date().toISOString()

    const optimisticSingle = {
      id: tempId,
      ticket_number: nextCode,
      ekoen_code: nextCode,
      station_id: detachedItem.station_qp,
      qp_id: detachedItem.station_qp,
      technician_id: detachedItem.technician_id || '',
      status: isDone ? 'ZAKOŃCZONE' : 'NOWE',
      ticket_status: detachedItem.ticket_status || 'Oczekuje na realizację',
      category: grp.action_type || 'SERWIS',
      priority: grp.action_type || 'SERWIS',
      subject: `[${grp.gt_number}] ${grp.title}`,
      title: `[${grp.gt_number}] ${grp.title}`,
      description: [`[Wydzielono z akcji grupowej ${grp.gt_number} (${detachedItem.item_code})]`, grp.description].filter(Boolean).join('\n\n'),
      manufacturer: detachedItem.model || '',
      city: detachedItem.city || '',
      street: detachedItem.street || '',
      contact_name: detachedItem.client_name || grp.client_name || 'EKOEN',
      client: detachedItem.client_name || grp.client_name || 'EKOEN',
      raw_diagnoza: detachedItem.raw_diagnoza || '',
      notes: [`[Odpięto z ${detachedItem.item_code}]`, detachedItem.notes].filter(Boolean).join(' | '),
      parts_str: detachedItem.parts_str || '',
      attention_status: detachedItem.attention_status || '',
      attention_note: detachedItem.attention_note || '',
      report_url: detachedItem.report_url || '',
      attachments_url: detachedItem.attachments_url || '',
      created_at: nowIso
    }

    ticketsStore.tickets.unshift(optimisticSingle)
    if (Array.isArray(ticketsStore.moduleMemory.ekoen) && ticketsStore.activeModule !== 'ekoen') {
      ticketsStore.moduleMemory.ekoen.unshift(optimisticSingle)
    }
    ticketsStore.persistModuleCache?.('ekoen', ticketsStore.tickets)

    if (!isGasEnv()) {
      return { success: true, newTicketNumber: nextCode }
    }

    activeWrites++
    enqueueSyncTask('group_tickets', async () => {
      const res = await runGas('detachGroupItemToSingleTicket', { gt_id: grp.id, item_id: itemId })
      if (res?.success) {
        const hitIdx = ticketsStore.tickets.findIndex(t => t.id === tempId)
        if (hitIdx > -1) {
          if (res.newTicketId) ticketsStore.tickets[hitIdx].id = res.newTicketId
          if (res.newTicketNumber) {
            ticketsStore.tickets[hitIdx].ticket_number = res.newTicketNumber
            ticketsStore.tickets[hitIdx].ekoen_code = res.newTicketNumber
          }
          ticketsStore.persistModuleCache?.('ekoen', ticketsStore.tickets)
        }
      }
      return res
    }, {
      onRollback: () => {
        grp.items.splice(Math.min(idx, grp.items.length), 0, detachedItem)
        persistCache()
        ticketsStore.tickets = ticketsStore.tickets.filter(t => t.id !== tempId)
        ticketsStore.persistModuleCache?.('ekoen', ticketsStore.tickets)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return { success: true, newTicketNumber: nextCode }
  }

  const generateSummarySheet = async (gtId) => {
    if (!isGasEnv()) {
      return { success: false, error: 'Generowanie arkusza na Dysku Google działa po wdrożeniu w GAS.' }
    }
    const res = await runGas('generateGroupTicketSummarySheet', gtId)
    if (res?.success) {
      const grp = groups.value.find(g => g.id === gtId)
      if (grp) {
        if (res.summaryUrl) grp.summary_url = res.summaryUrl
        if (res.folderUrl) grp.folder_url = res.folderUrl
        persistCache()
      }
    }
    return res
  }

  return {
    groups,
    stations,
    clients,
    techs,
    isLoading,
    hasLoaded,
    pendingFocusGtId,
    activeTabs,
    kpiTabs,
    searchQueriesMain,
    activeCampaigns,
    longTermOccupancyByTechName,
    loadTabsConfiguration,
    saveTabsConfiguration,
    setupTechTabs,
    getTechLongTermSummary,
    fetchGroupTickets,
    createGroupAction,
    updateGroupHeader,
    updateSingleMaluch,
    bulkUpdateMaluchy,
    deleteGroupAction,
    removeSingleMaluch,
    detachMaluchToSingleTicket,
    generateSummarySheet
  }
})