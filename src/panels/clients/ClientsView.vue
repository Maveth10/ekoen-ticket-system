<template>
  <div
    :style="accentCssVars"
    class="w-full h-full overflow-y-auto overflow-x-hidden client-custom-scrollbar transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @scroll="handleScroll"
  >
    <div class="w-full flex flex-col pb-16 min-h-full">

      <!-- 1. UNIWERSALNE KAFELKI KPI -->
      <UniversalKpi
        title="Baza Klientów"
        subtitle="Zarządzanie kartoteką klientów, infrastrukturą stacji i ofertami."
        :views="[
          { label: 'Firmy', value: 'companies' },
          { label: 'Osoby Prywatne', value: 'private' },
          { label: 'Wszyscy', value: 'all' }
        ]"
        :activeView="activeModule"
        :activeTabs="store.activeTabs"
        :tabs="store.kpiTabs"
        :tabCounts="tabCounts"
        @switch-view="switchClientModule"
        @select-tab="setActiveTab"
        @edit-tab="editTab"
        @delete-tab="deleteTab"
        @open-modal="openNewTabModal"
        @reorder-tabs="handleReorderTabs"
        @save-settings="saveUserConfig"
      />

      <!-- 2. UNIWERSALNA WYSZUKIWARKA -->
      <UniversalSearch
        :queries="store.searchQueriesMain"
        placeholder="Szukaj firmy, NIP, kontaktu lub stacji (np. Orlen, MIASTO: Wrocław)..."
        @add-row="store.searchQueriesMain.push({ id: 'm_' + Date.now(), logic: 'AND', text: '' })"
        @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
      >
        <template #actions>
          <!-- Sortowanie bazy klientów -->
          <select
            v-model="sortMode"
            @change="persistClientsUiConfig"
            class="border rounded-xl px-3 sm:px-3.5 text-xs font-extrabold h-[42px] mr-2 shadow-sm focus:outline-none focus:border-[var(--acc)] cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
          >
            <option value="NAME_ASC">Sortuj: Alfabetycznie (A–Z)</option>
            <option value="STATIONS_DESC">Sortuj: Liczba stacji</option>
            <option value="EFFICIENCY_ASC">Sortuj: Awarie / Sprawność</option>
            <option value="OFFERS_DESC">Sortuj: Wartość ofert (PLN)</option>
          </select>

          <button
            type="button"
            @click="toggleExpandAll"
            class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-3.5 rounded-xl text-xs h-[42px] mr-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
          >
            {{ areAllVisibleExpanded ? 'Zwiń wszystkie' : 'Rozwiń widoczne' }}
          </button>

          <div
            class="border rounded-xl px-3.5 sm:px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
          >
            <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            <span class="hidden sm:inline">WIDOCZNYCH:</span>
            <span class="text-[var(--acc)] font-black text-sm sm:ml-1">{{ filteredClients.length }} / {{ moduleFilteredBaseClients.length }}</span>
          </div>

          <button
            v-if="canManage"
            @click="openAddClientModal"
            class="bg-[var(--acc)] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
            :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Nowy Klient</span>
          </button>
        </template>
      </UniversalSearch>

      <!-- Skeleton Loader -->
      <div v-if="store.isLoading && (!store.clients || store.clients.length === 0)" class="px-3.5 sm:px-6 lg:px-8 pt-6 pb-8 flex-1 flex flex-col gap-3 w-full">
        <SkeletonCard v-for="n in 5" :key="n" />
      </div>

      <!-- Lista klientów -->
      <ClientsList
        v-else
        :clients="filteredClients"
        :allStations="enrichedClientStations"
        :stationsByClientMap="stationsByClientKeyMap"
        :offersByClient="offersByClientMap"
        :expandedIds="store.expandedIds"
        :currentPage="currentPage"
        :itemsPerPage="itemsPerPage"
        :searchQueries="store.searchQueriesMain"
        @toggle="toggleAccordion"
        @load-more="currentPage++"
        @open-analytics="openStationAnalyticsModal"
        @edit-client="openEditClientModal"
        @delete-client="confirmDeleteClient"
        @merge-client="openMergeClientModal"
        @create-offer="handleCreateOfferForClient"
        @copy="showCopyToast"
      />

    </div>

    <!-- Modale -->
    <UniversalTabModal
      :show="showTabModal"
      :isEditing="!!editingTabId"
      :form="modalForm"
      :searchQueries="searchQueriesModal"
      @close="showTabModal = false"
      @save="saveTab"
    />

    <ClientFormModal
      :show="showClientModal"
      :clientData="selectedClientForEdit"
      @close="showClientModal = false"
      @save="handleSaveClient"
    />

    <ConfirmModal
      :show="confirmModal.show"
      :message="confirmModal.message"
      @cancel="confirmModal.show = false"
      @confirm="executeConfirm"
    />

    <!-- MODAL SCALANIA DUPLIKATÓW KLIENTÓW (z obsługą trybu ciemnego) -->
    <Teleport to="body">
      <div
        v-if="showMergeModal"
        :style="accentCssVars"
        @click.self="showMergeModal = false"
        class="fixed inset-0 z-[2130] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
      >
        <div
          class="rounded-3xl shadow-2xl border w-full max-w-lg overflow-hidden"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        >
          <div class="px-6 py-4 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
            <h3 class="text-xs font-black uppercase tracking-widest">Scalanie duplikatu klienta</h3>
            <button type="button" @click="showMergeModal = false" class="text-slate-400 hover:text-white cursor-pointer">✕</button>
          </div>

          <div class="p-6 space-y-4">
            <div
              class="p-3.5 rounded-2xl border text-xs"
              :class="isDark ? 'bg-rose-500/15 border-rose-500/35' : 'bg-rose-50/70 border-rose-200'"
            >
              <div class="text-[10px] font-black uppercase tracking-wider text-rose-500 mb-0.5">
                Scalany duplikat (zostanie usunięty po przepisaniu danych):
              </div>
              <div class="font-black text-sm">{{ mergeSourceClient?.name || '-' }}</div>
              <div class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Przypisane stacje: <span class="font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ getClientStations(mergeSourceClient || {}).length }}</span>
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                Wybierz docelową, poprawną firmę *
              </label>
              <input
                v-model="mergeSearchFilter"
                type="text"
                placeholder="Filtruj listę klientów..."
                class="w-full h-9 px-3 rounded-xl border text-xs font-bold mb-2 focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 focus:bg-white text-slate-800'"
              />
              <select
                v-model="mergeTargetClientId"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
              >
                <option value="">-- Wybierz firmę docelową --</option>
                <option v-for="cand in mergeTargetCandidates" :key="cand.id" :value="cand.id">
                  {{ cand.name }}{{ cand.nip ? ` (NIP: ${cand.nip})` : '' }}
                </option>
              </select>
            </div>

            <div
              class="p-3 rounded-xl border text-[11px] font-semibold leading-relaxed"
              :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'"
            >
              Wszystkie oferty, zgłoszenia i stacje przypisane do <strong>{{ mergeSourceClient?.name }}</strong> zostaną przepisane na wybraną firmę docelową.
            </div>
          </div>

          <div
            class="px-6 py-4 border-t flex justify-end gap-2.5"
            :class="isDark ? 'bg-[#0b1120]/60 border-slate-800' : 'bg-slate-50 border-slate-100'"
          >
            <button
              type="button"
              @click="showMergeModal = false"
              class="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
            >
              Anuluj
            </button>
            <button
              type="button"
              :disabled="!mergeTargetClientId || isMergingClient"
              @click="confirmMergeClient"
              class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {{ isMergingClient ? 'Scalanie...' : 'Scal klientów' }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- UNIWERSALNY MODAL ANALITYKI STACJI -->
    <StationAnalyticsModal
      :show="showAnalyticsModal"
      :stationQp="analyticsQp"
      @close="showAnalyticsModal = false"
    />

    <!-- POWIADOMIENIE TOAST -->
    <div
      v-show="toast.show"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
      :style="{
        backgroundColor: activeAccentHex,
        boxShadow: `0 10px 30px ${hexWithAlpha(activeAccentHex, 0.45)}`
      }"
    >
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'

