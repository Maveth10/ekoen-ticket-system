<template>
  <div
    :style="accentCssVars"
    @click="isDispatchDropdownOpen = false"
    class="flex flex-col w-full h-full relative z-10 overflow-hidden font-sans transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
  >
    <!-- =================================================================== -->
    <!-- WIDOK A: NAGŁÓWEK KPI + UNIVERSAL SEARCH + LISTA WĄTKÓW             -->
    <!-- =================================================================== -->
    <div
      v-if="!activeThread"
      class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden hotline-scrollbar flex flex-col"
    >
      <!-- 1A. NAGŁÓWEK MOBILNY (< 1024px — BEZ PRZYCISKU ODŚWIEŻANIA) -->
      <div
        class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 transition-colors"
        :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
      >
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
              Infolinia
            </h1>
            <span
              class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
            >
              {{ sortedThreads.length }}/{{ baseThreadsCount }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <div
              class="flex p-0.5 rounded-xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
            >
              <button
                v-for="sv in hotlineScopeViews"
                :key="sv.value"
                type="button"
                @click="switchScope(sv.value)"
                class="px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="hotlineStore.activeScope === sv.value
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                {{ sv.shortLabel }}
              </button>
            </div>

            <button
              v-if="canCreateThread"
              type="button"
              @click.stop="openNewThreadModal"
              class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
              title="Nowe zgłoszenie"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span class="hidden sm:inline">Nowe</span>
            </button>
          </div>
        </div>

        <div
          class="relative flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
        >
          <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <input
            v-model="mobileSearchText"
            type="search"
            placeholder="Szukaj #ZGL, QP, klienta, telefonu lub treści..."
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

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 -mx-1 px-1">
          <button
            v-for="pill in mobileKpiPills"
            :key="pill.id"
            type="button"
            @click="setActiveTab(pill.id)"
            class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="(hotlineStore.activeTabs || ['ALL']).includes(pill.id)
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
          >
            <span>{{ pill.name }}</span>
            <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
          </button>
        </div>
      </div>

      <!-- 1B. NAGŁÓWEK DESKTOPOWY (>= 1024px — NASZE KAFLE KPI + UNIVERSAL SEARCH) -->
      <div class="hidden lg:block">
        <UniversalKpi
          title="Infolinia • Wątki Zgłoszeń"
          subtitle="Centrala zgłoszeń, dyskusje międzyrolne i przekazywanie spraw."
          :views="hotlineScopeViews"
          :activeView="hotlineStore.activeScope"
          :activeTabs="hotlineStore.activeTabs"
          :tabs="hotlineStore.kpiTabs"
          :tabCounts="tabCounts"
          @switch-view="switchScope"
          @select-tab="setActiveTab"
          @edit-tab="editTab"
          @delete-tab="confirmDeleteTab"
          @open-modal="openNewTabModal"
          @reorder-tabs="handleReorderTabs"
          @save-settings="saveTabsConfig"
        />

        <UniversalSearch
          :queries="hotlineStore.searchQueriesMain"
          placeholder="Szukaj po #ZGL, numerze zlecenia, QP, kliencie, telefonie lub treści wpisów..."
          @add-row="hotlineStore.searchQueriesMain.push({ id: 'hq_' + Date.now(), logic: 'AND', text: '' })"
          @remove-row="(id) => hotlineStore.searchQueriesMain = hotlineStore.searchQueriesMain.filter(q => q.id !== id)"
        >
          <template #actions>
            <div
              class="border rounded-xl px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-1"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
            >
              <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              WIDOCZNYCH: <span class="text-[#58b347] font-black text-sm ml-1">{{ sortedThreads.length }} / {{ baseThreadsCount }}</span>
            </div>

            <select
              v-model="hotlineStore.deptFilter"
              class="border font-extrabold px-3.5 rounded-xl text-xs shadow-sm transition-all h-[42px] outline-none focus:border-[#58b347] cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
            >
              <option value="ALL">Wszystkie działy</option>
              <option value="INFOLINIA">Koordynator Infolinii</option>
              <option v-for="d in authStore.ticketTargetDepartments" :key="d.dept_key" :value="d.dept_key">
                Dział: {{ d.name }}
              </option>
            </select>

            <button
              v-if="canCreateThread"
              type="button"
              @click.stop="openNewThreadModal"
              class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px] cursor-pointer"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Nowe zgłoszenie</span>
            </button>
          </template>
        </UniversalSearch>
      </div>

      <!-- 2. WYDZIELONY KOMPONENT LISTY WĄTKÓW -->
      <HotlineList
        :threads="sortedThreads"
        :isLoading="hotlineStore.isLoading"
        :currentSort="currentSort"
        @select-thread="openThread"
        @sort="sortBy"
        @open-analytics="qp => { selectedAnalyticsQp = qp; showStationAnalytics = true }"
        @copy="copyText"
      />
    </div>

    <!-- =================================================================== -->
    <!-- WIDOK B: WNĘTRZE WĄTKU — PEŁNA SZEROKOŚĆ EKRANU (FORUM 8 + OŚ 4)    -->
    <!-- =================================================================== -->
    <div v-else class="flex-1 min-h-0 flex flex-col overflow-hidden">

      <!-- GÓRNY PASEK NAWIGACJI I AKCJI -->
      <div
        class="px-3.5 sm:px-6 lg:px-8 py-3 border-b flex items-center justify-between gap-2.5 flex-wrap shrink-0 shadow-2xs relative z-40"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        <div class="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            @click="closeActiveThread"
            class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[var(--acc)]' : 'bg-slate-100 hover:bg-[#f0f7f1] border-slate-200 hover:border-[#58b347]/40 text-slate-700 hover:text-[#2c6623]'"
          >
            <span>← Lista wątków</span>
          </button>

          <button
            v-if="hotlineStore.returnContext"
            type="button"
            @click="returnToOriginModule"
            class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all"
          >
            ← Wróć do {{ hotlineStore.returnContext.returnLabel || 'Zleceń' }}
          </button>

          <div
            class="hidden sm:flex items-center border rounded-xl overflow-hidden h-9"
            :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
          >
            <button
              type="button"
              :disabled="!adjacentThreads.prev"
              @click="adjacentThreads.prev && openThread(adjacentThreads.prev)"
              class="px-2.5 h-full text-xs font-black disabled:opacity-30 cursor-pointer"
            >‹ Poprzedni</button>
            <button
              type="button"
              :disabled="!adjacentThreads.next"
              @click="adjacentThreads.next && openThread(adjacentThreads.next)"
              class="px-2.5 h-full border-l text-xs font-black disabled:opacity-30 cursor-pointer"
              :class="isDark ? 'border-slate-700' : 'border-slate-200'"
            >Następny ›</button>
          </div>
        </div>

        <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap ml-auto">
          <button
            v-if="activeThread.work_order_number"
            type="button"
            @click="jumpToServiceWorkOrder(activeThread.work_order_number)"
            class="h-9 px-3.5 rounded-xl border border-[#58b347]/50 bg-[#dff1dc] hover:bg-[#58b347] text-slate-900 hover:text-white text-[11px] font-mono font-black uppercase tracking-wider cursor-pointer transition-colors"
          >
            Zlecenie #{{ activeThread.work_order_number }} ↗
          </button>

          <button
            v-else-if="activeThread.merged_into_code"
            type="button"
            @click="jumpToMergedTarget(activeThread)"
            class="h-9 px-3.5 rounded-xl border text-[11px] font-mono font-black uppercase tracking-wider cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-purple-100/90 border-purple-300 text-slate-900'"
          >
            🔗 Podpięto do #{{ activeThread.merged_into_code }} ↗
          </button>

          <!-- JEDEN PRZYCISK Z DROPDOWNEM WYBORU DZIAŁU DOCELOWEGO -->
          <div
            v-if="canDispatch && !hotlineStore.isThreadClosed(activeThread) && !activeThread.work_order_number"
            class="relative"
            @click.stop
          >
            <button
              type="button"
              :disabled="isMutatingAction"
              @click="toggleDispatchDropdown"
              class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <span>➔ Przekaż na dział</span>
              <span class="text-[10px] opacity-90 transition-transform" :class="isDispatchDropdownOpen ? 'rotate-180' : ''">▾</span>
            </button>

            <div
              v-if="isDispatchDropdownOpen"
              class="absolute right-0 top-full mt-2 w-80 max-w-[92vw] rounded-2xl border shadow-2xl z-[260] p-3 space-y-2.5 animate-fadeIn"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <div class="flex items-center justify-between px-1 pb-1.5 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Wybierz dział docelowy</span>
                <span class="text-[10px] font-bold text-[var(--acc)] truncate max-w-[130px]">
                  Teraz: {{ getDeptLabel(activeThread.target_department) }}
                </span>
              </div>

              <input
                v-model="quickDispatchNote"
                type="text"
                placeholder="Notatka przewodnia dla działu (opcjonalnie)..."
                class="w-full h-8 px-2.5 rounded-xl border text-[11px] font-medium focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-800'"
              />

              <div class="space-y-1 max-h-64 overflow-y-auto hotline-scrollbar pr-0.5">
                <button
                  v-for="dept in dispatchDepartmentList"
                  :key="dept.dept_key"
                  type="button"
                  @click="quickSelectDepartment(dept.dept_key)"
                  class="w-full px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2"
                  :class="String(activeThread.target_department).toUpperCase() === dept.dept_key
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                    : (isDark ? 'border-slate-800 bg-[#0b1120]/60 hover:border-slate-600' : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100')"
                >
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: dept.color_hex || '#58b347' }"></span>
                    <div class="min-w-0">
                      <div class="text-xs font-black truncate">{{ dept.name }}</div>
                      <div v-if="dept.description" class="text-[10px] text-slate-400 truncate">{{ dept.description }}</div>
                    </div>
                  </div>
                  <span class="text-[10px] font-black shrink-0 text-[var(--acc)]">
                    {{ String(activeThread.target_department).toUpperCase() === dept.dept_key ? '✓' : '➔' }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <button
            v-if="canApproveIntoServiceOrder(activeThread)"
            type="button"
            @click="approveThreadToServiceOrder(activeThread)"
            :disabled="isMutatingAction"
            class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shadow-xs cursor-pointer disabled:opacity-50 transition-all"
          >
            ✓ Utwórz zlecenie Serwisu
          </button>

          <button
            v-if="canMerge && !hotlineStore.isThreadClosed(activeThread) && !activeThread.work_order_number"
            type="button"
            @click="openMergeModal(activeThread)"
            class="h-9 px-3 rounded-xl border text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
          >
            🔗 Podepnij pod inne
          </button>

          <button
            v-if="canCloseDeptThread(activeThread)"
            type="button"
            @click="openResolveModal(activeThread)"
            class="h-9 px-3 rounded-xl border text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-300 hover:border-emerald-500 hover:text-emerald-400' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500 hover:text-emerald-700'"
          >
            ✓ Zamknij wątek
          </button>
        </div>
      </div>

      <!-- PRZEŁĄCZNIK MOBILNY (< 1024px): DYSKUSJA VS OŚ CZASU -->
      <div
        class="lg:hidden px-3.5 py-2 border-b shrink-0"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
      >
        <div class="grid grid-cols-2 p-1 rounded-xl border gap-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'">
          <button
            type="button"
            @click="mobileThreadTab = 'FORUM'"
            class="py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            :class="mobileThreadTab === 'FORUM' ? (isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900 shadow-2xs') : 'text-slate-400'"
          >
            1. Dane i Dyskusja ({{ combinedForumPosts.length }})
          </button>
          <button
            type="button"
            @click="mobileThreadTab = 'TIMELINE'"
            class="py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            :class="mobileThreadTab === 'TIMELINE' ? (isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900 shadow-2xs') : 'text-slate-400'"
          >
            2. Oś czasu życia ({{ fullLifecycleItems.length }})
          </button>
        </div>
      </div>

      <!-- GŁÓWNY OBSZAR ROBOCZY WĄTKU — 12 KOLUMN NA DESKTOPIE -->
      <div class="flex-1 min-h-0 w-full px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 overflow-hidden">

        <!-- LEWA / GŁÓWNA KOLUMNA (8/12): METRYCZKA + JASNY AKORDEON DYSKUSJI -->
        <div
          class="lg:col-span-8 min-h-0 flex flex-col gap-3 overflow-hidden"
          :class="mobileThreadTab !== 'FORUM' ? 'hidden lg:flex' : 'flex'"
        >
          <div ref="threadScrollRef" class="flex-1 min-h-0 overflow-y-auto hotline-scrollbar flex flex-col gap-3.5 pr-1">

            <!-- 1. METRYCZKA ZGŁOSZENIA NA GÓRZE TEMATU -->
            <div
              class="rounded-2xl border border-l-[5px] !border-l-[var(--acc)] overflow-hidden shadow-2xs shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div
                class="px-4 sm:px-5 pt-4 pb-3.5 border-b space-y-3"
                :class="isDark
                  ? 'bg-gradient-to-r from-emerald-950/35 via-slate-900 to-slate-900 border-slate-800'
                  : 'bg-gradient-to-r from-[#eaf5e8] via-[#f6faf5] to-white border-slate-200/80'"
              >
                <div class="grid grid-cols-5 gap-1.5 pb-2.5 border-b" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
                  <div v-for="(st, sIdx) in lifecycleMacroSteps" :key="st.key" class="space-y-1 min-w-0">
                    <div
                      class="h-1.5 rounded-full transition-all"
                      :class="st.done
                        ? 'bg-[var(--acc)]'
                        : (st.current ? 'bg-amber-400 animate-pulse' : (isDark ? 'bg-slate-800' : 'bg-slate-300/70'))"
                    ></div>
                    <div
                      class="text-[9px] font-black uppercase tracking-wider truncate"
                      :class="st.done || st.current ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'"
                    >
                      {{ sIdx + 1 }}. {{ st.label }}
                    </div>
                  </div>
                </div>

                <div class="flex items-start justify-between gap-3 flex-wrap">
                  <div class="space-y-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span
                        @click="copyText(activeThread.zgl_number)"
                        class="px-2.5 py-0.5 rounded-lg bg-[var(--acc)] text-white font-mono font-black text-xs cursor-pointer shadow-2xs"
                        title="Skopiuj numer zgłoszenia"
                      >
                        #{{ activeThread.zgl_number }}
                      </span>

                      <span class="px-2 py-0.5 rounded-md border text-[10px] font-black uppercase" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">
                        {{ activeThread.category }}
                      </span>

                      <span
                        class="inline-flex items-center justify-center h-6 px-3 rounded-full border text-[9.5px] font-extrabold uppercase tracking-wider leading-none"
                        :class="getHeaderStatusPill(activeThread).cls"
                      >
                        {{ getHeaderStatusPill(activeThread).label }}
                      </span>
                    </div>

                    <h2 class="text-base sm:text-lg font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
                      {{ activeThread.title }}
                    </h2>
                  </div>

                  <div class="text-right text-[10.5px] font-mono text-slate-400 shrink-0">
                    <div>Utworzono: <strong :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ formatFullStamp(activeThread.created_at) }}</strong></div>
                    <div v-if="activeThread.submitted_by">
                      Zgłosił(a): {{ formatAccountName(activeThread.submitted_by) }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- 4 kafelki informacyjne (bez czarnych przycisków!) + Opis otwierający -->
              <div class="p-4 sm:p-5 space-y-3">
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
                  <div class="p-3 rounded-xl border space-y-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/90'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">Stacja ładowania</span>
                    <div class="flex items-center gap-2 flex-wrap">
                      <button
                        v-if="activeThread.qp"
                        type="button"
                        @click="selectedAnalyticsQp = activeThread.qp; showStationAnalytics = true"
                        class="font-mono font-black text-sm text-[var(--acc)] hover:underline cursor-pointer"
                      >
                        {{ activeThread.qp }} ↗
                      </button>
                      <span v-else class="font-semibold italic text-slate-400">Bez numeru QP</span>
                      <a
                        v-if="buildEosUrl(activeThread.qp)"
                        :href="buildEosUrl(activeThread.qp)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2 py-0.5 rounded-md border text-[9.5px] font-black transition-colors"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white hover:bg-[#f0f7f1] border-slate-200 text-slate-700'"
                      >
                        E<span class="text-[#58b347]">{}</span>S ↗
                      </a>
                    </div>
                    <div class="text-[10.5px] font-semibold text-slate-500 truncate">
                      {{ [activeThread.manufacturer, activeThread.evse && activeThread.evse !== 'ALL' ? `Złącze: ${activeThread.evse}` : ''].filter(Boolean).join(' • ') || 'Model nieokreślony' }}
                    </div>
                  </div>

                  <div class="p-3 rounded-xl border space-y-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/90'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">Lokalizacja i Wejście</span>
                    <div class="font-extrabold leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ [activeThread.city, activeThread.street].filter(Boolean).join(', ') || 'Brak podanego adresu' }}
                    </div>
                    <div v-if="activeThread.access_type || activeThread.access_notes" class="text-[10.5px] font-bold text-amber-600 dark:text-amber-400 leading-snug">
                      🔑 {{ [activeThread.access_type, activeThread.access_notes].filter(Boolean).join(' — ') }}
                    </div>
                  </div>

                  <div class="p-3 rounded-xl border space-y-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/90'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">Klient i Kontakt</span>
                    <div class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ activeThread.client || 'EKOEN' }}
                    </div>
                    <div v-if="activeThread.contact_person && activeThread.contact_person !== activeThread.client" class="text-[11px] font-semibold text-slate-500 truncate">
                      {{ activeThread.contact_person }}
                    </div>
                    <div class="flex items-center gap-2 flex-wrap text-[11px] font-mono">
                      <a v-if="activeThread.contact_phone" :href="`tel:${String(activeThread.contact_phone).replace(/[^\d+]/g, '')}`" class="font-black text-[var(--acc)] hover:underline">
                        {{ activeThread.contact_phone }}
                      </a>
                      <span v-if="activeThread.contact_email" @click="copyText(activeThread.contact_email)" class="text-slate-500 truncate max-w-[160px] cursor-pointer hover:text-[var(--acc)]">
                        {{ activeThread.contact_email }}
                      </span>
                    </div>
                  </div>

                  <div class="p-3 rounded-xl border space-y-1.5" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/90'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400">Realizacja i Pliki</span>
                    <div class="text-[11px] font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                      {{ liveLinkedOrder?.technician ? `Serwisant: ${liveLinkedOrder.technician}` : (liveLinkedOrder?.status || activeThread.ticket_status || 'W obiegu') }}
                    </div>
                    <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <a
                        v-if="activeThread.attachments_url"
                        :href="activeThread.attachments_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-0.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[9.5px] font-black uppercase"
                      >
                        📁 Teczka Drive ↗
                      </a>
                      <a
                        v-if="liveLinkedOrder?.reportUrl || activeThread.report_url"
                        :href="liveLinkedOrder?.reportUrl || activeThread.report_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-0.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-[9.5px] font-black uppercase"
                      >
                        📄 Protokół PDF ↗
                      </a>
                    </div>
                  </div>
                </div>

                <div
                  class="p-3.5 rounded-xl border space-y-1 max-h-28 overflow-y-auto hotline-scrollbar"
                  :class="isDark ? 'bg-emerald-950/20 border-[var(--acc-border)]' : 'bg-[#f0f7f1] border-[#58b347]/30'"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-[9.5px] font-black uppercase tracking-widest text-[#2c6623] dark:text-emerald-400">
                      Opis otwierający zgłoszenie
                    </span>
                    <button type="button" @click="copyText(activeThread.description)" class="text-[10px] font-bold text-slate-500 hover:text-[var(--acc)] cursor-pointer">
                      Kopiuj opis
                    </button>
                  </div>
                  <div class="text-xs sm:text-[13px] font-semibold whitespace-pre-wrap break-words leading-relaxed" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ activeThread.description || 'Brak opisu tekstowego.' }}
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. ZWIJANY AKORDEON DYSKUSJI (JASNA BELKA W STYLU EKOEN + ZEBRA + AUTO-SCROLL) -->
            <div
              class="rounded-2xl border overflow-hidden shadow-2xs flex flex-col"
              :class="[
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
                isDiscussionOpen ? 'flex-1 min-h-[250px]' : 'shrink-0'
              ]"
            >
              <button
                type="button"
                @click="isDiscussionOpen = !isDiscussionOpen"
                class="w-full px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 cursor-pointer select-none transition-colors text-left shrink-0"
                :class="isDark
                  ? 'bg-[#070b14] border-slate-800 hover:bg-slate-800/80 text-slate-200'
                  : 'bg-slate-100 border-slate-200 hover:bg-slate-200/70 text-slate-700'"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-2 h-2 rounded-full bg-[var(--acc)] shrink-0"></span>
                  <span class="text-[10.5px] font-black uppercase tracking-widest">
                    Dyskusja w wątku
                  </span>
                  <span class="px-2 py-0.5 rounded-full bg-[var(--acc)] text-white font-mono text-[10px] font-black shrink-0">
                    {{ combinedForumPosts.length }}
                  </span>
                  <span
                    v-if="!isDiscussionOpen && combinedForumPosts.length > 0"
                    class="text-[11px] font-medium text-slate-500 truncate ml-1 hidden sm:inline"
                  >
                    — Ostatni: {{ combinedForumPosts[combinedForumPosts.length - 1].author_name }}: „{{ combinedForumPosts[combinedForumPosts.length - 1].message }}”
                  </span>
                </div>

                <span
                  class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider shrink-0"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                >
                  {{ isDiscussionOpen ? 'Zwiń ▲' : 'Rozwiń ▼' }}
                </span>
              </button>

              <div
                v-show="isDiscussionOpen"
                ref="postsScrollRef"
                class="flex-1 min-h-[210px] max-h-[430px] lg:max-h-none overflow-y-auto hotline-scrollbar divide-y"
                :class="isDark ? 'divide-slate-800' : 'divide-slate-200'"
              >
                <div
                  v-if="combinedForumPosts.length === 0"
                  class="p-10 text-center text-xs font-bold text-slate-400"
                >
                  Brak wpisów w wątku — napisz wiadomość poniżej i naciśnij Enter.
                </div>

                <div
                  v-for="(post, pIdx) in combinedForumPosts"
                  :key="post.id"
                  class="px-4 sm:px-5 py-3.5 transition-colors"
                  :class="post.post_type !== 'COMMENT'
                    ? (isDark
                      ? 'bg-emerald-950/25 border-l-4 !border-l-[var(--acc)]'
                      : 'bg-[#eaf5e9] border-l-4 !border-l-[var(--acc)]')
                    : (isDark
                      ? (pIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85')
                      : (pIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'))"
                >
                  <!-- Podpis autora: TYLKO Imię i Nazwisko + Rola (bez działów) -->
                  <div class="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                    <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
                      <div
                        class="w-7 h-7 rounded-xl text-white font-black text-[11px] flex items-center justify-center shrink-0 shadow-2xs"
                        :style="{ backgroundColor: getRoleColorHex(post.author_role) }"
                      >
                        {{ getInitials(post.author_name) }}
                      </div>

                      <span class="text-xs sm:text-[13px] font-black" :class="isDark ? 'text-white' : 'text-slate-900'">
                        {{ post.author_name }}
                      </span>

                      <span
                        v-if="post.author_role"
                        class="px-2.5 py-0.5 rounded-full border text-[9.5px] font-extrabold uppercase tracking-wider"
                        :style="getRoleBadgeStyle(post.author_role)"
                      >
                        {{ post.author_role }}
                      </span>
                    </div>

                    <div class="flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-slate-400 shrink-0">
                      <span v-if="post.isPending" class="text-[9.5px] italic text-[var(--acc)]">zapisywanie...</span>
                      <span>{{ formatFullStamp(post.created_at) }}</span>
                    </div>
                  </div>

                  <div
                    v-if="post.message"
                    class="text-xs sm:text-[13px] font-medium whitespace-pre-wrap break-words leading-relaxed pl-0 sm:pl-9.5"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  >
                    {{ post.message }}
                  </div>

                  <div v-if="post.attachment_url" class="mt-2.5 pl-0 sm:pl-9.5">
                    <img
                      :src="post.attachment_url"
                      :alt="post.attachment_name || 'Załącznik'"
                      @click="lightboxSrc = post.attachment_url"
                      class="max-h-56 rounded-xl border border-black/15 cursor-zoom-in hover:brightness-95 transition-all object-contain bg-black/5"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. COMPOSER WPISU -->
          <div
            v-if="canReply"
            @paste="handleReplyPaste"
            class="rounded-2xl border p-3 shrink-0 space-y-2 shadow-2xs"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-between gap-2 flex-wrap text-[10.5px]">
              <div class="text-slate-400 font-semibold flex items-center gap-1.5 flex-wrap">
                <span>Podpis wpisu:</span>
                <strong :class="isDark ? 'text-slate-100' : 'text-slate-900'">{{ mySignature.name }}</strong>
                <span>•</span>
                <span
                  class="px-2 py-0.2 rounded-full border text-[9.5px] font-extrabold uppercase"
                  :style="getRoleBadgeStyle(mySignature.roleLabel)"
                >
                  {{ mySignature.roleLabel }}
                </span>
              </div>

              <div class="hidden xl:flex items-center gap-1 flex-wrap">
                <button
                  v-for="chip in quickReplyChips"
                  :key="chip"
                  type="button"
                  @click="appendChipToReply(chip)"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-bold cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'"
                >
                  + {{ chip }}
                </button>
              </div>
            </div>

            <div
              v-if="replyAttachment"
              class="p-2 rounded-xl border flex items-center gap-3 w-fit"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
            >
              <img :src="replyAttachment.preview" class="w-12 h-12 rounded-lg object-cover border border-black/10" />
              <span class="text-xs font-bold truncate max-w-[200px]">{{ replyAttachment.name }}</span>
              <button type="button" @click="replyAttachment = null" class="w-6 h-6 rounded-lg text-rose-500 font-black cursor-pointer">✕</button>
            </div>

            <div class="flex items-end gap-2">
              <input ref="replyFileInputRef" type="file" accept="image/*" class="hidden" @change="handleReplyFileSelect" />
              <button
                type="button"
                @click="replyFileInputRef?.click()"
                class="h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                title="Załącz zdjęcie (lub wklej ze schowka przez Ctrl+V)"
              >
                📷
              </button>

              <textarea
                v-model="replyText"
                rows="2"
                @keydown.enter.exact.prevent="submitForumReply"
                placeholder="Wpisz komentarz lub ustalenia... (Enter wysyła, Shift+Enter nowa linia, Ctrl+V wkleja zdjęcie)"
                class="flex-1 px-3.5 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
              ></textarea>

              <button
                type="button"
                :disabled="!replyText.trim() && !replyAttachment"
                @click="submitForumReply"
                class="h-10 px-5 rounded-xl bg-[var(--acc)] hover:brightness-95 disabled:opacity-40 text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer shrink-0 transition-all"
              >
                Dodaj wpis
              </button>
            </div>
          </div>
        </div>

        <!-- PRAWA KOLUMNA (4/12): TIMELINE ŻYCIA ZGŁOSZENIA I ZLECENIA -->
        <div
          class="lg:col-span-4 min-h-0 flex flex-col gap-3.5 overflow-y-auto hotline-scrollbar pr-0.5"
          :class="mobileThreadTab !== 'TIMELINE' ? 'hidden lg:flex' : 'flex'"
        >
          <div
            v-if="liveLinkedOrder"
            class="rounded-2xl border p-4 shadow-2xs space-y-2.5 shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase tracking-widest text-[var(--acc)]">
                Utworzone Zlecenie Serwisowe
              </span>
              <button
                type="button"
                @click="jumpToServiceWorkOrder(liveLinkedOrder.code)"
                class="px-2.5 py-1 rounded-lg bg-[var(--acc)] hover:brightness-95 text-white font-mono text-[10.5px] font-black cursor-pointer"
              >
                #{{ liveLinkedOrder.code }} ↗
              </button>
            </div>

            <div class="grid grid-cols-2 gap-2 text-[11px]">
              <div class="p-2.5 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'">
                <span class="block text-[9px] font-black uppercase text-slate-400">Status zlecenia</span>
                <strong class="font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ liveLinkedOrder.status }}</strong>
              </div>
              <div class="p-2.5 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'">
                <span class="block text-[9px] font-black uppercase text-slate-400">Inżynier serwisu</span>
                <strong class="font-extrabold truncate block" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ liveLinkedOrder.technician || 'Nieprzypisany' }}
                </strong>
              </div>
            </div>

            <div v-if="liveLinkedOrder.plannedVisit || liveLinkedOrder.axonId" class="flex items-center gap-2 flex-wrap text-[10.5px] font-mono font-bold">
              <span v-if="liveLinkedOrder.plannedVisit" class="px-2 py-0.5 rounded bg-sky-100 text-slate-900 border border-sky-300">
                📅 Wizyta: {{ liveLinkedOrder.plannedVisit }}
              </span>
              <span v-if="liveLinkedOrder.axonId" class="px-2 py-0.5 rounded border" :class="isDark ? 'border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                AC #{{ liveLinkedOrder.axonId }}
              </span>
            </div>
          </div>

          <div
            class="rounded-2xl border p-4 sm:p-5 shadow-2xs flex-1"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-between gap-2 pb-3 mb-4 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <div>
                <h3 class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                  Timeline Życia Sprawy
                </h3>
                <p class="text-[10.5px] font-semibold text-slate-400 mt-0.5">
                  Pełna historia od zgłoszenia #{{ activeThread.zgl_number }} po realizację zlecenia
                </p>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                {{ fullLifecycleItems.length }}
              </span>
            </div>

            <div
              class="relative pl-5 space-y-3.5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5"
              :class="isDark ? 'before:bg-slate-800' : 'before:bg-slate-200'"
            >
              <div
                v-for="(ev, eIdx) in fullLifecycleItems"
                :key="eIdx"
                class="relative"
              >
                <span
                  class="absolute -left-5 top-1 w-4 h-4 rounded-full border-2 shadow-2xs"
                  :class="[
                    getLifecycleDotClass(ev.stage, eIdx === fullLifecycleItems.length - 1),
                    isDark ? 'border-slate-900' : 'border-white'
                  ]"
                ></span>

                <div
                  class="p-3 rounded-xl border space-y-1 transition-colors"
                  :class="eIdx === fullLifecycleItems.length - 1
                    ? 'bg-[var(--acc-soft)] border-[var(--acc-border)]'
                    : (isDark ? 'bg-[#0b1120]/75 border-slate-800' : 'bg-slate-50/90 border-slate-200/80')"
                >
                  <div class="flex items-center justify-between gap-1.5 flex-wrap">
                    <span
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase tracking-wider"
                      :class="ev.phase === 'ORDER'
                        ? 'bg-[var(--acc)] text-white'
                        : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-700')"
                    >
                      {{ ev.phase === 'ORDER' ? 'ZLECENIE' : 'ZGŁOSZENIE' }}
                    </span>

                    <span v-if="ev.at" class="text-[10px] font-mono font-bold text-slate-400">
                      {{ formatFullStamp(ev.at) }}
                    </span>
                  </div>

                  <div class="text-xs font-black leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ ev.title }}
                  </div>

                  <div v-if="ev.desc" class="text-[11px] font-medium leading-relaxed whitespace-pre-line" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ ev.desc }}
                  </div>

                  <a
                    v-if="ev.pdfUrl"
                    :href="ev.pdfUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-block pt-0.5 text-[10.5px] font-black text-[var(--acc)] hover:underline"
                  >
                    📄 Otwórz dokument PDF ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- =================================================================== -->
    <!-- MODALE POMOCNICZE I UNIWERSALNE                                     -->
    <!-- =================================================================== -->
    <UniversalTabModal
      :show="showTabModal"
      :isEditing="!!editingTabId"
      :form="tabModalForm"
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

    <Teleport to="body">
      <div
        v-if="mergeModal.show"
        :style="accentCssVars"
        @click.self="mergeModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitMergeModal"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-center justify-between border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <h3 class="text-sm font-black uppercase tracking-wider">Podepnij #{{ mergeModal.thread?.zgl_number }} pod inną sprawę</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Dane kontaktowe i opis z tego zgłoszenia zostaną automatycznie dopisane w docelowym wątku / zleceniu.
              </p>
            </div>
            <button type="button" @click="mergeModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <input
            v-model="mergeModal.search"
            type="search"
            placeholder="Szukaj docelowego #ZGL, zlecenia #QP-XXX-001, stacji QP lub klienta..."
            class="w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
          />

          <div
            class="max-h-56 overflow-y-auto hotline-scrollbar rounded-2xl border divide-y"
            :class="isDark ? 'bg-[#0b1120] border-slate-800 divide-slate-800' : 'bg-slate-50 border-slate-200 divide-slate-200/70'"
          >
            <div v-if="filteredMergeTargets.length === 0" class="p-6 text-center text-xs font-bold text-slate-400">
              Brak pasujących otwartych zgłoszeń lub zleceń.
            </div>
            <label
              v-for="cand in filteredMergeTargets"
              :key="cand.id"
              class="p-3 flex items-center justify-between gap-3 cursor-pointer text-xs transition-colors"
              :class="mergeModal.targetCode === cand.code ? 'bg-[var(--acc-soft)]' : (isDark ? 'hover:bg-slate-900' : 'hover:bg-white')"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <input type="radio" :value="cand.code" v-model="mergeModal.targetCode" class="accent-[var(--acc)] shrink-0" />
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-mono font-black text-[var(--acc)]">#{{ cand.code }}</span>
                    <span v-if="cand.qp" class="font-mono font-bold text-slate-400">{{ cand.qp }}</span>
                    <span class="px-1.5 py-0.2 rounded border text-[9px] font-black uppercase" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-600'">
                      {{ cand.kind === 'ZLECENIE_EKOEN' ? 'Zlecenie Serwisu' : 'Wątek ZGL' }}
                    </span>
                  </div>
                  <div class="text-[11px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ cand.client }} — {{ cand.title }}
                  </div>
                </div>
              </div>
            </label>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komentarz przy podpięciu (opcjonalnie)</label>
            <input
              v-model="mergeModal.note"
              type="text"
              placeholder="np. Kolejne zgłoszenie w tej samej sprawie..."
              class="w-full h-10 px-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            />
          </div>

          <div class="pt-2 flex justify-end gap-2">
            <button type="button" @click="mergeModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isMutatingAction || !mergeModal.targetCode" class="h-10 px-6 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50">
              {{ isMutatingAction ? 'Łączenie...' : `🔗 Podepnij pod #${mergeModal.targetCode || '...'}` }}
            </button>
          </div>
        </form>
      </div>

      <div
        v-if="resolveModal.show"
        :style="accentCssVars"
        @click.self="resolveModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitResolveModal"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-md p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <h3 class="text-sm font-black uppercase tracking-wider">Zamknij wątek #{{ resolveModal.thread?.zgl_number }}</h3>
          <textarea
            v-model="resolveModal.note"
            rows="3"
            required
            placeholder="Podsumowanie rozwiązania sprawy (np. udzielono wyjaśnień / zrestartowano zdalnie)..."
            class="w-full p-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
          ></textarea>
          <div class="flex justify-end gap-2">
            <button type="button" @click="resolveModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isMutatingAction || !resolveModal.note.trim()" class="h-10 px-5 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50">
              ✓ Zamknij wątek
            </button>
          </div>
        </form>
      </div>

      <div
        v-if="lightboxSrc"
        @click="lightboxSrc = ''"
        class="fixed inset-0 z-[40000] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
      >
        <img :src="lightboxSrc" class="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain" />
      </div>
    </Teleport>

    <TicketsFormModal
      :show="showCreateModal"
      prefilledQp=""
      :editTicket="null"
      :canCreateMassAction="false"
      :defaultSubmissionMode="true"
      @close="showCreateModal = false"
      @save="handleCreatedNewHotlineTicket"
    />

    <StationAnalyticsModal
      :show="showStationAnalytics"
      :stationQp="selectedAnalyticsQp"
      @close="showStationAnalytics = false"
    />

    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[38000] max-w-[92vw] text-white px-6 py-3 rounded-full shadow-xl text-xs font-black uppercase tracking-widest pointer-events-none"
      :style="{ backgroundColor: activeAccentHex }"
    >
      {{ toast.msg }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import HotlineList from './HotlineList.vue'
import TicketsFormModal from '../../modals/TicketsFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'

const quickReplyChips = [
  'Skontaktowano się z klientem',
  'Zweryfikowano zdalnie w EOS',
  'Wymagany wyjazd serwisanta',
  'Proszę o dopytanie o adres / nr QP'
]

const hotlineScopeViews = [
  { label: 'Bieżące wątki', shortLabel: 'Bieżące', value: 'active' },
  { label: 'Zamknięte / Podpięte', shortLabel: 'Zamknięte', value: 'closed' },
  { label: 'Wszystkie', shortLabel: 'Wszystkie', value: 'all' }
]

const hotlineStore = useHotlineStore()
const authStore = useAuthStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const techniciansStore = useTechniciansStore()
const settingsStore = useSettingsStore()

const { isDark, activeAccentHex, accentCssVars, effectWrapperClass, hexWithAlpha } = useModalIntelligence()

const canCreateThread = computed(() => authStore.isDev || authStore.can('hotline', 'create') || authStore.can('tickets', 'create'))
const canReply = computed(() => authStore.isDev || authStore.can('hotline', 'reply'))
const canDispatch = computed(() => authStore.isDev || authStore.can('hotline', 'dispatch') || authStore.can('tickets', 'hotlineTriage'))
const canMerge = computed(() => authStore.isDev || authStore.can('hotline', 'merge') || canDispatch.value)

const mySignature = computed(() => hotlineStore.resolveMySignature())
const activeThread = computed(() => hotlineStore.activeThread)

// --- WYSZUKIWANIE I KAFLE KPI (UniversalKpi + UniversalSearch) ---
const checkHotlineSearch = (th, queryStr) => {
  const raw = String(queryStr || '').trim()
  if (!raw) return true
  const upper = raw.toUpperCase()
  const vs = String(th?.verification_status || '').toUpperCase()
  const myDept = authStore.userDepartment || 'SERWIS'

  if (upper.startsWith('HL_STATUS:')) {
    const token = upper.slice(10).trim()
    if (token === 'TRIAGE') return vs === 'HOTLINE_TRIAGE'
    if (token === 'MY_DEPT') {
      return !hotlineStore.isThreadClosed(th) && String(th?.target_department || '').toUpperCase() === myDept && vs !== 'HOTLINE_TRIAGE'
    }
    if (token === 'UNREAD') return hotlineStore.isThreadUnreadForMyDept(th)
    if (token === 'NEEDS_INFO') return vs === 'HOTLINE_INFO_REQ' || vs === 'INFO_REQUESTED'
    if (token === 'WITH_ORDER') return Boolean(th?.work_order_number)
    if (token === 'MERGED') return vs === 'MERGED' || Boolean(th?.merged_into_code)
    return false
  }

  if (raw.startsWith('#') && raw.length > 1) {
    const exactCode = raw.slice(1).trim().toLowerCase()
    return [th?.zgl_number, th?.work_order_number, th?.merged_into_code, th?.ticket_number, th?.id]
      .filter(Boolean)
      .some(v => String(v).replace(/^#/, '').trim().toLowerCase() === exactCode)
  }

  const qLow = raw.toLowerCase()
  const postsTxt = (th?.posts || []).map(p => `${p.author_name || ''} ${p.author_role || ''} ${p.message || ''}`).join(' ')
  const hay = [
    th?.zgl_number, th?.work_order_number, th?.merged_into_code,
    th?.qp, th?.city, th?.street, th?.manufacturer,
    th?.client, th?.contact_person, th?.contact_phone, th?.contact_email,
    th?.category, th?.title, th?.description, postsTxt
  ].filter(Boolean).join(' ').toLowerCase()

  return hay.includes(qLow)
}

const { filteredBaseList, tabCounts } = useSmartKpiFilters(hotlineStore, checkHotlineSearch)
const baseThreadsCount = computed(() => hotlineStore.getBaseList().length)

const currentSort = ref({ col: 'activity', dir: 'desc' })

const sortBy = (colId) => {
  if (currentSort.value.col === colId) {
    currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  } else {
    currentSort.value = { col: colId, dir: colId === 'activity' ? 'desc' : 'asc' }
  }
}

const sortedThreads = computed(() => {
  const list = [...(filteredBaseList.value || [])]
  const { col, dir } = currentSort.value
  return list.sort((a, b) => {
    let vA = ''
    let vB = ''
    if (col === 'code') { vA = a.zgl_number || ''; vB = b.zgl_number || '' }
    else if (col === 'station') { vA = a.qp || a.city || ''; vB = b.qp || b.city || '' }
    else if (col === 'title') { vA = `${a.title || ''} ${a.client || ''}`; vB = `${b.title || ''} ${b.client || ''}` }
    else if (col === 'status') { vA = a.verification_status || ''; vB = b.verification_status || '' }
    else { vA = a.last_activity_at || a.created_at || ''; vB = b.last_activity_at || b.created_at || '' }

    vA = String(vA).toLowerCase()
    vB = String(vB).toLowerCase()
    if (vA < vB) return dir === 'asc' ? -1 : 1
    if (vA > vB) return dir === 'asc' ? 1 : -1
    return 0
  })
})

const mobileSearchText = computed({
  get: () => hotlineStore.searchQueriesMain?.[0]?.text || '',
  set: (val) => {
    if (!Array.isArray(hotlineStore.searchQueriesMain) || hotlineStore.searchQueriesMain.length === 0) {
      hotlineStore.searchQueriesMain = [{ id: 'hq_1', logic: 'AND', text: val }]
    } else {
      hotlineStore.searchQueriesMain[0].text = val
    }
  }
})

const mobileKpiPills = computed(() =>
  (hotlineStore.kpiTabs || []).filter(t => t && !t.isHidden)
)

const switchScope = (nextScope) => {
  hotlineStore.activeScope = nextScope
  hotlineStore.saveTabsConfiguration()
}

const setActiveTab = (tabId) => {
  let cur = hotlineStore.activeTabs ? [...hotlineStore.activeTabs] : ['ALL']
  if (tabId === 'ALL') {
    cur = ['ALL']
  } else {
    cur = cur.filter(id => id !== 'ALL')
    if (cur.includes(tabId)) {
      cur = cur.filter(id => id !== tabId)
      if (cur.length === 0) cur = ['ALL']
    } else {
      cur.push(tabId)
    }
  }
  hotlineStore.activeTabs = cur
  hotlineStore.saveTabsConfiguration()
}

const saveTabsConfig = () => {
  hotlineStore.saveTabsConfiguration()
}

// Zarządzanie własnymi zakładkami KPI użytkownika
const showTabModal = ref(false)
const editingTabId = ref(null)
const tabModalForm = ref({ name: '', color: '#58b347', iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'hqm_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const openNewTabModal = () => {
  editingTabId.value = null
  tabModalForm.value = { name: '', color: '#58b347', iconPreviewBase64: '', selectedIconName: '' }
  searchQueriesModal.value = [{ id: 'hqm_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter !== 'CUSTOM') return
  editingTabId.value = tab.id
  tabModalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: '' }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'hqm_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const confirmDeleteTab = (id) => {
  confirmModal.value = {
    show: true,
    message: 'Usunąć ten własny filtr z Infolinii?',
    onConfirm: () => {
      hotlineStore.kpiTabs = hotlineStore.kpiTabs.filter(t => t.id !== id)
      hotlineStore.activeTabs = (hotlineStore.activeTabs || []).filter(tid => tid !== id)
      if (!hotlineStore.activeTabs.length) hotlineStore.activeTabs = ['ALL']
      hotlineStore.saveTabsConfiguration()
    }
  }
}

const saveCustomTab = ({ form, queries }) => {
  const validQ = queries.filter(q => q.text.trim() !== '')
  if (editingTabId.value) {
    const tab = hotlineStore.kpiTabs.find(t => t.id === editingTabId.value)
    if (tab) {
      tab.name = form.name
      tab.color = form.color
      tab.icon = form.iconPreviewBase64
      tab.customQueries = JSON.parse(JSON.stringify(validQ))
    }
  } else {
    const newId = 'HL_TAB_' + Date.now()
    hotlineStore.kpiTabs.push({
      id: newId,
      name: form.name,
      filter: 'CUSTOM',
      color: form.color,
      icon: form.iconPreviewBase64,
      customQueries: JSON.parse(JSON.stringify(validQ))
    })
    hotlineStore.activeTabs = [newId]
  }
  hotlineStore.saveTabsConfiguration()
  showTabModal.value = false
}

const handleReorderTabs = ({ sourceId, targetId }) => {
  const tabs = [...hotlineStore.kpiTabs]
  const sIdx = tabs.findIndex(t => t.id === sourceId)
  const tIdx = tabs.findIndex(t => t.id === targetId)
  if (sIdx !== -1 && tIdx !== -1) {
    const [moved] = tabs.splice(sIdx, 1)
    tabs.splice(tIdx, 0, moved)
    hotlineStore.kpiTabs = tabs
    hotlineStore.saveTabsConfiguration()
  }
}

watch(() => [authStore.userRole, authStore.userDepartment, settingsStore.cloudSyncVersion], () => {
  hotlineStore.loadTabsConfiguration()
})

// --- WIDOK POJEDYNCZEGO WĄTKU ---
const mobileThreadTab = ref('FORUM')
const isDiscussionOpen = ref(true)
const isDispatchDropdownOpen = ref(false)
const quickDispatchNote = ref('')

const showCreateModal = ref(false)
const showStationAnalytics = ref(false)
const selectedAnalyticsQp = ref('')
const lightboxSrc = ref('')
const isMutatingAction = ref(false)

const replyText = ref('')
const replyAttachment = ref(null)
const replyFileInputRef = ref(null)
const threadScrollRef = ref(null)
const postsScrollRef = ref(null)

const toast = ref({ show: false, msg: '' })
const showToast = (msg, ms = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, ms)
}

const copyText = (val) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => showToast(`Skopiowano: ${val}`, 1800))
}

const getRoleColorHex = (roleStr) => {
  const clean = String(roleStr || '').trim().toLowerCase()
  if (!clean) return activeAccentHex.value || '#58b347'
  const matched = (authStore.rolesList || []).find(
    r => String(r.label || '').toLowerCase() === clean || String(r.role_key || '').toLowerCase() === clean
  )
  if (matched?.color_hex) {
    return matched.role_key === 'DEV' ? (activeAccentHex.value || '#58b347') : matched.color_hex
  }
  if (clean.includes('koordynator') || clean.includes('call') || clean.includes('infolinia')) return '#d97706'
  if (clean.includes('admin')) return '#0284c7'
  if (clean.includes('dyspozytor')) return '#2563eb'
  if (clean.includes('manager')) return '#7c3aed'
  if (clean.includes('technik') || clean.includes('inżynier')) return '#10b981'
  return activeAccentHex.value || '#58b347'
}

const getRoleBadgeStyle = (roleStr) => {
  const hex = getRoleColorHex(roleStr)
  return {
    backgroundColor: hexWithAlpha(hex, isDark.value ? 0.25 : 0.22),
    borderColor: hexWithAlpha(hex, 0.55),
    color: isDark.value ? '#f8fafc' : '#0f172a'
  }
}

const getHeaderStatusPill = (th) => {
  const vs = String(th?.verification_status || '').toUpperCase()
  const dark = isDark.value
  if (th?.work_order_number) {
    return {
      label: `Zlecenie #${th.work_order_number}`,
      cls: dark ? 'bg-emerald-500/25 text-white border-emerald-400/50' : 'bg-[#dff1dc] text-slate-900 border-[#58b347]/55'
    }
  }
  if (vs === 'MERGED' || th?.merged_into_code) {
    return {
      label: `Podpięto → #${th.merged_into_code}`,
      cls: dark ? 'bg-purple-500/25 text-white border-purple-400/50' : 'bg-purple-100/90 text-slate-900 border-purple-300'
    }
  }
  if (vs === 'REJECTED') {
    return {
      label: 'Odrzucone',
      cls: dark ? 'bg-rose-500/25 text-white border-rose-400/50' : 'bg-rose-100 text-slate-900 border-rose-300'
    }
  }
  if (vs === 'RESOLVED_DEPT') {
    return {
      label: 'Zamknięte',
      cls: dark ? 'bg-emerald-600/30 text-white border-emerald-400/60' : 'bg-emerald-200/85 text-slate-900 border-emerald-400'
    }
  }
  if (vs === 'HOTLINE_TRIAGE') {
    return {
      label: 'Do rozdzielenia',
      cls: dark ? 'bg-amber-500/25 text-white border-amber-400/50' : 'bg-amber-100/95 text-slate-900 border-amber-300'
    }
  }
  if (vs === 'HOTLINE_INFO_REQ' || vs === 'INFO_REQUESTED') {
    return {
      label: 'Do uzupełnienia',
      cls: dark ? 'bg-pink-500/25 text-white border-pink-400/50' : 'bg-pink-100/90 text-slate-900 border-pink-300'
    }
  }
  return {
    label: 'Przekazane dalej',
    cls: dark ? 'bg-sky-500/25 text-white border-sky-400/50' : 'bg-sky-100/90 text-slate-900 border-sky-300'
  }
}

const getDeptLabel = (deptKey) => {
  const k = String(deptKey || '').toUpperCase()
  if (!k || k === 'INFOLINIA') return 'Koordynator Infolinii'
  return authStore.departmentsMap?.[k]?.name || k
}

const dispatchDepartmentList = computed(() => {
  const base = [...(authStore.ticketTargetDepartments || [])]
  if (!base.some(d => d.dept_key === 'SERWIS')) {
    base.unshift({ dept_key: 'SERWIS', name: 'Dział Serwisu i Techniki', color_hex: '#10b981', description: 'Weryfikacja i zlecenia EKOEN' })
  }
  base.push({
    dept_key: 'INFOLINIA',
    name: 'Zwrot do Call Center (Infolinia)',
    color_hex: '#d97706',
    description: 'Cofnij do konsultanta o dopytanie klienta'
  })
  return base
})

const toggleDispatchDropdown = () => {
  isDispatchDropdownOpen.value = !isDispatchDropdownOpen.value
  if (isDispatchDropdownOpen.value) quickDispatchNote.value = ''
}

const quickSelectDepartment = async (deptKey) => {
  const th = activeThread.value
  if (!th || !deptKey || isMutatingAction.value) return
  const note = quickDispatchNote.value.trim()
  isDispatchDropdownOpen.value = false
  quickDispatchNote.value = ''
  isMutatingAction.value = true
  try {
    await hotlineStore.dispatchThreadToDepartment({
      threadId: th.id,
      targetDepartment: deptKey,
      note
    })
    showToast(`Przekazano wątek na: ${getDeptLabel(deptKey)}!`)
  } catch (err) {
    showToast(err?.message || 'Błąd przekazywania wątku.')
  } finally {
    isMutatingAction.value = false
  }
}

const liveLinkedOrder = computed(() => {
  const th = activeThread.value
  if (!th?.work_order_number) return null
  const codeLow = String(th.work_order_number).toLowerCase()
  const pools = [
    ...(ticketsStore.tickets || []),
    ...(ticketsStore.moduleMemory?.ekoen || []),
    ...(ticketsStore.moduleMemory?.historia || [])
  ]
  const hit = pools.find(t =>
    String(t?.ticket_number || t?.ekoen_code || '').toLowerCase() === codeLow ||
    String(t?.id || '') === String(th.id)
  )

  const calHit = (scheduleStore.events || [])
    .filter(ev => String(ev?.ticket_id || '').replace(/^#/, '').toLowerCase() === codeLow)
    .sort((a, b) => String(b.start_time).localeCompare(String(a.start_time)))[0]

  return {
    code: th.work_order_number,
    status: hit?.ticket_status || th.ticket_status || 'Nowe',
    technician: formatAccountName(hit?.technician_id || th.technician_id || ''),
    axonId: hit?.axon_ticket_id || th.axon_ticket_id || '',
    reportUrl: hit?.report_url || th.report_url || '',
    plannedVisit: calHit ? String(calHit.start_time || '').slice(0, 10) : (th.planned_visit_date || '')
  }
})

const combinedForumPosts = computed(() => {
  const th = activeThread.value
  if (!th) return []

  const posts = Array.isArray(th.posts) ? [...th.posts] : []
  const legacySupplements = (th.history || [])
    .filter(h => h && (h.type === 'SUPPLEMENTED' || h.type === 'INFO_REQUESTED' || h.type === 'HOTLINE_INFO_REQ'))
    .filter(h => !posts.some(p => p.message && h.text && p.message.includes(h.text)))
    .map((h, i) => ({
      id: `leg_sup_${i}`,
      author_name: formatAccountName(h.actor || 'Infolinia'),
      author_role: h.type === 'SUPPLEMENTED' ? 'Uzupełnienie danych' : 'Prośba o dane',
      post_type: h.type === 'SUPPLEMENTED' ? 'COMMENT' : 'SYSTEM_STATUS',
      message: h.text,
      created_at: h.at
    }))

  return [...legacySupplements, ...posts].sort((a, b) =>
    String(a.created_at || '').localeCompare(String(b.created_at || ''))
  )
})

const fullLifecycleItems = computed(() => {
  const th = activeThread.value
  if (!th) return []

  if (Array.isArray(th.lifecycle) && th.lifecycle.length > 0) {
    const items = [...th.lifecycle]
    const liveOrd = liveLinkedOrder.value
    if (liveOrd?.technician && !items.some(x => x.stage === 'TECH_ASSIGNED')) {
      items.push({
        stage: 'TECH_ASSIGNED',
        phase: 'ORDER',
        title: `Przypisano serwisanta: ${liveOrd.technician}`,
        desc: `Status roboczy: ${liveOrd.status}`,
        at: th.last_activity_at || ''
      })
    }
    if (liveOrd?.plannedVisit && !items.some(x => x.stage === 'VISIT_SCHEDULED')) {
      items.push({
        stage: 'VISIT_SCHEDULED',
        phase: 'ORDER',
        title: `Wizyta w grafiku: ${liveOrd.plannedVisit}`,
        desc: liveOrd.technician ? `Serwisant: ${liveOrd.technician}` : '',
        at: ''
      })
    }
    return items
  }

  const fallback = [{
    stage: 'SUBMITTED',
    phase: 'ZGL',
    title: `Utworzono zgłoszenie #${th.zgl_number}`,
    desc: th.submitted_by ? `Zgłosił(a): ${formatAccountName(th.submitted_by)}` : 'Zarejestrowano w systemie',
    at: th.created_at
  }]
  ;(th.history || []).forEach(h => {
    if (h.type && h.type !== 'SUBMITTED') {
      fallback.push({
        stage: h.type,
        phase: h.type === 'APPROVED' ? 'ORDER' : 'ZGL',
        title: h.text || h.type,
        desc: h.actor ? `Wykonał(a): ${formatAccountName(h.actor)}` : '',
        at: h.at
      })
    }
  })
  return fallback
})

const lifecycleMacroSteps = computed(() => {
  const th = activeThread.value
  if (!th) return []
  const vs = String(th.verification_status || '').toUpperCase()
  const stages = new Set(fullLifecycleItems.value.map(i => i.stage))

  const routed = vs !== 'HOTLINE_TRIAGE' && vs !== 'HOTLINE_INFO_REQ'
  const hasOrder = Boolean(th.work_order_number)
  const hasFieldWork = hasOrder && (
    Boolean(liveLinkedOrder.value?.plannedVisit) ||
    stages.has('VISIT_SCHEDULED') ||
    stages.has('DIAGNOSIS') ||
    stages.has('PARTS_USED') ||
    Boolean(th.raw_diagnoza)
  )
  const isFinished = hotlineStore.isThreadClosed(th) ||
    stages.has('REPORT_PDF') ||
    stages.has('BILLED') ||
    stages.has('RESOLVED')

  const raw = [
    { key: 'S1', label: 'Zgłoszenie ZGL', reached: true },
    { key: 'S2', label: 'Weryfikacja', reached: routed },
    { key: 'S3', label: hasOrder ? `Zlecenie #${th.work_order_number}` : 'Zlecenie', reached: hasOrder },
    { key: 'S4', label: 'Wizyta i Serwis', reached: hasFieldWork },
    { key: 'S5', label: 'Raport / Finał', reached: isFinished }
  ]

  let lastIdx = 0
  raw.forEach((r, idx) => { if (r.reached) lastIdx = idx })
  return raw.map((r, idx) => ({
    ...r,
    done: isFinished ? true : idx < lastIdx,
    current: !isFinished && idx === lastIdx
  }))
})

const getLifecycleDotClass = (stage, isLast) => {
  const s = String(stage || '')
  if (s === 'REJECTED') return 'bg-rose-500'
  if (s.includes('INFO_REQ')) return 'bg-amber-500'
  if (s === 'APPROVED' || s === 'APPROVED_TO_ORDER' || s === 'REPORT_PDF' || s === 'BILLED' || s === 'RESOLVED' || s === 'RESOLVED_DEPT') {
    return 'bg-[var(--acc)]'
  }
  if (s === 'VISIT_SCHEDULED' || s === 'DIAGNOSIS' || s === 'PARTS_USED') return 'bg-sky-500'
  return isLast ? 'bg-[var(--acc)]' : 'bg-slate-400'
}

const adjacentThreads = computed(() => {
  if (!activeThread.value) return { prev: null, next: null }
  const idx = sortedThreads.value.findIndex(t => t.id === activeThread.value.id)
  return {
    prev: idx > 0 ? sortedThreads.value[idx - 1] : null,
    next: idx > -1 && idx < sortedThreads.value.length - 1 ? sortedThreads.value[idx + 1] : null
  }
})

const scrollToNewestPost = (smooth = false) => {
  if (!isDiscussionOpen.value) return
  nextTick(() => {
    requestAnimationFrame(() => {
      const box = postsScrollRef.value
      if (!box) return
      if (smooth && typeof box.scrollTo === 'function') {
        box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
      } else {
        box.scrollTop = box.scrollHeight
      }
    })
  })
}

const openThread = (th) => {
  if (!th) return
  mobileThreadTab.value = 'FORUM'
  isDiscussionOpen.value = true
  isDispatchDropdownOpen.value = false
  hotlineStore.activeThreadId = th.id
  hotlineStore.markThreadSeen(th)
  scrollToNewestPost(false)
}

const closeActiveThread = () => {
  isDispatchDropdownOpen.value = false
  hotlineStore.activeThreadId = ''
  hotlineStore.returnContext = null
}

const returnToOriginModule = () => {
  const ctx = hotlineStore.returnContext
  isDispatchDropdownOpen.value = false
  hotlineStore.activeThreadId = ''
  hotlineStore.returnContext = null
  if (ctx?.returnModule) ticketsStore.activeModule = ctx.returnModule
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: ctx?.fromView || 'tickets' }))
}

watch(
  () => [activeThread.value?.id, combinedForumPosts.value.length],
  ([tId]) => {
    if (activeThread.value) hotlineStore.markThreadSeen(activeThread.value)
    if (tId) scrollToNewestPost(false)
  },
  { immediate: true }
)

watch(isDiscussionOpen, (open) => {
  if (open) scrollToNewestPost(false)
})

watch(mobileThreadTab, (tab) => {
  if (tab === 'FORUM') scrollToNewestPost(false)
})

const jumpToServiceWorkOrder = (orderCode) => {
  if (!orderCode) return
  ticketsStore.requestTicketJump({
    ticketCode: orderCode,
    targetModule: 'ekoen',
    fromView: 'hotline'
  })
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

const jumpToMergedTarget = (th) => {
  const code = th.merged_into_code
  if (!code) return
  const targetThread = hotlineStore.threads.find(x =>
    String(x.zgl_number).toUpperCase() === code.toUpperCase() ||
    String(x.work_order_number).toUpperCase() === code.toUpperCase()
  )
  if (targetThread) openThread(targetThread)
  else jumpToServiceWorkOrder(code)
}

const appendChipToReply = (chip) => {
  replyText.value = replyText.value.trim() ? `${replyText.value.trim()} — ${chip}` : chip
}

const compressAttachment = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxW = 1280
        let w = img.width
        let h = img.height
        if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW }
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
        resolve({ name: file.name || `watek_${Date.now()}.jpg`, mimeType: 'image/jpeg', data: dataUrl, preview: dataUrl })
      }
      img.onerror = () => resolve({ name: file.name, mimeType: file.type, data: ev.target.result, preview: ev.target.result })
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })

