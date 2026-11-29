<template>
  <div class="flex flex-col h-full bg-[#f4f6f8] relative z-10 overflow-auto custom-scrollbar" @click="closeAllDropdowns">
    
    <UniversalKpi 
      title="Zarządzanie Kadrami"
      subtitle="Lista pracowników, uprawnienia, pojazdy i przypisane strefy."
      :views="[]"
      activeView=""
      :activeTabs="store.activeTabs"
      :tabs="store.kpiTabs"
      :tabCounts="tabCounts"
      @select-tab="setActiveTab"
      @edit-tab="editTab"
      @delete-tab="confirmDeleteTab"
      @open-modal="openNewTabModal"
      @reorder-tabs="handleReorderTabs"
      @save-settings="saveUserConfig"
    />

    <UniversalSearch 
      :queries="store.searchQueriesMain"
      placeholder="Szukaj imię, telefon, rejestrację, skrót..."
      @add-row="store.searchQueriesMain.push({ id: 'sq_' + Date.now(), logic: 'AND', text: '' })"
      @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
    >
      <template #actions>
        <!-- Sortowanie kadry -->
        <select
          v-model="sortMode"
          @change="persistTechUiConfig"
          class="bg-white border border-slate-200 rounded-xl px-3.5 text-xs font-extrabold text-slate-700 h-[42px] mr-2 shadow-sm focus:outline-none focus:border-[#58b347] cursor-pointer"
        >
          <option value="NAME_ASC">Sortuj: Alfabetycznie (A–Z)</option>
          <option value="TICKETS_DESC">Sortuj: Aktywne zgłoszenia</option>
          <option value="STATIONS_DESC">Sortuj: Liczba stacji</option>
          <option value="SEP_ASC">Sortuj: Termin uprawnień SEP</option>
        </select>

        <!-- Szybkie rozwinięcie / zwinięcie kart -->
        <button
          type="button"
          @click="toggleExpandAll"
          class="bg-white border border-slate-200 hover:border-[#58b347] text-slate-600 hover:text-[#58b347] font-extrabold px-3.5 rounded-xl text-xs h-[42px] mr-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
        >
          {{ areAllExpanded ? 'Zwiń wszystkie' : 'Rozwiń wszystkie' }}
        </button>

        <div class="bg-slate-50 border border-slate-200/80 rounded-xl px-4 text-[11px] font-black tracking-wider uppercase text-slate-500 shadow-sm flex items-center gap-2 h-[42px] mr-2">
          <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          WIDOCZNYCH: <span class="text-[#58b347] font-black text-sm ml-1">{{ filteredTechs.length }} / {{ store.technicians.length }}</span>
        </div>

        <button v-if="selectedIds.length > 0" @click="massDelete" class="bg-red-50 text-red-600 border border-red-100 font-extrabold px-4 py-2.5 rounded-xl text-[13px] hover:bg-red-100 shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          Usuń ({{ selectedIds.length }})
        </button>

        <button @click.stop="openAddTechModal(null)" class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px]">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
          Nowy pracownik
        </button>
      </template>
    </UniversalSearch>

    <div class="px-8 pt-6 pb-8 flex-1 flex flex-col relative shrink-0 min-h-0">
      <div v-if="store.isLoading && (!store.technicians || store.technicians.length === 0)" class="flex-1 flex flex-col gap-3 w-full">
        <div class="w-full bg-white border border-slate-100 rounded-2xl p-4 shadow-sm animate-pulse flex flex-col gap-4" v-for="n in 5" :key="n">
           <div class="h-10 bg-slate-200 rounded-xl w-full"></div>
        </div>
      </div>

      <TechniciansList 
        v-else
        :technicians="paginatedTechs" 
        :allStations="mergedStationsList"
        :selectedIds="selectedIds"
        :expandedIds="store.expandedIds"
        @toggle="toggleExpanded"
        @toggle-select="toggleSelectOne"
        @edit-tech="openAddTechModal"
        @delete-tech="confirmDeleteTech"
        @open-analytics="openStationAnalytics"
        @copy="showCopyToast"
      />
      
      <div v-if="filteredTechs.length > currentPage * 50" class="p-6 text-center border-t border-slate-100 bg-slate-50/50 rounded-b-2xl mt-4 shrink-0">
        <button @click="currentPage++" class="bg-white border border-slate-200 text-slate-600 font-bold px-6 py-2.5 rounded-xl hover:bg-slate-50 transition-colors shadow-sm text-xs uppercase tracking-widest">Załaduj więcej wyników</button>
      </div>
    </div>

    <!-- TOAST -->
    <div v-show="toast.show" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] bg-[#58b347] text-white px-8 py-3.5 rounded-full shadow-[0_10px_30px_rgba(88,179,71,0.5)] flex items-center justify-center gap-3 border border-[#499b3a] transition-all duration-300">
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-[13px] font-black uppercase tracking-widest whitespace-nowrap">{{ toast.msg }}</span>
    </div>

    <!-- MODALE UNIWERSALNE -->
    <UniversalTabModal 
      :show="showTabModal" :isEditing="!!editingTabId" :form="modalForm" :searchQueries="searchQueriesModal"
      @close="showTabModal = false" @save="saveTab"
    />
    <ConfirmModal 
      :show="confirmModal.show" :message="confirmModal.message"
      @cancel="confirmModal.show = false" @confirm="executeConfirm"
    />
    
    <!-- MODAL PRACOWNIKA -->
    <TechnicianFormModal
      :show="showAddTechModal"
      :techData="operationTech"
      @close="showAddTechModal = false"
      @save="saveTech"
      @delete="confirmDeleteTechFromModal"
    />

    <!-- MODAL ANALITYKI STACJI -->
    <StationAnalyticsModal
      :show="showAnalyticsModal"
      :stationQp="analyticsQp"
      @close="showAnalyticsModal = false"
    />

  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import TechniciansList from './TechniciansList.vue'
import TechnicianFormModal from '../../modals/TechnicianFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'

const store = useTechniciansStore()
const stationsStore = useStationsStore()
const mapStore = useMapStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const storageStore = useStorageStore()
const settingsStore = useSettingsStore()

// Obsługa dat ISO (RRRR-MM-DD) oraz polskich (DD.MM.RRRR / DD/MM/RRRR)
const parseFlexibleDate = (raw) => {
  if (!raw) return null
  const s = String(raw).trim()
  if (!s || s === '-') return null

  const plMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/)
  if (plMatch) {
    const d = new Date(Number(plMatch[3]), Number(plMatch[2]) - 1, Number(plMatch[1]), 23, 59, 59)
    return isNaN(d.getTime()) ? null : d
  }

  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

const getExpiryStatus = (dateString) => {
  const d = parseFlexibleDate(dateString)
  if (!d) return { isExpired: false, isExpiring: false, timestamp: Number.MAX_SAFE_INTEGER }
  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000)
  return {
    isExpired: diffDays < 0,
    isExpiring: diffDays >= 0 && diffDays <= 30,
    timestamp: d.getTime()
  }
}

