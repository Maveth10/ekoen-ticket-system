import { defineStore } from 'pinia'
import { ref, shallowRef, watch } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useOffersStore } from './useOffersStore'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'

const ICON_BOX = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTIxIDhhMiAyIDAgMCAwLTEtMS43M2wtNy00YTIgMiAwIDAgMC0yIDBsLTcgNEEyIDIgMCAwIDAgMyA4djhhMiAyIDAgMCAwIDEgMS43M2w3IDRhMiAyIDAgMCAwIDIgMGw3LTRBMiAyIDAgMCAwIDIxIDE2WiIvPjxwYXRoIGQ9Im0zLjMgNyA4LjcgNSA4LjctNSIvPjxwYXRoIGQ9Ik0xMiAyMlYxMiIvPjwvc3ZnPg=="
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_TRUCK = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTUgMThIM2MtLjYgMC0xLS40LTEtMVY3YzAtLjYuNC0xIDEtMWgxMGMuNiAwIDEgLjQgMSAxdjExIi8+PHBhdGggZD0iTTE0IDloNGw0IDR2NWgtMyIvPjxjaXJjbGUgY3g9IjcuNSIgY3k9IjE4IiByPSIyLjUiLz48Y2lyY2xlIGN4PSIxNy41IiBjeT0iMTgiIHI9IjIuNSIvPjwvc3ZnPg=="
const ICON_LOGS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTMgMTJhOSA5IDAgMSAwIDktOSA5Ljc1IDkuNzUgMCAwIDAtNi43NCAyLjc0TDMgOCIvPjxwYXRoIGQ9Ik0zIDN2NWg1Ii8+PHBhdGggZD0iTTEyIDd2NWw0IDIiLz48L3N2Zz4="

const CACHE_KEY = 'CACHE_STORAGE_DATA'
export const STORAGE_UI_KEY = 'EKOEN_STORAGE_UI'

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

const normalizeOpName = (raw) => {
  const up = String(raw || '').trim().toUpperCase()
  if (up === 'ZUZYCIE' || up === 'ZUŻYCIE') return 'ZUŻYCIE'
  if (up === 'PRZESUNIECIE' || up === 'PRZESUNIĘCIE') return 'PRZESUNIĘCIE'
  if (up === 'DOSTAWA') return 'DOSTAWA'
  return up || 'PRZESUNIĘCIE'
}