const handleReplyFileSelect = async (e) => {
  const f = e.target.files?.[0]
  if (f && String(f.type).startsWith('image/')) {
    replyAttachment.value = await compressAttachment(f)
  }
  e.target.value = ''
}

const handleReplyPaste = async (e) => {
  const items = e.clipboardData?.items
  if (!items) return
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file' && items[i].type.startsWith('image/')) {
      const f = items[i].getAsFile()
      if (f) {
        replyAttachment.value = await compressAttachment(f)
        break
      }
    }
  }
}

const submitForumReply = async () => {
  if (!activeThread.value || (!replyText.value.trim() && !replyAttachment.value)) return
  const msg = replyText.value.trim()
  const att = replyAttachment.value
  replyText.value = ''
  replyAttachment.value = null
  isDiscussionOpen.value = true
  scrollToNewestPost(true)

  try {
    await hotlineStore.addPostOptimistic({
      threadId: activeThread.value.id,
      message: msg,
      attachment: att
    })
    scrollToNewestPost(true)
  } catch (err) {
    showToast(err?.message || 'Błąd zapisu wpisu.', 3200)
  }
}

const mergeModal = ref({ show: false, thread: null, search: '', targetCode: '', note: '' })
const resolveModal = ref({ show: false, thread: null, note: '' })

