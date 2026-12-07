import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useMapStore } from './useMapStore'
import { useScheduleStore } from './useScheduleStore'
import { useStorageStore } from './useStorageStore'
import { useTicketsStore } from './useTicketsStore'
import { useBillingsStore } from './useBillingsStore'
import { enqueueSyncTask, isChannelBusy, setSystemDictionaries } from '../composables/useModalIntelligence'

export const isTechActive = (tech) => {
  if (!tech) return false
  const val = String(tech.is_active ?? 'TAK').trim().toUpperCase()
  return val !== 'NIE' && val !== 'FALSE' && val !== '0' && val !== 'INACTIVE'
}

const ICON_USERS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE2IDIxdi0yYTQgNCAwIDAgMC00LTRINmE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSI5IiBjeT0iNyIgcj0iNCIvPjxwYXRoIGQ9Ik0yMiAyMXYtMmE0IDQgMCAwIDAtMy0zLjg3Ii8+PHBhdGggZD0iTTE2IDMuMTNhNCA0IDAgMCAxIDAgNy43NSIvPjwvc3ZnPg=="
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_CONTRACT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE0LjUgMkg2YTIgMiAwIDAgMC0yIDJ2MTZhMiAyIDAgMCAwIDIgMmgxMmEyIDIgMCAwIDAgMi0yVjcuNUwxNC41IDJ6Ii8+PHBvbHlsaW5lIHBvaW50cz0iMTQgMiAxNCA4IDIwIDgiLz48L3N2Zz4="

const CACHE_KEY = 'CACHE_TECHNICIANS_DATA'
const EXT_CREDS_CACHE_KEY = 'CACHE_TECH_EXT_CREDENTIALS_V1'
export const TECH_UI_STORAGE_KEY = 'EKOEN_TECHNICIANS_UI'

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

const generateCleanId = () =>
  'tech_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)

const readLocalExtMap = () => {
  try {
    return JSON.parse(localStorage.getItem(EXT_CREDS_CACHE_KEY)) || {}
  } catch (_) {
    return {}
  }
}

// Pojedynczy zbiorczy zapis do localStorage (zero pętli I/O przy starcie i synchronizacji)
const writeLocalExtBatch = (techList = []) => {
  if (!Array.isArray(techList) || techList.length === 0) return
  try {
    const map = readLocalExtMap()
    techList.forEach(techObj => {
      if (!techObj) return
      const entry = {
        base_city: techObj.base_city ?? '',
        sep_e_number: techObj.sep_e_number ?? '',
        sep_d_number: techObj.sep_d_number ?? '',
        certifications_json: techObj.certifications_json ?? '',
        meters_json: techObj.meters_json ?? ''
      }
      if (techObj.id) map[`id:${String(techObj.id).trim().toLowerCase()}`] = entry
      if (techObj.name) map[`nm:${String(techObj.name).trim().toLowerCase()}`] = entry
    })
    localStorage.setItem(EXT_CREDS_CACHE_KEY, JSON.stringify(map))
  } catch (_) {}
}

const mergeTechsWithExtData = (baseList = [], cloudExtItems = null, persistBatch = false) => {
  const localExt = readLocalExtMap()
  const hasCloudExt = Array.isArray(cloudExtItems)
  const cloudById = new Map()
  const cloudByName = new Map()

  if (hasCloudExt) {
    cloudExtItems.forEach(it => {
      if (!it) return
      if (it.id) cloudById.set(String(it.id).trim().toLowerCase(), it)
      if (it.name) cloudByName.set(String(it.name).trim().toLowerCase(), it)
    })
  }

  const mergedList = baseList.filter(Boolean).map(t => {
    const idKey = String(t.id || '').trim().toLowerCase()
    const nmKey = String(t.name || '').trim().toLowerCase()

    const cHit = hasCloudExt ? ((idKey && cloudById.get(idKey)) || (nmKey && cloudByName.get(nmKey)) || null) : null
    const lHit = localExt[`id:${idKey}`] || localExt[`nm:${nmKey}`] || null

    const resolveField = (field) => {
      if (cHit) return cHit[field] || t[field] || ''
      if (t[field] !== undefined && t[field] !== '') return t[field]
      return lHit?.[field] ?? ''
    }

    return {
      ...t,
      is_active: isTechActive(t) ? 'TAK' : 'NIE',
      base_city: resolveField('base_city'),
      sep_e_number: resolveField('sep_e_number'),
      sep_d_number: resolveField('sep_d_number'),
      certifications_json: resolveField('certifications_json'),
      meters_json: resolveField('meters_json')
    }
  })

  if (persistBatch && mergedList.length > 0) {
    writeLocalExtBatch(mergedList)
  }

  return mergedList
}

