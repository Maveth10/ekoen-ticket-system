<template>
  <div
    :style="accentCssVars"
    class="flex flex-col w-full h-full relative z-10 overflow-hidden transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllDropdowns"
  >
    <!-- =================================================================== -->
    <!-- GŁÓWNY OBSZAR PRZEWIJANY                                            -->
    <!-- =================================================================== -->
    <div
      class="flex-1 min-h-0 w-full overflow-y-auto overflow-x-hidden offers-custom-scrollbar flex flex-col pb-8 lg:pb-14"
      @scroll="handleMainScroll"
    >
      <!-- ================================================================ -->
      <!-- A. MOBILNY NAGŁÓWEK Z PIGUŁKAMI KPI (< 1024px — JAK W POZOSTAŁYCH PANELACH) -->
      <!-- ================================================================ -->
      <div
        class="lg:hidden sticky top-0 z-30 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 shrink-0 transition-colors"
        :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
      >
        <!-- Wiersz 1: Tytuł + Licznik + Przełącznik trybu + Akcje tworzenia -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
              Oferty <span class="text-[var(--acc)]">CPQ</span>
            </h1>
            <span
              class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
            >
              <template v-if="activeOfferView !== 'catalog'">{{ filteredOffers.length }}/{{ baseOffersPool.length }}</template>
              <template v-else>{{ catalogSourceTab === 'OFFER_CATALOG' ? filteredCatalog.length : filteredWarehouseParts.length }}</template>
            </span>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <template v-if="activeOfferView !== 'catalog'">
              <button
                v-if="auth.offerPermissions.canCreate"
                type="button"
                @click.stop="openDraftModal()"
                class="h-8 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                <span>Szkic</span>
              </button>

              <button
                v-if="auth.offerPermissions.canEdit || auth.offerPermissions.canGeneratePdf"
                type="button"
                @click.stop="triggerQuickAddOfferPdf"
                class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-[var(--acc-border)] text-[var(--acc)]' : 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'"
                title="Wgraj gotowy plik PDF oferty z dysku (0 ms)"
              >
                <span>+ PDF</span>
              </button>

              <button
                v-if="auth.offerPermissions.canGeneratePdf"
                type="button"
                @click.stop="openCreatorModal({ offer: null, isCopy: false })"
                class="h-8 px-3 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1 shadow-sm active:scale-95 cursor-pointer"
              >
                <span>+ Oferta</span>
              </button>
            </template>

            <template v-else>
              <div
                class="flex p-0.5 rounded-xl border"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
              >
                <button
                  type="button"
                  @click="catalogSourceTab = 'OFFER_CATALOG'"
                  class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase cursor-pointer"
                  :class="catalogSourceTab === 'OFFER_CATALOG' ? 'bg-[var(--acc)] text-white' : 'text-slate-400'"
                >
                  Cennik
                </button>
                <button
                  type="button"
                  @click="catalogSourceTab = 'WAREHOUSE'"
                  class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase cursor-pointer"
                  :class="catalogSourceTab === 'WAREHOUSE' ? 'bg-[var(--acc)] text-white' : 'text-slate-400'"
                >
                  SKU
                </button>
              </div>
              <button
                v-if="auth.offerPermissions.canEditCatalog && catalogSourceTab === 'OFFER_CATALOG'"
                type="button"
                @click.stop="showAddCatalogBar = !showAddCatalogBar"
                class="h-8 px-2.5 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase cursor-pointer"
              >
                + Pozycja
              </button>
            </template>
          </div>
        </div>

        <!-- Wiersz 2: Mobilna szukajka + Filtry + Wersje -->
        <div class="flex items-center gap-1.5">
          <div
            class="relative flex-1 min-w-0 flex items-center rounded-xl border h-9 transition-colors focus-within:border-[var(--acc)]"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
          >
            <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              v-model="mobileSearchText"
              type="search"
              inputmode="search"
              :placeholder="activeOfferView === 'catalog' ? 'Szukaj SKU lub usługi...' : 'Szukaj OES, QP, klienta...'"
              class="w-full h-full pl-2 pr-7 bg-transparent border-none text-xs font-bold focus:outline-none"
              :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
            />
            <button
              v-if="mobileSearchText"
              type="button"
              @click="clearMobileSearch"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 text-xs font-black cursor-pointer"
            >✕</button>
          </div>

          <button
            v-if="activeOfferView !== 'catalog'"
            type="button"
            @click.stop="isFilterDropdownOpen = !isFilterDropdownOpen"
            class="h-9 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 cursor-pointer"
            :class="hasActiveExtraFilters
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs')"
          >
            <span>Filtry</span>
            <span v-if="hasActiveExtraFilters" @click.stop="resetExtraFilters" class="ml-0.5">✕</span>
          </button>

          <button
            v-if="activeOfferView !== 'catalog' && versionedVisibleOfferIds.length > 0"
            type="button"
            @click.stop="toggleExpandAllVersions"
            class="h-9 px-2.5 rounded-xl border text-[10.5px] font-black uppercase shrink-0 cursor-pointer"
            :class="areAllVersionedExpanded
              ? 'bg-emerald-600 text-white border-emerald-500'
              : (isDark ? 'bg-slate-900 border-slate-800 text-emerald-400' : 'bg-white border-slate-200 text-emerald-700 shadow-2xs')"
          >
            v({{ versionedVisibleOfferIds.length }})
          </button>
        </div>

        <!-- Wiersz 3: Przewijalne pigułki finansowe KPI (zastępują duże kafle na telefonie) -->
        <div v-if="activeOfferView !== 'catalog'" class="flex items-center gap-1.5 overflow-x-auto offers-no-scrollbar pb-0.5 -mx-1 px-1">
          <button
            v-for="tab in visibleKpiTabs"
            :key="'mkpi_' + tab.id"
            type="button"
            @click="setActiveKpiTab(tab.id)"
            class="h-8 px-3 rounded-xl border text-[10.5px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="activeKpiTabs.includes(tab.id)
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
          >
            <span>{{ tab.name }}:</span>
            <span class="font-mono font-black">{{ tabCounts[tab.id] }}</span>
          </button>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- B. DESKTOPOWY NAGŁÓWEK: UNIVERSALKPI (1 RZĄD) + UNIVERSALSEARCH  -->
      <!-- ================================================================ -->
      <div class="hidden lg:block shrink-0 offers-desktop-header">
        <UniversalKpi
          title="Oferty i Wyceny (CPQ)"
          :subtitle="desktopHeaderSubtitle"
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

        <UniversalSearch
          :queries="searchQueriesMain"
          :placeholder="activeOfferView === 'catalog'
            ? 'Szukaj pozycji po kodzie SKU, nazwie usługi lub kategorii...'
            : 'Szukaj numeru OES, stacji QP, lokalizacji, klienta, NIP lub #zlecenia...'"
          @add-row="searchQueriesMain.push({ id: 'oq_' + Date.now(), logic: 'AND', text: '' })"
          @remove-row="(id) => searchQueriesMain = searchQueriesMain.filter(q => q.id !== id)"
        >
          <template #actions>
            <!-- Plakietka aktywnej kolejki wybranej z lewego Sidebara -->
            <button
              v-if="activeOfferView === 'offers' && sidebarQueueFilter !== 'ACTIVE'"
              type="button"
              @click.stop="selectOfferNavTab('ACTIVE')"
              class="bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] font-black px-3.5 rounded-xl text-xs uppercase tracking-wider h-[42px] mr-2 flex items-center gap-2 cursor-pointer whitespace-nowrap shadow-2xs"
              title="Wyczyść filtr kolejki bocznej i pokaż wszystkie aktywne oferty"
            >
              <span>Kolejka: {{ activeSectionMeta.label }} ({{ activeSectionMeta.count }})</span>
              <span class="text-[11px] opacity-80">✕</span>
            </button>

            <button
              v-if="activeOfferView !== 'catalog' && versionedVisibleOfferIds.length > 0"
              type="button"
              @click.stop="toggleExpandAllVersions"
              class="border hover:border-emerald-500 hover:text-emerald-500 font-extrabold px-3.5 rounded-xl text-xs h-[42px] mr-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              :class="areAllVersionedExpanded
                ? 'bg-emerald-600 text-white border-emerald-500'
                : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
            >
              {{ areAllVersionedExpanded ? 'Zwiń wersje' : `Wersje (${versionedVisibleOfferIds.length})` }}
            </button>

            <div
              class="border rounded-xl px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2 whitespace-nowrap"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
            >
              <span v-if="store.isSyncingBackground" class="w-2 h-2 rounded-full bg-[var(--acc)] animate-ping shrink-0"></span>
              <svg v-else class="w-4 h-4 text-slate-400 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>WIDOCZNYCH:</span>
              <span class="text-[var(--acc)] font-black text-sm ml-0.5">
                <template v-if="activeOfferView !== 'catalog'">{{ filteredOffers.length }} / {{ baseOffersPool.length }}</template>
                <template v-else>{{ catalogSourceTab === 'OFFER_CATALOG' ? filteredCatalog.length : filteredWarehouseParts.length }}</template>
              </span>
            </div>

            <template v-if="activeOfferView !== 'catalog'">
              <button
                type="button"
                @click.stop="isFilterDropdownOpen = !isFilterDropdownOpen; isColDropdownOpen = false"
                class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
                :class="hasActiveExtraFilters
                  ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
                  : (isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')"
              >
                <svg class="w-4 h-4 shrink-0" width="16" height="16" :class="hasActiveExtraFilters ? 'text-[var(--acc)]' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                <span>Filtry</span>
                <span
                  v-if="hasActiveExtraFilters"
                  @click.stop="resetExtraFilters"
                  class="ml-0.5 w-4 h-4 rounded-full hover:bg-black/10 flex items-center justify-center text-[10px] leading-none"
                  title="Wyczyść filtry dodatkowe"
                >✕</span>
              </button>

              <!-- Popover Kolumny -->
              <div class="relative mr-2">
                <button
                  type="button"
                  @click.stop="isColDropdownOpen = !isColDropdownOpen; isFilterDropdownOpen = false"
                  class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-colors flex items-center gap-2 h-[42px] cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
                >
                  <svg class="w-4 h-4 text-slate-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
                  <span>Kolumny</span>
                </button>

                <div
                  v-if="isColDropdownOpen"
                  @click.stop
                  class="absolute right-0 top-full mt-2 w-60 border rounded-2xl shadow-xl z-[155] p-4 animate-fadeIn"
                  :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                >
                  <p
                    class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3 border-b pb-2 px-2"
                    :class="isDark ? 'border-slate-800' : 'border-slate-100'"
                  >
                    WIDOCZNE KOLUMNY
                  </p>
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
                      :class="col.visible
                        ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                        : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-50')"
                    >
                      <div class="w-1.5 h-6 rounded-full shrink-0 transition-all" :class="col.visible ? 'bg-[var(--acc)]' : 'bg-transparent'"></div>
                      <span class="text-[11px] font-black uppercase tracking-widest flex-1 truncate">{{ col.label }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button
                v-if="auth.offerPermissions.canCreate"
                type="button"
                @click.stop="openDraftModal()"
                class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                <svg class="w-4 h-4 text-amber-500 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>Szybkie zlecenie</span>
              </button>

              <button
                v-if="auth.offerPermissions.canEdit || auth.offerPermissions.canGeneratePdf"
                type="button"
                @click.stop="triggerQuickAddOfferPdf"
                class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                title="Wgraj gotowy plik PDF oferty bezpośrednio z dysku (0 ms + zapis w tle)"
              >
                <svg class="w-4 h-4 text-[var(--acc)] shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                <span>+ Dodaj ofertę PDF</span>
              </button>

              <button
                v-if="auth.offerPermissions.canGeneratePdf"
                type="button"
                @click.stop="openCreatorModal({ offer: null, isCopy: false })"
                class="bg-[var(--acc)] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
                :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.26)}` }"
              >
                <svg class="w-4 h-4 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>Nowa Oferta PDF</span>
              </button>
            </template>

            <template v-else>
              <div
                class="flex items-center p-1 rounded-xl border h-[42px] mr-2"
                :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
              >
                <button
                  type="button"
                  @click="catalogSourceTab = 'OFFER_CATALOG'"
                  class="px-3.5 h-full rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                  :class="catalogSourceTab === 'OFFER_CATALOG' ? 'bg-[var(--acc)] text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'"
                >
                  Cennik ({{ (store.catalog || []).length }})
                </button>
                <button
                  type="button"
                  @click="catalogSourceTab = 'WAREHOUSE'"
                  class="px-3.5 h-full rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                  :class="catalogSourceTab === 'WAREHOUSE' ? 'bg-[var(--acc)] text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'"
                >
                  Magazyn SKU ({{ (store.warehouseParts || []).length }})
                </button>
              </div>

              <button
                v-if="auth.offerPermissions.canEditCatalog && catalogSourceTab === 'OFFER_CATALOG'"
                type="button"
                @click.stop="showAddCatalogBar = !showAddCatalogBar"
                class="bg-[var(--acc)] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
              >
                <svg class="w-4 h-4 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>Nowa pozycja cennika</span>
              </button>
            </template>
          </template>
        </UniversalSearch>
      </div>

      <!-- WSPÓLNY PANEL FILTRÓW DODATKOWYCH (BOTTOM SHEET NA MOBILE / POPOVER NA PC) -->
      <div
        v-if="isFilterDropdownOpen"
        class="lg:hidden fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-[150]"
        @click.stop="isFilterDropdownOpen = false"
      ></div>
      <div
        v-if="isFilterDropdownOpen"
        @click.stop
        class="fixed lg:absolute inset-x-0 bottom-0 lg:inset-auto lg:right-64 lg:top-[228px] w-full lg:w-80 border rounded-t-3xl lg:rounded-2xl shadow-2xl z-[160] p-5 lg:p-4 space-y-3.5 animate-fadeIn"
        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        style="padding-bottom: max(1.1rem, env(safe-area-inset-bottom, 0px));"
      >
        <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Opcje widoku i filtrowania</span>
          <div class="flex items-center gap-2">
            <button
              v-if="hasActiveExtraFilters"
              type="button"
              @click="resetExtraFilters"
              class="text-[10px] font-black uppercase text-rose-500 hover:text-rose-400 cursor-pointer"
            >
              Wyczyść
            </button>
            <button
              type="button"
              @click="isFilterDropdownOpen = false"
              class="lg:hidden w-7 h-7 rounded-lg border flex items-center justify-center text-slate-400 text-xs font-black cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
            >✕</button>
          </div>
        </div>

        <div>
          <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient</label>
          <select
            v-model="filterClient"
            class="w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
            :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'"
          >
            <option value="">Wszyscy klienci ({{ uniqueClientsList.length }})</option>
            <option v-for="cl in uniqueClientsList" :key="cl" :value="cl">{{ cl }}</option>
          </select>
        </div>

        <div class="grid grid-cols-2 gap-2.5">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miesiąc</label>
            <select
              v-model="filterMonth"
              class="w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'"
            >
              <option value="">Wszystkie</option>
              <option v-for="m in uniqueMonthsList" :key="m" :value="m">{{ m }}</option>
            </select>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Etap oferty</label>
            <select
              v-model="filterStatusOffer"
              class="w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'"
            >
              <option value="">Wszystkie</option>
              <option value="PRZYGOTOWANIE">Do wyceny (Szkic)</option>
              <option value="OCZEKUJE NA AKCEPTACJE">Wysłana</option>
              <option value="ZAAKCEPTOWANA">Zaakceptowana</option>
              <option value="ANULOWANE">Anulowane</option>
            </select>
          </div>
        </div>

        <div class="pt-2 border-t space-y-1.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <label
            class="flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors"
            :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
          >
            <span class="text-xs font-extrabold">Grupuj wiersze po klientach</span>
            <input type="checkbox" v-model="manualGroupByClient" @change="persistOffersUiConfig" class="rounded accent-[var(--acc)]" />
          </label>

          <label
            v-if="activeOfferView === 'offers'"
            class="flex items-center justify-between p-2 rounded-xl cursor-pointer transition-colors"
            :class="isDark ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-50 text-slate-600'"
          >
            <span class="text-xs font-bold">Dołącz zamknięte oferty</span>
            <input type="checkbox" v-model="includeArchived" @change="persistOffersUiConfig" class="rounded accent-[var(--acc)]" />
          </label>
        </div>
      </div>

      <!-- PASEK AKTYWNEGO FILTRA ZE SKOKU (NP. ZE ZGŁOSZEŃ) -->
      <div v-if="activeOfferJumpContext && activeOfferView !== 'catalog'" class="px-3.5 sm:px-6 pt-2.5 shrink-0">
        <div
          class="rounded-2xl border px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap shadow-2xs animate-fadeIn"
          :class="isDark ? 'bg-slate-900/95 border-[var(--acc-border)] text-slate-100' : 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-slate-800'"
        >
          <div class="flex items-center gap-2 text-xs font-bold min-w-0 flex-wrap">
            <span class="w-2 h-2 rounded-full bg-[var(--acc)] shrink-0"></span>
            <span class="text-slate-400 uppercase text-[10px] font-black tracking-wider">Filtr ze skoku:</span>
            <span class="font-mono font-black text-[var(--acc)] truncate">{{ activeOfferJumpContext.label }}</span>
            <span v-if="activeOfferJumpContext.returnTicketCode" class="text-[11px] text-slate-400 truncate">
              (ze zgłoszenia #{{ activeOfferJumpContext.returnTicketCode }})
            </span>
          </div>

          <div class="flex items-center gap-2 ml-auto shrink-0">
            <button
              type="button"
              @click="clearOfferJumpFilter"
              class="px-3 py-1 rounded-xl border text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'"
            >
              Pokaż wszystkie oferty ✕
            </button>
            <button
              v-if="activeOfferJumpContext.returnTicketCode"
              type="button"
              @click="returnToTicketFromOfferJump"
              class="px-3 py-1 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all shadow-2xs"
            >
              ← Wróć do #{{ activeOfferJumpContext.returnTicketCode }}
            </button>
          </div>
        </div>
      </div>

      <!-- Rozwijany pasek dodawania nowej pozycji do cennika -->
      <div v-if="activeOfferView === 'catalog' && showAddCatalogBar && auth.offerPermissions.canEditCatalog" class="px-3.5 sm:px-6 pt-3 shrink-0">
        <form
          @submit.prevent="submitNewCatalogItem"
          class="rounded-2xl border border-[var(--acc-border)] p-3.5 sm:p-4 shadow-sm flex items-center gap-2.5 sm:gap-3 flex-wrap animate-fadeIn"
          :class="isDark ? 'bg-slate-900' : 'bg-white'"
        >
          <select
            v-model="newCatalogItem.item_type"
            class="h-10 px-3 rounded-xl border text-xs font-extrabold"
            :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'"
          >
            <option value="SERVICE">Typ: Usługa serwisowa</option>
            <option value="PART">Typ: Część zamienna</option>
          </select>
          <input
            v-model="newCatalogItem.code"
            type="text"
            placeholder="Kod / Indeks SKU"
            class="h-10 w-36 px-3.5 rounded-xl border text-xs font-bold font-mono focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-white text-slate-800'"
          />
          <input
            v-model="newCatalogItem.name"
            type="text"
            required
            placeholder="Pełna nazwa usługi lub części..."
            class="h-10 flex-1 min-w-[200px] px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-white text-slate-800'"
          />
          <input
            v-model.number="newCatalogItem.unit_price_pln"
            type="number"
            step="0.01"
            min="0"
            required
            placeholder="Cena netto PLN"
            class="h-10 w-36 px-3.5 rounded-xl border text-xs font-bold font-mono text-right focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-white text-slate-800'"
          />
          <button
            type="button"
            @click="showAddCatalogBar = false"
            class="h-10 px-4 rounded-xl border text-xs font-bold cursor-pointer"
            :class="isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-500 hover:bg-slate-50'"
          >
            Anuluj
          </button>
          <button type="submit" class="h-10 px-5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer">
            Zapisz w cenniku
          </button>
        </form>
      </div>

      <!-- KOMUNIKAT BŁĘDU -->
      <div
        v-if="store.error"
        class="mx-3.5 sm:mx-6 mt-3 px-4 py-3 rounded-2xl border text-xs font-bold flex justify-between items-center shrink-0"
        :class="isDark ? 'bg-red-500/15 border-red-500/35 text-red-300' : 'bg-red-50 border-red-200 text-red-700'"
      >
        <span>Błąd połączenia z bazą ofert: {{ store.error }}</span>
        <button type="button" @click="store.error = ''" class="hover:opacity-75 font-black cursor-pointer">✕</button>
      </div>

      <!-- 3. GŁÓWNA LISTA / TABELA OFERT LUB CENNIKA -->
      <div class="px-3.5 sm:px-6 pt-3.5 flex-1 flex flex-col relative shrink-0 w-full min-w-0">
        <div v-if="store.isLoading && (!store.offers || store.offers.length === 0)" class="flex-1 flex flex-col gap-3 w-full">
          <SkeletonCard v-for="n in 5" :key="n" />
        </div>

        <OffersList
          v-else
          :mode="activeOfferView"
          :totalOffersCount="filteredOffers.length"
          :groupedOfferRows="groupedOfferRows"
          :groupByClient="effectiveGroupByClient"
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
          @jump-to-ticket="handleJumpToTicketFromOffer"
          @open-creator="openCreatorModal"
          @open-merge="openMergeModal"
          @open-case-folder="openCaseFolderModal"
          @delete-offer="promptDeleteOffer"
          @delete-version="promptDeleteOfferVersion"
          @update-catalog-row="({ item, patch }) => onUpdateCatalogRow(item, patch)"
          @delete-catalog-item="promptDeleteCatalogItem"
          @copy-warehouse-part="copyWarehousePartToCatalog"
          @editing-state-change="val => isInlineEditing = val"
          @notify="showToast"
        />
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- STAŁE DOLNE MENU NAWIGACJI OFERT (TYLKO MOBILE / TABLET < 1024px)   -->
    <!-- =================================================================== -->
    <nav
      class="lg:hidden shrink-0 border-t backdrop-blur-xl z-40 select-none"
      :class="isDark ? 'bg-slate-900/96 border-slate-800 text-slate-200' : 'bg-white/96 border-slate-200 text-slate-700 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]'"
      style="padding-bottom: env(safe-area-inset-bottom, 0px);"
    >
      <div class="flex items-center">
        <!-- Przypięty po lewej przycisk Menu Głównego (Bento) na telefonach (pionowo i poziomo) -->
        <div
          class="lg:hidden pl-2 pr-1.5 py-1.5 border-r shrink-0"
          :class="isDark ? 'border-slate-800' : 'border-slate-200'"
        >
          <button
            type="button"
            @click="goToMainBentoMenu"
            class="flex flex-col items-center justify-center min-w-[58px] py-1 px-2 rounded-xl text-[var(--acc)] font-black active:scale-95 transition-all cursor-pointer"
          >
            <div class="w-7 h-6 rounded-lg bg-[var(--acc)] text-white flex items-center justify-center shadow-2xs">
              <svg class="w-4 h-4" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
            </div>
            <span class="text-[9px] uppercase tracking-wider mt-0.5 leading-none">Menu</span>
          </button>
        </div>

        <div class="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto offers-no-scrollbar px-2 py-1.5">
        <button
          v-for="nav in mobileOfferNavTabs"
          :key="nav.id"
          type="button"
          @click="selectOfferNavTab(nav.id)"
          class="relative flex flex-col items-center justify-center min-w-[70px] sm:min-w-[82px] py-1.5 px-2 rounded-xl transition-all active:scale-95 shrink-0 cursor-pointer"
          :class="currentOfferNavId === nav.id
            ? 'bg-[var(--acc)] text-white font-black shadow-xs'
            : (isDark ? 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 font-bold' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 font-bold')"
        >
          <div class="relative flex items-center justify-center">
            <span class="w-4 h-4" v-html="nav.icon"></span>
            <span
              v-if="nav.count > 0"
              class="ml-1 px-1.5 py-0.2 rounded-full text-[9px] font-mono font-black leading-tight"
              :class="currentOfferNavId === nav.id
                ? 'bg-white/25 text-white'
                : (nav.alertDot && nav.count > 0
                  ? 'bg-rose-500 text-white'
                  : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-700'))"
            >
              {{ nav.count > 99 ? '99+' : nav.count }}
            </span>
          </div>
          <span class="text-[9.5px] uppercase tracking-wider mt-1 leading-none whitespace-nowrap">
            {{ nav.shortLabel }}
          </span>
        </button>
        </div>
      </div>
    </nav>

    <!-- TOAST (na mobile uniesiony ponad dolne menu Ofert) -->
    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[38000] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
      :style="{
        backgroundColor: activeAccentHex,
        boxShadow: `0 10px 30px ${hexWithAlpha(activeAccentHex, 0.45)}`
      }"
    >
      <svg class="w-5 h-5 shrink-0 text-white" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
    </div>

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
      @close="handleCloseCreatorModal"
      @saved="onCreatorSaved"
      @delete-version="promptDeleteOfferVersion"
      @open-merge="handleMergeFromCreator"
    />

    <input
      ref="quickAddOfferPdfInput"
      type="file"
      accept=".pdf,application/pdf"
      class="hidden"
      @change="handleQuickAddOfferPdf"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useOffersStore, OFFERS_UI_STORAGE_KEY } from '../../stores/useOffersStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useGroupTicketsStore } from '../../stores/useGroupTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { isChannelBusy, useModalIntelligence } from '../../composables/useModalIntelligence'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import SkeletonCard from '../../common/SkeletonCard.vue'
import OffersList from './OffersList.vue'
import OfferCreatorModal from '../../modals/OfferCreatorModal.vue'
import OffersActionModals from '../../modals/OffersActionModals.vue'

const store = useOffersStore()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const gtStore = useGroupTicketsStore()
const scheduleStore = useScheduleStore()

const {
  isDark,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

// Kafelki <UniversalKpi> pełnią rolę klikalnej Wstęgi Finansowej (nie dublują kolejek operacyjnych z Sidebara!)
const KPI_TABS_SCHEMA_VERSION = 3
const getDefaultOfferKpiTabs = (accentCol = '#58b347') => [
  {
    id: 'ALL',
    name: 'WIDOK NETTO',
    filter: 'ALL',
    color: accentCol,
    icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`
  },
  {
    id: 'ACCEPTED_PORTFOLIO',
    name: 'W REALIZACJI',
    filter: 'ACCEPTED_PORTFOLIO',
    color: '#0284c7',
    icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>`
  },
  {
    id: 'SENT_PIPELINE',
    name: 'WYSŁANE',
    filter: 'SENT_PIPELINE',
    color: '#f59e0b',
    icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`
  },
  {
    id: 'COLLECTIVE',
    name: 'FV ZBIORCZE',
    filter: 'COLLECTIVE',
    color: '#7c3aed',
    icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>`
  },
  {
    id: 'BILLED_SUM',
    name: 'ROZLICZONE / FV',
    filter: 'BILLED_SUM',
    color: '#10b981',
    icon: `<svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`
  }
]

const activeOfferView = ref('offers')
const sidebarQueueFilter = ref('ACTIVE')
const kpiTabs = ref(getDefaultOfferKpiTabs(activeAccentHex.value))
const activeKpiTabs = ref(['ALL'])
const searchQueriesMain = ref([{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }])

watch(activeAccentHex, (nextHex) => {
  const allTab = kpiTabs.value.find(t => t.id === 'ALL')
  if (allTab) allTab.color = nextHex
})

const visibleKpiTabs = computed(() =>
  activeOfferView.value === 'catalog' ? [] : kpiTabs.value
)

const mobileSearchText = computed({
  get: () => searchQueriesMain.value?.[0]?.text || '',
  set: (val) => {
    if (!Array.isArray(searchQueriesMain.value) || searchQueriesMain.value.length === 0) {
      searchQueriesMain.value = [{ id: 'oq_' + Date.now(), logic: 'AND', text: val }]
    } else {
      searchQueriesMain.value[0].text = val
    }
  }
})

const clearMobileSearch = () => {
  searchQueriesMain.value = [{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }]
}

const filterClient = ref('')
const filterMonth = ref('')
const filterStatusOffer = ref('')
const includeArchived = ref(false)
const manualGroupByClient = ref(false)
const effectiveGroupByClient = computed(() =>
  manualGroupByClient.value ||
  (activeOfferView.value === 'offers' && (sidebarQueueFilter.value === 'COLLECTIVE' || activeKpiTabs.value.includes('COLLECTIVE')))
)
const highlightedOfferId = ref('')
const currentPage = ref(1)
const ITEMS_PER_PAGE = 80
const currentSort = ref({ col: '', dir: 'desc' })

const isFilterDropdownOpen = ref(false)
const isColDropdownOpen = ref(false)
const draggedMenuColIdx = ref(null)
const draggedHeaderIdx = ref(null)
const isInlineEditing = ref(false)

const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'om_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const catalogSourceTab = ref('OFFER_CATALOG')
const showAddCatalogBar = ref(false)
const newCatalogItem = ref({ item_type: 'SERVICE', code: '', name: '', unit_price_pln: 0 })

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
  Boolean(filterClient.value || filterMonth.value || filterStatusOffer.value || manualGroupByClient.value || includeArchived.value)
)

const resetExtraFilters = () => {
  filterClient.value = ''
  filterMonth.value = ''
  filterStatusOffer.value = ''
  manualGroupByClient.value = false
  includeArchived.value = false
  persistOffersUiConfig()
}

const OFFERS_COLS_SCHEMA_VERSION = 3
const columns = ref([
  { id: 'offer_number', label: 'Oferta / Typ', visible: true, sortable: true, width: '176px' },
  { id: 'client', label: 'Klient', visible: true, sortable: true, width: 'auto' },
  { id: 'station', label: 'Obiekt / Zakres', visible: true, sortable: true, width: '218px' },
  { id: 'scope', label: 'Przedmiot prac / Notatki', visible: true, sortable: false, width: 'auto' },
  { id: 'relations', label: 'Zgłoszenia / Grafik', visible: true, sortable: false, width: '164px' },
  { id: 'stages', label: 'Etapy (1 / 2 / 3)', visible: true, sortable: true, width: '166px' },
  { id: 'amount', label: 'Kwota netto', visible: true, sortable: true, width: '124px', align: 'right' },
  { id: 'docs', label: 'Tylko dokumenty', visible: false, sortable: false, width: '96px', align: 'center' },
  { id: 'actions', label: 'Dokumenty i Akcje', visible: true, locked: true, sortable: false, width: '166px', align: 'center' }
])

const visibleColumns = computed(() => columns.value.filter(c => c.visible))

const formatMoney = (val) => {
  const num = Number(val) || 0
  return num.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'
}

// Twarde spacje (\u00A0) zapobiegają złamaniu "zł" do drugiego wiersza
const formatKpiCompactMoney = (val) => {
  const num = Number(val) || 0
  if (Math.abs(num) >= 10000000) {
    return (num / 1000000).toLocaleString('pl-PL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).replace(/\s/g, '\u00A0') + '\u00A0mln\u00A0zł'
  }
  return Math.round(num).toLocaleString('pl-PL').replace(/\s/g, '\u00A0') + '\u00A0zł'
}

// --- DWUKIERUNKOWA SYNCHRONIZACJA Z SIDEBAREM (PC) ORAZ DOLNYM MENU (MOBILE) ---
let isSyncingSidebar = false

const applyIncomingSidebarTab = (sidebarTab) => {
  if (!sidebarTab) return
  currentPage.value = 1
  filterStatusOffer.value = ''
  if (activeOfferJumpContext.value) {
    activeOfferJumpContext.value = null
    searchQueriesMain.value = [{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }]
  }

  if (sidebarTab === 'CATALOG') {
    activeOfferView.value = 'catalog'
    sidebarQueueFilter.value = 'CATALOG'
  } else if (sidebarTab === 'ARCHIVE') {
    activeOfferView.value = 'archive'
    sidebarQueueFilter.value = 'ARCHIVE'
    activeKpiTabs.value = ['ALL']
  } else {
    activeOfferView.value = 'offers'
    sidebarQueueFilter.value = sidebarTab
    activeKpiTabs.value = ['ALL']
  }
}

const syncToSidebarState = () => {
  if (isSyncingSidebar) return
  isSyncingSidebar = true
  if (activeOfferView.value === 'catalog') settingsStore.setOffersTab('CATALOG')
  else if (activeOfferView.value === 'archive') settingsStore.setOffersTab('ARCHIVE')
  else settingsStore.setOffersTab(sidebarQueueFilter.value || 'ACTIVE')
  setTimeout(() => { isSyncingSidebar = false }, 0)
}

watch(
  () => settingsStore.offersActiveTab,
  (sidebarTab) => {
    if (isSyncingSidebar || !sidebarTab) return
    isSyncingSidebar = true
    applyIncomingSidebarTab(sidebarTab)
    persistOffersUiConfig()
    setTimeout(() => { isSyncingSidebar = false }, 0)
  }
)

const switchOfferView = (nextView) => {
  activeOfferView.value = nextView
  currentPage.value = 1
  if (nextView === 'archive') {
    sidebarQueueFilter.value = 'ARCHIVE'
    activeKpiTabs.value = ['ALL']
  } else if (nextView === 'catalog') {
    sidebarQueueFilter.value = 'CATALOG'
  } else {
    sidebarQueueFilter.value = 'ACTIVE'
  }
  syncToSidebarState()
  persistOffersUiConfig()
}

const activeOfferJumpContext = ref(null)

// --- LOGIKA WYSZUKIWANIA (UWZGLĘDNIA RÓWNIEŻ DANE Z POPRZEDNICH WERSJI ORAZ SKOKI #ID) ---
const checkOfferSearch = (o, rawQuery) => {
  const raw = String(rawQuery || '').trim()
  if (!raw) return true
  const low = raw.toLowerCase()

  if (raw.startsWith('#') && raw.length > 1) {
    if (activeOfferJumpContext.value?.strictOfferId && activeOfferJumpContext.value.queryText === raw) {
      return String(o.id) === String(activeOfferJumpContext.value.strictOfferId)
    }
    const needle = raw.slice(1).trim().toLowerCase()
    const exactTokens = [
      o.id,
      o.offer_number,
      o.eep_order,
      ...String(o.ticket_ids || '').split(/[,;\s]+/)
    ]
      .filter(Boolean)
      .map(s => String(s).replace(/^#/, '').trim().toLowerCase())

    if (exactTokens.includes(needle)) return true
    if (o.offer_number && o.offer_number !== '-' && String(o.offer_number).toLowerCase().includes(needle)) return true
    return false
  }

  if (low.startsWith('klient:')) return String(o.client_name || '').toLowerCase().includes(low.slice(7).trim())
  if (low.startsWith('qp:')) return String(o.station_qp || '').toLowerCase().includes(low.slice(3).trim())
  if (low.startsWith('status:')) {
    const stNeedle = low.slice(7).trim()
    return `${o.status_offer || ''} ${o.status_exec || ''} ${o.status_billing || ''}`.toLowerCase().includes(stNeedle)
  }
  if (low.startsWith('miesiąc:') || low.startsWith('miesiac:')) {
    return String(o.monthKey || o.offer_date || '').toLowerCase().includes(low.split(':')[1].trim())
  }

  const prevVersionsTxt = Array.isArray(o.versions)
    ? o.versions.map(v => `${v.offer_number || ''} ${v.data?.client_name || ''} ${v.data?.station_qp || ''} ${v.data?.project_name || ''}`).join(' ')
    : ''

  const hay = [
    o.offer_number, o.pdf_name, o.client_name, o.client_nip, o.station_qp,
    o.station_location, o.scope_type, o.ticket_ids, o.eep_order, o.project_name,
    o.description, o.internal_notes, o.author, o.requested_by,
    o.status_offer, o.status_exec, o.status_billing, prevVersionsTxt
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

const matchesSidebarQueue = (o, queueId) => {
  if (!queueId || queueId === 'ACTIVE' || queueId === 'ARCHIVE' || queueId === 'CATALOG') return true
  return store.matchesOfferQueue(o, queueId)
}

// Kafelki Finansowe w <UniversalKpi> (+ zakładki własne CUSTOM)
const evaluateOfferKpiTab = (o, tab) => {
  if (!tab || tab.filter === 'ALL') return true
  if (tab.filter === 'ACCEPTED_PORTFOLIO') {
    return o.status_offer === 'ZAAKCEPTOWANA' && o.status_billing !== 'ROZLICZONE' && o.status_billing !== 'PRZEKAZANE DO FV'
  }
  if (tab.filter === 'SENT_PIPELINE') {
    return o.status_offer === 'OCZEKUJE NA AKCEPTACJE'
  }
  if (tab.filter === 'COLLECTIVE') {
    return o.status_offer !== 'ANULOWANE' && Boolean(o.is_collective)
  }
  if (tab.filter === 'BILLED_SUM') {
    return o.status_offer !== 'ANULOWANE' && (o.status_billing === 'PRZEKAZANE DO FV' || o.status_billing === 'ROZLICZONE')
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
  // Gdy kliknięto kafelek "Rozliczone / Do FV", uwzględnij także rozliczone oferty z archiwum, aby lista odpowiadała sumie!
  if (activeKpiTabs.value.includes('BILLED_SUM') || includeArchived.value) {
    return all
  }
  return all.filter(o => !store.isOfferArchived(o))
})

const searchAndDropdownFilteredPool = computed(() => {
  return baseOffersPool.value.filter(o => {
    if (activeOfferView.value === 'offers' && !matchesSidebarQueue(o, sidebarQueueFilter.value)) return false
    if (filterClient.value && o.client_name !== filterClient.value) return false
    if (filterMonth.value && o.monthKey !== filterMonth.value) return false
    if (filterStatusOffer.value && o.status_offer !== filterStatusOffer.value) return false
    return evaluateQueryRows(o, searchQueriesMain.value, checkOfferSearch)
  })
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
      return String(vA).localeCompare(String(valOrEmpty(vB)), 'pl', { numeric: true }) * mul
    })
  }

  return list
})

function valOrEmpty(v) {
  return v === null || v === undefined ? '' : v
}

const financialOverview = computed(() => {
  const visibleNetto = filteredOffers.value.reduce((sum, o) =>
    o.status_offer !== 'ANULOWANE' ? sum + (Number(o.total_netto) || 0) : sum, 0
  )
  const sentNetto = (store.offers || []).reduce((sum, o) =>
    (o.status_offer === 'OCZEKUJE NA AKCEPTACJE' && !store.isOfferArchived(o))
      ? sum + (Number(o.total_netto) || 0)
      : sum,
    0
  )
  const collectiveNetto = (store.offers || []).reduce((sum, o) =>
    (o.is_collective && o.status_offer !== 'ANULOWANE' && o.status_billing !== 'ROZLICZONE')
      ? sum + (Number(o.total_netto) || 0)
      : sum,
    0
  )
  return { visibleNetto, sentNetto, collectiveNetto }
})

// Wartości wyświetlane bezpośrednio w kafelkach <UniversalKpi>
const tabCounts = computed(() => {
  const counts = {
    ALL: formatKpiCompactMoney(financialOverview.value.visibleNetto),
    ACCEPTED_PORTFOLIO: formatKpiCompactMoney(store.kpiStats.acceptedSum),
    SENT_PIPELINE: formatKpiCompactMoney(financialOverview.value.sentNetto),
    COLLECTIVE: formatKpiCompactMoney(financialOverview.value.collectiveNetto),
    BILLED_SUM: formatKpiCompactMoney(store.kpiStats.billedSum)
  }
  const pool = searchAndDropdownFilteredPool.value
  kpiTabs.value.forEach(tab => {
    if (counts[tab.id] === undefined) {
      counts[tab.id] = pool.filter(o => evaluateOfferKpiTab(o, tab)).length
    }
  })
  return counts
})

const paginatedOffers = computed(() =>
  effectiveGroupByClient.value ? filteredOffers.value : filteredOffers.value.slice(0, currentPage.value * ITEMS_PER_PAGE)
)

const versionedVisibleOfferIds = computed(() =>
  paginatedOffers.value
    .filter(o => Array.isArray(o.versions) && o.versions.length > 0)
    .map(o => String(o.id))
)

const areAllVersionedExpanded = computed(() =>
  versionedVisibleOfferIds.value.length > 0 &&
  versionedVisibleOfferIds.value.every(id => store.expandedOfferIds.includes(id))
)

const toggleExpandAllVersions = () => {
  if (areAllVersionedExpanded.value) {
    const visibleSet = new Set(versionedVisibleOfferIds.value)
    store.expandedOfferIds = store.expandedOfferIds.filter(id => !visibleSet.has(String(id)))
  } else {
    store.expandedOfferIds = Array.from(new Set([...store.expandedOfferIds, ...versionedVisibleOfferIds.value]))
  }
  persistOffersUiConfig()
}

const groupedOfferRows = computed(() => {
  const list = paginatedOffers.value
  if (!effectiveGroupByClient.value) {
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
  if (activeOfferView.value === 'catalog' || effectiveGroupByClient.value) return
  const t = e.target
  if (t.scrollTop + t.clientHeight >= t.scrollHeight - 200) {
    if (filteredOffers.value.length > currentPage.value * ITEMS_PER_PAGE) currentPage.value++
  }
}

// --- WSPÓLNA NAWIGACJA SEKCJI (SIDEBAR NA DESKTOPIE + DOLNY PASEK NA MOBILE/TABLET) ---
const mobileOfferNavTabs = computed(() => {
  const stats = store.kpiStats || {}
  return [
    {
      id: 'ACTIVE',
      label: 'Aktywne (W toku)',
      shortLabel: 'Aktywne',
      count: stats.activeCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>'
    },
    {
      id: 'DRAFTS',
      label: 'Do wyceny / Szkice',
      shortLabel: 'Do wyceny',
      count: stats.draftsCount || 0,
      alertDot: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
    },
    {
      id: 'UNSCHEDULED',
      label: 'Bez wizyty w grafiku',
      shortLabel: 'Bez grafiku',
      count: stats.unscheduledCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
    },
    {
      id: 'READY_TO_BILL',
      label: 'Gotowe do FV',
      shortLabel: 'Do FV',
      count: stats.readyToBillCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>'
    },
    {
      id: 'MISSING_REPORT',
      label: 'Bez raportu!',
      shortLabel: 'Brak rap.',
      count: stats.missingReportCount || 0,
      alertDot: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    },
    {
      id: 'COLLECTIVE',
      label: 'Faktury zbiorcze',
      shortLabel: 'Zbiorcze',
      count: stats.collectiveCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
    },
    {
      id: 'FLAGGED',
      label: 'Wymagają uwagi',
      shortLabel: 'Uwaga',
      count: stats.flaggedCount || 0,
      alertDot: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>'
    },
    {
      id: 'ARCHIVE',
      label: 'Zamknięte / Archiwum',
      shortLabel: 'Archiwum',
      count: stats.archiveCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>'
    },
    {
      id: 'CATALOG',
      label: 'Cennik i Części',
      shortLabel: 'Cennik',
      count: (store.catalog || []).length,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>'
    }
  ]
})

const currentOfferNavId = computed(() => {
  if (activeOfferView.value === 'catalog') return 'CATALOG'
  if (activeOfferView.value === 'archive') return 'ARCHIVE'
  return sidebarQueueFilter.value || 'ACTIVE'
})

const activeSectionMeta = computed(() =>
  mobileOfferNavTabs.value.find(t => t.id === currentOfferNavId.value) || {
    label: 'Wszystkie aktywne',
    shortLabel: 'Aktywne',
    count: filteredOffers.value.length
  }
)

const desktopHeaderSubtitle = computed(() => {
  if (activeOfferView.value === 'catalog') return 'Katalog usług serwisowych CPQ oraz części zamiennych z magazynu.'
  if (activeOfferView.value === 'archive') return 'Zamknięte i rozliczone oferty oraz pozycje anulowane.'
  if (sidebarQueueFilter.value && sidebarQueueFilter.value !== 'ACTIVE') {
    return `Aktywna kolejka: ${activeSectionMeta.value.label} (${activeSectionMeta.value.count}) — kliknij „✕” przy pasku wyszukiwania, aby pokazać wszystkie.`
  }
  return 'Rejestr wycen OES, historia wersji, statusy realizacji i fakturowania oraz cennik usług.'
})

const goToMainBentoMenu = () => {
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'dashboard' }))
}

const selectOfferNavTab = (navId) => {
  const targetId = (navId === currentOfferNavId.value && navId !== 'ACTIVE') ? 'ACTIVE' : navId
  applyIncomingSidebarTab(targetId)
  syncToSidebarState()
  persistOffersUiConfig()
}

const setActiveKpiTab = (tabId) => {
  if (tabId === 'ALL') {
    if (activeKpiTabs.value.length === 1 && activeKpiTabs.value[0] === 'ALL' && sidebarQueueFilter.value !== 'ACTIVE' && activeOfferView.value === 'offers') {
      sidebarQueueFilter.value = 'ACTIVE'
    }
    activeKpiTabs.value = ['ALL']
  } else {
    let current = activeKpiTabs.value.filter(id => id !== 'ALL')
    if (current.includes(tabId)) {
      current = current.filter(id => id !== tabId)
      if (current.length === 0) current = ['ALL']
    } else {
      current = [tabId]
    }
    activeKpiTabs.value = current
  }
  currentPage.value = 1
  syncToSidebarState()
  persistOffersUiConfig()
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' }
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
      color: form.color || activeAccentHex.value,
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
    const saved = JSON.parse(localStorage.getItem(OFFERS_UI_STORAGE_KEY) || '{}') || {}
    if (saved.active_view && ['offers', 'archive', 'catalog'].includes(saved.active_view)) {
      activeOfferView.value = saved.active_view
    }
    if (saved.sidebar_queue_filter) {
      sidebarQueueFilter.value = saved.sidebar_queue_filter
    }

    const defs = getDefaultOfferKpiTabs(activeAccentHex.value)
    if (saved.kpi_schema_version === KPI_TABS_SCHEMA_VERSION && Array.isArray(saved.kpi_tabs) && saved.kpi_tabs.length > 0) {
      const mergedTabs = saved.kpi_tabs.map(st => {
        const eq = defs.find(d => d.id === st.id)
        return eq ? { ...st, name: eq.name, filter: eq.filter, icon: eq.icon, color: st.id === 'ALL' ? eq.color : st.color } : st
      })
      defs.forEach(d => {
        if (!mergedTabs.some(m => m.id === d.id)) mergedTabs.push(d)
      })
      kpiTabs.value = mergedTabs
    } else {
      const customOnly = (Array.isArray(saved.kpi_tabs) ? saved.kpi_tabs : []).filter(t => t?.filter === 'CUSTOM')
      kpiTabs.value = [...defs, ...customOnly]
    }

    if (Array.isArray(saved.active_kpi_tabs) && saved.active_kpi_tabs.length > 0) {
      const validIds = new Set(kpiTabs.value.map(t => t.id))
      const validActive = saved.active_kpi_tabs.filter(id => validIds.has(id))
      activeKpiTabs.value = validActive.length > 0 ? validActive : ['ALL']
    }

    if (Array.isArray(saved.expanded_offer_ids)) {
      store.expandedOfferIds = saved.expanded_offer_ids
    }
    if (saved.manual_group_by_client !== undefined) manualGroupByClient.value = Boolean(saved.manual_group_by_client)
    if (saved.include_archived !== undefined) includeArchived.value = Boolean(saved.include_archived)
    if (settingsStore.offersActiveTab && settingsStore.offersActiveTab !== 'ACTIVE') {
      applyIncomingSidebarTab(settingsStore.offersActiveTab)
    }
    if (saved.sort_offers && saved.sort_offers.col !== undefined) currentSort.value = saved.sort_offers

    if (saved.cols_schema_version === OFFERS_COLS_SCHEMA_VERSION && Array.isArray(saved.cols_offers) && saved.cols_offers.length > 0) {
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
    } else {
      columns.value = JSON.parse(JSON.stringify(DEFAULT_OFFERS_COLS))
    }
    syncToSidebarState()
  } catch (_) {}
}

const persistOffersUiConfig = () => {
  try {
    const existing = JSON.parse(localStorage.getItem(OFFERS_UI_STORAGE_KEY) || '{}') || {}
    const payload = {
      ...existing,
      kpi_schema_version: KPI_TABS_SCHEMA_VERSION,
      cols_schema_version: OFFERS_COLS_SCHEMA_VERSION,
      active_view: activeOfferView.value,
      sidebar_queue_filter: sidebarQueueFilter.value,
      active_kpi_tabs: activeKpiTabs.value,
      kpi_tabs: kpiTabs.value,
      expanded_offer_ids: store.expandedOfferIds || [],
      manual_group_by_client: manualGroupByClient.value,
      include_archived: includeArchived.value,
      sort_offers: currentSort.value,
      cols_offers: columns.value
    }
    localStorage.setItem(OFFERS_UI_STORAGE_KEY, JSON.stringify(payload))
    settingsStore.syncModuleState('offersUi', payload, OFFERS_UI_STORAGE_KEY)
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

watch(() => JSON.stringify(searchQueriesMain.value), () => {
  currentPage.value = 1
  if (activeOfferJumpContext.value) {
    const firstTxt = String(searchQueriesMain.value?.[0]?.text || '').trim()
    if (firstTxt !== activeOfferJumpContext.value.queryText) {
      activeOfferJumpContext.value = null
    }
  }
})

// --- AKCJE BIZNESOWE + OTWIERANIE AKTUALNEJ LUB HISTORYCZNEJ WERSJI Z DIFFEM ---
const markGroupAsCollective = async (items) => {
  for (const item of items) {
    if (!item.is_collective) await store.updateOfferField(item.id, 'is_collective', 'TAK')
  }
  showToast('Oznaczono grupę jako FV zbiorczą!')
}

const quickAddOfferPdfInput = ref(null)

const triggerQuickAddOfferPdf = () => {
  if (quickAddOfferPdfInput.value) {
    quickAddOfferPdfInput.value.value = ''
    quickAddOfferPdfInput.value.click()
  }
}

const handleQuickAddOfferPdf = async (e) => {
  const file = e.target?.files?.[0]
  if (e.target) e.target.value = ''
  if (!file) return

  const res = await store.attachOfferPdfFromFile({
    file,
    forceNewOffer: true
  })
  if (res?.success) {
    activeOfferView.value = 'offers'
    sidebarQueueFilter.value = 'ACTIVE'
    activeKpiTabs.value = ['ALL']
    syncToSidebarState()
    persistOffersUiConfig()
    if (res.offerId) {
      highlightedOfferId.value = res.offerId
      setTimeout(() => { highlightedOfferId.value = '' }, 4000)
    }
    showToast(`Dodano ofertę PDF (${file.name}) — zapis na Dysku w tle!`)
  } else {
    showToast(res?.error || 'Błąd dodawania pliku PDF oferty.', 3200)
  }
}

const openDraftModal = (prefill = null) => {
  draftPrefillData.value = prefill
  showDraftModal.value = true
}

const onDraftSaved = () => {
  activeOfferView.value = 'offers'
  sidebarQueueFilter.value = 'DRAFTS'
  activeKpiTabs.value = ['ALL']
  syncToSidebarState()
  persistOffersUiConfig()
  showToast('Zapisano szkic zlecenia do wyceny!')
}

const openMergeModal = (draft) => {
  mergeDraftOffer.value = draft
  showMergeModal.value = true
}

const handleMergeFromCreator = (draftOffer) => {
  if (!draftOffer) return
  handleCloseCreatorModal()
  openMergeModal(draftOffer)
}

const openCaseFolderModal = (offer) => {
  caseFolderOffer.value = offer
  showCaseFolderModal.value = true
}

// Przygotowuje kontekst porównania wersji (zielone pola + hover poprzedniej wersji dla Etapu 3)
const openCreatorModal = (arg = null, legacyIsCopy = false, legacyPrefill = null) => {
  let offerObj = null
  let isCopy = Boolean(legacyIsCopy)
  let prefillTicket = legacyPrefill
  let selectedVerNode = null
  let passedChain = null

  if (arg && typeof arg === 'object' && ('offer' in arg || 'isCopy' in arg || 'versionNode' in arg)) {
    offerObj = arg.offer || null
    isCopy = Boolean(arg.isCopy)
    prefillTicket = arg.prefillTicket || null
    selectedVerNode = arg.versionNode || null
    passedChain = arg.chain || null
  } else {
    offerObj = arg
  }

  if (offerObj && !isCopy && Array.isArray(offerObj.versions) && offerObj.versions.length > 0) {
    const chain = passedChain?.length ? passedChain : store.getOfferVersionChain(offerObj)
    const activeNode = selectedVerNode || chain[0]

    store.activeVersionInspection = {
      parentOfferId: offerObj.id,
      parentOffer: offerObj,
      selectedVersionId: activeNode?.version_id || '',
      explicitVersionInspect: Boolean(selectedVerNode),
      isHistorical: Boolean(activeNode && !activeNode.is_current),
      versionNo: activeNode?.version_no || 1,
      previousVersionNo: activeNode?.previousVersionNo || null,
      savedAt: activeNode?.saved_at || '',
      author: activeNode?.author || '',
      pdfUrl: activeNode?.pdf_url || '',
      diff: activeNode?.diff || null,
      chain
    }

    if (activeNode && !activeNode.is_current && activeNode.data) {
      creatorOfferObj.value = {
        ...offerObj,
        ...JSON.parse(JSON.stringify(activeNode.data)),
        id: offerObj.id,
        versions: offerObj.versions,
        _viewingHistoricalVersion: activeNode.version_no
      }
    } else {
      creatorOfferObj.value = offerObj
    }
  } else {
    store.activeVersionInspection = null
    creatorOfferObj.value = offerObj
  }

  creatorIsCopy.value = isCopy
  creatorPrefillTicket.value = prefillTicket
  showCreatorModal.value = true
}

const handleCloseCreatorModal = () => {
  showCreatorModal.value = false
  store.activeVersionInspection = null
}

const onCreatorSaved = (res) => {
  store.activeVersionInspection = null
  activeOfferView.value = 'offers'
  syncToSidebarState()
  showToast(res?.versionCreated ? 'Utworzono nową wersję oferty!' : 'Zapisano zmiany w ofercie!')
  if (res && res.id) {
    highlightedOfferId.value = res.id
    setTimeout(() => { highlightedOfferId.value = '' }, 4000)
  }
}

const promptSendToTickets = (offer) => {
  const label = offer.offer_number && offer.offer_number !== '-' ? offer.offer_number : (offer.client_name || offer.id)
  const pairs = store.extractOfferStationsPairs(offer)
  const isMultiStation = pairs.length > 1
  const scopeType = store.resolveOfferScopeType(offer)
  const qpMatch = scopeType === 'STATION' ? String(offer.station_qp || '').match(/(?:QP|ST)-\d+/i) : null
  const codePattern = qpMatch ? `${qpMatch[0].toUpperCase()}-XXX` : 'BEZ-QP-XXX'

  confirmModal.value = {
    show: true,
    message: isMultiStation
      ? `Oferta "${label}" obejmuje ${pairs.length} stacji/obiektów. Utworzyć wspólną Akcję Grupową (GT-XXX) ze wszystkimi pozycjami w Centrum Zgłoszeń?`
      : `Utworzyć zlecenie realizacyjne (${codePattern}) w Centrum Zgłoszeń i Backlogu Harmonogramu dla "${label}"?`,
    onConfirm: async () => {
      sendingTicketOfferId.value = offer.id
      try {
        const res = await store.sendOfferToTickets(offer.id)
        if (res && res.success) {
          showToast(res.message || `Utworzono zlecenie ${res.ticketNumber}!`, 3400)
        } else {
          showToast(res?.error || 'Nie udało się utworzyć zlecenia.', 3400)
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
    showToast(res?.error || 'Nie udało się dodać pozycji do katalogu.', 3400)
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

const promptDeleteOffer = (offer) => {
  if (!offer) return
  const label = offer.offer_number && offer.offer_number !== '-' ? offer.offer_number : (offer.client_name || 'Szkic oferty')
  confirmModal.value = {
    show: true,
    message: `Usunąć bezpowrotnie ofertę "${label}" wraz z całą historią jej wersji?`,
    onConfirm: async () => {
      const res = await store.deleteOffer(offer.id)
      if (res?.success) {
        showCreatorModal.value = false
        showToast('Usunięto ofertę z rejestru!')
      } else {
        showToast(res?.error || 'Nie udało się usunąć oferty.', 3400)
      }
    }
  }
}

const promptDeleteOfferVersion = ({ offer, version }) => {
  if (!offer || !version) return
  const label = offer.offer_number && offer.offer_number !== '-' ? offer.offer_number : (offer.client_name || offer.id)
  confirmModal.value = {
    show: true,
    message: `Usunąć zapisaną wersję historyczną v${version.version_no} dla oferty "${label}"?`,
    onConfirm: async () => {
      const res = await store.deleteOfferVersion(offer.id, version.version_id)
      if (res?.success) {
        if (showCreatorModal.value) {
          const freshOffer = store.offers.find(x => x.id === offer.id)
          if (freshOffer) openCreatorModal({ offer: freshOffer, isCopy: false })
        }
        showToast(`Usunięto wersję v${version.version_no}!`)
      } else {
        showToast(res?.error || 'Nie udało się usunąć wersji.', 3400)
      }
    }
  }
}

const promptDeleteCatalogItem = (item) => {
  confirmModal.value = {
    show: true,
    message: `Usunąć pozycję "${item.name}" z cennika ofertowego?`,
    onConfirm: async () => {
      const res = await store.deleteCatalogItem(item.id)
      if (res?.success) showToast('Usunięto pozycję z cennika')
      else showToast(res?.error || 'Nie udało się usunąć pozycji.', 3400)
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
    showToast(res?.error || 'Nie udało się skopiować części do cennika.', 3400)
  }
}

const clearOfferJumpFilter = () => {
  activeOfferJumpContext.value = null
  searchQueriesMain.value = [{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }]
}

const handleJumpToTicketFromOffer = ({ ticketCode, offer }) => {
  const cleanCode = String(ticketCode || '').replace(/^#/, '').trim()
  if (!cleanCode) return

  const linkedHit = (offer?.linkedTickets || []).find(
    lt => String(lt.code || lt.id || '').replace(/^#/, '').trim().toLowerCase() === cleanCode.toLowerCase()
  )
  const isEko =
    /^(EKO-|EE_|EKOEN|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(cleanCode) ||
    linkedHit?.module === 'ekoen' ||
    (offer?.ticket_module === 'ekoen' && !/^\d+$/.test(cleanCode))

  const stLow = `${linkedHit?.status || ''} ${linkedHit?.ticketStatus || ''}`.toLowerCase()
  const isAlreadyClosed =
    stLow.includes('zakończ') ||
    stLow.includes('zamknięt') ||
    stLow.includes('closed') ||
    stLow.includes('anulow')

  const isGtCode = /^GT-\d+/i.test(cleanCode)
  if (isGtCode) {
    gtStore.pendingFocusGtId = cleanCode.split('/')[0].toUpperCase()
  }
  const targetModule = isGtCode ? 'gt' : (isAlreadyClosed ? 'historia' : (isEko ? 'ekoen' : 'axon'))
  const firstQp = String(offer?.station_qp || '').split(/[\n,;]+/)[0]?.trim() || ''
  const offerLabel = (offer?.offer_number && offer.offer_number !== '-')
    ? offer.offer_number
    : `Szkic (${firstQp || offer?.client_name || 'Oferta'})`

  ticketsStore.requestTicketJump({
    ticketCode: cleanCode,
    qp: firstQp,
    targetModule,
    fromView: 'offers',
    returnOfferId: offer?.id || '',
    returnOfferLabel: offerLabel
  })

  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

const returnToTicketFromOfferJump = () => {
  const ctx = activeOfferJumpContext.value
  if (!ctx?.returnTicketCode) return
  const code = String(ctx.returnTicketCode).replace(/^#/, '').trim()
  const mod = ctx.returnModule || (/^(EKO-|EE_|EKOEN|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(code) ? 'ekoen' : 'axon')

  activeOfferJumpContext.value = null
  searchQueriesMain.value = [{ id: 'oq_' + Date.now(), logic: 'AND', text: '' }]

  ticketsStore.requestTicketJump({
    ticketCode: code,
    targetModule: mod
  })
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

const applyOfferFilterJump = (targetOffer, jmpMeta = null) => {
  if (!targetOffer && !jmpMeta) return false

  resetExtraFilters()
  activeOfferView.value = (targetOffer && store.isOfferArchived(targetOffer)) ? 'archive' : 'offers'
  sidebarQueueFilter.value = activeOfferView.value === 'archive' ? 'ARCHIVE' : 'ACTIVE'
  activeKpiTabs.value = ['ALL']
  syncToSidebarState()

  const firstLinkedTicket = String(targetOffer?.ticket_ids || '')
    .split(/[,;\s]+/)
    .map(s => s.replace(/^#/, '').trim())
    .filter(Boolean)[0] || ''

  const rawRef =
    (targetOffer?.offer_number && targetOffer.offer_number !== '-' ? targetOffer.offer_number : '') ||
    jmpMeta?.offerNumber ||
    jmpMeta?.returnTicketCode ||
    firstLinkedTicket ||
    targetOffer?.id ||
    ''

  const queryText = `#${String(rawRef).replace(/^#/, '').trim()}`
  const dispLabel = (targetOffer?.offer_number && targetOffer.offer_number !== '-')
    ? targetOffer.offer_number
    : (jmpMeta?.offerNumber || `Szkic (${targetOffer?.station_qp || targetOffer?.client_name || rawRef})`)

  activeOfferJumpContext.value = {
    strictOfferId: targetOffer?.id || jmpMeta?.offerId || '',
    queryText,
    label: dispLabel,
    returnTicketCode: String(jmpMeta?.returnTicketCode || '').replace(/^#/, '').trim(),
    returnModule: jmpMeta?.returnModule || ''
  }

  searchQueriesMain.value = [{ id: 'oq_jmp_' + Date.now(), logic: 'AND', text: queryText }]

  if (targetOffer?.id) {
    highlightedOfferId.value = targetOffer.id
    setTimeout(() => { highlightedOfferId.value = '' }, 5000)
  }
  return true
}

const consumePendingNavigation = (allowDeferIfEmpty = false) => {
  let jmpMeta = null
  try {
    const rawJmp = localStorage.getItem('EKOEN_OFFERS_JUMP')
    if (rawJmp) jmpMeta = JSON.parse(rawJmp)
  } catch (_) {}

  const targetId = store.pendingOpenOfferId || jmpMeta?.offerId || ''

  if (targetId || jmpMeta?.offerNumber || jmpMeta?.returnTicketCode) {
    const offersPool = store.offers || []
    if (allowDeferIfEmpty && offersPool.length === 0) {
      return
    }

    const needleId = String(targetId || '').trim().toLowerCase()
    const needleNum = String(jmpMeta?.offerNumber || '').replace(/^#/, '').trim().toLowerCase()
    const needleTck = String(jmpMeta?.returnTicketCode || '').replace(/^#/, '').trim().toLowerCase()

    const target = offersPool.find(o => {
      if (needleId && String(o.id || '').toLowerCase() === needleId) return true
      if (needleNum && o.offer_number && String(o.offer_number).toLowerCase() === needleNum) return true
      if (needleTck) {
        const toks = String(o.ticket_ids || '').split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim().toLowerCase())
        return toks.includes(needleTck)
      }
      return false
    }) || null

    try { localStorage.removeItem('EKOEN_OFFERS_JUMP') } catch (_) {}
    store.pendingOpenOfferId = null

    if (jmpMeta?.openEditor && target && auth.offerPermissions.canEdit) {
      applyOfferFilterJump(target, jmpMeta)
      openCreatorModal({ offer: target, isCopy: false })
    } else {
      applyOfferFilterJump(target, jmpMeta)
    }
  }

  if (store.pendingDraftFromTicket) {
    const prefill = store.pendingDraftFromTicket
    store.pendingDraftFromTicket = null
    if (auth.offerPermissions.canGeneratePdf) {
      openCreatorModal({ offer: null, isCopy: false, prefillTicket: prefill })
    } else {
      openDraftModal(prefill)
    }
  }
}

const handleExternalOfferJumpEvent = (ev) => {
  const detail = ev?.detail || null
  if (detail) {
    try { localStorage.setItem('EKOEN_OFFERS_JUMP', JSON.stringify(detail)) } catch (_) {}
  }
  consumePendingNavigation(false)
}

watch(
  () => [store.pendingOpenOfferId, store.pendingDraftFromTicket],
  () => consumePendingNavigation(false)
)

let silentOffersTimer = null

const handleOffersMobileBack = (e) => {
  if (e.defaultPrevented) return
  if (confirmModal.value.show) { e.preventDefault(); confirmModal.value.show = false; return }
  if (showTabModal.value) { e.preventDefault(); showTabModal.value = false; return }
  if (showCreatorModal.value) { e.preventDefault(); handleCloseCreatorModal(); return }
  if (showDraftModal.value) { e.preventDefault(); showDraftModal.value = false; return }
  if (showMergeModal.value) { e.preventDefault(); showMergeModal.value = false; return }
  if (showCaseFolderModal.value) { e.preventDefault(); showCaseFolderModal.value = false; return }
  if (isFilterDropdownOpen.value || isColDropdownOpen.value) {
    e.preventDefault()
    closeAllDropdowns()
  }
}

onMounted(async () => {
  loadOffersUiConfig()
  window.addEventListener('ekoen:jump-offer', handleExternalOfferJumpEvent)
  window.addEventListener('ekoen:mobile-back', handleOffersMobileBack)

  if (!scheduleStore.events?.length && scheduleStore.fetchScheduleData) {
    scheduleStore.fetchScheduleData(true)
  }
  if (!ticketsStore.tickets?.length && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData(true)
  }

  consumePendingNavigation(true)
  await store.fetchOffersData(store.offers?.length > 0)
  consumePendingNavigation(false)

  silentOffersTimer = setInterval(() => {
    const busy =
      showCreatorModal.value ||
      showDraftModal.value ||
      showMergeModal.value ||
      showCaseFolderModal.value ||
      confirmModal.value.show ||
      isColDropdownOpen.value ||
      isFilterDropdownOpen.value ||
      isInlineEditing.value ||
      Boolean(sendingTicketOfferId.value) ||
      isChannelBusy('offers') ||
      isChannelBusy('offers_catalog')

    if (!busy) {
      store.fetchOffersData(true)
    }
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('ekoen:jump-offer', handleExternalOfferJumpEvent)
  window.removeEventListener('ekoen:mobile-back', handleOffersMobileBack)
  if (silentOffersTimer) {
    clearInterval(silentOffersTimer)
    silentOffersTimer = null
  }
})
</script>

<style scoped>
/* Gwarancja 1-rzędowych kwot finansowych w kaflach UniversalKpi na Desktopie */
.offers-desktop-header :deep(.cursor-pointer .text-3xl),
.offers-desktop-header :deep(.cursor-pointer .text-2xl),
.offers-desktop-header :deep([draggable] .text-3xl),
.offers-desktop-header :deep([draggable] .text-2xl) {
  font-size: 1.15rem !important;
  line-height: 1.45rem !important;
  font-weight: 800 !important;
  letter-spacing: -0.025em !important;
  white-space: nowrap !important;
}

.offers-no-scrollbar::-webkit-scrollbar { display: none; }
.offers-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.offers-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.offers-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.offers-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.offers-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes offersPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes offersBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.offer-card) { animation: offersPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.offer-card) { animation: offersBreathe 5s ease-in-out infinite; }
</style>