<template>
  <div
    :style="accentCssVars"
    class="flex flex-col w-full h-full relative z-10 overflow-y-auto overflow-x-hidden stations-custom-scrollbar transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllDropdowns"
    @scroll="handleScroll"
  >

    <!-- ===================================================================== -->
    <!-- MOBILNY NAGŁÓWEK TERENOWY (< 1024px — GÓRA: TYLKO TYTUŁ + SZUKAJKA)  -->
    <!-- ===================================================================== -->
    <div
      class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2 shrink-0 transition-colors"
      :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
    >
      <!-- Wiersz 1: Tytuł + Licznik + Przełącznik modułu + Dodawanie -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
            Baza Stacji
          </h1>
          <span
            class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
          >
            {{ store.activeModule === 'ekoen' ? `${ekoenGroups.length}/${activePool.length}` : `${filteredStations.length}/${store.stations.length}` }}
          </span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <div
            class="flex p-0.5 rounded-xl border"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="switchModule('ekoenergetyka')"
              class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="store.activeModule === 'ekoenergetyka'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              Ekoenergetyka
            </button>
            <button
              type="button"
              @click="switchModule('ekoen')"
              class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="store.activeModule === 'ekoen'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              Ekoen
            </button>
          </div>

          <button
            v-if="canManage && selectedIds.length > 0"
            type="button"
            @click="massDelete"
            class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
            :class="isDark ? 'bg-rose-500/20 border-rose-500/40 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-600'"
          >
            <span>Usuń ({{ selectedIds.length }})</span>
          </button>

          <button
            v-if="canManage"
            type="button"
            @click.stop="openAddStationModal(null)"
            class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
            :title="store.activeModule === 'ekoen' ? 'Nowy Hub / Stacja' : 'Nowa stacja'"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span class="hidden sm:inline">{{ store.activeModule === 'ekoen' ? 'Hub' : 'Stacja' }}</span>
          </button>
        </div>
      </div>

      <!-- Wiersz 2: Szukajka + Opiekun / Rozwiń Huby -->
      <div class="flex items-center gap-2 relative">
        <div
          class="relative flex-1 min-w-0 flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
        >
          <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input
            v-model="mobileSearchText"
            type="search"
            inputmode="search"
            :placeholder="store.activeModule === 'ekoen' ? 'Szukaj Huba, satelity QP, miasta...' : 'Szukaj QP (np. 20536), miasta, klienta...'"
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

        <button
          v-if="store.activeModule === 'ekoen' && ekoenGroups.length > 0"
          type="button"
          @click="toggleExpandAllHubs"
          class="h-10 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
        >
          {{ areAllHubsExpanded ? 'Zwiń ▲' : 'Rozwiń ▼' }}
        </button>

        <div v-else-if="mobileTechTabs.length > 0" class="relative shrink-0" @click.stop>
          <button
            type="button"
            @click="isMobileTechOpen = !isMobileTechOpen"
            class="h-10 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
            :class="activeMobileTechTabs.length > 0
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-2xs')"
          >
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
            <span class="max-w-[92px] truncate">
              {{ activeMobileTechTabs.length === 1 ? activeMobileTechTabs[0].shortName : (activeMobileTechTabs.length > 1 ? `Tech (${activeMobileTechTabs.length})` : 'Opiekun') }}
            </span>
          </button>

          <div
            v-if="isMobileTechOpen"
            class="absolute right-0 top-full mt-1.5 w-64 rounded-2xl border shadow-2xl z-[160] p-2.5 animate-fadeIn"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <div class="px-2 pb-2 mb-1.5 border-b flex items-center justify-between" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Filtr opiekuna stacji</span>
              <button
                v-if="activeMobileTechTabs.length > 0"
                type="button"
                @click="clearMobileTechFilters"
                class="text-[10px] font-black text-rose-500 cursor-pointer"
              >
                Wyczyść
              </button>
            </div>
            <div class="max-h-64 overflow-y-auto stations-custom-scrollbar space-y-1">
              <button
                v-for="techTab in mobileTechTabs"
                :key="techTab.id"
                type="button"
                @click="toggleMobileTechFilter(techTab.id)"
                class="w-full px-2.5 py-2 rounded-xl text-left text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                :class="(store.activeTabs || []).includes(techTab.id)
                  ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                  : (isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700')"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: techTab.color || '#0ea5e9' }"></span>
                  <span class="truncate">{{ techTab.shortName }}</span>
                </div>
                <span class="text-[10px] font-mono font-black opacity-75 shrink-0">{{ tabCounts[techTab.id] || 0 }}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Wiersz 3: Przewijalne pigułki filtrów KPI na górze -->
      <div class="flex items-center gap-1.5 overflow-x-auto stations-no-scrollbar pb-0.5 -mx-1 px-1">
        <button
          v-if="myTechTab && store.activeModule === 'ekoenergetyka'"
          type="button"
          @click="toggleMobileTechFilter(myTechTab.id)"
          class="h-8 px-3 rounded-xl border text-[11px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="(store.activeTabs || []).includes(myTechTab.id)
            ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
        >
          <span>★ Moje</span>
          <span class="text-[10px] font-mono opacity-85">{{ tabCounts[myTechTab.id] || 0 }}</span>
        </button>

        <button
          v-for="pill in mobilePrimaryPills"
          :key="pill.id"
          type="button"
          @click="setActiveTab(pill.id)"
          class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="(store.activeTabs || ['ALL']).includes(pill.id)
            ? (pill.filter === 'AWARIE'
              ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
              : 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs')
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
        >
          <span
            v-if="pill.filter === 'AWARIE' && (tabCounts[pill.id] || 0) > 0 && !(store.activeTabs || []).includes(pill.id)"
            class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"
          ></span>
          <span>{{ pill.mobileLabel }}</span>
          <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
        </button>

        <button
          v-if="store.activeModule === 'ekoenergetyka'"
          type="button"
          @click="showMobileContractFilters = !showMobileContractFilters"
          class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase whitespace-nowrap shrink-0 cursor-pointer"
          :class="hasActiveContractFilters
            ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
        >
          Umowy / SLA {{ hasActiveContractFilters ? '●' : '▾' }}
        </button>
      </div>

      <!-- Mobilny panel filtrów umownych / gwarancyjnych / SLA -->
      <div
        v-if="store.activeModule === 'ekoenergetyka' && showMobileContractFilters"
        class="grid grid-cols-2 gap-1.5 pt-1"
      >
        <select v-model="contractFilters.tryb" @change="currentPage = 1" class="h-8 px-2 rounded-xl border text-[10.5px] font-bold" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">
          <option value="ALL">Tryb: Wszystkie</option>
          <option v-for="opt in (systemDictionaries.tryb_obslugi || [])" :key="'mt_' + opt" :value="opt">{{ opt }}</option>
        </select>
        <select v-model="contractFilters.warranty" @change="currentPage = 1" class="h-8 px-2 rounded-xl border text-[10.5px] font-bold" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">
          <option value="ALL">Gwarancja EEP: Wszystkie</option>
          <option value="ON_WARRANTY">Na gwarancji EEP</option>
          <option value="POST_WARRANTY">Po gwarancji</option>
        </select>
        <select v-model="contractFilters.billing" @change="currentPage = 1" class="h-8 px-2 rounded-xl border text-[10.5px] font-bold" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">
          <option value="ALL">Rozliczenie: Wszystkie</option>
          <option v-for="opt in (systemDictionaries.wariant_rozliczenia || [])" :key="'mb_' + opt" :value="opt">{{ opt }}</option>
        </select>
        <select v-model="contractFilters.sla" @change="currentPage = 1" class="h-8 px-2 rounded-xl border text-[10.5px] font-bold" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">
          <option value="ALL">SLA: Wszystkie</option>
          <option value="TAK">SLA: TAK</option>
          <option value="NIE">SLA: NIE</option>
        </select>
        <select v-model="contractFilters.inspection" @change="currentPage = 1" class="col-span-2 h-8 px-2 rounded-xl border text-[10.5px] font-bold" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">
          <option value="ALL">Kolejny przegląd: Wszystkie</option>
          <option value="OVERDUE">Przeterminowany</option>
          <option value="PLAN_SOON">Zaplanuj (&lt;30 dni)</option>
          <option value="CURRENT">Aktualny</option>
        </select>
        <button v-if="hasActiveContractFilters" type="button" @click="resetContractFilters" class="col-span-2 h-7 rounded-lg bg-rose-500/15 text-rose-500 text-[10px] font-black uppercase cursor-pointer">
          Wyczyść filtry umów ✕
        </button>
      </div>
    </div>

    <!-- ===================================================================== -->
    <!-- WIDOK DESKTOPOWY NAGŁÓWKA (>= 1024px — BEZ ZMIAN)                     -->
    <!-- ===================================================================== -->
    <div class="hidden lg:block shrink-0">
      <!-- 1. UNIWERSALNE KPI -->
      <UniversalKpi
        title="Baza Stacji"
        :subtitle="store.activeModule === 'ekoen'
          ? 'Infrastruktura własna, dzierżawiona, Huby + Satelity oraz warunki SLA.'
          : 'Zarządzanie infrastrukturą ładowania i jej lokalizacją.'"
        :views="[
          { label: 'Ekoenergetyka', value: 'ekoenergetyka' },
          { label: 'Ekoen', value: 'ekoen' }
        ]"
        :activeView="store.activeModule"
        @switch-view="switchModule"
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

      <!-- 2. UNIWERSALNA WYSZUKIWARKA -->
      <UniversalSearch
        :queries="store.searchQueriesMain"
        :placeholder="store.activeModule === 'ekoen'
          ? 'Szukaj Huba, QP satelity, formy własności, warunku umowy, miasta...'
          : 'Szukaj QP, ID zgłoszenia, klienta, miasta, modelu, opiekuna...'"
        @add-row="store.searchQueriesMain.push({ id: 'sq_' + Date.now(), logic: 'AND', text: '' })"
        @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
      >
        <template #actions>
          <button
            v-if="store.activeModule === 'ekoen' && ekoenGroups.length > 0"
            type="button"
            @click="toggleExpandAllHubs"
            class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-3.5 rounded-xl text-xs h-[42px] mr-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
          >
            {{ areAllHubsExpanded ? 'Zwiń wszystkie' : 'Rozwiń wszystkie' }}
          </button>

          <div
            class="border rounded-xl px-3.5 sm:px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
          >
            <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            <span class="hidden sm:inline">WIDOCZNYCH:</span>
            <span class="text-[var(--acc)] font-black text-sm sm:ml-1">
              {{ store.activeModule === 'ekoen' ? `${ekoenGroups.length} / ${activePool.length}` : `${filteredStations.length} / ${store.stations.length}` }}
            </span>
          </div>

          <div v-if="store.activeModule === 'ekoenergetyka'" class="relative hidden lg:block">
            <button
              @click.stop="isColDropdownOpen = !isColDropdownOpen"
              class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-colors flex items-center gap-2 h-[42px] mr-2 cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
            >
              <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
              <span>Kolumny</span>
            </button>

            <div
              v-show="isColDropdownOpen"
              @click.stop
              class="absolute right-0 top-full mt-2 w-56 border rounded-2xl shadow-xl z-[150] p-4"
              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
            >
              <p
                class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3 border-b pb-2 px-2"
                :class="isDark ? 'border-slate-800' : 'border-slate-100'"
              >
                WIDOCZNE KOLUMNY
              </p>
              <div class="max-h-[320px] overflow-y-auto stations-custom-scrollbar pr-1">
                <div
                  v-for="(col, idx) in columns"
                  :key="col.id"
                  v-show="!col.locked"
                  draggable="true"
                  @dragstart="draggedMenuColIdx = idx"
                  @dragover.prevent
                  @drop="onMenuColDrop(idx)"
                  @click.stop="col.visible = !col.visible; saveColumnsConfig()"
                  class="flex items-center gap-3 w-full cursor-pointer px-3 py-2.5 rounded-lg transition-all mb-1 group"
                  :class="col.visible
                    ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                    : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-50')"
                >
                  <div class="w-1.5 h-6 rounded-full shrink-0 transition-all" :class="col.visible ? 'bg-[var(--acc)]' : 'bg-transparent'"></div>
                  <span class="text-[11px] font-black uppercase tracking-widest flex-1">{{ col.label }}</span>
                </div>
              </div>
            </div>
          </div>

          <button
            v-if="canManage && selectedIds.length > 0"
            @click="massDelete"
            class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
            :class="isDark ? 'bg-red-500/15 border-red-500/35 text-red-300 hover:bg-red-500/25' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            <span>Usuń ({{ selectedIds.length }})</span>
          </button>

          <button
            v-if="canManage"
            @click.stop="openAddStationModal(null)"
            class="bg-[var(--acc)] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
            :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.25)}` }"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>{{ store.activeModule === 'ekoen' ? 'Nowy Hub / Stacja' : 'Nowa stacja' }}</span>
          </button>
        </template>
      </UniversalSearch>

      <!-- PASEK FILTRÓW UMÓW, GWARANCJI EEP, ROZLICZEŃ, SLA I PRZEGLĄDÓW (ZASILANY Z SLOWNIKI) -->
      <div v-if="store.activeModule === 'ekoenergetyka'" class="px-6 lg:px-8 pt-1 pb-1">
        <div
          class="rounded-2xl border px-3.5 py-2.5 flex items-center gap-2 flex-wrap shadow-2xs"
          :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90'"
        >
          <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1 shrink-0">
            Umowy i SLA:
          </span>

          <select
            v-model="contractFilters.tryb"
            @change="currentPage = 1"
            class="h-8 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer max-w-[195px]"
            :class="contractFilters.tryb !== 'ALL'
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700')"
          >
            <option value="ALL">Tryb obsługi: Wszystkie</option>
            <option v-for="opt in (systemDictionaries.tryb_obslugi || [])" :key="'dt_' + opt" :value="opt">{{ opt }}</option>
            <option value="EMPTY">Brak przypisanego trybu</option>
          </select>

          <select
            v-model="contractFilters.warranty"
            @change="currentPage = 1"
            class="h-8 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
            :class="contractFilters.warranty !== 'ALL'
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700')"
          >
            <option value="ALL">Gwarancja EEP: Wszystkie</option>
            <option value="ON_WARRANTY">NA GWARANCJI EEP</option>
            <option value="POST_WARRANTY">PO GWARANCJI</option>
          </select>

          <select
            v-model="contractFilters.billing"
            @change="currentPage = 1"
            class="h-8 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer max-w-[235px]"
            :class="contractFilters.billing !== 'ALL'
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700')"
          >
            <option value="ALL">Wariant rozliczenia: Wszystkie</option>
            <option v-for="opt in (systemDictionaries.wariant_rozliczenia || [])" :key="'db_' + opt" :value="opt">{{ opt }}</option>
          </select>

          <select
            v-model="contractFilters.sla"
            @change="currentPage = 1"
            class="h-8 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
            :class="contractFilters.sla !== 'ALL'
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700')"
          >
            <option value="ALL">SLA: Wszystkie</option>
            <option value="TAK">SLA: TAK</option>
            <option value="NIE">SLA: NIE</option>
          </select>

          <select
            v-model="contractFilters.inspection"
            @change="currentPage = 1"
            class="h-8 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
            :class="contractFilters.inspection !== 'ALL'
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700')"
          >
            <option value="ALL">Kolejny przegląd: Wszystkie</option>
            <option value="OVERDUE">Przeterminowany</option>
            <option value="PLAN_SOON">Zaplanuj (&lt;30 dni)</option>
            <option value="CURRENT">Aktualny</option>
          </select>

          <button
            v-if="hasActiveContractFilters"
            type="button"
            @click="resetContractFilters"
            class="h-8 px-3 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-500 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors ml-auto"
          >
            Wyczyść filtry ✕
          </button>
        </div>
      </div>
    </div>

    <!-- 3. GŁÓWNA TREŚĆ -->
    <div class="px-3.5 sm:px-6 lg:px-8 pt-4 pb-8 flex-1 flex flex-col relative shrink-0 w-full min-w-0">

      <div v-if="store.isLoading && activePool.length === 0" class="flex-1 flex flex-col gap-3 w-full">
        <div
          v-for="n in 5"
          :key="n"
          class="w-full border rounded-2xl p-4 shadow-sm animate-pulse flex flex-col gap-4"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="h-10 rounded-xl w-full" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>
        </div>
      </div>

      <StationsList
        v-else
        :stations="paginatedStations"
        :ekoenGroups="paginatedEkoenGroups"
        :isLoading="store.isLoading"
        :visibleColumns="visibleColumns"
        :selectedIds="selectedIds"
        :mutedIds="store.mutedIds"
        :currentSort="currentSort"
        @sort="sortBy"
        @toggle-select-all="toggleSelectAll"
        @toggle-select="toggleSelectOne"
        @toggle-mute-all="toggleMuteAll"
        @toggle-mute="toggleMuteOne"
        @drag-start="idx => draggedHeaderIdx = idx"
        @drop-col="onHeaderDrop"
        @open-analytics="openAnalytics"
        @open-edit="openAddStationModal"
        @create-ticket="openCreateTicketForStation"
        @jump-ticket="handleJumpToTicketFromStation"
        @quick-save-ekoen="handleQuickSaveEkoen"
        @notify="showToast"
        @copy="(lbl) => showToast(`Skopiowano: ${lbl}`, 2000)"
      />
    </div>

    <!-- TOAST (na mobile uniesiony nad Dolny Dok) -->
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

    <!-- MODALE -->
    <UniversalTabModal
      :show="showTabModal" :isEditing="!!editingTabId" :form="modalForm" :searchQueries="searchQueriesModal"
      @close="showTabModal = false" @save="saveTab"
    />
    <ConfirmModal
      :show="confirmModal.show" :message="confirmModal.message"
      @cancel="confirmModal.show = false" @confirm="executeConfirm"
    />

    <!-- Analityka stacji / satelity -->
    <StationAnalyticsModal
      :show="showAnalyticsModal"
      :stationQp="analyticsQp"
      @close="showAnalyticsModal = false"
      @create-ticket="openCreateTicketForStation"
    />

    <!-- Formularz dodawania / edycji stacji Ekoenergetyka -->
    <StationFormModal
      ref="stationFormModalRef"
      @save="handleStationFormSaved"
      @saved="handleStationFormSaved"
    />

    <!-- Szybkie tworzenie zgłoszenia serwisowego prosto z karty stacji w terenie -->
    <TicketsFormModal
      :show="showQuickTicketModal"
      :prefilledQp="quickTicketQp"
      :canCreateMassAction="false"
      @close="showQuickTicketModal = false"
      @save="handleSaveQuickTicketFromStation"
    />

    <!-- Dedykowany kreator: Hub + Satelity + Własność + Umowy SLA (zakładka Ekoen) -->
    <EkoenInfraModal
      :show="showEkoenInfraModal"
      :unitData="ekoenUnitToEdit"
      @close="showEkoenInfraModal = false"
      @save="handleSaveEkoenModal"
      @delete="handleDeleteEkoenFromModal"
    />

  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  useStationsStore,
  STATIONS_UI_KEY,
  parseUnitSatellites,
  parseUnitContractTags
} from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useTicketsStore, parseStationTicketCode } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useClientsStore } from '../../stores/useClientsStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { isChannelBusy, useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import StationsList from './StationsList.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'
import StationFormModal from '../../modals/StationFormModal.vue'
import TicketsFormModal from '../../modals/TicketsFormModal.vue'
import EkoenInfraModal from '../../modals/EkoenInfraModal.vue'

const store = useStationsStore()
const mapStore = useMapStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const clientsStore = useClientsStore()
const settingsStore = useSettingsStore()

const {
  isDark,
  canManage,
  myTechName,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha,
  systemDictionaries,
  evaluateStationServiceProfile
} = useModalIntelligence()

const showMobileContractFilters = ref(false)
const contractFilters = reactive({
  tryb: 'ALL',
  warranty: 'ALL',
  billing: 'ALL',
  sla: 'ALL',
  inspection: 'ALL'
})

const hasActiveContractFilters = computed(() =>
  contractFilters.tryb !== 'ALL' ||
  contractFilters.warranty !== 'ALL' ||
  contractFilters.billing !== 'ALL' ||
  contractFilters.sla !== 'ALL' ||
  contractFilters.inspection !== 'ALL'
)

const resetContractFilters = () => {
  contractFilters.tryb = 'ALL'
  contractFilters.warranty = 'ALL'
  contractFilters.billing = 'ALL'
  contractFilters.sla = 'ALL'
  contractFilters.inspection = 'ALL'
  currentPage.value = 1
}

const matchesStationContractFilters = (s) => {
  if (store.activeModule !== 'ekoenergetyka' || !hasActiveContractFilters.value) return true
  const prof = evaluateStationServiceProfile(s)

  if (contractFilters.tryb !== 'ALL') {
    if (contractFilters.tryb === 'EMPTY') {
      if (prof.trybObslugi) return false
    } else if (prof.trybObslugi.toLowerCase() !== contractFilters.tryb.toLowerCase()) {
      return false
    }
  }
  if (contractFilters.warranty === 'ON_WARRANTY' && !prof.warranty.isOnEepWarranty) return false
  if (contractFilters.warranty === 'POST_WARRANTY' && prof.warranty.isOnEepWarranty) return false
  if (contractFilters.billing !== 'ALL' && prof.wariantRozliczenia.toLowerCase() !== contractFilters.billing.toLowerCase()) return false
  if (contractFilters.sla === 'TAK' && !prof.slaAktywne) return false
  if (contractFilters.sla === 'NIE' && prof.slaAktywne) return false
  if (contractFilters.inspection !== 'ALL' && prof.inspection.state !== contractFilters.inspection) return false

  return true
}

const isMobileTechOpen = ref(false)
const showQuickTicketModal = ref(false)
const quickTicketQp = ref('')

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

const MOBILE_TAB_SHORT_LABELS = {
  ALL: 'Wszystkie',
  AWARIE: 'Awarie',
  NO_GPS: 'Brak GPS',
  MUTED: 'Wyciszone',
  EKO_HUBS: 'Huby',
  EKO_OWNED: 'Własne',
  EKO_LEASED: 'Dzierżawa',
  EKO_CLIENT_MAINT: 'Klienta'
}

const mobilePrimaryPills = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && t.id !== 'GROUP_TECHS' && !String(t.id).startsWith('TECH_') && !t.isHidden)
    .map(t => ({
      ...t,
      mobileLabel: MOBILE_TAB_SHORT_LABELS[t.filter] || t.name
    }))
)

const mobileTechTabs = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && String(t.id).startsWith('TECH_'))
    .map(t => ({
      ...t,
      shortName: formatAccountName(t.name)
    }))
)

const activeMobileTechTabs = computed(() => {
  const act = store.activeTabs || []
  return mobileTechTabs.value.filter(t => act.includes(t.id))
})

const myTechTab = computed(() => {
  const meLow = String(myTechName.value || '').trim().toLowerCase()
  if (!meLow) return null
  return mobileTechTabs.value.find(t => t.shortName.toLowerCase() === meLow) || null
})

const toggleMobileTechFilter = (tabId) => {
  const tabRef = (store.kpiTabs || []).find(t => t.id === tabId)
  if (tabRef && tabRef.isHidden) tabRef.isHidden = false
  setActiveTab(tabId)
}

const clearMobileTechFilters = () => {
  const nonTech = (store.activeTabs || []).filter(id => !String(id).startsWith('TECH_'))
  store.activeTabs = nonTech.length > 0 ? nonTech : ['ALL']
  isMobileTechOpen.value = false
  currentPage.value = 1
  saveUserConfig()
}

const openCreateTicketForStation = (qpRaw) => {
  const cleanQp = String(qpRaw || '').split('-').slice(0, 2).join('-').trim().toUpperCase()
  quickTicketQp.value = cleanQp === '-' ? '' : cleanQp
  showAnalyticsModal.value = false
  showQuickTicketModal.value = true
}

const handleSaveQuickTicketFromStation = (ticketPayload) => {
  const payload = { ...(ticketPayload || {}) }
  const actionMode = String(payload.__actionMode || 'CREATE').toUpperCase()
  const sourceType = String(payload.__sourceType || 'EKOEN').toUpperCase()
  const dispCode = payload.__displayCode || payload.ekoen_code || payload.ticket_code || payload.ticket_number || ''

  if (payload.__handledGt) {
    showQuickTicketModal.value = false
    showToast(actionMode === 'REOPEN' ? `Ożywiono pozycję #${dispCode}!` : `Zapisano zmiany w #${dispCode}!`, 3000)
    return
  }

  if (!String(payload.id || '').trim()) {
    payload.id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `eko_${Date.now()}_${Math.floor(Math.random() * 1000)}`
  }

  if (sourceType !== 'AXON' && actionMode === 'CREATE') {
    const curNum = String(payload.ticket_number || payload.ekoen_code || '').trim()
    if (!parseStationTicketCode(curNum)) {
      const generatedCode = ticketsStore.computeNextStationTicketNumber(payload.qp_id || payload.station_id)
      payload.ticket_number = generatedCode
      payload.ekoen_code = generatedCode
    }
  }

  const finalCode = dispCode || payload.ekoen_code || payload.ticket_code || payload.ticket_number || payload.id
  ticketsStore.saveTicketToBase(payload)
  showQuickTicketModal.value = false
  showToast(
    actionMode === 'REOPEN'
      ? `Ponownie otwarto zgłoszenie #${finalCode}!`
      : (actionMode === 'EDIT' ? `Zapisano zmiany w #${finalCode}!` : `Utworzono zgłoszenie #${finalCode}!`),
    3000
  )
}

