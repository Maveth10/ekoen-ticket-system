<template>
  <div
    :style="accentCssVars"
    class="flex flex-col h-full relative z-10 overflow-y-auto overflow-x-hidden schedule-custom-scrollbar transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="handleGlobalClick"
    @dragover.prevent
    @drop="onGlobalDrop"
  >

    <!-- =================================================================== -->
    <!-- MOBILNY NAGŁÓWEK HARMONOGRAMU (< 1024px — TRYBY, TECHNIK, PIGUŁKI)   -->
    <!-- =================================================================== -->
    <div
      class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 shrink-0 transition-colors"
      :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
    >
      <!-- Wiersz 1: Tytuł + Przełącznik trybu (Dzień / Tydz. / Mies. / Matryca) + Zaplanuj -->
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1.5 min-w-0">
          <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
            Grafik
          </h1>
          <span
            v-if="store.pendingSyncCount > 0"
            class="w-2 h-2 rounded-full bg-amber-500 animate-ping shrink-0"
            title="Zapisywanie zmian w chmurze..."
          ></span>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <div
            class="flex p-0.5 rounded-xl border"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              v-for="mv in [
                { id: 'day', label: 'Dzień' },
                { id: 'week', label: 'Tydz.' },
                { id: 'month', label: 'Mies.' },
                { id: 'matrix', label: 'Matryca' }
              ]"
              :key="mv.id"
              type="button"
              @click="switchMobileScheduleMode(mv.id)"
              class="px-2 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="mobileActiveMode === mv.id
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              {{ mv.label }}
            </button>
          </div>

          <button
            type="button"
            @click.stop="openEventModalFromView"
            class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
            title="Zaplanuj wizytę lub zadanie"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span class="hidden sm:inline">Zaplanuj</span>
          </button>
        </div>
      </div>

      <!-- Wiersz 2: Szukajka + Wybór Technika (fokus siatki i matrycy) + Trasy -->
      <div class="flex items-center gap-1.5 relative">
        <div
          class="relative flex-1 min-w-0 flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
        >
          <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input
            v-model="mobileScheduleSearchText"
            type="search"
            inputmode="search"
            placeholder="Szukaj QP, zlecenia, miasta..."
            class="w-full h-full pl-2 pr-7 bg-transparent border-none text-xs font-bold focus:outline-none"
            :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
          />
          <button
            v-if="mobileScheduleSearchText"
            type="button"
            @click="clearSearchQueries"
            class="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
          >✕</button>
        </div>

        <!-- Mobilny selektor Technika z obłożeniem -->
        <div ref="mobileTechDropdownRef" class="relative shrink-0" @click.stop>
          <button
            type="button"
            @click="isMobileTechDropdownOpen = !isMobileTechDropdownOpen"
            class="h-10 px-2.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
            :class="store.selectedTechId !== 'ALL'
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs')"
          >
            <span
              class="w-2 h-2 rounded-full shrink-0"
              :style="{ backgroundColor: store.selectedTechId !== 'ALL' ? '#ffffff' : currentTechColor }"
            ></span>
            <span class="max-w-[84px] truncate">
              {{ store.selectedTechId === 'ALL' ? 'Flota' : currentTechShortLabel }}
            </span>
          </button>

          <div
            v-if="isMobileTechDropdownOpen"
            class="absolute right-0 top-full mt-1.5 w-[290px] max-w-[88vw] rounded-2xl border shadow-2xl z-[160] overflow-hidden flex flex-col max-h-72 overflow-y-auto schedule-custom-scrollbar animate-fadeIn"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          >
            <div
              class="px-3.5 py-2 border-b text-[9px] font-black uppercase tracking-widest text-slate-400 flex justify-between"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-100'"
            >
              <span>Filtr siatki i matrycy</span>
              <span>Tydzień</span>
            </div>

            <button
              type="button"
              @click="selectTech('ALL')"
              class="px-3.5 py-2.5 text-left text-[11px] font-black uppercase tracking-wider border-b flex items-center justify-between gap-2 cursor-pointer"
              :class="[
                isDark ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50',
                store.selectedTechId === 'ALL' ? 'text-[var(--acc)] bg-[var(--acc-soft)]' : ''
              ]"
            >
              <span>Cała flota (Wszyscy)</span>
              <span class="text-[9px] font-mono px-2 py-0.5 rounded-full border" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'">
                {{ fleetWeekWorkload.label }}
              </span>
            </button>

            <button
              v-for="tech in store.techList"
              :key="'mtech_' + tech.id"
              type="button"
              @click="selectTech(tech.id)"
              class="px-3.5 py-2.5 text-left text-[11px] font-extrabold border-b last:border-none flex items-center justify-between gap-2 cursor-pointer"
              :class="[
                isDark ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50',
                store.selectedTechId === tech.id ? 'text-[var(--acc)] bg-[var(--acc-soft)]' : ''
              ]"
            >
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: tech.zone_color || tech.color || '#cbd5e1' }"></span>
                <span class="truncate">{{ tech.name }}</span>
              </div>
              <span class="text-[9px] font-black px-2 py-0.5 rounded-full border shrink-0" :class="getTechWeekWorkload(tech).badgeClass">
                {{ getTechWeekWorkload(tech).label }}
              </span>
            </button>
          </div>
        </div>

        <!-- Skrót do Planera Tras Logistycznych -->
        <button
          type="button"
          @click.stop="jumpToLogisticsRoutes"
          class="h-10 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 active:scale-95 transition-all cursor-pointer"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
          title="Otwórz Planer Tras Logistycznych"
        >
          <svg class="w-3.5 h-3.5 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/><circle cx="6" cy="19" r="3"/></svg>
          <span class="hidden sm:inline">Trasy</span>
        </button>
      </div>

      <!-- Wiersz 3: Pigułki KPI pod kciuk (★ Mój grafik, 5d/7d dla Matrycy, Backlog, Pilne SLA, Dziś) -->
      <div class="flex items-center gap-1.5 overflow-x-auto schedule-no-scrollbar pb-0.5 -mx-1 px-1">
        <button
          v-if="myScheduleTechObj"
          type="button"
          @click="toggleMyScheduleFocus"
          class="h-8 px-3 rounded-xl border text-[11px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="String(store.selectedTechId) === String(myScheduleTechObj.id)
            ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
        >
          <span>★ Mój grafik</span>
        </button>

        <button
          v-if="isMatrixLayout"
          type="button"
          @click="handleSwitchHeaderView(matrixShowWeekend ? '5d' : '7d')"
          class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase whitespace-nowrap shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="matrixShowWeekend
            ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
        >
          {{ matrixShowWeekend ? '7 dni (z weekendem)' : '5 dni (Pon–Pt)' }}
        </button>

        <button
          v-for="pill in mobileKpiPills"
          :key="pill.id"
          type="button"
          @click="setActiveTab(pill.id)"
          class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
          :class="(store.activeTabs || ['ALL']).includes(pill.id)
            ? (pill.filter === 'URGENT'
              ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
              : 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs')
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
        >
          <span
            v-if="pill.filter === 'URGENT' && (tabCounts[pill.id] || 0) > 0 && !(store.activeTabs || []).includes(pill.id)"
            class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"
          ></span>
          <span>{{ pill.mobileLabel }}</span>
          <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
        </button>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- WIDOK DESKTOPOWY NAGŁÓWKA (>= 1024px — BEZ ZMIAN)                   -->
    <!-- =================================================================== -->
    <div class="hidden lg:block shrink-0">
      <!-- 1. GÓRNE KAFLE KPI -->
      <UniversalKpi
        title="Harmonogram Serwisowy"
        subtitle="Zarządzanie widokiem, filtrami oraz przypisywanie zgłoszeń do techników."
        :views="headerViews"
        :activeView="activeHeaderView"
        @switch-view="handleSwitchHeaderView"
        :activeTabs="store.activeTabs"
        :tabs="store.kpiTabs"
        :tabCounts="tabCounts"
        @select-tab="setActiveTab"
        @open-modal="openNewTabModal"
        @edit-tab="editTab"
        @delete-tab="confirmDeleteTab"
        @reorder-tabs="handleReorderTabs"
        @save-settings="store.saveTabsConfiguration()"
      />

      <!-- 2. PASEK WYSZUKIWARKI I NARZĘDZI -->
      <div ref="searchContainerRef" class="relative z-[80] shrink-0">
        <UniversalSearch
          :queries="store.searchQueriesMain"
          placeholder="Szukaj w backlogu i wizytach (np. QP-20536, WROCŁAW, nazwa firmy)..."
          @add-row="store.searchQueriesMain.push({ id: 'm_' + Date.now(), logic: 'AND', text: '' })"
          @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
        >
          <template #actions>
            <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">

              <!-- DROPDOWN TECHNIKA Z OBŁOŻENIEM TYGODNIOWYM -->
              <div ref="techDropdownRef" class="relative flex-1 sm:flex-initial sm:w-[275px] xl:w-[300px] shrink-0" @click.stop>
                <button
                  type="button"
                  @click="isTechDropdownOpen = !isTechDropdownOpen"
                  class="w-full border font-extrabold px-3.5 sm:px-4 py-2.5 rounded-xl text-[12px] hover:border-[var(--acc)] transition-all flex items-center justify-between gap-2 h-[42px] shadow-sm cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: currentTechColor }"></span>
                    <span class="truncate uppercase tracking-widest text-[11px]">{{ currentTechName }}</span>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <span class="text-[9px] font-black px-2 py-0.5 rounded-full border tracking-wider" :class="currentTechWorkload.badgeClass">
                      {{ currentTechWorkload.label }}
                    </span>
                    <svg class="w-4 h-4 text-slate-400 transition-transform duration-200" :class="isTechDropdownOpen ? 'rotate-180 text-[var(--acc)]' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>
                  </div>
                </button>

                <transition
                  enter-active-class="transition duration-150 ease-out"
                  enter-from-class="opacity-0 -translate-y-1.5"
                  enter-to-class="opacity-100 translate-y-0"
                  leave-active-class="transition duration-100 ease-in"
                  leave-from-class="opacity-100 translate-y-0"
                  leave-to-class="opacity-0 -translate-y-1.5"
                >
                  <div
                    v-if="isTechDropdownOpen"
                    class="absolute top-full right-0 mt-2 w-[320px] sm:w-[340px] border rounded-2xl shadow-2xl z-[140] overflow-hidden flex flex-col max-h-80 overflow-y-auto schedule-custom-scrollbar"
                    :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                  >
                    <div
                      class="px-4 py-2 border-b text-[9px] font-black uppercase tracking-widest text-slate-400 flex justify-between"
                      :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-100'"
                    >
                      <span>Serwisant</span>
                      <span>Obłożenie (wybrany tydzień)</span>
                    </div>

                    <div
                      @click="selectTech('ALL')"
                      class="px-4 py-3 text-[11px] font-black uppercase tracking-widest cursor-pointer border-b flex items-center justify-between gap-2 transition-colors"
                      :class="[
                        isDark ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50',
                        store.selectedTechId === 'ALL' ? 'text-[var(--acc)] bg-[var(--acc-soft)]' : (isDark ? 'text-slate-300' : 'text-slate-600')
                      ]"
                    >
                      <span>CAŁA FLOTA (WSZYSCY)</span>
                      <span
                        class="text-[9px] font-black px-2 py-0.5 rounded-full border"
                        :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'"
                      >
                        {{ fleetWeekWorkload.label }}
                      </span>
                    </div>

                    <div
                      v-for="(tech, tIdx) in store.techList"
                      :key="tech.id"
                      @click="selectTech(tech.id)"
                      class="px-4 py-2.5 text-[11px] font-black uppercase tracking-widest cursor-pointer border-b last:border-none flex items-center justify-between gap-2 transition-colors hover:bg-[var(--acc-soft)]"
                      :class="[
                        isDark ? 'border-slate-800' : 'border-slate-200/70',
                        store.selectedTechId === tech.id
                          ? 'text-[var(--acc)] bg-[var(--acc-soft)]'
                          : (isDark ? (tIdx % 2 === 0 ? 'bg-slate-900 text-slate-200' : 'bg-slate-800 text-slate-200') : (tIdx % 2 === 0 ? 'bg-white text-slate-700' : 'bg-slate-200/60 text-slate-700'))
                      ]"
                    >
                      <div class="flex items-center gap-2 min-w-0">
                        <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: tech.zone_color || tech.color || '#cbd5e1' }"></span>
                        <span class="truncate">{{ tech.name }}</span>
                      </div>
                      <div class="flex items-center gap-1 shrink-0">
                        <span
                          v-if="gtStore.getTechLongTermSummary(tech.name)"
                          :title="gtStore.getTechLongTermSummary(tech.name).tooltip"
                          class="text-[8.5px] font-mono font-black px-1.5 py-0.5 rounded border bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]"
                        >
                          {{ gtStore.getTechLongTermSummary(tech.name).badgeLabel }}
                        </span>
                        <span
                          v-if="getTechWeekWorkload(tech).hasAbsence"
                          class="text-[8.5px] font-black px-1.5 py-0.5 rounded border"
                          :class="isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200'"
                        >
                          {{ getTechWeekWorkload(tech).absenceBadge }}
                        </span>
                        <span class="text-[9px] font-black px-2 py-0.5 rounded-full border tracking-wider" :class="getTechWeekWorkload(tech).badgeClass">
                          {{ getTechWeekWorkload(tech).label }}
                        </span>
                      </div>
                    </div>
                  </div>
                </transition>
              </div>

              <!-- PRZYCISK SKOKU DO PLANERA TRAS LOGISTYCZNYCH (LogisticsRouteView) -->
              <button
                type="button"
                @click.stop="jumpToLogisticsRoutes"
                class="border font-extrabold px-4 py-2.5 rounded-xl text-[11.5px] uppercase tracking-wider hover:border-[var(--acc)] hover:text-[var(--acc)] shadow-sm transition-all flex items-center justify-center gap-2 h-[42px] shrink-0 cursor-pointer whitespace-nowrap"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                title="Przejdź bezpośrednio do Planera Tras Logistycznych dla wybranego technika i tygodnia"
              >
                <svg class="w-4 h-4 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/><circle cx="6" cy="19" r="3"/></svg>
                <span>Trasy Logistyczne</span>
              </button>

              <!-- PRZYCISK DODAWANIA EVENTU -->
              <button
                type="button"
                @click.stop="openEventModalFromView"
                class="bg-[var(--acc)] text-white font-extrabold px-5 sm:px-6 py-2.5 rounded-xl text-[12px] uppercase tracking-widest hover:brightness-95 shadow-md transition-all flex items-center justify-center gap-2 h-[42px] shrink-0 cursor-pointer whitespace-nowrap"
                :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>ZAPLANUJ</span>
              </button>

            </div>
          </template>
        </UniversalSearch>
      </div>
    </div>

    <!-- 2B. PASEK DŁUGOTERMINOWEGO OBŁOŻENIA AKCJAMI GRUPOWYMI (GT) -->
    <div v-if="visibleGtCampaignsInSchedule.length > 0" class="px-3.5 sm:px-6 lg:px-8 pt-1.5 pb-0.5 shrink-0 z-20">
      <div
        class="rounded-2xl border border-[var(--acc-border)] bg-[var(--acc-soft)] px-3 py-1.5 sm:py-2 flex items-center gap-2 overflow-x-auto schedule-no-scrollbar text-xs"
      >
        <span class="px-2 py-0.5 rounded-md text-[9.5px] font-mono font-black uppercase bg-[var(--acc)] text-white shrink-0">
          Akcje GT
        </span>
        <button
          v-for="camp in visibleGtCampaignsInSchedule"
          :key="camp.id"
          type="button"
          @click="jumpFromScheduleToGt(camp.id)"
          class="px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 hover:border-[var(--acc)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-[#58b347]/35 text-slate-700'"
        >
          <strong class="font-mono text-[var(--acc)]">{{ camp.gt_number }}</strong>
          <span class="truncate max-w-[160px] sm:max-w-[200px]">{{ camp.title }}</span>
          <span class="font-mono text-[10px] text-[var(--acc)] font-black">• {{ camp.planned_months }}m (do {{ camp.end_date || '-' }})</span>
        </button>
      </div>
    </div>

    <!-- 3. PANEL WYNIKÓW WYSZUKIWANIA WPIĘTY W UKŁAD POD PASKIEM (ZERO ZASŁANIANIA KALENDARZA I BACKLOGU) -->
    <div v-if="hasActiveSearchQuery" class="px-3.5 sm:px-6 lg:px-8 pt-2 pb-1 shrink-0 z-20">
      <div
        class="schedule-card border rounded-2xl shadow-sm overflow-hidden transition-all"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
      >
        <!-- Pasek nagłówkowy wyników (zawsze widoczny, pozwala zwinąć/rozwinąć bez tracenia frazy) -->
        <div
          class="px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap"
          :class="[
            !isSearchResultsCollapsed ? (isDark ? 'border-b border-slate-800 bg-[#0b1120]/60' : 'border-b border-slate-200 bg-slate-50/90') : ''
          ]"
        >
          <div class="flex items-center gap-2 flex-wrap">
            <span class="w-2 h-2 rounded-full bg-[var(--acc)]"></span>
            <span class="text-[10.5px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              Wyniki wyszukiwania ({{ combinedSearchResults.length }})
            </span>
            <span class="text-[10px] font-bold text-slate-400">
              • Wizyty w grafiku: {{ searchEventMatches.length }} • Zgłoszenia: {{ searchTicketMatches.length }}
            </span>
          </div>

          <div class="flex items-center gap-3 ml-auto">
            <button
              type="button"
              @click="isSearchResultsCollapsed = !isSearchResultsCollapsed"
              class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)] hover:underline cursor-pointer"
            >
              {{ isSearchResultsCollapsed ? `Pokaż listę (${combinedSearchResults.length}) ▼` : 'Zwiń listę ▲' }}
            </button>
            <button
              type="button"
              @click="clearSearchQueries"
              class="text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
            >
              Wyczyść ✕
            </button>
          </div>
        </div>

        <!-- Rozwinięta lista wyników ze wzmocnioną zebrą -->
        <div v-if="!isSearchResultsCollapsed">
          <div v-if="combinedSearchResults.length === 0" class="py-4 px-4 text-center text-xs font-bold text-slate-400">
            Brak pasujących zgłoszeń ani zaplanowanych wizyt.
          </div>

          <div v-else class="max-h-56 overflow-y-auto schedule-custom-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <div
              v-for="(item, rIdx) in combinedSearchResults"
              :key="item.key"
              @click="jumpToSearchResult(item)"
              class="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors cursor-pointer group hover:bg-[var(--acc-soft)]"
              :class="isDark ? (rIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
            >
              <div class="flex items-center gap-2 min-w-0 flex-wrap">
                <span
                  class="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0"
                  :class="item.kind === 'event'
                    ? (isDark ? 'bg-sky-500/20 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200')
                    : item.isClosed
                      ? (isDark ? 'bg-slate-700 text-slate-300 border-slate-600' : 'bg-slate-100 text-slate-600 border-slate-200')
                      : (isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200')"
                >
                  {{ item.statusLabel }}
                </span>

                <span v-if="item.qp" class="text-[11px] font-black font-mono text-[var(--acc)] shrink-0">
                  {{ item.qp }}
                </span>

                <span v-if="item.code" class="text-[10px] font-bold text-slate-400 font-mono shrink-0">
                  #{{ item.code }}
                </span>

                <span class="text-xs font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ item.title }}
                </span>

                <span
                  v-if="item.techName"
                  class="text-[9.5px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded border shrink-0"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                >
                  {{ item.techName }}
                </span>
              </div>

              <div class="flex items-center gap-2.5 shrink-0">
                <span class="text-[11px] font-black font-mono" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  {{ item.dateDisplay || 'Brak daty' }}
                </span>
                <span
                  class="w-7 h-7 rounded-lg flex items-center justify-center transition-colors group-hover:bg-[var(--acc)] group-hover:text-white"
                  :class="isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-600'"
                  :title="`Skocz do daty ${item.dateDisplay || ''}`"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 4. GŁÓWNY KOMPONENT HARMONOGRAMU (BACKLOG + KALENDARZ / MATRYCA) -->
    <ScheduleList
      ref="scheduleListRef"
      :filteredTickets="filteredTickets"
      :totalBacklogCount="totalBacklogCount"
      :isMatrixLayout="isMatrixLayout"
      :matrixShowWeekend="matrixShowWeekend"
      @rotate-view="rotateView"
      @confirm-delete-event="confirmDeleteEvent"
      @quick-search-qp="handleQuickSearchQp"
      @jump-to-ticket="handleJumpToTicket"
      @notify="showToast"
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

    <!-- MODALE -->
    <UniversalTabModal
      :show="showTabModal" :isEditing="!!editingTabId" :form="modalForm" :searchQueries="searchQueriesModal"
      @close="showTabModal = false" @save="saveTab"
    />

    <ConfirmModal
      :show="confirmModal.show" :message="confirmModal.message"
      @cancel="confirmModal.show = false" @confirm="executeConfirm"
    />
  </div>
</template>

<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue'
import { useScheduleStore, SCHEDULE_UI_KEY, resolveAbsenceDisplayMeta } from '../../stores/useScheduleStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useTicketsStore, parseStationTicketCode } from '../../stores/useTicketsStore'
import { useGroupTicketsStore } from '../../stores/useGroupTicketsStore'
import { useTechniciansStore, isTechActive } from '../../stores/useTechniciansStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useScheduleLayout } from '../../composables/useCalendar'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import ScheduleList from './ScheduleList.vue'

const emit = defineEmits(['open-logistics', 'switch-view'])

const store = useScheduleStore()
const authStore = useAuthStore()
const ticketsStore = useTicketsStore()
const gtStore = useGroupTicketsStore()

const visibleGtCampaignsInSchedule = computed(() => {
  if (store.selectedTechId === 'ALL') return gtStore.activeCampaigns.slice(0, 4)
  const tech = (store.techList || []).find(t => t.id === store.selectedTechId)
  if (!tech) return []
  return gtStore.getTechLongTermSummary(tech.name)?.campaigns || []
})

const jumpFromScheduleToGt = (gtId) => {
  gtStore.pendingFocusGtId = gtId
  ticketsStore.activeJumpBanner = null
  ticketsStore.activeModule = 'ekoen'
  ticketsStore.activeTabs = ['ALL']
  ticketsStore.searchQueriesMain = [{ id: 'tq_gt_' + Date.now(), logic: 'AND', text: '' }]
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
  emit('switch-view', 'tickets')
}
const techniciansStore = useTechniciansStore()
const settingsStore = useSettingsStore()
const { isMatrixLayout, setScheduleLayoutMode, reloadLayoutFromStorage } = useScheduleLayout()
const { checkTicketSearch } = useSearchFilters()

const {
  isDark,
  isTechnician,
  isMyTechRecord,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const toast = ref({ show: false, msg: '' })
const showToast = (msg, duration = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

const loadSavedWeekendPref = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SCHEDULE_UI_KEY)) || {}
    return Boolean(s.matrix_show_weekend)
  } catch (_) { return false }
}
const matrixShowWeekend = ref(loadSavedWeekendPref())

