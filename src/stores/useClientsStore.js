import { defineStore } from 'pinia'
import { shallowRef, ref } from 'vue'
import { useSettingsStore } from './useSettingsStore'
import { useMapStore } from './useMapStore'
import { useStationsStore } from './useStationsStore'
import { useOffersStore } from './useOffersStore'
import { useTicketsStore } from './useTicketsStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const ICONS = {
  users: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
  vip: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>',
  noContact: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="18" y1="8" x2="23" y2="13"></line><line x1="23" y1="8" x2="18" y2="13"></line></svg>',
  hasStation: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
  noStation: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64A9 9 0 0 1 20.77 15"/><path d="M6.16 6.16a9 9 0 1 0 12.68 12.68"/><path d="M12 2v4"/><path d="M2 2l20 20"/></svg>',
  activeTickets: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
}

const getDefaultTabs = () => [
  { id: 'ALL', name: 'WSZYSCY', filter: 'ALL', color: '#58b347', icon: ICONS.users, customQueries: [] },
  { id: 'ACTIVE_TICKETS', name: 'AKTYWNE ZGŁOSZENIA', filter: 'ACTIVE_TICKETS', color: '#ef4444', icon: ICONS.activeTickets, customQueries: [] },
  { id: 'VIP', name: 'KLIENCI VIP (SLA < 48H)', filter: 'VIP', color: '#8b5cf6', icon: ICONS.vip, customQueries: [] },
  { id: 'MISSING_CONTACT', name: 'BRAK KONTAKTU', filter: 'MISSING_CONTACT', color: '#f59e0b', icon: ICONS.noContact, customQueries: [] },
  { id: 'HAS_STATIONS', name: 'POSIADAJĄ STACJE', filter: 'HAS_STATIONS', color: '#3b82f6', icon: ICONS.hasStation, customQueries: [] },
  { id: 'NO_STATIONS', name: 'BRAK STACJI', filter: 'NO_STATIONS', color: '#64748b', icon: ICONS.noStation, customQueries: [] }
]

const CACHE_KEY = 'CACHE_CLIENTS_DATA'
const TABS_STORAGE_KEY = 'ekoen_clients_tabs'

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => {
        if (typeof res === 'string') {
          try { resolve(JSON.parse(res)) } catch (_) { resolve(res) }
        } else {
          resolve(res)
        }
      })
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

const generateUUID = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })

