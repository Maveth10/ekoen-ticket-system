import { defineStore } from 'pinia'
import { ref, shallowRef, computed } from 'vue'
import { useSettingsStore } from './useSettingsStore'
import { useMapStore } from './useMapStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const ICON_STATIONS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGxpbmUgeDE9IjgiIHkxPSI2IiB4Mj0iMjEiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIxMiIgeDI9IjIxIiB5Mj0iMTIiLz48bGluZSB4MT0iOCIgeTE9IjE4IiB4Mj0iMjEiIHkyPSIxOCIvPjxsaW5lIHgxPSIzIiB5MT0iNiIgeDI9IjMuMDEiIHkyPSI2Ii8+PGxpbmUgeDE9IjMiIHkxPSIxMiIgeDI9IjMuMDEiIHkyPSIxMiIvPjxsaW5lIHgxPSIzIiB5MT0iMTgiIHgyPSIzLjAxIiB5Mj0iMTgiLz48L3N2Zz4="
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_GPS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cGF0aCBkPSJtMTYuMiA3LjgtMiA2LjMtNi40IDIuMSAyLTYuM3oiLz48L3N2Zz4="
const ICON_MUTE = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTExIDVMNiA5SDJ2Nmg0bDUgNFY1eiIvPjxsaW5lIHgxPSIyMyIgeTE9IjkiIHgyPSIxNyIgeTI9IjE1Ii8+PGxpbmUgeDE9IjE3IiB5MT0iOSIgeDI9IjIzIiB5Mj0iMTUiLz48L3N2Zz4="
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

const CACHE_KEY = 'CACHE_STATIONS_DATA'
const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => resolve(typeof res === 'string' ? JSON.parse(res) : res))
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