import ClientsList from './ClientsList.vue'
import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import SkeletonCard from '../../common/SkeletonCard.vue'
import ClientFormModal from '../../modals/ClientFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'

import { useClientsStore, CLIENTS_UI_KEY } from '../../stores/useClientsStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { isChannelBusy, useModalIntelligence } from '../../composables/useModalIntelligence'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'

defineEmits(['switch-view'])

const store = useClientsStore()
const stationsStore = useStationsStore()
const mapStore = useMapStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const offersStore = useOffersStore()
const settingsStore = useSettingsStore()
const { checkClientSearch } = useSearchFilters()
const { getAutoTicketStatusInfo } = useTicketAutoStatus()

const {
  isDark,
  canManage,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const activeModule = ref('companies') // 'companies' | 'private' | 'all'
const sortMode = ref('NAME_ASC')
const currentPage = ref(1)
const itemsPerPage = 50
const toast = ref({ show: false, msg: '' })

const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])

const showClientModal = ref(false)
const selectedClientForEdit = ref(null)
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const showAnalyticsModal = ref(false)
const analyticsQp = ref('')

const showToast = (msg, duration = 2400) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

const showCopyToast = (label) => {
  showToast(label.startsWith('Skopiowano') ? label : `Skopiowano: ${label}`, 2200)
}

