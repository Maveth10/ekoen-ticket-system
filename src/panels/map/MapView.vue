<template>
  <div
    :style="accentCssVars"
    @click="isRoutePeriodOpen = false"
    class="absolute inset-0 z-10 flex flex-col font-sans overflow-hidden transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-slate-50 text-slate-800',
      effectWrapperClass
    ]"
  >

    <!-- EKRAN ŁADOWANIA INICJALNEGO (Tylko przy absolutnie pustej bazie na zimnym starcie) -->
    <div
      v-if="(store.isLoading && store.stations.length === 0 && mapMode === 'territory') || isSavingZone"
      class="fixed inset-0 z-[9999] flex flex-col items-center justify-center transition-all duration-300"
      :class="isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-white text-slate-800'"
    >
      <div v-if="isSavingZone" class="relative flex items-center justify-center mb-4">
        <div class="absolute inset-0 bg-[var(--acc)] rounded-full blur-md opacity-40 animate-pulse"></div>
        <div
          class="border-[3px] border-[var(--acc)] rounded-full w-20 h-20 shadow-xl relative flex items-center justify-center"
          :class="isDark ? 'bg-slate-900' : 'bg-white'"
        >
          <div class="bg-[var(--acc)] rounded-full w-14 h-14 flex items-center justify-center">
            <svg class="w-8 h-8 text-white animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
              <circle cx="12" cy="12" r="10" stroke-dasharray="20 10" class="animate-spin-stable"/>
            </svg>
          </div>
        </div>
      </div>

      <svg v-else viewBox="0 0 200 200" class="w-28 h-28 mb-6" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M100 10C149.706 10 190 50.2944 190 100C190 149.706 149.706 190 100 190C50.2944 190 10 149.706 10 100C10 50.2944 50.2944 10 100 10Z" :stroke="activeAccentHex" stroke-width="12" />
        <g class="animate-spin-stable">
          <circle cx="100" cy="100" r="70" :fill="activeAccentHex" />
          <path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="white" />
        </g>
      </svg>

      <h2 class="text-lg sm:text-xl font-black animate-pulse tracking-widest uppercase">
        {{ isSavingZone ? 'ZAPISYWANIE ZMIAN W CHMURZE...' : 'EKOEN SYSTEM' }}
      </h2>
      <p class="text-slate-400 text-xs sm:text-sm mt-2">
        {{ isSavingZone ? 'Przetwarzanie kształtów stref...' : 'Inicjalizacja modułów przestrzennych...' }}
      </p>
    </div>

    <!-- KONTENER MAPY WEKTOROWEJ MAPLIBRE (Tryb Terytoriów) -->
    <div v-show="mapMode === 'territory'" ref="mapContainer" class="absolute inset-0 w-full h-full"></div>

    <!-- NAKŁADKI UI: TOP LEFT (Bez podwójnego przesunięcia i z rezerwą miejsca na prawy Planer Tras) -->
    <div
      id="map-top-controls-bar"
      v-if="!(store.isLoading && store.stations.length === 0 && mapMode === 'territory')"
      class="absolute top-2.5 sm:top-6 left-3 sm:left-6 z-[60] flex flex-row items-center gap-1.5 xl:gap-2 flex-wrap transition-all duration-300 ease-out"
      :class="mapMode === 'logistics'
        ? 'w-[calc(100%-1.5rem)] sm:w-auto max-w-[calc(100%-1.5rem)] lg:max-w-[calc(100%-452px)] xl:max-w-[calc(100%-476px)]'
        : 'max-w-[calc(100%-1.5rem)] sm:max-w-[calc(100%-3rem)]'"
    >

      <!-- =============================================================== -->
      <!-- STAN 1: TRYB TERYTORIÓW (KOMPAKTOWY NA MOBILE + PEŁNY NA PC)     -->
      <!-- =============================================================== -->
      <template v-if="mapMode === 'territory'">

        <!-- A. MOBILNY I TABLETOWY PASEK MAPY (< 1024px) -->
        <div class="lg:hidden w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-3rem)] space-y-2" @click.stop>
          <!-- Wiersz 1: Szukajka Fly-To + Filtry + Przejście do Tras -->
          <div class="flex items-center gap-1.5 w-full relative">
            <div
              class="map-ui-card relative flex-1 min-w-0 flex items-center h-10 backdrop-blur-xl border shadow-lg rounded-xl px-3 focus-within:border-[var(--acc)] transition-all"
              :class="isDark ? 'bg-slate-900/94 border-slate-700' : 'bg-white/95 border-slate-200'"
            >
              <svg class="w-4 h-4 text-slate-400 shrink-0 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                v-model="mapSearchQuery"
                @focus="isSearchDropdownOpen = true; activeMenu = null"
                @input="onMapSearchInput"
                @keydown.enter.prevent="onMapSearchEnter"
                @keydown.esc="isSearchDropdownOpen = false"
                type="search"
                inputmode="search"
                placeholder="Szukaj QP, miasta, ulicy..."
                class="w-full bg-transparent text-xs font-bold placeholder:text-slate-400 focus:outline-none"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
              />
              <button
                v-if="mapSearchQuery"
                type="button"
                @click="clearMapSearch"
                class="ml-1 text-slate-400 hover:text-red-500 text-xs font-black cursor-pointer"
              >✕</button>
            </div>

            <button
              type="button"
              @click="toggleMenu('filter'); isSearchDropdownOpen = false"
              class="map-ui-card h-10 px-3 rounded-xl border backdrop-blur-xl shadow-lg flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer"
              :class="filterStatus !== '' || filterTech !== ''
                ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
                : (isDark ? 'bg-slate-900/94 border-slate-700 text-slate-200' : 'bg-white/95 border-slate-200 text-slate-700')"
            >
              <svg class="w-3.5 h-3.5 shrink-0" :class="filterStatus !== '' || filterTech !== '' ? 'text-[var(--acc)]' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
              <span class="font-mono text-[10.5px]">{{ visibleStationsCount }}</span>
            </button>

            <button
              type="button"
              @click="mapMode = 'logistics'"
              class="map-ui-card h-10 px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase tracking-wider shadow-lg flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>
              <span>Trasy</span>
            </button>

            <!-- Mobilna lista podpowiedzi Fly-To -->
            <div
              v-if="isSearchDropdownOpen && searchSuggestions.length > 0"
              class="absolute top-[46px] left-0 right-0 sm:right-auto sm:w-[370px] max-h-72 overflow-y-auto custom-scrollbar backdrop-blur-2xl border rounded-2xl shadow-2xl z-[120] divide-y animate-fadeIn"
              :class="isDark ? 'bg-slate-900/98 border-slate-700 divide-slate-800' : 'bg-white/98 border-slate-200 divide-slate-200'"
            >
              <div
                class="px-3.5 py-2 text-[9.5px] font-black uppercase tracking-widest text-slate-400 flex justify-between"
                :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50'"
              >
                <span>{{ mapSearchQuery ? 'Wyniki wyszukiwania' : 'Aktywne zgłoszenia' }}</span>
                <span>Dotknij = Leć</span>
              </div>
              <div
                v-for="(item, sIdx) in searchSuggestions"
                :key="'msug_' + item.id"
                @click="flyToStation(item)"
                class="px-3.5 py-2.5 hover:bg-[var(--acc-soft)] cursor-pointer transition-colors flex items-start justify-between gap-2"
                :class="isDark ? (sIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (sIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-black font-mono text-[var(--acc)]">{{ item.shortQp }}</span>
                    <span
                      v-if="item.hasOpenTicket"
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase text-white"
                      :style="{ backgroundColor: item.pinColor }"
                    >
                      {{ item.ticketCode ? `#${item.ticketCode}` : item.stateBadgeLabel }}
                    </span>
                    <span
                      v-if="item.isScheduled"
                      class="px-1.5 py-0.2 rounded border text-[8.5px] font-black uppercase"
                      :class="isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35' : 'bg-emerald-100 text-emerald-800 border-emerald-300'"
                    >
                      Grafik {{ item.visitDateShort }}
                    </span>
                  </div>
                  <div class="text-[11px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ item.city }}{{ item.address && item.address !== 'Brak adresu' ? `, ${item.address}` : '' }}
                  </div>
                </div>
                <svg class="w-4 h-4 text-slate-400 shrink-0 mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
            </div>
          </div>

          <!-- Wiersz 2: Pigułki pod kciuk (Mój GPS, Awarie, Grafik, Strefy, + Stacja, Terytoria) -->
          <div class="flex items-center gap-1.5 overflow-x-auto map-no-scrollbar pb-0.5">
            <button
              type="button"
              :disabled="isLocatingUser"
              @click="locateMeOnTerritoryMap"
              class="map-ui-card h-8 px-3 rounded-xl border backdrop-blur-xl shadow-md text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              :class="isDark ? 'bg-slate-900/92 border-slate-700 text-sky-300' : 'bg-white/94 border-slate-200 text-sky-700'"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/></svg>
              <span>{{ isLocatingUser ? 'GPS...' : 'Mój GPS' }}</span>
            </button>

            <button
              type="button"
              @click="setFilterStatus(filterStatus === 'HAS_TICKET' ? '' : 'HAS_TICKET')"
              class="map-ui-card h-8 px-3 rounded-xl border backdrop-blur-xl shadow-md text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
              :class="filterStatus === 'HAS_TICKET'
                ? 'bg-red-600 text-white border-red-600'
                : (isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/94 border-slate-200 text-slate-700')"
            >
              <span class="w-2 h-2 rounded-full shrink-0" :class="filterStatus === 'HAS_TICKET' ? 'bg-white' : 'bg-red-500'"></span>
              <span>Awarie ({{ mapLegendCounts.ticketsTotal }})</span>
            </button>

            <button
              type="button"
              @click="setFilterStatus(filterStatus === 'SCHED_PLANNED' ? '' : 'SCHED_PLANNED')"
              class="map-ui-card h-8 px-3 rounded-xl border backdrop-blur-xl shadow-md text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 active:scale-95 transition-all cursor-pointer"
              :class="filterStatus === 'SCHED_PLANNED'
                ? 'bg-emerald-600 text-white border-emerald-600'
                : (isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/94 border-slate-200 text-slate-700')"
            >
              <span>W grafiku ({{ mapLegendCounts.scheduled }})</span>
            </button>

            <button
              type="button"
              @click="toggleSectors"
              class="map-ui-card h-8 px-3 rounded-xl border backdrop-blur-xl shadow-md text-[10.5px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer"
              :class="showSectors
                ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
                : (isDark ? 'bg-slate-900/92 border-slate-700 text-slate-300' : 'bg-white/94 border-slate-200 text-slate-600')"
            >
              {{ showSectors ? 'Strefy: Wł' : 'Strefy: Wył' }}
            </button>

            <button
              v-if="canManage"
              type="button"
              @click="openAddStation()"
              class="map-ui-card h-8 px-3 rounded-xl border backdrop-blur-xl shadow-md text-[10.5px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer"
              :class="isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/94 border-slate-200 text-slate-700'"
            >
              + Stacja
            </button>

            <button
              v-if="canManage"
              type="button"
              @click="openSectorEditorFromUI"
              class="map-ui-card h-8 px-3 rounded-xl border backdrop-blur-xl shadow-md text-[10.5px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer"
              :class="isSectorEditorOpen
                ? 'border-sky-500 text-sky-500 bg-sky-500/15'
                : (isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/94 border-slate-200 text-slate-700')"
            >
              Terytoria
            </button>
          </div>
        </div>

        <!-- B. DESKTOPOWY PASEK MAPY (>= 1024px — BEZ ZMIAN UKŁADU) -->
        <div class="hidden lg:contents">
          <button
            v-if="canManage"
            @click="openAddStation()"
            class="map-ui-card shrink-0 box-border backdrop-blur-xl border shadow-lg px-3.5 sm:px-4 rounded-xl font-bold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-all flex items-center gap-2 text-[12.5px] sm:text-[13px] h-[40px] sm:h-[42px] whitespace-nowrap cursor-pointer"
            :class="isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/92 border-slate-200/90 text-slate-700 hover:bg-white'"
          >
            <svg class="w-4 h-4 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/><path d="M12 5v14"/></svg>
            <span>Dodaj stację</span>
          </button>

          <button
            v-if="canManage"
            @click="openSectorEditorFromUI"
            class="map-ui-card shrink-0 box-border backdrop-blur-xl border shadow-lg px-3.5 sm:px-4 rounded-xl font-bold transition-all flex items-center gap-2 text-[12.5px] sm:text-[13px] h-[40px] sm:h-[42px] whitespace-nowrap cursor-pointer"
            :class="isSectorEditorOpen
              ? 'border-sky-500 text-sky-500 bg-sky-500/15'
              : (isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200 hover:border-sky-500 hover:text-sky-400' : 'bg-white/92 border-slate-200/90 text-slate-700 hover:bg-white hover:text-sky-600')"
          >
            <svg class="w-4 h-4" :class="isSectorEditorOpen ? 'text-sky-500' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>
            <span>Edytor Terytoriów</span>
          </button>

          <button
            @click="toggleSectors"
            class="map-ui-card shrink-0 box-border backdrop-blur-xl border shadow-lg px-3.5 sm:px-4 rounded-xl font-bold transition-all flex items-center gap-2 text-[12.5px] sm:text-[13px] h-[40px] sm:h-[42px] whitespace-nowrap cursor-pointer"
            :class="isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white/92 border-slate-200/90 text-slate-700 hover:bg-white'"
          >
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 17 22 12"/></svg>
            <span>{{ showSectors ? 'Ukryj strefy' : 'Pokaż strefy' }}</span>
          </button>

          <button
            type="button"
            :disabled="isLocatingUser"
            @click="locateMeOnTerritoryMap"
            class="map-ui-card shrink-0 box-border backdrop-blur-xl border shadow-lg px-3 rounded-xl font-bold transition-all flex items-center gap-1.5 text-[12.5px] h-[42px] whitespace-nowrap cursor-pointer hover:border-sky-500 hover:text-sky-500 disabled:opacity-50"
            :class="isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/92 border-slate-200/90 text-slate-700 hover:bg-white'"
            title="Wycentruj mapę na mojej lokalizacji GPS"
          >
            <svg class="w-4 h-4 text-sky-500 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3"/><path d="M12 19v3"/><path d="M2 12h3"/><path d="M19 12h3"/></svg>
            <span>Mój GPS</span>
          </button>

          <button
            @click.stop="toggleMenu('filter')"
            class="map-ui-card backdrop-blur-xl border shadow-lg px-3.5 sm:px-4 rounded-xl font-bold transition-all flex items-center gap-2 text-[12.5px] sm:text-[13px] h-[40px] sm:h-[42px] whitespace-nowrap cursor-pointer shrink-0 box-border"
            :class="filterStatus !== '' || filterTech !== ''
              ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
              : (isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white/92 border-slate-200/90 text-slate-700 hover:bg-white')"
          >
            <svg class="w-4 h-4" :class="filterStatus !== '' || filterTech !== '' ? 'text-[var(--acc)]' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
            <span>{{ filterStatus !== '' ? getStatusLabel(filterStatus) : filterTech !== '' ? getTechLabel(filterTech) : 'Filtry mapy' }}</span>
            <span
              class="px-2 py-0.5 rounded-md text-[10.5px] font-black font-mono border"
              :class="isDark ? 'bg-[#0b1120] text-slate-200 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200'"
            >
              {{ visibleStationsCount }}
            </span>
          </button>

          <!-- WYSZUKIWARKA STACJI DESKTOP -->
          <div class="relative flex items-center shrink-0 h-[42px]" @click.stop>
            <div
              class="relative flex items-center h-[42px] backdrop-blur-xl border shadow-lg rounded-xl px-3 w-56 focus-within:border-[var(--acc)] transition-all"
              :class="isDark ? 'bg-slate-900/92 border-slate-700' : 'bg-white/92 border-slate-200/90 focus-within:bg-white'"
            >
              <svg class="w-4 h-4 text-slate-400 shrink-0 mr-2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input
                v-model="mapSearchQuery"
                @focus="isSearchDropdownOpen = true; activeMenu = null"
                @input="onMapSearchInput"
                @keydown.enter.prevent="onMapSearchEnter"
                @keydown.esc="isSearchDropdownOpen = false"
                type="text"
                placeholder="Szukaj QP, miasta..."
                class="w-full bg-transparent text-[12.5px] font-bold placeholder:text-slate-400 focus:outline-none"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
              />
              <button
                v-if="mapSearchQuery"
                type="button"
                @click="clearMapSearch"
                class="ml-1 text-slate-400 hover:text-red-500 text-xs font-black cursor-pointer"
                title="Wyczyść wyszukiwanie"
              >✕</button>
            </div>

            <div
              v-if="isSearchDropdownOpen && searchSuggestions.length > 0"
              class="absolute top-[48px] left-0 w-[370px] max-h-80 overflow-y-auto custom-scrollbar backdrop-blur-2xl border rounded-2xl shadow-2xl z-[110] divide-y animate-fadeIn whitespace-normal"
              :class="isDark ? 'bg-slate-900/98 border-slate-700 divide-slate-800' : 'bg-white/98 border-slate-200 divide-slate-200'"
            >
              <div
                class="px-3.5 py-2 text-[9.5px] font-black uppercase tracking-widest text-slate-400 flex justify-between"
                :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50'"
              >
                <span>{{ mapSearchQuery ? 'Wyniki wyszukiwania' : 'Aktywne zgłoszenia na mapie' }}</span>
                <span>Kliknij = Leć do stacji</span>
              </div>
              <div
                v-for="(item, sIdx) in searchSuggestions"
                :key="item.id"
                @click="flyToStation(item)"
                class="px-3.5 py-2.5 hover:bg-[var(--acc-soft)] cursor-pointer transition-colors flex items-start justify-between gap-2"
                :class="isDark ? (sIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (sIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-xs font-black font-mono text-[var(--acc)]">{{ item.shortQp }}</span>
                    <span
                      v-if="item.hasOpenTicket"
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase text-white"
                      :style="{ backgroundColor: item.pinColor }"
                    >
                      {{ item.ticketCode ? `#${item.ticketCode}` : item.stateBadgeLabel }}
                    </span>
                    <span
                      v-if="item.isScheduled"
                      class="px-1.5 py-0.2 rounded border text-[8.5px] font-black uppercase"
                      :class="isDark ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35' : 'bg-emerald-100 text-emerald-800 border-emerald-300'"
                    >
                      Grafik {{ item.visitDateShort }}
                    </span>
                  </div>
                  <div class="text-[11px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ item.city }}{{ item.address && item.address !== 'Brak adresu' ? `, ${item.address}` : '' }}
                  </div>
                </div>
                <svg class="w-4 h-4 text-slate-400 shrink-0 mt-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
            </div>
          </div>

          <button
            @click="mapMode = 'logistics'"
            class="map-ui-card shrink-0 box-border bg-[var(--acc)] hover:brightness-95 border border-[var(--acc)] shadow-lg px-4 rounded-xl text-white font-extrabold transition-all flex items-center gap-2 text-[13px] h-[42px] whitespace-nowrap cursor-pointer"
            :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.30)}` }"
          >
            <svg class="w-4 h-4 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/></svg>
            <span>Trasy logistyczne</span>
          </button>
        </div>

        <!-- C. WSPÓLNY PANEL FILTRÓW MAPY (BOTTOM SHEET NA MOBILE / POPOVER NA PC) -->
        <div
          v-if="activeMenu === 'filter'"
          class="sm:hidden fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-[460]"
          @click.stop="activeMenu = null"
        ></div>
        <div
          v-if="activeMenu === 'filter'"
          @click.stop
          class="fixed sm:absolute inset-x-0 bottom-0 sm:inset-auto sm:top-[52px] sm:left-0 lg:left-[340px] w-full sm:w-[410px] max-h-[82dvh] overflow-y-auto custom-scrollbar backdrop-blur-2xl rounded-t-3xl sm:rounded-2xl shadow-2xl border p-4 sm:p-5 z-[470] sm:z-[120] flex flex-col gap-4 animate-fadeIn whitespace-normal"
          :class="isDark ? 'bg-slate-900/98 border-slate-700 text-slate-100' : 'bg-white/98 border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="border-b pb-3 flex justify-between items-center gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <h3 class="font-black text-sm tracking-tight">Filtrowanie stacji i zgłoszeń</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">Widoczne na mapie: {{ visibleStationsCount }} z {{ enrichedStationsIndex.length }}</p>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                v-if="filterStatus !== '' || filterTech !== ''"
                type="button"
                @click="setFilterStatus(''); setFilterTech('')"
                class="px-2.5 py-1 rounded-lg text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors border"
                :class="isDark ? 'bg-rose-500/20 border-rose-500/35 text-rose-300 hover:bg-rose-500/30' : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-600'"
              >
                Wyczyść
              </button>
              <button
                type="button"
                @click="activeMenu = null"
                class="sm:hidden w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 font-black cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
              >✕</button>
            </div>
          </div>

          <div>
            <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-400 mb-2">Status operacyjny i Harmonogram</label>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                v-for="opt in statusFilterOptions"
                :key="opt.val"
                type="button"
                @click="setFilterStatus(opt.val)"
                class="px-3 py-2 rounded-xl border text-left transition-all flex items-center justify-between gap-2 cursor-pointer"
                :class="filterStatus === opt.val
                  ? 'border-[var(--acc)] bg-[var(--acc-soft)] shadow-2xs'
                  : (isDark ? 'border-slate-800 bg-[#0b1120]/70 hover:border-slate-700 text-slate-200' : 'border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-slate-300 text-slate-700')"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: opt.dot }"></span>
                  <span class="text-[11.5px] font-extrabold truncate">{{ opt.label }}</span>
                </div>
                <span
                  class="text-[10px] font-mono font-black px-1.5 py-0.5 rounded border shrink-0"
                  :class="isDark ? 'bg-slate-900 text-slate-300 border-slate-700' : 'bg-white/90 text-slate-600 border-slate-200/70'"
                >
                  {{ opt.count }}
                </span>
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Przypisany Technik</label>
            <select
              :value="filterTech"
              @change="setFilterTech($event.target.value)"
              class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 focus:bg-white text-slate-800'"
            >
              <option value="">Wszyscy technicy (Cała Polska)</option>
              <option v-for="t in uniqueTechNames" :key="t" :value="t.toLowerCase()">{{ t }}</option>
            </select>
          </div>

          <div class="pt-3 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-400 mb-2">Widoczność napisów QP na mapie</label>
            <div
              class="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl border"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
            >
              <button
                v-for="lm in [
                  { id: 'AUTO', label: 'Auto (Region)' },
                  { id: 'TICKETS', label: 'Tylko zgłoszenia' },
                  { id: 'ALL', label: 'Zawsze widoczne' },
                  { id: 'NONE', label: 'Ukryte' }
                ]"
                :key="lm.id"
                type="button"
                @click="setLabelMode(lm.id)"
                class="py-2 px-2.5 rounded-lg text-[11px] font-black transition-all cursor-pointer"
                :class="labelVisibilityMode === lm.id
                  ? 'bg-[var(--acc)] text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800')"
              >
                {{ lm.label }}
              </button>
            </div>
          </div>
        </div>
      </template>

      <!-- =============================================================== -->
      <!-- STAN 2: TRYB TRAS LOGISTYCZNYCH (KOMPAKTOWY NA MOBILE + PC)     -->
      <!-- =============================================================== -->
      <template v-else-if="mapMode === 'logistics'">
        <button
          @click="mapMode = 'territory'"
          class="map-ui-card shrink-0 box-border backdrop-blur-xl border shadow-lg px-2.5 sm:px-3.5 rounded-xl font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-all flex items-center gap-1 sm:gap-1.5 text-[11.5px] sm:text-[12.5px] h-9 sm:h-[42px] whitespace-nowrap z-[100] relative cursor-pointer"
          :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-200' : 'bg-white/95 border-slate-200/90 text-slate-700'"
        >
          <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          <span class="sm:hidden">Mapa</span>
          <span class="hidden sm:inline">Mapa Terytoriów</span>
        </button>

        <!-- Szybki powrót do Harmonogramu -->
        <button
          @click="$emit('switch-view', 'schedule')"
          class="map-ui-card shrink-0 box-border backdrop-blur-xl border shadow-lg px-2.5 sm:px-3.5 rounded-xl font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-all flex items-center gap-1 sm:gap-1.5 text-[11.5px] sm:text-[12.5px] h-9 sm:h-[42px] whitespace-nowrap z-[100] relative cursor-pointer"
          :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-200' : 'bg-white/95 border-slate-200/90 text-slate-700'"
          title="Wróć jednym kliknięciem do Harmonogramu Serwisowego"
        >
          <svg class="w-4 h-4 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          <span class="sm:hidden">Grafik</span>
          <span class="hidden sm:inline">Harmonogram</span>
        </button>

        <!-- Główny pasek parametrów trasy (2 zwarte wiersze na telefonie / 1 linia na PC) -->
        <div
          class="map-ui-card w-full sm:w-auto backdrop-blur-xl border shadow-lg rounded-xl grid grid-cols-12 sm:flex sm:flex-wrap items-center p-1.5 sm:px-2 sm:py-1.5 sm:min-h-[42px] gap-1.5 sm:gap-2 z-[100] relative"
          :class="isDark ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-slate-200/90'"
        >
          <!-- Wybór technika -->
          <select
            id="route-tech-select"
            v-model="routeTech"
            class="col-span-5 sm:w-36 xl:w-44 h-8 sm:h-[30px] text-[11px] sm:text-xs font-extrabold border rounded-lg px-2 outline-none hover:border-[var(--acc)] focus:border-[var(--acc)] cursor-pointer truncate"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700 focus:bg-white'"
          >
            <option value="">-- Technik --</option>
            <option v-for="tech in availableRouteTechs" :key="tech.id" :value="tech.id">{{ tech.name }}</option>
          </select>

          <!-- Tygodniowy Selektor Okresu -->
          <div class="col-span-7 sm:w-auto flex items-center h-8 sm:h-[30px] min-w-0" @click.stop>
            <button
              type="button"
              @click="shiftRouteWeek(-1)"
              class="h-full w-7 shrink-0 rounded-l-lg border border-r-0 hover:text-[var(--acc)] flex items-center justify-center text-xs font-black cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-500'"
              title="Poprzedni tydzień"
            >◀</button>

            <button
              type="button"
              @click="isRoutePeriodOpen = !isRoutePeriodOpen"
              class="h-full flex-1 sm:flex-initial min-w-0 px-2 sm:px-3 border text-[11px] sm:text-xs font-extrabold flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer transition-colors whitespace-nowrap overflow-hidden"
              :class="isRoutePeriodOpen
                ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
                : (isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100 hover:bg-slate-800' : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-800')"
            >
              <svg class="hidden sm:block w-3.5 h-3.5 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span class="sm:hidden truncate">{{ activeRouteRange.mobileLabel }}</span>
              <span class="hidden sm:inline">{{ activeRouteRange.shortLabel }}</span>
              <span
                class="px-1.5 py-0.2 rounded border text-[9.5px] sm:text-[10px] font-mono font-black shrink-0"
                :class="[
                  isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200',
                  activeRangeVisitCount > 0 ? 'text-[var(--acc)]' : 'text-slate-400'
                ]"
              >
                {{ activeRangeVisitCount }}<span class="hidden sm:inline"> wiz.</span>
              </span>
            </button>

            <button
              type="button"
              @click="shiftRouteWeek(1)"
              class="h-full w-7 shrink-0 rounded-r-lg border border-l-0 hover:text-[var(--acc)] flex items-center justify-center text-xs font-black cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-500'"
              title="Następny tydzień"
            >▶</button>
          </div>

          <div class="w-px h-5 hidden sm:block" :class="isDark ? 'bg-slate-700' : 'bg-slate-200'"></div>

          <!-- Punkt Startowy -->
          <select
            id="route-start-select"
            v-model="routeStartType"
            class="col-span-7 sm:w-36 xl:w-44 h-8 sm:h-[30px] text-[11px] sm:text-xs font-extrabold text-[var(--acc)] bg-[var(--acc-soft)] border border-[var(--acc-border)] rounded-lg px-2 outline-none cursor-pointer truncate"
          >
            <option value="ZG">Baza: Zielona Góra</option>
            <option value="WAW">Baza: Warszawa</option>
            <option value="GPS">Start: Mój GPS</option>
            <option value="CUSTOM">Start: Własny adres...</option>
          </select>

          <button
            id="route-calc-btn"
            type="button"
            @click="triggerRouteCalculation"
            class="col-span-5 sm:w-auto sm:order-last h-8 sm:h-[30px] bg-[var(--acc)] hover:brightness-95 text-white font-black text-[10.5px] sm:text-[11px] uppercase tracking-wider px-3 sm:px-4 rounded-lg transition-all shadow-xs whitespace-nowrap active:scale-95 cursor-pointer"
          >
            <span class="sm:hidden">Wyznacz</span>
            <span class="hidden sm:inline">Wyznacz Trasę</span>
          </button>

          <input
            id="route-custom-address"
            v-show="routeStartType === 'CUSTOM'"
            v-model="routeCustomAddress"
            @keydown.enter.prevent="triggerRouteCalculation"
            type="text"
            placeholder="Np. Poznań, Główna 1"
            class="col-span-12 sm:w-48 h-8 sm:h-[30px] text-xs font-bold border border-[var(--acc-border)] rounded-lg px-3 outline-none focus:border-[var(--acc)] transition-all"
            :class="isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-white text-slate-700'"
          />
        </div>

        <!-- OKNO TYGODNI, ARCHIWUM ORAZ KALENDARZA ZAKRESÓW (BOTTOM SHEET NA MOBILE / POPOVER NA PC) -->
        <div
          v-if="isRoutePeriodOpen"
          class="sm:hidden fixed inset-0 bg-slate-950/55 backdrop-blur-xs z-[460]"
          @click.stop="isRoutePeriodOpen = false"
        ></div>
        <div
          v-if="isRoutePeriodOpen"
          @click.stop
          class="fixed sm:absolute inset-x-0 bottom-0 sm:inset-auto sm:top-[48px] sm:left-[260px] w-full sm:w-[405px] max-h-[84dvh] overflow-y-auto custom-scrollbar rounded-t-3xl sm:rounded-2xl shadow-2xl border p-4 z-[470] sm:z-[150] space-y-3.5 animate-fadeIn whitespace-normal"
          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.1rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="sm:hidden flex items-center justify-between border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <span class="text-xs font-black uppercase tracking-wider">Wybór okresu trasy</span>
            <button
              type="button"
              @click="isRoutePeriodOpen = false"
              class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 font-black cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
            >✕</button>
          </div>

          <!-- 1. Szybkie opcje domyślne -->
          <div>
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Domyślne okresy planowania</div>
            <div class="grid grid-cols-2 gap-1.5">
              <button
                v-for="preset in routeWeekPresets"
                :key="preset.mode"
                type="button"
                @click="selectRoutePreset(preset.mode)"
                class="p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-1.5"
                :class="routePeriodMode === preset.mode
                  ? 'border-[var(--acc)] bg-[var(--acc-soft)] shadow-2xs'
                  : (isDark ? 'border-slate-800 bg-[#0b1120]/70 hover:border-slate-700 text-slate-200' : 'border-slate-200/80 bg-slate-50/70 hover:bg-white text-slate-700')"
              >
                <div class="min-w-0">
                  <div class="text-[11px] font-black truncate">{{ preset.title }}</div>
                  <div class="text-[9.5px] font-mono font-bold text-slate-400 truncate">{{ preset.sub }}</div>
                </div>
                <span
                  class="px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-black shrink-0"
                  :class="[
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200/80',
                    preset.count > 0 ? 'text-[var(--acc)]' : 'text-slate-400'
                  ]"
                >
                  {{ preset.count }}
                </span>
              </button>
            </div>
          </div>

          <!-- 2. Przełącznik: Archiwum Tygodni vs Kalendarz -->
          <div
            class="flex p-1 rounded-xl border"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
          >
            <button
              type="button"
              @click="periodPopoverTab = 'WEEKS'"
              class="flex-1 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="periodPopoverTab === 'WEEKS'
                ? 'bg-[var(--acc)] text-white shadow-2xs'
                : 'text-slate-400 hover:text-slate-200'"
            >
              Tygodnie ({{ indexedScheduleWeeks.totalCount }})
            </button>
            <button
              type="button"
              @click="periodPopoverTab = 'CALENDAR'"
              class="flex-1 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="periodPopoverTab === 'CALENDAR'
                ? 'bg-[var(--acc)] text-white shadow-2xs'
                : 'text-slate-400 hover:text-slate-200'"
            >
              Kalendarz (Od – Do)
            </button>
          </div>

          <!-- ZAKŁADKA A: ZAPLANOWANE ORAZ ARCHIWALNE TYGODNIE -->
          <div v-if="periodPopoverTab === 'WEEKS'" class="max-h-60 overflow-y-auto custom-scrollbar pr-1 space-y-3">
            <div v-if="indexedScheduleWeeks.upcoming.length > 0">
              <div class="text-[9.5px] font-black uppercase tracking-widest text-[var(--acc)] mb-1.5 px-1">Zaplanowane nadchodzące tygodnie</div>
              <div class="space-y-1">
                <button
                  v-for="(wk, uIdx) in indexedScheduleWeeks.upcoming"
                  :key="wk.key"
                  type="button"
                  @click="selectSpecificIsoWeek(wk)"
                  class="w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer hover:border-[var(--acc)]"
                  :class="activeRouteRange.weekKey === wk.key
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                    : (isDark ? (uIdx % 2 === 0 ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-800 border-slate-700') : (uIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/65 border-slate-300/80'))"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="font-mono font-black text-xs">{{ wk.weekTitle }}</span>
                    <span class="text-[10.5px] font-semibold text-slate-400">({{ wk.shortRange }})</span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span v-if="wk.savedKm" class="text-[9.5px] font-mono font-bold text-slate-400 px-1.5 py-0.5 rounded border border-slate-500/25">{{ wk.savedKm }}</span>
                    <span class="px-2 py-0.5 rounded-md bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] text-[10px] font-mono font-black">{{ wk.visitCount }} wiz.</span>
                  </div>
                </button>
              </div>
            </div>

            <div>
              <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 mb-1.5 px-1">Archiwum tygodni</div>
              <div v-if="indexedScheduleWeeks.archive.length === 0" class="py-6 text-center text-xs font-bold text-slate-400 rounded-xl border border-dashed border-slate-500/30">
                Brak zapisanych tygodni archiwalnych dla wybranego filtra.
              </div>
              <div v-else class="space-y-1">
                <button
                  v-for="(wk, aIdx) in indexedScheduleWeeks.archive"
                  :key="wk.key"
                  type="button"
                  @click="selectSpecificIsoWeek(wk)"
                  class="w-full px-3 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer hover:border-[var(--acc)]"
                  :class="activeRouteRange.weekKey === wk.key
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                    : (isDark ? (aIdx % 2 === 0 ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-800 border-slate-700') : (aIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/65 border-slate-300/80'))"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="font-mono font-black text-xs">{{ wk.weekTitle }}</span>
                    <span class="text-[10.5px] font-semibold text-slate-400">({{ wk.shortRange }})</span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span v-if="wk.savedKm" class="text-[9.5px] font-mono font-bold text-[var(--acc)] bg-[var(--acc-soft)] px-1.5 py-0.5 rounded border border-[var(--acc-border)]">{{ wk.savedKm }}</span>
                    <span class="px-2 py-0.5 rounded-md border text-[10px] font-mono font-black" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'">{{ wk.visitCount }} wiz.</span>
                  </div>
                </button>
              </div>
            </div>
          </div>

          <!-- ZAKŁADKA B: WIZUALNY KALENDARZ WYBORU ZAKRESU -->
          <div v-else class="space-y-3">
            <div class="flex items-center justify-between px-1">
              <button type="button" @click="shiftCalendarMonth(-1)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg border text-xs font-black cursor-pointer hover:border-[var(--acc)]" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">◀</button>
              <span class="text-xs font-black uppercase tracking-wider">{{ calendarMonthTitle }}</span>
              <button type="button" @click="shiftCalendarMonth(1)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg border text-xs font-black cursor-pointer hover:border-[var(--acc)]" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">▶</button>
            </div>

            <div class="grid grid-cols-8 gap-1 text-center text-[9.5px] font-black uppercase text-slate-400">
              <span>Tydz</span>
              <span>Pn</span><span>Wt</span><span>Śr</span><span>Cz</span><span>Pt</span><span>So</span><span>Nd</span>
            </div>

            <div class="space-y-1">
              <div v-for="row in calendarGridRows" :key="row.weekInfo.key" class="grid grid-cols-8 gap-1 items-center">
                <button
                  type="button"
                  @click="selectSpecificIsoWeek(row.weekInfo)"
                  class="h-8 sm:h-7 rounded-md text-[9.5px] font-mono font-black hover:bg-[var(--acc)] hover:text-white transition-colors cursor-pointer"
                  :class="isDark ? 'bg-[#0b1120] text-slate-400' : 'bg-slate-100 text-slate-500'"
                  :title="`Wybierz cały ${row.weekInfo.weekTitle} (${row.weekInfo.shortRange})`"
                >
                  W{{ row.weekInfo.weekPadded }}
                </button>

                <button
                  v-for="cell in row.days"
                  :key="cell.iso"
                  type="button"
                  @click="onCalendarDayClick(cell.iso)"
                  class="h-8 sm:h-7 rounded-lg text-[11px] font-bold relative flex flex-col items-center justify-center transition-all cursor-pointer"
                  :class="[
                    cell.isEdge ? 'bg-[var(--acc)] text-white font-black shadow-2xs' :
                    cell.isInRange ? 'bg-[var(--acc-soft)] text-[var(--acc)] font-black' :
                    (cell.isCurrentMonth ? (isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100') : 'text-slate-400 opacity-45'),
                    cell.isToday && !cell.isEdge ? 'ring-1 ring-[var(--acc)]' : ''
                  ]"
                >
                  <span>{{ cell.dayNum }}</span>
                  <span
                    v-if="cell.hasVisits"
                    class="w-1 h-1 rounded-full absolute bottom-0.5"
                    :class="cell.isEdge ? 'bg-white' : 'bg-[var(--acc)]'"
                  ></span>
                </button>
              </div>
            </div>

            <div class="pt-2 border-t flex items-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <div class="flex-1">
                <span class="block text-[9px] font-black uppercase text-slate-400 mb-0.5">Zakres od:</span>
                <input type="date" v-model="customDateFrom" class="w-full h-9 sm:h-8 px-2 rounded-lg border text-[11px] font-bold" :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'" />
              </div>
              <div class="flex-1">
                <span class="block text-[9px] font-black uppercase text-slate-400 mb-0.5">Zakres do:</span>
                <input type="date" v-model="customDateTo" class="w-full h-9 sm:h-8 px-2 rounded-lg border text-[11px] font-bold" :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'" />
              </div>
              <button
                type="button"
                @click="applyCustomCalendarRange"
                class="h-9 sm:h-8 px-3 rounded-lg bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer shrink-0"
              >
                Zastosuj
              </button>
            </div>
          </div>
        </div>
      </template>

    </div>

    <!-- ZEWNĘTRZNY EDYTOR STREF -->
    <SectorEditor
      ref="sectorEditorRef"
      v-if="!(store.isLoading && store.stations.length === 0) && mapMode === 'territory'"
      class="transition-transform duration-300 ease-out"
      :isOpen="isSectorEditorOpen"
      :initialTab="sectorEditorTab"
      :sectors="store.techs"
      :regions="store.areas"
      :stations="store.stations"
      :hiddenTechs="store.hiddenTechs"
      :hiddenAreas="store.hiddenAreas"
      :mapInstance="map"
      :drawInstance="draw"
      :cachedRegionsFeatures="cachedRegionsFeatures"
      :countryPolygons="countryPolygons"
      @close="closeSectorEditor"
      @deleteSector="clearSectorGeom"
      @hardDeleteEntity="deleteEntityCompletely"
      @toggleVisibility="handleToggleVisibility"
      @createNewAreaVue="createNewAreaVue"
      @refreshData="refreshMapVue"
      @drawingStateChanged="syncDrawingBoundariesVisibility"
      @savingStateChanged="(val) => isSavingZone = val"
    />

    <!-- MENU KONTEKSTOWE NA MAPIE (Prawy Przycisk Myszy) -->
    <div
      v-if="contextMenu.show"
      :style="{ left: contextMenu.x + 'px', top: contextMenu.y + 'px' }"
      class="absolute z-[999999] backdrop-blur-xl border rounded-xl shadow-2xl p-2 w-64 animate-fadeIn"
      :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-700'"
    >
      <div class="px-3 py-2 border-b mb-1 flex items-center gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
        <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Opcje Mapy</span>
      </div>
      <div @click="handleContextMenuAction('add_station')" class="flex items-center gap-3 px-3 py-2.5 text-sm font-bold hover:bg-[var(--acc-soft)] hover:text-[var(--acc)] rounded-lg cursor-pointer transition-colors">
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
        Dodaj stację w tym miejscu
      </div>
      <div @click="handleContextMenuAction('edit_techs')" class="flex items-center gap-3 px-3 py-2.5 text-sm font-bold hover:bg-sky-500/15 hover:text-sky-500 rounded-lg cursor-pointer transition-colors">
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"></polygon><line x1="9" x2="9" y1="3" y2="18"></line><line x1="15" x2="15" y1="6" y2="21"></line></svg>
        Zarządzaj strefami techników
      </div>
      <div @click="handleContextMenuAction('edit_areas')" class="flex items-center gap-3 px-3 py-2.5 text-sm font-bold hover:bg-[var(--acc-soft)] hover:text-[var(--acc)] rounded-lg cursor-pointer transition-colors">
        <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
        Zarządzaj obszarami analitycznymi
      </div>
      <div class="border-t mt-1 pt-1" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <div @click="handleContextMenuAction('copy_coords')" class="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold hover:bg-[var(--acc-soft)] hover:text-[var(--acc)] rounded-lg cursor-pointer transition-colors">
          <span>Kopiuj GPS punktu</span>
          <span v-if="contextMenu.lat" class="font-mono text-[10px] text-slate-400">{{ contextMenu.lat.toFixed(5) }}, {{ contextMenu.lng.toFixed(5) }}</span>
        </div>
        <div @click="handleContextMenuAction('open_gmaps')" class="flex items-center justify-between gap-2 px-3 py-2 text-xs font-bold text-sky-500 hover:bg-sky-500/15 rounded-lg cursor-pointer transition-colors">
          <span>Podgląd w Google Maps / Satelita</span>
          <span>↗</span>
        </div>
      </div>
    </div>

    <!-- INTERAKTYWNA LEGENDA KOLORÓW PINEZEK I KLASTRÓW (LEWY DÓŁ) -->
    <div
      v-if="!(store.isLoading && store.stations.length === 0) && mapMode === 'territory'"
      class="absolute bottom-4 sm:bottom-6 left-3 sm:left-6 z-[55] transition-transform duration-300 ease-out"
    >
      <div
        class="map-ui-card backdrop-blur-xl border rounded-2xl shadow-lg overflow-hidden"
        :class="isDark ? 'bg-slate-900/92 border-slate-700 text-slate-200' : 'bg-white/92 border-slate-200/90 text-slate-700'"
      >
        <button
          type="button"
          @click="isLegendExpanded = !isLegendExpanded"
          class="w-full px-3.5 py-2 flex items-center justify-between gap-4 text-[11px] font-black uppercase tracking-wider cursor-pointer"
        >
          <span>Legenda mapy</span>
          <span class="text-slate-400 text-[10px]">{{ isLegendExpanded ? 'Zwiń ▼' : 'Pokaż ▲' }}</span>
        </button>

        <div v-if="isLegendExpanded" class="px-3.5 pb-3 pt-1 border-t space-y-1.5 text-[11px]" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <button
            type="button"
            @click="setFilterStatus(filterStatus === 'STATE_FAULT' ? '' : 'STATE_FAULT')"
            class="w-full flex items-center justify-between gap-4 py-1 px-1.5 rounded-lg cursor-pointer transition-colors"
            :class="filterStatus === 'STATE_FAULT' ? 'bg-red-500/15 font-black text-red-500' : 'font-bold hover:bg-slate-500/10'"
          >
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#ef4444] shrink-0"></span>Awaria / Do realizacji</span>
            <span class="font-mono text-[10px] text-slate-400">{{ mapLegendCounts.fault }}</span>
          </button>

          <button
            type="button"
            @click="setFilterStatus(filterStatus === 'TICK_OCZEKUJE_CZESCI' ? '' : 'TICK_OCZEKUJE_CZESCI')"
            class="w-full flex items-center justify-between gap-4 py-1 px-1.5 rounded-lg cursor-pointer transition-colors"
            :class="filterStatus === 'TICK_OCZEKUJE_CZESCI' ? 'bg-amber-500/15 font-black text-amber-500' : 'font-bold hover:bg-slate-500/10'"
          >
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#f59e0b] shrink-0"></span>Oczekuje na części</span>
            <span class="font-mono text-[10px] text-slate-400">{{ mapLegendCounts.parts }}</span>
          </button>

          <button
            type="button"
            @click="setFilterStatus(filterStatus === 'STATE_INSPECT' ? '' : 'STATE_INSPECT')"
            class="w-full flex items-center justify-between gap-4 py-1 px-1.5 rounded-lg cursor-pointer transition-colors"
            :class="filterStatus === 'STATE_INSPECT' ? 'bg-sky-500/15 font-black text-sky-500' : 'font-bold hover:bg-slate-500/10'"
          >
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded-full bg-[#0284c7] shrink-0"></span>Przegląd / Uruchomienie</span>
            <span class="font-mono text-[10px] text-slate-400">{{ mapLegendCounts.inspect }}</span>
          </button>

          <button
            type="button"
            @click="setFilterStatus(filterStatus === 'STATE_OK' ? '' : 'STATE_OK')"
            class="w-full flex items-center justify-between gap-4 py-1 px-1.5 rounded-lg cursor-pointer transition-colors"
            :class="filterStatus === 'STATE_OK' ? 'bg-[var(--acc-soft)] font-black text-[var(--acc)]' : 'font-bold hover:bg-slate-500/10'"
          >
            <span class="flex items-center gap-2"><span class="w-3 h-3 rounded-full shrink-0" :style="{ backgroundColor: activeAccentHex }"></span>Stacja / grupa sprawna</span>
            <span class="font-mono text-[10px] text-slate-400">{{ mapLegendCounts.ok }}</span>
          </button>

          <button
            type="button"
            @click="setFilterStatus(filterStatus === 'SCHED_PLANNED' ? '' : 'SCHED_PLANNED')"
            class="w-full flex items-center justify-between gap-4 py-1 px-1.5 rounded-lg cursor-pointer border-t pt-1.5 transition-colors"
            :class="[
              isDark ? 'border-slate-800' : 'border-slate-100',
              filterStatus === 'SCHED_PLANNED' ? 'bg-emerald-500/15 font-black text-emerald-500' : 'font-bold hover:bg-slate-500/10'
            ]"
          >
            <span class="flex items-center gap-2">
              <span class="w-3 h-3 rounded-full bg-white border-[3px] shrink-0" :class="isDark ? 'border-emerald-400' : 'border-[#0f172a]'"></span>
              Wizyta w Harmonogramie
            </span>
            <span class="font-mono text-[10px] text-slate-400">{{ mapLegendCounts.scheduled }}</span>
          </button>

          <div class="text-[9.5px] font-semibold text-slate-400 pt-1 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            Kliknij kółko z liczbą, aby rozbić grupę i zobaczyć listę stacji po prawej.
          </div>
        </div>
      </div>
    </div>

    <!-- MODE 1: INFO STACJI I ZAWARTOŚĆ KLASTRA (TERRITORY) -->
    <StationInfoPanel
      v-if="mapMode === 'territory'"
      ref="stationInfoPanelRef"
      @editStation="(data) => stationFormModalRef.open(true, data.gps_lat, data.gps_lng, data)"
      @openTicket="handleOpenTicket"
      @focusStation="handleFocusStationFromPanel"
      @expandCluster="handleExpandClusterFromPanel"
      @openAnalytics="openStationAnalyticsFromMap"
      @open-analytics="openStationAnalyticsFromMap"
    />

    <!-- MODE 2: PANEL TRASY (LOGISTICS — SPIĘTY Z HARMONOGRAMEM) -->
    <LogisticsRouteView
      v-if="mapMode === 'logistics'"
      ref="logisticsRouteRef"
      class="absolute inset-0 z-10"
      :is-sidebar-expanded="isSidebarExpanded"
      :techs="availableRouteTechs"
      :stations="store.stations"
      :tickets="mergedMapTickets"
      :calendar-events="scheduleStore.events"
      :selected-tech-id="routeTech"
      :date-from="activeRouteRange.from"
      :date-to="activeRouteRange.to"
      :period-label="activeRouteRange.label"
      :week-key="activeRouteRange.weekKey"
      :suggested-archive-week="latestActiveWeekSuggestion"
      :start-type="routeStartType"
      :custom-start-address="routeCustomAddress"
      @map-click="isRoutePeriodOpen = false"
      @select-week="selectSpecificIsoWeek"
      @route-calculated="handleRouteCalculatedArchive"
      @sync-jump-context="applyLogisticsJumpPayload"
    />

    <StationFormModal ref="stationFormModalRef" />

    <StationAnalyticsModal
      :show="showAnalyticsModal"
      :stationQp="analyticsQp"
      @close="showAnalyticsModal = false"
    />

    <TicketsFormModal
      :show="showAddTicketModal"
      :prefilledQp="prefilledQp"
      @close="showAddTicketModal = false"
      @save="saveNewTicket"
    />

    <ConfirmModal
      :show="mapConfirmModal.show"
      :title="mapConfirmModal.title"
      :message="mapConfirmModal.message"
      :confirmText="mapConfirmModal.confirmText"
      :variant="mapConfirmModal.variant"
      @cancel="mapConfirmModal.show = false"
      @confirm="executeMapConfirm"
    />

    <!-- POWIADOMIENIE TOAST (na mobile uniesione nad Dolny Dok) -->
    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[38000] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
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
import { ref, computed, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue'
import { useMapStore } from '../../stores/useMapStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'
import SectorEditor from '../../composables/SectorEditor.vue'

import StationFormModal from '../../modals/StationFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'
import StationInfoPanel from '../../components/StationInfoPanel.vue'
import TicketsFormModal from '../../modals/TicketsFormModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import LogisticsRouteView from './LogisticsRouteView.vue'

import * as turf from '@turf/turf'
import * as maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import MapboxDraw from '@mapbox/mapbox-gl-draw'
import '@mapbox/mapbox-gl-draw/dist/mapbox-gl-draw.css'

defineProps({ isSidebarExpanded: Boolean })
defineEmits(['switch-view'])

const store = useMapStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()

const {
  isDark,
  canManage,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()
const { getAutoTicketStatusInfo } = useTicketAutoStatus()

const toast = ref({ show: false, msg: '' })
const showToast = (msg, duration = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

const isLegendExpanded = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
const isLocatingUser = ref(false)
const mapContainer = ref(null)
const map = shallowRef(null)
const draw = shallowRef(null)
const sectorEditorRef = ref(null)

const stationFormModalRef = ref(null)
const stationInfoPanelRef = ref(null)
const logisticsRouteRef = ref(null)

const isSavingZone = ref(false)
const showSectors = ref(true)
const isSectorEditorOpen = ref(false)
const sectorEditorTab = ref('technicians')

const mapMode = ref('territory')
const routeStartType = ref('ZG')
const routeCustomAddress = ref('')

const activeMenu = ref(null)
const activeDropdown = ref(null)

const cachedRegionsFeatures = ref([])
const countryPolygons = ref([])
const hoveredBoundaryIds = ref([])
const hoveredStateId = ref(null)

const filterStatus = ref('')
const filterTech = ref('')
const routeTech = ref('')

// Natychmiastowa pula techników (łączy dane Mapy i Harmonogramu w 0 ms bez czekania na getMapData)
const availableRouteTechs = computed(() =>
  store.techs?.length > 0 ? store.techs : (scheduleStore.techList || [])
)

const mergedMapTickets = computed(() => {
  const primary = ticketsStore.tickets || []
  const secondary = scheduleStore.tickets || []
  if (secondary.length === 0) return primary

  const mapByKey = new Map()
  const getKey = (t) => String(t.ticket_code || t.ekoen_code || t.ticket_number || t.t_code || t.id || t.t_id || '').trim().toLowerCase()

  secondary.forEach(t => {
    const k = getKey(t)
    if (k) mapByKey.set(k, t)
  })
  primary.forEach(t => {
    const k = getKey(t)
    if (k) mapByKey.set(k, { ...(mapByKey.get(k) || {}), ...t })
  })

  return Array.from(mapByKey.values())
})

// ============================================================================
// SYSTEM TYGODNIOWY ISO + KALENDARZ ZAKRESÓW + PRZECHWYTYWANIE SKOKU Z GRAFIKU
// ============================================================================
const pad2Num = (n) => String(n).padStart(2, '0')
const toLocalIsoStr = (d) => `${d.getFullYear()}-${pad2Num(d.getMonth() + 1)}-${pad2Num(d.getDate())}`
const parseLocalIsoDate = (iso) => {
  const [y, m, d] = String(iso || '').split('-').map(Number)
  return (!y || !m || !d) ? new Date() : new Date(y, m - 1, d)
}
const formatDayMonth = (iso) => {
  const p = String(iso || '').split('-')
  return p.length === 3 ? `${p[2]}.${p[1]}` : iso
}

function getIsoWeekInfo(dateObj) {
  const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate())
  const dayNum = d.getDay() || 7
  const monday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayNum + 1)
  const sunday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6)
  const thursday = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 3)

  const isoYear = thursday.getFullYear()
  const jan4 = new Date(isoYear, 0, 4)
  const jan4Day = jan4.getDay() || 7
  const firstMonday = new Date(isoYear, 0, 4 - jan4Day + 1)
  const weekNo = 1 + Math.round((monday.getTime() - firstMonday.getTime()) / (7 * 86400000))
  const weekPadded = pad2Num(weekNo)

  const startIso = toLocalIsoStr(monday)
  const endIso = toLocalIsoStr(sunday)
  const shortRange = `${pad2Num(monday.getDate())}.${pad2Num(monday.getMonth() + 1)}–${pad2Num(sunday.getDate())}.${pad2Num(sunday.getMonth() + 1)}`
  const weekTitle = `${isoYear} Week ${weekPadded}`

  return {
    key: `${isoYear}-W${weekPadded}`,
    isoYear,
    weekNo,
    weekPadded,
    startIso,
    endIso,
    shortRange,
    weekTitle
  }
}

const isRoutePeriodOpen = ref(false)
const periodPopoverTab = ref('WEEKS')
const routePeriodMode = ref('THIS_WEEK')
const selectedSpecificWeek = ref(getIsoWeekInfo(new Date()))

const initNowInfo = getIsoWeekInfo(new Date())
const customDateFrom = ref(initNowInfo.startIso)
const customDateTo = ref(initNowInfo.endIso)
const rangeClickStep = ref(0)
const calendarCursorMonth = ref(new Date(new Date().getFullYear(), new Date().getMonth(), 1))

// Dopasowanie technika po ID lub imieniu i nazwisku
const resolveTechIdForRoute = (rawTech) => {
  if (!rawTech || rawTech === 'ALL') return ''
  const needle = String(rawTech).trim().toLowerCase()
  const hit = availableRouteTechs.value.find(
    t => String(t.id || '').trim().toLowerCase() === needle || String(t.name || '').trim().toLowerCase() === needle
  )
  return hit ? hit.id : String(rawTech).trim()
}

// Bezpośredni odbiór skoku z przycisku "Trasy Logistyczne" w Harmonogramie (wykonywany w 0 ms już w setupie!)
function applyLogisticsJumpPayload(payload) {
  if (!payload) return
  mapMode.value = 'logistics'

  // Wyczyszczenie ewentualnego artefaktu z requestMapJump, żeby nie cofnął trybu na 'territory'
  if (settingsStore.pendingMapJump && (!settingsStore.pendingMapJump.id || settingsStore.pendingMapJump.__openLogistics)) {
    settingsStore.pendingMapJump = null
  }
  settingsStore.pendingLogisticsJump = null
  try { localStorage.removeItem('EKOEN_LOGISTICS_JUMP') } catch (_) {}

  if (payload.techId !== undefined) {
    routeTech.value = resolveTechIdForRoute(payload.techId)
  }

  if (payload.dateFrom) {
    const wk = getIsoWeekInfo(parseLocalIsoDate(payload.dateFrom))
    const curWk = getIsoWeekInfo(new Date())
    if (wk.key === curWk.key && (!payload.dateTo || payload.dateTo === wk.endIso)) {
      routePeriodMode.value = 'THIS_WEEK'
    } else if (!payload.dateTo || payload.dateTo === wk.endIso) {
      selectedSpecificWeek.value = wk
      routePeriodMode.value = 'WEEK'
    } else {
      customDateFrom.value = payload.dateFrom
      customDateTo.value = payload.dateTo
      routePeriodMode.value = 'CUSTOM'
    }
  }
}

// Sprawdzenie skoku synchronicznie jeszcze przed pierwszym renderem MapView (zero mignięcia mapy terytoriów)
;(() => {
  let initialJump = settingsStore.pendingLogisticsJump || null
  if (!initialJump) {
    try {
      const raw = localStorage.getItem('EKOEN_LOGISTICS_JUMP')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && (!parsed.ts || Date.now() - parsed.ts < 60000)) {
          initialJump = parsed
        }
      }
    } catch (_) {}
  }
  if (initialJump) {
    applyLogisticsJumpPayload(initialJump)
  }
})()

// Jeśli lista techników doładowała się chwilę później, dopinamy dokładne ID wybranego technika
watch(availableRouteTechs, (list) => {
  if (routeTech.value && list.length > 0) {
    routeTech.value = resolveTechIdForRoute(routeTech.value)
  }
})

const onWindowOpenLogistics = (ev) => {
  if (ev?.detail) applyLogisticsJumpPayload(ev.detail)
  else mapMode.value = 'logistics'
}

const loadSavedWeekArchiveMap = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('EKOEN_LOGISTICS_UI')) || {}
    return saved.week_archive_stats || {}
  } catch (_) { return {} }
}
const savedWeekArchiveMap = ref(loadSavedWeekArchiveMap())

const techVisitDatesCountMap = computed(() => {
  const countsByIso = new Map()
  const selectedObj = availableRouteTechs.value.find(t => String(t.id) === String(routeTech.value))
  const selIdLow = String(routeTech.value || '').toLowerCase().trim()
  const selNameLow = String(selectedObj?.name || '').toLowerCase().trim()

  ;(scheduleStore.events || []).forEach(ev => {
    if (!ev.start_time) return
    const evType = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase()
    if (evType === 'absence') return

    if (selIdLow) {
      const evTech = String(ev.technician_id || '').toLowerCase().trim()
      const evTechExt = String(ev.extendedProps?.technicianName || '').toLowerCase().trim()
      if (evTech !== selIdLow && (!selNameLow || (evTech !== selNameLow && evTechExt !== selNameLow))) return
    }

    const d = new Date(String(ev.start_time).replace(' ', 'T'))
    if (!isNaN(d.getTime())) {
      const iso = toLocalIsoStr(d)
      countsByIso.set(iso, (countsByIso.get(iso) || 0) + 1)
    }
  })

  return countsByIso
})

const countVisitsBetween = (fromIso, toIso) => {
  let sum = 0
  techVisitDatesCountMap.value.forEach((cnt, dIso) => {
    if (dIso >= fromIso && dIso <= toIso) sum += cnt
  })
  return sum
}

const routeWeekPresets = computed(() => {
  const now = new Date()
  const w0 = getIsoWeekInfo(now)
  const w1 = getIsoWeekInfo(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7))
  const w2 = getIsoWeekInfo(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 14))
  const todayIso = toLocalIsoStr(now)
  const plus6Iso = toLocalIsoStr(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 6))

  return [
    { mode: 'THIS_WEEK', title: 'Bieżący tydzień', sub: `${w0.weekTitle} (${w0.shortRange})`, from: w0.startIso, to: w0.endIso, weekKey: w0.key, count: countVisitsBetween(w0.startIso, w0.endIso) },
    { mode: 'NEXT_WEEK', title: 'Przyszły tydzień', sub: `${w1.weekTitle} (${w1.shortRange})`, from: w1.startIso, to: w1.endIso, weekKey: w1.key, count: countVisitsBetween(w1.startIso, w1.endIso) },
    { mode: 'PLUS2_WEEK', title: 'Za 2 tygodnie', sub: `${w2.weekTitle} (${w2.shortRange})`, from: w2.startIso, to: w2.endIso, weekKey: w2.key, count: countVisitsBetween(w2.startIso, w2.endIso) },
    { mode: 'UPCOMING_7D', title: 'Najbliższe 7 dni', sub: `${formatDayMonth(todayIso)}–${formatDayMonth(plus6Iso)}`, from: todayIso, to: plus6Iso, weekKey: '', count: countVisitsBetween(todayIso, plus6Iso) }
  ]
})

const indexedScheduleWeeks = computed(() => {
  const weeksMap = new Map()
  const currentWeek = getIsoWeekInfo(new Date())
  const techPrefix = routeTech.value ? `${routeTech.value}_` : 'ALL_'

  techVisitDatesCountMap.value.forEach((cnt, dIso) => {
    const info = getIsoWeekInfo(parseLocalIsoDate(dIso))
    if (!weeksMap.has(info.key)) {
      const savedEntry = savedWeekArchiveMap.value[`${techPrefix}${info.key}`] || savedWeekArchiveMap.value[info.key]
      weeksMap.set(info.key, {
        ...info,
        visitCount: 0,
        savedKm: savedEntry?.kmText || ''
      })
    }
    weeksMap.get(info.key).visitCount += cnt
  })

  Object.values(savedWeekArchiveMap.value || {}).forEach(arch => {
    if (!arch?.weekKey || !arch?.startIso) return
    if (routeTech.value && arch.techId && String(arch.techId) !== String(routeTech.value)) return
    if (!weeksMap.has(arch.weekKey)) {
      const info = getIsoWeekInfo(parseLocalIsoDate(arch.startIso))
      weeksMap.set(info.key, {
        ...info,
        visitCount: arch.stopsCount || 0,
        savedKm: arch.kmText || ''
      })
    }
  })

  const upcoming = []
  const archive = []

  weeksMap.forEach((wk) => {
    if (wk.startIso >= currentWeek.startIso) upcoming.push(wk)
    else archive.push(wk)
  })

  upcoming.sort((a, b) => a.startIso.localeCompare(b.startIso))
  archive.sort((a, b) => b.startIso.localeCompare(a.startIso))

  return {
    upcoming,
    archive,
    totalCount: upcoming.length + archive.length
  }
})

const latestActiveWeekSuggestion = computed(() => {
  if (indexedScheduleWeeks.value.upcoming.length > 0) return indexedScheduleWeeks.value.upcoming[0]
  if (indexedScheduleWeeks.value.archive.length > 0) return indexedScheduleWeeks.value.archive[0]
  return null
})

const activeRouteRange = computed(() => {
  const presetHit = routeWeekPresets.value.find(p => p.mode === routePeriodMode.value)
  if (presetHit) {
    const shortWk = presetHit.weekKey ? `W${presetHit.weekKey.split('W')[1]} • ${formatDayMonth(presetHit.from)}–${formatDayMonth(presetHit.to)}` : `7d (${presetHit.sub})`
    return {
      from: presetHit.from,
      to: presetHit.to,
      weekKey: presetHit.weekKey,
      label: `${presetHit.title} — ${presetHit.sub}`,
      shortLabel: presetHit.mode === 'UPCOMING_7D' ? `7 dni (${presetHit.sub})` : presetHit.sub,
      mobileLabel: shortWk
    }
  }

  if (routePeriodMode.value === 'CUSTOM') {
    const f = customDateFrom.value <= customDateTo.value ? customDateFrom.value : customDateTo.value
    const t = customDateFrom.value <= customDateTo.value ? customDateTo.value : customDateFrom.value
    return {
      from: f,
      to: t,
      weekKey: `CUSTOM_${f}_${t}`,
      label: `Wybrany zakres: ${formatDayMonth(f)} – ${formatDayMonth(t)}.${f.slice(0, 4)}`,
      shortLabel: `Zakres: ${formatDayMonth(f)}–${formatDayMonth(t)}`,
      mobileLabel: `${formatDayMonth(f)}–${formatDayMonth(t)}`
    }
  }

  const wk = selectedSpecificWeek.value || getIsoWeekInfo(new Date())
  return {
    from: wk.startIso,
    to: wk.endIso,
    weekKey: wk.key,
    label: `${wk.weekTitle} (${wk.shortRange})`,
    shortLabel: `${wk.weekTitle} (${wk.shortRange})`,
    mobileLabel: `W${wk.weekPadded} • ${wk.shortRange}`
  }
})

const activeRangeVisitCount = computed(() =>
  countVisitsBetween(activeRouteRange.value.from, activeRouteRange.value.to)
)

const selectRoutePreset = (mode) => {
  routePeriodMode.value = mode
  isRoutePeriodOpen.value = false
}

const selectSpecificIsoWeek = (weekObj) => {
  if (!weekObj) return
  const resolved = weekObj.startIso ? getIsoWeekInfo(parseLocalIsoDate(weekObj.startIso)) : weekObj
  selectedSpecificWeek.value = resolved
  routePeriodMode.value = 'WEEK'
  isRoutePeriodOpen.value = false
}

const shiftRouteWeek = (dir) => {
  const baseMonday = parseLocalIsoDate(activeRouteRange.value.from)
  baseMonday.setDate(baseMonday.getDate() + dir * 7)
  selectedSpecificWeek.value = getIsoWeekInfo(baseMonday)
  routePeriodMode.value = 'WEEK'
}

const MONTH_NAMES_PL = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień']
const calendarMonthTitle = computed(() =>
  `${MONTH_NAMES_PL[calendarCursorMonth.value.getMonth()]} ${calendarCursorMonth.value.getFullYear()}`
)

const shiftCalendarMonth = (delta) => {
  const d = calendarCursorMonth.value
  calendarCursorMonth.value = new Date(d.getFullYear(), d.getMonth() + delta, 1)
}

const calendarGridRows = computed(() => {
  const firstDay = new Date(calendarCursorMonth.value.getFullYear(), calendarCursorMonth.value.getMonth(), 1)
  const firstWeekMonday = parseLocalIsoDate(getIsoWeekInfo(firstDay).startIso)
  const todayIso = toLocalIsoStr(new Date())
  const rFrom = customDateFrom.value <= customDateTo.value ? customDateFrom.value : customDateTo.value
  const rTo = customDateFrom.value <= customDateTo.value ? customDateTo.value : customDateFrom.value

  const rows = []
  for (let w = 0; w < 6; w++) {
    const rowMonday = new Date(firstWeekMonday.getFullYear(), firstWeekMonday.getMonth(), firstWeekMonday.getDate() + w * 7)
    const weekInfo = getIsoWeekInfo(rowMonday)
    const days = []

    for (let i = 0; i < 7; i++) {
      const dt = new Date(rowMonday.getFullYear(), rowMonday.getMonth(), rowMonday.getDate() + i)
      const iso = toLocalIsoStr(dt)
      days.push({
        iso,
        dayNum: dt.getDate(),
        isCurrentMonth: dt.getMonth() === calendarCursorMonth.value.getMonth(),
        isToday: iso === todayIso,
        hasVisits: techVisitDatesCountMap.value.has(iso),
        isEdge: iso === rFrom || iso === rTo,
        isInRange: iso > rFrom && iso < rTo
      })
    }
    rows.push({ weekInfo, days })
  }
  return rows
})

const onCalendarDayClick = (iso) => {
  if (rangeClickStep.value === 0) {
    customDateFrom.value = iso
    customDateTo.value = iso
    rangeClickStep.value = 1
  } else {
    if (iso < customDateFrom.value) {
      customDateTo.value = customDateFrom.value
      customDateFrom.value = iso
    } else {
      customDateTo.value = iso
    }
    rangeClickStep.value = 0
    routePeriodMode.value = 'CUSTOM'
  }
}

const applyCustomCalendarRange = () => {
  if (!customDateFrom.value || !customDateTo.value) return
  if (customDateTo.value < customDateFrom.value) {
    const tmp = customDateFrom.value
    customDateFrom.value = customDateTo.value
    customDateTo.value = tmp
  }
  rangeClickStep.value = 0
  routePeriodMode.value = 'CUSTOM'
  isRoutePeriodOpen.value = false
}

const handleRouteCalculatedArchive = (summary) => {
  if (!summary || !summary.weekKey || summary.weekKey.startsWith('CUSTOM_')) return
  const techKey = summary.techId ? `${summary.techId}_${summary.weekKey}` : summary.weekKey
  const nextMap = {
    ...savedWeekArchiveMap.value,
    [techKey]: {
      weekKey: summary.weekKey,
      startIso: activeRouteRange.value.from,
      techId: summary.techId || '',
      kmText: summary.distanceText || '',
      stopsCount: summary.stopsCount || 0,
      updatedAt: new Date().toISOString()
    }
  }
  savedWeekArchiveMap.value = nextMap

  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_LOGISTICS_UI')) || {}
    settingsStore.syncModuleState('logisticsUi', {
      ...existing,
      week_archive_stats: nextMap
    }, 'EKOEN_LOGISTICS_UI')
  } catch (_) {}
}

function triggerRouteCalculation() {
  if (logisticsRouteRef.value && typeof logisticsRouteRef.value.calculateOptimalRoute === 'function') {
    logisticsRouteRef.value.calculateOptimalRoute()
  }
}

const contextMenu = ref({ show: false, x: 0, y: 0, lat: null, lng: null })

let autoRefreshInterval = null

function startAutoRefresh() {
  if (autoRefreshInterval) clearInterval(autoRefreshInterval)
  autoRefreshInterval = setInterval(() => {
    const isDrawing = sectorEditorRef.value && sectorEditorRef.value.isDrawing()
    if (!isDrawing && !isSavingZone.value) {
      store.fetchMapData(true)
    }
  }, 60000)
}

function toggleMenu(menu) {
  activeMenu.value = activeMenu.value === menu ? null : menu
  activeDropdown.value = null
}

function toggleSectors() {
  showSectors.value = !showSectors.value
  if (map.value && map.value.getLayer('saved-sectors-layer')) {
    const visibility = showSectors.value ? 'visible' : 'none'
    map.value.setLayoutProperty('saved-sectors-layer', 'visibility', visibility)
    map.value.setLayoutProperty('saved-sectors-outline', 'visibility', visibility)
    if (map.value.getLayer('saved-regions-layer')) {
      map.value.setLayoutProperty('saved-regions-layer', 'visibility', visibility)
      map.value.setLayoutProperty('saved-regions-outline', 'visibility', visibility)
    }
  }
}

function openSectorEditorFromUI() {
  sectorEditorTab.value = 'technicians'
  isSectorEditorOpen.value = true
  if (!showSectors.value) toggleSectors()
}

function closeSectorEditor() {
  isSectorEditorOpen.value = false
  if (sectorEditorRef.value && sectorEditorRef.value.isDrawing()) {
    sectorEditorRef.value.cancelDrawing()
  }
}

function handleContextMenuAction(action) {
  const { lat, lng } = contextMenu.value
  contextMenu.value.show = false
  if (action === 'add_station') openAddStation(lat, lng)
  else if (action === 'edit_techs') { sectorEditorTab.value = 'technicians'; isSectorEditorOpen.value = true; if (!showSectors.value) toggleSectors() }
  else if (action === 'edit_areas') { sectorEditorTab.value = 'regions'; isSectorEditorOpen.value = true; if (!showSectors.value) toggleSectors() }
  else if (action === 'copy_coords' && lat != null && lng != null) {
    navigator.clipboard?.writeText(`${lat.toFixed(6)}, ${lng.toFixed(6)}`).then(() => {
      showToast(`Skopiowano GPS: ${lat.toFixed(5)}, ${lng.toFixed(5)}`, 2000)
    })
  } else if (action === 'open_gmaps' && lat != null && lng != null) {
    window.open(`https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lng.toFixed(6)}`, '_blank')
  }
}

function openAddStation(lat = null, lng = null) {
  const hasExplicitCoords = typeof lat === 'number' && !isNaN(lat) && typeof lng === 'number' && !isNaN(lng)
  if (stationFormModalRef.value) {
    stationFormModalRef.value.open(
      false,
      hasExplicitCoords ? Number(lat.toFixed(6)) : null,
      hasExplicitCoords ? Number(lng.toFixed(6)) : null
    )
    if (!hasExplicitCoords && stationFormModalRef.value.form) {
      stationFormModalRef.value.form.gps_lat = ''
      stationFormModalRef.value.form.gps_lng = ''
    }
  }
}

function openStationInfoPanel(stationId) {
  if (stationInfoPanelRef.value) {
    stationInfoPanelRef.value.open(stationId)
  }
}

const showAddTicketModal = ref(false)
const prefilledQp = ref('')
const showAnalyticsModal = ref(false)
const analyticsQp = ref('')

function openStationAnalyticsFromMap(qpOrStation) {
  const raw = (qpOrStation && typeof qpOrStation === 'object')
    ? (qpOrStation.shortQp || qpOrStation.public_id || qpOrStation.name || qpOrStation.id)
    : qpOrStation
  const shortCode = getShortQpMap(raw) || String(raw || '').trim()
  if (!shortCode) return
  analyticsQp.value = shortCode
  showAnalyticsModal.value = true
}

function handleOpenTicket(stationId) {
  const s = store.stations.find(st => String(st.id) === String(stationId))
  if (s) {
    const rawId = s.public_id || s.name || s.id || ''
    prefilledQp.value = rawId.includes('-') ? rawId.split('-').slice(0, 2).join('-') : rawId
  } else {
    prefilledQp.value = ''
  }

  if (stationInfoPanelRef.value) stationInfoPanelRef.value.close()
  showAddTicketModal.value = true
}

function saveNewTicket(ticketPayload) {
  ticketsStore.saveTicketToBase(ticketPayload)
  showAddTicketModal.value = false
  showToast('Utworzono nowe zgłoszenie!')
  setTimeout(() => store.fetchMapData(true), 2000)
}

function refreshMapVue() {
  store.fetchMapData(true)
}

function isEntityHidden(collection, id) {
  if (!collection) return false
  if (typeof collection.has === 'function') return collection.has(id)
  if (Array.isArray(collection)) return collection.includes(id)
  return false
}

function handleToggleVisibility(id, type) {
  if (type === 'technician') {
    store.toggleTechVisibility(id)
    setTimeout(() => {
      settingsStore.syncModuleState('hiddenTechs', Array.from(store.hiddenTechs), 'ekoen_hidden_techs')
    }, 50)
  } else {
    store.toggleAreaVisibility(id)
    setTimeout(() => {
      settingsStore.syncModuleState('hiddenAreas', Array.from(store.hiddenAreas), 'ekoen_hidden_areas')
    }, 50)
  }
}

const mapConfirmModal = ref({
  show: false,
  title: 'Wymagane potwierdzenie',
  message: '',
  confirmText: 'Zatwierdź',
  variant: 'danger',
  onConfirm: null
})

function executeMapConfirm() {
  const fn = mapConfirmModal.value.onConfirm
  mapConfirmModal.value.show = false
  mapConfirmModal.value.onConfirm = null
  if (typeof fn === 'function') fn()
}

// Optymistyczne czyszczenie obrysu w 0 ms przez kolejkę FIFO w useMapStore (z apkowym ConfirmModal)
function clearSectorGeom(id, type) {
  const entity = type === 'technician'
    ? (store.techs || []).find(t => String(t.id) === String(id))
    : (store.areas || []).find(a => String(a.id) === String(id))
  const label = entity?.name ? ` (${entity.name})` : ''

  mapConfirmModal.value = {
    show: true,
    title: 'Wyczyścić obrys z mapy?',
    message: `Czy na pewno chcesz wyczyścić obrys terytorium${label} z mapy? Sam rekord w bazie pozostanie nienaruszony.`,
    confirmText: 'Wyczyść obrys',
    variant: 'danger',
    onConfirm: () => {
      store.saveGeometryToCloud(
        id,
        type === 'technician' ? 'tech' : 'area',
        '',
        () => showToast('Wyczyszczono obrys strefy!'),
        (err) => showToast(`Cofnięto zmianę: ${err?.message || err}`, 3200)
      )
    }
  }
}

function deleteEntityCompletely(id, type) {
  if (type !== 'area') return
  const areaObj = (store.areas || []).find(a => String(a.id) === String(id))
  const label = areaObj?.name ? ` „${areaObj.name}”` : ''

  mapConfirmModal.value = {
    show: true,
    title: 'Usunąć obszar analityczny?',
    message: `Czy na pewno chcesz usunąć obszar${label} z bazy danych?`,
    confirmText: 'Usuń obszar',
    variant: 'danger',
    onConfirm: () => {
      store.deleteAreaFromCloud(
        id,
        () => showToast('Obszar analityczny usunięty!'),
        (err) => showToast(`Błąd usuwania: ${err?.message || err}`, 3200)
      )
    }
  }
}

// Optymistyczne dodawanie obszaru w 0 ms bez blokowania ekranu
function createNewAreaVue(name) {
  const newId = 'area_' + Date.now()
  store.createAreaInCloud(
    newId,
    name,
    activeAccentHex.value,
    () => showToast(`Utworzono obszar: ${name}`),
    (err) => showToast(`Błąd tworzenia obszaru: ${err?.message || err}`, 3200)
  )
}

const uniqueTechNames = computed(() => {
  const names = new Set()
  store.techs.forEach(t => { if (t.name) names.add(t.name.trim()) })
  store.stations.forEach(s => {
    const techVal = s.ticket_technician || s.technician_name || s.technician || ''
    if (techVal) techVal.split(',').forEach(x => { if (x.trim()) names.add(x.trim()) })
  })
  return Array.from(names).sort()
})

const mapSearchQuery = ref('')
const isSearchDropdownOpen = ref(false)
const labelVisibilityMode = ref('AUTO')
const visibleStationsCount = ref(0)

function getStatusLabel(val) {
  if (val === 'HAS_TICKET') return 'Wszystkie zgłoszenia'
  if (val === 'STATE_FAULT') return 'Awaria / Do realizacji'
  if (val === 'TICK_OCZEKUJE_CZESCI') return 'Oczekuje na części'
  if (val === 'STATE_INSPECT') return 'Przegląd / Uruchomienie'
  if (val === 'SCHED_PLANNED') return 'W Harmonogramie'
  if (val === 'SCHED_UNPLANNED') return 'Bez wizyty w grafiku'
  if (val === 'STATE_OK') return 'Stacje sprawne'
  return 'Wszystkie stacje'
}
function getTechLabel(val) { return val ? (uniqueTechNames.value.find(t => t.toLowerCase() === val.toLowerCase()) || val) : 'Wszyscy technicy' }

function setFilterStatus(val) { filterStatus.value = val; activeDropdown.value = null; applyFilters() }
function setFilterTech(val) { filterTech.value = String(val || '').toLowerCase(); activeDropdown.value = null; applyFilters() }

const getShortQpMap = (raw) => {
  const str = String(raw || '').trim()
  if (!str) return ''
  const parts = str.split('-')
  return parts.length >= 2 ? `${parts[0]}-${parts[1]}`.toUpperCase() : str.toUpperCase()
}

const isTicketClosedMap = (t) => {
  if (!t || t.t_is_closed === true) return true
  if (
    (t.is_reopened === 'TAK' || t.is_reopened === true) &&
    !String(t.ticket_status || '').toLowerCase().includes('wykonano') &&
    !String(t.ticket_status || '').toLowerCase().includes('rozliczone')
  ) {
    return false
  }
  const dates = [t.closed_at, t.completed_at, t.cancelled_at]
  if (dates.some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')) return true

  const st = String(t?.status || t?.t_status || '').toLowerCase()
  const intSt = String(t?.ticket_status || '').toLowerCase()
  if (
    st.includes('zamknięt') || st.includes('zakończ') || st.includes('closed') ||
    st.includes('complete') || st.includes('done') || st.includes('cancel') ||
    st.includes('anulowan') || st.includes('zrealizowano')
  ) return true

  if (
    intSt.includes('wykonano') ||
    (intSt.includes('rozliczone') && !intSt.includes('nierozliczone') && !intSt.includes('wstępn') && !intSt.includes('wstepn'))
  ) return true

  return getAutoTicketStatusInfo(t).effectiveStatus === 'Rozliczone'
}

const enrichedStationsIndex = computed(() => {
  const todayStr = new Date().toISOString().substring(0, 10)
  const tickets = mergedMapTickets.value || []
  const events = scheduleStore.events || []
  const okThemeColor = activeAccentHex.value

  const ticketsById = new Map()
  const openTicketsByQp = new Map()
  const anyTicketByQp = new Map()

  const pickMapVal = (...vals) => {
    for (const v of vals) {
      const s = String(v ?? '').trim()
      const low = s.toLowerCase()
      if (s && s !== '-' && low !== 'brak' && low !== 'brak adresu' && low !== 'nieznane miasto' && low !== 'brak klienta' && low !== 'null' && low !== 'undefined') {
        return s
      }
    }
    return ''
  }

  const formatStationDbStreet = (st) => {
    const str = String(st?.street || '').trim()
    const num = String(st?.street_number || '').trim()
    if (str && num) {
      if (str.toLowerCase().includes(num.toLowerCase())) return str
      if (num.toLowerCase().includes(str.toLowerCase())) return num
      return `${str} ${num}`
    }
    return num || str || ''
  }

  tickets.forEach(t => {
    const keys = [t.id, t.ticket_code, t.ekoen_code, t.ticket_number, t.t_code, t.t_id]
      .filter(Boolean)
      .map(k => String(k).replace(/^#/, '').trim().toLowerCase())
    keys.forEach(k => ticketsById.set(k, t))

    const q = getShortQpMap(t.qp_id || t.station_id || t.t_qp)
    if (q) {
      if (!anyTicketByQp.has(q)) anyTicketByQp.set(q, t)
      if (!isTicketClosedMap(t) && !openTicketsByQp.has(q)) openTicketsByQp.set(q, t)
    }
  })

  const visitByRef = new Map()
  events.forEach(ev => {
    const evType = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase()
    if (evType === 'absence') return
    const dStr = String(ev.start_time || '').substring(0, 10)
    if (!dStr || dStr < todayStr) return

    const tid = String(ev.ticket_id || '').replace(/^#/, '').trim().toLowerCase()
    if (tid && (!visitByRef.has(tid) || dStr < visitByRef.get(tid))) {
      visitByRef.set(tid, dStr)
    }
    const qpMatch = (String(ev.title || '').match(/QP-\d+/i) || [])[0]
    if (qpMatch) {
      const qKey = qpMatch.toUpperCase()
      if (!visitByRef.has(qKey) || dStr < visitByRef.get(qKey)) {
        visitByRef.set(qKey, dStr)
      }
    }
  })

  const list = []
  ;(store.stations || []).forEach(s => {
    const shortQp = getShortQpMap(s.public_id || s.name || s.id)
    const rawTid = String(s.active_ticket_id || '').replace(/^#/, '').trim().toLowerCase()

    let matchedTicket = rawTid ? (ticketsById.get(rawTid) || null) : null
    if ((!matchedTicket || isTicketClosedMap(matchedTicket)) && openTicketsByQp.has(shortQp)) {
      matchedTicket = openTicketsByQp.get(shortQp)
    }
    const ticketDataRef = matchedTicket || anyTicketByQp.get(shortQp) || null

    // Współrzędne GPS: priorytet ze zgłoszenia (jeśli występują), fallback do Bazy Stacji
    const rawLat = pickMapVal(matchedTicket?.gps_lat, matchedTicket?.lat, ticketDataRef?.gps_lat, ticketDataRef?.lat, s.gps_lat)
    const rawLng = pickMapVal(matchedTicket?.gps_lng, matchedTicket?.lng, ticketDataRef?.gps_lng, ticketDataRef?.lng, s.gps_lng)
    if (!rawLat || !rawLng) return
    const lat = parseFloat(String(rawLat).replace(',', '.'))
    const lng = parseFloat(String(rawLng).replace(',', '.'))
    if (isNaN(lat) || isNaN(lng) || (lat === 0 && lng === 0)) return

    const hasOpenTicket = matchedTicket
      ? !isTicketClosedMap(matchedTicket)
      : Boolean(rawTid && !String(s.ticket_status || '').toLowerCase().includes('wykonano') && !String(s.ticket_status || '').toLowerCase().includes('closed'))

    const realTicketStatus = String(
      matchedTicket?.ticket_status || matchedTicket?.status || s.ticket_status || ''
    )
    const statusLower = realTicketStatus.toLowerCase()
    const catUpper = String(matchedTicket?.category || matchedTicket?.priority || s.ticket_category || '').toUpperCase()
    const ticketCode = matchedTicket
      ? String(matchedTicket.ekoen_code || matchedTicket.ticket_code || matchedTicket.ticket_number || matchedTicket.id || '')
      : String(s.active_ticket_id || '')

    const visitIso =
      (ticketCode && visitByRef.get(ticketCode.toLowerCase())) ||
      (rawTid && visitByRef.get(rawTid)) ||
      visitByRef.get(shortQp) ||
      ''
    const isScheduled = Boolean(visitIso)
    const visitDateShort = visitIso ? `${visitIso.slice(8, 10)}.${visitIso.slice(5, 7)}` : ''

    // Adres, miasto i kod pocztowy: 1. Aktywne zgłoszenie -> 2. Ostatnie zgłoszenie QP -> 3. Baza Stacji
    const address = pickMapVal(
      matchedTicket?.address,
      matchedTicket?.street,
      ticketDataRef?.address,
      ticketDataRef?.street,
      formatStationDbStreet(s)
    ) || 'Brak adresu'

    const city = pickMapVal(
      matchedTicket?.city,
      ticketDataRef?.city,
      s.city
    ) || 'Nieznane miasto'

    const postcode = pickMapVal(
      matchedTicket?.postcode,
      matchedTicket?.postal_code,
      ticketDataRef?.postcode,
      ticketDataRef?.postal_code,
      s.postcode,
      s.postal_code,
      s.zip_code
    )

    let pinState = 'OK'
    let pinColor = okThemeColor
    let stateBadgeLabel = 'Sprawna'

    if (hasOpenTicket) {
      if (statusLower.includes('części') || statusLower.includes('czesci')) {
        pinState = 'PARTS'
        pinColor = '#f59e0b'
        stateBadgeLabel = 'Czeka na części'
      } else if (catUpper.includes('INSPECT') || catUpper.includes('COMMISSION') || statusLower.includes('przegl') || statusLower.includes('uruchom')) {
        pinState = 'INSPECT'
        pinColor = '#0284c7'
        stateBadgeLabel = 'Przegląd / Uruch.'
      } else {
        pinState = 'FAULT'
        pinColor = '#ef4444'
        stateBadgeLabel = 'Awaria'
      }
    }

    const cityShort = city !== 'Nieznane miasto' ? city : ''
    const baseLabel = cityShort ? `${shortQp} • ${cityShort}` : shortQp
    const labelText = isScheduled ? `${baseLabel} [${visitDateShort}]` : baseLabel

    const searchBlob = [
      shortQp,
      s.public_id,
      city,
      address,
      s.client_name || matchedTicket?.client || '',
      ticketCode,
      s.ticket_technician || matchedTicket?.technician_id || ''
    ].join(' ').toLowerCase()

    list.push({
      raw: s,
      id: s.id || shortQp || String(s.public_id || ''),
      shortQp: shortQp || String(s.public_id || s.id),
      lat,
      lng,
      city,
      address,
      postcode,
      ticketCat: catUpper,
      statusLower,
      hasOpenTicket,
      ticketCode,
      isScheduled,
      visitDateShort,
      pinState,
      pinColor,
      stateBadgeLabel,
      labelText,
      searchBlob,
      rawJsonLower: JSON.stringify(s).toLowerCase() + ' ' + String(matchedTicket?.technician_id || '').toLowerCase()
    })
  })

  return list
})

const mapLegendCounts = computed(() => {
  const all = enrichedStationsIndex.value
  let fault = 0, parts = 0, inspect = 0, ok = 0, scheduled = 0, ticketsTotal = 0, unplanned = 0
  all.forEach(it => {
    if (it.pinState === 'FAULT') fault++
    else if (it.pinState === 'PARTS') parts++
    else if (it.pinState === 'INSPECT') inspect++
    else ok++

    if (it.hasOpenTicket) {
      ticketsTotal++
      if (!it.isScheduled) unplanned++
    }
    if (it.isScheduled) scheduled++
  })
  return { total: all.length, fault, parts, inspect, ok, scheduled, ticketsTotal, unplanned }
})

const statusFilterOptions = computed(() => {
  const c = mapLegendCounts.value
  return [
    { val: '', label: 'Wszystkie stacje', dot: activeAccentHex.value, count: c.total },
    { val: 'HAS_TICKET', label: 'Wszystkie zgłoszenia', dot: '#ef4444', count: c.ticketsTotal },
    { val: 'STATE_FAULT', label: 'Awaria / Realizacja', dot: '#ef4444', count: c.fault },
    { val: 'TICK_OCZEKUJE_CZESCI', label: 'Oczekuje na części', dot: '#f59e0b', count: c.parts },
    { val: 'STATE_INSPECT', label: 'Przegląd / Uruch.', dot: '#0284c7', count: c.inspect },
    { val: 'SCHED_PLANNED', label: 'W Harmonogramie', dot: '#10b981', count: c.scheduled },
    { val: 'SCHED_UNPLANNED', label: 'Bez wizyty w grafiku', dot: '#e11d48', count: c.unplanned },
    { val: 'STATE_OK', label: 'Stacje sprawne', dot: activeAccentHex.value, count: c.ok }
  ]
})

const searchSuggestions = computed(() => {
  const q = mapSearchQuery.value.toLowerCase().trim()
  const all = enrichedStationsIndex.value
  if (!q) {
    return all
      .filter(it => it.hasOpenTicket)
      .sort((a, b) => Number(b.isScheduled) - Number(a.isScheduled))
      .slice(0, 10)
  }

  return all
    .filter(it => it.searchBlob.includes(q))
    .sort((a, b) => {
      const aStarts = a.shortQp.toLowerCase().includes(q) ? 1 : 0
      const bStarts = b.shortQp.toLowerCase().includes(q) ? 1 : 0
      if (aStarts !== bStarts) return bStarts - aStarts
      return Number(b.hasOpenTicket) - Number(a.hasOpenTicket)
    })
    .slice(0, 14)
})

function onMapSearchInput() {
  isSearchDropdownOpen.value = true
  applyFilters()
}

function clearMapSearch() {
  mapSearchQuery.value = ''
  isSearchDropdownOpen.value = false
  applyFilters()
}

const getResponsiveMapPadding = (withPanelOpen = true) => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 1024
  if (isMobile) {
    const h = mapContainer.value?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 700)
    return {
      top: 96,
      left: 26,
      right: 26,
      bottom: withPanelOpen ? Math.min(Math.round(h * 0.54), 400) : 44
    }
  }
  return {
    top: 70,
    bottom: 70,
    left: 70,
    right: withPanelOpen ? 450 : 70
  }
}

function locateMeOnTerritoryMap() {
  if (typeof navigator === 'undefined' || !navigator.geolocation || !map.value) {
    showToast('Brak dostępu do modułu GPS w przeglądarce.', 2600)
    return
  }
  isLocatingUser.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      isLocatingUser.value = false
      const { latitude, longitude } = pos.coords
      map.value?.flyTo({
        center: [longitude, latitude],
        zoom: Math.max(map.value.getZoom() || 6, 12.5),
        padding: getResponsiveMapPadding(false),
        speed: 1.5,
        essential: true
      })
      showToast('Wycentrowano na Twojej pozycji GPS', 2000)
    },
    () => {
      isLocatingUser.value = false
      showToast('Nie udało się odczytać pozycji GPS.', 2600)
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  )
}

function flyToStation(item) {
  if (!item || !map.value) return
  isSearchDropdownOpen.value = false
  activeMenu.value = null
  if (mapSearchQuery.value) {
    mapSearchQuery.value = ''
    applyFilters()
  }
  map.value.flyTo({
    center: [item.lng, item.lat],
    zoom: Math.max(map.value.getZoom(), 14.5),
    padding: getResponsiveMapPadding(true),
    speed: 1.5,
    essential: true
  })
  openStationInfoPanel(item.id)
}

function handleFocusStationFromPanel(item) {
  if (!item || !map.value) return
  map.value.flyTo({
    center: [item.lng, item.lat],
    zoom: Math.max(map.value.getZoom(), 14.5),
    padding: getResponsiveMapPadding(true),
    speed: 1.5,
    essential: true
  })
}

function handleExpandClusterFromPanel(itemsList = []) {
  if (!map.value || !itemsList.length) return
  if (itemsList.length === 1) {
    handleFocusStationFromPanel(itemsList[0])
    return
  }
  const bounds = new maplibregl.LngLatBounds()
  itemsList.forEach(it => bounds.extend([it.lng, it.lat]))
  map.value.fitBounds(bounds, { padding: getResponsiveMapPadding(true), maxZoom: 15.5, duration: 700 })
}

function onMapSearchEnter() {
  if (searchSuggestions.value.length > 0) {
    flyToStation(searchSuggestions.value[0])
  }
}

function syncLabelLayerStyle() {
  if (!map.value || !map.value.getLayer('unclustered-point-label')) return
  const mode = labelVisibilityMode.value

  if (mode === 'NONE') {
    map.value.setLayoutProperty('unclustered-point-label', 'visibility', 'none')
    return
  }

  map.value.setLayoutProperty('unclustered-point-label', 'visibility', 'visible')
  if (mode === 'TICKETS') {
    map.value.setLayerZoomRange('unclustered-point-label', 5.0, 24)
    map.value.setFilter('unclustered-point-label', [
      'all',
      ['!', ['has', 'point_count']],
      ['==', ['get', 'has_ticket_count'], 1]
    ])
  } else if (mode === 'ALL') {
    map.value.setLayerZoomRange('unclustered-point-label', 5.0, 24)
    map.value.setFilter('unclustered-point-label', ['!', ['has', 'point_count']])
  } else {
    map.value.setLayerZoomRange('unclustered-point-label', 7.0, 24)
    map.value.setFilter('unclustered-point-label', ['!', ['has', 'point_count']])
  }
}

function setLabelMode(mode) {
  labelVisibilityMode.value = mode
  syncLabelLayerStyle()
}

function updateDynamicClusterPaint() {
  if (!map.value || !map.value.getLayer('clusters')) return
  const okColor = activeAccentHex.value
  map.value.setPaintProperty('clusters', 'circle-color', [
    'case',
    ['>', ['get', 'fault_count'], 0], '#ef4444',
    ['>', ['get', 'parts_count'], 0], '#f59e0b',
    ['>', ['get', 'inspect_count'], 0], '#0284c7',
    okColor
  ])
  if (map.value.getLayer('regions-fill')) {
    map.value.setPaintProperty('regions-fill', 'fill-color', okColor)
  }
  if (map.value.getLayer('country-borders-glow')) {
    map.value.setPaintProperty('country-borders-glow', 'line-color', okColor)
  }
  if (map.value.getLayer('country-borders-halo')) {
    map.value.setPaintProperty('country-borders-halo', 'line-color', okColor)
  }
}

function applyFilters() {
  if (!map.value || !map.value.getSource('stations-data')) return
  const fStatus = filterStatus.value
  const fTech = filterTech.value
  const q = mapSearchQuery.value.toLowerCase().trim()

  updateDynamicClusterPaint()

  const filtered = enrichedStationsIndex.value.filter(it => {
    let mStatus = true
    if (fStatus === 'HAS_TICKET') mStatus = it.hasOpenTicket
    else if (fStatus === 'STATE_FAULT') mStatus = it.pinState === 'FAULT'
    else if (fStatus === 'TICK_OCZEKUJE_CZESCI') mStatus = it.pinState === 'PARTS'
    else if (fStatus === 'STATE_INSPECT') mStatus = it.pinState === 'INSPECT'
    else if (fStatus === 'STATE_OK') mStatus = it.pinState === 'OK'
    else if (fStatus === 'SCHED_PLANNED') mStatus = it.isScheduled
    else if (fStatus === 'SCHED_UNPLANNED') mStatus = it.hasOpenTicket && !it.isScheduled

    const mTech = fTech === '' || it.rawJsonLower.includes(fTech)
    const mSearch = q === '' || it.searchBlob.includes(q)

    return mStatus && mTech && mSearch
  })

  visibleStationsCount.value = filtered.length

  const schedRingColor = isDark.value ? '#34d399' : '#0f172a'

  const features = filtered.map(it => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [it.lng, it.lat]
    },
    properties: {
      id: it.id,
      name: it.raw.public_id,
      status: it.raw.status,
      has_ticket_count: it.hasOpenTicket ? 1 : 0,
      is_fault: it.pinState === 'FAULT' ? 1 : 0,
      is_parts: it.pinState === 'PARTS' ? 1 : 0,
      is_inspect: it.pinState === 'INSPECT' ? 1 : 0,
      is_scheduled: it.isScheduled ? 1 : 0,
      pin_color: it.pinColor,
      pin_radius: it.hasOpenTicket ? 9 : 7,
      stroke_color: it.isScheduled ? schedRingColor : '#ffffff',
      stroke_width: it.isScheduled ? 3.5 : 2,
      label_text: it.labelText,
      dynamic_address: it.address,
      dynamic_city: it.city,
      dynamic_postcode: it.postcode
    }
  }))

  map.value.getSource('stations-data').setData({ type: 'FeatureCollection', features })
}

function updateSectorMap() {
  if (!map.value || !map.value.getSource('saved-sectors')) return

  const featuresToRenderTechs = []
  const featuresToRenderAreas = []

  const processGeomForRender = (geomData, id, color, array) => {
    let geom = null
    if (typeof geomData === 'string' && geomData !== '') {
      try { geom = JSON.parse(geomData) } catch (_) {}
    } else if (typeof geomData === 'object') {
      geom = geomData
    }

    if (geom) {
      if (geom.type === 'FeatureCollection') {
        geom.features.forEach(f => array.push({ type: 'Feature', geometry: f.geometry, properties: { id, color } }))
      } else {
        array.push({ type: 'Feature', geometry: geom.geometry || geom, properties: { id, color } })
      }
    }
  }

  store.techs.forEach(t => {
    if (isEntityHidden(store.hiddenTechs, t.id)) return
    processGeomForRender(t.zone_geometry, t.id, t.zone_color || t.color || activeAccentHex.value, featuresToRenderTechs)
  })

  store.areas.forEach(a => {
    if (isEntityHidden(store.hiddenAreas, a.id)) return
    processGeomForRender(a.zone_geometry, a.id, a.color || '#3b82f6', featuresToRenderAreas)
  })

  map.value.getSource('saved-sectors').setData({ type: 'FeatureCollection', features: featuresToRenderTechs })
  if (map.value.getSource('saved-regions')) {
    map.value.getSource('saved-regions').setData({ type: 'FeatureCollection', features: featuresToRenderAreas })
  }
}

const hoveredCountryBorderIds = ref([])
let lastCountryBorderTap = { code: '', ts: 0, x: -999, y: -999 }

function clearAllBoundaryHovers() {
  if (!map.value) return
  if (map.value.getSource('regions-data')) {
    hoveredBoundaryIds.value.forEach(id => {
      try { map.value.setFeatureState({ source: 'regions-data', id }, { hover: false }) } catch (_) {}
    })
  }
  hoveredBoundaryIds.value = []

  if (map.value.getSource('country-borders-data')) {
    hoveredCountryBorderIds.value.forEach(bId => {
      try { map.value.setFeatureState({ source: 'country-borders-data', id: bId }, { hover: false }) } catch (_) {}
    })
  }
  hoveredCountryBorderIds.value = []
}

function syncDrawingBoundariesVisibility(isDrawingNow = false) {
  if (!map.value) return
  const showLines = Boolean(isDrawingNow && sectorEditorRef.value?.getDrawMethod?.() === 'click')
  if (map.value.getLayer('regions-internal-outline')) {
    map.value.setPaintProperty(
      'regions-internal-outline',
      'line-opacity',
      showLines
        ? ['case', ['boolean', ['feature-state', 'hover'], false], 0.95, 0.42]
        : 0.0
    )
  }
  if (map.value.getLayer('country-borders-base')) {
    map.value.setPaintProperty('country-borders-base', 'line-opacity', showLines ? 0.72 : 0.0)
  }
  if (!showLines) {
    clearAllBoundaryHovers()
  }
}

function initMap(preserveCamera = null) {
  if (!mapContainer.value || map.value) return

  const mapStyleUrl = isDark.value
    ? 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json'
    : 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json'

  map.value = new maplibregl.Map({
    container: mapContainer.value,
    style: mapStyleUrl,
    center: preserveCamera?.center || [19.14, 51.91],
    zoom: preserveCamera?.zoom ?? 5.5,
    pitch: 0,
    clickTolerance: 16,
    dragRotate: false,
    doubleClickZoom: false
  })

  // Tworzymy instancję MapboxDraw, ale NIE dodajemy jej na start (SectorEditor podpina ją wyłącznie w trybie "Wskaźnik")
  if (typeof MapboxDraw !== 'undefined') {
    const customTheme = MapboxDraw.lib.theme.map(s => {
      const style = JSON.parse(JSON.stringify(s))
      if (style.paint && style.paint['line-dasharray']) style.paint['line-dasharray'] = [2, 2]
      return style
    })

    draw.value = new MapboxDraw({
      displayControlsDefault: false,
      controls: { polygon: false, trash: false },
      defaultMode: 'simple_select',
      styles: customTheme
    })
  }

  map.value.on('load', async () => {
    map.value.addSource('optimized-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
    map.value.addSource('saved-sectors', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
    map.value.addSource('saved-regions', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
    map.value.addSource('active-base-zone', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
    map.value.addSource('manual-sketch-data', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })

    map.value.addSource('stations-data', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
      cluster: true,
      clusterRadius: 42,
      clusterMaxZoom: 13,
      clusterProperties: {
        fault_count: ['+', ['get', 'is_fault']],
        parts_count: ['+', ['get', 'is_parts']],
        inspect_count: ['+', ['get', 'is_inspect']],
        sched_count: ['+', ['get', 'is_scheduled']]
      }
    })

    map.value.addLayer({ id: 'active-base-zone-fill', type: 'fill', source: 'active-base-zone', paint: { 'fill-color': '#3b82f6', 'fill-opacity': 0.3 } })
    map.value.addLayer({ id: 'active-base-zone-line', type: 'line', source: 'active-base-zone', paint: { 'line-color': '#1d4ed8', 'line-width': 2, 'line-dasharray': [4, 4] } })

    map.value.addLayer({ id: 'saved-sectors-layer', type: 'fill', source: 'saved-sectors', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.25 } })
    map.value.addLayer({ id: 'saved-sectors-outline', type: 'line', source: 'saved-sectors', paint: { 'line-color': ['get', 'color'], 'line-width': 2 } })

    map.value.addLayer({ id: 'saved-regions-layer', type: 'fill', source: 'saved-regions', paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.15 } })
    map.value.addLayer({ id: 'saved-regions-outline', type: 'line', source: 'saved-regions', paint: { 'line-color': ['get', 'color'], 'line-width': 2, 'line-dasharray': [2, 2] } })

    const okThemeColor = activeAccentHex.value

    // Warstwy podglądu ręcznego rysowania wielokątów (tryb "Rysuj" na telefonie i PC)
    map.value.addLayer({
      id: 'manual-sketch-fill',
      type: 'fill',
      source: 'manual-sketch-data',
      filter: ['==', ['get', 'kind'], 'poly'],
      paint: { 'fill-color': okThemeColor, 'fill-opacity': 0.28 }
    })
    map.value.addLayer({
      id: 'manual-sketch-line',
      type: 'line',
      source: 'manual-sketch-data',
      filter: ['in', ['get', 'kind'], ['literal', ['poly', 'line']]],
      paint: { 'line-color': okThemeColor, 'line-width': 3, 'line-dasharray': [2, 1.5] }
    })
    map.value.addLayer({
      id: 'manual-sketch-points',
      type: 'circle',
      source: 'manual-sketch-data',
      filter: ['==', ['get', 'kind'], 'pt'],
      paint: {
        'circle-radius': ['case', ['==', ['get', 'isFirst'], 1], 8, 5.5],
        'circle-color': ['case', ['==', ['get', 'isFirst'], 1], '#f59e0b', okThemeColor],
        'circle-stroke-width': 2.5,
        'circle-stroke-color': '#ffffff'
      }
    })

    map.value.addLayer({
      id: 'clusters',
      type: 'circle',
      source: 'stations-data',
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': [
          'case',
          ['>', ['get', 'fault_count'], 0], '#ef4444',
          ['>', ['get', 'parts_count'], 0], '#f59e0b',
          ['>', ['get', 'inspect_count'], 0], '#0284c7',
          okThemeColor
        ],
        'circle-opacity': 0.95,
        'circle-radius': ['step', ['get', 'point_count'], 18, 10, 22, 50, 28],
        'circle-stroke-width': ['case', ['>', ['get', 'sched_count'], 0], 3.5, 3],
        'circle-stroke-color': [
          'case',
          ['>', ['get', 'sched_count'], 0], (isDark.value ? '#34d399' : '#0f172a'),
          'rgba(255, 255, 255, 0.9)'
        ]
      }
    })

    map.value.addLayer({ id: 'cluster-count', type: 'symbol', source: 'stations-data', filter: ['has', 'point_count'], layout: { 'text-field': '{point_count_abbreviated}', 'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'], 'text-size': 13 }, paint: { 'text-color': '#ffffff' } })

    // Niewidoczna szersza strefa trafienia palcem dla pojedynczych stacji (20px promienia)
    map.value.addLayer({
      id: 'unclustered-point-hitbox',
      type: 'circle',
      source: 'stations-data',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-radius': 20,
        'circle-color': '#000000',
        'circle-opacity': 0
      }
    })

    map.value.addLayer({
      id: 'unclustered-point',
      type: 'circle',
      source: 'stations-data',
      filter: ['!', ['has', 'point_count']],
      paint: {
        'circle-radius': ['get', 'pin_radius'],
        'circle-stroke-width': ['get', 'stroke_width'],
        'circle-stroke-color': ['get', 'stroke_color'],
        'circle-color': ['get', 'pin_color']
      }
    })

    map.value.addLayer({
      id: 'unclustered-point-label',
      type: 'symbol',
      source: 'stations-data',
      minzoom: 7.0,
      filter: ['!', ['has', 'point_count']],
      layout: {
        'text-field': ['get', 'label_text'],
        'text-font': ['Open Sans Regular', 'Arial Unicode MS Regular'],
        'text-size': 11.5,
        'text-offset': [0, 1.15],
        'text-anchor': 'top',
        'text-max-width': 18,
        'text-padding': 2,
        'symbol-sort-key': ['-', 0, ['get', 'has_ticket_count']]
      },
      paint: {
        'text-color': isDark.value
          ? [
              'case',
              ['==', ['get', 'is_scheduled'], 1], '#6ee7b7',
              ['==', ['get', 'has_ticket_count'], 1], '#fca5a5',
              '#f1f5f9'
            ]
          : [
              'case',
              ['==', ['get', 'is_scheduled'], 1], '#065f46',
              ['==', ['get', 'has_ticket_count'], 1], '#991b1b',
              '#0f172a'
            ],
        'text-halo-color': isDark.value ? '#0f172a' : '#ffffff',
        'text-halo-width': 2.2
      }
    })

    const resolveClusterLeaves = (source, clusterId, limit) => {
      return new Promise((resolve) => {
        let done = false
        const finish = (arr) => {
          if (!done) { done = true; resolve(Array.isArray(arr) ? arr : []) }
        }
        try {
          const maybePromise = source.getClusterLeaves(clusterId, limit, 0, (err, features) => {
            finish(err ? [] : features)
          })
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(features => finish(features)).catch(() => finish([]))
          }
        } catch (_) {
          finish([])
        }
        setTimeout(() => finish([]), 900)
      })
    }

    const resolveClusterExpansionZoom = (source, clusterId, fallbackZoom) => {
      return new Promise((resolve) => {
        let done = false
        const finish = (z) => {
          if (!done) {
            done = true
            resolve(typeof z === 'number' && !isNaN(z) ? z : fallbackZoom)
          }
        }
        try {
          const maybePromise = source.getClusterExpansionZoom(clusterId, (err, z) => {
            finish(err ? fallbackZoom : z)
          })
          if (maybePromise && typeof maybePromise.then === 'function') {
            maybePromise.then(z => finish(z)).catch(() => finish(fallbackZoom))
          }
        } catch (_) {
          finish(fallbackZoom)
        }
        setTimeout(() => finish(fallbackZoom), 700)
      })
    }

    let lastClusterClickMs = 0

    const openClusterFeature = async (clusterFeature) => {
      const now = Date.now()
      if (now - lastClusterClickMs < 200 || !clusterFeature) return
      lastClusterClickMs = now

      const clusterId = Number(clusterFeature.properties.cluster_id)
      const totalInCluster = Number(clusterFeature.properties.point_count) || 100
      const coords = clusterFeature.geometry.coordinates.slice()
      const source = map.value.getSource('stations-data')
      if (!source) return

      const leaves = await resolveClusterLeaves(source, clusterId, Math.max(totalInCluster + 20, 300))
      let itemsInCluster = []

      if (leaves.length > 0) {
        const idSet = new Set(leaves.map(f => String(f.properties?.id)))
        itemsInCluster = enrichedStationsIndex.value.filter(st => idSet.has(String(st.id)))
      }

      if (itemsInCluster.length === 0) {
        const centerPx = map.value.project(coords)
        itemsInCluster = enrichedStationsIndex.value.filter(st => {
          const ptPx = map.value.project([st.lng, st.lat])
          return Math.hypot(ptPx.x - centerPx.x, ptPx.y - centerPx.y) <= 52
        })
      }

      if (itemsInCluster.length > 0 && stationInfoPanelRef.value) {
        if (typeof stationInfoPanelRef.value.openCluster === 'function') {
          stationInfoPanelRef.value.openCluster(itemsInCluster)
        } else if (typeof stationInfoPanelRef.value.open === 'function') {
          stationInfoPanelRef.value.open(itemsInCluster[0].id)
        }
      }

      const fallbackZ = Math.min((map.value.getZoom() || 6) + 2.5, 14.5)
      const expZoom = await resolveClusterExpansionZoom(source, clusterId, fallbackZ)
      map.value.easeTo({
        center: coords,
        zoom: Math.min(Math.max(expZoom + 0.35, (map.value.getZoom() || 6) + 1.5), 15),
        padding: getResponsiveMapPadding(itemsInCluster.length > 0),
        duration: 650
      })
    }

    const focusClickedStationFeature = (feat) => {
      if (!feat) return
      openStationInfoPanel(feat.properties.id)
      if (typeof window !== 'undefined' && window.innerWidth < 1024 && Array.isArray(feat.geometry?.coordinates)) {
        map.value?.easeTo({
          center: feat.geometry.coordinates,
          padding: getResponsiveMapPadding(true),
          duration: 420
        })
      }
    }

    ;['clusters', 'cluster-count', 'unclustered-point-hitbox', 'unclustered-point', 'unclustered-point-label'].forEach(layerId => {
      map.value.on('mouseenter', layerId, () => {
        if (!sectorEditorRef.value?.isDrawing?.()) map.value.getCanvas().style.cursor = 'pointer'
      })
      map.value.on('mouseleave', layerId, () => {
        if (!sectorEditorRef.value?.isDrawing?.()) map.value.getCanvas().style.cursor = ''
      })
    })

    // Zunifikowany silnik kliknięć (Mysz + Dotyk) dla Stacji, Klastrów, Województw, Granic Państw i Rysowania
    let lastHandledTapTs = 0
    let lastHandledTapPt = { x: -999, y: -999 }
    let lastHandledTapSrc = ''

    const handleUnifiedMapTap = (pt, lngLat, srcType = 'click') => {
      if (!map.value || !pt || !lngLat) return
      const now = Date.now()
      if (now - lastHandledTapTs < 340 && srcType !== lastHandledTapSrc && Math.hypot(pt.x - lastHandledTapPt.x, pt.y - lastHandledTapPt.y) < 26) {
        return
      }
      lastHandledTapTs = now
      lastHandledTapPt = { x: pt.x, y: pt.y }
      lastHandledTapSrc = srcType

      const isTouch = srcType === 'touch'

      // 1. AKTYWNY EDYTOR TERYTORIÓW (Rysuj / Regiony / Wskaźnik)
      if (sectorEditorRef.value?.isDrawing?.()) {
        const method = sectorEditorRef.value.getDrawMethod?.()
        if (method === 'manual') {
          sectorEditorRef.value.addManualVertex?.([lngLat.lng, lngLat.lat])
          return
        }
        if (method === 'edit') {
          return
        }
        if (method === 'click') {
          const outerPad = isTouch ? 14 : 9
          const innerPad = isTouch ? 11 : 7

          // 1A. Sprawdzenie zewnętrznych granic państw (country-borders-hitbox)
          if (map.value.getLayer('country-borders-hitbox')) {
            const cBox = [[pt.x - outerPad, pt.y - outerPad], [pt.x + outerPad, pt.y + outerPad]]
            const cHits = map.value.queryRenderedFeatures(cBox, { layers: ['country-borders-hitbox'] })
            const countryCodes = Array.from(new Set(cHits.map(f => f.properties?.countryCode).filter(Boolean)))
            const borderIds = Array.from(new Set(cHits.map(f => Number(f.properties?.borderId)).filter(Boolean)))

            // Wspólna granica 2 państw -> 1x klik zaznacza oba państwa!
            if (countryCodes.length >= 2) {
              clearAllBoundaryHovers()
              borderIds.forEach(bId => map.value.setFeatureState({ source: 'country-borders-data', id: bId }, { hover: true }))
              hoveredCountryBorderIds.value = borderIds
              lastCountryBorderTap = { code: '', ts: 0, x: -999, y: -999 }
              sectorEditorRef.value.selectCountriesBulk?.(countryCodes)
              return
            }

            // Granica zewnętrzna 1 państwa -> podświetl od razu, a przy 2x kliknięciu zaznacz cały kraj!
            if (countryCodes.length === 1) {
              clearAllBoundaryHovers()
              borderIds.forEach(bId => map.value.setFeatureState({ source: 'country-borders-data', id: bId }, { hover: true }))
              hoveredCountryBorderIds.value = borderIds

              const isDouble =
                lastCountryBorderTap.code === countryCodes[0] &&
                (now - lastCountryBorderTap.ts < 450) &&
                Math.hypot(pt.x - lastCountryBorderTap.x, pt.y - lastCountryBorderTap.y) < 38

              if (isDouble) {
                lastCountryBorderTap = { code: '', ts: 0, x: -999, y: -999 }
                sectorEditorRef.value.selectCountriesBulk?.(countryCodes)
              } else {
                lastCountryBorderTap = { code: countryCodes[0], ts: now, x: pt.x, y: pt.y }
              }
              return
            }
          }

          // 1B. Wnętrze kraju: województwo (1x klik = 1 woj.) lub wspólna granica województw (1x klik = sąsiadujące woj.)
          lastCountryBorderTap = { code: '', ts: 0, x: -999, y: -999 }
          if (map.value.getLayer('regions-fill')) {
            const rBox = [[pt.x - innerPad, pt.y - innerPad], [pt.x + innerPad, pt.y + innerPad]]
            const rHits = map.value.queryRenderedFeatures(rBox, { layers: ['regions-fill'] })
            const rIds = Array.from(new Set(rHits.map(f => Number(f.properties?.customId)).filter(Boolean)))
            if (rIds.length >= 2) {
              sectorEditorRef.value.selectRegionsBulk?.(rIds)
            } else if (rIds.length === 1) {
              sectorEditorRef.value.toggleRegionSelection?.(rIds[0])
            }
          }
          return
        }
      }

      // 2. ZWYKŁY TRYB MAPY: Wybór stacji (StationInfoPanel) lub rozbicie klastra
      const stationPad = isTouch ? 22 : 8
      const sBox = [[pt.x - stationPad, pt.y - stationPad], [pt.x + stationPad, pt.y + stationPad]]

      const stLayers = ['unclustered-point-hitbox', 'unclustered-point', 'unclustered-point-label'].filter(l => map.value.getLayer(l))
      const stHits = stLayers.length ? map.value.queryRenderedFeatures(sBox, { layers: stLayers }) : []
      if (stHits.length > 0) {
        let bestFeat = stHits[0]
        let bestDist = Infinity
        stHits.forEach(f => {
          if (Array.isArray(f.geometry?.coordinates)) {
            const px = map.value.project(f.geometry.coordinates)
            const d = Math.hypot(px.x - pt.x, px.y - pt.y)
            if (d < bestDist) {
              bestDist = d
              bestFeat = f
            }
          }
        })
        contextMenu.value.show = false
        isSearchDropdownOpen.value = false
        activeMenu.value = null
        focusClickedStationFeature(bestFeat)
        return
      }

      const clLayers = ['clusters', 'cluster-count'].filter(l => map.value.getLayer(l))
      const clHits = clLayers.length ? map.value.queryRenderedFeatures(sBox, { layers: clLayers }) : []
      if (clHits.length > 0) {
        contextMenu.value.show = false
        isSearchDropdownOpen.value = false
        activeMenu.value = null
        openClusterFeature(clHits[0])
        return
      }

      contextMenu.value.show = false
      isSearchDropdownOpen.value = false
      activeMenu.value = null
      if (isTouch && stationInfoPanelRef.value?.isOpen) {
        stationInfoPanelRef.value.close()
      }
    }

    map.value.on('click', (e) => {
      handleUnifiedMapTap(e.point, e.lngLat, 'click')
    })

    map.value.on('dblclick', (e) => {
      if (sectorEditorRef.value?.isDrawing?.() && sectorEditorRef.value.getDrawMethod?.() === 'click' && lastCountryBorderTap.code) {
        e.preventDefault()
        const code = lastCountryBorderTap.code
        lastCountryBorderTap = { code: '', ts: 0, x: -999, y: -999 }
        sectorEditorRef.value.selectCountriesBulk?.([code])
      }
    })

    // Bezpośredni detektor dotknięcia na płótnie (odporny na iframe GAS i mobilne przeglądarki)
    const canvasContainer = map.value.getCanvasContainer()
    let touchTapStart = null
    canvasContainer.addEventListener('touchstart', (ev) => {
      if (ev.touches.length === 1) {
        touchTapStart = {
          x: ev.touches[0].clientX,
          y: ev.touches[0].clientY,
          ts: Date.now()
        }
      } else {
        touchTapStart = null
      }
    }, { passive: true })

    canvasContainer.addEventListener('touchend', (ev) => {
      if (!touchTapStart || ev.touches.length > 0 || ev.changedTouches.length !== 1 || !map.value) {
        touchTapStart = null
        return
      }
      const t = ev.changedTouches[0]
      const dt = Date.now() - touchTapStart.ts
      const dist = Math.hypot(t.clientX - touchTapStart.x, t.clientY - touchTapStart.y)
      touchTapStart = null

      if (dt < 400 && dist < 16) {
        const rect = canvasContainer.getBoundingClientRect()
        const pt = { x: t.clientX - rect.left, y: t.clientY - rect.top }
        const lngLat = map.value.unproject([pt.x, pt.y])
        handleUnifiedMapTap(pt, lngLat, 'touch')
      }
    }, { passive: true })

    // Podświetlanie granic państw, wspólnych granic województw oraz wnętrza województw przy ruchu kursora
    map.value.on('mousemove', (e) => {
      if (!sectorEditorRef.value?.isDrawing?.() || sectorEditorRef.value.getDrawMethod?.() !== 'click') {
        if (hoveredBoundaryIds.value.length || hoveredCountryBorderIds.value.length) {
          clearAllBoundaryHovers()
        }
        return
      }

      const pt = e.point
      if (map.value.getLayer('country-borders-hitbox')) {
        const cBox = [[pt.x - 9, pt.y - 9], [pt.x + 9, pt.y + 9]]
        const cHits = map.value.queryRenderedFeatures(cBox, { layers: ['country-borders-hitbox'] })
        if (cHits.length > 0) {
          clearAllBoundaryHovers()
          const bIds = Array.from(new Set(cHits.map(f => Number(f.properties?.borderId)).filter(Boolean)))
          bIds.forEach(bId => map.value.setFeatureState({ source: 'country-borders-data', id: bId }, { hover: true }))
          hoveredCountryBorderIds.value = bIds
          map.value.getCanvas().style.cursor = 'pointer'
          return
        }
      }

      if (map.value.getLayer('regions-fill')) {
        const rBox = [[pt.x - 7, pt.y - 7], [pt.x + 7, pt.y + 7]]
        const rHits = map.value.queryRenderedFeatures(rBox, { layers: ['regions-fill'] })
        clearAllBoundaryHovers()
        const rIds = Array.from(new Set(rHits.map(f => Number(f.properties?.customId)).filter(Boolean)))
        rIds.forEach(id => map.value.setFeatureState({ source: 'regions-data', id }, { hover: true }))
        hoveredBoundaryIds.value = rIds
        map.value.getCanvas().style.cursor = rIds.length > 0 ? 'pointer' : ''
      }
    })

    map.value.on('contextmenu', (e) => {
      if (sectorEditorRef.value?.isDrawing?.()) return
      if (e.originalEvent) e.originalEvent.preventDefault()
      const rect = mapContainer.value?.getBoundingClientRect() || { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
      const rawX = (e.originalEvent?.clientX ?? e.point.x) - rect.left
      const rawY = (e.originalEvent?.clientY ?? e.point.y) - rect.top
      contextMenu.value = {
        show: true,
        x: Math.max(8, Math.min(rawX, rect.width - 268)),
        y: Math.max(8, Math.min(rawY, rect.height - 255)),
        lat: e.lngLat.lat,
        lng: e.lngLat.lng
      }
    })

    syncLabelLayerStyle()
    loadGeoJsonBoundaries()
    updateSectorMap()
    applyFilters()
    executePendingStationJumpIfAny()
  })
}

async function loadGeoJsonBoundaries() {
  const fetchGeoJSONHybrid = (src) => {
    return new Promise((resolve) => {
      if (typeof google !== 'undefined' && google.script?.run?.fetchGeoJSONFromDrive) {
        google.script.run
          .withSuccessHandler((data) => {
            let parsed = null
            try { parsed = typeof data === 'string' ? JSON.parse(data) : data } catch (_) {}
            resolve({ code: src.code, data: parsed })
          })
          .withFailureHandler(() => resolve({ code: src.code, data: null }))
          .fetchGeoJSONFromDrive(src.url)
      } else {
        resolve({ code: src.code, data: null })
      }
    })
  }

  const COUNTRY_SOURCES = [
    { code: 'PL', url: 'https://drive.google.com/uc?export=download&id=1SmsYh3Z3QB7HGQes3SNg5HsjPwf90352' },
    { code: 'SK', url: 'https://drive.google.com/uc?export=download&id=13vAhZFnkhnnPcwnzYeLRGJc2lEpjB31Q' }
  ]

  try {
    const responses = await Promise.all(COUNTRY_SOURCES.map(fetchGeoJSONHybrid))
    const combinedFeatures = []
    const outerCountryBorderFeatures = []
    const dissolvedCountriesPolys = []
    let globalId = 1

    responses.forEach(({ code, data }, cIdx) => {
      if (!data || !Array.isArray(data.features) || data.features.length === 0) return
      const countryRegs = []

      data.features.forEach(f => {
        const feat = {
          ...f,
          id: globalId,
          properties: { ...f.properties, customId: globalId, countryCode: code }
        }
        combinedFeatures.push(feat)
        countryRegs.push(feat)
        globalId++
      })

      // Zespolenie województw danego kraju w czysty obrys granicy zewnętrznej państwa (bez granic wewnętrznych)
      try {
        const fc = turf.featureCollection(countryRegs.map(rf => {
          const cl = JSON.parse(JSON.stringify(rf))
          cl.properties = { c: code }
          return cl
        }))
        const buffered = turf.buffer(fc, 0.02, { units: 'kilometers' })
        const dissolved = turf.dissolve(buffered, { propertyName: 'c' })
        const outerRings = []

        ;(dissolved?.features || []).forEach(df => {
          dissolvedCountriesPolys.push(df)
          const g = df.geometry
          if (g?.type === 'Polygon' && g.coordinates?.[0]) {
            outerRings.push(g.coordinates[0])
          } else if (g?.type === 'MultiPolygon') {
            g.coordinates.forEach(poly => {
              if (poly?.[0]) outerRings.push(poly[0])
            })
          }
        })

        if (outerRings.length > 0) {
          const borderId = cIdx + 1
          outerCountryBorderFeatures.push({
            type: 'Feature',
            id: borderId,
            properties: { borderId, countryCode: code },
            geometry: {
              type: 'MultiLineString',
              coordinates: outerRings
            }
          })
        }
      } catch (dissErr) {
        console.warn('Błąd generowania obrysu kraju ' + code, dissErr)
      }
    })

    cachedRegionsFeatures.value = combinedFeatures
    countryPolygons.value = dissolvedCountriesPolys
    if (!map.value || map.value.getSource('regions-data')) return

    map.value.addSource('regions-data', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: combinedFeatures },
      promoteId: 'customId'
    })

    map.value.addSource('country-borders-data', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: outerCountryBorderFeatures },
      promoteId: 'borderId'
    })

    const beforeClustersLayer = map.value.getLayer('clusters') ? 'clusters' : undefined
    const isActivelyClickingRegions = Boolean(sectorEditorRef.value?.isDrawing?.() && sectorEditorRef.value?.getDrawMethod?.() === 'click')

    // 1. Wypełnienie i wewnętrzne granice województw
    map.value.addLayer({
      id: 'regions-fill',
      type: 'fill',
      source: 'regions-data',
      paint: {
        'fill-color': activeAccentHex.value,
        'fill-opacity': [
          'case',
          ['boolean', ['feature-state', 'selected'], false], 0.56,
          ['boolean', ['feature-state', 'hover'], false], 0.28,
          0.0
        ]
      }
    }, beforeClustersLayer)

    map.value.addLayer({
      id: 'regions-internal-outline',
      type: 'line',
      source: 'regions-data',
      paint: {
        'line-color': [
          'case',
          ['boolean', ['feature-state', 'hover'], false], activeAccentHex.value,
          (isDark.value ? '#94a3b8' : '#64748b')
        ],
        'line-width': ['case', ['boolean', ['feature-state', 'hover'], false], 3, 1.1],
        'line-opacity': isActivelyClickingRegions
          ? ['case', ['boolean', ['feature-state', 'hover'], false], 0.95, 0.42]
          : 0.0
      }
    }, beforeClustersLayer)

    // 2. Zewnętrzne granice państw (podświetlane w całości po najechaniu / dotknięciu)
    map.value.addLayer({
      id: 'country-borders-base',
      type: 'line',
      source: 'country-borders-data',
      paint: {
        'line-color': isDark.value ? '#cbd5e1' : '#334155',
        'line-width': 2.2,
        'line-opacity': isActivelyClickingRegions ? 0.72 : 0.0
      }
    }, beforeClustersLayer)

    map.value.addLayer({
      id: 'country-borders-halo',
      type: 'line',
      source: 'country-borders-data',
      paint: {
        'line-color': activeAccentHex.value,
        'line-width': 12,
        'line-blur': 4,
        'line-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.45, 0.0]
      }
    }, beforeClustersLayer)

    map.value.addLayer({
      id: 'country-borders-glow',
      type: 'line',
      source: 'country-borders-data',
      paint: {
        'line-color': activeAccentHex.value,
        'line-width': 4.5,
        'line-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 1.0, 0.0]
      }
    }, beforeClustersLayer)

    map.value.addLayer({
      id: 'country-borders-hitbox',
      type: 'line',
      source: 'country-borders-data',
      paint: {
        'line-width': 22,
        'line-color': 'transparent',
        'line-opacity': 0
      }
    }, beforeClustersLayer)
  } catch (err) {
    console.error('Błąd podczas ładowania GeoJSON granic:', err)
  }
}

// Obsługa zwykłego skoku do stacji z Bazy Stacji / Kadr (chroni tryb logistics przed przypadkowym cofnięciem)
const executePendingStationJumpIfAny = () => {
  const target = settingsStore.pendingMapJump
  if (!target) return

  if (target.__openLogistics) {
    applyLogisticsJumpPayload(target)
    return
  }

  const hasValidCoords = !isNaN(Number(target.lat)) && !isNaN(Number(target.lng)) && Number(target.lat) !== 0 && Number(target.lng) !== 0
  if (!hasValidCoords && !target.id) {
    settingsStore.pendingMapJump = null
    return
  }

  mapMode.value = 'territory'
  if (!map.value) {
    setTimeout(() => initMap(), 50)
    return
  }

  if (hasValidCoords) {
    map.value.flyTo({ center: [Number(target.lng), Number(target.lat)], zoom: 15, speed: 1.6, essential: true })
  }
  if (target.id) openStationInfoPanel(target.id)
  settingsStore.pendingMapJump = null
}

// Leniwa inicjalizacja MapLibre: jeśli weszliśmy prosto w Trasy Logistyczne, nie obciążamy GPU drugim silnikiem mapy dopóki użytkownik nie przełączy na Terytoria
watch(mapMode, (nextMode) => {
  if (nextMode === 'territory') {
    if (!map.value) {
      setTimeout(() => initMap(), 60)
    } else {
      setTimeout(() => map.value?.resize(), 60)
    }
  }
})

const handleMapMobileBack = (e) => {
  if (e.defaultPrevented) return
  if (mapConfirmModal.value.show) { e.preventDefault(); mapConfirmModal.value.show = false; return }
  if (showAnalyticsModal.value) { e.preventDefault(); showAnalyticsModal.value = false; return }
  if (showAddTicketModal.value) { e.preventDefault(); showAddTicketModal.value = false; return }
  if (contextMenu.value.show) { e.preventDefault(); contextMenu.value.show = false; return }
  if (activeMenu.value || isSearchDropdownOpen.value || isRoutePeriodOpen.value) {
    e.preventDefault()
    activeMenu.value = null
    isSearchDropdownOpen.value = false
    isRoutePeriodOpen.value = false
    return
  }
  if (isSectorEditorOpen.value) { e.preventDefault(); closeSectorEditor(); return }
  if (mapMode.value === 'territory' && stationInfoPanelRef.value?.handleMobileBackStep?.()) {
    e.preventDefault()
    return
  }
  if (mapMode.value === 'logistics') {
    if (logisticsRouteRef.value?.handleMobileBackStep?.()) {
      e.preventDefault()
      return
    }
    e.preventDefault()
    mapMode.value = 'territory'
  }
}

onMounted(() => {
  window.addEventListener('ekoen:open-logistics', onWindowOpenLogistics)
  window.addEventListener('ekoen:mobile-back', handleMapMobileBack)

  try {
    const savedTechs = JSON.parse(localStorage.getItem('ekoen_hidden_techs') || '[]')
    const savedAreas = JSON.parse(localStorage.getItem('ekoen_hidden_areas') || '[]')
    savedTechs.forEach(id => { if (!store.hiddenTechs.has(id)) store.toggleTechVisibility(id) })
    savedAreas.forEach(id => { if (!store.hiddenAreas.has(id)) store.toggleAreaVisibility(id) })
  } catch (_) {}

  store.fetchMapData(store.stations?.length > 0)
  if (!ticketsStore.tickets?.length) ticketsStore.fetchTicketsData(true)
  if (!scheduleStore.events?.length && scheduleStore.fetchScheduleData) {
    scheduleStore.fetchScheduleData(true)
  }

  if (mapMode.value === 'territory') {
    setTimeout(() => {
      initMap()
    }, 150)
  }

  startAutoRefresh()
})

watch(() => settingsStore.pendingLogisticsJump, (val) => {
  if (val) applyLogisticsJumpPayload(val)
})

watch(() => settingsStore.pendingMapJump, (val) => {
  if (val) executePendingStationJumpIfAny()
})

onBeforeUnmount(() => {
  window.removeEventListener('ekoen:open-logistics', onWindowOpenLogistics)
  window.removeEventListener('ekoen:mobile-back', handleMapMobileBack)
  if (map.value) map.value.remove()
  if (autoRefreshInterval) clearInterval(autoRefreshInterval)
})

watch(() => [store.techs, store.areas, store.hiddenTechs, store.hiddenAreas], () => {
  updateSectorMap()
}, { deep: true })

watch(() => [store.stations, mergedMapTickets.value, scheduleStore.events, activeAccentHex.value], () => {
  applyFilters()
})

watch(isDark, () => {
  if (!map.value || mapMode.value !== 'territory') return
  if (sectorEditorRef.value && sectorEditorRef.value.isDrawing()) return
  const camera = { center: map.value.getCenter(), zoom: map.value.getZoom() }
  map.value.remove()
  map.value = null
  initMap(camera)
})
</script>

<style scoped>
@keyframes spin-stable { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.animate-spin-stable { animation: spin-stable 2s linear infinite; transform-origin: 100px 100px; }
.map-no-scrollbar::-webkit-scrollbar { display: none; }
.map-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes mapUiPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes mapUiBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.map-ui-card) { animation: mapUiPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.map-ui-card) { animation: mapUiBreathe 5s ease-in-out infinite; }
</style>