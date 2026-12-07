<template>
  <div
    :style="accentCssVars"
    class="flex flex-col h-full relative z-10 overflow-y-auto overflow-x-hidden custom-scrollbar transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllDropdowns"
  >

    <!-- ===================================================================== -->
    <!-- MOBILNY NAGŁÓWEK KADR (< 1024px — SZUKAJKA + PIGUŁKI KPI NA GÓRZE)    -->
    <!-- ===================================================================== -->
    <div
      class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 shrink-0 transition-colors"
      :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
    >
      <!-- Wiersz 1: Tytuł + Licznik + Przełącznik Aktywni/Archiwalni + Dodaj -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
            Zasoby Techniczne
          </h1>
          <span
            class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
          >
            {{ filteredTechs.length }}/{{ statusScopedPool.length }}
          </span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <div
            class="flex p-0.5 rounded-xl border"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              v-for="sv in mobileStatusViews"
              :key="sv.value"
              type="button"
              @click="switchStatusFilterMode(sv.value)"
              class="px-2 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="statusFilterMode === sv.value
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              {{ sv.shortLabel }}
            </button>
          </div>

          <button
            v-if="canManage && selectedIds.length > 0"
            type="button"
            @click="massToggleActive"
            class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase cursor-pointer"
            :class="areAllSelectedInactive
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800')"
          >
            {{ areAllSelectedInactive ? 'Przywróć' : 'Archiw.' }} ({{ selectedIds.length }})
          </button>

          <button
            v-if="canManage && selectedIds.length > 0"
            type="button"
            @click="massDelete"
            class="h-8 px-2 rounded-xl border text-[10px] font-black uppercase cursor-pointer"
            :class="isDark ? 'bg-rose-500/20 border-rose-500/40 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-600'"
          >
            ✕ ({{ selectedIds.length }})
          </button>

          <button
            v-if="canManage"
            type="button"
            @click.stop="openAddTechModal(null)"
            class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
            title="Dodaj nowego pracownika"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            <span class="hidden sm:inline">Dodaj</span>
          </button>
        </div>
      </div>

      <!-- Wiersz 2: Szukajka + Sortowanie + Rozwiń/Zwiń -->
      <div class="flex items-center gap-1.5">
        <div
          class="relative flex-1 min-w-0 flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
        >
          <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input
            v-model="mobileSearchText"
            type="search"
            inputmode="search"
            placeholder="Szukaj imienia, auta, nr SEP, miernika..."
            class="w-full h-full pl-2.5 pr-8 bg-transparent border-none text-xs font-bold focus:outline-none"
            :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
          />
          <button
            v-if="mobileSearchText"
            type="button"
            @click="mobileSearchText = ''"
            class="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
          >✕</button>
        </div>

        <select
          v-model="sortMode"
          @change="persistTechUiConfig"
          class="h-10 px-2.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer focus:outline-none focus:border-[var(--acc)]"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
          title="Sortowanie listy pracowników"
        >
          <option value="NAME_ASC">A–Z</option>
          <option value="TICKETS_DESC">Zgłosz.</option>
          <option value="STATIONS_DESC">Stacje</option>
          <option value="SEP_ASC">Termin SEP</option>
          <option value="CERTS_DESC">Uprawn.</option>
        </select>

        <button
          type="button"
          @click="toggleExpandAll"
          class="h-10 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
        >
          {{ areAllExpanded ? 'Zwiń ▲' : 'Rozwiń ▼' }}
        </button>
      </div>

      <!-- Wiersz 3: Przewijalne pigułki filtrów KPI na górze -->
      <div class="flex items-center gap-1.5 overflow-x-auto tech-no-scrollbar pb-0.5 -mx-1 px-1">
        <!-- Szybkie otwarcie własnej karty serwisanta -->
        <button
          v-if="myOwnTechRecord"
          type="button"
          @click="focusMyTechCard"
          class="h-8 px-3 rounded-xl border text-[11px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="store.expandedIds.includes(myOwnTechRecord.id)
            ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
        >
          <span>★ Moja karta</span>
        </button>

        <button
          v-for="pill in mobileKpiPills"
          :key="pill.id"
          type="button"
          @click="setActiveTab(pill.id)"
          class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="(store.activeTabs || ['ALL']).includes(pill.id)
            ? (pill.isAlert
              ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
              : 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs')
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
        >
          <span
            v-if="pill.isAlert && (tabCounts[pill.id] || 0) > 0 && !(store.activeTabs || []).includes(pill.id)"
            class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"
          ></span>
          <span>{{ pill.mobileLabel }}</span>
          <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
        </button>
      </div>
    </div>

    <!-- ===================================================================== -->
    <!-- WIDOK DESKTOPOWY NAGŁÓWKA (>= 1024px — BEZ ZMIAN)                     -->
    <!-- ===================================================================== -->
    <div class="hidden lg:block shrink-0">
      <UniversalKpi
        title="Zarządzanie Kadrami"
        subtitle="Lista pracowników, uprawnienia, pojazdy i przypisane strefy."
        :views="statusViews"
        :activeView="statusFilterMode"
        :activeTabs="store.activeTabs"
        :tabs="store.kpiTabs"
        :tabCounts="tabCounts"
        @switch-view="switchStatusFilterMode"
        @select-tab="setActiveTab"
        @edit-tab="editTab"
        @delete-tab="confirmDeleteTab"
        @open-modal="openNewTabModal"
        @reorder-tabs="handleReorderTabs"
        @save-settings="saveUserConfig"
      />

      <UniversalSearch
        :queries="store.searchQueriesMain"
        placeholder="Szukaj imię, nr uprawnień, S/N miernika, telefon, rejestrację..."
        @add-row="store.searchQueriesMain.push({ id: 'sq_' + Date.now(), logic: 'AND', text: '' })"
        @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
      >
        <template #actions>
          <select
            v-model="sortMode"
            @change="persistTechUiConfig"
            class="border rounded-xl px-3 sm:px-3.5 text-xs font-extrabold h-[42px] mr-2 shadow-sm focus:outline-none focus:border-[var(--acc)] cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
          >
            <option value="NAME_ASC">Sortuj: Alfabetycznie (A–Z)</option>
            <option value="TICKETS_DESC">Sortuj: Aktywne zgłoszenia</option>
            <option value="STATIONS_DESC">Sortuj: Liczba stacji</option>
            <option value="SEP_ASC">Sortuj: Termin uprawnień</option>
            <option value="CERTS_DESC">Sortuj: Liczba uprawnień</option>
          </select>

          <button
            type="button"
            @click="toggleExpandAll"
            class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-3 sm:px-3.5 rounded-xl text-xs h-[42px] mr-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
          >
            {{ areAllExpanded ? 'Zwiń wszystkie' : 'Rozwiń wszystkie' }}
          </button>

          <div
            class="border rounded-xl px-3.5 sm:px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
          >
            <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            <span class="hidden sm:inline">WIDOCZNYCH:</span>
            <span class="text-[var(--acc)] font-black text-sm sm:ml-1">{{ filteredTechs.length }} / {{ statusScopedPool.length }}</span>
          </div>

          <button
            v-if="canManage && selectedIds.length > 0"
            type="button"
            @click="massToggleActive"
            class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
            :class="areAllSelectedInactive
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)] hover:brightness-95'
              : (isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500/25' : 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100')"
          >
            <span>{{ areAllSelectedInactive ? `Przywróć (${selectedIds.length})` : `Dezaktywuj (${selectedIds.length})` }}</span>
          </button>

          <button
            v-if="canManage && selectedIds.length > 0"
            @click="massDelete"
            class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
            :class="isDark ? 'bg-red-500/15 border-red-500/35 text-red-300 hover:bg-red-500/25' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            Usuń ({{ selectedIds.length }})
          </button>

          <button
            v-if="canManage"
            @click.stop="openAddTechModal(null)"
            class="bg-[var(--acc)] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
            :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.25)}` }"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            Nowy pracownik
          </button>
        </template>
      </UniversalSearch>
    </div>

    <div class="px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-6 pb-16 sm:pb-28 flex-1 flex flex-col relative shrink-0">
      <div v-if="store.isLoading && (!store.technicians || store.technicians.length === 0)" class="flex-1 flex flex-col gap-3 w-full">
        <div
          v-for="n in 5"
          :key="n"
          class="w-full border rounded-2xl p-4 shadow-sm animate-pulse flex flex-col gap-4"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="h-10 rounded-xl w-full" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>
        </div>
      </div>

      <TechniciansList
        v-else
        :technicians="paginatedTechs"
        :allStations="mergedStationsList"
        :selectedIds="selectedIds"
        :expandedIds="store.expandedIds"
        :accentHex="activeAccentHex"
        @toggle="toggleExpanded"
        @toggle-select="toggleSelectOne"
        @edit-tech="openAddTechModal"
        @toggle-active="handleToggleSingleActive"
        @delete-tech="confirmDeleteTech"
        @open-analytics="openStationAnalytics"
        @jump-ticket="handleJumpToTicketFromTech"
        @copy="showCopyToast"
        @quick-save-tech="handleQuickSaveTech"
      />

      <div
        v-if="filteredTechs.length > currentPage * 50"
        class="p-6 text-center border-t rounded-b-2xl mt-4 shrink-0"
        :class="isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'"
      >
        <button
          @click="currentPage++"
          class="border font-bold px-6 py-2.5 rounded-xl transition-colors shadow-sm text-xs uppercase tracking-widest cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
        >
          Załaduj więcej wyników
        </button>
      </div>
    </div>

    <!-- TOAST (na mobile nad Dolnym Dokiem) -->
    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[9999] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
      :style="{
        backgroundColor: activeAccentHex,
        boxShadow: `0 10px 30px ${hexWithAlpha(activeAccentHex, 0.45)}`
      }"
    >
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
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
import { useTechniciansStore, TECH_UI_STORAGE_KEY, isTechActive } from '../../stores/useTechniciansStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useTicketsStore, parseStationTicketCode, isTicketInVerification } from '../../stores/useTicketsStore'
import { useGroupTicketsStore, isGroupActionClosed, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { useModalIntelligence, normalizeTechIdentityKey } from '../../composables/useModalIntelligence'
import { evaluateExpiry, summarizeTechCredentials } from '../../composables/techCredentials'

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
const gtStore = useGroupTicketsStore()
const scheduleStore = useScheduleStore()
const storageStore = useStorageStore()
const settingsStore = useSettingsStore()

const {
  isDark,
  canManage,
  isMyTechRecord,
  canEditTechRecord,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const mobileSearchText = computed({
  get: () => store.searchQueriesMain?.[0]?.text || '',
  set: (val) => {
    if (!Array.isArray(store.searchQueriesMain) || store.searchQueriesMain.length === 0) {
      store.searchQueriesMain = [{ id: 'sq_' + Date.now(), logic: 'AND', text: val }]
    } else {
      store.searchQueriesMain[0].text = val
    }
  }
})

const mobileStatusViews = computed(() => {
  const all = store.technicians || []
  const act = all.filter(isTechActive).length
  const inact = all.length - act
  return [
    { value: 'ACTIVE', shortLabel: `Aktywni (${act})` },
    { value: 'INACTIVE', shortLabel: `Archiw. (${inact})` },
    { value: 'ALL', shortLabel: 'Wszyscy' }
  ]
})

const MOBILE_TECH_TAB_LABELS = {
  ALL: 'Wszyscy',
  SEP_ALERT: 'Wygasłe uprawnienia',
  CONTRACT_ALERT: 'Wygasające umowy'
}

const mobileKpiPills = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && !t.isHidden)
    .map(t => ({
      ...t,
      mobileLabel: MOBILE_TECH_TAB_LABELS[t.id] || t.name,
      isAlert: t.id === 'SEP_ALERT' || t.id === 'CONTRACT_ALERT'
    }))
)

const myOwnTechRecord = computed(() =>
  (store.technicians || []).find(t => isMyTechRecord(t)) || null
)

const focusMyTechCard = () => {
  const me = myOwnTechRecord.value
  if (!me) return
  if (!isTechActive(me) && statusFilterMode.value === 'ACTIVE') {
    statusFilterMode.value = 'ALL'
  }
  store.activeTabs = ['ALL']
  mobileSearchText.value = ''
  if (!store.expandedIds.includes(me.id)) {
    store.expandedIds = [me.id, ...store.expandedIds]
    persistTechUiConfig()
  }
}

const handleJumpToTicketFromTech = (tkObj) => {
  const code = String(tkObj?.code || '').replace(/^#/, '').trim()
  const qp = String(tkObj?.qp || '').trim().toUpperCase()
  if (!code && !qp) return
  const isGt = /^GT-\d+/i.test(code)
  if (isGt) {
    gtStore.pendingFocusGtId = code.split('/')[0].toUpperCase()
  }
  const isEko = isGt || Boolean(parseStationTicketCode(code)) || /^(EE_|EKO-|EKOEN|BEZ-QP-)/i.test(code)
  ticketsStore.requestTicketJump({
    ticketCode: isGt ? code.split('/')[0] : code,
    qp: qp === '-' ? '' : qp,
    targetModule: isEko ? 'ekoen' : 'axon'
  })
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

// Jednorazowy bufor O(1) uprawnień, mierników i indeksu wyszukiwania dla wszystkich pracowników (0 ms filtrowania i sortowania)
const techIndexedMeta = computed(() => {
  const byId = new Map()
  ;(store.technicians || []).forEach(tech => {
    const summary = summarizeTechCredentials(tech, isDark.value)
    const certsTxt = summary.certs
      .map(c => `${c.category} ${c.name} ${c.number} ${c.scope} ${c.expiry}`)
      .join(' | ')
    const metersTxt = summary.meters
      .map(m => `${m.name} ${m.serial} ${m.cert_number}`)
      .join(' | ')

    const searchHaystack = [
      tech.id, tech.name, tech.phone, tech.email, tech.car_plate,
      tech.car_category, tech.base_city, tech.shortcut_key,
      tech.region, tech.notes, certsTxt, metersTxt
    ].filter(Boolean).join(' | ').toLowerCase()

    byId.set(tech.id, { summary, searchHaystack })
  })
  return byId
})

const getTechMeta = (tech) =>
  techIndexedMeta.value.get(tech?.id) || {
    summary: summarizeTechCredentials(tech, isDark.value),
    searchHaystack: ''
  }

const checkTechSearch = (tech, queryObj) => {
  const q = String(queryObj?.text || queryObj || '').toLowerCase().trim()
  if (!q) return true
  return getTechMeta(tech).searchHaystack.includes(q)
}

const evaluateTechTab = (t, tab) => {
  if (tab.filter === 'ALL') return true
  if (tab.id === 'SEP_ALERT') return getTechMeta(t).summary.hasAlerts
  if (tab.id === 'CONTRACT_ALERT') {
    const st = evaluateExpiry(t.contract_expiry)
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

const statusFilterMode = ref('ACTIVE') // 'ACTIVE' | 'INACTIVE' | 'ALL'

const statusViews = computed(() => {
  const all = store.technicians || []
  const actCount = all.filter(isTechActive).length
  const inactCount = all.length - actCount
  return [
    { label: `Aktywni (${actCount})`, value: 'ACTIVE' },
    { label: `Archiwalni (${inactCount})`, value: 'INACTIVE' },
    { label: `Wszyscy (${all.length})`, value: 'ALL' }
  ]
})

const statusScopedPool = computed(() => {
  const all = store.technicians || []
  if (statusFilterMode.value === 'ACTIVE') return all.filter(isTechActive)
  if (statusFilterMode.value === 'INACTIVE') return all.filter(t => !isTechActive(t))
  return all
})

store.getBaseList = () => statusScopedPool.value
store.duplicateIds = []
const { evaluateQueries } = useSmartKpiFilters(store, checkTechSearch)

const currentPage = ref(1)
const sortMode = ref('NAME_ASC')
const selectedIds = ref([])
const toast = ref({ show: false, msg: '' })
const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const showAddTechModal = ref(false)
const operationTech = ref(null)
const showAnalyticsModal = ref(false)
const analyticsQp = ref('')

const mergedStationsList = computed(() => {
  if (Array.isArray(stationsStore.stations) && stationsStore.stations.length > 0) return stationsStore.stations
  if (Array.isArray(store.stations) && store.stations.length > 0) return store.stations
  if (Array.isArray(mapStore.stations) && mapStore.stations.length > 0) return mapStore.stations
  return []
})

const isClosedForSortMetric = (tk) => {
  if (!tk || tk.t_is_closed === true || isTicketInVerification(tk)) return true
  const workLow = String(tk.ticket_status || tk.work_status || '').toLowerCase().trim()
  const sysLow = String(tk.status || tk.axon_status || tk.t_status || '').toLowerCase().trim()
  const settLow = String(tk.settlement_status || '').toLowerCase().trim()

  if (tk.is_reopened === 'TAK' || tk.is_reopened === true) {
    return (
      workLow.includes('wykonano') ||
      workLow.includes('zrealizowano') ||
      workLow.includes('zakończ') ||
      workLow.includes('zakoncz') ||
      (workLow.includes('rozliczone') && !workLow.includes('nierozliczone'))
    )
  }

  if ([tk.closed_at, tk.date_closed, tk.date_canceled, tk.completed_at, tk.cancelled_at].some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')) {
    return true
  }

  const combined = `${sysLow} | ${workLow} | ${settLow}`
  return (
    combined.includes('zakończ') ||
    combined.includes('zakoncz') ||
    combined.includes('zamknięt') ||
    combined.includes('zamkniet') ||
    combined.includes('zrealizowan') ||
    combined.includes('wykonano') ||
    combined.includes('zrobione') ||
    combined.includes('anulow') ||
    combined.includes('odrzucon') ||
    combined.includes('podpiet') ||
    combined.includes('dubel') ||
    combined.includes('closed') ||
    combined.includes('cancel') ||
    combined.includes('complete') ||
    combined.includes('done') ||
    combined.includes('finish') ||
    combined.includes('archiv') ||
    combined.includes('resolv') ||
    combined.includes('reject') ||
    combined.includes('fakturowan') ||
    combined.includes('invoicing') ||
    (workLow.includes('rozliczone') && !workLow.includes('nierozliczone')) ||
    (settLow.includes('rozliczone') && !settLow.includes('nierozliczone'))
  )
}

const matchesTechSortField = (rawField, tidLow, nameNorm) => {
  const s = String(rawField || '').trim()
  if (!s) return false
  return s.split(/[,;/]+/).some(part => {
    const clean = part.trim()
    if (!clean) return false
    if (tidLow && clean.toLowerCase() === tidLow) return true
    if (!nameNorm) return false
    const pNorm = normalizeTechIdentityKey(clean)
    if (!pNorm) return false
    if (pNorm === nameNorm) return true
    const toks = pNorm.split(' ').filter(Boolean)
    return toks.length === 2 && `${toks[1]} ${toks[0]}` === nameNorm
  })
}

const quickSortMetrics = computed(() => {
  const stationCountByTech = new Map()
  const ticketCountByTech = new Map()

  const techEntries = (store.technicians || []).map(t => {
    const key = String(t.name || '').trim().toLowerCase()
    stationCountByTech.set(key, 0)
    ticketCountByTech.set(key, 0)
    return {
      key,
      tidLow: String(t.id || '').trim().toLowerCase(),
      nameNorm: normalizeTechIdentityKey(t.name)
    }
  })

  mergedStationsList.value.forEach(s => {
    const raw = String(s.technician_id || s.technician || '').trim()
    if (!raw) return
    techEntries.forEach(te => {
      if (matchesTechSortField(raw, te.tidLow, te.nameNorm)) {
        stationCountByTech.set(te.key, (stationCountByTech.get(te.key) || 0) + 1)
      }
    })
  })

  const allLiveTickets = [
    ...(ticketsStore.tickets || []),
    ...(ticketsStore.moduleMemory?.ekoen || []),
    ...(ticketsStore.moduleMemory?.axon || []),
    ...(scheduleStore.tickets || [])
  ]
  const seenTicketKeys = new Set()
  allLiveTickets.forEach(tk => {
    if (!tk) return
    const tkKey = String(tk.ekoen_code || tk.ticket_code || tk.ticket_number || tk.t_code || tk.id || '').replace(/^#/, '').trim().toLowerCase()
    if (!tkKey || seenTicketKeys.has(tkKey)) return
    seenTicketKeys.add(tkKey)

    if (isClosedForSortMetric(tk)) return

    const rawTech = String(tk.technician_id || tk.techName || tk.tech || '').trim()
    if (!rawTech) return
    techEntries.forEach(te => {
      if (matchesTechSortField(rawTech, te.tidLow, te.nameNorm)) {
        ticketCountByTech.set(te.key, (ticketCountByTech.get(te.key) || 0) + 1)
      }
    })
  })

  ;(gtStore.groups || []).forEach(grp => {
    if (!grp || isGroupActionClosed(grp)) return
    ;(grp.items || []).forEach(it => {
      if (!it || isMaluchDone(it) || !String(it.technician_id || '').trim()) return
      const itemKey = String(it.item_code || `${grp.gt_number}/${it.station_qp}`).trim().toLowerCase()
      if (!itemKey || seenTicketKeys.has(itemKey)) return
      seenTicketKeys.add(itemKey)
      techEntries.forEach(te => {
        if (matchesTechSortField(it.technician_id, te.tidLow, te.nameNorm)) {
          ticketCountByTech.set(te.key, (ticketCountByTech.get(te.key) || 0) + 1)
        }
      })
    })
  })

  return { stationCountByTech, ticketCountByTech }
})

const tabCounts = computed(() => {
  const counts = {}
  if (!store.kpiTabs) return counts

  let searchFilteredBase = statusScopedPool.value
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
  let base = [...statusScopedPool.value]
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
    } else if (sortMode.value === 'CERTS_DESC') {
      const diff = getTechMeta(b).summary.totalCerts - getTechMeta(a).summary.totalCerts
      if (diff !== 0) return diff
    } else if (sortMode.value === 'SEP_ASC') {
      const expA = getTechMeta(a).summary.earliestTimestamp
      const expB = getTechMeta(b).summary.earliestTimestamp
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
  store.expandedIds = areAllExpanded.value ? [] : paginatedTechs.value.map(t => t.id)
  persistTechUiConfig()
}

const toggleExpanded = (id) => {
  const next = [...(store.expandedIds || [])]
  const idx = next.indexOf(id)
  if (idx > -1) next.splice(idx, 1)
  else next.push(id)
  store.expandedIds = next
  persistTechUiConfig()
}

const toggleSelectOne = (id) => {
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter(x => x !== id)
  else selectedIds.value.push(id)
}

const openAddTechModal = (tech = null) => {
  if (!tech && !canManage.value) return
  if (tech && !canEditTechRecord(tech)) return
  operationTech.value = tech
  showAddTechModal.value = true
}

const saveTech = (payload) => {
  if (!canManage.value && (!payload?.id || !canEditTechRecord(payload))) return
  showAddTechModal.value = false
  store.saveTechnician(payload, () => {
    toast.value = { show: true, msg: 'Pracownik i uprawnienia zapisane!' }
    setTimeout(() => { toast.value.show = false }, 2600)
  })
}

const handleQuickSaveTech = (payload) => {
  if (!canManage.value && (!payload?.id || !canEditTechRecord(payload))) return
  store.saveTechnician(payload, () => {
    toast.value = { show: true, msg: 'Zaktualizowano uprawnienia pracownika!' }
    setTimeout(() => { toast.value.show = false }, 2200)
  })
}

const confirmDeleteTechFromModal = (id) => {
  if (!canManage.value) return
  showAddTechModal.value = false
  confirmDeleteTech({ id })
}

const confirmDeleteTech = (tech) => {
  if (!canManage.value) return
  confirmModal.value = {
    show: true,
    message: 'Czy na pewno chcesz bezpowrotnie usunąć tego pracownika?',
    onConfirm: () => {
      store.deleteTechnician(tech.id)
      selectedIds.value = selectedIds.value.filter(id => id !== tech.id)
      toast.value = { show: true, msg: 'Pracownik usunięty!' }
      setTimeout(() => { toast.value.show = false }, 2600)
    }
  }
}

const areAllSelectedInactive = computed(() => {
  if (selectedIds.value.length === 0) return false
  const idSet = new Set(selectedIds.value.map(String))
  const picked = (store.technicians || []).filter(t => idSet.has(String(t.id)))
  return picked.length > 0 && picked.every(t => !isTechActive(t))
})

const switchStatusFilterMode = (mode) => {
  statusFilterMode.value = mode || 'ACTIVE'
  selectedIds.value = []
  currentPage.value = 1
  persistTechUiConfig()
}

const handleToggleSingleActive = (tech) => {
  if (!tech?.id) return
  const currentlyActive = isTechActive(tech)
  if (currentlyActive) {
    confirmModal.value = {
      show: true,
      message: `Dezaktywować pracownika „${tech.name}”? Zniknie z bieżących list wyboru i grafiku, ale cała historia rozliczeń, napraw i statystyk pozostanie zachowana.`,
      onConfirm: () => {
        store.setTechniciansActive([tech.id], false, () => {
          selectedIds.value = selectedIds.value.filter(id => id !== tech.id)
          toast.value = { show: true, msg: `Przeniesiono do archiwalnych: ${tech.name}` }
          setTimeout(() => { toast.value.show = false }, 2600)
        })
      }
    }
  } else {
    store.setTechniciansActive([tech.id], true, () => {
      selectedIds.value = selectedIds.value.filter(id => id !== tech.id)
      toast.value = { show: true, msg: `Przywrócono aktywność: ${tech.name}` }
      setTimeout(() => { toast.value.show = false }, 2600)
    })
  }
}

const massToggleActive = () => {
  if (selectedIds.value.length === 0) return
  const restoreMode = areAllSelectedInactive.value
  const count = selectedIds.value.length

  confirmModal.value = {
    show: true,
    message: restoreMode
      ? `Przywrócić aktywność zaznaczonym pracownikom (${count})?`
      : `Dezaktywować zaznaczonych pracowników (${count})? Ich historia rozliczeń i napraw zostanie w pełni zachowana.`,
    onConfirm: () => {
      store.setTechniciansActive([...selectedIds.value], restoreMode, () => {
        selectedIds.value = []
        toast.value = {
          show: true,
          msg: restoreMode ? 'Przywrócono aktywność pracowników!' : 'Pracownicy przeniesieni do archiwalnych!'
        }
        setTimeout(() => { toast.value.show = false }, 2600)
      })
    }
  }
}

const massDelete = () => {
  confirmModal.value = {
    show: true,
    message: `Czy na pewno chcesz usunąć ${selectedIds.value.length} zaznaczonych pracowników?`,
    onConfirm: () => {
      store.massDeleteTechnicians(selectedIds.value)
      selectedIds.value = []
      toast.value = { show: true, msg: 'Pracownicy usunięci!' }
      setTimeout(() => { toast.value.show = false }, 2600)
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

const loadTechUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(TECH_UI_STORAGE_KEY)) || {}
    if (saved.sort_mode) sortMode.value = saved.sort_mode
    if (saved.status_filter_mode) statusFilterMode.value = saved.status_filter_mode
    if (Array.isArray(saved.active_tabs) && saved.active_tabs.length > 0) {
      store.activeTabs = saved.active_tabs
    }
    if (Array.isArray(saved.expanded_ids)) {
      store.expandedIds = saved.expanded_ids
    }
  } catch (_) {}
}

const persistTechUiConfig = () => {
  store.saveTabsConfiguration({
    sort_mode: sortMode.value,
    status_filter_mode: statusFilterMode.value
  })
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
  modalForm.value = { name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter === 'ALL' || tab.filter === 'SYSTEM') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: '' }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const confirmDeleteTab = (id) => {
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

const saveTab = ({ form, queries }) => {
  const validQ = queries.filter(q => q.text.trim() !== '')
  if (editingTabId.value) {
    const tab = store.kpiTabs.find(t => t.id === editingTabId.value)
    if (tab) { tab.name = form.name; tab.color = form.color; tab.icon = form.iconPreviewBase64; tab.customQueries = JSON.parse(JSON.stringify(validQ)) }
  } else {
    store.kpiTabs.push({ id: 'TAB_' + Date.now(), name: form.name, filter: 'CUSTOM', color: form.color, icon: form.iconPreviewBase64, customQueries: JSON.parse(JSON.stringify(validQ)) })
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

const saveUserConfig = () => persistTechUiConfig()

watch(() => settingsStore.cloudSyncVersion, () => {
  loadTechUiConfig()
  store.loadTabsConfiguration()
})

let silentRefreshTimer = null

onMounted(() => {
  loadTechUiConfig()
  store.fetchTechniciansData()

  if ((!ticketsStore.tickets || ticketsStore.tickets.length === 0) && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData(true)
  }
  ticketsStore.ensureAllTicketPoolsLoaded?.()
  gtStore.fetchGroupTickets?.(true)
  if ((!scheduleStore.events || scheduleStore.events.length === 0) && scheduleStore.fetchScheduleData) {
    scheduleStore.fetchScheduleData(true)
  }
  if ((!storageStore.parts || storageStore.parts.length === 0) && storageStore.fetchStorageData) {
    storageStore.fetchStorageData(true)
  }

  silentRefreshTimer = setInterval(() => {
    if (!showAddTechModal.value && !showTabModal.value && !confirmModal.value.show && !showAnalyticsModal.value) {
      store.fetchTechniciansData(true)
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
.tech-no-scrollbar::-webkit-scrollbar { display: none; }
.tech-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes techPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes techBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.tech-card) { animation: techPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.tech-card) { animation: techBreathe 5s ease-in-out infinite; }
</style>