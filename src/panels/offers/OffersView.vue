<template>
  <div class="flex flex-col h-full w-full bg-[#f4f6f8] text-slate-800 overflow-hidden" @click="isColDropdownOpen = false">

    <!-- GÓRNY NAGŁÓWEK I KAFELKI KPI -->
    <div class="px-6 pt-6 pb-4 bg-white border-b border-slate-200/80 shrink-0">
      <div class="flex items-center justify-between flex-wrap gap-4">
        <div>
          <div class="flex items-center gap-2.5 flex-wrap">
            <h1 class="text-xl font-black text-slate-800 tracking-tight">Oferty i Wyceny (CPQ)</h1>
            <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#eaf5e9] text-[#58b347] border border-[#58b347]/30">
              {{ activeTabLabel }}
            </span>
            <span
              v-if="!auth.offerPermissions.canEdit"
              class="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200"
            >
              Tryb podglądu
            </span>
          </div>
          <p class="text-xs font-semibold text-slate-400 mt-0.5">
            Rejestr wycen OES, prośby serwisowe, statusy realizacji i fakturowania oraz cennik usług.
          </p>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <button
            v-if="auth.offerPermissions.canCreate"
            type="button"
            @click="openDraftModal()"
            class="h-[40px] px-4 rounded-xl border border-slate-200 bg-white hover:border-[#58b347] text-slate-700 hover:text-[#58b347] text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
          >
            <svg class="w-3.5 h-3.5 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Szybkie zlecenie</span>
          </button>

          <button
            v-if="auth.offerPermissions.canGeneratePdf"
            type="button"
            @click="openCreatorModal(null, false)"
            class="h-[40px] px-5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[11px] font-black uppercase tracking-wider shadow-md shadow-[#58b347]/20 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
            <span>Nowa Oferta PDF</span>
          </button>
        </div>
      </div>

      <!-- 6 CZYSTYCH KART KPI W STYLU EKOEN -->
      <div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 mt-4">
        <div
          @click="setOfferTab('ARCHIVE')"
          class="p-3.5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-2"
          :class="activeTab === 'ARCHIVE' ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/90 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate">Rozliczone / FV</div>
            <div class="text-base font-black text-slate-800 mt-1 font-mono truncate">{{ formatMoney(store.kpiStats.billedSum) }}</div>
          </div>
          <div class="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
        </div>

        <div
          @click="setOfferTab('ACTIVE')"
          class="p-3.5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-2"
          :class="activeTab === 'ACTIVE' ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/90 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate">Zaakceptowane</div>
            <div class="text-base font-black text-slate-800 mt-1 font-mono truncate">{{ formatMoney(store.kpiStats.acceptedSum) }}</div>
          </div>
          <div class="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/></svg>
          </div>
        </div>

        <div
          @click="setOfferTab('READY_TO_BILL')"
          class="p-3.5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-2"
          :class="activeTab === 'READY_TO_BILL' ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/90 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate">Gotowe do FV</div>
            <div class="text-lg font-black text-slate-800 mt-0.5">{{ store.kpiStats.readyToBillCount }} <span class="text-[11px] font-bold text-slate-400">zlec.</span></div>
          </div>
          <div class="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          </div>
        </div>

        <div
          @click="setOfferTab('DRAFTS')"
          class="p-3.5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-2"
          :class="activeTab === 'DRAFTS' ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/90 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate">Do wyceny</div>
            <div class="text-lg font-black text-slate-800 mt-0.5">{{ store.kpiStats.draftsCount }} <span class="text-[11px] font-bold text-slate-400">zlec.</span></div>
          </div>
          <div class="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
          </div>
        </div>

        <div
          @click="setOfferTab('COLLECTIVE')"
          class="p-3.5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-2"
          :class="activeTab === 'COLLECTIVE' ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/90 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate">FV zbiorcze</div>
            <div class="text-lg font-black text-slate-800 mt-0.5">{{ store.kpiStats.collectiveCount }} <span class="text-[11px] font-bold text-slate-400">poz.</span></div>
          </div>
          <div class="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          </div>
        </div>

        <div
          @click="setOfferTab('FLAGGED')"
          class="p-3.5 rounded-2xl border bg-white transition-all cursor-pointer shadow-2xs flex items-center justify-between gap-2"
          :class="activeTab === 'FLAGGED' ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/90 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate">Wymagają uwagi</div>
            <div class="text-lg font-black text-rose-600 mt-0.5">{{ store.kpiStats.flaggedCount }} <span class="text-[11px] font-bold text-slate-400">ofert</span></div>
          </div>
          <div class="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 border border-rose-100 flex items-center justify-center shrink-0">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
          </div>
        </div>
      </div>

      <!-- Kompaktowy selektor wyłącznie w trybie mobilnym Bento (gdy boczny Sidebar jest wyłączony) -->
      <div v-if="isModernBentoMode" class="mt-3 pt-3 border-t border-slate-100 flex items-center gap-2">
        <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Widok:</span>
        <select :value="activeTab" @change="setOfferTab($event.target.value)" class="h-8 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-800">
          <option v-for="(lbl, key) in TAB_LABELS" :key="key" :value="key">{{ lbl }}</option>
        </select>
      </div>
    </div>

    <!-- KOMUNIKAT BŁĘDU -->
    <div v-if="store.error" class="mx-6 mt-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex justify-between items-center">
      <span>Błąd połączenia z bazą ofert: {{ store.error }}</span>
      <button type="button" @click="store.error = ''" class="text-red-500 hover:text-red-800 font-black cursor-pointer">✕</button>
    </div>

    <!-- GŁÓWNA KARTA ROBOCZA (REJESTR OFERT LUB CENNIK) -->
    <div class="flex-1 flex flex-col overflow-hidden px-6 py-4 min-w-0">
      <div class="bg-white rounded-2xl border border-slate-200/90 shadow-sm flex flex-col flex-1 overflow-hidden min-w-0">

        <!-- PASEK FILTRÓW REJESTRU OFERT -->
        <div v-if="activeTab !== 'CATALOG'" class="px-4 py-3 border-b border-slate-100 flex items-center flex-wrap gap-2.5 bg-white shrink-0">
          <div class="relative flex-1 min-w-[210px] max-w-xs">
            <svg class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Szukaj OES, QP, klienta, #zlecenia..."
              class="w-full h-9 pl-9 pr-7 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] focus:bg-white transition-all"
            />
            <button
              v-if="searchQuery"
              type="button"
              @click="searchQuery = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
            >✕</button>
          </div>

          <select
            v-model="filterClient"
            class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] max-w-[200px] cursor-pointer"
          >
            <option value="">Wszyscy klienci ({{ uniqueClientsList.length }})</option>
            <option v-for="cl in uniqueClientsList" :key="cl" :value="cl">{{ cl }}</option>
          </select>

          <select
            v-model="filterMonth"
            class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer"
          >
            <option value="">Wszystkie miesiące</option>
            <option v-for="m in uniqueMonthsList" :key="m" :value="m">{{ m }}</option>
          </select>

          <select
            v-model="filterStatusOffer"
            class="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer"
          >
            <option value="">Status oferty (wszystkie)</option>
            <option value="PRZYGOTOWANIE">PRZYGOTOWANIE</option>
            <option value="OCZEKUJE NA AKCEPTACJE">WYSŁANA / OCZEKUJE</option>
            <option value="ZAAKCEPTOWANA">ZAAKCEPTOWANA</option>
            <option value="ANULOWANE">ANULOWANE</option>
          </select>

          <label class="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 cursor-pointer ml-1 select-none">
            <input type="checkbox" v-model="includeArchived" @change="persistOffersUiConfig" class="rounded accent-[#58b347]" />
            <span>Pokaż zamknięte</span>
          </label>

          <label class="flex items-center gap-1.5 text-[11px] font-extrabold text-slate-700 cursor-pointer ml-1 select-none">
            <input type="checkbox" v-model="groupByClient" @change="persistOffersUiConfig" class="rounded accent-[#58b347]" />
            <span>Grupuj po klientach</span>
          </label>

          <div class="ml-auto flex items-center gap-2">
            <span class="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[10.5px] font-black uppercase tracking-wider text-slate-500">
              Widoczne: <strong class="text-[#58b347]">{{ filteredOffers.length }}</strong>
            </span>

            <!-- Przycisk Kolumny (spójny z pozostałymi panelami) -->
            <div class="relative">
              <button
                type="button"
                @click.stop="isColDropdownOpen = !isColDropdownOpen"
                class="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
                <span>Kolumny</span>
              </button>

              <div v-show="isColDropdownOpen" @click.stop class="absolute right-0 top-full mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl z-[150] p-3.5">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2.5 border-b border-slate-100 pb-2 px-2">WIDOCZNE KOLUMNY</p>
                <div class="max-h-72 overflow-y-auto pr-1 space-y-1">
                  <div
                    v-for="(col, idx) in columns"
                    :key="col.id"
                    v-show="!col.locked"
                    draggable="true"
                    @dragstart="draggedMenuColIdx = idx"
                    @dragover.prevent
                    @drop="onMenuColDrop(idx)"
                    @click.stop="col.visible = !col.visible; persistOffersUiConfig()"
                    class="flex items-center gap-3 w-full cursor-pointer px-3 py-2 rounded-xl transition-all"
                    :class="col.visible ? 'bg-[#f0f7f1] text-[#58b347]' : 'bg-transparent text-slate-500 hover:bg-slate-50'"
                  >
                    <div class="w-1.5 h-5 rounded-full shrink-0" :class="col.visible ? 'bg-[#58b347]' : 'bg-slate-200'"></div>
                    <span class="text-[11px] font-black uppercase tracking-wider flex-1 truncate">{{ col.label }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- PASEK NARZĘDZI CENNIKA I CZĘŚCI -->
        <div v-else class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div class="flex items-center gap-3 flex-wrap">
            <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                @click="catalogSourceTab = 'OFFER_CATALOG'"
                class="px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="catalogSourceTab === 'OFFER_CATALOG' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'"
              >
                Cennik ofert ({{ (store.catalog || []).length }})
              </button>
              <button
                type="button"
                @click="catalogSourceTab = 'WAREHOUSE'"
                class="px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="catalogSourceTab === 'WAREHOUSE' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-700'"
              >
                Indeksy z magazynu ({{ (store.warehouseParts || []).length }})
              </button>
            </div>

            <input
              v-model="catalogSearch"
              type="text"
              placeholder="Szukaj kodu lub nazwy..."
              class="h-9 w-64 px-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] focus:bg-white"
            />
          </div>

          <form
            v-if="auth.offerPermissions.canEditCatalog && catalogSourceTab === 'OFFER_CATALOG'"
            @submit.prevent="submitNewCatalogItem"
            class="flex items-center gap-2 flex-wrap"
          >
            <select v-model="newCatalogItem.item_type" class="h-9 px-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700">
              <option value="SERVICE">Usługa</option>
              <option value="PART">Część</option>
            </select>
            <input v-model="newCatalogItem.code" type="text" placeholder="Kod / Indeks" class="h-9 w-28 px-3 rounded-xl border border-slate-200 text-xs font-bold font-mono" />
            <input v-model="newCatalogItem.name" type="text" required placeholder="Nazwa pozycji..." class="h-9 w-56 px-3 rounded-xl border border-slate-200 text-xs font-bold" />
            <input v-model.number="newCatalogItem.unit_price_pln" type="number" step="0.01" min="0" required placeholder="Cena netto" class="h-9 w-28 px-3 rounded-xl border border-slate-200 text-xs font-bold text-right" />
            <button
              type="submit"
              class="h-9 px-4 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[11px] font-black uppercase tracking-wider cursor-pointer"
            >
              + Dodaj pozycję
            </button>
          </form>
        </div>

        <!-- KOMPONENT LISTY OFERT / CENNIKA -->
        <OffersList
          :mode="activeTab"
          :isLoading="store.isLoading"
          :totalOffersCount="filteredOffers.length"
          :groupedOfferRows="groupedOfferRows"
          :groupByClient="groupByClient"
          :visibleColumns="visibleColumns"
          :currentSort="currentSort"
          :highlightedOfferId="highlightedOfferId"
          :sendingTicketOfferId="sendingTicketOfferId"
          :catalogSourceTab="catalogSourceTab"
          :filteredCatalog="filteredCatalog"
          :filteredWarehouseParts="filteredWarehouseParts"
          @sort="sortBy"
          @drag-start="idx => draggedHeaderIdx = idx"
          @drop-col="onHeaderDrop"
          @scroll="handleListScroll"
          @copy="copyToClipboard"
          @mark-group-collective="markGroupAsCollective"
          @send-to-tickets="handleSendToTickets"
          @open-creator="({ offer, isCopy }) => openCreatorModal(offer, isCopy)"
          @open-merge="openMergeModal"
          @open-case-folder="openCaseFolderModal"
          @update-catalog-row="({ item, patch }) => onUpdateCatalogRow(item, patch)"
          @delete-catalog-item="onDeleteCatalogItem"
          @copy-warehouse-part="copyWarehousePartToCatalog"
          @editing-state-change="val => isInlineEditing = val"
        />
      </div>
    </div>

    <!-- TOAST -->
    <div v-show="toast.show" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] bg-[#58b347] text-white px-8 py-3.5 rounded-full shadow-[0_10px_30px_rgba(88,179,71,0.5)] flex items-center justify-center gap-3 border border-[#499b3a] transition-all duration-300 pointer-events-none">
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-[13px] font-black uppercase tracking-widest whitespace-nowrap">{{ toast.msg }}</span>
    </div>

    <!-- MODALE POMOCNICZE OFERT (w src/modals/OffersActionModals.vue) -->
    <OffersActionModals
      :showDraft="showDraftModal"
      :draftPrefill="draftPrefillData"
      :showMerge="showMergeModal"
      :mergeDraftOffer="mergeDraftOffer"
      :showCaseFolder="showCaseFolderModal"
      :caseOffer="caseFolderOffer"
      @close-draft="showDraftModal = false"
      @draft-saved="onDraftSaved"
      @close-merge="showMergeModal = false"
      @merge-saved="showToast('Połączono zlecenie z wybraną ofertą OES!')"
      @close-case-folder="showCaseFolderModal = false"
      @notify="showToast"
    />

    <!-- PEŁNY KREATOR OFERTY PDF (w src/modals/OfferCreatorModal.vue) -->
    <OfferCreatorModal
      :show="showCreatorModal"
      :initialOffer="creatorOfferObj"
      :isCopy="creatorIsCopy"
      :prefillTicket="creatorPrefillTicket"
      @close="showCreatorModal = false"
      @saved="onCreatorSaved"
    />

  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useOffersStore } from '../../stores/useOffersStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'