export const useStorageStore = defineStore('storage', () => {
  const authStore = useAuthStore()
  const settingsStore = useSettingsStore()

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
  let writeVersion = 0

  const getStoreAccentHex = () => {
    if (!authStore.isDev) return '#58b347'
    const candidate = String(settingsStore.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  }

  const getDefaultTabs = (mode) => {
    const userAccent = getStoreAccentHex()
    const baseIcon = mode === 'mobile' ? ICON_TRUCK : mode === 'logs' ? ICON_LOGS : ICON_BOX
    const baseTitle = mode === 'zg_central' ? 'Katalog Magazynu' : mode === 'mobile' ? 'Sprzęt w terenie' : 'Wszystkie operacje'

    if (mode === 'logs') {
      return [{ id: 'ALL', name: baseTitle, filter: 'ALL', color: userAccent, icon: baseIcon, customQueries: [] }]
    }

    return [
      { id: 'ALL', name: baseTitle, filter: 'ALL', color: userAccent, icon: baseIcon, customQueries: [] },
      { id: 'LOW_STOCK', name: 'Niski Stan', filter: 'LOW_STOCK', color: '#ef4444', icon: ICON_ALERT, customQueries: [] }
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
      const localStore = JSON.parse(localStorage.getItem(STORAGE_UI_KEY)) || {}
      if (localStore.active_module && !['zg_central', 'mobile', 'logs'].includes(activeModule.value)) {
        activeModule.value = localStore.active_module
      }

      const savedTabs = localStore[`tabs_${activeModule.value}`] || []
      const defaults = getDefaultTabs(activeModule.value)

      if (savedTabs.length > 0) {
        const updatedTabs = savedTabs
          // Odfiltrowanie ewentualnych starych zakładek z surowym <svg> zamiast Base64
          .map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && (defaultEquivalent.filter === 'ALL' || defaultEquivalent.filter === 'LOW_STOCK')) {
              return {
                ...tab,
                filter: defaultEquivalent.filter,
                icon: defaultEquivalent.icon,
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

      const thrRaw = localStore.lowStockThreshold ?? localStore.low_stock_threshold
      if (thrRaw !== undefined) {
        const parsedThr = parseInt(thrRaw, 10)
        lowStockThreshold.value = isNaN(parsedThr) ? 3 : parsedThr
      }
    } catch (_) {
      kpiTabs.value = getDefaultTabs(activeModule.value)
    }
  }

  const saveTabsConfiguration = (extraState = {}) => {
    try {
      const localStore = JSON.parse(localStorage.getItem(STORAGE_UI_KEY)) || {}
      const updated = {
        ...localStore,
        ...extraState,
        active_module: activeModule.value || 'zg_central',
        active_tabs: activeTabs.value || ['ALL'],
        lowStockThreshold: lowStockThreshold.value,
        expanded_zg: expandedCategoriesZG.value || [],
        expanded_mobile: expandedCategoriesMobile.value || [],
        [`tabs_${activeModule.value}`]: kpiTabs.value
      }
      localStorage.setItem(STORAGE_UI_KEY, JSON.stringify(updated))
      settingsStore.syncModuleState('storageUi', updated, STORAGE_UI_KEY)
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
      const uiSaved = JSON.parse(localStorage.getItem(STORAGE_UI_KEY)) || {}
      const savedZG = Array.isArray(uiSaved.expanded_zg)
        ? uiSaved.expanded_zg
        : JSON.parse(localStorage.getItem('EKOEN_EXPANDED_zg_central') || 'null')

      if (Array.isArray(savedZG)) expandedCategoriesZG.value = savedZG
      else if (expandedCategoriesZG.value.length === 0 && parts.value.length > 0) {
        expandedCategoriesZG.value = [...new Set(parts.value.map(p => p.category).filter(Boolean))].slice(0, 2)
      }

      const savedMob = Array.isArray(uiSaved.expanded_mobile)
        ? uiSaved.expanded_mobile
        : JSON.parse(localStorage.getItem('EKOEN_EXPANDED_mobile') || 'null')

      if (Array.isArray(savedMob)) expandedCategoriesMobile.value = savedMob
      else if (expandedCategoriesMobile.value.length === 0) {
        expandedCategoriesMobile.value = ['WIDOK OGÓLNY (WSZYSTKIE CZĘŚCI)']
      }
    } catch (_) {}
  }

  const fetchStorageData = async (silent = false) => {
    loadTabsConfiguration()

    // 1. Natychmiastowa hydracja z Cache (0 ms)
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

    isLoading.value = parts.value.length === 0 && !silent

    if (!isGasAvailable()) {
      isLoading.value = false
      return
    }

    if (activeWrites > 0 || isChannelBusy('storage')) {
      isLoading.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    const fetchStartVersion = writeVersion

    // 2. Cichy odczyt z GAS z ochroną przed nadpisaniem świeższych zmian lokalnych
    inflightFetch = (async () => {
      try {
        const res = await runGasCall('getStorageData')
        if (res && res.success && !res.__mockSkipped) {
          const data = res.data || res
          if (activeWrites === 0 && writeVersion === fetchStartVersion) {
            parts.value = data.parts || []
            logs.value = data.logs || []
          }
          if (Array.isArray(data.techs) && data.techs.length > 0) techs.value = data.techs
          if (Array.isArray(data.open_tickets)) openTickets.value = data.open_tickets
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

  // Obsługuje kody ZG, WA, WAW oraz zarówno ID jak i pełną nazwę serwisanta
  const resolvePartStockKey = (partObj, locationId) => {
    const clean = String(locationId || '').trim()
    if (!clean) return ''
    const up = clean.toUpperCase()
    if (up === 'ZG') return 'zg_stock'
    if (up === 'WA' || up === 'WAW') return 'warsaw_stock'

    const low = clean.toLowerCase()
    const tech = (techs.value || []).find(
      t => String(t.id || '').trim().toLowerCase() === low || String(t.name || '').trim().toLowerCase() === low
    )
    const targetName = tech?.name ? tech.name.trim() : clean
    const existingCol = Object.keys(partObj || {}).find(
      k => k.trim().toLowerCase() === targetName.toLowerCase()
    )
    return existingCol || targetName
  }

  // Optymistyczny zapis operacji magazynowej (0 ms UI + kolejka FIFO w tle)
  const saveOperationToCloud = (payload, onSuccess, onFailure) => {
    const plainPayload = JSON.parse(JSON.stringify(payload || {}))
    const opNorm = normalizeOpName(plainPayload.type || plainPayload.operation_type)
    const skuRaw = String(plainPayload.part_sku || plainPayload.sku || plainPayload.part_id || '').trim()
    const skuLow = skuRaw.toLowerCase()
    const qty = Math.max(0, parseInt(plainPayload.quantity ?? plainPayload.qty, 10) || 0)
    const fromLoc = plainPayload.from ?? plainPayload.source ?? ''
    const toLoc = plainPayload.to ?? plainPayload.destination ?? ''
    const ticketNum = plainPayload.ticket_number || plainPayload.ticket_id || ''

    const prevParts = [...parts.value]
    const prevLogs = [...logs.value]
    writeVersion++

    let resolvedPartName = skuRaw
    const partIdx = parts.value.findIndex(
      p => String(p.id_sku || p.sku || p.id || '').toLowerCase().trim() === skuLow
    )

    if (partIdx > -1 && qty > 0) {
      const target = { ...parts.value[partIdx] }
      resolvedPartName = target.name || skuRaw

      if (opNorm === 'DOSTAWA') {
        const toKey = resolvePartStockKey(target, toLoc || 'ZG')
        if (toKey) target[toKey] = (parseInt(target[toKey], 10) || 0) + qty
      } else if (opNorm === 'PRZESUNIĘCIE') {
        const fromKey = resolvePartStockKey(target, fromLoc)
        const toKey = resolvePartStockKey(target, toLoc)
        if (fromKey) target[fromKey] = Math.max(0, (parseInt(target[fromKey], 10) || 0) - qty)
        if (toKey) target[toKey] = (parseInt(target[toKey], 10) || 0) + qty
      } else if (opNorm === 'ZUŻYCIE') {
        const fromKey = resolvePartStockKey(target, fromLoc)
        if (fromKey) target[fromKey] = Math.max(0, (parseInt(target[fromKey], 10) || 0) - qty)
        target.used_stock = (parseInt(target.used_stock, 10) || 0) + qty
      }

      const nextParts = [...parts.value]
      nextParts[partIdx] = target
      parts.value = nextParts
    }

    const logTechLabel = opNorm === 'DOSTAWA'
      ? (toLoc || 'ZG')
      : (opNorm === 'PRZESUNIĘCIE' ? `${fromLoc} -> ${toLoc}` : (plainPayload.technician_id || fromLoc))

    const optimisticLog = {
      id: `LOG_OPT_${Date.now()}`,
      date: new Date().toISOString(),
      operation_type: opNorm,
      part_sku: skuRaw,
      quantity: qty,
      technician_id: logTechLabel,
      source: fromLoc,
      destination: toLoc,
      ticket_id: ticketNum,
      notes: plainPayload.notes || ''
    }
    logs.value = [optimisticLog, ...logs.value]
    persistQuickCache()

    // Natychmiastowe odbicie zużytej części na otwartym zgłoszeniu w Centrum Zgłoszeń (0 ms)
    const cleanTicketCode = String(ticketNum).split(/\s+/)[0].replace(/^#/, '').trim().toLowerCase()
    if (opNorm === 'ZUŻYCIE' && cleanTicketCode && qty > 0) {
      try {
        const ticketsStore = useTicketsStore()
        if (Array.isArray(ticketsStore.tickets)) {
          const tkIdx = ticketsStore.tickets.findIndex(t =>
            [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
              .filter(Boolean)
              .some(k => String(k).replace(/^#/, '').trim().toLowerCase() === cleanTicketCode)
          )
          if (tkIdx > -1) {
            const line = `[${skuRaw}] ${resolvedPartName} x${qty}`
            const prevStr = String(ticketsStore.tickets[tkIdx].parts_str || '').trim()
            if (!prevStr.toLowerCase().includes(skuLow)) {
              ticketsStore.tickets[tkIdx].parts_str = prevStr ? `${line}\n${prevStr}` : line
            }
          }
        }
      } catch (_) {}
    }

    if (onSuccess) onSuccess()
    if (!isGasAvailable()) return

    const gasPayload = {
      ...plainPayload,
      type: opNorm,
      operation_type: opNorm,
      part_sku: skuRaw,
      quantity: qty,
      from: fromLoc,
      to: toLoc,
      source: fromLoc,
      destination: toLoc,
      ticket_number: ticketNum,
      ticket_id: ticketNum
    }

    activeWrites++
    enqueueSyncTask('storage', () => runGasCall('saveStorageOperation', gasPayload), {
      onRollback: (err) => {
        writeVersion++
        parts.value = prevParts
        logs.value = prevLogs
        persistQuickCache()
        if (onFailure) onFailure(err)
      }
    }).finally(() => {
      activeWrites = Math.max(0, activeWrites - 1)
    })
  }

  // Optymistyczny zapis pozycji asortymentu / floty (0 ms + propagacja do Zgłoszeń i Ofert + FIFO)
  const savePartToCloud = (payload, onSuccess, onFailure) => {
    const cleanSku = String(payload.id_sku || payload.sku || '').trim().toUpperCase()
    const record = {
      zg_stock: 0,
      warsaw_stock: 0,
      used_stock: 0,
      ...payload,
      id: payload.id || `PRT_${Date.now()}`,
      id_sku: cleanSku,
      sku: cleanSku
    }

    const prevParts = [...parts.value]
    writeVersion++

    const idx = parts.value.findIndex(
      p => (p.id && payload.id && String(p.id) === String(payload.id)) ||
           (cleanSku && String(p.id_sku || p.sku || '').toUpperCase() === cleanSku)
    )

    const nextParts = [...parts.value]
    if (idx > -1) nextParts[idx] = { ...nextParts[idx], ...record }
    else nextParts.unshift(record)
    parts.value = nextParts
    persistQuickCache()

    // Natychmiastowe udostępnienie nowej/edytowanej części w Diagnozie oraz Kreatorze Ofert (0 ms)
    if (!record.vehicle_plate && (cleanSku || record.name)) {
      try {
        const offersStore = useOffersStore()
        if (Array.isArray(offersStore.warehouseParts)) {
          const rawPrice = parseFloat(String(record.price || '0').replace(/\s/g, '').replace(/[^\d.,-]/g, '').replace(',', '.')) || 0
          const whEntry = {
            id: `WH_${cleanSku || record.id}`,
            item_type: 'WAREHOUSE_PART',
            code: cleanSku,
            name: record.name || cleanSku,
            category: record.category || '',
            unit_price_pln: rawPrice
          }
          const wIdx = offersStore.warehouseParts.findIndex(w => String(w.code || '').toUpperCase() === cleanSku)
          if (wIdx > -1) offersStore.warehouseParts[wIdx] = whEntry
          else offersStore.warehouseParts.unshift(whEntry)
        }
      } catch (_) {}
    }

    if (onSuccess) onSuccess(record)
    if (!isGasAvailable()) return

    const plain = JSON.parse(JSON.stringify(record))
    activeWrites++
    enqueueSyncTask('storage', () => runGasCall('savePartToBase', plain), {
      onRollback: (err) => {
        writeVersion++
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
    writeVersion++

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
        writeVersion++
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