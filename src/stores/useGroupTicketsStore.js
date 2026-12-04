import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const GT_CACHE_KEY = 'CACHE_GROUP_TICKETS_V1'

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

  let inflightPromise = null
  let activeWrites = 0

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
      return groups.value.length > 0
    } catch (_) {
      return false
    }
  }

  const fetchGroupTickets = async (silent = false) => {
    const hadCache = hydrateCache()
    if (silent && activeWrites > 0) return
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
          if (Array.isArray(res.techs) && res.techs.length) techs.value = res.techs
          hasLoaded.value = true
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

  // Indeks długoterminowego obłożenia techników (wykorzystywany w Harmonogramie)
  const activeCampaigns = computed(() =>
    groups.value.filter(g => !isGroupActionClosed(g))
  )

  const longTermOccupancyByTechName = computed(() => {
    const map = new Map()
    activeCampaigns.value.forEach((g) => {
      const items = Array.isArray(g.items) ? g.items : []
      const remainingTotal = items.filter(it => !isMaluchDone(it)).length
      const teamSet = new Set((g.techs || []).map(nm => formatAccountName(nm).toLowerCase()).filter(Boolean))

      // Uwzględniamy też techników przypisanych bezpośrednio do pod-zleceń w danej akcji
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

  // 1. Tworzenie nowej Akcji Grupowej GT (0 ms UI)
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
    })

    return { success: true, group: optimisticGroup }
  }

  // 2. Aktualizacja nagłówka Grubaska (+ opcjonalne dopisanie kolejnych stacji)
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

  // 3. Aktualizacja pojedynczego Malucha (inline lub z DiagnoseModal / ReportGeneratorModal)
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

  // 4. Masowa aktualizacja zaznaczonych (lub wszystkich) Maluchów w Grubasku (0 ms UI)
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

  // 5. Usunięcie całej Akcji Grupowej GT (z pełnym backupem w sys_trash)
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

  // 6. Generowanie 1-klikowego Raportu Zbiorczego (Google Sheets w Teczce GT)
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
    activeCampaigns,
    longTermOccupancyByTechName,
    getTechLongTermSummary,
    fetchGroupTickets,
    createGroupAction,
    updateGroupHeader,
    updateSingleMaluch,
    bulkUpdateMaluchy,
    deleteGroupAction,
    generateSummarySheet
  }
})