const openMergeModal = (th) => {
  mergeModal.value = { show: true, thread: th, search: th.qp || '', targetCode: '', note: '' }
}

const filteredMergeTargets = computed(() => {
  const srcId = mergeModal.value.thread?.id
  const q = mergeModal.value.search.trim().toLowerCase()
  return (hotlineStore.mergeCandidates || [])
    .filter(c => c.id !== srcId)
    .filter(c => !q || `${c.code} ${c.zgl_number} ${c.qp} ${c.client} ${c.title}`.toLowerCase().includes(q))
    .slice(0, 35)
})

const submitMergeModal = async () => {
  if (!mergeModal.value.thread || !mergeModal.value.targetCode || isMutatingAction.value) return
  isMutatingAction.value = true
  try {
    await hotlineStore.mergeThreadIntoAnother({
      sourceThreadId: mergeModal.value.thread.id,
      targetCodeOrId: mergeModal.value.targetCode,
      note: mergeModal.value.note.trim()
    })
    const tgt = mergeModal.value.targetCode
    mergeModal.value.show = false
    showToast(`Podpięto wątek pod sprawę #${tgt}!`)
  } catch (err) {
    showToast(err?.message || 'Błąd podpinania zgłoszenia.')
  } finally {
    isMutatingAction.value = false
  }
}