const headerViews = computed(() => {
  if (isMatrixLayout.value) {
    return [
      { label: 'Roboczy (Pon–Pt)', value: '5d' },
      { label: 'Pełny tydzień (7d)', value: '7d' }
    ]
  }
  return [
    { label: 'Miesiąc', value: 'month' },
    { label: 'Tydzień', value: 'week' },
    { label: 'Dzień', value: 'day' }
  ]
})

const activeHeaderView = computed(() => {
  if (isMatrixLayout.value) return matrixShowWeekend.value ? '7d' : '5d'
  return store.currentView
})

const handleSwitchHeaderView = (v) => {
  if (isMatrixLayout.value) {
    matrixShowWeekend.value = (v === '7d')
    store.saveTabsConfiguration({ matrix_show_weekend: matrixShowWeekend.value })
    return
  }
  store.currentView = v
  store.saveTabsConfiguration()
  focusToday()
}

const scheduleListRef = ref(null)
const searchContainerRef = ref(null)
const techDropdownRef = ref(null)
const mobileTechDropdownRef = ref(null)
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const isTechDropdownOpen = ref(false)
const isMobileTechDropdownOpen = ref(false)
const isSearchResultsCollapsed = ref(false)

const mobileScheduleSearchText = computed({
  get: () => store.searchQueriesMain?.[0]?.text || '',
  set: (val) => {
    if (!Array.isArray(store.searchQueriesMain) || store.searchQueriesMain.length === 0) {
      store.searchQueriesMain = [{ id: 'm_' + Date.now(), logic: 'AND', text: val }]
    } else {
      store.searchQueriesMain[0].text = val
    }
  }
})