const getShortQp = (raw) => {
  const s = String(raw || '').trim()
  if (!s) return ''
  return s.includes('-') ? s.split('-').slice(0, 2).join('-').toUpperCase() : s.toUpperCase()
}

const isClosedTicketRecord = (t) => {
  if (!t || t.t_is_closed === true) return true
  const dates = [t.closed_at, t.completed_at, t.cancelled_at]
  if (dates.some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')) return true

  const statusFields = [t.status, t.ticket_status, t.t_status, t.settlement_status]
  for (const raw of statusFields) {
    const s = String(raw || '').toLowerCase().trim()
    if (!s) continue
    if (
      s.includes('close') || s.includes('complete') || s.includes('cancel') ||
      s.includes('done') || s.includes('finish') || s.includes('archiv') ||
      s.includes('reject') || s.includes('resolv') || s.includes('wykonano') ||
      s.includes('zrealizowano') || s.includes('zamknięt') || s.includes('zakończ') ||
      s.includes('anulow') ||
      (s.includes('rozliczone') && !s.includes('nierozliczone') && !s.includes('wstępn') && !s.includes('wstepn'))
    ) {
      return true
    }
  }
  return getAutoTicketStatusInfo(t).effectiveStatus === 'Rozliczone'
}

// ==========================================
// 1. ŻYWA PULA STACJI ZSYNCHRONIZOWANA ZE ZGŁOSZENIAMI I MAPĄ (0 ms)
// ==========================================
const enrichedClientStations = computed(() => {
  const rawStations = (Array.isArray(stationsStore.stations) && stationsStore.stations.length > 0)
    ? stationsStore.stations
    : ((Array.isArray(store.stations) && store.stations.length > 0) ? store.stations : (mapStore.stations || []))

  const openTicketByQp = new Map()
  const closedTicketIds = new Set()

  ;[...(scheduleStore.tickets || []), ...(ticketsStore.tickets || [])].forEach(t => {
    const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.t_code || t.id || '').replace(/^#/, '').trim()
    if (isClosedTicketRecord(t)) {
      if (code) closedTicketIds.add(code.toLowerCase())
      return
    }
    const q = getShortQp(t.qp_id || t.station_id || t.t_qp)
    if (q && !openTicketByQp.has(q)) {
      openTicketByQp.set(q, {
        code,
        status: getAutoTicketStatusInfo(t).effectiveStatus || t.ticket_status || t.status || t.t_status || 'Nowe'
      })
    }
  })

  return rawStations.map(s => {
    const q = getShortQp(s.public_id || s.name || s.id)
    const liveTk = q ? openTicketByQp.get(q) : null
    if (liveTk) {
      return {
        ...s,
        active_ticket_id: liveTk.code,
        ticket_status: liveTk.status
      }
    }

    // Wyczyszczenie nieaktualnego, już zamkniętego zlecenia zaszytego na rekordzie stacji
    const rawStTid = String(s.active_ticket_id || '').replace(/^#/, '').trim().toLowerCase()
    const rawStStat = String(s.ticket_status || '').toLowerCase()
    if (
      !rawStTid ||
      closedTicketIds.has(rawStTid) ||
      rawStStat.includes('close') ||
      rawStStat.includes('complete') ||
      rawStStat.includes('cancel') ||
      rawStStat.includes('wykonano') ||
      rawStStat.includes('zamknięt') ||
      rawStStat.includes('zakończ') ||
      rawStStat.includes('rozliczone')
    ) {
      return { ...s, active_ticket_id: '', ticket_status: '' }
    }

    return s
  })
})

const stationsByClientKeyMap = computed(() => {
  const byRawRef = new Map()
  enrichedClientStations.value.forEach(s => {
    const sid = String(s.client_id || s.clientId || s.client_name || '').trim().toLowerCase()
    if (!sid) return
    if (!byRawRef.has(sid)) byRawRef.set(sid, [])
    byRawRef.get(sid).push(s)
  })

  const byClientId = new Map()
  ;(store.clients || []).forEach(c => {
    const cid = String(c.id || '').trim().toLowerCase()
    const cname = String(c.name || '').trim().toLowerCase()
    const fromId = cid ? (byRawRef.get(cid) || []) : []
    const fromName = (cname && cname !== cid) ? (byRawRef.get(cname) || []) : []
    const merged = fromName.length === 0 ? fromId : (fromId.length === 0 ? fromName : [...new Set([...fromId, ...fromName])])
    byClientId.set(c.id, merged)
  })
  return byClientId
})

const getClientStationsFast = (c) => {
  if (!c) return []
  return stationsByClientKeyMap.value.get(c.id) || []
}

const offersByClientMap = computed(() => {
  const map = {}
  ;(offersStore.offers || []).forEach(o => {
    if (String(o.status_offer || '').toUpperCase() === 'ANULOWANE') return
    const cName = String(o.client_name || o.client || '').trim().toLowerCase()
    const cId = String(o.client_id || '').trim().toLowerCase()
    const netto = parseFloat(String(o.total_netto ?? o.amount ?? 0).replace(/\s/g, '').replace(',', '.')) || 0

    ;[cName, cId].filter(Boolean).forEach(k => {
      if (!map[k]) map[k] = { count: 0, totalNetto: 0 }
      map[k].count++
      map[k].totalNetto = Math.round((map[k].totalNetto + netto) * 100) / 100
    })
  })
  return map
})

const getClientOfferTotal = (c) => {
  const kName = String(c?.name || '').trim().toLowerCase()
  const kId = String(c?.id || '').trim().toLowerCase()
  return (offersByClientMap.value[kName]?.totalNetto) || (offersByClientMap.value[kId]?.totalNetto) || 0
}

const getClientEfficiencyPct = (c) => {
  const list = getClientStationsFast(c)
  if (list.length === 0) return 101
  const working = list.filter(s => !s.active_ticket_id || String(s.active_ticket_id).trim() === '').length
  return Math.round((working / list.length) * 100)
}

// ==========================================
// 2. ROZRÓŻNIENIE FIRMY vs OSOBY PRYWATNE ORAZ FILTROWANIE KPI
// ==========================================
const isPrivateClient = (c) => {
  const rawType = String(c?.client_type || c?.type || c?.category || '').toLowerCase()
  if (c?.is_private === true || String(c?.is_private || '').toUpperCase() === 'TAK') return true
  return rawType.includes('prywat') || rawType.includes('private') || rawType.includes('osoba') || rawType.includes('indywidual')
}

const moduleFilteredBaseClients = computed(() => {
  const all = store.clients || []
  if (activeModule.value === 'all') return all
  if (activeModule.value === 'private') return all.filter(c => isPrivateClient(c))
  return all.filter(c => !isPrivateClient(c))
})

const evaluateClientTab = (c, tab) => {
  const cStations = getClientStationsFast(c)
  if (tab.filter === 'ALL') return true
  if (tab.filter === 'VIP') {
    const sla = parseInt(c.sla_hours || c.sla, 10) || 48
    return sla > 0 && sla < 48
  }
  if (tab.filter === 'MISSING_CONTACT') return !c.contact_person || !c.phone || !c.email
  if (tab.filter === 'NO_STATIONS') return cStations.length === 0
  if (tab.filter === 'HAS_STATIONS') return cStations.length > 0
  if (tab.filter === 'ACTIVE_TICKETS') {
    return cStations.some(s => Boolean(s.active_ticket_id))
  }
  if (tab.filter === 'CUSTOM' && tab.customQueries) {
    const validSearch = tab.customQueries.filter(q => q.text.trim() !== '')
    if (validSearch.length === 0) return true
    let match = checkClientSearch(c, validSearch[0].text, cStations)
    if (validSearch[0].logic === 'NOT') match = !match
    for (let i = 1; i < validSearch.length; i++) {
      const cMet = checkClientSearch(c, validSearch[i].text, cStations)
      if (validSearch[i].logic === 'AND') match = match && cMet
      else if (validSearch[i].logic === 'OR') match = match || cMet
      else if (validSearch[i].logic === 'NOT') match = match && !cMet
    }
    return match
  }
  return true
}

const matchesMainSearchQueries = (c) => {
  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')
  if (validSearch.length === 0) return true
  const cStations = getClientStationsFast(c)
  const extraHay = `${c.nip || ''} ${c.address || ''} ${c.city || ''} ${c.notes || ''}`.toLowerCase()

  const evalSingle = (qText) => {
    const qLow = qText.trim().toLowerCase()
    return checkClientSearch(c, qText, cStations) || (qLow && !qLow.includes(':') && extraHay.includes(qLow))
  }

  let match = evalSingle(validSearch[0].text)
  if (validSearch[0].logic === 'NOT') match = !match
  for (let i = 1; i < validSearch.length; i++) {
    const cMet = evalSingle(validSearch[i].text)
    if (validSearch[i].logic === 'AND') match = match && cMet
    else if (validSearch[i].logic === 'OR') match = match || cMet
    else if (validSearch[i].logic === 'NOT') match = match && !cMet
  }
  return match
}

const tabCounts = computed(() => {
  const counts = {}
  if (!store.kpiTabs || !Array.isArray(store.kpiTabs)) return counts
  const searchFilteredBase = moduleFilteredBaseClients.value.filter(matchesMainSearchQueries)

  store.kpiTabs.forEach(tab => {
    if (!tab || !tab.id) return
    counts[tab.id] = searchFilteredBase.filter(c => evaluateClientTab(c, tab)).length
  })
  return counts
})

const filteredClients = computed(() => {
  let base = [...moduleFilteredBaseClients.value]
  const activeTabsIds = store.activeTabs || ['ALL']

  if (!activeTabsIds.includes('ALL')) {
    const activeTabObjs = activeTabsIds.map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)
    base = base.filter(c => activeTabObjs.every(tab => evaluateClientTab(c, tab)))
  }

  base = base.filter(matchesMainSearchQueries)

  base.sort((a, b) => {
    if (sortMode.value === 'STATIONS_DESC') {
      const diff = getClientStationsFast(b).length - getClientStationsFast(a).length
      if (diff !== 0) return diff
    } else if (sortMode.value === 'EFFICIENCY_ASC') {
      const effA = getClientEfficiencyPct(a)
      const effB = getClientEfficiencyPct(b)
      if (effA !== effB) return effA - effB
      const diffSt = getClientStationsFast(b).length - getClientStationsFast(a).length
      if (diffSt !== 0) return diffSt
    } else if (sortMode.value === 'OFFERS_DESC') {
      const diffOff = getClientOfferTotal(b) - getClientOfferTotal(a)
      if (diffOff !== 0) return diffOff
    }
    return String(a.name || '').localeCompare(String(b.name || ''), 'pl')
  })

  return base
})

const visibleSliceIds = computed(() =>
  filteredClients.value.slice(0, currentPage.value * itemsPerPage).map(c => c.id)
)

const areAllVisibleExpanded = computed(() =>
  visibleSliceIds.value.length > 0 && visibleSliceIds.value.every(id => store.expandedIds.includes(id))
)

const toggleExpandAll = () => {
  store.expandedIds = areAllVisibleExpanded.value ? [] : [...visibleSliceIds.value]
  persistClientsUiConfig()
}

// ==========================================
// 3. CHMURA USTAWIEŃ I AKCJE UI (SPÓJNE ZE STORE'EM)
// ==========================================
const loadClientsUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(CLIENTS_UI_KEY) || '{}') || {}
    if (saved.active_module) activeModule.value = saved.active_module
    if (saved.sort_mode) sortMode.value = saved.sort_mode
    if (Array.isArray(saved.active_tabs) && saved.active_tabs.length > 0) store.activeTabs = saved.active_tabs
    if (Array.isArray(saved.expanded_ids)) store.expandedIds = saved.expanded_ids
    store.loadTabsConfiguration()
  } catch (_) {}
}

