import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { useSettingsStore } from './useSettingsStore'
import { useMapStore } from './useMapStore'
import { useScheduleStore } from './useScheduleStore'
import { useStorageStore } from './useStorageStore'
import { useTicketsStore } from './useTicketsStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const ICON_USERS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE2IDIxdi0yYTQgNCAwIDAgMC00LTRINmE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSI5IiBjeT0iNyIgcj0iNCIvPjxwYXRoIGQ9Ik0yMiAyMXYtMmE0IDQgMCAwIDAtMy0zLjg3Ii8+PHBhdGggZD0iTTE2IDMuMTNhNCA0IDAgMCAxIDAgNy43NSIvPjwvc3ZnPg=="
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_CONTRACT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE0LjUgMkg2YTIgMiAwIDAgMC0yIDJ2MTZhMiAyIDAgMCAwIDIgMmgxMmEyIDIgMCAwIDAgMi0yVjcuNUwxNC41IDJ6Ii8+PHBvbHlsaW5lIHBvaW50cz0iMTQgMiAxNCA4IDIwIDgiLz48L3N2Zz4="

const CACHE_KEY = 'CACHE_TECHNICIANS_DATA'
const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => resolve(typeof res === 'string' ? JSON.parse(res) : res))
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

const generateCleanId = () =>
  'tech_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)