const mobileActiveMode = computed(() =>
  isMatrixLayout.value ? 'matrix' : (store.currentView || 'week')
)

const switchMobileScheduleMode = (mode) => {
  if (mode === 'matrix') {
    setScheduleLayoutMode('matrix')
    return
  }
  if (isMatrixLayout.value) {
    setScheduleLayoutMode('standard')
  }
  store.currentView = mode
  store.saveTabsConfiguration()
  focusToday()
}

const myScheduleTechObj = computed(() =>
  (store.techList || []).find(t => isMyTechRecord(t)) || null
)

const toggleMyScheduleFocus = () => {
  const me = myScheduleTechObj.value
  if (!me) return
  if (String(store.selectedTechId) === String(me.id)) {
    store.clearTechShortcutFocus()
    window.dispatchEvent(new CustomEvent('ekoen:clear-tech-shortcut'))
  } else {
    store.toggleTechShortcutFocus(me, true)
  }
}

const MOBILE_SCHED_TAB_LABELS = {
  ALL: 'Backlog',
  URGENT: 'Pilne <24h',
  TODAY: 'Wizyty dziś'
}

const mobileKpiPills = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && !t.isHidden && t.filter !== 'GROUP' && !String(t.id).startsWith('TECH_'))
    .map(t => ({
      ...t,
      mobileLabel: MOBILE_SCHED_TAB_LABELS[t.filter] || t.name
    }))
)