const persistClientsUiConfig = () => {
  store.saveTabsConfiguration({
    active_module: activeModule.value,
    sort_mode: sortMode.value
  })
}

const switchClientModule = (mod) => {
  activeModule.value = mod
  currentPage.value = 1
  persistClientsUiConfig()
}

const openAddClientModal = () => {
  selectedClientForEdit.value = null
  showClientModal.value = true
}

const openEditClientModal = (client) => {
  selectedClientForEdit.value = client
  showClientModal.value = true
}

const handleSaveClient = (clientPayload) => {
  showClientModal.value = false
  store.saveClientToBase(clientPayload, (err) => {
    showToast(`Cofnięto zapis klienta: ${err?.message || err}`, 3400)
  })
  showToast('Zapisano dane klienta!')
}

const confirmDeleteClient = (client) => {
  confirmModal.value = {
    show: true,
    message: `Czy na pewno chcesz usunąć klienta ${client.name}? Tej operacji nie można cofnąć.`,
    onConfirm: () => {
      store.deleteClientFromBase(client.id, (err) => {
        showToast(`Cofnięto usunięcie: ${err?.message || err}`, 3400)
      })
      showToast('Usunięto klienta z bazy')
    }
  }
}

const handleScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target
  if (scrollTop + clientHeight >= scrollHeight - 120) {
    if (filteredClients.value.length > currentPage.value * itemsPerPage) currentPage.value++
  }
}

