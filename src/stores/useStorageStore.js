import { defineStore } from 'pinia'
import { ref, shallowRef } from 'vue'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useOffersStore } from './useOffersStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const ICON_BOX = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTExIDhhMiAyIDAgMCAwLTEtMS43M2wtNy00YTIgMiAwIDAgMC0yIDBsLTcgNEEyIDIgMCAwIDAgMyA4djhhMiAyIDAgMCAwIDEgMS43M2w3IDRhMiAyIDAgMCAwIDIgMGw3LTRBMiAyIDAgMCAwIDIxIDE2WiIvPjxwYXRoIGQ9Im0zLjMgNyA4LjcgNSA4LjctNSIvPjxwYXRoIGQ9Ik0xMiAyMlYxMiIvPjwvc3ZnPg=="
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_TRUCK = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTUgMThIM2MtLjYgMC0xLS40LTEtMVY3YzAtLjYuNC0xIDEtMWgxMGMuNiAwIDEgLjQgMSAxdjExIi8+PHBhdGggZD0iTTE0IDloNGw0IDR2NWgtMyIvPjxjaXJjbGUgY3g9IjcuNSIgY3k9IjE4IiByPSIyLjUiLz48Y2lyY2xlIGN4PSIxNy41IiBjeT0iMTgiIHI9IjIuNSIvPjwvc3ZnPg=="
const ICON_LOGS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTMgMTJhOSA5IDAgMSAwIDktOSA5Ljc1IDkuNzUgMCAwIDAtNi43NCAyLjc0TDMgOCIvPjxwYXRoIGQ9Ik0zIDN2NWg1Ii8+PHBhdGggZD0iTTEyIDd2NWw0IDIiLz48L3N2Zz4="

const CACHE_KEY = 'CACHE_STORAGE_DATA'
const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => resolve(typeof res === 'string' ? JSON.parse(res) : res))
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

