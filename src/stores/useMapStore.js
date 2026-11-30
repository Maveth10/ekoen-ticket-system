import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { useSettingsStore } from './useSettingsStore'
import { useTechniciansStore } from './useTechniciansStore'
import { useStationsStore } from './useStationsStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const CACHE_KEY = 'CACHE_MAP_DATA'
const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => resolve(typeof res === 'string' ? JSON.parse(res) : res))
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

export const useMapStore = defineStore('map', () => {
  const stations = shallowRef([])
  const clients = shallowRef([])
  const techs = shallowRef([])
  const areas = shallowRef([])
  const countryPolygons = shallowRef([])

  const isLoading = ref(false)
  const isSilentLoading = ref(false)

  const hiddenTechs = ref(new Set())
  const hiddenAreas = ref(new Set())

  let inflightFetch = null
  let polygonsRequested = false
  let activeWrites = 0

  const loadMapSettings = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_MAP_UI')) || {}
      hiddenTechs.value = new Set(Array.isArray(localStore.hiddenTechs) ? localStore.hiddenTechs : [])
      hiddenAreas.value = new Set(Array.isArray(localStore.hiddenAreas) ? localStore.hiddenAreas : [])
    } catch (_) {
      hiddenTechs.value = new Set()
      hiddenAreas.value = new Set()
    }
  }

  const saveMapSettings = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_MAP_UI')) || {}
      localStore.hiddenTechs = Array.from(hiddenTechs.value)
      localStore.hiddenAreas = Array.from(hiddenAreas.value)
      localStorage.setItem('EKOEN_MAP_UI', JSON.stringify(localStore))

      const settingsStore = useSettingsStore()
      settingsStore.syncModuleState('mapUi', localStore, 'EKOEN_MAP_UI')
    } catch (_) {}
  }

  // Tworzenie nowej instancji Set gwarantuje natychmiastowe wyzwolenie watcherów Vue 3
  const toggleTechVisibility = (id) => {
    const next = new Set(hiddenTechs.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    hiddenTechs.value = next
    saveMapSettings()
  }

  const toggleAreaVisibility = (id) => {
    const next = new Set(hiddenAreas.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    hiddenAreas.value = next
    saveMapSettings()
  }

  const persistQuickCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        stations: stations.value,
        clients: clients.value,
        techs: techs.value,
        areas: areas.value
      }))
    } catch (_) {}
  }

  const fetchMapData = async (isSilent = false) => {
    loadMapSettings()

    // 1. Natychmiastowa hydratacja z Cache lub sąsiednich store'ów (0 ms)
    if (stations.value.length === 0) {
      try {
        const stationsStore = useStationsStore()
        if (stationsStore.stations?.length > 0) {
          stations.value = [...stationsStore.stations]
          if (stationsStore.clients?.length > 0) clients.value = [...stationsStore.clients]
          if (stationsStore.techList?.length > 0) techs.value = [...stationsStore.techList]
        }

        const rawCache = localStorage.getItem(CACHE_KEY)
        if (rawCache) {
          const parsed = JSON.parse(rawCache)
          if (stations.value.length === 0 && parsed.stations?.length) stations.value = parsed.stations
          if (clients.value.length === 0 && parsed.clients?.length) clients.value = parsed.clients
          if (techs.value.length === 0 && parsed.techs?.length) techs.value = parsed.techs
          if (areas.value.length === 0 && parsed.areas?.length) areas.value = parsed.areas
        }
      } catch (_) {}
    }

    if (stations.value.length > 0 || isSilent) {
      isLoading.value = false
      isSilentLoading.value = true
    } else {
      isLoading.value = true
    }

    if (!isGasAvailable()) {
      isLoading.value = false
      isSilentLoading.value = false
      return
    }

    if (isSilent && activeWrites > 0) {
      isSilentLoading.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    // 2. Ciche odświeżenie z Google Apps Script w tle
    inflightFetch = (async () => {
      try {
        const res = await runGasCall('getMapData')
        if (res && activeWrites === 0) {
          stations.value = (res.stations || []).filter(Boolean)
          clients.value = (res.clients || []).filter(Boolean)
          techs.value = (res.techs || []).filter(Boolean)
          areas.value = (res.areas || []).filter(Boolean)
          persistQuickCache()
        }
      } catch (err) {
        console.error('[useMapStore] Błąd pobierania danych mapy:', err)
      } finally {
        isLoading.value = false
        isSilentLoading.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  const loadCountryPolygons = () => {
    if (polygonsRequested || countryPolygons.value.length > 0 || !isGasAvailable()) return
    polygonsRequested = true

    const countrySources = [
      { code: 'PL', url: 'https://drive.google.com/uc?export=download&id=1SmsYh3Z3QB7HGQes3SNg5HsjPwf90352' },
      { code: 'SK', url: 'https://drive.google.com/uc?export=download&id=13vAhZFnkhnnPcwnzYeLRGJc2lEpjB31Q' }
    ]

    countrySources.forEach(src => {
      google.script.run
        .withSuccessHandler(data => {
          try {
            const geojson = typeof data === 'string' ? JSON.parse(data) : data
            if (geojson && !countryPolygons.value.some(p => p.code === src.code)) {
              // Niemutująca podmiana tablicy wymagana przez shallowRef
              countryPolygons.value = [...countryPolygons.value, { code: src.code, data: geojson }]
            }
          } catch (_) {}
        })
        .withFailureHandler(() => {})
        .fetchGeoJSONFromDrive(src.url)
    })
  }

  // Optymistyczny zapis geometrii strefy technika lub obszaru analitycznego (0 ms + kolejka FIFO)
  const saveGeometryToCloud = (id, targetType, geoJsonStr, onSuccess, onFailure) => {
    const prevTechs = [...techs.value]
    const prevAreas = [...areas.value]

    if (targetType === 'tech') {
      techs.value = techs.value.map(t =>
        String(t.id) === String(id) ? { ...t, zone_geometry: geoJsonStr || '' } : t
      )
      try {
        const techStore = useTechniciansStore()
        if (Array.isArray(techStore.technicians) && techStore.technicians.length > 0) {
          techStore.technicians = techStore.technicians.map(t =>
            String(t.id) === String(id) ? { ...t, zone_geometry: geoJsonStr || '' } : t
          )
        }
        const stationsStore = useStationsStore()
        if (Array.isArray(stationsStore.techList) && stationsStore.techList.length > 0) {
          stationsStore.techList = stationsStore.techList.map(t =>
            String(t.id) === String(id) ? { ...t, zone_geometry: geoJsonStr || '' } : t
          )
        }
      } catch (_) {}
    } else {
      areas.value = areas.value.map(a =>
        String(a.id) === String(id) ? { ...a, zone_geometry: geoJsonStr || '' } : a
      )
    }

    persistQuickCache()
    if (onSuccess) onSuccess()

    if (!isGasAvailable()) return

    activeWrites++
    const fnName = targetType === 'tech' ? 'updateTechnicianGeometry' : 'updateAreaGeometry'
    enqueueSyncTask('map_geo', () => runGasCall(fnName, id, geoJsonStr), {
      onRollback: (err) => {
        techs.value = prevTechs
        areas.value = prevAreas
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  // Optymistyczne tworzenie nowego obszaru analitycznego (0 ms + kolejka FIFO)
  const createAreaInCloud = (id, name, color = '#3b82f6', onSuccess, onFailure) => {
    const areaId = id || `AREA_${Date.now()}`
    const prevAreas = [...areas.value]
    const newArea = { id: areaId, name, color, zone_geometry: '' }

    areas.value = [...areas.value, newArea]
    persistQuickCache()
    if (onSuccess) onSuccess(newArea)

    if (!isGasAvailable()) return newArea

    activeWrites++
    enqueueSyncTask('map_geo', () => runGasCall('createNewAreaRecord', areaId, name, color), {
      onRollback: (err) => {
        areas.value = prevAreas
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })

    return newArea
  }

  // Optymistyczne usuwanie obszaru analitycznego (0 ms + kolejka FIFO)
  const deleteAreaFromCloud = (id, onSuccess, onFailure) => {
    const prevAreas = [...areas.value]
    areas.value = areas.value.filter(a => String(a.id) !== String(id))

    if (hiddenAreas.value.has(id)) {
      const nextHidden = new Set(hiddenAreas.value)
      nextHidden.delete(id)
      hiddenAreas.value = nextHidden
      saveMapSettings()
    }

    persistQuickCache()
    if (onSuccess) onSuccess()

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('map_geo', () => runGasCall('deleteAreaFromBase', id), {
      onRollback: (err) => {
        areas.value = prevAreas
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  return {
    stations,
    clients,
    techs,
    areas,
    countryPolygons,
    isLoading,
    isSilentLoading,
    hiddenTechs,
    hiddenAreas,
    loadMapSettings,
    saveMapSettings,
    toggleTechVisibility,
    toggleAreaVisibility,
    fetchMapData,
    loadCountryPolygons,
    saveGeometryToCloud,
    createAreaInCloud,
    deleteAreaFromCloud
  }
})