const checkTechSearch = (tech, queryObj) => {
  const q = String(queryObj?.text || queryObj || '').toLowerCase().trim()
  if (!q) return true
  const hay = [
    tech.name, tech.phone, tech.email, tech.car_plate,
    tech.car_category, tech.shortcut_key, tech.region, tech.notes
  ].filter(Boolean).join(' | ').toLowerCase()
  return hay.includes(q)
}

const evaluateTechTab = (t, tab) => {
  if (tab.filter === 'ALL') return true
  if (tab.id === 'SEP_ALERT') {
    const st = getExpiryStatus(t.sep_expiry)
    return st.isExpired || st.isExpiring
  }
  if (tab.id === 'CONTRACT_ALERT') {
    const st = getExpiryStatus(t.contract_expiry)
    return st.isExpired || st.isExpiring
  }

  if (tab.customQueries) {
    const validSearch = tab.customQueries.filter(q => q.text.trim() !== '')
    if (validSearch.length === 0) return true

    let match = checkTechSearch(t, validSearch[0])
    if (validSearch[0].logic === 'NOT') match = !match
    for (let i = 1; i < validSearch.length; i++) {
      const cMet = checkTechSearch(t, validSearch[i])
      if (validSearch[i].logic === 'AND') match = match && cMet
      else if (validSearch[i].logic === 'OR') match = match || cMet
      else if (validSearch[i].logic === 'NOT') match = match && !cMet
    }
    return match
  }
  return true
}

store.getBaseList = () => store.technicians
store.duplicateIds = []
const { evaluateQueries } = useSmartKpiFilters(store, checkTechSearch)