const handleGlobalClick = () => {
  isTechDropdownOpen.value = false
  isMobileTechDropdownOpen.value = false
}

const handleOutsidePointerDown = (e) => {
  if (techDropdownRef.value && !techDropdownRef.value.contains(e.target)) {
    isTechDropdownOpen.value = false
  }
  if (mobileTechDropdownRef.value && !mobileTechDropdownRef.value.contains(e.target)) {
    isMobileTechDropdownOpen.value = false
  }
}

const handleGlobalKeydown = (e) => {
  if (e.key === 'Escape') {
    isTechDropdownOpen.value = false
    isMobileTechDropdownOpen.value = false
  }
}

const handleScheduleMobileBack = (e) => {
  if (isMobileTechDropdownOpen.value) {
    e.preventDefault()
    isMobileTechDropdownOpen.value = false
    return
  }
  if (showTabModal.value) {
    e.preventDefault()
    showTabModal.value = false
  }
}

watch(
  () => JSON.stringify(store.searchQueriesMain),
  () => { isSearchResultsCollapsed.value = false }
)

const focusToday = () => {
  if (scheduleListRef.value) scheduleListRef.value.focusToday()
}
const onGlobalDrop = () => {
  if (scheduleListRef.value) scheduleListRef.value.onGlobalDragEnd()
}
const openEventModalFromView = () => {
  if (scheduleListRef.value) scheduleListRef.value.openManualEventModal()
}

const rotateView = () => {
  if (isMatrixLayout.value) return
  if (store.currentView === 'month') store.currentView = 'week'
  else if (store.currentView === 'week') store.currentView = 'day'
  else store.currentView = 'month'
  store.saveTabsConfiguration()
  focusToday()
}

const handleQuickSearchQp = (qp) => {
  if (!qp) return
  store.searchQueriesMain = [{ id: 'm_' + Date.now(), logic: 'AND', text: String(qp).trim() }]
  isSearchResultsCollapsed.value = false
}

