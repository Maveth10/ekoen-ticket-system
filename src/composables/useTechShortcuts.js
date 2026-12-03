import { ref, computed, watch, nextTick } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useBillingsStore } from '../stores/useBillingsStore'
import { useAnalyticsStore } from '../stores/useAnalyticsStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useMapStore } from '../stores/useMapStore'
import { formatAccountName } from './userFormat'

const INTERNAL_SHORTCUT_ROLES = new Set([
  'DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER',
  'DISPATCHER', 'KOORDYNATOR', 'DYSPOZYTOR',
  'TECHNICIAN', 'HOTLINE', 'AUDITOR', 'SUBCONTRACTOR', 'EMPLOYEE'
])

const parseExplicitSlotDigit = (rawShortcut) => {
  const s = String(rawShortcut || '').trim()
  if (!s) return null
  const m = s.match(/^(?:alt\s*\+?\s*|#)?([1-9])$/i)
  return m ? parseInt(m[1], 10) : null
}

const isTechActive = (t) => {
  const flag = String(t?.is_active ?? 'TAK').trim().toUpperCase()
  return flag !== 'NIE' && flag !== 'FALSE' && flag !== '0' && flag !== 'INACTIVE'
}

export function useTechShortcuts({ currentActiveView, isAuthenticated }) {
  const authStore = useAuthStore()
  const settingsStore = useSettingsStore()
  const techniciansStore = useTechniciansStore()
  const ticketsStore = useTicketsStore()
  const scheduleStore = useScheduleStore()
  const billingsStore = useBillingsStore()
  const analyticsStore = useAnalyticsStore()
  const stationsStore = useStationsStore()
  const storageStore = useStorageStore()
  const offersStore = useOffersStore()
  const mapStore = useMapStore()

  const activeSlot = ref(0)
  const showSlotsPopover = ref(false)
  const cleanupByView = new Map()
  let initialTechFetchTriggered = false

  // Zbiorcza pula aktywnych techników z pamięci RAM lub bufora IndexedDB
  const rawActiveTechs = computed(() => {
    const byName = new Map()
    const collect = (arr) => {
      if (!Array.isArray(arr)) return
      arr.forEach((raw) => {
        if (!raw) return
        const obj = typeof raw === 'string' ? { id: raw, name: raw } : raw
        if (!isTechActive(obj)) return
        const cleanName = formatAccountName(obj.name || '')
        if (!cleanName || /^[0-9a-f-]{24,}$/i.test(cleanName)) return
        const key = cleanName.toLowerCase()
        const prev = byName.get(key) || {}
        byName.set(key, {
          id: obj.id || prev.id || cleanName,
          name: cleanName,
          color: obj.zone_color || obj.color || prev.color || '#58b347',
          shortcut_key: obj.shortcut_key ?? prev.shortcut_key ?? ''
        })
      })
    }

    collect(techniciansStore.technicians)
    collect(scheduleStore.techList)
    collect(ticketsStore.techList)
    collect(storageStore.techs)
    collect(mapStore.techs)
    collect(billingsStore.techList)

    if (byName.size === 0) {
      try {
        const cached = JSON.parse(localStorage.getItem('CACHE_TECHNICIANS_DATA') || 'null')
        if (cached?.technicians) collect(cached.technicians)
      } catch (_) {}
    }

    return Array.from(byName.values())
  })

  // Mapowanie slotów Alt+1 .. Alt+9: 1) Ustawienia użytkownika -> 2) shortcut_key z Kadr -> 3) Alfabetycznie
  const techSlots = computed(() => {
    const list = rawActiveTechs.value
    const userMap = settingsStore.techShortcutMap || {}
    const slots = new Array(9).fill(null)
    const disabledSlots = new Set()
    const assignedNames = new Set()

    // 1. Osobiste przypisania z Ustawień
    for (let i = 1; i <= 9; i++) {
      const customVal = String(userMap[String(i)] || '').trim()
      if (!customVal || customVal === 'AUTO') continue
      if (customVal === 'NONE') {
        disabledSlots.add(i - 1)
        continue
      }
      const found = list.find(t => t.name.toLowerCase() === customVal.toLowerCase())
      if (found) {
        slots[i - 1] = { ...found, slot: i, isExplicit: true }
        assignedNames.add(found.name.toLowerCase())
      }
    }

    // 2. Domyślne pole shortcut_key z tabeli sys_technicians
    list.forEach((t) => {
      if (assignedNames.has(t.name.toLowerCase())) return
      const digit = parseExplicitSlotDigit(t.shortcut_key)
      if (digit && digit >= 1 && digit <= 9 && !slots[digit - 1] && !disabledSlots.has(digit - 1)) {
        slots[digit - 1] = { ...t, slot: digit, isExplicit: true }
        assignedNames.add(t.name.toLowerCase())
      }
    })

    // 3. Automatyczne uzupełnienie wolnych slotów alfabetycznie
    const remaining = list
      .filter(t => !assignedNames.has(t.name.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name, 'pl'))

    let remIdx = 0
    for (let i = 0; i < 9 && remIdx < remaining.length; i++) {
      if (!slots[i] && !disabledSlots.has(i)) {
        slots[i] = { ...remaining[remIdx++], slot: i + 1, isExplicit: false }
      }
    }

    return slots.filter(Boolean)
  })

  const activeShortcutTech = computed(() => {
    if (!activeSlot.value) return null
    return techSlots.value.find(s => s.slot === activeSlot.value) || null
  })

  const ensureTechsLoadedOnce = () => {
    if (initialTechFetchTriggered) return
    if (!techniciansStore.technicians || techniciansStore.technicians.length === 0) {
      initialTechFetchTriggered = true
      techniciansStore.fetchTechniciansData?.(true)
    }
  }

  const findMainPanelSearchInput = () => {
    if (typeof document === 'undefined') return null
    const mainEl = document.getElementById('main-content-area')
    if (!mainEl) return null
    const inputs = Array.from(mainEl.querySelectorAll('input[type="text"], input[type="search"], input:not([type])'))
    return inputs.find((el) => {
      if (el.disabled || el.readOnly) return false
      const rect = el.getBoundingClientRect()
      return rect.width > 80 && rect.height > 18
    }) || null
  }

  const applyDomInputValue = (inputEl, textVal) => {
    if (!inputEl) return
    inputEl.value = textVal
    inputEl.dispatchEvent(new Event('input', { bubbles: true }))
  }

  const registerCleanupOnce = (viewKey, fn) => {
    if (!cleanupByView.has(viewKey)) {
      cleanupByView.set(viewKey, fn)
    }
  }

  const applyGenericStoreOrDomFilter = (viewKey, storeObj, tech) => {
    const nameLow = tech.name.toLowerCase()
    const safeTabId = 'TECH_' + tech.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_')

    // 1. Zakładki KPI w store (np. Harmonogram, Rozliczenia)
    if (storeObj && Array.isArray(storeObj.kpiTabs) && Array.isArray(storeObj.activeTabs)) {
      const matchedTab = storeObj.kpiTabs.find((tb) => {
        const tid = String(tb?.id || '')
        const tnm = String(tb?.name || '').trim().toLowerCase()
        const tQueries = JSON.stringify(tb?.customQueries || []).toLowerCase()
        return (
          tid === safeTabId ||
          tid === String(tech.id) ||
          tnm === nameLow ||
          tQueries.includes(`tech_exact:${nameLow}`)
        )
      })

      if (matchedTab) {
        const prevTabs = [...storeObj.activeTabs]
        registerCleanupOnce(viewKey, () => { storeObj.activeTabs = prevTabs.length ? prevTabs : ['ALL'] })
        storeObj.activeTabs = [matchedTab.id]
        return true
      }
    }

    // 2. Dedykowane pole wybranego technika w store
    if (storeObj && 'selectedTechId' in storeObj) {
      const prev = storeObj.selectedTechId
      registerCleanupOnce(viewKey, () => { storeObj.selectedTechId = prev })
      storeObj.selectedTechId = tech.id
      return true
    }
    if (storeObj && 'selectedTech' in storeObj) {
      const prev = storeObj.selectedTech
      registerCleanupOnce(viewKey, () => { storeObj.selectedTech = prev })
      storeObj.selectedTech = tech.name
      return true
    }

    // 3. Tablica zapytań UniversalSearch w store (searchQueriesMain)
    if (storeObj && Array.isArray(storeObj.searchQueriesMain)) {
      const prevQ = JSON.parse(JSON.stringify(storeObj.searchQueriesMain))
      registerCleanupOnce(viewKey, () => { storeObj.searchQueriesMain = prevQ })
      storeObj.searchQueriesMain = [{ id: `alt_q_${Date.now()}`, logic: 'AND', text: tech.name }]
      return true
    }

    // 4. Proste pole tekstowe w store
    if (storeObj && typeof storeObj.quickSearch === 'string') {
      const prev = storeObj.quickSearch
      registerCleanupOnce(viewKey, () => { storeObj.quickSearch = prev })
      storeObj.quickSearch = tech.name
      return true
    }
    if (storeObj && typeof storeObj.searchQuery === 'string') {
      const prev = storeObj.searchQuery
      registerCleanupOnce(viewKey, () => { storeObj.searchQuery = prev })
      storeObj.searchQuery = tech.name
      return true
    }

    // 5. Fallback do głównego pola wyszukiwania w aktywnym widoku DOM
    nextTick(() => {
      const inputEl = findMainPanelSearchInput()
      if (inputEl) {
        const prevVal = inputEl.value
        registerCleanupOnce(viewKey, () => {
          const curInput = findMainPanelSearchInput()
          if (curInput) applyDomInputValue(curInput, prevVal || '')
        })
        applyDomInputValue(inputEl, tech.name)
      }
    })
    return true
  }

  const applyFilterToView = (viewName, tech) => {
    if (!tech || !viewName || viewName === 'dashboard' || viewName === 'settings') return

    if (viewName === 'tickets') {
      const prevTabs = [...(ticketsStore.activeTabs || ['ALL'])]
      const prevQueries = JSON.parse(JSON.stringify(ticketsStore.searchQueriesMain || [{ id: 'tq_0', logic: 'AND', text: '' }]))
      registerCleanupOnce('tickets', () => {
        ticketsStore.activeTabs = prevTabs.length ? prevTabs : ['ALL']
        ticketsStore.searchQueriesMain = prevQueries
      })

      const safeId = 'TECH_' + tech.name.trim().toUpperCase().replace(/[^A-Z0-9]/g, '_')
      if (!ticketsStore.kpiTabs.some(t => t.id === safeId)) {
        ticketsStore.kpiTabs.push({
          id: safeId,
          name: tech.name.toUpperCase(),
          filter: 'SYSTEM',
          color: tech.color || '#0ea5e9',
          icon: '',
          customQueries: [{ id: 'tq_tech_' + safeId, logic: 'AND', text: 'TECH_EXACT:' + tech.name }],
          isHidden: true
        })
      }
      ticketsStore.activeTabs = [safeId]
      ticketsStore.searchQueriesMain = [{ id: `tq_m_${Date.now()}`, logic: 'AND', text: '' }]
    } else if (viewName === 'analytics') {
      const prev = analyticsStore.quickSearch
      registerCleanupOnce('analytics', () => { analyticsStore.quickSearch = prev || '' })
      analyticsStore.quickSearch = tech.name
    } else if (viewName === 'schedule') {
      applyGenericStoreOrDomFilter('schedule', scheduleStore, tech)
    } else if (viewName === 'billings') {
      applyGenericStoreOrDomFilter('billings', billingsStore, tech)
    } else if (viewName === 'stations') {
      applyGenericStoreOrDomFilter('stations', stationsStore, tech)
    } else if (viewName === 'storage') {
      applyGenericStoreOrDomFilter('storage', storageStore, tech)
    } else if (viewName === 'offers') {
      applyGenericStoreOrDomFilter('offers', offersStore, tech)
    } else if (viewName === 'technicians') {
      applyGenericStoreOrDomFilter('technicians', techniciansStore, tech)
    } else if (viewName === 'map') {
      applyGenericStoreOrDomFilter('map', mapStore, tech)
    } else {
      applyGenericStoreOrDomFilter(viewName, null, tech)
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ekoen:tech-shortcut', {
        detail: { slot: tech.slot, tech, view: viewName }
      }))
    }
  }

  const clearShortcutFilter = () => {
    activeSlot.value = 0
    showSlotsPopover.value = false
    cleanupByView.forEach((restoreFn) => {
      try { restoreFn() } catch (_) {}
    })
    cleanupByView.clear()

    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ekoen:tech-shortcut', {
        detail: { slot: 0, tech: null, view: currentActiveView.value }
      }))
    }
  }

  const selectShortcutSlot = (slotNum) => {
    ensureTechsLoadedOnce()
    if (!slotNum || slotNum === activeSlot.value) {
      clearShortcutFilter()
      return
    }
    const target = techSlots.value.find(s => s.slot === slotNum)
    if (!target) return

    activeSlot.value = slotNum
    showSlotsPopover.value = false
    applyFilterToView(currentActiveView.value, target)
  }

  watch(currentActiveView, (nextView) => {
    showSlotsPopover.value = false
    if (activeShortcutTech.value && nextView && nextView !== 'dashboard') {
      nextTick(() => applyFilterToView(nextView, activeShortcutTech.value))
    }
  })

  watch(isAuthenticated, (authed) => {
    if (authed) ensureTechsLoadedOnce()
    else clearShortcutFilter()
  })

  const handleGlobalAltKeydown = (e) => {
    if (!isAuthenticated.value) return
    const role = String(authStore.user?.role || '').toUpperCase()
    if (!INTERNAL_SHORTCUT_ROLES.has(role)) return

    // Wyłącznie lewy Alt (bez Ctrl, Shift, Meta oraz bez prawego AltGr od polskich znaków)
    if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
    if (e.getModifierState?.('AltGraph') || e.location === 2) return

    const code = String(e.code || '')
    const isTopDigit = /^Digit([0-9])$/.exec(code)
    const isNumpadDigit = /^Numpad([0-9])$/.exec(code)
    if (!isTopDigit && !isNumpadDigit) return

    // Zostawiamy Alt+Numpad w polach tekstowych (kody znaków Windows)
    const tag = String(e.target?.tagName || '').toUpperCase()
    if (isNumpadDigit && (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable)) {
      return
    }

    const digit = parseInt((isTopDigit || isNumpadDigit)[1], 10)
    e.preventDefault()
    e.stopPropagation()

    if (digit === 0) {
      if (activeSlot.value !== 0) clearShortcutFilter()
      return
    }

    selectShortcutSlot(digit)
  }

  return {
    techSlots,
    activeSlot,
    activeShortcutTech,
    showSlotsPopover,
    selectShortcutSlot,
    clearShortcutFilter,
    handleGlobalAltKeydown
  }
}