import OffersList from './OffersList.vue'
import OfferCreatorModal from '../../modals/OfferCreatorModal.vue'
import OffersActionModals from '../../modals/OffersActionModals.vue'

const TAB_LABELS = {
  ACTIVE: 'Aktywne (W toku)',
  DRAFTS: 'Robocze / Do wyceny',
  UNSCHEDULED: 'Bez wizyty w grafiku',
  READY_TO_BILL: 'Gotowe do FV (Są raporty)',
  MISSING_REPORT: 'Zrealizowane bez raportu',
  COLLECTIVE: 'Faktury zbiorcze',
  FLAGGED: 'Wymagają uwagi',
  ARCHIVE: 'Zamknięte / Archiwum',
  CATALOG: 'Cennik i Części'
}

const store = useOffersStore()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()

const isModernBentoMode = ref(localStorage.getItem('ekoen_ui_mode') === 'modern')

// Współdzielony z Sidebar.vue aktywny widok Ofert
const activeTab = computed({
  get: () => settingsStore.offersActiveTab || 'ACTIVE',
  set: (val) => settingsStore.setOffersTab(val)
})

const activeTabLabel = computed(() => TAB_LABELS[activeTab.value] || 'Aktywne')

const setOfferTab = (tabId) => {
  activeTab.value = tabId
  currentPage.value = 1
  if (tabId === 'COLLECTIVE') groupByClient.value = true
  persistOffersUiConfig()
}