const handleJumpToTicketFromStation = (ticketObj) => {
  const code = String(ticketObj?.display_id || ticketObj?.raw_id || '').replace(/^#/, '').trim()
  const qp = String(ticketObj?.qp_match || '').trim().toUpperCase()
  if (!code && !qp) return

  const isEko = Boolean(parseStationTicketCode(code)) || /^(EE_|EKO-|EKOEN|BEZ-QP-|GT-)/i.test(code)
  ticketsStore.requestTicketJump({
    ticketCode: code,
    qp,
    targetModule: isEko ? 'ekoen' : 'axon'
  })
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

const currentPage = ref(1)
const selectedIds = ref([])
const toast = ref({ show: false, msg: '' })

const showToast = (msg, duration = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

const switchModule = (mod) => {
  store.activeModule = mod
  store.activeTabs = ['ALL']
  selectedIds.value = []
  currentPage.value = 1
  store.loadTabsConfiguration()
  if (mod === 'ekoenergetyka') store.setupTechTabs()
  persistStationsUiConfig()
}

const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const showAnalyticsModal = ref(false)
const analyticsQp = ref('')
const stationFormModalRef = ref(null)

// Stan modala Etapu 2 (Infrastruktura Ekoen)
const showEkoenInfraModal = ref(false)
const ekoenUnitToEdit = ref(null)

const isColDropdownOpen = ref(false)
const currentSort = ref({ col: null, dir: 'asc' })
const draggedMenuColIdx = ref(null)
const draggedHeaderIdx = ref(null)

const columns = ref([
  { id: 'actions', label: 'AKCJE', visible: true, locked: true, sortable: false, width: '88px' },
  { id: 'public_id', label: 'ID STACJI', visible: true, sortable: true, width: '104px' },
  { id: 'client', label: 'KLIENT', visible: true, sortable: true, width: '150px' },
  { id: 'location', label: 'LOKALIZACJA', visible: true, sortable: true, width: '170px' },
  { id: 'tryb_obslugi', label: 'TRYB OBSŁUGI', visible: true, sortable: true, width: '152px' },
  { id: 'gwarancja_eep', label: 'GWARANCJA EEP', visible: true, sortable: true, width: '146px' },
  { id: 'wariant_rozliczenia', label: 'ROZLICZENIE', visible: true, sortable: true, width: '175px' },
  { id: 'sla_info', label: 'SLA', visible: true, sortable: true, width: '128px' },
  { id: 'kolejny_przeglad', label: 'KOLEJNY PRZEGLĄD', visible: true, sortable: true, width: '142px' },
  { id: 'model', label: 'MODEL', visible: true, sortable: true, width: '132px' },
  { id: 'udt', label: 'OSTATNI UDT', visible: false, sortable: true, width: '102px' },
  { id: 'region', label: 'REGION', visible: false, sortable: true, width: '112px' },
  { id: 'ticket', label: 'ZGŁOSZENIE', visible: true, sortable: true, width: '138px' },
  { id: 'tech', label: 'OPIEKUN', visible: true, sortable: true, width: '142px' },
  { id: 'status', label: 'STATUS', visible: true, sortable: true, width: '168px' }
])

const visibleColumns = computed(() => columns.value.filter(c => c.visible))

const activePool = computed(() =>
  store.activeModule === 'ekoen' ? (store.ekoenUnits || []) : (store.stations || [])
)

const clientLookupMap = computed(() => {
  const map = new Map()
  ;(store.clients || []).forEach(c => {
    if (c?.id) map.set(String(c.id).toLowerCase(), String(c.name || ''))
    if (c?.name) map.set(String(c.name).toLowerCase(), String(c.name || ''))
  })
  ;(clientsStore.clients || []).forEach(c => {
    if (c?.id) map.set(String(c.id).toLowerCase(), String(c.name || ''))
    if (c?.name) map.set(String(c.name).toLowerCase(), String(c.name || ''))
  })
  return map
})

// Zbuforowany indeks wyszukiwania O(1) — przeszukuje też wszystkie satelity w Hubie, warunki umowy, tagi i zależności
const stationHaystackMap = computed(() => {
  void store.tickets
  const map = new WeakMap()
  activePool.value.forEach(s => {
    const clientName = s.client_name || clientLookupMap.value.get(String(s.client_id || '').toLowerCase()) || String(s.client_id || '')
    const liveTickets = store.getStationActiveTickets(s)
    const ticketsTxt = liveTickets.map(t => `${t.display_id} ${t.technician_id} ${t.status} ${t.category}`).join(' ')
    const satsTxt = parseUnitSatellites(s)
      .map(sat => `${sat.public_id} ${sat.name} ${sat.model} ${sat.connectors} ${sat.serial_number} ${sat.notes}`)
      .join(' | ')
    const tagsTxt = parseUnitContractTags(s).join(' | ')

    map.set(
      s,
      [
        s.public_id,
        s.name,
        clientName,
        s.cpo_operator,
        s.ownership_type,
        s.cost_model,
        s.sla_hours,
        s.service_terms,
        s.dependency_note,
        tagsTxt,
        satsTxt,
        s.city,
        s.street,
        s.street_number,
        s.region,
        s.country,
        s.tryb_obslugi,
        s.nr_umowy,
        s.wariant_rozliczenia,
        s.sla_wariant,
        s.sla_uwagi,
        s.gwarancja_eep_do,
        s.kolejny_przeglad,
        s.model,
        s.power_kw,
        s.serial_number,
        s.technician_id,
        ticketsTxt
      ].filter(Boolean).join(' | ').toLowerCase()
    )
  })
  return map
})

const checkStationSearch = (s, queryObjOrStr) => {
  const q = String(queryObjOrStr?.text ?? queryObjOrStr ?? '').toLowerCase().trim()
  if (!q) return true

  if (q.startsWith('technik:') || q.startsWith('tech_exact:')) {
    const techNeedle = q.replace(/^technik:|^tech_exact:/, '').trim()
    return String(s.technician_id || '').toLowerCase().includes(techNeedle)
  }

  const hay = stationHaystackMap.value.get(s)
  return hay !== undefined ? hay.includes(q) : false
}

const evaluateStationTab = (s, tab) => {
  if (tab.filter === 'ALL') return true
  if (tab.filter === 'AWARIE') return store.getStationActiveTickets(s).length > 0
  if (tab.filter === 'NO_GPS') return !s.gps_lat || !s.gps_lng || String(s.gps_lat).trim() === ''
  if (tab.filter === 'MUTED') return store.mutedIds.has(s.id)

  if (tab.filter === 'EKO_HUBS') {
    return String(s.unit_type || '').toUpperCase() === 'HUB' || parseUnitSatellites(s).length > 0
  }
  if (tab.filter === 'EKO_OWNED') {
    const own = String(s.ownership_type || 'WŁASNA EKOEN').toUpperCase()
    return own.includes('WŁASN') || own.includes('WLASN') || own.includes('WSPÓŁ') || own.includes('REV')
  }
  if (tab.filter === 'EKO_LEASED') {
    const own = String(s.ownership_type || '').toUpperCase()
    return own.includes('WYNAJ') || own.includes('DZIERŻ') || own.includes('DZIERZ') || own.includes('LEASING')
  }
  if (tab.filter === 'EKO_CLIENT_MAINT') {
    return String(s.ownership_type || '').toUpperCase().includes('KLIENT')
  }

  if ((tab.filter === 'CUSTOM' || tab.filter === 'SYSTEM') && tab.customQueries) {
    const validSearch = tab.customQueries.filter(q => q.text.trim() !== '')
    if (validSearch.length === 0) return true

    let match = checkStationSearch(s, validSearch[0].text)
    if (validSearch[0].logic === 'NOT') match = !match
    for (let i = 1; i < validSearch.length; i++) {
      const cMet = checkStationSearch(s, validSearch[i].text)
      if (validSearch[i].logic === 'AND') match = match && cMet
      else if (validSearch[i].logic === 'OR') match = match || cMet
      else if (validSearch[i].logic === 'NOT') match = match && !cMet
    }
    return match
  }
  return true
}

store.getBaseList = () => activePool.value
store.duplicateIds = []

const { evaluateQueries } = useSmartKpiFilters(store, checkStationSearch)

const tabCounts = computed(() => {
  const counts = {}
  if (!store.kpiTabs) return counts

  let searchFilteredBase = activePool.value.filter(matchesStationContractFilters)
  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')

  if (validSearch.length > 0) {
    searchFilteredBase = searchFilteredBase.filter(s => evaluateQueries(s, store.searchQueriesMain))
  }

  store.kpiTabs.forEach(tab => {
    const isTech = tab.id.startsWith('TECH_')
    const activeTabsIds = store.activeTabs || ['ALL']
    const activeTabObjs = activeTabsIds.filter(id => id !== 'ALL').map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)

    const techTabs = activeTabObjs.filter(t => t.id.startsWith('TECH_'))
    const otherTabs = activeTabObjs.filter(t => !t.id.startsWith('TECH_'))

    const simulatedTechGroup = isTech ? [tab] : techTabs
    const simulatedOtherGroup = !isTech ? [...otherTabs, tab] : otherTabs

    counts[tab.id] = searchFilteredBase.filter(s => {
      const passTech = simulatedTechGroup.length === 0 || simulatedTechGroup.some(t => evaluateStationTab(s, t))
      const passOther = simulatedOtherGroup.length === 0 || simulatedOtherGroup.every(tabObj => evaluateStationTab(s, tabObj))
      return passTech && passOther
    }).length
  })

  return counts
})

const filteredStations = computed(() => {
  let base = activePool.value.filter(matchesStationContractFilters)
  const activeTabsIds = store.activeTabs || ['ALL']

  if (!activeTabsIds.includes('ALL')) {
    const activeTabObjs = activeTabsIds.map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)
    const techTabs = activeTabObjs.filter(t => t.id.startsWith('TECH_'))
    const otherTabs = activeTabObjs.filter(t => !t.id.startsWith('TECH_'))

    base = base.filter(s => {
      const passTech = techTabs.length === 0 || techTabs.some(tab => evaluateStationTab(s, tab))
      const passOther = otherTabs.length === 0 || otherTabs.every(tab => evaluateStationTab(s, tab))
      return passTech && passOther
    })
  }

  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')
  if (validSearch.length > 0) {
    base = base.filter(s => evaluateQueries(s, store.searchQueriesMain))
  }

  if (currentSort.value.col) {
    const col = currentSort.value.col
    const mul = currentSort.value.dir === 'asc' ? 1 : -1

    base.sort((a, b) => {
      if (col === 'ticket' || col === 'status') {
        const cntA = store.getStationActiveTickets(a).length
        const cntB = store.getStationActiveTickets(b).length
        if (cntA !== cntB) return (cntA - cntB) * mul
      }

      let valA = '', valB = ''
      if (col === 'client') {
        valA = (a.client_name || clientLookupMap.value.get(String(a.client_id || '').toLowerCase()) || String(a.client_id || '')).toLowerCase()
        valB = (b.client_name || clientLookupMap.value.get(String(b.client_id || '').toLowerCase()) || String(b.client_id || '')).toLowerCase()
      } else if (col === 'tech') {
        valA = a.technician_id || ''
        valB = b.technician_id || ''
      } else if (col === 'location') {
        valA = a.city || ''
        valB = b.city || ''
      } else if (col === 'udt') {
        valA = a.inspection_date || ''
        valB = b.inspection_date || ''
      } else if (col === 'tryb_obslugi') {
        valA = a.tryb_obslugi || ''
        valB = b.tryb_obslugi || ''
      } else if (col === 'gwarancja_eep') {
        valA = a.gwarancja_eep_do || ''
        valB = b.gwarancja_eep_do || ''
      } else if (col === 'wariant_rozliczenia') {
        valA = a.wariant_rozliczenia || ''
        valB = b.wariant_rozliczenia || ''
      } else if (col === 'sla_info') {
        valA = `${a.sla_aktywne || 'NIE'}_${a.sla_wariant || ''}`
        valB = `${b.sla_aktywne || 'NIE'}_${b.sla_wariant || ''}`
      } else if (col === 'kolejny_przeglad') {
        valA = evaluateStationServiceProfile(a).inspection.nextDateIso || '9999-12-31'
        valB = evaluateStationServiceProfile(b).inspection.nextDateIso || '9999-12-31'
      } else {
        valA = a[col] || ''
        valB = b[col] || ''
      }

      return String(valA).localeCompare(String(valB), 'pl', { numeric: true }) * mul
    })
  }

  return base
})

const paginatedStations = computed(() => filteredStations.value.slice(0, currentPage.value * 50))

// Znormalizowane obiekty Hubów i Stacji dla zakładki Ekoen (najpierw Huby, potem stacje pojedyncze)
const ekoenGroups = computed(() => {
  if (store.activeModule !== 'ekoen') return []
  return filteredStations.value
    .map(u => {
      const sats = parseUnitSatellites(u)
      const tags = parseUnitContractTags(u)
      const isHub = String(u.unit_type || '').toUpperCase() === 'HUB' || sats.length > 0
      return {
        ...u,
        isHub,
        satellites: sats,
        contract_tags: tags
      }
    })
    .sort((a, b) => {
      if (a.isHub !== b.isHub) return a.isHub ? -1 : 1
      return String(a.name || a.public_id || '').localeCompare(String(b.name || b.public_id || ''), 'pl', { numeric: true })
    })
})

const paginatedEkoenGroups = computed(() => ekoenGroups.value.slice(0, currentPage.value * 50))

const areAllHubsExpanded = computed(() =>
  paginatedEkoenGroups.value.length > 0 &&
  paginatedEkoenGroups.value.every(g => store.expandedHubIds.includes(g.id))
)

const toggleExpandAllHubs = () => {
  store.expandedHubIds = areAllHubsExpanded.value
    ? []
    : paginatedEkoenGroups.value.map(g => g.id)
  persistStationsUiConfig()
}

const sortBy = (colId) => {
  if (currentSort.value.col === colId) currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  else { currentSort.value.col = colId; currentSort.value.dir = 'asc' }
  persistStationsUiConfig()
}

const toggleSelectAll = () => {
  const targetList = store.activeModule === 'ekoen' ? ekoenGroups.value : filteredStations.value
  if (selectedIds.value.length === targetList.length) selectedIds.value = []
  else selectedIds.value = targetList.map(t => t.id)
}

const toggleSelectOne = (id) => {
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter(x => x !== id)
  else selectedIds.value.push(id)
}

const toggleMuteAll = () => {
  if (selectedIds.value.length === 0) {
    showToast('Zaznacz najpierw obiekty na liście!')
    return
  }
  if (store.activeModule === 'ekoen') store.toggleMuteEkoenBulk(selectedIds.value)
  else store.toggleMuteBulk(selectedIds.value)
  persistStationsUiConfig()
  showToast(`Zmieniono status wyciszenia dla ${selectedIds.value.length} pozycji.`)
}

const toggleMuteOne = (id) => {
  if (store.activeModule === 'ekoen') store.toggleMuteEkoenBulk([id])
  else store.toggleMuteBulk([id])
  persistStationsUiConfig()
  showToast('Zmieniono status wyciszenia.')
}

const massDelete = () => {
  const isEkoMod = store.activeModule === 'ekoen'
  confirmModal.value = {
    show: true,
    message: `Czy na pewno chcesz usunąć ${selectedIds.value.length} zaznaczonych pozycji?`,
    onConfirm: () => {
      if (isEkoMod) {
        store.deleteEkoenUnitsBulk(selectedIds.value, (err) => {
          showToast(`Cofnięto usunięcie: ${err?.message || err}`, 3500)
        })
      } else {
        store.deleteStationsBulk(selectedIds.value, (err) => {
          showToast(`Cofnięto usunięcie: ${err?.message || err}`, 3500)
        })
      }
      selectedIds.value = []
      showToast('Usunięto zaznaczone pozycje!')
    }
  }
}

const openAddStationModal = (id = null) => {
  const isRealId = id !== null && typeof id !== 'object'

  // Zakładka Ekoen otwiera dedykowany kreator Hubów, Satelit i Umów SLA
  if (store.activeModule === 'ekoen') {
    ekoenUnitToEdit.value = isRealId
      ? (store.ekoenUnits.find(x => String(x.id) === String(id)) || null)
      : null
    showEkoenInfraModal.value = true
    return
  }

  if (!stationFormModalRef.value) return
  if (isRealId) {
    const s = store.stations.find(x => String(x.id) === String(id))
    if (s) {
      stationFormModalRef.value.open(true, s.gps_lat, s.gps_lng, s)
      return
    }
  }
  stationFormModalRef.value.open(false, null, null)
}

const handleSaveEkoenModal = (payload) => {
  showEkoenInfraModal.value = false
  store.saveEkoenUnit(
    payload,
    () => showToast(payload.unit_type === 'HUB' ? 'Zapisano Hub i satelity!' : 'Zapisano stację Ekoen!'),
    (err) => showToast(`Cofnięto zapis: ${err?.message || err}`, 3500)
  )
}

const handleQuickSaveEkoen = (payload) => {
  store.saveEkoenUnit(
    payload,
    () => showToast('Zaktualizowano listę satelit w Hubie!'),
    (err) => showToast(`Cofnięto zmianę: ${err?.message || err}`, 3500)
  )
}

const handleDeleteEkoenFromModal = (id) => {
  showEkoenInfraModal.value = false
  confirmModal.value = {
    show: true,
    message: 'Czy na pewno chcesz bezpowrotnie usunąć ten obiekt wraz z jego satelitami?',
    onConfirm: () => {
      store.deleteEkoenUnitsBulk([id], (err) => {
        showToast(`Cofnięto usunięcie: ${err?.message || err}`, 3500)
      })
      selectedIds.value = selectedIds.value.filter(x => String(x) !== String(id))
      showToast('Obiekt usunięty!')
    }
  }
}

const openAnalytics = (qp) => {
  if (!qp || qp === '-') return
  analyticsQp.value = qp
  showAnalyticsModal.value = true
}

const DEFAULT_COLUMNS_TEMPLATE = JSON.parse(JSON.stringify(columns.value))
const STATIONS_COLS_SCHEMA_VERSION = 4

const loadStationsUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STATIONS_UI_KEY)) || {}

    if (Array.isArray(saved.cols_stations) && saved.cols_stations.length > 0) {
      const isCurrentSchema = saved.schemaVersion === STATIONS_COLS_SCHEMA_VERSION
      const mergedCols = saved.cols_stations
        .map(sc => {
          const def = DEFAULT_COLUMNS_TEMPLATE.find(dc => dc.id === sc.id)
          if (!def) return null
          return {
            ...def,
            visible: sc.visible !== undefined ? sc.visible : def.visible,
            width: isCurrentSchema && sc.width ? sc.width : def.width
          }
        })
        .filter(Boolean)

      DEFAULT_COLUMNS_TEMPLATE.forEach(dc => {
        if (!mergedCols.some(mc => mc.id === dc.id)) mergedCols.push({ ...dc })
      })
      columns.value = mergedCols
    }
    if (saved.sort_stations && saved.sort_stations.col !== undefined) {
      currentSort.value = saved.sort_stations
    }

    // Domyślnie zawsze 'ekoenergetyka', a jeśli użytkownik wybrał wcześniej 'ekoen' — przywraca jego wybór
    store.activeModule = saved.active_module === 'ekoen' ? 'ekoen' : 'ekoenergetyka'

    if (Array.isArray(saved.active_tabs) && saved.active_tabs.length > 0) {
      store.activeTabs = saved.active_tabs
    }
    if (Array.isArray(saved.expanded_hubs)) {
      store.expandedHubIds = saved.expanded_hubs
    }
    store.loadTabsConfiguration()
    if (store.activeModule === 'ekoenergetyka') store.setupTechTabs()
  } catch (_) {}
}