const canApproveIntoServiceOrder = (th) => {
  if (!th || th.work_order_number || hotlineStore.isThreadClosed(th)) return false
  if (String(th.target_department).toUpperCase() !== 'SERWIS') return false
  return authStore.isDev || (authStore.userDepartment === 'SERWIS' && authStore.can('tickets', 'verify'))
}

const approveThreadToServiceOrder = async (th) => {
  if (isMutatingAction.value) return
  isMutatingAction.value = true
  try {
    const res = await ticketsStore.reviewSubmission({
      ticketId: th.id,
      action: 'APPROVE',
      note: 'Zaakceptowano z poziomu wątku Infolinii'
    })
    const newCode = res?.ticketNumber || ticketsStore.computeNextStationTicketNumber(th.qp)
    th.work_order_number = newCode
    th.verification_status = 'APPROVED'
    th.lifecycle = [
      ...(th.lifecycle || []),
      {
        stage: 'APPROVED',
        phase: 'ORDER',
        title: `Utworzono Zlecenie Serwisowe #${newCode}`,
        desc: `Zaakceptował(a): ${mySignature.value.name}`,
        at: new Date().toISOString()
      }
    ]
    await hotlineStore.addPostOptimistic({
      threadId: th.id,
      message: `Zaakceptowano zgłoszenie do realizacji serwisowej — utworzono zlecenie #${newCode}.`
    })
    showToast(`Utworzono zlecenie serwisowe #${newCode}!`)
  } catch (err) {
    showToast(err?.message || 'Błąd tworzenia zlecenia.')
  } finally {
    isMutatingAction.value = false
  }
}