// Filtry, sortowanie i paginacja
const searchQuery = ref('')
const filterClient = ref('')
const filterMonth = ref('')
const filterStatusOffer = ref('')
const includeArchived = ref(false)
const groupByClient = ref(false)
const highlightedOfferId = ref('')
const currentPage = ref(1)
const ITEMS_PER_PAGE = 80
const currentSort = ref({ col: '', dir: 'desc' })

const isColDropdownOpen = ref(false)
const draggedMenuColIdx = ref(null)
const draggedHeaderIdx = ref(null)
const isInlineEditing = ref(false)

const toast = ref({ show: false, msg: '' })
const showToast = (msg, ms = 2500) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, ms)
}

const copyToClipboard = (val) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => {
    showToast(`Skopiowano: ${val}`, 2000)
  })
}

// Elastyczne kolumny tabeli (składają się płynnie przy wysuwaniu bocznego menu)
const columns = ref([
  { id: 'flag', label: 'Uw.', visible: true, locked: true, sortable: false, width: '44px', align: 'center' },
  { id: 'offer_number', label: 'Oferta / Data', visible: true, sortable: true, width: '142px' },
  { id: 'client', label: 'Klient', visible: true, sortable: true, width: 'auto' },
  { id: 'station', label: 'Stacje QP / Lok.', visible: true, sortable: true, width: '146px' },
  { id: 'scope', label: 'Zakres prac / Notatki', visible: true, sortable: false, width: 'auto' },
  { id: 'relations', label: 'Zgłoszenia / Grafik', visible: true, sortable: false, width: '166px' },
  { id: 'stages', label: 'Etapy (1 / 2 / 3)', visible: true, sortable: true, width: '156px' },
  { id: 'amount', label: 'Kwota netto', visible: true, sortable: true, width: '118px', align: 'right' },
  { id: 'docs', label: 'Dokumenty', visible: true, sortable: false, width: '98px', align: 'center' },
  { id: 'actions', label: 'Akcje', visible: true, locked: true, sortable: false, width: '108px', align: 'center' }
])