const currentPage = ref(1)
const sortMode = ref('NAME_ASC')
const selectedIds = ref([])
const toast = ref({ show: false, msg: '' })
const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: "", color: "#58b347", iconPreviewBase64: "", selectedIconName: "" })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: "", onConfirm: null })

const showAddTechModal = ref(false)
const operationTech = ref(null)
const showAnalyticsModal = ref(false)
const analyticsQp = ref('')

// Żywa pula stacji (łączy dane z Kadr, Bazy Stacji oraz Mapy bez czekania na odświeżenie)
const mergedStationsList = computed(() => {
  if (Array.isArray(stationsStore.stations) && stationsStore.stations.length > 0) return stationsStore.stations
  if (Array.isArray(store.stations) && store.stations.length > 0) return store.stations
  if (Array.isArray(mapStore.stations) && mapStore.stations.length > 0) return mapStore.stations
  return []
})

// Indeks O(1) do sortowania po liczbie stacji i aktywnych zgłoszeń
const quickSortMetrics = computed(() => {
  const stationCountByTech = new Map()
  const ticketCountByTech = new Map()

  ;(store.technicians || []).forEach(t => {
    const key = String(t.name || '').trim().toLowerCase()
    stationCountByTech.set(key, 0)
    ticketCountByTech.set(key, 0)
  })

  mergedStationsList.value.forEach(s => {
    const raw = String(s.technician_id || s.technician || '').toLowerCase()
    if (!raw) return
    ;(store.technicians || []).forEach(t => {
      const nm = String(t.name || '').trim().toLowerCase()
      const tid = String(t.id || '').trim().toLowerCase()
      if ((nm && raw.includes(nm)) || (tid && raw.includes(tid))) {
        stationCountByTech.set(nm, (stationCountByTech.get(nm) || 0) + 1)
      }
    })
  })

  const allLiveTickets = [...(ticketsStore.tickets || []), ...(scheduleStore.tickets || [])]
  const seenTicketKeys = new Set()
  allLiveTickets.forEach(tk => {
    const tkKey = String(tk.ticket_code || tk.ticket_number || tk.t_code || tk.id || '').trim().toLowerCase()
    if (!tkKey || seenTicketKeys.has(tkKey)) return
    seenTicketKeys.add(tkKey)

    const st = String(tk.ticket_status || tk.status || tk.t_status || '').toLowerCase()
    if (st.includes('wykonano') || st.includes('zrealizowano') || st.includes('zamknięt') || st.includes('closed') || st.includes('anulow') || (st.includes('rozliczone') && !st.includes('nierozliczone'))) return

    const rawTech = String(tk.technician_id || tk.techName || tk.tech || '').trim().toLowerCase()
    if (!rawTech) return
    ;(store.technicians || []).forEach(t => {
      const nm = String(t.name || '').trim().toLowerCase()
      const tid = String(t.id || '').trim().toLowerCase()
      if (rawTech === nm || rawTech === tid || (nm && rawTech.includes(nm))) {
        ticketCountByTech.set(nm, (ticketCountByTech.get(nm) || 0) + 1)
      }
    })
  })

  return { stationCountByTech, ticketCountByTech }
})

const tabCounts = computed(() => {
  const counts = {}
  if (!store.kpiTabs) return counts

  let searchFilteredBase = store.technicians || []
  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')
  if (validSearch.length > 0) {
    searchFilteredBase = searchFilteredBase.filter(t => evaluateQueries(t, store.searchQueriesMain))
  }

  store.kpiTabs.forEach(tab => {
    counts[tab.id] = searchFilteredBase.filter(t => evaluateTechTab(t, tab)).length
  })
  return counts
})

const filteredTechs = computed(() => {
  let base = [...(store.technicians || [])]
  const activeTabsIds = store.activeTabs || ['ALL']

  if (!activeTabsIds.includes('ALL')) {
    const activeTabObjs = activeTabsIds.map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)
    base = base.filter(t => activeTabObjs.every(tab => evaluateTechTab(t, tab)))
  }

  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')
  if (validSearch.length > 0) {
    base = base.filter(t => evaluateQueries(t, store.searchQueriesMain))
  }

  const { stationCountByTech, ticketCountByTech } = quickSortMetrics.value
  base.sort((a, b) => {
    const nmA = String(a.name || '').trim().toLowerCase()
    const nmB = String(b.name || '').trim().toLowerCase()

    if (sortMode.value === 'TICKETS_DESC') {
      const diff = (ticketCountByTech.get(nmB) || 0) - (ticketCountByTech.get(nmA) || 0)
      if (diff !== 0) return diff
    } else if (sortMode.value === 'STATIONS_DESC') {
      const diff = (stationCountByTech.get(nmB) || 0) - (stationCountByTech.get(nmA) || 0)
      if (diff !== 0) return diff
    } else if (sortMode.value === 'SEP_ASC') {
      const expA = getExpiryStatus(a.sep_expiry).timestamp
      const expB = getExpiryStatus(b.sep_expiry).timestamp
      if (expA !== expB) return expA - expB
    }
    return nmA.localeCompare(nmB, 'pl')
  })

  return base
})