const persistStationsUiConfig = () => {
  store.saveTabsConfiguration({
    schemaVersion: STATIONS_COLS_SCHEMA_VERSION,
    cols_stations: columns.value,
    sort_stations: currentSort.value
  })
}

const saveColumnsConfig = () => persistStationsUiConfig()

const onMenuColDrop = (targetIdx) => {
  if (draggedMenuColIdx.value === null || draggedMenuColIdx.value === targetIdx) return
  const moved = columns.value.splice(draggedMenuColIdx.value, 1)[0]
  columns.value.splice(targetIdx, 0, moved)
  draggedMenuColIdx.value = null
  saveColumnsConfig()
}

const onHeaderDrop = (targetIdx) => {
  if (draggedHeaderIdx.value === null || draggedHeaderIdx.value === targetIdx) return
  const draggedColId = visibleColumns.value[draggedHeaderIdx.value].id
  const targetColId = visibleColumns.value[targetIdx].id
  if (draggedColId === 'actions' || targetColId === 'actions') return
  const realDraggedIdx = columns.value.findIndex(c => c.id === draggedColId)
  const realTargetIdx = columns.value.findIndex(c => c.id === targetColId)
  const moved = columns.value.splice(realDraggedIdx, 1)[0]
  columns.value.splice(realTargetIdx, 0, moved)
  draggedHeaderIdx.value = null
  saveColumnsConfig()
}