const visibleColumns = computed(() => columns.value.filter(c => c.visible))

// Katalog
const catalogSourceTab = ref('OFFER_CATALOG')
const catalogSearch = ref('')
const newCatalogItem = ref({ item_type: 'SERVICE', code: '', name: '', unit_price_pln: 0 })

// Modale
const showDraftModal = ref(false)
const draftPrefillData = ref(null)
const showMergeModal = ref(false)
const mergeDraftOffer = ref(null)
const showCaseFolderModal = ref(false)
const caseFolderOffer = ref(null)

const showCreatorModal = ref(false)
const creatorOfferObj = ref(null)
const creatorIsCopy = ref(false)
const creatorPrefillTicket = ref(null)
const sendingTicketOfferId = ref('')

const formatMoney = (val) => {
  const num = Number(val) || 0
  return num.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'
}

const uniqueClientsList = computed(() => {
  const set = new Set()
  ;(store.offers || []).forEach(o => { if (o.client_name) set.add(o.client_name.trim()) })
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'))
})

const uniqueMonthsList = computed(() => {
  const set = new Set()
  ;(store.offers || []).forEach(o => { if (o.monthKey) set.add(o.monthKey) })
  return Array.from(set).sort().reverse()
})

const filteredOffers = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()

  const list = (store.offers || []).filter(o => {
    const archived = store.isOfferArchived(o)
    const hasRep = Boolean(o.hasReport || (o.visitReports && o.visitReports.length > 0))

    if (activeTab.value === 'ARCHIVE') {
      if (!archived) return false
    } else if (activeTab.value === 'FLAGGED') {
      if (!o.is_flagged) return false
    } else if (activeTab.value === 'DRAFTS') {
      if (archived) return false
      if (o.offer_number && o.offer_number !== '-' && o.status_offer !== 'PRZYGOTOWANIE') return false
    } else if (activeTab.value === 'UNSCHEDULED') {
      if (archived || o.status_exec === 'ZREALIZOWANO') return false
      if (o.scheduledVisits && o.scheduledVisits.length > 0) return false
    } else if (activeTab.value === 'READY_TO_BILL') {
      if (o.status_offer === 'ANULOWANE' || o.status_billing !== 'NIEROZLICZONE' || !hasRep) return false
    } else if (activeTab.value === 'MISSING_REPORT') {
      if (o.status_offer === 'ANULOWANE' || o.status_exec !== 'ZREALIZOWANO' || hasRep) return false
    } else if (activeTab.value === 'COLLECTIVE') {
      if (o.status_offer === 'ANULOWANE' || !o.is_collective) return false
      if (!includeArchived.value && archived) return false
    } else {
      if (!includeArchived.value && archived) return false
    }

    if (filterClient.value && o.client_name !== filterClient.value) return false
    if (filterMonth.value && o.monthKey !== filterMonth.value) return false
    if (filterStatusOffer.value && o.status_offer !== filterStatusOffer.value) return false

    if (q) {
      const hay = [
        o.offer_number, o.client_name, o.client_nip, o.station_qp,
        o.station_location, o.ticket_ids, o.eep_order, o.project_name,
        o.description, o.internal_notes, o.author, o.requested_by
      ].join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  if (currentSort.value.col) {
    const col = currentSort.value.col
    const mul = currentSort.value.dir === 'asc' ? 1 : -1
    return [...list].sort((a, b) => {
      if (col === 'amount') return ((Number(a.total_netto) || 0) - (Number(b.total_netto) || 0)) * mul
      const vA = col === 'client' ? (a.client_name || '') : (col === 'station' ? (a.station_qp || '') : (col === 'stages' ? (a.status_offer || '') : (a.offer_date || a.offer_number || '')))
      const vB = col === 'client' ? (b.client_name || '') : (col === 'station' ? (b.station_qp || '') : (col === 'stages' ? (b.status_offer || '') : (b.offer_date || b.offer_number || '')))
      return String(vA).localeCompare(String(vB), 'pl', { numeric: true }) * mul
    })
  }

  return list
})

const paginatedOffers = computed(() =>
  groupByClient.value ? filteredOffers.value : filteredOffers.value.slice(0, currentPage.value * ITEMS_PER_PAGE)
)

const groupedOfferRows = computed(() => {
  const list = paginatedOffers.value
  if (!groupByClient.value) {
    return [{ key: 'ALL', clientName: '', sumNetto: 0, items: list }]
  }

  const map = new Map()
  list.forEach(o => {
    const name = o.client_name || 'Bez przypisanego klienta'
    if (!map.has(name)) map.set(name, [])
    map.get(name).push(o)
  })

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0], 'pl'))
    .map(([clientName, items]) => ({
      key: clientName,
      clientName,
      sumNetto: items.reduce((acc, x) => x.status_offer !== 'ANULOWANE' ? acc + (Number(x.total_netto) || 0) : acc, 0),
      items
    }))
})