const canCloseDeptThread = (th) => {
  if (!th || hotlineStore.isThreadClosed(th) || th.work_order_number) return false
  if (authStore.isDev || canDispatch.value) return true
  return String(th.target_department).toUpperCase() === (authStore.userDepartment || '')
}

const openResolveModal = (th) => {
  resolveModal.value = { show: true, thread: th, note: '' }
}

const submitResolveModal = async () => {
  if (!resolveModal.value.thread || !resolveModal.value.note.trim() || isMutatingAction.value) return
  isMutatingAction.value = true
  try {
    await hotlineStore.resolveDepartmentThread({
      threadId: resolveModal.value.thread.id,
      note: resolveModal.value.note.trim()
    })
    resolveModal.value.show = false
    showToast('Zamknięto wątek jako obsłużony!')
  } catch (err) {
    showToast(err?.message || 'Błąd zamykania wątku.')
  } finally {
    isMutatingAction.value = false
  }
}

const openNewThreadModal = () => {
  showCreateModal.value = true
}

const handleCreatedNewHotlineTicket = (payload) => {
  const zglCode = ticketsStore.computeNextSubmissionNumber()
  payload.ticket_number = zglCode
  payload.ekoen_code = zglCode
  ticketsStore.saveTicketToBase(payload)
  showCreateModal.value = false

  const sig = mySignature.value
  const nowIso = new Date().toISOString()
  const optimisticThread = {
    id: payload.id || `tmp_${Date.now()}`,
    zgl_number: zglCode,
    ticket_number: zglCode,
    work_order_number: '',
    merged_into_code: '',
    qp: payload.qp_id || '',
    city: payload.city || '',
    street: payload.street || '',
    manufacturer: payload.manufacturer || '',
    client: payload.client || 'EKOEN',
    contact_person: payload.contact_person || '',
    contact_phone: payload.contact_phone || '',
    contact_email: payload.contact_email || '',
    evse: payload.evse || 'ALL',
    access_notes: payload.access_notes || '',
    category: payload.category || 'AWARIA',
    title: payload.title || 'Nowe zgłoszenie',
    description: payload.description || '',
    source_department: payload.source_department || sig.deptKey,
    target_department: payload.target_department || 'INFOLINIA',
    verification_status: payload.verification_status || 'HOTLINE_TRIAGE',
    status: payload.status || 'WERYFIKACJA_INFOLINIA',
    ticket_status: payload.ticket_status || 'Weryfikacja Koordynatora',
    submitted_by: sig.email,
    created_at: nowIso,
    last_activity_at: nowIso,
    history: [],
    lifecycle: [
      { stage: 'SUBMITTED', phase: 'ZGL', title: `Utworzono zgłoszenie #${zglCode}`, desc: `Zgłosił(a): ${sig.name}`, at: nowIso }
    ],
    posts: []
  }

  hotlineStore.threads.unshift(optimisticThread)
  openThread(optimisticThread)
  showToast(`Utworzono wątek zgłoszenia #${zglCode}!`)
  setTimeout(() => hotlineStore.fetchForumData(true), 2200)
}