const closeAllDropdowns = () => {
  isColDropdownOpen.value = false
  isMobileTechOpen.value = false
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
  if (['ALL', 'AWARIE', 'NO_GPS', 'MUTED', 'EKO_HUBS', 'EKO_OWNED', 'EKO_LEASED', 'EKO_CLIENT_MAINT'].includes(tab.filter)) return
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

const saveUserConfig = () => persistStationsUiConfig()

const handleStationFormSaved = (savedPayload) => {
  if (savedPayload && typeof savedPayload === 'object') {
    store.upsertStationLocal(savedPayload)
  }
  showToast('Zapisano stację!')
  store.fetchStationsData(true)
  mapStore.fetchMapData?.(true)
}

watch(
  () => [ticketsStore.tickets, scheduleStore.tickets],
  ([liveAxon, liveSched]) => {
    if (!Array.isArray(store.tickets)) return
    const merged = new Map()
    const keyOf = t => String(t?.ticket_code || t?.ekoen_code || t?.ticket_number || t?.t_code || t?.id || '').trim().toLowerCase()
    ;(store.tickets || []).forEach(t => { const k = keyOf(t); if (k) merged.set(k, t) })
    ;(liveSched || []).forEach(t => { const k = keyOf(t); if (k) merged.set(k, { ...(merged.get(k) || {}), ...t }) })
    ;(liveAxon || []).forEach(t => { const k = keyOf(t); if (k) merged.set(k, { ...(merged.get(k) || {}), ...t }) })
    if (merged.size > 0) {
      store.tickets = Array.from(merged.values())
    }
  },
  { immediate: true }
)

watch(
  () => mapStore.stations,
  (mapStations) => {
    if (!Array.isArray(mapStations) || mapStations.length === 0 || !Array.isArray(store.stations) || store.stations.length === 0) return
    const byId = new Map(store.stations.map(s => [String(s.id), s]))
    let changed = false
    mapStations.forEach(ms => {
      const idStr = String(ms.id)
      const existing = byId.get(idStr)
      if (!existing) {
        byId.set(idStr, ms)
        changed = true
      } else if (
        existing.gps_lat !== ms.gps_lat ||
        existing.gps_lng !== ms.gps_lng ||
        existing.city !== ms.city ||
        existing.model !== ms.model ||
        existing.tryb_obslugi !== ms.tryb_obslugi ||
        existing.gwarancja_eep_do !== ms.gwarancja_eep_do ||
        existing.wariant_rozliczenia !== ms.wariant_rozliczenia ||
        existing.sla_aktywne !== ms.sla_aktywne ||
        existing.sla_wariant !== ms.sla_wariant ||
        existing.kolejny_przeglad !== ms.kolejny_przeglad
      ) {
        byId.set(idStr, { ...existing, ...ms })
        changed = true
      }
    })
    if (changed) store.stations = Array.from(byId.values())
  }
)

watch(() => settingsStore.cloudSyncVersion, () => {
  loadStationsUiConfig()
})

watch(() => JSON.stringify(store.searchQueriesMain), () => {
  currentPage.value = 1
})

const handleScroll = (e) => {
  const target = e.target
  if (target.scrollTop + target.clientHeight >= target.scrollHeight - 200) {
    const totalLen = store.activeModule === 'ekoen' ? ekoenGroups.value.length : filteredStations.value.length
    if (totalLen > currentPage.value * 50) {
      currentPage.value++
    }
  }
}

let stationsSyncTimer = null

onMounted(() => {
  store.activeModule = 'ekoenergetyka'
  store.activeTabs = ['ALL']
  loadStationsUiConfig()
  store.setupTechTabs()
  if ((!store.stations || store.stations.length === 0) && Array.isArray(mapStore.stations) && mapStore.stations.length > 0) {
    store.stations = [...mapStore.stations]
  }
  store.fetchStationsData(store.stations?.length > 0)
  if ((!ticketsStore.tickets || ticketsStore.tickets.length === 0) && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData(true)
  }

  stationsSyncTimer = setInterval(() => {
    if (!showTabModal.value && !showAnalyticsModal.value && !showEkoenInfraModal.value && !isColDropdownOpen.value && !confirmModal.value.show && !isChannelBusy('stations')) {
      store.fetchStationsData(true)
    }
  }, 60000)
})

onUnmounted(() => {
  if (stationsSyncTimer) {
    clearInterval(stationsSyncTimer)
    stationsSyncTimer = null
  }
})
</script>

<style scoped>
.stations-no-scrollbar::-webkit-scrollbar { display: none; }
.stations-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.stations-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.stations-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.stations-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.stations-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes stationsPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes stationsBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.station-card) { animation: stationsPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.station-card) { animation: stationsBreathe 5s ease-in-out infinite; }
</style>