const handleListScroll = (e) => {
  if (activeTab.value === 'CATALOG' || groupByClient.value) return
  const t = e.target
  if (t.scrollTop + t.clientHeight >= t.scrollHeight - 200) {
    if (filteredOffers.value.length > currentPage.value * ITEMS_PER_PAGE) currentPage.value++
  }
}

const filteredCatalog = computed(() => {
  const q = catalogSearch.value.toLowerCase().trim()
  if (!q) return store.catalog || []
  return (store.catalog || []).filter(item => `${item.code} ${item.name} ${item.item_type}`.toLowerCase().includes(q))
})

const filteredWarehouseParts = computed(() => {
  const q = catalogSearch.value.toLowerCase().trim()
  if (!q) return store.warehouseParts || []
  return (store.warehouseParts || []).filter(wp => `${wp.code} ${wp.name} ${wp.category}`.toLowerCase().includes(q))
})

// --- KONFIGURACJA KOLUMN I CHMURY (sys_users) ---
const DEFAULT_OFFERS_COLS = JSON.parse(JSON.stringify(columns.value))

const loadOffersUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('EKOEN_OFFERS_UI')) || {}
    if (saved.active_tab && TAB_LABELS[saved.active_tab]) settingsStore.setOffersTab(saved.active_tab)
    if (saved.group_by_client !== undefined) groupByClient.value = Boolean(saved.group_by_client)
    if (saved.include_archived !== undefined) includeArchived.value = Boolean(saved.include_archived)
    if (saved.sort_offers && saved.sort_offers.col !== undefined) currentSort.value = saved.sort_offers
    if (Array.isArray(saved.cols_offers) && saved.cols_offers.length > 0) {
      const merged = saved.cols_offers
        .map(sc => {
          const def = DEFAULT_OFFERS_COLS.find(d => d.id === sc.id)
          return def ? { ...def, visible: sc.visible !== undefined ? sc.visible : def.visible } : null
        })
        .filter(Boolean)
      DEFAULT_OFFERS_COLS.forEach(def => {
        if (!merged.some(m => m.id === def.id)) merged.push({ ...def })
      })
      columns.value = merged
    }
  } catch (_) {}
}