const handleJumpToTicket = (payload) => {
  const cleanCode = String(payload?.ticketCode || '').replace(/^#/, '').trim()
  const cleanQp = String(payload?.qp || '').trim().toUpperCase()
  if (!cleanCode && !cleanQp) return

  const matchedTicket = cleanCode
    ? (store.tickets || []).find(t =>
        [t.t_code, t.t_id, t.ticket_code, t.ticket_number, t.ekoen_code]
          .filter(Boolean)
          .some(k => String(k).replace(/^#/, '').trim().toLowerCase() === cleanCode.toLowerCase())
      )
    : null

  const isClosed = matchedTicket ? isTicketCompletedOrClosed(matchedTicket) : false
  const isEkoen = cleanCode
    ? (
        Boolean(parseStationTicketCode(cleanCode)) ||
        /^(EKO-|EE_|EKOEN|BEZ-QP-|GT-)/i.test(cleanCode) ||
        (Boolean(matchedTicket?.ekoen_code) && String(matchedTicket.ekoen_code).toLowerCase() === cleanCode.toLowerCase())
      )
    : payload?.sourceBrand === 'EKOEN'

  const targetModule = isClosed ? 'historia' : (isEkoen ? 'ekoen' : 'axon')

  const rawDateRef = payload?.startDate || activeCalendarDate.value.toISOString()
  const parsedDate = parseSafeScheduleDate(rawDateRef) || activeCalendarDate.value
  const shortDatePl = parsedDate instanceof Date && !isNaN(parsedDate.getTime())
    ? parsedDate.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
    : ''

  ticketsStore.requestTicketJump({
    ticketCode: cleanCode,
    qp: cleanQp,
    targetModule,
    fromView: 'schedule',
    returnScheduleDate: parsedDate instanceof Date && !isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : String(rawDateRef || ''),
    returnScheduleView: isMatrixLayout.value ? 'matrix' : store.currentView,
    returnScheduleLabel: shortDatePl ? `Harmonogramu (${shortDatePl})` : 'Harmonogramu'
  })

  if (typeof settingsStore.requestTicketJump === 'function') {
    settingsStore.requestTicketJump({ ticketCode: cleanCode, qp: cleanQp, targetModule })
  }
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
  emit('switch-view', 'tickets')
}

// --- SKOK Z HARMONOGRAMU BEZPOŚREDNIO DO TRAS LOGISTYCZNYCH (LogisticsRouteView) ---
const jumpToLogisticsRoutes = () => {
  const { monIso, sunIso } = viewedWeekBounds.value
  const payload = {
    techId: store.selectedTechId !== 'ALL' ? store.selectedTechId : '',
    dateFrom: monIso,
    dateTo: sunIso,
    ts: Date.now()
  }

  try {
    localStorage.setItem('EKOEN_LOGISTICS_JUMP', JSON.stringify(payload))
  } catch (_) {}

  settingsStore.pendingLogisticsJump = payload

  if (typeof settingsStore.requestLogisticsJump === 'function') {
    settingsStore.requestLogisticsJump(payload)
  } else if (typeof settingsStore.requestMapJump === 'function') {
    settingsStore.requestMapJump({ __openLogistics: true, ...payload })
  }

  window.dispatchEvent(new CustomEvent('ekoen:open-logistics', { detail: payload }))
  emit('open-logistics', payload)
  emit('switch-view', 'map')
}

// LOGIKA MODALU FILTRÓW
const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = {
    name: '',
    color: activeAccentHex.value,
    iconPreviewBase64: 'PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGxpbmUgeDE9IjgiIHkxPSI2IiB4Mj0iMjEiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIxMiIgeDI9IjIxIiB5Mj0iMTIiLz48bGluZSB4MT0iOCIgeTE9IjE4IiB4Mj0iMjEiIHkyPSIxOCIvPjxsaW5lIHgxPSIzIiB5MT0iNiIgeDI9IjMuMDEiIHkyPSI2Ii8+PGxpbmUgeDE9IjMiIHkxPSIxMiIgeDI9IjMuMDEiIHkyPSIxMiIvPjxsaW5lIHgxPSIzIiB5MT0iMTgiIHgyPSIzLjAxIiB5Mj0iMTgiLz48L3N2Zz4=',
    selectedIconName: ''
  }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter !== 'CUSTOM') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: '' }
  searchQueriesModal.value = tab.customQueries && tab.customQueries.length ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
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
      store.saveTabsConfiguration()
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
  store.saveTabsConfiguration()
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
    store.saveTabsConfiguration()
  }
}

const setActiveTab = (filterId) => {
  let current = store.activeTabs ? [...store.activeTabs] : ['ALL']

  if (filterId === 'ALL') {
    current = ['ALL']
    if (store.selectedTechId !== 'ALL') {
      store.clearTechShortcutFocus()
      window.dispatchEvent(new CustomEvent('ekoen:clear-tech-shortcut'))
    }
  } else {
    current = current.filter(id => id !== 'ALL')
    if (current.includes(filterId)) {
      current = current.filter(id => id !== filterId)
      if (current.length === 0) current = ['ALL']
    } else {
      current.push(filterId)
    }

    // Jeśli kliknięto kafelek konkretnego technika (TECH_...), ustaw też siatkę i matrycę na tego technika
    if (String(filterId).startsWith('TECH_')) {
      const activeTechTabIds = current.filter(id => String(id).startsWith('TECH_'))
      if (activeTechTabIds.length === 1) {
        const matched = store.findTechByAnyRef(activeTechTabIds[0])
        if (matched) {
          if (!store.previousTechFilterState) {
            store.previousTechFilterState = { selectedTechId: store.selectedTechId || 'ALL', activeTabs: ['ALL'] }
          }
          store.selectedTechId = matched.id
        }
      } else if (activeTechTabIds.length === 0) {
        store.selectedTechId = store.previousTechFilterState?.selectedTechId || 'ALL'
        store.previousTechFilterState = null
      } else {
        store.selectedTechId = 'ALL'
      }
    }
  }

  store.activeTabs = current
  store.saveTabsConfiguration()
}

// LOGIKA WYBORU TECHNIKA
const currentTechName = computed(() => {
  if (store.selectedTechId === 'ALL') return 'CAŁA FLOTA (WSZYSCY)'
  const tech = store.techList.find(t => t.id === store.selectedTechId)
  return tech ? tech.name : 'CAŁA FLOTA (WSZYSCY)'
})

const currentTechShortLabel = computed(() => {
  if (store.selectedTechId === 'ALL') return 'Flota'
  const tech = store.techList.find(t => t.id === store.selectedTechId)
  if (!tech?.name) return 'Technik'
  const parts = String(tech.name).trim().split(/\s+/)
  return parts.length >= 2 ? `${parts[0][0]}. ${parts.slice(1).join(' ')}` : parts[0]
})

const currentTechColor = computed(() => {
  if (store.selectedTechId === 'ALL') return activeAccentHex.value
  const tech = store.techList.find(t => t.id === store.selectedTechId)
  return tech ? (tech.zone_color || tech.color || activeAccentHex.value) : activeAccentHex.value
})

const selectTech = (id) => {
  store.selectedTechId = id
  isTechDropdownOpen.value = false
  isMobileTechDropdownOpen.value = false
  if (id === 'ALL') {
    store.previousTechFilterState = null
    const nonTech = (store.activeTabs || []).filter(tid => !String(tid).startsWith('TECH_'))
    store.activeTabs = nonTech.length > 0 ? nonTech : ['ALL']
    window.dispatchEvent(new CustomEvent('ekoen:clear-tech-shortcut'))
  }
  store.saveTabsConfiguration()
}

const activeCalendarDate = computed(() => {
  const raw = scheduleListRef.value?.currentDate
  const d = raw?.value || raw
  return d instanceof Date && !isNaN(d.getTime()) ? d : new Date()
})

const toIsoDate = (dt) =>
  `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`

const viewedWeekBounds = computed(() => {
  const base = new Date(activeCalendarDate.value)
  const day = base.getDay()
  const diffToMon = day === 0 ? -6 : 1 - day
  const mon = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMon, 0, 0, 0, 0)
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6, 23, 59, 59, 999)
  return {
    startMs: mon.getTime(),
    endMs: sun.getTime(),
    monIso: toIsoDate(mon),
    sunIso: toIsoDate(sun)
  }
})

const computeEventDurationHours = (ev) => {
  if (ev.all_day === 'TAK' || ev.extendedProps?.all_day) return 8
  const s = parseSafeScheduleDate(ev.start_time)
  const e = parseSafeScheduleDate(ev.end_time)
  if (s && e && e.getTime() > s.getTime()) {
    return Math.min(12, (e.getTime() - s.getTime()) / 3600000)
  }
  return 2
}

