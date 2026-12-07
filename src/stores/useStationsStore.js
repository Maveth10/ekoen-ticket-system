import { defineStore } from 'pinia'
import { ref, shallowRef, computed, watch } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useMapStore } from './useMapStore'
import { useTicketsStore, parseStationTicketCode } from './useTicketsStore'
import { enqueueSyncTask, isChannelBusy, setSystemDictionaries } from '../composables/useModalIntelligence'
import { useTicketAutoStatus } from '../composables/useTicketAutoStatus'

const ICON_STATIONS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGxpbmUgeDE9IjgiIHkxPSI2IiB4Mj0iMjEiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIxMiIgeDI9IjIxIiB5Mj0iMTIiLz48bGluZSB4MT0iOCIgeTE9IjE4IiB4Mj0iMjEiIHkyPSIxOCIvPjxsaW5lIHgxPSIzIiB5MT0iNiIgeDI9IjMuMDEiIHkyPSI2Ii8+PGxpbmUgeDE9IjMiIHkxPSIxMiIgeDI9IjMuMDEiIHkyPSIxMiIvPjxsaW5lIHgxPSIzIiB5MT0iMTgiIHgyPSIzLjAxIiB5Mj0iMTgiLz48L3N2Zz4="
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_GPS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cGF0aCBkPSJtMTYuMiA3LjgtMiA2LjMtNi40IDIuMSAyLTYuM3oiLz48L3N2Zz4="
const ICON_MUTE = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTExIDVMNiA5SDJ2Nmg0bDUgNFY1eiIvPjxsaW5lIHgxPSIyMyIgeTE9IjkiIHgyPSIxNyIgeTI9IjE1Ii8+PGxpbmUgeDE9IjE3IiB5MT0iOSIgeDI9IjIzIiB5Mj0iMTUiLz48L3N2Zz4="
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="
const ICON_HUB = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMyIvPjxjaXJjbGUgY3g9IjE5IiBjeT0iNSIgcj0iMiIvPjxjaXJjbGUgY3g9IjUiIGN5PSI1IiByPSIyIi8+PGNpcmNsZSBjeD0iMTkiIGN5PSIxOSIgcj0iMiIvPjxjaXJjbGUgY3g9IjUiIGN5PSIxOSIgcj0iMiIvPjxsaW5lIHgxPSIxNC4yIiB5MT0iOS44IiB4Mj0iMTcuNSIgeTI9IjYuNSIvPjxsaW5lIHgxPSI5LjgiIHkxPSI5LjgiIHgyPSI2LjUiIHkyPSI2LjUiLz48bGluZSB4MT0iMTQuMiIgeTE9IjE0LjIiIHgyPSIxNy41IiB5Mj0iMTcuNSIvPjxsaW5lIHgxPSI5LjgiIHkxPSIxNC4yIiB4Mj0iNi41IiB5Mj0iMTcuNSIvPjwvc3ZnPg=="
const ICON_CONTRACT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE0LjUgMkg2YTIgMiAwIDAgMC0yIDJ2MTZhMiAyIDAgMCAwIDIgMmgxMmEyIDIgMCAwIDAgMi0yVjcuNUwxNC41IDJ6Ii8+PHBvbHlsaW5lIHBvaW50cz0iMTQgMiAxNCA4IDIwIDgiLz48L3N2Zz4="