const persistOffersUiConfig = () => {
  try {
    const payload = {
      active_tab: activeTab.value,
      group_by_client: groupByClient.value,
      include_archived: includeArchived.value,
      sort_offers: currentSort.value,
      cols_offers: columns.value
    }
    settingsStore.syncModuleState('offersUi', payload, 'EKOEN_OFFERS_UI')
  } catch (_) {}
}

const sortBy = (colId) => {
  if (currentSort.value.col === colId) currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  else { currentSort.value.col = colId; currentSort.value.dir = 'desc' }
  persistOffersUiConfig()
}

const onMenuColDrop = (targetIdx) => {
  if (draggedMenuColIdx.value === null || draggedMenuColIdx.value === targetIdx) return
  const moved = columns.value.splice(draggedMenuColIdx.value, 1)[0]
  columns.value.splice(targetIdx, 0, moved)
  draggedMenuColIdx.value = null
  persistOffersUiConfig()
}

const onHeaderDrop = (targetIdx) => {
  if (draggedHeaderIdx.value === null || draggedHeaderIdx.value === targetIdx) return
  const draggedCol = visibleColumns.value[draggedHeaderIdx.value]
  const targetCol = visibleColumns.value[targetIdx]
  if (!draggedCol || !targetCol || draggedCol.locked || targetCol.locked) return
  const rSrc = columns.value.findIndex(c => c.id === draggedCol.id)
  const rTgt = columns.value.findIndex(c => c.id === targetCol.id)
  const moved = columns.value.splice(rSrc, 1)[0]
  columns.value.splice(rTgt, 0, moved)
  draggedHeaderIdx.value = null
  persistOffersUiConfig()
}

