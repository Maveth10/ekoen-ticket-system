import { defineStore } from 'pinia'
import { shallowRef, ref, watch } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useMapStore } from './useMapStore'
import { useStationsStore } from './useStationsStore'
import { useOffersStore } from './useOffersStore'
import { useTicketsStore } from './useTicketsStore'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'

const ICONS = {
  users: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>',
  vip: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>',
  noContact: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="8.5" cy="7" r="4"></circle><line x1="18" y1="8" x2="23" y2="13"></line><line x1="23" y1="8" x2="18" y2="13"></line></svg>',
  hasStation: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>',
  noStation: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64A9 9 0 0 1 20.77 15"/><path d="M6.16 6.16a9 9 0 1 0 12.68 12.68"/><path d="M12 2v4"/><path d="M2 2l20 20"/></svg>',
  activeTickets: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  noNip: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="9" x2="17" y2="9"/><line x1="7" y1="13" x2="13" y2="13"/></svg>'
}

const CACHE_KEY = 'CACHE_CLIENTS_DATA'
export const CLIENTS_UI_KEY = 'EKOEN_CLIENTS_UI'
const LEGACY_TABS_KEY = 'ekoen_clients_tabs'

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (!isGasAvailable()) {
      resolve({ __mockSkipped: true })
      return
    }
    const runner = google.script.run
      .withSuccessHandler(res => {
        const parsed = typeof res === 'string' ? (() => { try { return JSON.parse(res) } catch (_) { return res } })() : res
        if (parsed && parsed.success === false) {
          reject(new Error(parsed.error || parsed.message || `Błąd GAS (${fnName})`))
          return
        }
        resolve(parsed)
      })
      .withFailureHandler(err => reject(err))

    const fnRef = runner[fnName]
    if (typeof fnRef !== 'function') {
      resolve({ __mockSkipped: true })
      return
    }
    fnRef(...args)
  })

  const generateUUID = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })

  export const cleanNipString = (raw) => {
    const s = String(raw ?? '').replace(/^NIP\s*:?\s*/i, '').trim().toUpperCase()
    if (!s || s === '-' || s === 'BRAK' || s === 'NULL' || s === 'UNDEFINED') return ''
    return s.replace(/\s+/g, '')
  }
  
  export const extractLegacyNipFromNotes = (notesStr) => {
    const txt = String(notesStr || '')
    if (!txt) return ''
    const m = txt.match(/(?:^|[\s,;•|])NIP\s*:?\s*((?:[A-Z]{2}\s*)?(?:\d[\s-]*){10})(?=$|[\s,;•|])/i)
    return m && m[1] ? cleanNipString(m[1]) : ''
  }
  
  export const CLIENT_CONTRACT_TERMS_OPTIONS = [
    { id: 'OPERATOR', label: 'Operator' },
    { id: 'DZIERZAWA', label: 'Dzierżawa' },
    { id: 'OFERTA', label: 'Oferta' },
    { id: 'UMOWA_SLA', label: 'Umowa SLA' }
  ]
  
  const VALID_CONTRACT_TERM_IDS = new Set(CLIENT_CONTRACT_TERMS_OPTIONS.map(o => o.id))
  
  export const parseClientContractTerms = (raw) => {
    const tokens = Array.isArray(raw)
      ? raw
      : String(raw || '').split(/[,;|/]+/)
  
    const out = []
    tokens.forEach(tok => {
      const clean = String(tok || '')
        .trim()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase()
        .replace(/\s+/g, '_')
      if (!clean || clean === '-') return
  
      let canonical = clean
      if (clean.includes('OPERATOR')) canonical = 'OPERATOR'
      else if (clean.includes('DZIERZ')) canonical = 'DZIERZAWA'
      else if (clean.includes('OFERT')) canonical = 'OFERTA'
      else if (clean.includes('SLA')) canonical = 'UMOWA_SLA'
  
      if (VALID_CONTRACT_TERM_IDS.has(canonical) && !out.includes(canonical)) {
        out.push(canonical)
      }
    })
    return out
  }
  
  export const serializeClientContractTerms = (raw) =>
    parseClientContractTerms(raw).join(',')
  
  export const normalizeClientDateIso = (rawVal) => {
    const s = String(rawVal ?? '').trim()
    if (!s || s === '-' || s === 'NULL' || s === 'UNDEFINED') return ''
    if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
      const d = new Date(s)
      if (!isNaN(d.getTime())) {
        const yr = d.getFullYear()
        const mo = String(d.getMonth() + 1).padStart(2, '0')
        const dy = String(d.getDate()).padStart(2, '0')
        return `${yr}-${mo}-${dy}`
      }
    }
    const mIso = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
    if (mIso) return `${mIso[1]}-${String(mIso[2]).padStart(2, '0')}-${String(mIso[3]).padStart(2, '0')}`
    const mPl = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/)
    if (mPl) return `${mPl[3]}-${String(mPl[2]).padStart(2, '0')}-${String(mPl[1]).padStart(2, '0')}`
    return ''
  }
  
  export const formatClientDatePl = (isoStr) => {
    const iso = normalizeClientDateIso(isoStr)
    if (!iso) return ''
    const [y, m, d] = iso.split('-')
    return `${d}.${m}.${y}`
  }
  
  export const evaluateClientContractStatus = (client) => {
    const isIndefinite = Boolean(
      client?.contract_indefinite === true ||
      String(client?.contract_indefinite || '').trim().toUpperCase() === 'TAK'
    )
    const fromIso = normalizeClientDateIso(client?.contract_from)
    const untilIso = isIndefinite ? '' : normalizeClientDateIso(client?.contract_until)
  
    if (isIndefinite) {
      return {
        hasPeriod: true,
        state: 'INDEFINITE',
        isIndefinite: true,
        fromIso,
        untilIso: '',
        daysLeft: null,
        shortLabel: 'Bezterminowa',
        fullLabel: fromIso ? `Bezterminowa (od ${formatClientDatePl(fromIso)})` : 'Umowa bezterminowa'
      }
    }
  
    if (!fromIso && !untilIso) {
      return {
        hasPeriod: false,
        state: 'NONE',
        isIndefinite: false,
        fromIso: '',
        untilIso: '',
        daysLeft: null,
        shortLabel: '',
        fullLabel: ''
      }
    }
  
    let daysLeft = null
    let state = 'ACTIVE'
    if (untilIso) {
      const now = new Date()
      const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      const [uy, um, ud] = untilIso.split('-').map(Number)
      const untilMidnight = new Date(uy, (um || 1) - 1, ud || 1).getTime()
      daysLeft = Math.round((untilMidnight - todayMidnight) / 86400000)
      if (daysLeft < 0) state = 'EXPIRED'
      else if (daysLeft <= 60) state = 'EXPIRING_SOON'
    }
  
    let shortLabel = ''
    if (state === 'EXPIRED') {
      shortLabel = `Wygasła ${formatClientDatePl(untilIso)}`
    } else if (state === 'EXPIRING_SOON') {
      shortLabel = `Do ${formatClientDatePl(untilIso)} (${daysLeft}d)`
    } else if (fromIso && untilIso) {
      shortLabel = `${formatClientDatePl(fromIso)} – ${formatClientDatePl(untilIso)}`
    } else if (untilIso) {
      shortLabel = `Do ${formatClientDatePl(untilIso)}`
    } else {
      shortLabel = `Od ${formatClientDatePl(fromIso)}`
    }
  
    const fullLabel = fromIso && untilIso
      ? `${formatClientDatePl(fromIso)} – ${formatClientDatePl(untilIso)}`
      : shortLabel
  
    return {
      hasPeriod: true,
      state,
      isIndefinite: false,
      fromIso,
      untilIso,
      daysLeft,
      shortLabel,
      fullLabel
    }
  }