export const useTechniciansStore = defineStore('technicians', () => {
  const authStore = useAuthStore()
  const settingsStore = useSettingsStore()

  const technicians = shallowRef([])
  const stations = shallowRef([])
  const isLoading = ref(false)

  const activeTabs = ref(['ALL'])
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'tq_m_' + Date.now(), logic: 'AND', text: '' }])
  const expandedIds = ref([])

  let inflightFetch = null
  let activeWrites = 0
  let writeVersion = 0

  // Bezpieczny odczyt koloru głównego bez wywoływania useTheme() wewnątrz Pinia
  const getStoreAccentHex = () => {
    if (!authStore.isDev) return '#58b347'
    const candidate = String(settingsStore.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  }

  const getDefaultTabs = () => {
    const userAccent = getStoreAccentHex()
    return [
      { id: 'ALL', name: 'WSZYSCY', filter: 'ALL', color: userAccent, icon: ICON_USERS, customQueries: [] },
      { id: 'SEP_ALERT', name: 'WYGASŁE UPRAWNIENIA', filter: 'SYSTEM', color: '#ef4444', icon: ICON_ALERT, customQueries: [] },
      { id: 'CONTRACT_ALERT', name: 'WYGASAJĄCE UMOWY', filter: 'SYSTEM', color: '#f97316', icon: ICON_CONTRACT, customQueries: [] }
    ]
  }

  // Natychmiastowa aktualizacja koloru kafelka "WSZYSCY", gdy DEV zmienia kolor w Ustawieniach
  watch(
    () => [authStore.isDev, settingsStore.mainColor],
    () => {
      const allTab = kpiTabs.value.find(t => t.id === 'ALL')
      if (allTab) {
        allTab.color = getStoreAccentHex()
      }
    }
  )

  const loadTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem(TECH_UI_STORAGE_KEY)) || {}
      const savedTabs = localStore.tabs || []

      if (savedTabs.length > 0) {
        const defaults = getDefaultTabs()
        const updatedTabs = savedTabs.map(tab => {
          const defaultEquivalent = defaults.find(d => d.id === tab.id)
          if (defaultEquivalent && (defaultEquivalent.filter === 'ALL' || defaultEquivalent.filter === 'SYSTEM')) {
            tab.filter = defaultEquivalent.filter
            if (tab.id === 'ALL') tab.color = defaultEquivalent.color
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

  const saveTabsConfiguration = (extraUiState = {}) => {
    try {
      const existing = JSON.parse(localStorage.getItem(TECH_UI_STORAGE_KEY)) || {}
      const updated = {
        ...existing,
        ...extraUiState,
        tabs: kpiTabs.value,
        active_tabs: activeTabs.value || ['ALL'],
        expanded_ids: expandedIds.value || []
      }
      localStorage.setItem(TECH_UI_STORAGE_KEY, JSON.stringify(updated))
      settingsStore.syncModuleState('techniciansUi', updated, TECH_UI_STORAGE_KEY)
    } catch (_) {}
  }

  const persistQuickCache = () => {
    try {
      // Nie powielamy tutaj tabeli stacji ani wielkich poligonów GeoJSON
      const slimTechs = (technicians.value || []).map(({ zone_geometry, ...rest }) => rest)
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        technicians: slimTechs
      }))
    } catch (_) {}
  }

  const syncTechsToOtherStores = (nextTechs) => {
    try {
      const activeOnly = (nextTechs || []).filter(isTechActive)
      const mapStore = useMapStore()
      const scheduleStore = useScheduleStore()
      const storageStore = useStorageStore()
      const ticketsStore = useTicketsStore()
      const billingsStore = useBillingsStore()

      if (Array.isArray(mapStore.techs) && mapStore.techs.length > 0) {
        mapStore.techs = activeOnly.map(t => {
          const existing = mapStore.techs.find(mt => String(mt.id) === String(t.id))
          return existing ? { ...existing, ...t, zone_geometry: t.zone_geometry || existing.zone_geometry } : t
        })
      }
      if (Array.isArray(scheduleStore.techList)) scheduleStore.techList = [...activeOnly]
      if (Array.isArray(storageStore.techs)) storageStore.techs = [...activeOnly]
      if (Array.isArray(ticketsStore.techList)) {
        ticketsStore.techList = [...activeOnly]
        ticketsStore.setupTechTabs?.()
      }
      if (billingsStore) {
        const nextMap = { ...(billingsStore.techMap || {}) }
        ;(nextTechs || []).forEach(t => {
          if (t?.name) nextMap[t.name] = t.zone_color || t.color || nextMap[t.name] || '#0ea5e9'
        })
        billingsStore.techMap = nextMap
        billingsStore.techList = activeOnly.map(t => t?.name).filter(Boolean)
        billingsStore.setupTechTabs?.()
        billingsStore.persistQuickCache?.()
      }
    } catch (_) {}
  }

  const fetchTechniciansData = async (silent = false) => {
    loadTabsConfiguration()

    // 1. Hydracja w 0 ms z pamięci podręcznej (bez żadnego zapisu I/O w pętli)
    if (technicians.value.length === 0) {
      try {
        const mapStore = useMapStore()
        const rawCache = localStorage.getItem(CACHE_KEY)
        const parsedCache = rawCache ? JSON.parse(rawCache) : null

        if (parsedCache?.technicians?.length > 0) {
          technicians.value = mergeTechsWithExtData(parsedCache.technicians, null, false)
        } else if (mapStore.techs?.length > 0) {
          technicians.value = mergeTechsWithExtData(mapStore.techs, null, false)
        }

        if (mapStore.stations?.length > 0) {
          stations.value = [...mapStore.stations]
        } else if (parsedCache?.stations?.length > 0) {
          stations.value = parsedCache.stations
        }
      } catch (_) {}
    }

    isLoading.value = technicians.value.length === 0 && !silent

    if (!isGasAvailable()) {
      isLoading.value = false
      return
    }

    if (activeWrites > 0 || isChannelBusy('technicians')) {
      isLoading.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    const fetchStartVersion = writeVersion

    // 2. Równoległe pobranie kadr, stacji i rozszerzonych uprawnień z ochroną writeVersion
    inflightFetch = (async () => {
      try {
        const mapStore = useMapStore()
        const alreadyHasStations = stations.value.length > 0 || (mapStore.stations?.length || 0) > 0
        const [techRes, mapRes, extRes] = await Promise.all([
          runGasCall('getTechniciansFromBase'),
          (silent && alreadyHasStations) ? Promise.resolve(null) : runGasCall('getMapData').catch(() => null),
          runGasCall('getTechniciansCredentialsExt').catch(() => null)
        ])

        if (mapRes?.dictionaries) {
          setSystemDictionaries(mapRes.dictionaries)
        }

        // Gwarancja, że spóźniony odczyt z sieci nie nadpisze lokalnej edycji 0 ms wykonanej w międzyczasie
        if (activeWrites === 0 && writeVersion === fetchStartVersion && !techRes?.__mockSkipped) {
          const parsedTechs = Array.isArray(techRes) ? techRes : (techRes?.data || [])
          const extItems = Array.isArray(extRes?.items) ? extRes.items : null
          technicians.value = mergeTechsWithExtData(parsedTechs, extItems, true)
          syncTechsToOtherStores(technicians.value)
        }

        if (mapRes?.stations) {
          stations.value = mapRes.stations.filter(Boolean)
        } else if (mapStore.stations?.length > 0 && stations.value.length === 0) {
          stations.value = [...mapStore.stations]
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
    const fallbackAccent = getStoreAccentHex()
    const isEdit = Boolean(payload.id && !String(payload.id).startsWith('TECH_TMP_'))
    const stableId = isEdit ? String(payload.id) : generateCleanId()
    const resolvedColor = payload.zone_color || payload.color || fallbackAccent

    const existingHit = technicians.value.find(t => String(t.id) === stableId)
    const resolvedActive = payload.is_active !== undefined
      ? (isTechActive(payload) ? 'TAK' : 'NIE')
      : (existingHit ? (isTechActive(existingHit) ? 'TAK' : 'NIE') : 'TAK')

    const techRecord = {
      ...payload,
      id: stableId,
      is_active: resolvedActive,
      zone_color: resolvedColor,
      color: resolvedColor
    }

    const prevSnapshot = [...technicians.value]
    writeVersion++

    // 1. Natychmiastowa aktualizacja stanu w 0 ms (shallowRef)
    const idx = technicians.value.findIndex(t =>
      String(t.id) === stableId ||
      (isEdit && payload.name && String(t.name || '').toLowerCase() === String(payload.name).toLowerCase())
    )

    if (idx !== -1) {
      const next = [...technicians.value]
      next[idx] = { ...next[idx], ...techRecord }
      technicians.value = next
    } else {
      technicians.value = [techRecord, ...technicians.value]
    }

    writeLocalExtBatch([techRecord])
    persistQuickCache()
    syncTechsToOtherStores(technicians.value)
    if (onSuccess) onSuccess(techRecord)

    if (!isGasAvailable()) return

    // 2. Zapis w kolejce FIFO z podmianą docelowego UUID zwróconego z Code.gs
    const plainPayload = JSON.parse(JSON.stringify(techRecord))
    activeWrites++
    enqueueSyncTask(
      'technicians',
      async () => {
        const baseRes = await runGasCall('saveTechnicianToBase', plainPayload)
        const serverId = baseRes?.id || baseRes?.data?.id
        if (serverId && String(serverId) !== stableId) {
          plainPayload.id = String(serverId)
          const curIdx = technicians.value.findIndex(t => String(t.id) === stableId)
          if (curIdx !== -1) {
            const updated = [...technicians.value]
            updated[curIdx] = { ...updated[curIdx], id: String(serverId) }
            technicians.value = updated
            writeLocalExtBatch([updated[curIdx]])
            persistQuickCache()
            syncTechsToOtherStores(updated)
          }
        }
        await runGasCall('saveTechnicianCredentialsExt', plainPayload)
      },
      {
        onRollback: () => {
          writeVersion++
          technicians.value = prevSnapshot
          persistQuickCache()
          syncTechsToOtherStores(prevSnapshot)
        }
      }
    ).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const deleteTechnician = (id) => {
    const backup = [...technicians.value]
    writeVersion++
    technicians.value = technicians.value.filter(t => String(t.id) !== String(id))
    persistQuickCache()
    syncTechsToOtherStores(technicians.value)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('technicians', () => runGasCall('deleteTechnicianFromBase', id), {
      onRollback: () => {
        writeVersion++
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
    writeVersion++
    technicians.value = technicians.value.filter(t => !idSet.has(String(t.id)))
    persistQuickCache()
    syncTechsToOtherStores(technicians.value)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('technicians', () => runGasCall('deleteTechniciansBulk', Array.from(idsArray)), {
      onRollback: () => {
        writeVersion++
        technicians.value = backup
        persistQuickCache()
        syncTechsToOtherStores(backup)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const setTechniciansActive = (idsInput, makeActive = false, onSuccess = null) => {
    const idsArr = (Array.isArray(idsInput) ? idsInput : [idsInput]).map(String).filter(Boolean)
    if (idsArr.length === 0) return

    const idSet = new Set(idsArr)
    const nextFlag = makeActive ? 'TAK' : 'NIE'
    const backup = [...technicians.value]
    writeVersion++

    technicians.value = technicians.value.map(t =>
      idSet.has(String(t.id)) ? { ...t, is_active: nextFlag } : t
    )
    persistQuickCache()
    syncTechsToOtherStores(technicians.value)
    if (onSuccess) onSuccess(nextFlag)

    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('technicians', () => runGasCall('setTechniciansActiveStatus', idsArr, Boolean(makeActive)), {
      onRollback: () => {
        writeVersion++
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
    setTechniciansActive,
    deleteTechnician,
    massDeleteTechnicians
  }
})