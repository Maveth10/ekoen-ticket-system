import { watch } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useMapStore } from '../stores/useMapStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useBillingsStore } from '../stores/useBillingsStore'
import { useGroupTicketsStore } from '../stores/useGroupTicketsStore'

export const normalizeTechPersonKey = (val) =>
  String(val || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const isTechFlagActive = (rawFlag) => {
  if (rawFlag === false || rawFlag === 0) return false
  const s = String(rawFlag ?? 'TAK').trim().toUpperCase()
  return !['NIE', 'FALSE', '0', 'INACTIVE', 'SUSPENDED', 'ZAWIESZONY', 'OFF'].includes(s)
}

export const buildInactiveTechLookup = (allTechRecords = []) => {
  const inactiveIds = new Set()
  const inactiveNames = new Set()

  ;(allTechRecords || []).forEach((t) => {
    if (!t || typeof t !== 'object') return
    if (!isTechFlagActive(t.is_active ?? t.active ?? t.status)) {
      if (t.id) inactiveIds.add(String(t.id).trim().toLowerCase())
      const norm = normalizeTechPersonKey(t.name)
      if (norm) {
        inactiveNames.add(norm)
        const parts = norm.split(' ').filter(Boolean)
        if (parts.length === 2) inactiveNames.add(`${parts[1]} ${parts[0]}`)
      }
    }
  })

  const isTechAllowed = (cand) => {
    if (!cand) return false
    if (typeof cand === 'string') {
      const clean = cand.trim()
      if (!clean) return false
      if (inactiveIds.has(clean.toLowerCase())) return false
      const norm = normalizeTechPersonKey(clean)
      return norm ? !inactiveNames.has(norm) : false
    }
    if (!isTechFlagActive(cand.is_active ?? cand.active ?? cand.status)) return false
    if (cand.id && inactiveIds.has(String(cand.id).trim().toLowerCase())) return false
    const norm = normalizeTechPersonKey(cand.name || cand.label || '')
    if (norm && inactiveNames.has(norm)) return false
    return true
  }

  return { inactiveIds, inactiveNames, isTechAllowed }
}

let guardInstalled = false

// Globalny strażnik wycinający w 0 ms nieaktywnych techników ze wszystkich modułów operacyjnych i cache'u
export const installActiveTechsGuard = () => {
  if (guardInstalled) return
  guardInstalled = true

  const authStore = useAuthStore()
  const techniciansStore = useTechniciansStore()
  const ticketsStore = useTicketsStore()
  const scheduleStore = useScheduleStore()
  const stationsStore = useStationsStore()
  const mapStore = useMapStore()
  const storageStore = useStorageStore()
  const billingsStore = useBillingsStore()
  const gtStore = useGroupTicketsStore()

  const purgeInactiveFromStores = () => {
    const { isTechAllowed } = buildInactiveTechLookup(techniciansStore.technicians || [])

    const cleanStoreArray = (storeObj, propName, onCleaned) => {
      const arr = storeObj?.[propName]
      if (!Array.isArray(arr) || arr.length === 0) return
      if (arr.some(item => !isTechAllowed(item))) {
        storeObj[propName] = arr.filter(item => isTechAllowed(item))
        if (typeof onCleaned === 'function') onCleaned(storeObj[propName])
      }
    }

    cleanStoreArray(ticketsStore, 'techList', (cleaned) => {
      ticketsStore.setupTechTabs?.()
      try {
        const raw = localStorage.getItem('CACHE_TICKETS_SHARED_REFS')
        if (raw) {
          const parsed = JSON.parse(raw)
          parsed.techList = cleaned
          localStorage.setItem('CACHE_TICKETS_SHARED_REFS', JSON.stringify(parsed))
        }
      } catch (_) {}
    })

    cleanStoreArray(scheduleStore, 'techList')
    cleanStoreArray(mapStore, 'techs')
    cleanStoreArray(stationsStore, 'techs')
    cleanStoreArray(storageStore, 'techs')
    cleanStoreArray(billingsStore, 'techs')
    cleanStoreArray(gtStore, 'techs')
  }

  watch(
    () => [
      techniciansStore.technicians,
      ticketsStore.techList,
      scheduleStore.techList,
      mapStore.techs,
      stationsStore.techs,
      storageStore.techs,
      billingsStore.techs,
      gtStore.techs
    ],
    () => purgeInactiveFromStores(),
    { deep: true, immediate: true }
  )

  watch(
    () => [authStore.user?.email, authStore.isClientPortalRole],
    ([email, isClient]) => {
      if (email && !isClient && (!techniciansStore.technicians || techniciansStore.technicians.length === 0)) {
        techniciansStore.fetchTechniciansData?.(true)
      }
    },
    { immediate: true }
  )
}