export const useClientsStore = defineStore('clients', () => {
  const authStore = useAuthStore()
  const settingsStore = useSettingsStore()

  const readInitialUi = () => {
    try {
      return JSON.parse(localStorage.getItem(CLIENTS_UI_KEY) || '{}') || {}
    } catch (_) {
      return {}
    }
  }
  const initialUi = readInitialUi()

  const getStoreAccentHex = () => {
    if (!authStore.isDev) return '#58b347'
    const candidate = String(settingsStore.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  }

  const getDefaultTabs = () => [
    { id: 'ALL', name: 'WSZYSCY', filter: 'ALL', color: getStoreAccentHex(), icon: ICONS.users, customQueries: [] },
    { id: 'ACTIVE_TICKETS', name: 'AKTYWNE ZGŁOSZENIA', filter: 'ACTIVE_TICKETS', color: '#ef4444', icon: ICONS.activeTickets, customQueries: [] },
    { id: 'VIP', name: 'KLIENCI VIP (SLA < 48H)', filter: 'VIP', color: '#8b5cf6', icon: ICONS.vip, customQueries: [] },
    { id: 'MISSING_NIP', name: 'BRAK NIP', filter: 'MISSING_NIP', color: '#0ea5e9', icon: ICONS.noNip, customQueries: [] },
    { id: 'MISSING_CONTACT', name: 'BRAK KONTAKTU', filter: 'MISSING_CONTACT', color: '#f59e0b', icon: ICONS.noContact, customQueries: [] },
    { id: 'HAS_STATIONS', name: 'POSIADAJĄ STACJE', filter: 'HAS_STATIONS', color: '#3b82f6', icon: ICONS.hasStation, customQueries: [] },
    { id: 'NO_STATIONS', name: 'BRAK STACJI', filter: 'NO_STATIONS', color: '#64748b', icon: ICONS.noStation, customQueries: [] }
  ]

  const clients = shallowRef([])
  const stations = shallowRef([])
  const isLoading = ref(false)
  const error = ref(null)

  const activeTabs = ref(
    Array.isArray(initialUi.active_tabs) && initialUi.active_tabs.length > 0
      ? initialUi.active_tabs
      : ['ALL']
  )
  const kpiTabs = ref(getDefaultTabs())
  const expandedIds = ref(Array.isArray(initialUi.expanded_ids) ? initialUi.expanded_ids : [])
  const searchQueriesMain = ref([{ id: 'm_' + Date.now(), logic: 'AND', text: '' }])

  let inflightFetch = null
  let activeWrites = 0
  let writeVersion = 0

  watch(
    () => [authStore.isDev, settingsStore.mainColor],
    () => {
      const allTab = kpiTabs.value.find(t => t.id === 'ALL')
      if (allTab) allTab.color = getStoreAccentHex()
    }
  )

  const loadTabsConfiguration = () => {
    try {
      const uiSaved = JSON.parse(localStorage.getItem(CLIENTS_UI_KEY) || '{}') || {}
      let savedTabs = Array.isArray(uiSaved.clients_tabs) && uiSaved.clients_tabs.length > 0
        ? uiSaved.clients_tabs
        : null

      if (!savedTabs) {
        const legacyRaw = localStorage.getItem(LEGACY_TABS_KEY)
        if (legacyRaw) savedTabs = JSON.parse(legacyRaw)
      }

      const defaults = getDefaultTabs()
      if (Array.isArray(savedTabs) && savedTabs.length > 0) {
        const merged = savedTabs.map(tab => {
          const def = defaults.find(d => d.id === tab.id)
          if (def && def.filter !== 'CUSTOM') {
            return {
              ...tab,
              filter: def.filter,
              icon: tab.icon || def.icon,
              color: tab.id === 'ALL' ? def.color : tab.color
            }
          }
          return tab
        })
        defaults.forEach(dTab => {
          if (!merged.some(s => s.id === dTab.id)) merged.push(dTab)
        })
        kpiTabs.value = merged
      } else {
        kpiTabs.value = defaults
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs()
    }
  }

  const saveTabsConfiguration = (extraState = {}) => {
    try {
      const existing = JSON.parse(localStorage.getItem(CLIENTS_UI_KEY) || '{}') || {}
      const cleanTabs = JSON.parse(JSON.stringify(kpiTabs.value || []))
      const updated = {
        ...existing,
        ...extraState,
        active_tabs: activeTabs.value || ['ALL'],
        expanded_ids: expandedIds.value || [],
        clients_tabs: cleanTabs
      }
      localStorage.setItem(CLIENTS_UI_KEY, JSON.stringify(updated))
      localStorage.setItem(LEGACY_TABS_KEY, JSON.stringify(cleanTabs))

      settingsStore.syncModuleState('clientsUi', updated, CLIENTS_UI_KEY)
      settingsStore.syncModuleState('clientsTabs', cleanTabs, LEGACY_TABS_KEY)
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

  const normalizeClientsCollection = (rawList = []) => {
    const offerNipByName = new Map()
    try {
      const offersStore = useOffersStore()
      ;(offersStore.offers || []).forEach(o => {
        const oName = String(o?.client_name || o?.client || '').trim().toLowerCase()
        const oNip = cleanNipString(o?.client_nip || o?.nip)
        if (oName && oNip && !offerNipByName.has(oName)) {
          offerNipByName.set(oName, oNip)
        }
      })
    } catch (_) {}

    return (rawList || []).filter(Boolean).map(c => {
      const nameLow = String(c.name || '').trim().toLowerCase()
      const resolvedNip =
        cleanNipString(c.nip ?? c.tax_id ?? c.vat_id) ||
        extractLegacyNipFromNotes(c.notes) ||
        (nameLow ? (offerNipByName.get(nameLow) || '') : '')

        const isIndef = c.contract_indefinite === true || String(c.contract_indefinite || '').trim().toUpperCase() === 'TAK'
        return {
          ...c,
          custom_name: String(c.custom_name || '').trim(),
          nip: resolvedNip,
          contract_terms: serializeClientContractTerms(c.contract_terms),
          contract_from: normalizeClientDateIso(c.contract_from),
          contract_until: isIndef ? '' : normalizeClientDateIso(c.contract_until),
          contract_indefinite: isIndef ? 'TAK' : 'NIE'
        }
      })
    }

  // Rozgłaszanie aktualnej listy klientów do sąsiednich modułów w 0 ms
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

        if (mapStore.clients?.length > 0) clients.value = normalizeClientsCollection(mapStore.clients)
        else if (stationsStore.clients?.length > 0) clients.value = normalizeClientsCollection(stationsStore.clients)

        if (mapStore.stations?.length > 0) stations.value = [...mapStore.stations]
        else if (stationsStore.stations?.length > 0) stations.value = [...stationsStore.stations]

        const cachedRaw = localStorage.getItem(CACHE_KEY)
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw)
          if (clients.value.length === 0 && parsed.clients?.length) {
            clients.value = normalizeClientsCollection(parsed.clients)
          }
          if (stations.value.length === 0 && parsed.stations?.length) stations.value = parsed.stations
        }
      } catch (_) {}
    }

    isLoading.value = clients.value.length === 0 && !silent

    if (!isGasAvailable()) {
      isLoading.value = false
      return
    }

    if (activeWrites > 0 || isChannelBusy('clients')) {
      isLoading.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    const fetchStartVersion = writeVersion

    // 2. Pobranie świeżych danych z ochroną przed nadpisaniem zmian 0 ms
    inflightFetch = (async () => {
      try {
        const res = await runGasCall('getClientsData')
        if (res && !res.__mockSkipped && res.success !== false) {
          if (activeWrites === 0 && writeVersion === fetchStartVersion) {
            clients.value = normalizeClientsCollection(res.data?.clients || res.clients || [])
            syncClientsToOtherStores(clients.value)
          }
          const srvStations = (res.data?.stations || res.stations || []).filter(Boolean)
          if (srvStations.length > 0 && activeWrites === 0) {
            stations.value = srvStations
          }
          persistQuickCache()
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
  const saveClientToBase = (payload, onRollbackNotify) => {
    if (!payload?.name) return

    const rawId = String(payload.id || '').trim()
    const isTempId = !rawId || rawId.startsWith('CLI_TMP_') || rawId.startsWith('client_')
    const stableId = isTempId ? generateUUID() : rawId
    const cleanNameLow = String(payload.name || '').trim().toLowerCase()
    const resolvedColor = payload.color_hex || payload.color || getStoreAccentHex()

    const isIndef = payload.contract_indefinite === true || String(payload.contract_indefinite || '').trim().toUpperCase() === 'TAK'
    const clientRecord = {
      ...payload,
      id: stableId,
      name: String(payload.name).trim(),
      custom_name: String(payload.custom_name || '').trim(),
      nip: cleanNipString(payload.nip),
      city: String(payload.city || '').trim(),
      address: String(payload.address || '').trim(),
      client_type: payload.client_type || 'COMPANY',
      contract_terms: serializeClientContractTerms(payload.contract_terms),
      contract_from: normalizeClientDateIso(payload.contract_from),
      contract_until: isIndef ? '' : normalizeClientDateIso(payload.contract_until),
      contract_indefinite: isIndef ? 'TAK' : 'NIE',
      color: resolvedColor,
      color_hex: resolvedColor,
      created_at: payload.created_at || new Date().toISOString()
    }

    const prevClients = [...clients.value]
    const nextList = [...clients.value]
    writeVersion++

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
      onRollback: (err) => {
        writeVersion++
        clients.value = prevClients
        persistQuickCache()
        syncClientsToOtherStores(prevClients)
        if (onRollbackNotify) onRollbackNotify(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const deleteClientFromBase = (id, onRollbackNotify) => {
    const targetId = String(id || '').trim()
    if (!targetId) return

    const prevClients = [...clients.value]
    writeVersion++

    const nextList = clients.value.filter(c => String(c.id) !== targetId)
    clients.value = nextList
    expandedIds.value = expandedIds.value.filter(eid => String(eid) !== targetId)

    persistQuickCache()
    syncClientsToOtherStores(nextList)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('clients', () => runGasCall('deleteClientFromBase', targetId), {
      onRollback: (err) => {
        writeVersion++
        clients.value = prevClients
        persistQuickCache()
        syncClientsToOtherStores(prevClients)
        if (onRollbackNotify) onRollbackNotify(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  // Natychmiastowe (0 ms) scalenie duplikatów firmy we wszystkich modułach + kolejka FIFO w tle
  const mergeClients = async (sourceClient, targetClient, onRollbackNotify) => {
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
    writeVersion++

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

    clients.value = clients.value
      .filter(c => String(c.id) !== oldId && String(c.name || '').trim().toLowerCase() !== srcName.toLowerCase())
      .map(c => {
        const isTarget = String(c.id) === tgtId || String(c.name || '').trim().toLowerCase() === tgtName.toLowerCase()
        if (!isTarget) return c
        return {
          ...c,
          custom_name: c.custom_name || sourceClient.custom_name || '',
          nip: c.nip || cleanNipString(sourceClient.nip) || '',
          city: c.city || sourceClient.city || '',
          address: c.address || sourceClient.address || '',
          contract_terms: c.contract_terms || sourceClient.contract_terms || '',
          contract_from: c.contract_from || sourceClient.contract_from || '',
          contract_until: c.contract_until || sourceClient.contract_until || '',
          contract_indefinite: (c.contract_indefinite === 'TAK' || c.contract_until) ? c.contract_indefinite : (sourceClient.contract_indefinite || 'NIE')
        }
      })
    expandedIds.value = expandedIds.value.filter(eid => String(eid) !== oldId)

    persistQuickCache()
    syncClientsToOtherStores(clients.value)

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
        offersStore.offers = offersStore.offers.map(o =>
          (matchesSource(o.client_name) || matchesSource(o.client_id))
            ? { ...o, client_name: tgtName, client_id: tgtId || o.client_id }
            : o
        )
      }
      const ticketsStore = useTicketsStore()
      if (Array.isArray(ticketsStore.tickets)) {
        ticketsStore.tickets = ticketsStore.tickets.map(t =>
          matchesSource(t.client) ? { ...t, client: tgtName } : t
        )
      }
    } catch (_) {}

    const summaryMsg = `Scalono "${srcName}" → "${tgtName}".`
    if (!isGasAvailable()) {
      return { success: true, message: summaryMsg }
    }

    // 2. Kolejkowany zapis w Arkuszu Google w tle bez mrożenia interfejsu
    activeWrites++
    enqueueSyncTask(
      'clients',
      () => runGasCall('mergeClientsInBase', oldId, srcName, tgtId, tgtName),
      {
        onRollback: (err) => {
          writeVersion++
          clients.value = prevClients
          stations.value = prevStations
          persistQuickCache()
          syncClientsToOtherStores(prevClients)
          if (onRollbackNotify) onRollbackNotify(err)
        }
      }
    ).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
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