watch(activeTab, (nextTab) => {
  currentPage.value = 1
  if (nextTab === 'COLLECTIVE') groupByClient.value = true
  persistOffersUiConfig()
})

watch(() => settingsStore.cloudSyncVersion, () => {
  loadOffersUiConfig()
  isModernBentoMode.value = localStorage.getItem('ekoen_ui_mode') === 'modern'
})

// --- AKCJE BIZNESOWE ---
const markGroupAsCollective = async (items) => {
  for (const item of items) {
    if (!item.is_collective) await store.updateOfferField(item.id, 'is_collective', 'TAK')
  }
  showToast('Oznaczono grupę jako FV zbiorczą!')
}

const openDraftModal = (prefill = null) => {
  draftPrefillData.value = prefill
  showDraftModal.value = true
}

const onDraftSaved = () => {
  activeTab.value = 'DRAFTS'
  showToast('Zapisano szkic zlecenia do wyceny!')
}

const openMergeModal = (draft) => {
  mergeDraftOffer.value = draft
  showMergeModal.value = true
}

const openCaseFolderModal = (offer) => {
  caseFolderOffer.value = offer
  showCaseFolderModal.value = true
}

const openCreatorModal = (offerObj = null, isCopy = false, prefillTicket = null) => {
  creatorOfferObj.value = offerObj
  creatorIsCopy.value = Boolean(isCopy)
  creatorPrefillTicket.value = prefillTicket
  showCreatorModal.value = true
}

const onCreatorSaved = (res) => {
  activeTab.value = 'ACTIVE'
  showToast('Zapisano ofertę PDF!')
  if (res && res.id) {
    highlightedOfferId.value = res.id
    setTimeout(() => { highlightedOfferId.value = '' }, 4000)
  }
}

const handleSendToTickets = async (offer) => {
  const label = offer.offer_number && offer.offer_number !== '-' ? offer.offer_number : (offer.client_name || offer.id)
  if (!confirm(`Utworzyć zgłoszenie realizacyjne (EE_XXX) w Zgłoszeniach i Backlogu Harmonogramu dla "${label}"?`)) return

  sendingTicketOfferId.value = offer.id
  try {
    const res = await store.sendOfferToTickets(offer.id)
    if (res && res.success) {
      // Natychmiastowa synchronizacja Zgłoszeń i Harmonogramu
      if (ticketsStore.fetchTicketsData) ticketsStore.fetchTicketsData()
      if (scheduleStore.fetchScheduleData) scheduleStore.fetchScheduleData(true)
      showToast(res.message || `Utworzono zgłoszenie ${res.ticketNumber}!`, 3200)
    } else {
      alert(res?.error || 'Nie udało się utworzyć zgłoszenia.')
    }
  } finally {
    sendingTicketOfferId.value = ''
  }
}