export const useTechniciansStore = defineStore('technicians', () => {
  const technicians = shallowRef([])
  const stations = shallowRef([])
  const isLoading = ref(false)

  const activeTabs = ref(['ALL'])
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'tq_m_' + Date.now(), logic: 'AND', text: '' }])
  const expandedIds = ref([])

  let inflightFetch = null
  let activeWrites = 0

  const getDefaultTabs = () => [
    { id: 'ALL', name: 'WSZYSCY', filter: 'ALL', color: '#58b347', icon: ICON_USERS, customQueries: [] },
    { id: 'SEP_ALERT', name: 'WYGASŁE SEP', filter: 'SYSTEM', color: '#ef4444', icon: ICON_ALERT, customQueries: [] },
    { id: 'CONTRACT_ALERT', name: 'WYGASAJĄCE UMOWY', filter: 'SYSTEM', color: '#f97316', icon: ICON_CONTRACT, customQueries: [] }
  ]

  const loadTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_TECHNICIANS_UI')) || {}
      const savedTabs = localStore.tabs || []

      if (savedTabs.length > 0) {
        const defaults = getDefaultTabs()
        const updatedTabs = savedTabs.map(tab => {
          const defaultEquivalent = defaults.find(d => d.id === tab.id)
          if (defaultEquivalent && (defaultEquivalent.filter === 'ALL' || defaultEquivalent.filter === 'SYSTEM')) {
            tab.filter = defaultEquivalent.filter
          }
          return tab
        })

        defaults.forEach(dTab => {
          if (!updatedTabs.find(sTab => sTab.id === dTab.id)) updatedTabs.push(dTab)
        })
        kpiTabs.value = updatedTabs
      } else {
        kpiTabs.value = getDefaultTabs()
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs()
    }
  }

  const saveTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_TECHNICIANS_UI')) || {}
      localStore.tabs = kpiTabs.value
      localStorage.setItem('EKOEN_TECHNICIANS_UI', JSON.stringify(localStore))

      const settingsStore = useSettingsStore()
      settingsStore.syncModuleState('techniciansUi', localStore, 'EKOEN_TECHNICIANS_UI')
    } catch (_) {}
  }

  const persistQuickCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        technicians: technicians.value,
        stations: stations.value.slice(0, 1000)
      }))
    } catch (_) {}
  }

  // Synchronizacja listy serwisantów ze wszystkimi powiązanymi modułami w 0 ms
  const syncTechsToOtherStores = (nextTechs) => {
    try {
      const mapStore = useMapStore()
      const scheduleStore = useScheduleStore()
      const storageStore = useStorageStore()
      const ticketsStore = useTicketsStore()

      if (Array.isArray(mapStore.techs) && mapStore.techs.length > 0) {
        mapStore.techs = nextTechs.map(t => {
          const existing = mapStore.techs.find(mt => String(mt.id) === String(t.id))
          return existing ? { ...existing, ...t, zone_geometry: t.zone_geometry || existing.zone_geometry } : t
        })
      }
      if (Array.isArray(scheduleStore.techList)) scheduleStore.techList = [...nextTechs]
      if (Array.isArray(storageStore.techs)) storageStore.techs = [...nextTechs]
      if (Array.isArray(ticketsStore.techList)) {
        ticketsStore.techList = [...nextTechs]
        ticketsStore.setupTechTabs?.()
      }
    } catch (_) {}
  }

  const fetchTechniciansData = async (silent = false) => {
    loadTabsConfiguration()

    // 1. Natychmiastowe podstawienie danych z Cache lub z MapStore (0 ms)
    if (technicians.value.length === 0) {
      try {
        const mapStore = useMapStore()
        if (mapStore.techs?.length > 0) technicians.value = [...mapStore.techs]
        if (mapStore.stations?.length > 0) stations.value = [...mapStore.stations]

        const rawCache = localStorage.getItem(CACHE_KEY)
        if (rawCache) {
          const parsed = JSON.parse(rawCache)
          if (parsed.technicians?.length > 0 && technicians.value.length === 0) {
            technicians.value = parsed.technicians
          }
          if (parsed.stations?.length > 0 && stations.value.length === 0) {
            stations.value = parsed.stations
          }
        }
      } catch (_) {}
    }

    if (technicians.value.length === 0 && !silent) {
      isLoading.value = true
    } else {
      isLoading.value = false
    }

    if (!isGasAvailable()) {
      isLoading.value = false
      return
    }

    if (silent && activeWrites > 0) return
    if (inflightFetch) return inflightFetch

    // 2. Równoległe pobranie kadr i stacji w tle zamiast sekwencyjnej kaskady
    inflightFetch = (async () => {
      try {
        const [techRes, mapRes] = await Promise.all([
          runGasCall('getTechniciansFromBase'),
          runGasCall('getMapData')
        ])

        if (activeWrites === 0) {
          const parsedTechs = Array.isArray(techRes) ? techRes : (techRes?.data || [])
          technicians.value = parsedTechs.filter(Boolean)
          syncTechsToOtherStores(technicians.value)
        }

        if (mapRes?.stations) {
          stations.value = mapRes.stations.filter(Boolean)
        }
        persistQuickCache()
      } catch (err) {
        console.error('[useTechniciansStore] Błąd pobierania danych kadr:', err)
      } finally {
        isLoading.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  const saveTechnician = (payload, onSuccess) => {
    const isEdit = Boolean(payload.id && !String(payload.id).startsWith('TECH_TMP_'))
    const stableId = isEdit ? String(payload.id) : generateCleanId()
    const techRecord = {
      ...payload,
      id: stableId,
      color: payload.zone_color || payload.color || '#3b82f6'
    }

    const prevSnapshot = [...technicians.value]

    // 1. Natychmiastowa aktualizacja stanu (0 ms, bezpieczna dla shallowRef)
    if (isEdit) {
      const idx = technicians.value.findIndex(t => String(t.id) === stableId)
      if (idx !== -1) {
        const next = [...technicians.value]
        next[idx] = { ...next[idx], ...techRecord }
        technicians.value = next
      } else {
        technicians.value = [techRecord, ...technicians.value]
      }
    } else {
      technicians.value = [techRecord, ...technicians.value]
    }

    persistQuickCache()
    syncTechsToOtherStores(technicians.value)
    if (onSuccess) onSuccess()

    if (!isGasAvailable()) return

    // 2. Kolejkowany zapis w tle z tym samym ID (pełna spójność z Code.gs)
    const plainPayload = JSON.parse(JSON.stringify(techRecord))
    activeWrites++
    enqueueSyncTask('technicians', () => runGasCall('saveTechnicianToBase', plainPayload), {
      onRollback: () => {
        technicians.value = prevSnapshot
        persistQuickCache()
        syncTechsToOtherStores(prevSnapshot)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const deleteTechnician = (id) => {
    const backup = [...technicians.value]
    technicians.value = technicians.value.filter(t => String(t.id) !== String(id))
    persistQuickCache()
    syncTechsToOtherStores(technicians.value)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('technicians', () => runGasCall('deleteTechnicianFromBase', id), {
      onRollback: () => {
        technicians.value = backup
        persistQuickCache()
        syncTechsToOtherStores(backup)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const massDeleteTechnicians = (idsArray = []) => {
    const idSet = new Set(idsArray.map(String))
    const backup = [...technicians.value]
    technicians.value = technicians.value.filter(t => !idSet.has(String(t.id)))
    persistQuickCache()
    syncTechsToOtherStores(technicians.value)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('technicians', () => runGasCall('deleteTechniciansBulk', Array.from(idsArray)), {
      onRollback: () => {
        technicians.value = backup
        persistQuickCache()
        syncTechsToOtherStores(backup)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  return {
    technicians,
    stations,
    isLoading,
    activeTabs,
    kpiTabs,
    searchQueriesMain,
    expandedIds,
    loadTabsConfiguration,
    saveTabsConfiguration,
    fetchTechniciansData,
    saveTechnician,
    deleteTechnician,
    massDeleteTechnicians
  }
})