export const useStorageStore = defineStore('storage', () => {
  const parts = shallowRef([])
  const techs = shallowRef([])
  const logs = shallowRef([])
  const openTickets = shallowRef([])
  const isLoading = ref(false)

  const activeModule = ref('zg_central')
  const activeTabs = ref(['ALL'])
  const kpiTabs = ref([])
  const searchQueriesMain = ref([{ id: 'q_m_' + Date.now(), logic: 'AND', text: '' }])
  const lowStockThreshold = ref(3)

  const expandedCategoriesZG = ref([])
  const expandedCategoriesMobile = ref([])

  const hoveredPartId = ref(null)
  const lockedPartId = ref(null)

  let inflightFetch = null
  let activeWrites = 0

  const getDefaultTabs = (mode) => {
    const baseIcon = mode === 'mobile' ? ICON_TRUCK : mode === 'logs' ? ICON_LOGS : ICON_BOX
    const baseTitle = mode === 'zg_central' ? 'Katalog Magazynu' : mode === 'mobile' ? 'Sprzęt w terenie' : 'Wszystkie operacje'

    if (mode === 'logs') {
      return [{ id: 'ALL', name: baseTitle, filter: 'ALL', color: '#58b347', icon: baseIcon, customQueries: [] }]
    }

    return [
      { id: 'ALL', name: baseTitle, filter: 'ALL', color: '#58b347', icon: baseIcon, customQueries: [] },
      { id: 'LOW_STOCK', name: 'Niski Stan', filter: 'LOW_STOCK', color: '#ef4444', icon: ICON_ALERT, customQueries: [] }
    ]
  }

  const loadTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_STORAGE_UI')) || {}
      const savedTabs = localStore[`tabs_${activeModule.value}`] || []

      if (savedTabs.length > 0) {
        const defaults = getDefaultTabs(activeModule.value)
        const updatedTabs = savedTabs.map(tab => {
          const defaultEquivalent = defaults.find(d => d.id === tab.id)
          if (defaultEquivalent && (defaultEquivalent.filter === 'ALL' || defaultEquivalent.filter === 'LOW_STOCK')) {
            tab.filter = defaultEquivalent.filter
          }
          return tab
        })

        defaults.forEach(dTab => {
          if (!updatedTabs.find(sTab => sTab.id === dTab.id)) updatedTabs.push(dTab)
        })
        kpiTabs.value = updatedTabs
      } else {
        kpiTabs.value = getDefaultTabs(activeModule.value)
      }

      if (localStore.lowStockThreshold !== undefined) {
        lowStockThreshold.value = parseInt(localStore.lowStockThreshold, 10) || 3
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs(activeModule.value)
    }
  }

  const saveTabsConfiguration = () => {
    try {
      const localStore = JSON.parse(localStorage.getItem('EKOEN_STORAGE_UI')) || {}
      localStore[`tabs_${activeModule.value}`] = kpiTabs.value
      localStore.lowStockThreshold = lowStockThreshold.value
      localStorage.setItem('EKOEN_STORAGE_UI', JSON.stringify(localStore))

      const settingsStore = useSettingsStore()
      settingsStore.syncModuleState('storageUi', localStore, 'EKOEN_STORAGE_UI')
    } catch (_) {}
  }

  const persistQuickCache = () => {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        parts: parts.value,
        techs: techs.value,
        logs: logs.value.slice(0, 400),
        openTickets: openTickets.value.slice(0, 300)
      }))
    } catch (_) {}
  }

  const restoreExpandedAccordions = () => {
    try {
      const savedZG = JSON.parse(localStorage.getItem('EKOEN_EXPANDED_zg_central'))
      if (Array.isArray(savedZG)) expandedCategoriesZG.value = savedZG
      else if (expandedCategoriesZG.value.length === 0) {
        expandedCategoriesZG.value = [...new Set(parts.value.map(p => p.category).filter(Boolean))].slice(0, 4)
      }

      const savedMob = JSON.parse(localStorage.getItem('EKOEN_EXPANDED_mobile'))
      if (Array.isArray(savedMob)) expandedCategoriesMobile.value = savedMob
      else if (expandedCategoriesMobile.value.length === 0) {
        expandedCategoriesMobile.value = ['WIDOK OGÓLNY (WSZYSTKIE CZĘŚCI)'].concat(techs.value.map(t => t.id))
      }
    } catch (_) {}
  }

  const fetchStorageData = async (silent = false) => {
    loadTabsConfiguration()

    // 1. Błyskawiczny odczyt z Cache (0 ms)
    if (parts.value.length === 0) {
      try {
        const raw = localStorage.getItem(CACHE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed.parts?.length) parts.value = parsed.parts
          if (parsed.techs?.length) techs.value = parsed.techs
          if (parsed.logs?.length) logs.value = parsed.logs
          if (parsed.openTickets?.length) openTickets.value = parsed.openTickets
          restoreExpandedAccordions()
        }
      } catch (_) {}
    }

    if (parts.value.length === 0 && !silent) {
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

    // 2. Pobranie danych w tle z zachowaniem open_tickets dla modala operacji
    inflightFetch = (async () => {
      try {
        const res = await runGasCall('getStorageData')
        if (res && res.success) {
          const data = res.data || res
          if (activeWrites === 0) {
            parts.value = data.parts || []
            logs.value = data.logs || []
          }
          techs.value = data.techs || []
          openTickets.value = data.open_tickets || []
          restoreExpandedAccordions()
          persistQuickCache()
        }
      } catch (err) {
        console.error('[useStorageStore] Błąd pobierania danych magazynu:', err)
      } finally {
        isLoading.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  // Pomocnik wyznaczający klucz kolumny w obiekcie części dla ZG / WA / ID technika
  const resolvePartStockKey = (partObj, locationId) => {
    if (locationId === 'ZG') return 'zg_stock'
    if (locationId === 'WA') return 'warsaw_stock'
    const tech = (techs.value || []).find(t => String(t.id) === String(locationId))
    if (!tech?.name) return ''
    const existingCol = Object.keys(partObj || {}).find(
      k => k.toLowerCase().trim() === tech.name.toLowerCase().trim()
    )
    return existingCol || tech.name
  }

  // Optymistyczna rejestracja operacji magazynowej (0 ms UI + kolejka FIFO w tle)
  const saveOperationToCloud = (payload, onSuccess, onFailure) => {
    const plainPayload = JSON.parse(JSON.stringify(payload))
    const qty = parseInt(plainPayload.quantity, 10) || 0
    const skuLow = String(plainPayload.part_sku || '').toLowerCase().trim()

    const prevParts = [...parts.value]
    const prevLogs = [...logs.value]

    // 1. Natychmiastowe przeliczenie stanów w pamięci (0 ms, klon tablicy dla shallowRef)
    const partIdx = parts.value.findIndex(
      p => String(p.id_sku || p.sku || '').toLowerCase().trim() === skuLow
    )

    if (partIdx > -1 && qty > 0) {
      const target = { ...parts.value[partIdx] }

      if (plainPayload.type === 'DOSTAWA') {
        const toKey = resolvePartStockKey(target, plainPayload.to)
        if (toKey) target[toKey] = (parseInt(target[toKey], 10) || 0) + qty
      } else if (plainPayload.type === 'PRZESUNIĘCIE') {
        const fromKey = resolvePartStockKey(target, plainPayload.from)
        const toKey = resolvePartStockKey(target, plainPayload.to)
        if (fromKey) target[fromKey] = Math.max(0, (parseInt(target[fromKey], 10) || 0) - qty)
        if (toKey) target[toKey] = (parseInt(target[toKey], 10) || 0) + qty
      } else if (plainPayload.type === 'ZUŻYCIE') {
        const fromKey = resolvePartStockKey(target, plainPayload.from)
        if (fromKey) target[fromKey] = Math.max(0, (parseInt(target[fromKey], 10) || 0) - qty)
        target.used_stock = (parseInt(target.used_stock, 10) || 0) + qty
      }

      const nextParts = [...parts.value]
      nextParts[partIdx] = target
      parts.value = nextParts
    }

    const logTechLabel = plainPayload.type === 'DOSTAWA'
      ? plainPayload.to
      : (plainPayload.type === 'PRZESUNIĘCIE' ? `${plainPayload.from} -> ${plainPayload.to}` : (plainPayload.technician_id || plainPayload.from))

    const optimisticLog = {
      id: `LOG_OPT_${Date.now()}`,
      date: new Date().toISOString(),
      operation_type: plainPayload.type,
      part_sku: plainPayload.part_sku,
      quantity: qty,
      technician_id: logTechLabel,
      ticket_id: plainPayload.ticket_number || '',
      notes: plainPayload.notes || ''
    }
    logs.value = [optimisticLog, ...logs.value]
    persistQuickCache()

    if (onSuccess) onSuccess()

    if (!isGasAvailable()) return

    // 2. Zapis do Google Sheets w kolejce bez blokowania ekranu
    activeWrites++
    enqueueSyncTask('storage', () => runGasCall('saveStorageOperation', plainPayload), {
      onRollback: (err) => {
        parts.value = prevParts
        logs.value = prevLogs
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
      if (activeWrites === 0) fetchStorageData(true)
    })
  }

  // Optymistyczny zapis i usuwanie pozycji asortymentu / pojazdu (0 ms + kolejka FIFO)
  const savePartToCloud = (payload, onSuccess, onFailure) => {
    const cleanSku = String(payload.id_sku || payload.sku || '').trim().toUpperCase()
    const record = {
      ...payload,
      id: payload.id || `PRT_${Date.now()}`,
      id_sku: cleanSku,
      sku: cleanSku
    }

    const prevParts = [...parts.value]
    const idx = parts.value.findIndex(
      p => (p.id && String(p.id) === String(record.id)) || String(p.id_sku || p.sku || '').toUpperCase() === cleanSku
    )

    const nextParts = [...parts.value]
    if (idx > -1) nextParts[idx] = { ...nextParts[idx], ...record }
    else nextParts.unshift(record)
    parts.value = nextParts
    persistQuickCache()

    if (onSuccess) onSuccess(record)
    if (!isGasAvailable()) return

    const plain = JSON.parse(JSON.stringify(record))
    activeWrites++
    enqueueSyncTask('storage', () => runGasCall('savePartToBase', plain), {
      onRollback: (err) => {
        parts.value = prevParts
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  const deletePartFromCloud = (skuOrId, onSuccess, onFailure) => {
    const needle = String(skuOrId || '').trim().toLowerCase()
    const prevParts = [...parts.value]
    parts.value = parts.value.filter(
      p => String(p.id_sku || p.sku || '').toLowerCase() !== needle && String(p.id || '').toLowerCase() !== needle
    )
    persistQuickCache()

    try {
      const ticketsStore = useTicketsStore()
      if (Array.isArray(ticketsStore.partsCatalog)) {
        ticketsStore.partsCatalog = ticketsStore.partsCatalog.filter(c => String(c.sku || '').toLowerCase() !== needle)
      }
      const offersStore = useOffersStore()
      if (Array.isArray(offersStore.warehouseParts)) {
        offersStore.warehouseParts = offersStore.warehouseParts.filter(w => String(w.code || '').toLowerCase() !== needle)
      }
    } catch (_) {}

    if (onSuccess) onSuccess()
    if (!isGasAvailable()) return

    activeWrites++
    enqueueSyncTask('storage', () => runGasCall('deletePartFromBase', skuOrId), {
      onRollback: (err) => {
        parts.value = prevParts
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  return {
    parts,
    techs,
    logs,
    openTickets,
    isLoading,
    activeModule,
    activeTabs,
    kpiTabs,
    searchQueriesMain,
    lowStockThreshold,
    expandedCategoriesZG,
    expandedCategoriesMobile,
    hoveredPartId,
    lockedPartId,
    loadTabsConfiguration,
    saveTabsConfiguration,
    fetchStorageData,
    saveOperationToCloud,
    savePartToCloud,
    deletePartFromCloud
  }
})