const submitNewCatalogItem = async () => {
  if (!newCatalogItem.value.name.trim()) return
  const res = await store.saveCatalogItem({ ...newCatalogItem.value })
  if (res && res.success) {
    newCatalogItem.value = { item_type: 'SERVICE', code: '', name: '', unit_price_pln: 0 }
    showToast('Dodano pozycję do cennika!')
  } else {
    alert(res?.error || 'Nie udało się dodać pozycji do katalogu.')
  }
}

const onUpdateCatalogRow = async (item, patch) => {
  const nextCode = patch.code !== undefined ? String(patch.code || '').trim() : item.code
  const nextName = patch.name !== undefined ? String(patch.name || '').trim() : item.name
  const nextPrice = patch.unit_price_pln !== undefined ? (Number(patch.unit_price_pln) || 0) : item.unit_price_pln
  if (!nextName) return
  if (nextCode === item.code && nextName === item.name && nextPrice === item.unit_price_pln) return
  await store.saveCatalogItem({ ...item, code: nextCode, name: nextName, unit_price_pln: nextPrice })
  showToast('Zaktualizowano cennik')
}

const onDeleteCatalogItem = async (item) => {
  if (!confirm(`Usunąć pozycję "${item.name}" z cennika ofertowego?`)) return
  const res = await store.deleteCatalogItem(item.id)
  if (res?.success) showToast('Usunięto pozycję z cennika')
  else alert(res?.error || 'Nie udało się usunąć pozycji.')
}

const copyWarehousePartToCatalog = async (wp) => {
  const res = await store.saveCatalogItem({
    item_type: 'PART',
    code: wp.code || '',
    name: wp.name || '',
    unit_price_pln: Number(wp.unit_price_pln) || 0
  })
  if (res && res.success) {
    catalogSourceTab.value = 'OFFER_CATALOG'
    showToast('Dodano część magazynową do cennika!')
  } else {
    alert(res?.error || 'Nie udało się skopiować części do cennika.')
  }
}

// Obsługa głębokiego skoku ze Zgłoszeń lub Klientów
const consumePendingNavigation = () => {
  if (store.pendingOpenOfferId) {
    const target = (store.offers || []).find(o => o.id === store.pendingOpenOfferId)
    if (target) {
      searchQuery.value = ''
      filterClient.value = ''
      filterMonth.value = ''
      filterStatusOffer.value = ''
      activeTab.value = store.isOfferArchived(target) ? 'ARCHIVE' : 'ACTIVE'
      highlightedOfferId.value = target.id
      setTimeout(() => { highlightedOfferId.value = '' }, 5000)
    }
    store.pendingOpenOfferId = null
  }

  if (store.pendingDraftFromTicket) {
    const prefill = store.pendingDraftFromTicket
    store.pendingDraftFromTicket = null
    if (auth.offerPermissions.canGeneratePdf) {
      openCreatorModal(null, false, prefill)
    } else {
      openDraftModal(prefill)
    }
  }
}

watch(
  () => [store.pendingOpenOfferId, store.pendingDraftFromTicket],
  () => consumePendingNavigation()
)

let silentOffersTimer = null

onMounted(async () => {
  loadOffersUiConfig()
  await store.fetchOffersData()
  consumePendingNavigation()

  // Cichy auto-sync co 60s w tle (bez mrugania tabeli i bez przerywania edycji)
  silentOffersTimer = setInterval(() => {
    const busy =
      showCreatorModal.value ||
      showDraftModal.value ||
      showMergeModal.value ||
      showCaseFolderModal.value ||
      isColDropdownOpen.value ||
      isInlineEditing.value ||
      Boolean(sendingTicketOfferId.value)

    if (!busy) {
      store.fetchOffersData()
    }
  }, 60000)
})

onUnmounted(() => {
  if (silentOffersTimer) {
    clearInterval(silentOffersTimer)
    silentOffersTimer = null
  }
})
</script>