const paginatedTechs = computed(() => filteredTechs.value.slice(0, currentPage.value * 50))

const areAllExpanded = computed(() =>
  paginatedTechs.value.length > 0 && paginatedTechs.value.every(t => store.expandedIds.includes(t.id))
)

const toggleExpandAll = () => {
  if (areAllExpanded.value) {
    store.expandedIds = []
  } else {
    store.expandedIds = paginatedTechs.value.map(t => t.id)
  }
  persistTechUiConfig()
}

const toggleExpanded = (id) => {
  if (store.expandedIds.includes(id)) {
    store.expandedIds.splice(store.expandedIds.indexOf(id), 1)
  } else {
    store.expandedIds.push(id)
  }
  persistTechUiConfig()
}

const toggleSelectOne = (id) => {
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter(x => x !== id)
  else selectedIds.value.push(id)
}

const openAddTechModal = (tech = null) => {
  operationTech.value = tech
  showAddTechModal.value = true
}

const propagateTechChangesToOtherStores = () => {
  if (mapStore.fetchMapData) mapStore.fetchMapData(true)
  if (stationsStore.fetchStationsData) stationsStore.fetchStationsData()
  if (scheduleStore.fetchScheduleData) scheduleStore.fetchScheduleData()
}

const saveTech = (payload) => {
  store.saveTechnician(payload, () => {
    showAddTechModal.value = false
    propagateTechChangesToOtherStores()
    toast.value = { show: true, msg: 'Pracownik zapisany i zsynchronizowany!' }
    setTimeout(() => { toast.value.show = false }, 3000)
  })
}

const confirmDeleteTechFromModal = (id) => {
  showAddTechModal.value = false
  confirmDeleteTech({ id })
}

const confirmDeleteTech = (tech) => {
  confirmModal.value = {
    show: true, message: "Czy na pewno chcesz bezpowrotnie usunąć tego pracownika?",
    onConfirm: () => {
      store.deleteTechnician(tech.id)
      selectedIds.value = selectedIds.value.filter(id => id !== tech.id)
      propagateTechChangesToOtherStores()
      toast.value = { show: true, msg: 'Pracownik usunięty!' }
      setTimeout(() => { toast.value.show = false }, 3000)
    }
  }
}

const massDelete = () => {
  confirmModal.value = {
    show: true, message: `Czy na pewno chcesz usunąć ${selectedIds.value.length} zaznaczonych pracowników?`,
    onConfirm: () => {
      store.massDeleteTechnicians(selectedIds.value)
      selectedIds.value = []
      propagateTechChangesToOtherStores()
      toast.value = { show: true, msg: 'Pracownicy usunięci!' }
      setTimeout(() => { toast.value.show = false }, 3000)
    }
  }
}

const openStationAnalytics = (qp) => {
  analyticsQp.value = qp
  showAnalyticsModal.value = true
}

const showCopyToast = (label) => {
  toast.value = { show: true, msg: `Skopiowano: ${label}` }
  setTimeout(() => { toast.value.show = false }, 2000)
}

const closeAllDropdowns = () => {}

// --- SYNCHRONIZACJA KONFIGURACJI KADR Z CHMURĄ (sys_users) ---
const loadTechUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('EKOEN_TECHS_UI')) || {}
    if (saved.sort_mode) sortMode.value = saved.sort_mode
    if (Array.isArray(saved.active_tabs) && saved.active_tabs.length > 0) {
      store.activeTabs = saved.active_tabs
    }
    if (Array.isArray(saved.expanded_ids)) {
      store.expandedIds = saved.expanded_ids
    }
    if (Array.isArray(saved.techs_tabs) && saved.techs_tabs.length > 0) {
      store.kpiTabs = saved.techs_tabs
    }
  } catch (_) {}
}