const CACHE_KEY = 'CACHE_STATIONS_DATA'
const EKOEN_INFRA_CACHE_KEY = 'CACHE_EKOEN_INFRA_V1'
export const STATIONS_UI_KEY = 'EKOEN_STATIONS_UI'

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (!isGasAvailable()) {
      resolve({ __mockSkipped: true })
      return
    }
    const runner = google.script.run
      .withSuccessHandler(res => {
        const parsed = typeof res === 'string' ? JSON.parse(res) : res
        if (parsed && parsed.success === false) {
          reject(new Error(parsed.message || parsed.error || `Błąd GAS (${fnName})`))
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

export const parseUnitSatellites = (unit) => {
  if (!unit) return []
  if (Array.isArray(unit.satellites)) return unit.satellites
  if (typeof unit.satellites_json === 'string' && unit.satellites_json.trim().startsWith('[')) {
    try { return JSON.parse(unit.satellites_json) } catch (_) { return [] }
  }
  return []
}

export const parseUnitContractTags = (unit) => {
  if (!unit) return []
  if (Array.isArray(unit.contract_tags)) return unit.contract_tags
  if (typeof unit.contract_tags_json === 'string' && unit.contract_tags_json.trim().startsWith('[')) {
    try { return JSON.parse(unit.contract_tags_json) } catch (_) { return [] }
  }
  return []
}

const hydrateEkoenUnit = (u) => ({
  ...u,
  satellites: parseUnitSatellites(u),
  contract_tags: parseUnitContractTags(u)
})

export const useStationsStore = defineStore('stations', () => {
  const authStore = useAuthStore()
  const settingsStore = useSettingsStore()

  const stations = shallowRef([])
  const ekoenUnits = shallowRef([])
  const clients = shallowRef([])
  const techList = shallowRef([])
  const tickets = shallowRef([])
  const countryPolygons = shallowRef([])

  const readInitialUi = () => {
    try {
      return JSON.parse(localStorage.getItem(STATIONS_UI_KEY) || '{}') || {}
    } catch (_) {
      return {}
    }
  }
  const initialUi = readInitialUi()

  const isLoading = ref(false)
  const activeModule = ref('ekoenergetyka')

  const activeTabs = ref(
    Array.isArray(initialUi.active_tabs) && initialUi.active_tabs.length > 0
      ? initialUi.active_tabs
      : ['ALL']
  )
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'sq_' + Date.now(), logic: 'AND', text: '' }])
  const mutedIds = ref(new Set(Array.isArray(initialUi.muted_ids) ? initialUi.muted_ids : []))
  const expandedHubIds = ref(Array.isArray(initialUi.expanded_hubs) ? initialUi.expanded_hubs : [])

  let inflightFetch = null
  let geoJsonLoaded = false
  let activeWrites = 0
  let writeVersion = 0

  const getStoreAccentHex = () => {
    if (!authStore.isDev) return '#58b347'
    const candidate = String(settingsStore.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  }

  const getDefaultTabs = (mod = activeModule.value) => {
    const userAccent = getStoreAccentHex()

    if (mod === 'ekoen') {
      return [
        { id: 'ALL', name: 'INFRASTRUKTURA EKOEN', filter: 'ALL', color: userAccent, icon: ICON_STATIONS, customQueries: [] },
        { id: 'EKO_HUBS', name: 'HUBY + SATELITY', filter: 'EKO_HUBS', color: '#6366f1', icon: ICON_HUB, customQueries: [] },
        { id: 'EKO_OWNED', name: 'WŁASNE EKOEN', filter: 'EKO_OWNED', color: '#10b981', icon: ICON_STATIONS, customQueries: [] },
        { id: 'EKO_LEASED', name: 'WYNAJEM / DZIERŻAWA', filter: 'EKO_LEASED', color: '#0ea5e9', icon: ICON_CONTRACT, customQueries: [] },
        { id: 'EKO_CLIENT_MAINT', name: 'UTRZYMANIE KLIENTA', filter: 'EKO_CLIENT_MAINT', color: '#f59e0b', icon: ICON_USER, customQueries: [] },
        { id: 'AWARIE', name: 'ZGŁOSZONE AWARIE', filter: 'AWARIE', color: '#ef4444', icon: ICON_ALERT, customQueries: [] }
      ]
    }

    return [
      { id: 'ALL', name: 'STACJE W BAZIE', filter: 'ALL', color: userAccent, icon: ICON_STATIONS, customQueries: [] },
      { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
      { id: 'AWARIE', name: 'ZGŁOSZONE AWARIE', filter: 'AWARIE', color: '#ef4444', icon: ICON_ALERT, customQueries: [] },
      { id: 'NO_GPS', name: 'BRAKI GPS', filter: 'NO_GPS', color: '#f59e0b', icon: ICON_GPS, customQueries: [] },
      { id: 'MUTED', name: 'WYCISZONE', filter: 'MUTED', color: '#94a3b8', icon: ICON_MUTE, customQueries: [] }
    ]
  }

  watch(
    () => [authStore.isDev, settingsStore.mainColor],
    () => {
      const allTab = kpiTabs.value.find(t => t.id === 'ALL')
      if (allTab) allTab.color = getStoreAccentHex()
    }
  )

  const loadTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem(STATIONS_UI_KEY)) || {}
      const modKey = `tabs_${activeModule.value}`
      const fallbackLegacy = activeModule.value === 'ekoenergetyka'
        ? (localStore.tabs || localStore.stations_tabs || [])
        : []
      const savedTabs = Array.isArray(localStore[modKey]) && localStore[modKey].length > 0
        ? localStore[modKey]
        : fallbackLegacy

      const defaults = getDefaultTabs(activeModule.value)
      const systemFilterTypes = ['AWARIE', 'NO_GPS', 'MUTED', 'ALL', 'EKO_HUBS', 'EKO_OWNED', 'EKO_LEASED', 'EKO_CLIENT_MAINT']

      if (savedTabs.length > 0) {
        const updatedTabs = savedTabs.map(tab => {
          const defaultEquivalent = defaults.find(d => d.id === tab.id)
          if (defaultEquivalent && systemFilterTypes.includes(defaultEquivalent.filter)) {
            return {
              ...tab,
              filter: defaultEquivalent.filter,
              color: tab.id === 'ALL' ? defaultEquivalent.color : tab.color
            }
          }
          return tab
        })

        defaults.forEach(dTab => {
          if (!updatedTabs.find(sTab => sTab.id === dTab.id)) updatedTabs.push(dTab)
        })
        kpiTabs.value = updatedTabs
      } else {
        kpiTabs.value = defaults
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs(activeModule.value)
    }
  }

  const saveTabsConfiguration = (extraState = {}) => {
    try {
      const existing = JSON.parse(localStorage.getItem(STATIONS_UI_KEY)) || {}
      const updated = {
        ...existing,
        ...extraState,
        active_module: activeModule.value,
        active_tabs: activeTabs.value || ['ALL'],
        expanded_hubs: expandedHubIds.value || [],
        muted_ids: mutedIds.value instanceof Set ? Array.from(mutedIds.value) : [],
        [`tabs_${activeModule.value}`]: kpiTabs.value
      }
      if (activeModule.value === 'ekoenergetyka') {
        updated.tabs = kpiTabs.value
      }
      localStorage.setItem(STATIONS_UI_KEY, JSON.stringify(updated))
      settingsStore.syncModuleState('stationsUi', updated, STATIONS_UI_KEY)
    } catch (_) {}
  }

  const setupTechTabs = () => {
    if (activeModule.value !== 'ekoenergetyka') return
    if (!techList.value || techList.value.length === 0) return

    const validTechIds = techList.value.map(
      tech => 'TECH_' + String(tech.name || tech).toUpperCase().replace(/[^A-Z0-9]/g, '_')
    )

    const nextTabs = kpiTabs.value.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))

    if (!nextTabs.find(t => t.id === 'GROUP_TECHS')) {
      nextTabs.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
    }

    techList.value.forEach(tech => {
      if (!tech || !tech.name) return
      const techName = tech.name
      const safeId = 'TECH_' + techName.toUpperCase().replace(/[^A-Z0-9]/g, '_')
      const techColor = tech.zone_color || tech.color || '#0ea5e9'

      const exists = nextTabs.find(t => t.id === safeId)
      if (!exists) {
        nextTabs.push({
          id: safeId,
          name: techName.toUpperCase(),
          filter: 'SYSTEM',
          color: techColor,
          icon: ICON_USER,
          customQueries: [{ id: 'tq_tech_' + safeId, logic: 'AND', text: 'TECHNIK:' + techName }],
          isHidden: true
        })
      } else {
        exists.color = techColor
        exists.icon = ICON_USER
      }
    })

    kpiTabs.value = nextTabs
    saveTabsConfiguration()
  }

  const toggleHubExpanded = (hubId) => {
    const cur = [...(expandedHubIds.value || [])]
    const idx = cur.indexOf(hubId)
    if (idx > -1) cur.splice(idx, 1)
    else cur.push(hubId)
    expandedHubIds.value = cur
    saveTabsConfiguration()
  }

  const generateUUID = () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0
      const v = c === 'x' ? r : (r & 0x3) | 0x8
      return v.toString(16)
    })

  const generateEkoenId = () =>
    'eko_inf_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6)

  const persistQuickCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        stations: stations.value,
        clients: clients.value,
        techList: techList.value,
        tickets: tickets.value.slice(0, 600),
        mutedIds: Array.from(mutedIds.value)
      }))
      localStorage.setItem(EKOEN_INFRA_CACHE_KEY, JSON.stringify(ekoenUnits.value))
    } catch (_) {}
  }

  const fetchGeoJsonPolygonsOnce = () => {
    if (geoJsonLoaded || !isGasAvailable()) return
    geoJsonLoaded = true

    const countrySources = [
      { code: 'POLSKA', url: 'https://drive.google.com/uc?export=download&id=1SmsYh3Z3QB7HGQes3SNg5HsjPwf90352' },
      { code: 'SŁOWACJA', url: 'https://drive.google.com/uc?export=download&id=13vAhZFnkhnnPcwnzYeLRGJc2lEpjB31Q' }
    ]

    countrySources.forEach(src => {
      if (!google.script?.run?.fetchGeoJSONFromDrive) return
      google.script.run
        .withSuccessHandler(data => {
          try {
            const geojson = typeof data === 'string' ? JSON.parse(data) : data
            if (geojson) {
              countryPolygons.value = [...countryPolygons.value, { code: src.code, data: geojson }]
              runGeofencingLogic()
            }
          } catch (_) {}
        })
        .fetchGeoJSONFromDrive(src.url)
    })
  }

  const fetchStationsData = async (silent = false) => {
    loadTabsConfiguration()

    // 1. Natychmiastowy start z Cache / MapStore (0 ms)
    if (stations.value.length === 0 || ekoenUnits.value.length === 0) {
      try {
        if (ekoenUnits.value.length === 0) {
          const rawInfra = localStorage.getItem(EKOEN_INFRA_CACHE_KEY)
          if (rawInfra) ekoenUnits.value = (JSON.parse(rawInfra) || []).map(hydrateEkoenUnit)
        }

        if (stations.value.length === 0) {
          const mapStore = useMapStore()
          if (mapStore.stations?.length > 0) {
            stations.value = [...mapStore.stations]
            clients.value = [...(mapStore.clients || [])]
            techList.value = [...(mapStore.techs || [])]
            mutedIds.value = new Set(
              [...stations.value, ...ekoenUnits.value]
                .filter(s => s.is_muted === 'TAK' || s.is_muted === true)
                .map(s => s.id)
            )
            setupTechTabs()
          } else {
            const cachedRaw = localStorage.getItem(CACHE_KEY)
            if (cachedRaw) {
              const parsed = JSON.parse(cachedRaw)
              stations.value = parsed.stations || []
              clients.value = parsed.clients || []
              techList.value = parsed.techList || []
              tickets.value = parsed.tickets || []
              mutedIds.value = new Set(parsed.mutedIds || [])
              if (stations.value.length > 0) setupTechTabs()
            }
          }
        }
      } catch (_) {}
    }

    const currentPoolEmpty = activeModule.value === 'ekoen' ? ekoenUnits.value.length === 0 : stations.value.length === 0
    isLoading.value = currentPoolEmpty && !silent

    if (!isGasAvailable()) {
      isLoading.value = false
      return
    }

    if (activeWrites > 0 || isChannelBusy('stations')) {
      isLoading.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    const fetchStartVersion = writeVersion

    // 2. Równoległy odczyt: Baza Stacji + Zgłoszenia + Infrastruktura Ekoen (Huby/Satelity)
    inflightFetch = (async () => {
      try {
        const [stRes, openTixRes, schedRes, ekoRes] = await Promise.all([
          runGasCall('getStationsData'),
          runGasCall('getOpenTicketsForStationsExt').catch(() => null),
          runGasCall('getScheduleData').catch(() => null),
          runGasCall('getEkoenInfraData').catch(() => null)
        ])

        if (stRes?.dictionaries && !stRes.__mockSkipped) {
          setSystemDictionaries(stRes.dictionaries)
        }

        if (openTixRes && Array.isArray(openTixRes.tickets) && !openTixRes.__mockSkipped) {
          tickets.value = openTixRes.tickets.filter(Boolean)
        } else if (schedRes && !schedRes.__mockSkipped) {
          const tixData = schedRes?.data?.tickets || schedRes?.tickets || []
          if (tixData.length > 0) tickets.value = tixData.filter(Boolean)
        }

        const stData = stRes?.data?.stations || stRes?.stations || []
        const clData = stRes?.data?.clients || stRes?.clients || []
        const thData = stRes?.data?.techs || stRes?.techs || stRes?.technicians || []

        if (activeWrites === 0 && writeVersion === fetchStartVersion) {
          const tempMuted = new Set()

          if (stData.length > 0 && !stRes?.__mockSkipped) {
            stations.value = stData.filter(Boolean).map(s => {
              if (!s.id || String(s.id).trim() === '') {
                s.id = generateUUID()
                if (google.script?.run?.updateGeneratedIdInBase) {
                  google.script.run.updateGeneratedIdInBase(s.public_id, s.id)
                }
              }
              if (s.is_muted === 'TAK' || s.is_muted === true) tempMuted.add(s.id)
              return s
            })
            clients.value = clData.filter(Boolean)
            techList.value = thData.filter(Boolean)
          }

          if (ekoRes && Array.isArray(ekoRes.units) && !ekoRes.__mockSkipped) {
            ekoenUnits.value = ekoRes.units.map(u => {
              const hydrated = hydrateEkoenUnit(u)
              if (hydrated.is_muted === 'TAK' || hydrated.is_muted === true) tempMuted.add(hydrated.id)
              return hydrated
            })
          } else {
            ekoenUnits.value.forEach(u => {
              if (u.is_muted === 'TAK' || u.is_muted === true) tempMuted.add(u.id)
            })
          }

          mutedIds.value = tempMuted
          setupTechTabs()
          persistQuickCache()
          setTimeout(runGeofencingLogic, 250)
          fetchGeoJsonPolygonsOnce()
        }
      } catch (err) {
        console.error('[useStationsStore] Błąd pobierania bazy stacji:', err)
      } finally {
        isLoading.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  // --- OPERACJE 0 MS + FIFO DLA INFRASTRUKTURY EKOEN (HUBY, SATELITY, UMOWY) ---
  const saveEkoenUnit = (payload, onSuccess, onFailure) => {
    const isEdit = Boolean(payload.id && !String(payload.id).startsWith('TMP_'))
    const stableId = isEdit ? String(payload.id) : generateEkoenId()
    const sats = parseUnitSatellites(payload)
    const tags = parseUnitContractTags(payload)

    const record = hydrateEkoenUnit({
      ...payload,
      id: stableId,
      satellites: sats,
      satellites_json: JSON.stringify(sats),
      contract_tags: tags,
      contract_tags_json: JSON.stringify(tags)
    })

    const prevUnits = [...ekoenUnits.value]
    writeVersion++

    const idx = ekoenUnits.value.findIndex(u => String(u.id) === stableId)
    const nextUnits = [...ekoenUnits.value]
    if (idx > -1) nextUnits[idx] = { ...nextUnits[idx], ...record }
    else nextUnits.unshift(record)
    ekoenUnits.value = nextUnits

    if (record.unit_type === 'HUB' && !expandedHubIds.value.includes(stableId)) {
      expandedHubIds.value = [stableId, ...expandedHubIds.value]
      saveTabsConfiguration()
    }
    persistQuickCache()

    if (onSuccess) onSuccess(record)
    if (!isGasAvailable()) return

    const plainPayload = JSON.parse(JSON.stringify(record))
    activeWrites++
    enqueueSyncTask('stations', () => runGasCall('saveEkoenInfraUnit', plainPayload), {
      onRollback: (err) => {
        writeVersion++
        ekoenUnits.value = prevUnits
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const deleteEkoenUnitsBulk = (ids = [], onRollbackNotify) => {
    const idSet = new Set(Array.from(ids).map(String))
    const backup = [...ekoenUnits.value]
    writeVersion++

    ekoenUnits.value = ekoenUnits.value.filter(u => !idSet.has(String(u.id)))
    persistQuickCache()

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('stations', () => runGasCall('deleteEkoenInfraUnits', Array.from(idSet)), {
      onRollback: (err) => {
        writeVersion++
        ekoenUnits.value = backup
        persistQuickCache()
        if (onRollbackNotify) onRollbackNotify(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const toggleMuteEkoenBulk = (ids = []) => {
    const idArr = Array.from(ids)
    const prevUnits = [...ekoenUnits.value]
    const prevMuted = new Set(mutedIds.value)
    writeVersion++

    const anyUnmuted = idArr.some(id => !mutedIds.value.has(id))
    const nextMutedSet = new Set(mutedIds.value)
    const updates = []
    const idLookup = new Set(idArr.map(String))

    ekoenUnits.value = ekoenUnits.value.map(u => {
      if (!idLookup.has(String(u.id))) return u
      if (anyUnmuted) {
        nextMutedSet.add(u.id)
        updates.push({ id: u.id, is_muted: true })
        return { ...u, is_muted: 'TAK' }
      } else {
        nextMutedSet.delete(u.id)
        updates.push({ id: u.id, is_muted: false })
        return { ...u, is_muted: 'NIE' }
      }
    })

    mutedIds.value = nextMutedSet
    persistQuickCache()

    if (isGasAvailable() && updates.length > 0) {
      activeWrites++
      enqueueSyncTask('stations', () => runGasCall('toggleMuteEkoenInfraBulk', updates), {
        onRollback: () => {
          writeVersion++
          ekoenUnits.value = prevUnits
          mutedIds.value = prevMuted
          persistQuickCache()
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    }
  }

  // --- OPERACJE DLA BAZY EKOENERGETYKA ---
  const upsertStationLocal = (stationPayload) => {
    if (!stationPayload) return
    writeVersion++
    const idStr = String(stationPayload.id || generateUUID())
    const normalized = { ...stationPayload, id: idStr }

    const idx = stations.value.findIndex(s =>
      String(s.id) === idStr ||
      (normalized.public_id && String(s.public_id || '').toLowerCase() === String(normalized.public_id).toLowerCase())
    )

    const next = [...stations.value]
    if (idx > -1) next[idx] = { ...next[idx], ...normalized }
    else next.unshift(normalized)
    stations.value = next
    persistQuickCache()

    try {
      const mapStore = useMapStore()
      if (Array.isArray(mapStore.stations)) {
        const mIdx = mapStore.stations.findIndex(ms => String(ms.id) === idStr)
        const nextMap = [...mapStore.stations]
        if (mIdx > -1) nextMap[mIdx] = { ...nextMap[mIdx], ...normalized }
        else nextMap.unshift(normalized)
        mapStore.stations = nextMap
      }
    } catch (_) {}
  }

  const runGeofencingLogic = () => {
    if (typeof turf === 'undefined' || stations.value.length === 0) return

    const parsedTechZones = []
    for (const t of techList.value) {
      if (t?.name && t?.zone_geometry && t.zone_geometry !== 'null') {
        try {
          const geom = typeof t.zone_geometry === 'string' ? JSON.parse(t.zone_geometry) : t.zone_geometry
          const feats = geom.type === 'FeatureCollection' ? geom.features : [geom]
          if (feats?.length) parsedTechZones.push({ name: t.name, features: feats })
        } catch (_) {}
      }
    }

    if (parsedTechZones.length === 0 && countryPolygons.value.length === 0) return

    const updatesToSync = []
    let anyChanged = false

    const nextList = stations.value.map(orig => {
      if (!orig.gps_lat || !orig.gps_lng) return orig
      const lat = parseFloat(String(orig.gps_lat).replace(',', '.'))
      const lng = parseFloat(String(orig.gps_lng).replace(',', '.'))
      if (isNaN(lat) || isNaN(lng)) return orig

      try {
        const pt = turf.point([lng, lat])
        const matchedTechs = []

        for (const tz of parsedTechZones) {
          for (const f of tz.features) {
            if (turf.booleanPointInPolygon(pt, f)) {
              matchedTechs.push(tz.name)
              break
            }
          }
        }

        let foundCountry = null
        const currentRegion = String(orig.region || '').trim()
        if (!currentRegion) {
          for (const cp of countryPolygons.value) {
            if (cp.data?.features) {
              for (const f of cp.data.features) {
                if (turf.booleanPointInPolygon(pt, f)) {
                  foundCountry = cp.code
                  break
                }
              }
            }
            if (foundCountry) break
          }
        }

        const s = { ...orig }
        const updatePayload = { id: s.id }
        let changed = false

        const fallbackRegion = foundCountry || (s.country ? String(s.country).toUpperCase() : '')
        if (!currentRegion && fallbackRegion) {
          s.region = fallbackRegion
          updatePayload.region = fallbackRegion
          changed = true
        }

        const newTech = matchedTechs.length > 0 ? matchedTechs.join(', ') : null
        if (newTech && s.technician_id !== newTech) {
          s.technician_id = newTech
          updatePayload.technician_id = newTech
          changed = true
        }

        if (changed) {
          anyChanged = true
          updatesToSync.push(updatePayload)
        }
        return s
      } catch (_) {
        return orig
      }
    })

    if (anyChanged) {
      stations.value = nextList
      persistQuickCache()
      if (updatesToSync.length > 0 && isGasAvailable()) {
        enqueueSyncTask('stations', () => runGasCall('updateStationsBulk', updatesToSync))
      }
    }
  }

  const runGeocoding = async (selectedIdsArray, onSuccess, onProgress) => {
    let targetStations = stations.value.filter(s => !s.gps_lat || !s.gps_lng || String(s.gps_lat).trim() === '')

    if (Array.isArray(selectedIdsArray) && selectedIdsArray.length > 0) {
      const idSet = new Set(selectedIdsArray.map(String))
      targetStations = targetStations.filter(s => idSet.has(String(s.id)))
    }

    if (targetStations.length === 0) {
      if (onSuccess) onSuccess(0)
      return 0
    }

    let successCount = 0
    const bulkCoordsUpdates = []
    const coordsById = new Map()

    for (let i = 0; i < targetStations.length; i++) {
      const s = targetStations[i]
      if (onProgress) onProgress(i + 1, targetStations.length, s.public_id || s.id)

      const streetStr = [s.street, s.street_number].filter(Boolean).join(' ')
      const qParts = [streetStr, s.city, s.country || 'Polska'].filter(Boolean)
      if (qParts.length < 2) continue

      try {
        const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(qParts.join(', ')))
        const data = await res.json()
        if (Array.isArray(data) && data.length > 0) {
          const lat = String(data[0].lat)
          const lng = String(data[0].lon)
          coordsById.set(String(s.id), { lat, lng })
          bulkCoordsUpdates.push({ id: s.id, gps_lat: lat, gps_lng: lng })
          successCount++
        }
      } catch (_) {}

      if (i < targetStations.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1050))
      }
    }

    if (coordsById.size > 0) {
      writeVersion++
      stations.value = stations.value.map(s => {
        const hit = coordsById.get(String(s.id))
        return hit ? { ...s, gps_lat: hit.lat, gps_lng: hit.lng } : s
      })
      persistQuickCache()

      try {
        const mapStore = useMapStore()
        if (Array.isArray(mapStore.stations)) {
          mapStore.stations = mapStore.stations.map(ms => {
            const hit = coordsById.get(String(ms.id))
            return hit ? { ...ms, gps_lat: hit.lat, gps_lng: hit.lng } : ms
          })
        }
      } catch (_) {}

      if (isGasAvailable()) {
        activeWrites++
        enqueueSyncTask('stations', () => runGasCall('updateStationsBulk', bulkCoordsUpdates)).finally(() => {
          activeWrites = Math.max(0, activeWrites - 1)
        })
      }

      runGeofencingLogic()
    }

    if (onSuccess) onSuccess(successCount)
    return successCount
  }

  const deleteStationsBulk = (ids = [], onRollbackNotify) => {
    const idSet = new Set(Array.from(ids).map(String))
    const backup = [...stations.value]
    writeVersion++

    stations.value = stations.value.filter(s => !idSet.has(String(s.id)))
    persistQuickCache()

    try {
      const mapStore = useMapStore()
      if (Array.isArray(mapStore.stations)) {
        mapStore.stations = mapStore.stations.filter(s => !idSet.has(String(s.id)))
      }
    } catch (_) {}

    if (isGasAvailable()) {
      activeWrites++
      enqueueSyncTask('stations', () => runGasCall('deleteStationsBulk', Array.from(idSet)), {
        onRollback: (err) => {
          writeVersion++
          stations.value = backup
          persistQuickCache()
          if (onRollbackNotify) onRollbackNotify(err)
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    }
  }

  const toggleMuteBulk = (ids = []) => {
    const idArr = Array.from(ids)
    const prevStations = [...stations.value]
    const prevMuted = new Set(mutedIds.value)
    writeVersion++

    const anyUnmuted = idArr.some(id => !mutedIds.value.has(id))
    const nextMutedSet = new Set(mutedIds.value)
    const updates = []

    const idLookup = new Set(idArr.map(String))
    const updatedStations = stations.value.map(s => {
      if (!idLookup.has(String(s.id))) return s
      if (anyUnmuted) {
        nextMutedSet.add(s.id)
        updates.push({ id: s.id, is_muted: true })
        return { ...s, is_muted: 'TAK' }
      } else {
        nextMutedSet.delete(s.id)
        updates.push({ id: s.id, is_muted: false })
        return { ...s, is_muted: 'NIE' }
      }
    })

    mutedIds.value = nextMutedSet
    stations.value = updatedStations
    persistQuickCache()

    if (isGasAvailable() && updates.length > 0) {
      activeWrites++
      enqueueSyncTask('stations', () => runGasCall('updateStationsBulk', updates), {
        onRollback: () => {
          writeVersion++
          stations.value = prevStations
          mutedIds.value = prevMuted
          persistQuickCache()
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    }
  }

  const ticketsStore = useTicketsStore()
  const { getAutoTicketStatusInfo } = useTicketAutoStatus()

  const isClosedTicketRecord = (t) => {
    if (!t) return true
    if (t.is_reopened === 'TAK' || t.is_reopened === true) {
      const opLow = String(t.ticket_status || '').toLowerCase()
      if (!opLow.includes('wykonano') && !opLow.includes('rozliczone')) {
        return false
      }
    }

    // Daty zamknięcia / zakończenia / anulowania z Axon Connect
    const dateFields = [t.closed_at, t.cancelled_at, t.completed_at, t.zamknieto, t.anulowano, t.zakonczono]
    if (dateFields.some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')) {
      return true
    }

    // Sprawdzenie KAŻDEGO pola statusu osobno (żeby robocze "Nowe" nie przykryło systemowego "CLOSED")
    const statusFields = [
      t.status,
      t.axon_status,
      t.sys_status,
      t.ticket_status,
      t.work_status,
      t.status_zlecenia,
      t.t_status,
      t.settlement_status
    ]

    for (const raw of statusFields) {
      const s = String(raw || '').toLowerCase().trim()
      if (!s) continue
      if (
        s.includes('close') ||
        s.includes('complete') ||
        s.includes('cancel') ||
        s.includes('done') ||
        s.includes('finish') ||
        s.includes('archiv') ||
        s.includes('reject') ||
        s.includes('resolv') ||
        s.includes('zakończ') ||
        s.includes('zrealizowan') ||
        s.includes('zrobione') ||
        s.includes('zamknięt') ||
        s.includes('anulowan') ||
        s.includes('wykonano') ||
        (s.includes('rozliczone') && !s.includes('nierozliczone') && !s.includes('wstępn') && !s.includes('wstepn'))
      ) {
        return true
      }
    }

    return getAutoTicketStatusInfo(t).effectiveStatus === 'Rozliczone'
  }

  // Indeks aktywnych zgłoszeń O(1) — łączy dane ze store'a stacji oraz żywego useTicketsStore z pełnym statusem Axon
  const activeTicketsMap = computed(() => {
    const map = new Map()
    const mergedByKey = new Map()

    const keyOf = (t) =>
      String(t?.ticket_code || t?.ekoen_code || t?.ticket_number || t?.t_code || t?.id || '')
        .replace(/^#/, '')
        .trim()
        .toLowerCase()

    ;(tickets.value || []).forEach(t => {
      const k = keyOf(t)
      if (k) mergedByKey.set(k, t)
    })

    // Żywe obiekty z Centrum Zgłoszeń nadpisują uproszczone rekordy (zachowując prawdziwe t.status z Axona)
    ;(ticketsStore.tickets || []).forEach(t => {
      const k = keyOf(t)
      if (!k) return
      const prev = mergedByKey.get(k)
      mergedByKey.set(k, prev ? { ...prev, ...t, status: t.status || prev.status } : t)
    })

    mergedByKey.forEach(t => {
      if (isClosedTicketRecord(t)) return

      const codeCandidate = String(t.ekoen_code || t.ticket_number || t.id || '').toUpperCase().trim()
      const isEkoen =
        Boolean(parseStationTicketCode(codeCandidate)) ||
        /^(EE_|EKO-|EKOEN|BEZ-QP-|GT-)/.test(codeCandidate) ||
        (!t.ticket_code && Boolean(t.station_id || t.subject))
      if (activeModule.value === 'ekoenergetyka' && isEkoen) return

      const rawQpField = String(t.qp_id || t.station_id || t.t_qp || t.qp || '').trim()
      if (!rawQpField) return

      const qpTokens = rawQpField.split(/[\n,;\/]+/).map(x => x.trim().toLowerCase()).filter(Boolean)
      const rawId = t.id || t.ticket_code || t.ticket_number
      const displayId = isEkoen
        ? (t.ekoen_code || t.ticket_number || t.id)
        : (t.ticket_code || t.t_code || t.id || 'Brak ID')

      const effectiveStatus = getAutoTicketStatusInfo(t).effectiveStatus || t.ticket_status || t.status || 'Nowe'

      qpTokens.forEach(tok => {
        const shortQp = tok.includes('-') ? tok.split('-').slice(0, 2).join('-') : tok
        const ticketObj = {
          raw_id: rawId,
          display_id: String(displayId).replace(/^#/, ''),
          status: effectiveStatus,
          category: t.category || t.priority || t.ticket_category || 'Serwis',
          technician_id: t.technician_id || t.technician || 'Nieprzypisany',
          qp_match: shortQp
        }

        ;[tok, shortQp].forEach(key => {
          if (!key) return
          if (!map.has(key)) map.set(key, [])
          if (!map.get(key).some(x => String(x.display_id) === String(ticketObj.display_id))) {
            map.get(key).push(ticketObj)
          }
        })
      })
    })

    return map
  })

  const getTicketsByQpString = (qpStr) => {
    const clean = String(qpStr || '').toLowerCase().trim()
    if (!clean || clean === '-') return []
    const shortKey = clean.includes('-') ? clean.split('-').slice(0, 2).join('-') : clean
    const out = []
    ;[clean, shortKey].forEach(k => {
      if (k && activeTicketsMap.value.has(k)) {
        activeTicketsMap.value.get(k).forEach(tk => {
          if (!out.some(r => r.raw_id === tk.raw_id)) out.push(tk)
        })
      }
    })
    return out
  }

  // Dla Huba zwraca połączone aktywne zgłoszenia jednostki głównej ORAZ wszystkich jej satelit
  const getStationActiveTickets = (s) => {
    if (!s) return []
    const results = []
    const pushUnique = (arr) => {
      arr.forEach(tk => {
        if (!results.some(r => r.raw_id === tk.raw_id)) results.push(tk)
      })
    }

    pushUnique(getTicketsByQpString(s.public_id))
    pushUnique(getTicketsByQpString(s.id))

    const sats = parseUnitSatellites(s)
    if (sats.length > 0) {
      sats.forEach(sat => {
        const satTix = getTicketsByQpString(sat.public_id)
        satTix.forEach(tk => {
          if (!results.some(r => r.raw_id === tk.raw_id)) {
            results.push({ ...tk, satellite_qp: sat.public_id, satellite_name: sat.name })
          }
        })
      })
    }

    if (results.length === 0 && s.active_ticket_id && String(s.active_ticket_id).trim() !== '') {
      const tStatus = String(s.ticket_status || '').trim().toLowerCase()
      if (
        !tStatus.includes('zakończ') && !tStatus.includes('zamknięt') &&
        !tStatus.includes('closed') && !tStatus.includes('anulowan') &&
        !tStatus.includes('cancelled') && !tStatus.includes('wykonano') &&
        !tStatus.includes('rozliczone')
      ) {
        results.push({
          raw_id: s.active_ticket_id,
          display_id: s.active_ticket_id,
          status: s.ticket_status || 'Oczekujące',
          category: s.ticket_category || 'Serwis',
          technician_id: s.ticket_technician || s.technician_id
        })
      }
    }
    return results
  }

  return {
    stations,
    ekoenUnits,
    clients,
    techList,
    tickets,
    countryPolygons,
    isLoading,
    activeModule,
    activeTabs,
    kpiTabs,
    searchQueriesMain,
    mutedIds,
    expandedHubIds,
    getTicketsByQpString,
    getStationActiveTickets,
    loadTabsConfiguration,
    saveTabsConfiguration,
    setupTechTabs,
    toggleHubExpanded,
    saveEkoenUnit,
    deleteEkoenUnitsBulk,
    toggleMuteEkoenBulk,
    upsertStationLocal,
    fetchStationsData,
    runGeocoding,
    deleteStationsBulk,
    toggleMuteBulk
  }
})