const weekWorkloadIndex = computed(() => {
  void authStore.user?.role
  void authStore.user?.username
  void authStore.user?.email
  const { startMs, endMs } = viewedWeekBounds.value
  const byTechId = new Map()
  let fleetVisits = 0

  const eventsInWeek = (store.events || []).filter(ev => {
    const sDate = parseSafeScheduleDate(ev.start_time)
    if (!sDate) return false
    const eDate = parseSafeScheduleDate(ev.end_time) || sDate
    const evType = ev.event_type || ev.extendedProps?.event_type
    if (evType === 'absence') {
      return sDate.getTime() <= endMs && eDate.getTime() >= startMs
    }
    const ms = sDate.getTime()
    return ms >= startMs && ms <= endMs
  })

  eventsInWeek.forEach(ev => {
    const evType = ev.event_type || ev.extendedProps?.event_type
    if (evType !== 'absence') fleetVisits++
  })

  ;(store.techList || []).forEach(tech => {
    const tId = String(tech.id || '').trim()
    const tNameLow = String(tech.name || '').toLowerCase().trim()
    let visitCount = 0
    let totalHours = 0
    let hasAbsence = false
    let absenceBadge = 'Nieobecność'

    eventsInWeek.forEach(ev => {
      const evTechId = String(ev.technician_id || '').trim()
      const evTechNameLow = String(ev.extendedProps?.technicianName || '').toLowerCase().trim()
      if ((tId && evTechId === tId) || (tNameLow && (evTechId.toLowerCase() === tNameLow || evTechNameLow === tNameLow))) {
        if ((ev.event_type || ev.extendedProps?.event_type) === 'absence') {
          hasAbsence = true
          absenceBadge = resolveAbsenceDisplayMeta(ev, store.techList, tech.name).subtype || 'Nieobecność'
        } else {
          visitCount++
          totalHours += computeEventDurationHours(ev)
        }
      }
    })

    let label = `${visitCount} wiz. • ${Math.round(totalHours)}h`
    let badgeClass = visitCount >= 5
      ? (isDark.value ? 'bg-amber-500/20 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200')
      : (isDark.value ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200')

    if (visitCount === 0) {
      label = hasAbsence ? absenceBadge : 'Wolny (0)'
      badgeClass = hasAbsence
        ? (isDark.value ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200')
        : (isDark.value ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-500 border-slate-200')
    }

    byTechId.set(tech.id, { visitCount, totalHours, hasAbsence, absenceBadge, label, badgeClass })
  })

  return {
    byTechId,
    fleet: {
      visitCount: fleetVisits,
      label: `${fleetVisits} wiz. / tydz.`,
      badgeClass: isDark.value ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'
    }
  }
})

const getTechWeekWorkload = (tech) => {
  if (!tech) return { visitCount: 0, totalHours: 0, hasAbsence: false, label: '0 wiz.', badgeClass: 'bg-slate-100 text-slate-500 border-slate-200' }
  return weekWorkloadIndex.value.byTechId.get(tech.id) || { visitCount: 0, totalHours: 0, hasAbsence: false, label: 'Wolny (0)', badgeClass: 'bg-slate-100 text-slate-500 border-slate-200' }
}

const fleetWeekWorkload = computed(() => weekWorkloadIndex.value.fleet)

const currentTechWorkload = computed(() => {
  if (store.selectedTechId === 'ALL') return fleetWeekWorkload.value
  const tech = (store.techList || []).find(t => t.id === store.selectedTechId)
  return getTechWeekWorkload(tech)
})

// === OBSŁUGA PONOWNYCH WIZYT (WIZYTA I, II, III...) ===
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const toRomanVisit = (num) => ROMAN_NUMERALS[num - 1] || String(num)

const normalizeTicketKey = (val) => {
  if (val === null || val === undefined) return ''
  return String(val).trim().toLowerCase().replace(/^#/, '').replace(/\.0$/, '')
}

const parseSafeScheduleDate = (rawDate) => {
  if (!rawDate) return null
  const str = String(rawDate).trim()
  if (!str || str.startsWith('1899-12-30')) return null

  const normalized = str.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T')
  const d = new Date(normalized)
  if (!isNaN(d.getTime()) && d.getFullYear() >= 2000) return d

  const euMatch = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?:\s+(\d{1,2}):(\d{2}))?/)
  if (euMatch) {
    return new Date(
      Number(euMatch[3]),
      Number(euMatch[2]) - 1,
      Number(euMatch[1]),
      euMatch[4] ? Number(euMatch[4]) : 0,
      euMatch[5] ? Number(euMatch[5]) : 0
    )
  }
  return null
}

const getTodayStartMs = () => {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
}

const getEventCompareMs = (ev) => {
  const sMs = parseSafeScheduleDate(ev?.start_time)?.getTime() || 0
  const eMs = parseSafeScheduleDate(ev?.end_time)?.getTime() || 0
  return Math.max(sMs, eMs)
}

const isTicketCompletedOrClosed = (d) => {
  if (!d || d.t_is_closed === true) return true
  const sysSt = String(d.status || '').toLowerCase().trim()
  const intSt = String(d.ticket_status || '').toLowerCase().trim()

  if (
    sysSt.includes('close') ||
    sysSt.includes('complete') ||
    sysSt.includes('cancel') ||
    sysSt.includes('done') ||
    sysSt.includes('finish') ||
    sysSt.includes('archiv') ||
    sysSt.includes('reject') ||
    sysSt.includes('resolv') ||
    sysSt.includes('zamknięt') ||
    sysSt.includes('zamkniet') ||
    sysSt.includes('zakończ') ||
    sysSt.includes('zakoncz') ||
    sysSt.includes('zrealizowan') ||
    sysSt.includes('anulow')
  ) {
    return true
  }

  if (intSt && intSt !== 'brak statusu' && intSt !== 'brak statusu zlecenia') {
    if (
      intSt.includes('wykonano') ||
      intSt.includes('wykonane') ||
      (intSt.includes('rozlicz') && !intSt.includes('nierozlicz') && !intSt.includes('wstępn') && !intSt.includes('wstepn')) ||
      intSt.includes('zamknięt') ||
      intSt.includes('zakończ') ||
      intSt.includes('anulow')
    ) {
      return true
    }
    return false
  }

  if (
    sysSt.includes('report_approved') ||
    sysSt.includes('raport zatwierdzony') ||
    sysSt.includes('invoicing') ||
    sysSt.includes('fakturowan') ||
    sysSt.includes('wykonano') ||
    sysSt.includes('rozliczone')
  ) {
    return true
  }

  return false
}

const ticketVisitsIndex = computed(() => {
  const aliasToCanonical = new Map()
  ;(store.tickets || []).forEach(t => {
    const canonical = normalizeTicketKey(t.t_id || t.t_code || t.id)
    if (!canonical) return
    ;[t.t_id, t.t_code, t.id, t.ticket_code, t.ticket_number, t.ekoen_code].forEach(alias => {
      const k = normalizeTicketKey(alias)
      if (k) aliasToCanonical.set(k, canonical)
    })
  })

  const groupedByTicket = new Map()
  ;(store.events || []).forEach(ev => {
    const evType = ev.event_type || ev.extendedProps?.event_type
    if (evType === 'absence') return
    const rawTid = normalizeTicketKey(ev.ticket_id)
    if (!rawTid || rawTid === 'null' || rawTid === 'undefined') return

    const canonical = aliasToCanonical.get(rawTid) || rawTid
    if (!groupedByTicket.has(canonical)) groupedByTicket.set(canonical, [])
    groupedByTicket.get(canonical).push(ev)
  })

  const todayStart = getTodayStartMs()
  const byTicket = new Map()
  const byEventId = new Map()

  groupedByTicket.forEach((evList, canonical) => {
    const sorted = [...evList].sort((a, b) => {
      const aMs = parseSafeScheduleDate(a.start_time)?.getTime() || 0
      const bMs = parseSafeScheduleDate(b.start_time)?.getTime() || 0
      return aMs - bMs
    })

    sorted.forEach((ev, idx) => {
      byEventId.set(String(ev.id), {
        visitNum: idx + 1,
        visitRoman: toRomanVisit(idx + 1),
        totalVisits: sorted.length
      })
    })

    const upcomingVisits = []
    const pastVisits = []
    sorted.forEach(ev => {
      const refMs = getEventCompareMs(ev)
      if (refMs >= todayStart) upcomingVisits.push(ev)
      else pastVisits.push(ev)
    })

    byTicket.set(canonical, {
      allVisits: sorted,
      upcomingVisits,
      pastVisitsNewestFirst: [...pastVisits].reverse()
    })
  })

  return { byTicket, byEventId }
})

const getTicketVisitSummary = (d) => {
  if (!d) return null
  const key = normalizeTicketKey(d.t_id || d.t_code || d.id)
  return ticketVisitsIndex.value.byTicket.get(key) || null
}

const enrichedBacklogBase = computed(() => {
  return (store.tickets || [])
    .filter(d => {
      if (isTicketCompletedOrClosed(d)) return false
      const summary = getTicketVisitSummary(d)
      if (summary && summary.upcomingVisits.length > 0) return false
      return true
    })
    .map(d => {
      const summary = getTicketVisitSummary(d)
      const pastVisits = summary ? summary.pastVisitsNewestFirst : []
      const nextNum = pastVisits.length + 1
      const lastEv = pastVisits[0] || null
      const fallbackTechRaw = d.actualTechId || d.technician_id || lastEv?.technician_id || ''
      const fallbackTechObj = fallbackTechRaw
        ? (store.techList || []).find(t => t.id === fallbackTechRaw || t.name === fallbackTechRaw)
        : null

      return {
        ...d,
        actualTechId: d.actualTechId || (fallbackTechObj ? fallbackTechObj.id : fallbackTechRaw),
        techName: (d.techName && d.techName !== 'BRAK PRZYPISANIA')
          ? d.techName
          : (fallbackTechObj ? fallbackTechObj.name : (lastEv?.extendedProps?.technicianName || d.techName)),
        techColor: (d.techColor && d.techColor !== '#cbd5e1')
          ? d.techColor
          : (fallbackTechObj ? (fallbackTechObj.zone_color || fallbackTechObj.color || '#cbd5e1') : d.techColor),
        is_repeat_visit: pastVisits.length > 0,
        next_visit_num: nextNum,
        next_visit_roman: toRomanVisit(nextNum),
        past_visits: pastVisits
      }
    })
})

store.getBaseList = () => enrichedBacklogBase.value
store.duplicateIds = []

const totalBacklogCount = computed(() => enrichedBacklogBase.value.length)

const { filteredBaseList, evaluateQueries } = useSmartKpiFilters(store, checkTicketSearch)

const tabCounts = computed(() => {
  const counts = {}
  if (!store.kpiTabs) return counts

  let searchFilteredBase = enrichedBacklogBase.value
  if (store.searchQueriesMain.some(q => q.text.trim() !== '')) {
    searchFilteredBase = searchFilteredBase.filter(item => evaluateQueries(item, store.searchQueriesMain))
  }

  const getSimulatedCount = (tab) => {
    const isTechTab = tab.id.startsWith('TECH_')
    const isStatusTab = tab.filter === 'SYSTEM' || tab.filter === 'CUSTOM'

    const activeIds = store.activeTabs || ['ALL']
    const activeObjs = activeIds.filter(id => id !== 'ALL').map(id => store.kpiTabs.find(c => c.id === id)).filter(Boolean)

    const activeTechs = activeObjs.filter(t => t.id.startsWith('TECH_'))
    const activeStatuses = activeObjs.filter(t => t.filter === 'SYSTEM' || t.filter === 'CUSTOM')

    const techGroup = isTechTab ? [tab] : activeTechs
    const statusGroup = isStatusTab ? [tab] : activeStatuses

    return searchFilteredBase.filter(item => {
      const passTech = techGroup.length === 0 || techGroup.some(t => evaluateQueries(item, t.customQueries))
      const passStatus = statusGroup.length === 0 || statusGroup.some(t => {
        if (t.id === 'URGENT') return item.slaLeft < 24
        return evaluateQueries(item, t.customQueries)
      })
      return passTech && passStatus
    }).length
  }

  store.kpiTabs.forEach(tab => {
    if (tab.isHidden) return

    if (tab.filter === 'ALL') {
      counts[tab.id] = searchFilteredBase.length
    } else if (tab.filter === 'URGENT') {
      counts[tab.id] = searchFilteredBase.filter(d => d.slaLeft < 24).length
    } else if (tab.filter === 'TODAY') {
      const todayStr = toIsoDate(new Date())
      counts[tab.id] = store.events.filter(x => x.start_time && String(x.start_time).startsWith(todayStr) && x.event_type !== 'absence').length
    } else if (tab.customQueries) {
      counts[tab.id] = getSimulatedCount(tab)
    } else {
      counts[tab.id] = 0
    }
  })
  return counts
})

const filteredTickets = computed(() => {
  void enrichedBacklogBase.value
  let base = [...filteredBaseList.value]
  const activeTabs = store.activeTabs || ['ALL']

  if (activeTabs.includes('URGENT')) {
    base = base.filter(d => d.slaLeft < 24)
  }
  if (activeTabs.includes('TODAY')) {
    base = []
  }

  return base.sort((a, b) => {
    if (Boolean(a.is_repeat_visit) !== Boolean(b.is_repeat_visit)) {
      return a.is_repeat_visit ? -1 : 1
    }
    return a.slaLeft - b.slaLeft
  })
})

const hasActiveSearchQuery = computed(() =>
  (store.searchQueriesMain || []).some(q => String(q.text || '').trim() !== '')
)

const clearSearchQueries = () => {
  store.searchQueriesMain = [{ id: 'm_' + Date.now(), logic: 'AND', text: '' }]
  isSearchResultsCollapsed.value = false
}

const matchesMainSearch = (haystack) => {
  const active = (store.searchQueriesMain || []).filter(q => String(q.text || '').trim() !== '')
  if (active.length === 0) return true
  const textLow = String(haystack || '').toLowerCase()

  return active.reduce((acc, q, idx) => {
    const cond = textLow.includes(String(q.text).toLowerCase().trim())
    if (idx === 0) return cond
    return String(q.logic || 'AND').toUpperCase() === 'OR' ? (acc || cond) : (acc && cond)
  }, true)
}

const formatResultDate = (rawDate) => {
  const d = parseSafeScheduleDate(rawDate)
  if (!d) return ''
  return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const searchTicketMatches = computed(() => {
  if (!hasActiveSearchQuery.value) return []
  return (store.tickets || [])
    .filter(t => {
      if (store.selectedTechId && store.selectedTechId !== 'ALL') {
        const sel = String(store.selectedTechId).toLowerCase()
        const matchTech = String(t.actualTechId || '').toLowerCase() === sel ||
          String(t.techName || '').toLowerCase() === sel ||
          String(t.technician_id || '').toLowerCase() === sel
        if (!matchTech) return false
      }
      const hay = [t.t_qp, t.t_code, t.t_id, t.t_title, t.t_desc, t.t_address, t.t_client, t.techName, t.t_status].join(' ')
      return matchesMainSearch(hay)
    })
    .slice(0, 25)
    .map(t => {
      const closed = isTicketCompletedOrClosed(t)
      const summary = getTicketVisitSummary(t)
      const rawSt = String(t.t_status || '').trim()
      const baseSt = rawSt && rawSt !== 'BRAK STATUSU ZLECENIA' ? rawSt : 'Backlog'

      let statusLabel = baseSt
      if (closed) {
        statusLabel = 'Zamknięte'
      } else if (summary && summary.pastVisitsNewestFirst.length > 0 && summary.upcomingVisits.length === 0) {
        statusLabel = `Wizyta ${toRomanVisit(summary.pastVisitsNewestFirst.length + 1)} • ${baseSt}`
      }

      const dateRaw = t.t_created || ''
      return {
        key: 'tck_' + (t.t_id || t.t_code),
        kind: 'ticket',
        isClosed: closed,
        statusLabel,
        qp: t.t_qp || '',
        code: t.t_code || t.t_id || '',
        title: t.t_title || t.t_address || 'Zgłoszenie',
        techName: t.techName && t.techName !== 'BRAK PRZYPISANIA' ? t.techName : '',
        dateRaw,
        dateDisplay: formatResultDate(dateRaw)
      }
    })
})

const searchEventMatches = computed(() => {
  if (!hasActiveSearchQuery.value) return []
  const todayStart = getTodayStartMs()

  return (store.events || [])
    .filter(ev => {
      if (ev.event_type === 'absence' || ev.extendedProps?.event_type === 'absence') return false
      if (store.selectedTechId && store.selectedTechId !== 'ALL') {
        const sel = String(store.selectedTechId).toLowerCase()
        const techObj = (store.techList || []).find(x => String(x.id).toLowerCase() === sel || String(x.name || '').toLowerCase() === sel)
        const matchTech = String(ev.technician_id || '').toLowerCase() === sel ||
          (techObj && String(ev.technician_id || '').toLowerCase() === String(techObj.id).toLowerCase()) ||
          String(ev.extendedProps?.technicianName || '').toLowerCase() === sel
        if (!matchTech) return false
      }
      const hay = [ev.title, ev.description, ev.ticket_id, ev.event_subtype, ev.extendedProps?.technicianName, ev.extendedProps?.qpCode].join(' ')
      return matchesMainSearch(hay)
    })
    .sort((a, b) => (parseSafeScheduleDate(b.start_time)?.getTime() || 0) - (parseSafeScheduleDate(a.start_time)?.getTime() || 0))
    .slice(0, 25)
    .map(ev => {
      const qpFromTitle = (String(ev.title || '').match(/QP-\d+/i) || [])[0] || ev.extendedProps?.qpCode || ''
      const tName = ev.extendedProps?.technicianName && ev.extendedProps.technicianName !== 'BRAK'
        ? ev.extendedProps.technicianName
        : ''
      const refMs = getEventCompareMs(ev)
      const isPast = refMs > 0 && refMs < todayStart
      const vMeta = ticketVisitsIndex.value.byEventId.get(String(ev.id))
      const visitPrefix = vMeta && vMeta.totalVisits > 1 ? `Wizyta ${vMeta.visitRoman} • ` : ''

      return {
        key: 'ev_' + ev.id,
        kind: 'event',
        isClosed: isPast,
        statusLabel: visitPrefix + (isPast ? 'Odbyta' : 'Zaplanowane'),
        qp: qpFromTitle.toUpperCase(),
        code: ev.ticket_id || '',
        title: ev.title || ev.description || 'Wizyta w grafiku',
        techName: tName,
        dateRaw: ev.start_time || '',
        dateDisplay: formatResultDate(ev.start_time)
      }
    })
})

const combinedSearchResults = computed(() => [...searchEventMatches.value, ...searchTicketMatches.value])

const jumpToSearchResult = (item) => {
  if (!item || !scheduleListRef.value) return
  isSearchResultsCollapsed.value = true
  const parsed = parseSafeScheduleDate(item.dateRaw) || new Date()
  scheduleListRef.value.jumpToDate(parsed.toISOString(), isMatrixLayout.value ? null : 'day')
}

const confirmDeleteEvent = (id) => {
  if (isTechnician.value) {
    const targetEv = (store.events || []).find(ev => String(ev.id) === String(id))
    const evOwner = targetEv?.technician_id || targetEv?.extendedProps?.technicianName || ''
    if (!targetEv || !isMyTechRecord(evOwner)) {
      showToast('Możesz usuwać wyłącznie własne wydarzenia w grafiku.', 3000)
      return
    }
  }
  confirmModal.value = {
    show: true,
    message: 'Czy na pewno chcesz usunąć tę wizytę z kalendarza? Zgłoszenie wróci do Backlogu.',
    onConfirm: () => {
      store.deleteEventFromCloud(id)
      showToast('Usunięto wizytę z grafiku.')
    }
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

watch(activeAccentHex, () => {
  store.syncAccentColorOnTabs()
})

const consumePendingScheduleReturn = (evOrPayload = null) => {
  let ret = evOrPayload?.detail || evOrPayload || null
  if (!ret) {
    try {
      const raw = localStorage.getItem('EKOEN_SCHEDULE_RETURN')
      if (raw) ret = JSON.parse(raw)
    } catch (_) {}
  }
  if (!ret) return false
  try { localStorage.removeItem('EKOEN_SCHEDULE_RETURN') } catch (_) {}

  if (ret.view && ret.view !== 'matrix' && ['month', 'week', 'day'].includes(ret.view)) {
    store.currentView = ret.view
    store.saveTabsConfiguration()
  }

  nextTick(() => {
    if (ret.date && scheduleListRef.value?.jumpToDate) {
      scheduleListRef.value.jumpToDate(
        ret.date,
        ret.view === 'matrix' ? null : (ret.view || store.currentView)
      )
    }
  })
  return true
}

let silentScheduleTimer = null

onMounted(() => {
  if (!['month', 'week', 'day'].includes(store.currentView)) {
    store.currentView = 'week'
  }
  store.syncAccentColorOnTabs()

  window.addEventListener('mousedown', handleOutsidePointerDown, true)
  window.addEventListener('keydown', handleGlobalKeydown)
  window.addEventListener('ekoen:jump-schedule', consumePendingScheduleReturn)
  window.addEventListener('ekoen:mobile-back', handleScheduleMobileBack)

  store.fetchScheduleData(false)
  gtStore.fetchGroupTickets(true)
  const restoredFromJump = consumePendingScheduleReturn()
  if (!restoredFromJump) {
    setTimeout(focusToday, 300)
  }

  silentScheduleTimer = setInterval(() => {
    if (!showTabModal.value && !confirmModal.value.show && store.pendingSyncCount === 0 && !scheduleListRef.value?.isBusyInteracting?.()) {
      store.fetchScheduleData(true)
    }
  }, 60000)
})

watch(
  () => ticketsStore.tickets,
  (liveTickets) => {
    if (!Array.isArray(liveTickets) || liveTickets.length === 0) return
    const converted = liveTickets.map(store.extractTicketData).filter(Boolean)
    if (converted.length === 0) return

    const byKey = new Map()
    ;(store.tickets || []).forEach(t => byKey.set(normalizeTicketKey(t.t_id || t.t_code), t))
    converted.forEach(ct => {
      const k = normalizeTicketKey(ct.t_id || ct.t_code)
      if (k) byKey.set(k, { ...(byKey.get(k) || {}), ...ct })
    })
    store.tickets = Array.from(byKey.values())
  }
)

watch(
  () => techniciansStore.technicians,
  (liveTechs) => {
    if (Array.isArray(liveTechs) && liveTechs.length > 0) {
      store.techList = liveTechs.filter(isTechActive)
      store.setupTechTabs()
    }
  }
)

watch(
  () => settingsStore.cloudSyncVersion,
  () => {
    store.loadTabsConfiguration()
    reloadLayoutFromStorage()
    matrixShowWeekend.value = loadSavedWeekendPref()
  }
)

onUnmounted(() => {
  window.removeEventListener('mousedown', handleOutsidePointerDown, true)
  window.removeEventListener('keydown', handleGlobalKeydown)
  window.removeEventListener('ekoen:jump-schedule', consumePendingScheduleReturn)
  window.removeEventListener('ekoen:mobile-back', handleScheduleMobileBack)
  if (silentScheduleTimer) {
    clearInterval(silentScheduleTimer)
    silentScheduleTimer = null
  }
})
</script>

<style scoped>
.schedule-no-scrollbar::-webkit-scrollbar { display: none; }
.schedule-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.schedule-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.schedule-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.schedule-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.schedule-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes schedPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes schedBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.schedule-card) { animation: schedPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.schedule-card) { animation: schedBreathe 5s ease-in-out infinite; }
</style>