const toggleAccordion = (id) => {
  const next = [...(store.expandedIds || [])]
  const idx = next.indexOf(id)
  if (idx > -1) next.splice(idx, 1)
  else next.push(id)
  store.expandedIds = next
  persistClientsUiConfig()
}

const setActiveTab = (filterId) => {
  let current = store.activeTabs ? [...store.activeTabs] : ['ALL']

  if (filterId === 'ALL') {
    current = ['ALL']
  } else {
    current = current.filter(id => id !== 'ALL')
    if (current.includes(filterId)) {
      current = current.filter(id => id !== filterId)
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
  modalForm.value = { name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter !== 'CUSTOM') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: '' }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const saveUserConfig = () => persistClientsUiConfig()

const deleteTab = (id) => {
  confirmModal.value = {
    show: true,
    message: 'Usunąć ten filtr (zakładkę)?',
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

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const saveTab = ({ form, queries }) => {
  const isEdit = !!editingTabId.value
  const tabData = {
    id: isEdit ? editingTabId.value : 'CUSTOM_' + Date.now(),
    name: form.name.toUpperCase(),
    filter: 'CUSTOM',
    color: form.color || activeAccentHex.value,
    icon: form.iconPreviewBase64,
    customQueries: JSON.parse(JSON.stringify(queries))
  }

  if (isEdit) {
    const idx = store.kpiTabs.findIndex(t => t.id === editingTabId.value)
    if (idx !== -1) store.kpiTabs[idx] = tabData
  } else {
    store.kpiTabs.push(tabData)
    store.activeTabs = [tabData.id]
  }

  showTabModal.value = false
  saveUserConfig()
}

const handleReorderTabs = ({ sourceId, targetId }) => {
  if (sourceId === targetId) return
  const tabs = [...store.kpiTabs]
  const srcIdx = tabs.findIndex(t => t.id === sourceId)
  const tgtIdx = tabs.findIndex(t => t.id === targetId)
  if (srcIdx === -1 || tgtIdx === -1) return

  const [movedTab] = tabs.splice(srcIdx, 1)
  tabs.splice(tgtIdx, 0, movedTab)
  store.kpiTabs = tabs
  saveUserConfig()
}

const openStationAnalyticsModal = (stOrName) => {
  const raw = (stOrName && typeof stOrName === 'object')
    ? (stOrName.public_id || stOrName.name || stOrName.id)
    : stOrName
  analyticsQp.value = getShortQp(raw) || String(raw || '')
  showAnalyticsModal.value = true
}

const handleCreateOfferForClient = (client) => {
  if (!client) return
  offersStore.openNewOfferFromTicket({
    clientName: client.name || '',
    clientNip: client.nip || '',
    clientAddress: client.address || '',
    clientContact: [client.contact_person, client.email, client.phone].filter(Boolean).join(' • ')
  })
}

const showMergeModal = ref(false)
const mergeSourceClient = ref(null)
const mergeSearchFilter = ref('')
const mergeTargetClientId = ref('')
const isMergingClient = ref(false)

const getClientStations = (c) => getClientStationsFast(c)

const openMergeClientModal = (client) => {
  mergeSourceClient.value = client
  mergeSearchFilter.value = ''
  mergeTargetClientId.value = ''
  showMergeModal.value = true
}

const mergeTargetCandidates = computed(() => {
  const srcId = String(mergeSourceClient.value?.id || '')
  const srcNameLow = String(mergeSourceClient.value?.name || '').trim().toLowerCase()
  const q = mergeSearchFilter.value.toLowerCase().trim()

  return (store.clients || []).filter(c => {
    const isSame = String(c.id || '') === srcId || String(c.name || '').trim().toLowerCase() === srcNameLow
    if (isSame) return false
    if (!q) return true
    return `${c.name || ''} ${c.nip || ''} ${c.address || ''}`.toLowerCase().includes(q)
  })
})

const confirmMergeClient = async () => {
  if (!mergeSourceClient.value || !mergeTargetClientId.value) return
  const target = (store.clients || []).find(c => String(c.id) === String(mergeTargetClientId.value))
  if (!target) return

  isMergingClient.value = true
  try {
    const res = await store.mergeClients(mergeSourceClient.value, target, (err) => {
      showToast(`Cofnięto scalanie: ${err?.message || err}`, 3500)
    })
    if (res && res.success) {
      showMergeModal.value = false
      mergeSourceClient.value = null
      showToast('Pomyślnie scalono duplikat klienta!')
    } else {
      showToast(res?.error || 'Nie udało się scalić klientów.', 3200)
    }
  } finally {
    isMergingClient.value = false
  }
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadClientsUiConfig()
})

watch(() => JSON.stringify(store.searchQueriesMain), () => {
  currentPage.value = 1
})

let silentClientsTimer = null

onMounted(() => {
  loadClientsUiConfig()
  store.fetchClientsData(store.clients?.length > 0)

  if ((!offersStore.offers || offersStore.offers.length === 0) && offersStore.fetchOffersData) {
    offersStore.fetchOffersData(true)
  }
  if ((!ticketsStore.tickets || ticketsStore.tickets.length === 0) && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData(true)
  }

  silentClientsTimer = setInterval(() => {
    if (!showClientModal.value && !showMergeModal.value && !showTabModal.value && !showAnalyticsModal.value && !confirmModal.value.show && !isChannelBusy('clients')) {
      store.fetchClientsData(true)
    }
  }, 60000)
})

onUnmounted(() => {
  if (silentClientsTimer) {
    clearInterval(silentClientsTimer)
    silentClientsTimer = null
  }
})
</script>

<style scoped>
.client-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.client-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.client-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.client-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes clientsPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes clientsBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.client-card) { animation: clientsPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.client-card) { animation: clientsBreathe 5s ease-in-out infinite; }
</style>