const buildEosUrl = (qp) => {
  if (!qp || !/^QP-\d+/i.test(qp)) return ''
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(qp)}`
}

const getInitials = (nameStr) => {
  const parts = String(nameStr || 'U').trim().split(/\s+/)
  return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : String(nameStr || 'U').slice(0, 2).toUpperCase()
}

const formatFullStamp = (raw) => {
  if (!raw) return '-'
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16).replace('T', ' ')
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const handleKeydown = (e) => {
  if (e.key === 'Escape' && isDispatchDropdownOpen.value) {
    isDispatchDropdownOpen.value = false
  }
}

const handleHotlineMobileBack = (e) => {
  if (e.defaultPrevented) return
  if (isDispatchDropdownOpen.value) { e.preventDefault(); isDispatchDropdownOpen.value = false; return }
  if (lightboxSrc.value) { e.preventDefault(); lightboxSrc.value = ''; return }
  if (showTabModal.value) { e.preventDefault(); showTabModal.value = false; return }
  if (mergeModal.value.show) { e.preventDefault(); mergeModal.value.show = false; return }
  if (resolveModal.value.show) { e.preventDefault(); resolveModal.value.show = false; return }
  if (showCreateModal.value) { e.preventDefault(); showCreateModal.value = false; return }
  if (hotlineStore.activeThreadId) {
    e.preventDefault()
    if (hotlineStore.returnContext) returnToOriginModule()
    else closeActiveThread()
  }
}

let pollTimer = null

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleHotlineMobileBack)
  hotlineStore.loadTabsConfiguration()
  if (!techniciansStore.technicians?.length) techniciansStore.fetchTechniciansData?.(true)
  if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData?.(true)
  hotlineStore.fetchForumData(hotlineStore.threads.length > 0)

  pollTimer = setInterval(() => {
    if (!isDispatchDropdownOpen.value && !mergeModal.value.show && !showCreateModal.value && !showTabModal.value) {
      hotlineStore.fetchForumData(true)
    }
  }, 45000)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleHotlineMobileBack)
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
.hotline-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.hotline-scrollbar::-webkit-scrollbar-track { background: transparent; }
.hotline-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.hotline-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>