export const useStationsStore = defineStore('stations', () => {
  const stations = shallowRef([])
  const clients = shallowRef([])
  const techList = shallowRef([])
  const tickets = shallowRef([])
  const countryPolygons = shallowRef([])

  const isLoading = ref(false)
  const activeModule = ref('ekoenergetyka')

  const activeTabs = ref(['ALL'])
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'sq_' + Date.now(), logic: 'AND', text: '' }])
  const mutedIds = ref(new Set())

  let inflightFetch = null
  let geoJsonLoaded = false
  let activeWrites = 0

  const getDefaultTabs = () => [
    { id: 'ALL', name: 'STACJE W BAZIE', filter: 'ALL', color: '#58b347', icon: ICON_STATIONS, customQueries: [] },
    { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
    { id: 'AWARIE', name: 'ZGŁOSZONE AWARIE', filter: 'AWARIE', color: '#ef4444', icon: ICON_ALERT, customQueries: [] },
    { id: 'NO_GPS', name: 'BRAKI GPS', filter: 'NO_GPS', color: '#f59e0b', icon: ICON_GPS, customQueries: [] },
    { id: 'MUTED', name: 'WYCISZONE', filter: 'MUTED', color: '#94a3b8', icon: ICON_MUTE, customQueries: [] }
  ]

  const loadTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_STATIONS_UI')) || {}
      const savedTabs = localStore.tabs || []

      if (savedTabs.length > 0) {
        const defaults = getDefaultTabs()
        const updatedTabs = savedTabs.map(tab => {
          const defaultEquivalent = defaults.find(d => d.id === tab.id)
          if (defaultEquivalent && ['AWARIE', 'NO_GPS', 'MUTED', 'ALL'].includes(defaultEquivalent.filter)) {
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
      const localStore = JSON.parse(localStorage.getItem('EKOEN_STATIONS_UI')) || {}
      localStore.tabs = kpiTabs.value
      localStorage.setItem('EKOEN_STATIONS_UI', JSON.stringify(localStore))

      const settingsStore = useSettingsStore()
      settingsStore.syncModuleState('stationsUi', localStore, 'EKOEN_STATIONS_UI')
    } catch (_) {}
  }

  const setupTechTabs = () => {
    if (!techList.value || techList.value.length === 0) return
    const validTechIds = techList.value.map(
      tech => 'TECH_' + String(tech.name || tech).toUpperCase().replace(/[^A-Z0-9]/g, '_')
    )

    kpiTabs.value = kpiTabs.value.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))

    if (!kpiTabs.value.find(t => t.id === 'GROUP_TECHS')) {
      kpiTabs.value.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
    }

    techList.value.forEach(tech => {
      if (!tech || !tech.name) return
      const techName = tech.name
      const safeId = 'TECH_' + techName.toUpperCase().replace(/[^A-Z0-9]/g, '_')
      const techColor = tech.zone_color || tech.color || '#0ea5e9'

      const exists = kpiTabs.value.find(t => t.id === safeId)
      if (!exists) {
        kpiTabs.value.push({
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
    saveTabsConfiguration()
  }

  const generateUUID = () =>
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0
      const v = c === 'x' ? r : (r & 0x3) | 0x8
      return v.toString(16)
    })

  const persistQuickCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        stations: stations.value,
        clients: clients.value,
        techList: techList.value,
        tickets: tickets.value.slice(0, 600),
        mutedIds: Array.from(mutedIds.value)
      }))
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

    // 1. Natychmiastowy start z RAM MapStore lub Cache (0 ms)
    if (stations.value.length === 0) {
      try {
        const mapStore = useMapStore()
        if (mapStore.stations?.length > 0) {
          stations.value = [...mapStore.stations]
          clients.value = [...(mapStore.clients || [])]
          techList.value = [...(mapStore.techs || [])]
          mutedIds.value = new Set(stations.value.filter(s => s.is_muted === 'TAK').map(s => s.id))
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
      } catch (_) {}
    }

    if (stations.value.length === 0 && !silent) {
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

    // 2. Równoległe pobranie stacji i zgłoszeń zamiast dwustopniowej kaskady
    inflightFetch = (async () => {
      try {
        const [stRes, schedRes] = await Promise.all([
          runGasCall('getStationsData'),
          runGasCall('getScheduleData')
        ])

        const tixData = schedRes?.data?.tickets || schedRes?.tickets || []
        tickets.value = tixData.filter(Boolean)

        const stData = stRes?.data?.stations || stRes?.stations || []
        const clData = stRes?.data?.clients || stRes?.clients || []
        const thData = stRes?.data?.techs || stRes?.techs || stRes?.technicians || []

        if (stData.length > 0 && activeWrites === 0) {
          const tempMuted = new Set()
          stations.value = stData.filter(Boolean).map(s => {
            if (!s.id || String(s.id).trim() === '') {
              s.id = generateUUID()
              if (google.script?.run?.updateGeneratedIdInBase) {
                google.script.run.updateGeneratedIdInBase(s.public_id, s.id)
              }
            }
            if (s.is_muted === 'TAK') tempMuted.add(s.id)
            return s
          })

          mutedIds.value = tempMuted
          clients.value = clData.filter(Boolean)
          techList.value = thData.filter(Boolean)

          setupTechTabs()
          persistQuickCache()
          setTimeout(runGeofencingLogic, 300)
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

  // Geofencing przypisuje opiekuna z geometrii strefy i uzupełnia region TYLKO wtedy, gdy był pusty (nie nadpisuje województw!)
  const runGeofencingLogic = () => {
    if (typeof turf === 'undefined' || stations.value.length === 0) return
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

        for (const t of techList.value) {
          if (t?.zone_geometry && t.zone_geometry !== 'null') {
            try {
              const geom = typeof t.zone_geometry === 'string' ? JSON.parse(t.zone_geometry) : t.zone_geometry
              const feats = geom.type === 'FeatureCollection' ? geom.features : [geom]
              for (const f of feats) {
                if (turf.booleanPointInPolygon(pt, f)) {
                  matchedTechs.push(t.name)
                  break
                }
              }
            } catch (_) {}
          }
        }

        let foundCountry = null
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

        const s = { ...orig }
        const updatePayload = { id: s.id }
        let changed = false

        const currentRegion = String(s.region || '').trim()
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

  // Geokodowanie wywoływane z GeocodeModal — zapisuje zbiorczo wyłącznie współrzędne GPS bez kasowania logistics_info!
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

  const deleteStationsBulk = (ids = []) => {
    const idSet = new Set(Array.from(ids).map(String))
    const backup = [...stations.value]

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
        onRollback: () => {
          stations.value = backup
          persistQuickCache()
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    }
  }

  const toggleMuteBulk = (ids = []) => {
    const idArr = Array.from(ids)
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
      enqueueSyncTask('stations', () => runGasCall('updateStationsBulk', updates)).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    }
  }

  // Szybki indeks aktywnych zgłoszeń O(1) obsługujący zarówno zlecenia Axon, jak i EE_XXX (Ekoen)
  const activeTicketsMap = computed(() => {
    const map = new Map()

    tickets.value.forEach(t => {
      const codeCandidate = String(t.ekoen_code || t.ticket_number || t.id || '').toUpperCase()
      const isEkoen = codeCandidate.startsWith('EE_') || codeCandidate.startsWith('EKOEN') || (!t.ticket_code && Boolean(t.station_id || t.subject))
      if (activeModule.value === 'ekoen' && !isEkoen) return

      const rawStatus = (t.ticket_status || t.status_zlecenia || t.status || '').toLowerCase().trim()
      if (
        rawStatus.includes('zakończ') || rawStatus.includes('zamknięt') ||
        rawStatus.includes('closed') || rawStatus.includes('anulowan') ||
        rawStatus.includes('cancelled') || rawStatus.includes('wykonano') ||
        (rawStatus.includes('rozliczone') && !rawStatus.includes('nierozliczone') && !rawStatus.includes('wstępn'))
      ) {
        return
      }

      const rawQp = String(t.qp_id || t.station_id || t.qp || '').toLowerCase().trim()
      if (!rawQp) return
      const shortQp = rawQp.includes('-') ? rawQp.split('-').slice(0, 2).join('-') : rawQp

      const rawId = t.id || t.ticket_code || t.ticket_number
      const displayId = isEkoen
        ? (t.ekoen_code || t.ticket_number || t.id)
        : (t.ticket_code || t.id || 'Brak ID')

      const ticketObj = {
        raw_id: rawId,
        display_id: displayId,
        status: t.ticket_status || t.status_zlecenia || t.status || 'Oczekujące',
        category: t.category || t.priority || t.ticket_category || 'Serwis',
        technician_id: t.technician_id || t.technician || 'Nieprzypisany',
        qp_match: shortQp
      }

      ;[rawQp, shortQp].forEach(key => {
        if (!key) return
        if (!map.has(key)) map.set(key, [])
        if (!map.get(key).some(x => x.raw_id === rawId)) {
          map.get(key).push(ticketObj)
        }
      })
    })

    return map
  })

  const getStationActiveTickets = (s) => {
    if (!s) return []
    const sid = String(s.id || '').toLowerCase().trim()
    const spub = String(s.public_id || '').toLowerCase().trim()
    const spubShort = spub.includes('-') ? spub.split('-').slice(0, 2).join('-') : spub
    const results = []

    ;[spub, spubShort, sid].forEach(key => {
      if (key && activeTicketsMap.value.has(key)) {
        activeTicketsMap.value.get(key).forEach(st => {
          if (!results.some(r => r.raw_id === st.raw_id)) results.push(st)
        })
      }
    })

    if (results.length === 0 && s.active_ticket_id && String(s.active_ticket_id).trim() !== '') {
      const tStatus = String(s.ticket_status || '').trim().toLowerCase()
      if (
        !tStatus.includes('zakończ') && !tStatus.includes('zamknięt') &&
        !tStatus.includes('closed') && !tStatus.includes('anulowan') &&
        !tStatus.includes('cancelled') && !tStatus.includes('wykonano')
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
    getStationActiveTickets,
    loadTabsConfiguration,
    saveTabsConfiguration,
    fetchStationsData,
    runGeocoding,
    deleteStationsBulk,
    toggleMuteBulk
  }
})