const persistTechUiConfig = () => {
  try {
    const payload = {
      sort_mode: sortMode.value,
      active_tabs: store.activeTabs || ['ALL'],
      expanded_ids: store.expandedIds || [],
      techs_tabs: store.kpiTabs || []
    }
    settingsStore.syncModuleState('techniciansUi', payload, 'EKOEN_TECHS_UI')
  } catch (_) {}
}

const setActiveTab = (filterId) => {
  let current = Array.isArray(store.activeTabs) ? [...store.activeTabs] : ['ALL']

  if (filterId === 'ALL') {
    current = ['ALL']
  } else {
    current = current.filter(id => id !== 'ALL')
    const index = current.indexOf(filterId)
    if (index !== -1) {
      current.splice(index, 1)
      if (current.length === 0) current = ['ALL']
    } else {
      current.push(filterId)
    }
  }

  store.activeTabs = current
  currentPage.value = 1
  saveUserConfig()
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: "", color: "#58b347", iconPreviewBase64: "", selectedIconName: "" }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter === 'ALL' || tab.filter === 'SYSTEM') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: "" }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const confirmDeleteTab = (id) => {
  confirmModal.value = {
    show: true, message: "Usunąć ten filtr (zakładkę)?",
    onConfirm: () => {
      store.kpiTabs = store.kpiTabs.filter(t => t.id !== id)
      if (store.activeTabs && store.activeTabs.includes(id)) {
        store.activeTabs = store.activeTabs.filter(tabId => tabId !== id)
        if (store.activeTabs.length === 0) store.activeTabs = ['ALL']
      }
      saveUserConfig()
    }
  }
}

const saveTab = ({ form, queries }) => {
  const validQ = queries.filter(q => q.text.trim() !== '')
  if (editingTabId.value) {
    const tab = store.kpiTabs.find(t => t.id === editingTabId.value)
    if (tab) { tab.name = form.name; tab.color = form.color; tab.icon = form.iconPreviewBase64; tab.customQueries = JSON.parse(JSON.stringify(validQ)) }
  } else {
    store.kpiTabs.push({ id: "TAB_" + Date.now(), name: form.name, filter: "CUSTOM", color: form.color, icon: form.iconPreviewBase64, customQueries: JSON.parse(JSON.stringify(validQ)) })
    store.activeTabs = [store.kpiTabs[store.kpiTabs.length - 1].id]
  }
  saveUserConfig()
  showTabModal.value = false
}

const handleReorderTabs = ({ sourceId, targetId }) => {
  const tabs = [...store.kpiTabs]
  const srcIdx = tabs.findIndex(t => t.id === sourceId)
  const tgtIdx = tabs.findIndex(t => t.id === targetId)
  if (srcIdx !== -1 && tgtIdx !== -1) {
    const [movedTab] = tabs.splice(srcIdx, 1)
    tabs.splice(tgtIdx, 0, movedTab)
    store.kpiTabs = tabs
    saveUserConfig()
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const saveUserConfig = () => {
  store.saveTabsConfiguration()
  persistTechUiConfig()
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadTechUiConfig()
})

let silentRefreshTimer = null

onMounted(() => {
  loadTechUiConfig()
  store.fetchTechniciansData()

  // Dociągnięcie żywych danych operacyjnych w tle, jeśli jeszcze nie były ładowane w tej sesji
  if ((!ticketsStore.tickets || ticketsStore.tickets.length === 0) && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData()
  }
  if ((!scheduleStore.events || scheduleStore.events.length === 0) && scheduleStore.fetchScheduleData) {
    scheduleStore.fetchScheduleData()
  }
  if ((!storageStore.parts || storageStore.parts.length === 0) && typeof google !== 'undefined' && google.script?.run) {
    google.script.run
      .withSuccessHandler((resStr) => {
        try {
          const res = typeof resStr === 'string' ? JSON.parse(resStr) : resStr
          if (res?.success && Array.isArray(res.parts)) storageStore.parts = res.parts
        } catch (_) {}
      })
      .getStorageData()
  }

  silentRefreshTimer = setInterval(() => {
    if (!showAddTechModal.value && !showTabModal.value && !confirmModal.value.show && !showAnalyticsModal.value) {
      store.fetchTechniciansData()
    }
  }, 60000)
})

onUnmounted(() => {
  if (silentRefreshTimer) {
    clearInterval(silentRefreshTimer)
    silentRefreshTimer = null
  }
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: rgba(241, 245, 249, 0.4); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.3); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>