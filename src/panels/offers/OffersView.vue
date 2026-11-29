<template>
  <div
    class="flex flex-col w-full h-full bg-[#f4f6f8] text-slate-800 relative z-10 overflow-y-auto overflow-x-auto xl:overflow-x-hidden offers-custom-scrollbar"
    @click="closeAllDropdowns"
    @scroll="handleMainScroll"
  >
    <div class="w-full flex flex-col pb-16 min-h-full">

      <!-- ================================================================ -->
      <!-- 1. UNIWERSALNE KPI (Identyczne jak w pozostałych panelach)       -->
      <!-- ================================================================ -->
      <UniversalKpi
        title="Oferty i Wyceny (CPQ)"
        subtitle="Rejestr wycen OES, prośby serwisowe, statusy realizacji i fakturowania oraz cennik usług."
        :views="[
          { label: 'Rejestr Ofert', value: 'offers' },
          { label: 'Archiwum', value: 'archive' },
          { label: 'Cennik i Części', value: 'catalog' }
        ]"
        :activeView="activeOfferView"
        :activeTabs="activeKpiTabs"
        :tabs="visibleKpiTabs"
        :tabCounts="tabCounts"
        @switch-view="switchOfferView"
        @select-tab="setActiveKpiTab"
        @edit-tab="editCustomTab"
        @delete-tab="confirmDeleteCustomTab"
        @open-modal="openNewTabModal"
        @reorder-tabs="handleReorderTabs"
        @save-settings="persistOffersUiConfig"
      />

      <!-- ================================================================ -->
      <!-- 2. UNIWERSALNA WYSZUKIWARKA (ZAWIERA / ORAZ / LUB + POPOVERY)    -->
      <!-- ================================================================ -->
      <UniversalSearch
        :queries="searchQueriesMain"
        :placeholder="activeOfferView === 'catalog'
          ? 'Szukaj pozycji po kodzie SKU, nazwie usługi lub kategorii...'
          : 'Szukaj numeru OES, stacji QP, klienta, NIP lub #zlecenia...'"
        @add-row="searchQueriesMain.push({ id: 'oq_' + Date.now(), logic: 'AND', text: '' })"
        @remove-row="(id) => searchQueriesMain = searchQueriesMain.filter(q => q.id !== id)"
      >
        <template #actions>
          <!-- Licznik Widocznych -->
          <div class="bg-slate-50 border border-slate-200/80 rounded-xl px-4 text-[11px] font-black tracking-wider uppercase text-slate-500 shadow-sm flex items-center gap-2 h-[42px] mr-2 whitespace-nowrap">
            <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            WIDOCZNYCH:
            <span class="text-[#58b347] font-black text-sm ml-1">
              <template v-if="activeOfferView !== 'catalog'">{{ filteredOffers.length }} / {{ baseOffersPool.length }}</template>
              <template v-else>{{ catalogSourceTab === 'OFFER_CATALOG' ? filteredCatalog.length : filteredWarehouseParts.length }}</template>
            </span>
          </div>

          <!-- AKCJE DLA REJESTRU OFERT I ARCHIWUM -->
          <template v-if="activeOfferView !== 'catalog'">
            <!-- Popover Filtry (Klient, Miesiąc, Status, Grupowanie) -->
            <div class="relative mr-2">
              <button
                type="button"
                @click.stop="isFilterDropdownOpen = !isFilterDropdownOpen; isColDropdownOpen = false"
                class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
                :class="hasActiveExtraFilters
                  ? 'bg-[#f0f7f1] border-[#58b347]/40 text-[#58b347]'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
              >
                <svg class="w-4 h-4 shrink-0" :class="hasActiveExtraFilters ? 'text-[#58b347]' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                <span>Filtry</span>
                <span
                  v-if="hasActiveExtraFilters"
                  @click.stop="resetExtraFilters"
                  class="ml-0.5 w-4 h-4 rounded-full hover:bg-[#58b347]/20 flex items-center justify-center text-[10px] leading-none"
                  title="Wyczyść filtry dodatkowe"
                >✕</span>
              </button>

              <div
                v-show="isFilterDropdownOpen"
                @click.stop
                class="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl z-[155] p-4 space-y-3.5 animate-fadeIn"
              >
                <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Opcje widoku i filtrowania</span>
                  <button
                    v-if="hasActiveExtraFilters"
                    type="button"
                    @click="resetExtraFilters"
                    class="text-[10px] font-black uppercase text-rose-500 hover:text-rose-700 cursor-pointer"
                  >
                    Wyczyść
                  </button>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient</label>
                  <select v-model="filterClient" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer">
                    <option value="">Wszyscy klienci ({{ uniqueClientsList.length }})</option>
                    <option v-for="cl in uniqueClientsList" :key="cl" :value="cl">{{ cl }}</option>
                  </select>
                </div>

                <div class="grid grid-cols-2 gap-2.5">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miesiąc</label>
                    <select v-model="filterMonth" class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer">
                      <option value="">Wszystkie</option>
                      <option v-for="m in uniqueMonthsList" :key="m" :value="m">{{ m }}</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Etap oferty</label>
                    <select v-model="filterStatusOffer" class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer">
                      <option value="">Wszystkie</option>
                      <option value="PRZYGOTOWANIE">Przygotowanie</option>
                      <option value="OCZEKUJE NA AKCEPTACJE">Wysłana</option>
                      <option value="ZAAKCEPTOWANA">Zaakceptowana</option>
                      <option value="ANULOWANE">Anulowane</option>
                    </select>
                  </div>
                </div>

                <div class="pt-2 border-t border-slate-100 space-y-2">
                  <label class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                    <span class="text-xs font-extrabold text-slate-700">Grupuj wiersze po klientach</span>
                    <input type="checkbox" v-model="groupByClient" @change="persistOffersUiConfig" class="rounded accent-[#58b347]" />
                  </label>

                  <label v-if="activeOfferView === 'offers'" class="flex items-center justify-between p-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                    <span class="text-xs font-bold text-slate-600">Dołącz zamknięte oferty</span>
                    <input type="checkbox" v-model="includeArchived" @change="persistOffersUiConfig" class="rounded accent-[#58b347]" />
                  </label>
                </div>
              </div>
            </div>

            <!-- Popover Kolumny -->
            <div class="relative mr-2">
              <button
                type="button"
                @click.stop="isColDropdownOpen = !isColDropdownOpen; isFilterDropdownOpen = false"
                class="bg-white border border-slate-200 text-slate-600 font-extrabold px-4 py-2.5 rounded-xl text-[13px] hover:bg-slate-50 shadow-sm transition-all flex items-center gap-2 h-[42px] cursor-pointer"
              >
                <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
                <span>Kolumny</span>
              </button>

              <div v-show="isColDropdownOpen" @click.stop class="absolute right-0 top-full mt-2 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl z-[155] p-4 animate-fadeIn">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3 border-b border-slate-100 pb-2 px-2">WIDOCZNE KOLUMNY</p>
                <div class="max-h-72 overflow-y-auto offers-custom-scrollbar pr-1">
                  <div
                    v-for="(col, idx) in columns"
                    :key="col.id"
                    v-show="!col.locked"
                    draggable="true"
                    @dragstart="draggedMenuColIdx = idx"
                    @dragover.prevent
                    @drop="onMenuColDrop(idx)"
                    @click.stop="col.visible = !col.visible; persistOffersUiConfig()"
                    class="flex items-center gap-3 w-full cursor-pointer px-3 py-2.5 rounded-lg transition-all mb-1"
                    :class="col.visible ? 'bg-[#f0f7f1] text-[#58b347]' : 'bg-transparent text-slate-500 hover:bg-slate-50'"
                  >
                    <div class="w-1.5 h-6 rounded-full shrink-0 transition-all" :class="col.visible ? 'bg-[#58b347]' : 'bg-transparent'"></div>
                    <span class="text-[11px] font-black uppercase tracking-widest flex-1 truncate">{{ col.label }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Szybkie zlecenie -->
            <button
              v-if="auth.offerPermissions.canCreate"
              type="button"
              @click.stop="openDraftModal()"
              class="bg-white border border-slate-200 hover:border-[#58b347] text-slate-700 hover:text-[#58b347] font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
            >
              <svg class="w-4 h-4 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Szybkie zlecenie</span>
            </button>

            <!-- Nowa Oferta PDF -->
            <button
              v-if="auth.offerPermissions.canGeneratePdf"
              type="button"
              @click.stop="openCreatorModal(null, false)"
              class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Nowa Oferta PDF</span>
            </button>
          </template>

          <!-- AKCJE DLA WIDOKU CENNIKA I CZĘŚCI -->
          <template v-else>
            <div class="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 h-[42px] mr-2">
              <button
                type="button"
                @click="catalogSourceTab = 'OFFER_CATALOG'"
                class="px-3.5 h-full rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                :class="catalogSourceTab === 'OFFER_CATALOG' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'"
              >
                Cennik ({{ (store.catalog || []).length }})
              </button>
              <button
                type="button"
                @click="catalogSourceTab = 'WAREHOUSE'"
                class="px-3.5 h-full rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                :class="catalogSourceTab === 'WAREHOUSE' ? 'bg-white text-slate-800 shadow-2xs' : 'text-slate-500 hover:text-slate-700'"
              >
                Magazyn SKU ({{ (store.warehouseParts || []).length }})
              </button>
            </div>

            <button
              v-if="auth.offerPermissions.canEditCatalog && catalogSourceTab === 'OFFER_CATALOG'"
              type="button"
              @click.stop="showAddCatalogBar = !showAddCatalogBar"
              class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Nowa pozycja cennika</span>
            </button>
          </template>
        </template>
      </UniversalSearch>

      <!-- Rozwijany pasek dodawania nowej pozycji do cennika -->
      <div v-if="activeOfferView === 'catalog' && showAddCatalogBar && auth.offerPermissions.canEditCatalog" class="px-6 pt-3">
        <form
          @submit.prevent="submitNewCatalogItem"
          class="bg-white rounded-2xl border border-[#58b347]/40 p-4 shadow-sm flex items-center gap-3 flex-wrap animate-fadeIn"
        >
          <select v-model="newCatalogItem.item_type" class="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-700">
            <option value="SERVICE">Typ: Usługa serwisowa</option>
            <option value="PART">Typ: Część zamienna</option>
          </select>
          <input v-model="newCatalogItem.code" type="text" placeholder="Kod / Indeks SKU" class="h-10 w-36 px-3.5 rounded-xl border border-slate-200 text-xs font-bold font-mono focus:outline-none focus:border-[#58b347]" />
          <input v-model="newCatalogItem.name" type="text" required placeholder="Pełna nazwa usługi lub części..." class="h-10 flex-1 min-w-[220px] px-3.5 rounded-xl border border-slate-200 text-xs font-bold focus:outline-none focus:border-[#58b347]" />
          <input v-model.number="newCatalogItem.unit_price_pln" type="number" step="0.01" min="0" required placeholder="Cena netto PLN" class="h-10 w-36 px-3.5 rounded-xl border border-slate-200 text-xs font-bold font-mono text-right focus:outline-none focus:border-[#58b347]" />
          <button type="button" @click="showAddCatalogBar = false" class="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-500 hover:bg-slate-50 cursor-pointer">Anuluj</button>
          <button type="submit" class="h-10 px-5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider cursor-pointer">Zapisz w cenniku</button>
        </form>
      </div>

      <!-- KOMUNIKAT BŁĘDU -->
      <div v-if="store.error" class="mx-6 mt-4 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex justify-between items-center">
        <span>Błąd połączenia z bazą ofert: {{ store.error }}</span>
        <button type="button" @click="store.error = ''" class="text-red-500 hover:text-red-800 font-black cursor-pointer">✕</button>
      </div>

      <!-- ================================================================ -->
      <!-- 3. 4 KARTY PODSUMOWANIA FINANSOWEGO (W STYLU ROZLICZEŃ EKOEN)    -->
      <!-- ================================================================ -->
      <div v-if="activeOfferView !== 'catalog' && (!store.isLoading || store.offers.length > 0)" class="px-6 pt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div
          @click="switchOfferView(activeOfferView === 'archive' ? 'offers' : 'archive')"
          class="bg-white rounded-2xl border border-slate-200/80 hover:border-slate-300 p-4 shadow-sm transition-all flex items-center justify-between gap-3 cursor-pointer"
        >
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Rozliczone / Do FV</div>
            <div class="text-2xl font-black tracking-tight text-slate-800 mt-1">{{ formatMoney(store.kpiStats.billedSum) }}</div>
            <div class="text-[10px] font-bold text-slate-400 mt-1">Zamknięte i przekazane netto</div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-[#58b347]/10 text-[#58b347] border border-[#58b347]/20 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Zaakceptowane (W toku)</div>
            <div class="text-2xl font-black tracking-tight text-slate-800 mt-1">{{ formatMoney(store.kpiStats.acceptedSum) }}</div>
            <div class="text-[10px] font-bold text-slate-400 mt-1">Portfel aktywnych zleceń</div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          </div>
        </div>

        <div
          @click="groupByClient = !groupByClient; persistOffersUiConfig()"
          class="bg-white rounded-2xl border p-4 shadow-sm transition-all flex items-center justify-between gap-3 cursor-pointer"
          :class="groupByClient ? 'border-violet-400 ring-1 ring-violet-200' : 'border-slate-200/80 hover:border-slate-300'"
        >
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Pula Faktur Zbiorczych</div>
            <div class="text-2xl font-black tracking-tight text-slate-800 mt-1">{{ formatMoney(financialOverview.collectiveNetto) }}</div>
            <div class="text-[10px] font-bold text-violet-600 mt-1">
              {{ store.kpiStats.collectiveCount }} poz. • {{ groupByClient ? 'Grupowanie WŁ.' : 'Kliknij, aby grupować' }}
            </div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-violet-50 text-violet-600 border border-violet-100 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
          </div>
        </div>

        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex items-center justify-between gap-3">
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-[#58b347]">Wartość widoku netto</div>
            <div class="text-2xl font-black tracking-tight text-[#58b347] mt-1">{{ formatMoney(financialOverview.visibleNetto) }}</div>
            <div class="text-[10px] font-bold text-slate-400 mt-1">Brutto (23%): {{ formatMoney(financialOverview.visibleNetto * 1.23) }}</div>
          </div>
          <div class="w-11 h-11 rounded-xl bg-[#58b347] text-white border border-[#58b347] shadow-sm shadow-[#58b347]/25 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
          </div>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- 4. GŁÓWNA KARTA TABELI OFERT / CENNIKA                           -->
      <!-- ================================================================ -->
      <div class="px-6 pt-4 pb-8 flex-1 flex flex-col relative shrink-0 w-full min-w-0">
        <div v-if="store.isLoading && (!store.offers || store.offers.length === 0)" class="flex-1 flex flex-col gap-3 w-full">
          <SkeletonCard v-for="n in 5" :key="n" />
        </div>

        <OffersList
          v-else
          :mode="activeOfferView"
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
          @copy="copyToClipboard"
          @mark-group-collective="markGroupAsCollective"
          @send-to-tickets="promptSendToTickets"
          @open-creator="({ offer, isCopy }) => openCreatorModal(offer, isCopy)"
          @open-merge="openMergeModal"
          @open-case-folder="openCaseFolderModal"
          @update-catalog-row="({ item, patch }) => onUpdateCatalogRow(item, patch)"
          @delete-catalog-item="promptDeleteCatalogItem"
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

    <!-- MODALE UNIWERSALNE (Własne zakładki KPI + Potwierdzenia) -->
    <UniversalTabModal
      :show="showTabModal"
      :isEditing="!!editingTabId"
      :form="modalForm"
      :searchQueries="searchQueriesModal"
      @close="showTabModal = false"
      @save="saveCustomTab"
    />

    <ConfirmModal
      :show="confirmModal.show"
      :message="confirmModal.message"
      @cancel="confirmModal.show = false"
      @confirm="executeConfirm"
    />

    <!-- MODALE OPERACYJNE OFERT -->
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

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import SkeletonCard from '../../common/SkeletonCard.vue'
import OffersList from './OffersList.vue'
import OfferCreatorModal from '../../modals/OfferCreatorModal.vue'
import OffersActionModals from '../../modals/OffersActionModals.vue'

const getDefaultOfferKpiTabs = () => [
  {
    id: 'ALL',
    name: 'WSZYSTKIE OFERTY',
    filter: 'ALL',
    color: '#58b347',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>`
  },
  {
    id: 'DRAFTS',
    name: 'DO WYCENY / SZKICE',
    filter: 'DRAFTS',
    color: '#f59e0b',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`
  },
  {
    id: 'UNSCHEDULED',
    name: 'BEZ WIZYTY W GRAFIKU',
    filter: 'UNSCHEDULED',
    color: '#0284c7',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`
  },
  {
    id: 'READY_TO_BILL',
    name: 'GOTOWE DO FV',
    filter: 'READY_TO_BILL',
    color: '#0d9488',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`
  },
  {
    id: 'MISSING_REPORT',
    name: 'BRAK RAPORTU!',
    filter: 'MISSING_REPORT',
    color: '#ef4444',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
  },
  {
    id: 'COLLECTIVE',
    name: 'FAKTURY ZBIORCZE',
    filter: 'COLLECTIVE',
    color: '#7c3aed',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`
  },
  {
    id: 'FLAGGED',
    name: 'WYMAGAJĄ UWAGI',
    filter: 'FLAGGED',
    color: '#e11d48',
    icon: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`
  }
]

const store = useOffersStore()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()

const activeOfferView = ref('offers') // 'offers' | 'archive' | 'catalog'
const kpiTabs = ref(getDefaultOfferKpiTabs())
const activeKpiTabs = ref(['ALL'])
const searchQueriesMain = ref([{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }])

const visibleKpiTabs = computed(() =>
  activeOfferView.value === 'catalog' ? [] : kpiTabs.value
)

// Filtry dodatkowe, sortowanie i paginacja
const filterClient = ref('')
const filterMonth = ref('')
const filterStatusOffer = ref('')
const includeArchived = ref(false)
const groupByClient = ref(false)
const highlightedOfferId = ref('')
const currentPage = ref(1)
const ITEMS_PER_PAGE = 80
const currentSort = ref({ col: '', dir: 'desc' })

const isFilterDropdownOpen = ref(false)
const isColDropdownOpen = ref(false)
const draggedMenuColIdx = ref(null)
const draggedHeaderIdx = ref(null)
const isInlineEditing = ref(false)

// Modale Uniwersalne
const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: '#58b347', iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'om_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

// Cennik
const catalogSourceTab = ref('OFFER_CATALOG')
const showAddCatalogBar = ref(false)
const newCatalogItem = ref({ item_type: 'SERVICE', code: '', name: '', unit_price_pln: 0 })

// Modale Ofert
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

const closeAllDropdowns = () => {
  isColDropdownOpen.value = false
  isFilterDropdownOpen.value = false
}

const hasActiveExtraFilters = computed(() =>
  Boolean(filterClient.value || filterMonth.value || filterStatusOffer.value || groupByClient.value || includeArchived.value)
)

const resetExtraFilters = () => {
  filterClient.value = ''
  filterMonth.value = ''
  filterStatusOffer.value = ''
  groupByClient.value = false
  includeArchived.value = false
  persistOffersUiConfig()
}

// Kolumny z elastycznymi polami 'auto'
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

const formatMoney = (val) => {
  const num = Number(val) || 0
  return num.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'
}

// --- DWUKIERUNKOWA SYNCHRONIZACJA Z BOCZNYM MENU SIDEBAR.VUE ---
let isSyncingSidebar = false

const syncToSidebarState = () => {
  if (isSyncingSidebar) return
  isSyncingSidebar = true
  if (activeOfferView.value === 'catalog') settingsStore.setOffersTab('CATALOG')
  else if (activeOfferView.value === 'archive') settingsStore.setOffersTab('ARCHIVE')
  else if (activeKpiTabs.value.length === 1 && activeKpiTabs.value[0] !== 'ALL') {
    settingsStore.setOffersTab(activeKpiTabs.value[0])
  } else {
    settingsStore.setOffersTab('ACTIVE')
  }
  setTimeout(() => { isSyncingSidebar = false }, 0)
}

watch(
  () => settingsStore.offersActiveTab,
  (sidebarTab) => {
    if (isSyncingSidebar || !sidebarTab) return
    isSyncingSidebar = true
    currentPage.value = 1

    if (sidebarTab === 'CATALOG') {
      activeOfferView.value = 'catalog'
    } else if (sidebarTab === 'ARCHIVE') {
      activeOfferView.value = 'archive'
      activeKpiTabs.value = ['ALL']
    } else if (sidebarTab === 'ACTIVE') {
      activeOfferView.value = 'offers'
      activeKpiTabs.value = ['ALL']
    } else {
      activeOfferView.value = 'offers'
      activeKpiTabs.value = [sidebarTab]
      if (sidebarTab === 'COLLECTIVE') groupByClient.value = true
    }

    persistOffersUiConfig()
    setTimeout(() => { isSyncingSidebar = false }, 0)
  }
)

const switchOfferView = (nextView) => {
  activeOfferView.value = nextView
  currentPage.value = 1
  if (nextView === 'archive') activeKpiTabs.value = ['ALL']
  syncToSidebarState()
  persistOffersUiConfig()
}

// --- LOGIKA WYSZUKIWANIA I EWALUACJI KAFELKÓW KPI ---
const checkOfferSearch = (o, rawQuery) => {
  const raw = String(rawQuery || '').trim()
  if (!raw) return true
  const low = raw.toLowerCase()

  if (low.startsWith('klient:')) return String(o.client_name || '').toLowerCase().includes(low.slice(7).trim())
  if (low.startsWith('qp:')) return String(o.station_qp || '').toLowerCase().includes(low.slice(3).trim())
  if (low.startsWith('status:')) {
    const stNeedle = low.slice(7).trim()
    return `${o.status_offer || ''} ${o.status_exec || ''} ${o.status_billing || ''}`.toLowerCase().includes(stNeedle)
  }
  if (low.startsWith('miesiąc:') || low.startsWith('miesiac:')) {
    return String(o.monthKey || o.offer_date || '').toLowerCase().includes(low.split(':')[1].trim())
  }

  const hay = [
    o.offer_number, o.client_name, o.client_nip, o.station_qp,
    o.station_location, o.ticket_ids, o.eep_order, o.project_name,
    o.description, o.internal_notes, o.author, o.requested_by,
    o.status_offer, o.status_exec, o.status_billing
  ].filter(Boolean).join(' | ').toLowerCase()

  return hay.includes(low)
}

const evaluateQueryRows = (item, queries, matcherFn) => {
  const valid = (queries || []).filter(q => String(q.text || '').trim() !== '')
  if (valid.length === 0) return true

  let match = matcherFn(item, valid[0].text)
  if (valid[0].logic === 'NOT') match = !match
  for (let i = 1; i < valid.length; i++) {
    const cMet = matcherFn(item, valid[i].text)
    if (valid[i].logic === 'AND') match = match && cMet
    else if (valid[i].logic === 'OR') match = match || cMet
    else if (valid[i].logic === 'NOT') match = match && !cMet
  }
  return match
}

const evaluateOfferKpiTab = (o, tab) => {
  if (!tab || tab.filter === 'ALL') return true
  const hasRep = Boolean(o.hasReport || (o.visitReports && o.visitReports.length > 0))

  if (tab.filter === 'DRAFTS') {
    return (!o.offer_number || o.offer_number === '-' || o.status_offer === 'PRZYGOTOWANIE') && o.status_offer !== 'ANULOWANE'
  }
  if (tab.filter === 'UNSCHEDULED') {
    return o.status_offer !== 'ANULOWANE' && o.status_exec !== 'ZREALIZOWANO' && (!o.scheduledVisits || o.scheduledVisits.length === 0)
  }
  if (tab.filter === 'READY_TO_BILL') {
    return o.status_offer !== 'ANULOWANE' && o.status_billing === 'NIEROZLICZONE' && hasRep
  }
  if (tab.filter === 'MISSING_REPORT') {
    return o.status_offer !== 'ANULOWANE' && o.status_exec === 'ZREALIZOWANO' && !hasRep
  }
  if (tab.filter === 'COLLECTIVE') {
    return o.status_offer !== 'ANULOWANE' && Boolean(o.is_collective)
  }
  if (tab.filter === 'FLAGGED') {
    return Boolean(o.is_flagged)
  }
  if (tab.filter === 'CUSTOM' && tab.customQueries) {
    return evaluateQueryRows(o, tab.customQueries, checkOfferSearch)
  }
  return true
}

const baseOffersPool = computed(() => {
  const all = store.offers || []
  if (activeOfferView.value === 'archive') {
    return all.filter(o => store.isOfferArchived(o))
  }
  return all.filter(o => includeArchived.value ? true : !store.isOfferArchived(o))
})

const searchAndDropdownFilteredPool = computed(() => {
  return baseOffersPool.value.filter(o => {
    if (filterClient.value && o.client_name !== filterClient.value) return false
    if (filterMonth.value && o.monthKey !== filterMonth.value) return false
    if (filterStatusOffer.value && o.status_offer !== filterStatusOffer.value) return false
    return evaluateQueryRows(o, searchQueriesMain.value, checkOfferSearch)
  })
})

const tabCounts = computed(() => {
  const counts = {}
  const pool = searchAndDropdownFilteredPool.value
  kpiTabs.value.forEach(tab => {
    counts[tab.id] = pool.filter(o => evaluateOfferKpiTab(o, tab)).length
  })
  return counts
})

const filteredOffers = computed(() => {
  let list = searchAndDropdownFilteredPool.value

  if (!activeKpiTabs.value.includes('ALL')) {
    const selectedTabObjs = activeKpiTabs.value
      .map(id => kpiTabs.value.find(t => t.id === id))
      .filter(Boolean)
    if (selectedTabObjs.length > 0) {
      list = list.filter(o => selectedTabObjs.every(tab => evaluateOfferKpiTab(o, tab)))
    }
  }

  if (currentSort.value.col) {
    const col = currentSort.value.col
    const mul = currentSort.value.dir === 'asc' ? 1 : -1
    list = [...list].sort((a, b) => {
      if (col === 'amount') return ((Number(a.total_netto) || 0) - (Number(b.total_netto) || 0)) * mul
      const vA = col === 'client' ? (a.client_name || '') : (col === 'station' ? (a.station_qp || '') : (col === 'stages' ? (a.status_offer || '') : (a.offer_date || a.offer_number || '')))
      const vB = col === 'client' ? (b.client_name || '') : (col === 'station' ? (b.station_qp || '') : (col === 'stages' ? (b.status_offer || '') : (b.offer_date || b.offer_number || '')))
      return String(vA).localeCompare(String(vB), 'pl', { numeric: true }) * mul
    })
  }

  return list
})

const financialOverview = computed(() => {
  const visibleNetto = filteredOffers.value.reduce((sum, o) =>
    o.status_offer !== 'ANULOWANE' ? sum + (Number(o.total_netto) || 0) : sum, 0
  )
  const collectiveNetto = (store.offers || []).reduce((sum, o) =>
    (o.is_collective && o.status_offer !== 'ANULOWANE' && o.status_billing !== 'ROZLICZONE')
      ? sum + (Number(o.total_netto) || 0)
      : sum,
    0
  )
  return { visibleNetto, collectiveNetto }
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

// Cennik filtrowany przez UniversalSearch
const filteredCatalog = computed(() =>
  (store.catalog || []).filter(it =>
    evaluateQueryRows(it, searchQueriesMain.value, (row, q) =>
      `${row.code || ''} ${row.name || ''} ${row.item_type || ''}`.toLowerCase().includes(String(q || '').toLowerCase().trim())
    )
  )
)

const filteredWarehouseParts = computed(() =>
  (store.warehouseParts || []).filter(wp =>
    evaluateQueryRows(wp, searchQueriesMain.value, (row, q) =>
      `${row.code || ''} ${row.name || ''} ${row.category || ''}`.toLowerCase().includes(String(q || '').toLowerCase().trim())
    )
  )
)

const handleMainScroll = (e) => {
  if (activeOfferView.value === 'catalog' || groupByClient.value) return
  const t = e.target
  if (t.scrollTop + t.clientHeight >= t.scrollHeight - 200) {
    if (filteredOffers.value.length > currentPage.value * ITEMS_PER_PAGE) currentPage.value++
  }
}

// --- ZARZĄDZANIE KAFELKAMI KPI ORAZ CHMURĄ (sys_users) ---
const setActiveKpiTab = (tabId) => {
  let current = [...activeKpiTabs.value]
  if (tabId === 'ALL') {
    current = ['ALL']
  } else {
    current = current.filter(id => id !== 'ALL')
    if (current.includes(tabId)) {
      current = current.filter(id => id !== tabId)
      if (current.length === 0) current = ['ALL']
    } else {
      current.push(tabId)
    }
  }
  activeKpiTabs.value = current
  if (current.includes('COLLECTIVE')) groupByClient.value = true
  currentPage.value = 1
  syncToSidebarState()
  persistOffersUiConfig()
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: '', color: '#58b347', iconPreviewBase64: '', selectedIconName: '' }
  searchQueriesModal.value = [{ id: 'om_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editCustomTab = (tab) => {
  if (tab.filter !== 'CUSTOM') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: '' }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'om_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const confirmDeleteCustomTab = (id) => {
  confirmModal.value = {
    show: true,
    message: 'Usunąć ten własny filtr (zakładkę KPI)?',
    onConfirm: () => {
      kpiTabs.value = kpiTabs.value.filter(t => t.id !== id)
      activeKpiTabs.value = activeKpiTabs.value.filter(tid => tid !== id)
      if (activeKpiTabs.value.length === 0) activeKpiTabs.value = ['ALL']
      syncToSidebarState()
      persistOffersUiConfig()
    }
  }
}

const saveCustomTab = ({ form, queries }) => {
  const validQ = queries.filter(q => q.text.trim() !== '')
  if (editingTabId.value) {
    const tab = kpiTabs.value.find(t => t.id === editingTabId.value)
    if (tab) {
      tab.name = form.name.toUpperCase()
      tab.color = form.color
      tab.icon = form.iconPreviewBase64
      tab.customQueries = JSON.parse(JSON.stringify(validQ))
    }
  } else {
    const newTab = {
      id: 'CUSTOM_' + Date.now(),
      name: form.name.toUpperCase(),
      filter: 'CUSTOM',
      color: form.color || '#58b347',
      icon: form.iconPreviewBase64,
      customQueries: JSON.parse(JSON.stringify(validQ))
    }
    kpiTabs.value.push(newTab)
    activeKpiTabs.value = [newTab.id]
  }
  showTabModal.value = false
  persistOffersUiConfig()
}

const handleReorderTabs = ({ sourceId, targetId }) => {
  const tabs = [...kpiTabs.value]
  const srcIdx = tabs.findIndex(t => t.id === sourceId)
  const tgtIdx = tabs.findIndex(t => t.id === targetId)
  if (srcIdx !== -1 && tgtIdx !== -1) {
    const [moved] = tabs.splice(srcIdx, 1)
    tabs.splice(tgtIdx, 0, moved)
    kpiTabs.value = tabs
    persistOffersUiConfig()
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const DEFAULT_OFFERS_COLS = JSON.parse(JSON.stringify(columns.value))

const loadOffersUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('EKOEN_OFFERS_UI')) || {}
    if (saved.active_view && ['offers', 'archive', 'catalog'].includes(saved.active_view)) {
      activeOfferView.value = saved.active_view
    }
    if (Array.isArray(saved.active_kpi_tabs) && saved.active_kpi_tabs.length > 0) {
      activeKpiTabs.value = saved.active_kpi_tabs
    }
    if (Array.isArray(saved.kpi_tabs) && saved.kpi_tabs.length > 0) {
      const defs = getDefaultOfferKpiTabs()
      const mergedTabs = saved.kpi_tabs.map(st => {
        const eq = defs.find(d => d.id === st.id)
        return eq ? { ...st, filter: eq.filter, icon: eq.icon } : st
      })
      defs.forEach(d => {
        if (!mergedTabs.some(m => m.id === d.id)) mergedTabs.push(d)
      })
      kpiTabs.value = mergedTabs
    }
    if (saved.group_by_client !== undefined) groupByClient.value = Boolean(saved.group_by_client)
    if (saved.include_archived !== undefined) includeArchived.value = Boolean(saved.include_archived)
    if (saved.sort_offers && saved.sort_offers.col !== undefined) currentSort.value = saved.sort_offers

    if (Array.isArray(saved.cols_offers) && saved.cols_offers.length > 0) {
      const mergedCols = saved.cols_offers
        .map(sc => {
          const def = DEFAULT_OFFERS_COLS.find(d => d.id === sc.id)
          return def ? { ...def, visible: sc.visible !== undefined ? sc.visible : def.visible } : null
        })
        .filter(Boolean)
      DEFAULT_OFFERS_COLS.forEach(def => {
        if (!mergedCols.some(m => m.id === def.id)) mergedCols.push({ ...def })
      })
      columns.value = mergedCols
    }
    syncToSidebarState()
  } catch (_) {}
}

const persistOffersUiConfig = () => {
  try {
    const payload = {
      active_view: activeOfferView.value,
      active_kpi_tabs: activeKpiTabs.value,
      kpi_tabs: kpiTabs.value,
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

watch(() => settingsStore.cloudSyncVersion, () => {
  loadOffersUiConfig()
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
  activeOfferView.value = 'offers'
  activeKpiTabs.value = ['DRAFTS']
  syncToSidebarState()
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
  activeOfferView.value = 'offers'
  activeKpiTabs.value = ['ALL']
  syncToSidebarState()
  showToast('Zapisano ofertę PDF!')
  if (res && res.id) {
    highlightedOfferId.value = res.id
    setTimeout(() => { highlightedOfferId.value = '' }, 4000)
  }
}

const promptSendToTickets = (offer) => {
  const label = offer.offer_number && offer.offer_number !== '-' ? offer.offer_number : (offer.client_name || offer.id)
  confirmModal.value = {
    show: true,
    message: `Utworzyć zgłoszenie realizacyjne (EE_XXX) w Zgłoszeniach i Backlogu Harmonogramu dla "${label}"?`,
    onConfirm: async () => {
      sendingTicketOfferId.value = offer.id
      try {
        const res = await store.sendOfferToTickets(offer.id)
        if (res && res.success) {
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
  }
}

const submitNewCatalogItem = async () => {
  if (!newCatalogItem.value.name.trim()) return
  const res = await store.saveCatalogItem({ ...newCatalogItem.value })
  if (res && res.success) {
    newCatalogItem.value = { item_type: 'SERVICE', code: '', name: '', unit_price_pln: 0 }
    showAddCatalogBar.value = false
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

const promptDeleteCatalogItem = (item) => {
  confirmModal.value = {
    show: true,
    message: `Usunąć pozycję "${item.name}" z cennika ofertowego?`,
    onConfirm: async () => {
      const res = await store.deleteCatalogItem(item.id)
      if (res?.success) showToast('Usunięto pozycję z cennika')
      else alert(res?.error || 'Nie udało się usunąć pozycji.')
    }
  }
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

const consumePendingNavigation = () => {
  if (store.pendingOpenOfferId) {
    const target = (store.offers || []).find(o => o.id === store.pendingOpenOfferId)
    if (target) {
      searchQueriesMain.value = [{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }]
      resetExtraFilters()
      activeOfferView.value = store.isOfferArchived(target) ? 'archive' : 'offers'
      activeKpiTabs.value = ['ALL']
      syncToSidebarState()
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

  silentOffersTimer = setInterval(() => {
    const busy =
      showCreatorModal.value ||
      showDraftModal.value ||
      showMergeModal.value ||
      showCaseFolderModal.value ||
      showTabModal.value ||
      confirmModal.value.show ||
      isColDropdownOpen.value ||
      isFilterDropdownOpen.value ||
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

<style scoped>
.offers-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.offers-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.offers-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.offers-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>