export const useClientsStore = defineStore('clients', () => {
  const clients = shallowRef([])
  const stations = shallowRef([])
  const isLoading = ref(false)
  const error = ref(null)

  const activeTabs = ref(['ALL'])
  const kpiTabs = ref(getDefaultTabs())
  const expandedIds = ref([])
  const searchQueriesMain = ref([{ id: 'm_' + Date.now(), logic: 'AND', text: '' }])

  let inflightFetch = null
  let activeWrites = 0

  const loadTabsConfiguration = () => {
    try {
      const savedRaw = localStorage.getItem(TABS_STORAGE_KEY)
      if (!savedRaw) {
        kpiTabs.value = getDefaultTabs()
        return
      }
      const saved = JSON.parse(savedRaw)
      if (Array.isArray(saved) && saved.length > 0) {
        const defaults = getDefaultTabs()
        const merged = saved.map(tab => {
          const def = defaults.find(d => d.id === tab.id)
          if (def && def.filter !== 'CUSTOM') {
            return { ...tab, filter: def.filter, icon: tab.icon || def.icon }
          }
          return tab
        })
        defaults.forEach(dTab => {
          if (!merged.some(s => s.id === dTab.id)) merged.push(dTab)
        })
        kpiTabs.value = merged
      } else {
        kpiTabs.value = getDefaultTabs()
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs()
    }
  }

  const saveTabsConfiguration = () => {
    try {
      const configToSave = JSON.parse(JSON.stringify(kpiTabs.value))
      localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(configToSave))

      const settingsStore = useSettingsStore()
      settingsStore.syncModuleState('clientsTabs', configToSave, TABS_STORAGE_KEY)
    } catch (_) {}
  }

  loadTabsConfiguration()

  const persistQuickCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        clients: clients.value,
        stations: stations.value.slice(0, 1200)
      }))
    } catch (_) {}
  }

  // Rozgłaszanie aktualnej listy klientów do sąsiednich modułów (0 ms)
  const syncClientsToOtherStores = (nextClients) => {
    try {
      const mapStore = useMapStore()
      const stationsStore = useStationsStore()
      const offersStore = useOffersStore()

      if (Array.isArray(mapStore.clients)) mapStore.clients = [...nextClients]
      if (Array.isArray(stationsStore.clients)) stationsStore.clients = [...nextClients]
      if (Array.isArray(offersStore.clients)) offersStore.clients = [...nextClients]
    } catch (_) {}
  }

  const fetchClientsData = async (silent = false) => {
    loadTabsConfiguration()
    error.value = null

    // 1. Natychmiastowy odczyt z pamięci MapStore / StationsStore lub Cache (0 ms)
    if (clients.value.length === 0) {
      try {
        const mapStore = useMapStore()
        const stationsStore = useStationsStore()

        if (mapStore.clients?.length > 0) clients.value = [...mapStore.clients]
        else if (stationsStore.clients?.length > 0) clients.value = [...stationsStore.clients]

        if (mapStore.stations?.length > 0) stations.value = [...mapStore.stations]
        else if (stationsStore.stations?.length > 0) stations.value = [...stationsStore.stations]

        const cachedRaw = localStorage.getItem(CACHE_KEY)
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw)
          if (clients.value.length === 0 && parsed.clients?.length) clients.value = parsed.clients
          if (stations.value.length === 0 && parsed.stations?.length) stations.value = parsed.stations
        }
      } catch (_) {}
    }

    if (clients.value.length === 0 && !silent) {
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

    // 2. Pobranie świeżych danych w tle
    inflightFetch = (async () => {
      try {
        const res = await runGasCall('getClientsData')
        if (res && res.success) {
          if (activeWrites === 0) {
            clients.value = (res.data?.clients || res.clients || []).filter(Boolean)
            syncClientsToOtherStores(clients.value)
          }
          stations.value = (res.data?.stations || res.stations || []).filter(Boolean)
          persistQuickCache()
        } else if (!clients.value.length) {
          error.value = res?.error || 'Odpowiedź serwera nie zawiera danych.'
        }
      } catch (err) {
        if (!clients.value.length) {
          error.value = err?.message || 'Błąd połączenia z bazą.'
        }
        console.error('[useClientsStore] Błąd pobierania klientów:', err)
      } finally {
        isLoading.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  // Optymistyczny zapis ze stałym UUID na frontendzie i w Google Sheets (0 ms + kolejka FIFO)
  const saveClientToBase = (payload) => {
    if (!payload?.name) return

    const rawId = String(payload.id || '').trim()
    const isTempId = !rawId || rawId.startsWith('CLI_TMP_') || rawId.startsWith('client_')
    const stableId = isTempId ? generateUUID() : rawId
    const cleanNameLow = String(payload.name || '').trim().toLowerCase()
    const resolvedColor = payload.color_hex || payload.color || '#58b347'

    const clientRecord = {
      ...payload,
      id: stableId,
      name: String(payload.name).trim(),
      color: resolvedColor,
      color_hex: resolvedColor,
      created_at: payload.created_at || new Date().toISOString()
    }

    const prevClients = [...clients.value]
    const nextList = [...clients.value]

    const existingIdx = nextList.findIndex(c =>
      (c.id && String(c.id) === stableId) ||
      (rawId && String(c.id) === rawId) ||
      (isTempId && String(c.id || '').startsWith('CLI_TMP_') && String(c.name || '').trim().toLowerCase() === cleanNameLow)
    )

    if (existingIdx > -1) {
      nextList[existingIdx] = { ...nextList[existingIdx], ...clientRecord }
    } else {
      nextList.unshift(clientRecord)
    }

    clients.value = nextList
    persistQuickCache()
    syncClientsToOtherStores(nextList)

    if (!isGasAvailable()) return

    const plainPayload = JSON.parse(JSON.stringify(clientRecord))
    activeWrites++
    enqueueSyncTask('clients', () => runGasCall('saveClientToBase', plainPayload), {
      onRollback: () => {
        clients.value = prevClients
        persistQuickCache()
        syncClientsToOtherStores(prevClients)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const deleteClientFromBase = (id) => {
    const targetId = String(id || '').trim()
    if (!targetId) return

    const prevClients = [...clients.value]
    const nextList = clients.value.filter(c => String(c.id) !== targetId)
    clients.value = nextList
    expandedIds.value = expandedIds.value.filter(eid => String(eid) !== targetId)

    persistQuickCache()
    syncClientsToOtherStores(nextList)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('clients', () => runGasCall('deleteClientFromBase', targetId), {
      onRollback: () => {
        clients.value = prevClients
        persistQuickCache()
        syncClientsToOtherStores(prevClients)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  // Natychmiastowe (0 ms) scalenie duplikatów firmy we wszystkich modułach + kolejka FIFO w tle
  const mergeClients = async (sourceClient, targetClient) => {
    if (!sourceClient || !targetClient) {
      return { success: false, error: 'Brak danych klienta źródłowego lub docelowego.' }
    }
    const srcName = String(sourceClient.name || '').trim()
    const tgtName = String(targetClient.name || '').trim()
    const oldId = String(sourceClient.id || '').trim()
    const tgtId = String(targetClient.id || '').trim()

    if (!srcName || !tgtName || srcName.toLowerCase() === tgtName.toLowerCase()) {
      return { success: false, error: 'Wybierz dwie różne nazwy firmy.' }
    }

    const prevClients = [...clients.value]
    const prevStations = [...stations.value]

    const matchesSource = (val) => {
      const vLow = String(val || '').trim().toLowerCase()
      return vLow === srcName.toLowerCase() || (oldId && vLow === oldId.toLowerCase())
    }

    // 1. Natychmiastowa podmiana w pamięci (0 ms)
    stations.value = stations.value.map(st =>
      matchesSource(st.client_id || st.clientId || st.client_name)
        ? { ...st, client_id: tgtId || tgtName, client_name: tgtName }
        : st
    )

    clients.value = clients.value.filter(
      c => String(c.id) !== oldId && String(c.name || '').trim().toLowerCase() !== srcName.toLowerCase()
    )
    expandedIds.value = expandedIds.value.filter(eid => String(eid) !== oldId)

    persistQuickCache()
    syncClientsToOtherStores(clients.value)

    // Aktualizacja stacji, ofert i zgłoszeń w pozostałych otwartych store'ach
    try {
      const mapStore = useMapStore()
      if (Array.isArray(mapStore.stations)) {
        mapStore.stations = mapStore.stations.map(st =>
          matchesSource(st.client_id || st.client_name) ? { ...st, client_id: tgtId || tgtName, client_name: tgtName } : st
        )
      }
      const stationsStore = useStationsStore()
      if (Array.isArray(stationsStore.stations)) {
        stationsStore.stations = stationsStore.stations.map(st =>
          matchesSource(st.client_id || st.client_name) ? { ...st, client_id: tgtId || tgtName, client_name: tgtName } : st
        )
      }
      const offersStore = useOffersStore()
      if (Array.isArray(offersStore.offers)) {
        offersStore.offers.forEach(o => {
          if (matchesSource(o.client_name) || matchesSource(o.client_id)) {
            o.client_name = tgtName
            if (tgtId) o.client_id = tgtId
          }
        })
      }
      const ticketsStore = useTicketsStore()
      if (Array.isArray(ticketsStore.tickets)) {
        ticketsStore.tickets.forEach(t => {
          if (matchesSource(t.client)) t.client = tgtName
        })
      }
    } catch (_) {}

    const summaryMsg = `Scalono "${srcName}" → "${tgtName}".`
    if (!isGasAvailable()) {
      return { success: true, message: summaryMsg }
    }

    // 2. Kolejkowany zapis w Arkuszu Google w tle
    activeWrites++
    enqueueSyncTask(
      'clients',
      () => runGasCall('mergeClientsInBase', oldId, srcName, tgtId, tgtName),
      {
        onRollback: () => {
          clients.value = prevClients
          stations.value = prevStations
          persistQuickCache()
          syncClientsToOtherStores(prevClients)
        }
      }
    ).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      if (activeWrites === 0) fetchClientsData(true)
    })

    return { success: true, message: summaryMsg }
  }

  const syncClientsFromStations = async () => {
    if (!isGasAvailable()) return 0
    const addedCount = await runGasCall('syncClientsFromStations')
    if (Number(addedCount) > 0) {
      await fetchClientsData(true)
    }
    return Number(addedCount) || 0
  }

  return {
    clients,
    stations,
    isLoading,
    error,
    activeTabs,
    kpiTabs,
    expandedIds,
    searchQueriesMain,
    loadTabsConfiguration,
    saveTabsConfiguration,
    fetchClientsData,
    saveClientToBase,
    deleteClientFromBase,
    mergeClients,
    syncClientsFromStations
  }
})