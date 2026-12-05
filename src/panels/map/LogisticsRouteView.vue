<template>
  <div
    :style="accentCssVars"
    class="absolute inset-0 flex z-0 overflow-hidden animate-fadeIn font-sans transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-slate-50 text-slate-800',
      effectWrapperClass
    ]"
  >
    <!-- ================================================================ -->
    <!-- LEWA STRONA: MAPA GOOGLE + WARSTWA BACKLOGU                      -->
    <!-- ================================================================ -->
    <div class="flex-1 h-full relative min-w-0" :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-200'">
      <div ref="googleMapRef" class="absolute inset-0 w-full h-full"></div>

      <!-- Ekran ładowania mapy -->
      <div
        v-if="isMapLoading"
        class="absolute inset-0 z-10 flex flex-col items-center justify-center"
        :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50'"
      >
        <div class="animate-spin rounded-full h-11 w-11 border-b-4 border-[var(--acc)] mb-3.5"></div>
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Inicjalizacja silnika tras Google...</p>
      </div>

      <!-- PASEK BACKLOGU ZGŁOSZEŃ NA MAPIE (kompaktowy na telefonie) -->
      <div
        v-if="!isMapLoading"
        :style="{ top: `${backlogBarTopPx}px` }"
        class="absolute left-3 sm:left-6 z-20 flex items-center gap-1.5 sm:gap-2 flex-wrap max-w-[calc(100%-1.5rem)] lg:max-w-[calc(100%-452px)] xl:max-w-[calc(100%-476px)] transition-all duration-200 ease-out"
      >
        <button
          type="button"
          @click="toggleBacklogLayer"
          class="route-card h-8 sm:h-9 px-2.5 sm:px-3.5 rounded-xl border shadow-md backdrop-blur-md text-[10px] sm:text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 sm:gap-2 transition-all cursor-pointer"
          :class="showBacklogPins
            ? 'bg-slate-900/95 text-white border-slate-700'
            : (isDark ? 'bg-slate-900/85 text-slate-300 border-slate-700 hover:bg-slate-800' : 'bg-white/95 text-slate-600 border-slate-200 hover:bg-white')"
        >
          <span class="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shrink-0" :class="showBacklogPins ? 'bg-red-500 animate-pulse' : 'bg-slate-400'"></span>
          <span class="sm:hidden">Backlog ({{ filteredBacklogItems.length }})</span>
          <span class="hidden sm:inline">Backlog na mapie ({{ filteredBacklogItems.length }})</span>
        </button>

        <button
          v-if="showBacklogPins && effectiveSelectedTechId"
          type="button"
          @click="backlogOnlySelectedTech = !backlogOnlySelectedTech"
          class="route-card h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl border shadow-md backdrop-blur-md text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
          :class="backlogOnlySelectedTech
            ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
            : (isDark ? 'bg-slate-900/90 text-slate-300 border-slate-700 hover:bg-slate-800' : 'bg-white/95 text-slate-600 border-slate-200 hover:bg-white')"
          title="Pokaż tylko zgłoszenia przypisane do wybranego technika"
        >
          {{ backlogOnlySelectedTech ? 'Tylko technik' : 'Wszyscy' }}
        </button>

        <!-- Szybka wyszukiwarka Backlogu -->
        <div v-if="showBacklogPins" class="relative flex-1 min-w-[140px] sm:flex-initial" @click.stop>
          <input
            v-model="backlogSearchQuery"
            @focus="showBacklogDropdown = true"
            @input="showBacklogDropdown = true"
            type="search"
            inputmode="search"
            placeholder="Szukaj w backlogu..."
            class="h-8 sm:h-9 w-full sm:w-64 px-3 pr-7 rounded-xl border backdrop-blur-md shadow-md text-xs font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
            :class="isDark
              ? 'border-slate-700 bg-slate-900/95 text-slate-100 focus:bg-slate-900'
              : 'border-slate-200 bg-white/95 text-slate-700 focus:bg-white'"
          />
          <button
            v-if="backlogSearchQuery"
            type="button"
            @click="backlogSearchQuery = ''"
            class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 text-xs font-black cursor-pointer"
          >✕</button>

          <div
            v-if="showBacklogDropdown && searchedBacklogDropdown.length > 0"
            class="absolute right-0 sm:right-auto sm:left-0 top-full mt-1.5 w-[min(20rem,calc(100vw-1.5rem))] sm:w-80 max-h-64 overflow-y-auto route-custom-scrollbar border rounded-2xl shadow-2xl z-30 divide-y"
            :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-200'"
          >
            <div
              v-for="(bItem, bIdx) in searchedBacklogDropdown"
              :key="bItem.stopKey"
              @click="selectBacklogFromSearch(bItem)"
              class="p-2.5 hover:bg-[var(--acc-soft)] cursor-pointer flex items-start justify-between gap-2 transition-colors"
              :class="isDark ? (bIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (bIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[11px] font-black font-mono text-[var(--acc)]">{{ bItem.qpLabel }}</span>
                  <span v-if="bItem.ticketCodeLabel" class="text-[10px] font-mono font-bold text-slate-400">#{{ bItem.ticketCodeLabel }}</span>
                  <span
                    v-if="bItem.lat === null"
                    class="text-[8.5px] font-black uppercase px-1.5 py-0.2 rounded border"
                    :class="isDark ? 'bg-violet-500/20 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'"
                  >
                    Adres zlecenia
                  </span>
                </div>
                <div class="text-[10.5px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  {{ bItem.displayAddress }}
                </div>
              </div>
              <span class="w-2.5 h-2.5 rounded-full shrink-0 mt-1" :style="{ backgroundColor: bItem.pinColor }"></span>
            </div>
          </div>
        </div>
      </div>

      <!-- KARTA WYBRANEGO ZGŁOSZENIA Z BACKLOGU (dokowana na dole na mobile, pod paskiem na PC) -->
      <div
        v-if="selectedBacklogItem"
        :style="!isBelowLg ? { top: `${backlogBarTopPx + 48}px` } : {}"
        class="route-card absolute inset-x-3 bottom-3 lg:bottom-auto lg:right-auto lg:left-6 z-[85] lg:z-30 lg:w-[360px] backdrop-blur-xl rounded-2xl border shadow-2xl p-3.5 sm:p-4 space-y-2.5 sm:space-y-3 animate-fadeIn transition-all duration-200 ease-out"
        :class="isDark ? 'bg-slate-900/98 border-slate-700 text-slate-100' : 'bg-white/98 border-slate-200 text-slate-800'"
        @click.stop
      >
        <div class="flex items-start justify-between gap-2 border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-xs font-black font-mono text-[var(--acc)] bg-[var(--acc-soft)] px-2 py-0.5 rounded-md border border-[var(--acc-border)]">
                {{ selectedBacklogItem.qpLabel }}
              </span>
              <span v-if="selectedBacklogItem.ticketCodeLabel" class="text-[11px] font-mono font-bold text-slate-400">
                #{{ selectedBacklogItem.ticketCodeLabel }}
              </span>
              <span
                class="text-[9px] font-black uppercase px-2 py-0.5 rounded-md text-white"
                :style="{ backgroundColor: selectedBacklogItem.pinColor }"
              >
                {{ selectedBacklogItem.statusBadge }}
              </span>
            </div>
            <div class="text-[11.5px] font-bold mt-1 leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
              {{ selectedBacklogItem.displayAddress }}
            </div>
          </div>
          <button
            type="button"
            @click="selectedBacklogItem = null"
            class="p-1.5 rounded-lg text-slate-400 hover:text-red-500 cursor-pointer shrink-0 transition-colors"
          >✕</button>
        </div>

        <div
          class="text-[11px] border rounded-xl p-2.5 max-h-20 overflow-y-auto route-custom-scrollbar leading-relaxed"
          :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200/80 text-slate-600'"
        >
          {{ selectedBacklogItem.issueDescription }}
        </div>

        <div class="flex items-center justify-between gap-2 text-[10.5px] font-bold text-slate-400">
          <span>Dzień w trasie:</span>
          <input
            type="date"
            v-model="adHocTargetDate"
            class="h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-800'"
          />
        </div>

        <div class="flex gap-2 pt-0.5">
          <button
            type="button"
            @click="addBacklogItemToRoute(selectedBacklogItem, false)"
            class="flex-1 py-2 px-3 rounded-xl text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
            :class="isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700' : 'bg-slate-900 hover:bg-slate-800 text-white'"
          >
            + Symuluj w trasie
          </button>
          <button
            v-if="effectiveSelectedTechId"
            type="button"
            @click="addBacklogItemToRoute(selectedBacklogItem, true)"
            class="py-2 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs"
            title="Dodaj do trasy i od razu zapisz wizytę w Harmonogramie"
          >
            + Do grafiku
          </button>
        </div>
      </div>

      <!-- DOLNY PRZEŁĄCZNIK WIDOKU DNI NA MAPIE (na mobile widoczny gdy arkusz zwinięty) -->
      <div
        v-if="plannerMode === 'WEEK' && weekSchedule.length > 0"
        class="route-card absolute bottom-3.5 sm:bottom-6 left-3 sm:left-6 z-10 backdrop-blur-md p-1.5 sm:p-2 rounded-2xl border shadow-xl items-center gap-1.5 overflow-x-auto no-scrollbar max-w-[calc(100%-11rem)] lg:max-w-[calc(100%-460px)] transition-all duration-200 ease-out"
        :class="[
          !isPanelCollapsed ? 'hidden lg:flex' : 'flex',
          isDark ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-slate-200'
        ]"
      >
        <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2 shrink-0 hidden sm:inline">Widok trasy:</span>

        <button
          @click="setActiveDayTab('ALL')"
          class="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-extrabold transition-all border cursor-pointer shrink-0"
          :class="activeDayTab === 'ALL'
            ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-sm'
            : (isDark ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50')"
        >
          Wszystkie
        </button>

        <button
          v-for="(day, dIdx) in weekSchedule"
          :key="dIdx"
          @click="setActiveDayTab(dIdx)"
          class="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold transition-all border cursor-pointer shrink-0"
          :class="activeDayTab === dIdx
            ? (isDark ? 'bg-white text-slate-900 border-white shadow-sm' : 'bg-slate-900 text-white border-slate-900 shadow-sm')
            : (isDark ? 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50')"
        >
          <span class="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full shadow-2xs" :style="{ backgroundColor: day.color }"></span>
          <span>{{ day.dateName }}</span>
          <span
            class="text-[10px] px-1.5 py-0.2 rounded-full font-black"
            :class="activeDayTab === dIdx
              ? (isDark ? 'bg-slate-900/15 text-slate-900' : 'bg-white/20 text-white')
              : (isDark ? 'bg-slate-900 text-slate-300' : 'bg-slate-100 text-slate-600')"
          >
            {{ day.taskCount }}
          </span>
        </button>
      </div>

      <!-- Przycisk przywrócenia panelu Planera (na dole pod kciukiem na mobile, w prawym górnym rogu na PC) -->
      <button
        v-if="isPanelCollapsed"
        type="button"
        @click="isPanelCollapsed = false"
        class="route-card absolute bottom-3.5 lg:bottom-auto lg:top-6 right-3 sm:right-6 z-30 h-10 lg:h-[42px] px-3.5 sm:px-4 rounded-2xl lg:rounded-xl backdrop-blur-xl border shadow-xl text-[11px] sm:text-xs font-black uppercase tracking-wider hover:border-[var(--acc)] hover:text-[var(--acc)] flex items-center gap-2 active:scale-95 cursor-pointer transition-all"
        :class="isDark ? 'bg-slate-900/96 border-slate-700 text-slate-100' : 'bg-white/96 border-slate-200 text-slate-800'"
      >
        <svg class="w-4 h-4 text-[var(--acc)] -rotate-90 lg:rotate-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        <span>Planer ({{ totalActiveStopsCount }})</span>
      </button>
    </div>

    <!-- ================================================================ -->
    <!-- PRAWA STRONA / MOBILNY BOTTOM SHEET: PLANER TRAS EKOEN           -->
    <!-- ================================================================ -->
    <div
      v-show="!isPanelCollapsed"
      class="absolute inset-x-0 bottom-0 top-auto sm:max-w-xl sm:mx-auto lg:mx-0 lg:max-w-none lg:static lg:w-[420px] xl:w-[440px] lg:h-full rounded-t-3xl lg:rounded-none border-t lg:border-t-0 lg:border-l flex flex-col shrink-0 overflow-hidden transition-all duration-300 ease-out"
      :class="[
        isMobileSheetExpanded ? 'max-h-[86dvh] z-[75]' : 'max-h-[50dvh] z-30',
        'lg:max-h-none lg:z-30',
        isDark
          ? 'bg-slate-900/98 border-slate-800 text-slate-100 shadow-[0_-16px_40px_rgba(0,0,0,0.5)] lg:shadow-[-10px_0_30px_rgba(0,0,0,0.45)]'
          : 'bg-white/98 border-slate-200 text-slate-800 shadow-[0_-16px_40px_rgba(0,0,0,0.14)] lg:shadow-[-10px_0_30px_rgba(0,0,0,0.06)]'
      ]"
    >
      <!-- Uchwyt mobilnego arkusza (dotknij = powiększ/zmniejsz, przeciągnij w dół = zwiń) -->
      <div
        class="lg:hidden pt-2 pb-1 flex flex-col items-center justify-center shrink-0 cursor-pointer touch-none"
        @click="isMobileSheetExpanded = !isMobileSheetExpanded"
        @touchstart.passive="onPlannerSheetTouchStart"
        @touchend.passive="onPlannerSheetTouchEnd"
      >
        <div class="w-11 h-1.5 rounded-full transition-colors" :class="isDark ? 'bg-slate-700' : 'bg-slate-300'"></div>
      </div>

      <!-- Nagłówek Panelu + Tryby -->
      <div
        class="px-3.5 py-2.5 lg:p-4 border-b shrink-0"
        :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-100 bg-slate-50/70'"
      >
        <div
          class="flex items-center justify-between gap-2"
          :class="(isMobileOptionsOpen || !isBelowLg) ? 'mb-2.5 lg:mb-3' : ''"
          @touchstart.passive="onPlannerSheetTouchStart"
          @touchend.passive="onPlannerSheetTouchEnd"
        >
          <div class="flex items-center gap-2.5 lg:gap-3 min-w-0">
            <div class="w-8 h-8 lg:w-10 lg:h-10 rounded-xl bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] flex items-center justify-center shadow-2xs shrink-0">
              <svg class="w-4 h-4 lg:w-5 lg:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/><circle cx="6" cy="19" r="3"/></svg>
            </div>
            <div class="min-w-0">
              <h2 class="text-xs lg:text-sm font-black uppercase tracking-tight truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                Planer Tras
              </h2>
              <p class="hidden sm:block text-[10px] font-bold text-slate-400 truncate">Optymalizacja Google Routes</p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <!-- Przełącznik opcji AI na mobile -->
            <button
              type="button"
              @click="isMobileOptionsOpen = !isMobileOptionsOpen"
              class="lg:hidden h-8 px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors"
              :class="isMobileOptionsOpen
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span>⚙ Opcje AI</span>
            </button>

            <span
              v-if="effectivePeriodLabel"
              class="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider max-w-[165px] truncate"
              :title="effectivePeriodLabel"
            >
              {{ effectivePeriodLabel.split('—')[1]?.trim() || effectivePeriodLabel }}
            </span>

            <button
              type="button"
              @click="isMobileSheetExpanded = !isMobileSheetExpanded"
              class="lg:hidden w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
              :title="isMobileSheetExpanded ? 'Zmniejsz do połowy ekranu' : 'Rozwiń na pełny ekran'"
            >
              <svg class="w-4 h-4 transition-transform" :class="isMobileSheetExpanded ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>
            </button>

            <button
              type="button"
              @click="isPanelCollapsed = true"
              class="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
              :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-100'"
              title="Zwiń panel planera"
            >
              <svg class="w-4 h-4 rotate-90 lg:rotate-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>

        <!-- Opcje trasy: Silnik AI, Czas pracy, Noclegi oraz Powrót do bazy -->
        <div
          v-show="isMobileOptionsOpen || !isBelowLg"
          class="pt-2.5 border-t flex flex-col gap-2"
          :class="isDark ? 'border-slate-800' : 'border-slate-200/70'"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tryb planowania:</span>
            <div
              class="flex p-0.5 rounded-lg border"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/80 border-slate-200'"
            >
              <button
                type="button"
                @click="setOptimizationMode('AI_TOUR')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer flex items-center gap-1"
                :class="optimizationMode === 'AI_TOUR'
                  ? 'bg-[var(--acc)] text-white shadow-2xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                title="Zbiera wszystkie zlecenia z okresu, układa globalnie najkrótszą pętlę, dzieli na dni pracy i dobiera noclegi"
              >
                <span>✦ AI Auto-Plan</span>
              </button>
              <button
                type="button"
                @click="setOptimizationMode('BY_DAY')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="optimizationMode === 'BY_DAY'
                  ? (isDark ? 'bg-slate-700 text-white shadow-2xs' : 'bg-slate-800 text-white shadow-2xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                title="Zachowuje sztywne przypisanie dni z kalendarza i optymalizuje kolejność tylko wewnątrz danego dnia"
              >
                Wg dni z grafiku
              </button>
            </div>
          </div>

          <!-- Parametry budżetu czasu pracy w trybie AI Auto-Plan -->
          <div
            v-if="optimizationMode === 'AI_TOUR'"
            class="grid grid-cols-2 gap-2 p-2 rounded-xl border"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <div class="flex items-center justify-between gap-1">
              <span class="text-[9.5px] font-black uppercase text-slate-400">Serwis/stacja:</span>
              <select
                v-model.number="serviceHoursPerStop"
                @change="onAiParamsChange"
                class="h-6 px-1.5 rounded-md border text-[10.5px] font-black outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-700'"
              >
                <option :value="1">1.0 h</option>
                <option :value="1.5">1.5 h</option>
                <option :value="2">2.0 h</option>
                <option :value="3">3.0 h</option>
                <option :value="4">4.0 h</option>
              </select>
            </div>

            <div class="flex items-center justify-between gap-1">
              <span class="text-[9.5px] font-black uppercase text-slate-400">Limit dnia:</span>
              <select
                v-model.number="maxDailyHours"
                @change="onAiParamsChange"
                class="h-6 px-1.5 rounded-md border text-[10.5px] font-black outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-700'"
              >
                <option :value="8">8 h</option>
                <option :value="9">9 h</option>
                <option :value="10">10 h</option>
                <option :value="11">11 h</option>
                <option :value="12">12 h</option>
              </select>
            </div>
          </div>

          <div v-if="plannerMode === 'WEEK'" class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Polityka noclegowa:</span>
            <div
              class="flex p-0.5 rounded-lg border"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/80 border-slate-200'"
            >
              <button
                type="button"
                @click="setAccommodationPolicy('SMART_HOTEL')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="accommodationPolicy === 'SMART_HOTEL'
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                title="Rekomenduj nocleg, gdy powrót do bazy jest nieopłacalny"
              >
                Smart Hotel
              </button>
              <button
                type="button"
                @click="setAccommodationPolicy('HOME_ONLY')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="accommodationPolicy === 'HOME_ONLY'
                  ? (isDark ? 'bg-slate-700 text-white shadow-2xs' : 'bg-slate-800 text-white shadow-2xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                title="Każdy dzień zaczyna się i kończy w bazie domowej"
              >
                Baza domowa
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Powrót do bazy:</span>
            <div
              class="flex p-0.5 rounded-lg border"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/80 border-slate-200'"
            >
              <button
                type="button"
                @click="setReturnToBase(true)"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="includeReturnToBase
                  ? 'bg-[var(--acc)] text-white shadow-2xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                Wlicz powrót
              </button>
              <button
                type="button"
                @click="setReturnToBase(false)"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="!includeReturnToBase
                  ? (isDark ? 'bg-slate-700 text-white shadow-2xs' : 'bg-slate-800 text-white shadow-2xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                Tylko dojazd
              </button>
            </div>
          </div>
        </div>

        <!-- Komunikat informacyjny / błąd -->
        <div
          v-if="errorMessage"
          class="mt-3 p-2.5 border rounded-xl flex gap-2 items-start text-[11px] font-bold"
          :class="isDark ? 'border-rose-500/35 bg-rose-500/15 text-rose-300' : 'border-rose-200 bg-rose-50 text-rose-700'"
        >
          <svg class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{{ errorMessage }}</span>
        </div>

        <!-- KARTA REKOMENDACJI AI + ZAPIS NOWEGO PODZIAŁU DNI W HARMONOGRAMIE -->
        <div
          v-if="optimizationMode === 'AI_TOUR' && weekSchedule.length > 0 && aiPlanMeta"
          class="route-card mt-2.5 p-3 bg-[var(--acc-soft)] border border-[var(--acc-border)] rounded-xl space-y-2"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="text-[10.5px] font-bold leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              <span class="font-black text-[var(--acc)] uppercase tracking-wider">✦ Plan AI: {{ weekSchedule.length }} {{ weekSchedule.length === 1 ? 'dzień' : 'dni' }}</span>
              <span v-if="totalHotelsSuggested > 0" class="ml-1 text-amber-500 font-black">• {{ totalHotelsSuggested }} {{ totalHotelsSuggested === 1 ? 'nocleg' : 'noclegi' }}</span>
              <div class="text-[10px] font-semibold mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                <template v-if="aiPlanMeta.kmSavedVsOriginal > 20">
                  Zaoszczędzono <strong>~{{ aiPlanMeta.kmSavedVsOriginal }} km</strong> względem pierwotnych dat z grafiku.
                </template>
                <template v-else-if="estimatedKmSaved > 0">
                  Noclegi w trasie oszczędzają <strong>~{{ estimatedKmSaved }} km</strong> pustych powrotów.
                </template>
                <template v-else>
                  Optymalna pętla podzielona wg limitu {{ maxDailyHours }}h/dzień.
                </template>
              </div>
            </div>
          </div>

          <button
            v-if="effectiveSelectedTechId && (aiPlanMeta.movedCount > 0 || unsavedAdHocCount > 0 || aiAppliedFlash)"
            type="button"
            :disabled="isApplyingAiPlan"
            @click="applyAiPlanToSchedule"
            class="w-full py-2 px-3 rounded-lg text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs disabled:opacity-50"
            :class="aiAppliedFlash ? 'bg-emerald-600' : 'bg-[var(--acc)] hover:brightness-95'"
          >
            <template v-if="aiAppliedFlash">✓ Zapisano nowy podział dni i godzin w Harmonogramie!</template>
            <template v-else-if="isApplyingAiPlan">Zapisywanie planu w Harmonogramie...</template>
            <template v-else>Zapisz plan AI w Harmonogramie ({{ aiPlanMeta.movedCount + unsavedAdHocCount }} zmian)</template>
          </button>
        </div>

        <!-- Informacja o oszczędności z noclegu -->
        <div
          v-else-if="plannerMode === 'WEEK' && accommodationPolicy === 'SMART_HOTEL' && totalHotelsSuggested > 0"
          class="mt-2.5 p-2.5 border rounded-xl flex items-center justify-between"
          :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'"
        >
          <div class="text-[10.5px] font-bold">
            Rekomendowany <span class="font-black text-amber-500">{{ totalHotelsSuggested }} nocleg w trasie</span>
            <span class="text-[9.5px] opacity-85 font-semibold block">Oszczędność ~{{ estimatedKmSaved }} km pustych powrotów do bazy.</span>
          </div>
        </div>
      </div>

      <!-- Pasek KPI Trasy + Kopiowanie rozpiski dla technika -->
      <div
        v-if="currentStats.distance"
        class="px-4 py-3 border-b shrink-0 space-y-2"
        :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
      >
        <div class="grid grid-cols-3 gap-2">
          <div class="p-2.5 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'">
            <div class="text-[9px] font-black text-slate-400 uppercase tracking-wider">Dystans</div>
            <div class="text-sm font-black font-mono mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ currentStats.distance }}</div>
          </div>
          <div class="p-2.5 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'">
            <div class="text-[9px] font-black text-slate-400 uppercase tracking-wider">Czas jazdy</div>
            <div class="text-sm font-black font-mono mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ currentStats.duration }}</div>
          </div>
          <div class="p-2.5 rounded-xl bg-[var(--acc-soft)] border border-[var(--acc-border)]">
            <div class="text-[9px] font-black text-[var(--acc)] uppercase tracking-wider">Przystanki</div>
            <div class="text-sm font-black font-mono text-[var(--acc)] mt-0.5">{{ currentStats.stopsCount }} stacji</div>
          </div>
        </div>

        <button
          type="button"
          @click="copyItineraryToClipboard"
          class="w-full py-1.5 px-3 rounded-xl border text-[10.5px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-600'"
        >
          <span>{{ copySuccessFlash ? '✓ Skopiowano rozpiskę trasy do schowka!' : 'Kopiuj rozpiskę trasy i linki dla serwisanta' }}</span>
        </button>
      </div>

      <!-- Zakładki Dni w Prawym Panelu -->
      <div
        v-if="plannerMode === 'WEEK' && weekSchedule.length > 0"
        class="flex border-b px-3 overflow-x-auto shrink-0 no-scrollbar"
        :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'"
      >
        <button
          @click="setActiveDayTab('ALL')"
          class="px-3 py-2 text-xs font-extrabold border-b-2 whitespace-nowrap transition-colors cursor-pointer"
          :class="activeDayTab === 'ALL' ? 'border-[var(--acc)] text-[var(--acc)]' : 'border-transparent text-slate-400 hover:text-slate-200'"
        >
          Wszystkie
        </button>
        <button
          v-for="(day, dIdx) in weekSchedule"
          :key="dIdx"
          @click="setActiveDayTab(dIdx)"
          class="px-3 py-2 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer"
          :class="activeDayTab === dIdx
            ? 'border-[var(--acc)] text-[var(--acc)]'
            : (isDark ? 'border-transparent text-slate-400 hover:text-slate-200' : 'border-transparent text-slate-500 hover:text-slate-800')"
        >
          <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: day.color }"></span>
          <span>{{ day.dateName }}</span>
          <span
            class="text-[10px] px-1.5 py-0.2 rounded-full font-black"
            :class="isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'"
          >
            {{ day.taskCount }}
          </span>
        </button>
      </div>

      <!-- PASEK SYMULACJI / POMINIĘTYCH WIZYT -->
      <div
        v-if="excludedStopKeys.length > 0 || adHocStops.length > 0"
        class="px-4 py-2 border-b flex items-center justify-between gap-2 text-[10px] font-bold shrink-0 flex-wrap"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
      >
        <div class="flex items-center gap-2">
          <span v-if="adHocStops.length > 0" class="text-[var(--acc)] font-black">
            +{{ adHocStops.length }} z Backlogu
          </span>
          <span v-if="excludedStopKeys.length > 0" class="text-rose-500 font-black">
            Pominięto: {{ excludedStopKeys.length }}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            v-if="unsavedAdHocCount > 0 && effectiveSelectedTechId"
            type="button"
            @click="saveAllAdHocStopsToSchedule"
            class="px-2 py-0.5 rounded bg-[var(--acc)] text-white font-black uppercase cursor-pointer"
          >
            Zapisz wszystkie ({{ unsavedAdHocCount }})
          </button>
          <button
            v-if="excludedStopKeys.length > 0"
            type="button"
            @click="restoreExcludedStops"
            class="px-2 py-0.5 rounded border hover:border-[var(--acc)] font-black uppercase cursor-pointer"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-700'"
          >
            Przywróć
          </button>
          <button
            v-if="adHocStops.length > 0"
            type="button"
            @click="clearAdHocStops"
            class="px-2 py-0.5 rounded border hover:border-rose-400 text-rose-500 font-black uppercase cursor-pointer"
            :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'"
          >
            Wyczyść
          </button>
        </div>
      </div>

      <!-- Lista Kroków i Wskazówek -->
      <div
        class="flex-1 overflow-y-auto route-custom-scrollbar p-4 relative"
        :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
      >
        <div v-if="weekSchedule.length === 0 && !isCalculating" class="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
          <svg class="w-12 h-12 text-slate-400 opacity-50 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>
          <p class="text-xs font-black text-slate-400 uppercase tracking-widest">
            {{ effectiveSelectedTechId ? 'Brak wizyt w wybranym tygodniu' : 'Wybierz technika lub przystanek' }}
          </p>
          <p class="text-[11px] font-semibold text-slate-400 mt-1 max-w-xs leading-relaxed">
            <template v-if="effectiveSelectedTechId">
              W wybranym okresie (<strong :class="isDark ? 'text-slate-200' : 'text-slate-600'">{{ effectivePeriodLabel }}</strong>) serwisant nie ma jeszcze wpisanych wizyt w Harmonogramie.
            </template>
            <template v-else>
              Wybierz serwisanta z górnego paska lub kliknij zgłoszenie z Backlogu na mapie, aby zasymulować trasę.
            </template>
          </p>

          <button
            v-if="effectiveSelectedTechId && suggestedArchiveWeek"
            type="button"
            @click="$emit('select-week', suggestedArchiveWeek)"
            class="mt-4 px-4 py-2 rounded-xl border hover:border-[var(--acc)] text-xs font-black text-[var(--acc)] shadow-2xs transition-all cursor-pointer"
            :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
          >
            Otwórz {{ suggestedArchiveWeek.weekTitle }} ({{ suggestedArchiveWeek.visitCount }} wiz.) →
          </button>
        </div>

        <div v-else-if="isCalculating" class="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
          <div class="animate-spin rounded-full h-9 w-9 border-b-2 border-[var(--acc)] mb-2.5"></div>
          <p class="text-xs font-black text-slate-400 uppercase tracking-widest">Optymalizacja kolejności trasy...</p>
        </div>

        <!-- LISTA ETAPÓW DNIA ZE WZMOCNIONĄ ZEBRĄ -->
        <div v-else class="flex flex-col gap-6">
          <div v-for="(daySection, sIdx) in displayedDaySections" :key="sIdx" class="flex flex-col gap-3 relative">
            <div
              class="flex items-center justify-between gap-2 pb-1.5 border-b flex-wrap"
              :class="isDark ? 'border-slate-800' : 'border-slate-200/80'"
            >
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full" :style="{ backgroundColor: daySection.color }"></span>
                <span class="text-xs font-black uppercase tracking-wider" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ daySection.dateName }} ({{ daySection.date }})
                </span>
                <button
                  v-if="daySection.isManualOrder"
                  type="button"
                  @click="resetDayManualOrder(daySection.date)"
                  class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider cursor-pointer transition-colors border"
                  :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/35 hover:bg-amber-500/30' : 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-200'"
                  title="Przywróć automatyczną optymalizację kolejności Google"
                >
                  Ręczna • Auto ↻
                </button>
              </div>
              <span class="text-[10.5px] font-mono font-bold text-slate-400">{{ daySection.dayStatsText }}</span>
            </div>

            <!-- Oś czasu przystanków -->
            <div class="relative flex flex-col gap-3">
              <div class="absolute left-3.5 top-5 bottom-5 w-0.5 z-0" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>

              <div v-for="(step, idx) in daySection.steps" :key="idx" class="relative z-10 flex gap-3 items-start group">
                <!-- Marker zsynchronizowany kolorystycznie z pinezką na mapie -->
                <button
                  type="button"
                  @click="focusStep(step)"
                  class="w-7 h-7 shrink-0 rounded-full flex items-center justify-center font-black text-[11px] shadow-xs border-2 transition-transform active:scale-90 cursor-pointer"
                  :class="step.isStartPoint
                    ? (step.isHotelStart ? 'bg-amber-500 border-amber-600 text-white' : 'bg-[var(--acc)] border-[var(--acc)] text-white')
                    : (step.isReturnPoint
                      ? (isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-800 border-slate-900 text-white')
                      : (isDark ? 'bg-slate-900' : 'bg-white'))"
                  :style="(!step.isStartPoint && !step.isReturnPoint) ? { borderColor: daySection.color, color: daySection.color } : {}"
                >
                  {{ step.isStartPoint ? 'S' : (step.isReturnPoint ? 'B' : step.stopNumber) }}
                </button>

                <!-- Karta Kroku ze wzmocnioną zebrą -->
                <div
                  class="route-card flex-1 border rounded-2xl p-3 shadow-2xs hover:border-[var(--acc)] transition-all cursor-pointer min-w-0"
                  :class="getStepCardZebraClass(step, idx)"
                  @click="focusStep(step)"
                >
                  <!-- 1. Punkt Startowy -->
                  <template v-if="step.isStartPoint">
                    <div class="flex items-center justify-between mb-1">
                      <span
                        class="text-[9.5px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wider"
                        :class="step.isHotelStart
                          ? (isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800')
                          : 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'"
                      >
                        {{ step.isHotelStart ? 'Wyjazd po noclegu' : 'Start trasy' }}
                      </span>
                    </div>
                    <div class="text-xs font-bold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ step.label }}</div>
                  </template>

                  <!-- 2. Punkt Powrotu do Bazy -->
                  <template v-else-if="step.isReturnPoint">
                    <div class="flex items-center justify-between mb-1 gap-2">
                      <span
                        class="text-[9.5px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wider"
                        :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200'"
                      >
                        Powrót do bazy
                      </span>
                      <span
                        class="text-[9.5px] font-mono font-black px-2 py-0.5 rounded-md border"
                        :class="isDark ? 'bg-[#0b1120] text-slate-300 border-slate-700' : 'bg-white text-slate-600 border-slate-200'"
                      >
                        {{ step.legDistanceText }} • {{ step.legDuration }}
                      </span>
                    </div>
                    <div class="text-xs font-bold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ step.label }}</div>
                    <div v-if="step.googleMapsUrl" class="mt-1.5 flex justify-end" @click.stop>
                      <a :href="step.googleMapsUrl" target="_blank" rel="noopener noreferrer" class="text-[10px] font-extrabold text-[var(--acc)] hover:underline">
                        Nawiguj powrót ↗
                      </a>
                    </div>
                  </template>

                  <!-- 3. Stacja / Zgłoszenie Serwisowe -->
                  <template v-else>
                    <div class="flex justify-between items-start mb-1.5 gap-2">
                      <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span class="text-[11px] font-black text-[var(--acc)] bg-[var(--acc-soft)] px-2 py-0.5 rounded-md border border-[var(--acc-border)] font-mono">
                          {{ step.qpLabel }}
                        </span>
                        <span v-if="step.ticketCodeLabel" class="text-[10px] font-bold text-slate-400 font-mono">
                          #{{ step.ticketCodeLabel }}
                        </span>
                        <span
                          v-if="step.timeWindowLabel"
                          class="text-[9px] font-mono font-black px-1.5 py-0.5 rounded border"
                          :class="isDark ? 'bg-[#0b1120] text-slate-200 border-slate-700' : 'bg-white text-slate-700 border-slate-200'"
                          title="Szacowane okno wizyty serwisowej (przyjazd – wyjazd)"
                        >
                          {{ step.timeWindowLabel }}
                        </span>
                        <span
                          v-if="step.movedFromLabel"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border"
                          :class="isDark ? 'bg-sky-500/20 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-800 border-sky-200'"
                          :title="`AI przeniosło tę wizytę z dnia ${step.originalDate} na ${step.dayDate}`"
                        >
                          z {{ step.movedFromLabel }}
                        </span>
                        <span
                          v-if="step.isAdHoc && !step.savedInHarm"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border"
                          :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-300'"
                        >
                          Symulacja
                        </span>
                        <span
                          v-else-if="step.savedInHarm && step.isAdHoc"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--acc)] text-white"
                        >
                          ✓ Zapisano
                        </span>
                        <span
                          v-if="step.usedTicketAddress"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border"
                          :class="isDark ? 'bg-violet-500/20 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'"
                          title="Lokalizacja pobrana priorytetowo ze zgłoszenia"
                        >
                          Adres zlecenia
                        </span>
                      </div>

                      <!-- Sterowanie przystankiem: ↑ ↓ ✕ (większe pola dotykowe na mobile) -->
                      <div class="flex items-center gap-0.5 shrink-0" @click.stop>
                        <button
                          v-if="step.totalDayStops > 1"
                          type="button"
                          :disabled="step.stopNumber <= 1"
                          @click="moveStopOrder(daySection, step.stopNumber - 1, -1)"
                          class="w-7 h-7 lg:w-5 lg:h-5 rounded-lg lg:rounded text-slate-400 hover:text-[var(--acc)] disabled:opacity-25 text-xs lg:text-[11px] font-black flex items-center justify-center cursor-pointer disabled:cursor-default"
                          title="Przesuń przystanek wcześniej"
                        >↑</button>
                        <button
                          v-if="step.totalDayStops > 1"
                          type="button"
                          :disabled="step.stopNumber >= step.totalDayStops"
                          @click="moveStopOrder(daySection, step.stopNumber - 1, 1)"
                          class="w-7 h-7 lg:w-5 lg:h-5 rounded-lg lg:rounded text-slate-400 hover:text-[var(--acc)] disabled:opacity-25 text-xs lg:text-[11px] font-black flex items-center justify-center cursor-pointer disabled:cursor-default"
                          title="Przesuń przystanek później"
                        >↓</button>
                        <button
                          type="button"
                          @click="excludeOrRemoveStop(step)"
                          class="w-7 h-7 lg:w-5 lg:h-5 rounded-lg lg:rounded text-slate-400 hover:text-rose-500 text-xs lg:text-[11px] font-black flex items-center justify-center cursor-pointer"
                          :title="step.isAdHoc ? 'Usuń z symulacji trasy' : 'Pomiń tymczasowo w kalkulacji trasy'"
                        >✕</button>
                      </div>
                    </div>

                    <div class="flex items-center justify-between gap-2 mb-2">
                      <div class="text-[11px] font-bold leading-snug truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'" :title="step.displayAddress">
                        {{ step.displayAddress }}
                      </div>
                      <span
                        v-if="step.legDuration"
                        class="text-[9.5px] font-mono font-black px-2 py-0.5 rounded-md border shrink-0"
                        :class="step.isSameLocation
                          ? (isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800')
                          : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
                      >
                        {{ step.legDistanceText ? `${step.legDistanceText} • ` : '' }}{{ step.legDuration }}
                      </span>
                    </div>

                    <!-- Zakres / Usterka -->
                    <div
                      class="border rounded-xl p-2.5 text-[10.5px] mb-2 leading-relaxed max-h-20 overflow-y-auto route-custom-scrollbar"
                      :class="isDark ? 'bg-[#0b1120]/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200/80 text-slate-600'"
                    >
                      {{ step.issueDescription }}
                    </div>

                    <!-- Rekomendacja noclegu -->
                    <div
                      v-if="step.isSuggestedHotelAfter"
                      class="p-2 border rounded-xl text-[10px] font-bold mb-2"
                      :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'"
                    >
                      Rekomendowany nocleg w rejonie (kolejny dzień w tej okolicy)
                    </div>

                    <!-- Nawigacja manewrów -->
                    <div
                      v-if="step.navigationSteps && step.navigationSteps.length > 0"
                      class="mt-2 pt-2 border-t"
                      :class="isDark ? 'border-slate-800' : 'border-slate-200/70'"
                      @click.stop
                    >
                      <button
                        type="button"
                        @click="step.showNav = !step.showNav"
                        class="w-full flex items-center justify-between px-2.5 py-1.5 hover:bg-[var(--acc-soft)] rounded-lg text-[10px] font-bold border cursor-pointer transition-colors"
                        :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      >
                        <span>Wskazówki dojazdu ({{ step.navigationSteps.length }} manewrów)</span>
                        <span>{{ step.showNav ? '▲' : '▼' }}</span>
                      </button>

                      <div
                        v-if="step.showNav"
                        class="mt-1.5 flex flex-col max-h-44 overflow-y-auto route-custom-scrollbar rounded-lg border divide-y"
                        :class="isDark ? 'bg-[#0b1120] border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                      >
                        <div
                          v-for="(nav, nIdx) in step.navigationSteps"
                          :key="nIdx"
                          class="flex items-start gap-1.5 text-[10px] px-2 py-1.5"
                          :class="isDark ? (nIdx % 2 === 0 ? 'bg-slate-900/60' : 'bg-slate-800/60') : (nIdx % 2 === 0 ? 'bg-white' : 'bg-slate-100/80')"
                        >
                          <span class="text-[11px] text-[var(--acc)]">{{ getManeuverIcon(nav.maneuver) }}</span>
                          <span class="flex-1" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ nav.instruction }}</span>
                          <span class="text-[9px] font-mono font-bold text-slate-400">{{ nav.distanceText }}</span>
                        </div>
                      </div>
                    </div>

                    <!-- Dolne akcje karty -->
                    <div class="mt-2 flex items-center justify-between gap-2" @click.stop>
                      <button
                        v-if="step.isAdHoc && !step.savedInHarm"
                        type="button"
                        @click="saveAdHocStopToSchedule(step)"
                        class="px-2.5 py-1 rounded-lg bg-[var(--acc)] hover:brightness-95 text-white text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                      >
                        + Zapisz w grafiku ({{ step.dayDate }})
                      </button>
                      <span v-else></span>

                      <a
                        v-if="step.googleMapsUrl"
                        :href="step.googleMapsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-[10px] font-extrabold text-[var(--acc)] hover:underline ml-auto"
                      >
                        Nawiguj odcinek ↗
                      </a>
                    </div>
                  </template>
                </div>
              </div>
            </div>

            <!-- Zbiorczy przycisk Google Maps na cały dzień -->
            <div v-if="daySection.fullDayMapsUrls && daySection.fullDayMapsUrls.length > 0" class="pt-1 flex flex-col gap-1.5">
              <a
                v-for="(gLink, gIdx) in daySection.fullDayMapsUrls"
                :key="gIdx"
                :href="gLink.url"
                target="_blank"
                rel="noopener noreferrer"
                class="w-full py-2.5 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 transition-all"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>{{ gLink.label }}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>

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
import { ref, computed, watch, markRaw, onMounted, onBeforeUnmount } from 'vue'
import { setOptions, importLibrary } from '@googlemaps/js-api-loader'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'

const API_KEY = "AIzaSyBuRqG1t0PWyhlBFPy8Ik5caKiVZ900u3c"

setOptions({
  apiKey: API_KEY,
  version: "weekly"
})

const props = defineProps({
  isSidebarExpanded: { type: Boolean, default: false },
  techs: { type: Array, required: true },
  stations: { type: Array, required: true },
  tickets: { type: Array, required: true },
  calendarEvents: { type: Array, default: () => [] },
  selectedTechId: { type: String, default: '' },
  dateFrom: { type: String, default: '' },
  dateTo: { type: String, default: '' },
  periodLabel: { type: String, default: '' },
  weekKey: { type: String, default: '' },
  suggestedArchiveWeek: { type: Object, null: true, default: null },
  startType: { type: String, default: 'ZG' },
  customStartAddress: { type: String, default: '' }
})

const emit = defineEmits(['map-click', 'select-week', 'route-calculated', 'sync-jump-context'])

const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()
const {
  isDark,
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

// Przechwycenie skoku z Harmonogramu (zanim lub równolegle z aktualizacją propsów w MapView)
const jumpOverride = ref(null)

const effectiveSelectedTechId = computed(() =>
  props.selectedTechId || jumpOverride.value?.techId || ''
)
const effectiveDateFrom = computed(() =>
  props.dateFrom || jumpOverride.value?.dateFrom || ''
)
const effectiveDateTo = computed(() =>
  props.dateTo || jumpOverride.value?.dateTo || ''
)
const effectivePeriodLabel = computed(() => {
  if (props.periodLabel) return props.periodLabel
  if (effectiveDateFrom.value && effectiveDateTo.value) {
    return `${effectiveDateFrom.value} – ${effectiveDateTo.value}`
  }
  return ''
})

const consumePendingJumpContext = (externalPayload = null) => {
  let payload = externalPayload || settingsStore.pendingLogisticsJump || null
  if (!payload) {
    try {
      const raw = localStorage.getItem('EKOEN_LOGISTICS_JUMP')
      if (raw) {
        const parsed = JSON.parse(raw)
        if (parsed && (!parsed.ts || Date.now() - parsed.ts < 60000)) {
          payload = parsed
        }
      }
    } catch (_) {}
  }

  try { localStorage.removeItem('EKOEN_LOGISTICS_JUMP') } catch (_) {}
  if (settingsStore.pendingLogisticsJump) settingsStore.pendingLogisticsJump = null

  if (payload && (payload.techId || payload.dateFrom)) {
    jumpOverride.value = payload
    emit('sync-jump-context', payload)
    if (mapInstance && !isCalculating.value) {
      calculateOptimalRoute()
    }
  }
}

const onExternalLogisticsJump = (ev) => {
  if (ev?.detail) consumePendingJumpContext(ev.detail)
}

const googleMapRef = ref(null)
const isMapLoading = ref(true)
const isCalculating = ref(false)
const errorMessage = ref('')
const isBelowLg = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)
const isPanelCollapsed = ref(false)
const isMobileSheetExpanded = ref(false)
const isMobileOptionsOpen = ref(false)
const copySuccessFlash = ref(false)

let plannerTouchStartY = 0
const onPlannerSheetTouchStart = (e) => {
  plannerTouchStartY = e.touches?.[0]?.clientY || 0
}
const onPlannerSheetTouchEnd = (e) => {
  const endY = e.changedTouches?.[0]?.clientY || 0
  if (!plannerTouchStartY || !endY) return
  const dy = endY - plannerTouchStartY
  plannerTouchStartY = 0
  if (dy > 48) {
    if (isMobileSheetExpanded.value) isMobileSheetExpanded.value = false
    else isPanelCollapsed.value = true
  } else if (dy < -36) {
    isMobileSheetExpanded.value = true
  }
}

const handleLogisticsResize = () => {
  if (typeof window === 'undefined') return
  isBelowLg.value = window.innerWidth < 1024
  syncTopBarOffset()
}

const plannerMode = ref('WEEK')
const optimizationMode = ref('AI_TOUR') // 'AI_TOUR' | 'BY_DAY'
const serviceHoursPerStop = ref(2)
const maxDailyHours = ref(10)
const accommodationPolicy = ref('SMART_HOTEL')
const includeReturnToBase = ref(true)

const activeDayTab = ref('ALL')
const weekSchedule = ref([])
const totalHotelsSuggested = ref(0)
const estimatedKmSaved = ref(0)
const aiPlanMeta = ref(null)
const isApplyingAiPlan = ref(false)
const aiAppliedFlash = ref(false)

const todayIsoStr = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const showBacklogPins = ref(true)
const backlogOnlySelectedTech = ref(false)
const backlogSearchQuery = ref('')
const showBacklogDropdown = ref(false)
const selectedBacklogItem = ref(null)
const adHocTargetDate = ref(todayIsoStr())

const adHocStops = ref([])
const excludedStopKeys = ref([])
const manualOrderByDate = ref({})

const SECONDARY_DAY_COLORS = ['#0284c7', '#8b5cf6', '#ea580c', '#0d9488', '#e11d48', '#d97706']
const resolveDayColor = (dIdx) =>
  dIdx === 0 ? activeAccentHex.value : SECONDARY_DAY_COLORS[(dIdx - 1) % SECONDARY_DAY_COLORS.length]

const getStepCardZebraClass = (step, idx) => {
  if (step.isAdHoc) {
    return isDark.value
      ? 'bg-slate-900 border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
      : 'bg-white border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
  }
  if (isDark.value) {
    return idx % 2 === 0
      ? 'bg-slate-900 border-slate-800'
      : 'bg-slate-800 border-slate-700'
  }
  return idx % 2 === 0
    ? 'bg-white border-slate-200'
    : 'bg-slate-200/65 border-slate-300/90'
}

let mapInstance = null
let globalBounds = null
let globalMarkers = []
let globalInfoWindows = []
let globalPolylines = []
let dayMapObjects = []
let backlogMarkers = []
let autoRecalcTimer = null

const loadLogisticsPrefs = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('EKOEN_LOGISTICS_UI')) || {}
    if (saved.optimization_mode && ['AI_TOUR', 'BY_DAY'].includes(saved.optimization_mode)) {
      optimizationMode.value = saved.optimization_mode
    }
    if (saved.service_hours && Number(saved.service_hours) > 0) {
      serviceHoursPerStop.value = Number(saved.service_hours)
    }
    if (saved.max_daily_hours && Number(saved.max_daily_hours) >= 6) {
      maxDailyHours.value = Number(saved.max_daily_hours)
    }
    if (saved.accommodation_policy) accommodationPolicy.value = saved.accommodation_policy
    if (saved.include_return !== undefined) includeReturnToBase.value = Boolean(saved.include_return)
    if (saved.show_backlog_pins !== undefined) showBacklogPins.value = Boolean(saved.show_backlog_pins)
  } catch (_) {}
}

const persistLogisticsPrefs = () => {
  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_LOGISTICS_UI')) || {}
    settingsStore.syncModuleState('logisticsUi', {
      ...existing,
      planner_mode: plannerMode.value,
      optimization_mode: optimizationMode.value,
      service_hours: serviceHoursPerStop.value,
      max_daily_hours: maxDailyHours.value,
      accommodation_policy: accommodationPolicy.value,
      include_return: includeReturnToBase.value,
      show_backlog_pins: showBacklogPins.value
    }, 'EKOEN_LOGISTICS_UI')
  } catch (_) {}
}

const setOptimizationMode = (mode) => {
  if (optimizationMode.value === mode) return
  optimizationMode.value = mode
  persistLogisticsPrefs()
  if (effectiveSelectedTechId.value || weekSchedule.value.length > 0 || adHocStops.value.length > 0) {
    calculateOptimalRoute()
  }
}

const onAiParamsChange = () => {
  persistLogisticsPrefs()
  if (optimizationMode.value === 'AI_TOUR' && (effectiveSelectedTechId.value || weekSchedule.value.length > 0 || adHocStops.value.length > 0)) {
    calculateOptimalRoute()
  }
}

const displayedDaySections = computed(() => {
  if (weekSchedule.value.length === 0) return []
  if (activeDayTab.value === 'ALL') return weekSchedule.value
  const single = weekSchedule.value[activeDayTab.value]
  return single ? [single] : []
})

const totalActiveStopsCount = computed(() =>
  weekSchedule.value.reduce((acc, d) => acc + (d.taskCount || 0), 0)
)

const unsavedAdHocCount = computed(() =>
  adHocStops.value.filter(s => !s.savedInHarm).length
)

const currentStats = computed(() => {
  if (weekSchedule.value.length === 0) return { distance: '', duration: '', stopsCount: 0 }
  if (activeDayTab.value === 'ALL') {
    const totalM = weekSchedule.value.reduce((acc, d) => acc + (d.distanceMeters || 0), 0)
    const totalS = weekSchedule.value.reduce((acc, d) => acc + (d.durationSec || 0), 0)
    return {
      distance: (totalM / 1000).toFixed(1) + ' km',
      duration: formatDuration(totalS),
      stopsCount: totalActiveStopsCount.value
    }
  }
  const day = weekSchedule.value[activeDayTab.value]
  if (!day) return { distance: '', duration: '', stopsCount: 0 }
  return {
    distance: ((day.distanceMeters || 0) / 1000).toFixed(1) + ' km',
    duration: formatDuration(day.durationSec || 0),
    stopsCount: day.taskCount || 0
  }
})

watch(
  () => [effectiveDateFrom.value, effectiveDateTo.value, activeDayTab.value, weekSchedule.value.length],
  () => {
    if (activeDayTab.value !== 'ALL' && weekSchedule.value[activeDayTab.value]?.date) {
      adHocTargetDate.value = weekSchedule.value[activeDayTab.value].date
      return
    }
    const today = todayIsoStr()
    if (effectiveDateFrom.value && effectiveDateTo.value) {
      adHocTargetDate.value = (today >= effectiveDateFrom.value && today <= effectiveDateTo.value) ? today : effectiveDateFrom.value
    } else {
      adHocTargetDate.value = today
    }
  },
  { immediate: true }
)

// Gdy rodzic zaktualizuje propsy ręcznie z górnego paska Mapy, czyścimy tymczasowy jumpOverride
watch(
  () => [props.selectedTechId, props.dateFrom, props.dateTo],
  ([newTech, newFrom, newTo], [oldTech, oldFrom, oldTo]) => {
    if (jumpOverride.value && (newTech !== oldTech || newFrom !== oldFrom || newTo !== oldTo)) {
      jumpOverride.value = null
    }
  }
)

watch(
  () => [effectiveSelectedTechId.value, effectiveDateFrom.value, effectiveDateTo.value, props.startType],
  ([techId]) => {
    if (!techId && adHocStops.value.length === 0) {
      errorMessage.value = ''
      clearAllMapObjects()
      return
    }
    if (autoRecalcTimer) clearTimeout(autoRecalcTimer)
    autoRecalcTimer = setTimeout(() => {
      if (mapInstance && !isCalculating.value) {
        calculateOptimalRoute()
      }
    }, 200)
  }
)

const setPlannerMode = (mode) => {
  plannerMode.value = mode
  persistLogisticsPrefs()
  if (effectiveSelectedTechId.value || weekSchedule.value.length > 0 || adHocStops.value.length > 0) calculateOptimalRoute()
}

const setAccommodationPolicy = (policy) => {
  accommodationPolicy.value = policy
  persistLogisticsPrefs()
  if (weekSchedule.value.length > 0 || adHocStops.value.length > 0) calculateOptimalRoute()
}

const setReturnToBase = (val) => {
  if (includeReturnToBase.value === val) return
  includeReturnToBase.value = val
  persistLogisticsPrefs()
  if (weekSchedule.value.length > 0 || adHocStops.value.length > 0) calculateOptimalRoute()
}

const setActiveDayTab = (tab) => {
  activeDayTab.value = tab
  updateMapVisibility()
}

const getRouteMapBoundsPadding = () => {
  if (isBelowLg.value) {
    const h = googleMapRef.value?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 640)
    return {
      top: Math.max(105, backlogBarTopPx.value + 44),
      right: 24,
      left: 24,
      bottom: isPanelCollapsed.value ? 64 : Math.min(Math.round(h * 0.48), 340)
    }
  }
  return { top: 110, right: 40, bottom: 80, left: 40 }
}

const updateMapVisibility = () => {
  if (!mapInstance || dayMapObjects.length === 0) return
  globalInfoWindows.forEach(iw => iw.close())
  const pad = getRouteMapBoundsPadding()

  if (activeDayTab.value === 'ALL') {
    dayMapObjects.forEach(dayObj => {
      if (dayObj.polyline) dayObj.polyline.setVisible(true)
      dayObj.markers.forEach(m => m.setVisible(true))
    })
    if (globalBounds && !globalBounds.isEmpty()) {
      mapInstance.fitBounds(globalBounds, pad)
    }
  } else {
    const targetIdx = Number(activeDayTab.value)
    dayMapObjects.forEach((dayObj, idx) => {
      const isTarget = (idx === targetIdx)
      if (dayObj.polyline) dayObj.polyline.setVisible(isTarget)
      dayObj.markers.forEach(m => m.setVisible(isTarget))
    })
    const current = dayMapObjects[targetIdx]
    if (current && current.bounds && !current.bounds.isEmpty()) {
      mapInstance.fitBounds(current.bounds, pad)
    }
  }
}

const clearAllMapObjects = () => {
  globalMarkers.forEach(m => m.setMap(null))
  globalInfoWindows.forEach(iw => iw.close())
  globalPolylines.forEach(p => p.setMap(null))
  globalMarkers = []
  globalInfoWindows = []
  globalPolylines = []
  dayMapObjects = []
  weekSchedule.value = []
}

const clearBacklogMarkers = () => {
  backlogMarkers.forEach(m => m.setMap(null))
  backlogMarkers = []
}

const getManeuverIcon = (maneuver) => {
  if (!maneuver) return '➔'
  const m = String(maneuver).toUpperCase()
  if (m.includes('LEFT')) return '↰'
  if (m.includes('RIGHT')) return '↱'
  if (m.includes('UTURN') || m.includes('ROUNDABOUT')) return '↻'
  return '➔'
}

const createCustomPinSvg = (label, color) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="42" viewBox="0 0 36 44">
      <defs>
        <filter id="sh" x="-20%" y="-10%" width="140%" height="130%">
          <feDropShadow dx="0" dy="2" stdDeviation="2" flood-color="#000000" flood-opacity="0.25"/>
        </filter>
      </defs>
      <path filter="url(#sh)" d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 26 18 26s18-12.5 18-26c0-9.94-8.06-18-18-18z" fill="${color}"/>
      <circle cx="18" cy="16" r="11" fill="#ffffff"/>
      <text x="18" y="20.5" font-size="11" font-family="-apple-system, sans-serif" font-weight="900" fill="${color}" text-anchor="middle">${label}</text>
    </svg>
  `
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const createBacklogPinSvg = (symbol, color) => {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="26" height="32" viewBox="0 0 28 34">
      <path d="M14 1C6.82 1 1 6.82 1 14c0 9.6 13 19 13 19s13-9.4 13-19C27 6.82 21.18 1 14 1z" fill="${color}" stroke="#ffffff" stroke-width="2"/>
      <text x="14" y="18" font-size="12" font-family="-apple-system, sans-serif" font-weight="900" fill="#ffffff" text-anchor="middle">${symbol}</text>
    </svg>
  `
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`
}

const decodePolyline = (encoded) => {
  const points = []
  let index = 0, len = encoded.length
  let lat = 0, lng = 0
  while (index < len) {
    let b, shift = 0, result = 0
    do {
      b = encoded.charCodeAt(index++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    lat += ((result & 1) ? ~(result >> 1) : (result >> 1))

    shift = 0
    result = 0
    do {
      b = encoded.charCodeAt(index++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    lng += ((result & 1) ? ~(result >> 1) : (result >> 1))

    points.push({ lat: lat / 1e5, lng: lng / 1e5 })
  }
  return points
}

const cleanPlaceValue = (val) => {
  const s = String(val || '').trim()
  if (!s) return ''
  const low = s.toLowerCase()
  if (['-', 'brak', 'brak adresu', 'brak danych', 'nieznane miasto', 'null', 'undefined'].includes(low)) return ''
  return s
}

const getShortQpCode = (rawQp) => {
  const s = cleanPlaceValue(rawQp)
  if (!s) return ''
  const parts = s.split('-')
  return parts.length >= 2 ? `${parts[0]}-${parts[1]}`.toUpperCase() : s.toUpperCase()
}

const buildSearchAddress = (street, city, countryHint = '') => {
  const sClean = cleanPlaceValue(street)
  const cClean = cleanPlaceValue(city)
  const parts = []
  if (sClean) parts.push(sClean)
  if (cClean && (!sClean || !sClean.toLowerCase().includes(cClean.toLowerCase()))) {
    parts.push(cClean)
  }
  if (parts.length === 0) return ''
  const joined = parts.join(', ')
  const upper = `${joined} ${countryHint}`.toUpperCase()
  if (upper.includes('POLSK') || upper.includes('SLOVAK') || upper.includes('SLOVENSK') || upper.includes('CZECH') || upper.includes('ČESK') || upper.includes('CESK')) {
    return joined
  }
  return `${joined}, Polska`
}

const buildRoutePointFromTicket = (ticket, stationFallback = null, fallbackTitle = '') => {
  const rawQp = ticket?.qp_id || ticket?.station_id || ticket?.t_qp || ''
  const shortQp = getShortQpCode(rawQp)

  const station = stationFallback || (shortQp
    ? props.stations.find(s =>
        getShortQpCode(s.public_id || s.name || '') === shortQp ||
        String(s.id).toLowerCase() === shortQp.toLowerCase()
      )
    : null)

  if (!ticket && !station) return null

  const ticketCode = ticket
    ? (ticket.ekoen_code || ticket.ticket_code || ticket.ticket_number || ticket.t_code || ticket.id || ticket.t_id || '')
    : ''

  let stationApproxLat = null, stationApproxLng = null
  const rawLat = ticket?.gps_lat || station?.gps_lat
  const rawLng = ticket?.gps_lng || station?.gps_lng
  if (rawLat && rawLng) {
    const pLat = parseFloat(String(rawLat).replace(',', '.'))
    const pLng = parseFloat(String(rawLng).replace(',', '.'))
    if (!isNaN(pLat) && !isNaN(pLng) && pLat !== 0 && pLng !== 0) {
      stationApproxLat = pLat
      stationApproxLng = pLng
    }
  }

  const tCity = cleanPlaceValue(ticket?.city || ticket?.miasto || '')
  const tStreet = cleanPlaceValue(ticket?.address || ticket?.street || ticket?.ulica || ticket?.adres || ticket?.t_address || '')
  const tCountry = cleanPlaceValue(ticket?.country || station?.country || '')

  let lat = null, lng = null, addressStr = '', usedTicketAddress = false

  if (tCity || tStreet) {
    addressStr = buildSearchAddress(tStreet, tCity, tCountry)
    usedTicketAddress = true
  } else if (stationApproxLat !== null && stationApproxLng !== null) {
    lat = stationApproxLat
    lng = stationApproxLng
  } else if (station && (station.city || station.street || station.street_number)) {
    addressStr = buildSearchAddress(station.street_number || station.street, station.city, tCountry)
  }

  if (lat === null && !addressStr) return null

  const stopKey = usedTicketAddress
    ? `${shortQp || ticketCode}|${addressStr.toLowerCase()}`
    : (shortQp || `T_${ticketCode}`)

  const displayAddress = usedTicketAddress
    ? [tCity, tStreet].filter(Boolean).join(', ')
    : (station?.city ? `${station.city}${station.street_number || station.street ? ', ' + (station.street_number || station.street) : ''}` : (addressStr || 'Współrzędne GPS'))

  const issueDescription = cleanPlaceValue(
    ticket?.description || ticket?.opis || ticket?.t_desc || ticket?.title || ticket?.subject || ticket?.t_title || fallbackTitle
  ) || 'Zgłoszenie serwisowe.'

  return {
    stopKey,
    ticket: ticket || {},
    station: station || {},
    qpLabel: shortQp || 'ZLECENIE',
    ticketCodeLabel: String(ticketCode).replace(/^#/, ''),
    displayAddress,
    issueDescription,
    usedTicketAddress,
    lat,
    lng,
    approxLat: lat ?? stationApproxLat,
    approxLng: lng ?? stationApproxLng,
    queryAddress: addressStr,
    city: tCity || cleanPlaceValue(station?.city || '')
  }
}

// =========================================================
// WARSTWA BACKLOGU ZGŁOSZEŃ NA MAPIE LOGISTYCZNEJ
// =========================================================
const isTicketClosedOrDone = (t) => {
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

  const st = String(t.status || t.t_status || '').toLowerCase()
  const intSt = String(t.ticket_status || '').toLowerCase()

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

const scheduledFutureTicketRefs = computed(() => {
  const today = todayIsoStr()
  const set = new Set()
  ;(props.calendarEvents || []).forEach(ev => {
    const evType = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase()
    if (evType === 'absence') return
    const dStr = String(ev.start_time || '').substring(0, 10)
    if (dStr && dStr >= today && ev.ticket_id) {
      set.add(String(ev.ticket_id).replace(/^#/, '').trim().toLowerCase())
    }
  })
  return set
})

const activeRouteStopKeys = computed(() => {
  const set = new Set()
  adHocStops.value.forEach(s => set.add(s.stopKey))
  weekSchedule.value.forEach(day => {
    ;(day.stopKeysOrder || []).forEach(k => set.add(String(k).split('#')[0]))
  })
  return set
})

const filteredBacklogItems = computed(() => {
  const scheduledSet = scheduledFutureTicketRefs.value
  const inRouteSet = activeRouteStopKeys.value
  const seenKeys = new Set()

  const activeTechId = effectiveSelectedTechId.value
  const selTechObj = activeTechId
    ? props.techs.find(t => String(t.id) === String(activeTechId))
    : null
  const selTechIdLow = String(activeTechId || '').toLowerCase().trim()
  const selTechNameLow = String(selTechObj?.name || '').toLowerCase().trim()

  const result = []

  ;(props.tickets || []).forEach(t => {
    if (isTicketClosedOrDone(t)) return

    const refs = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code, t.t_id, t.t_code]
      .filter(Boolean)
      .map(x => String(x).replace(/^#/, '').trim().toLowerCase())

    if (refs.some(r => scheduledSet.has(r))) return

    if (backlogOnlySelectedTech.value && selTechIdLow) {
      const tTech = String(t.technician_id || t.techName || '').toLowerCase().trim()
      const matchesTech = (tTech === selTechIdLow) || (selTechNameLow && tTech.includes(selTechNameLow))
      if (!matchesTech) return
    }

    const pt = buildRoutePointFromTicket(t)
    if (!pt || inRouteSet.has(pt.stopKey) || seenKeys.has(pt.stopKey)) return
    seenKeys.add(pt.stopKey)

    const intStLow = String(t.ticket_status || t.status || '').toLowerCase()
    let pinColor = '#dc2626'
    let pinSymbol = '!'
    let statusBadge = 'Do realizacji'

    if (intStLow.includes('części') || intStLow.includes('czesci')) {
      pinColor = '#d97706'
      pinSymbol = 'C'
      statusBadge = 'Czeka na części'
    } else if (String(t.category || '').toLowerCase().includes('przegl')) {
      pinColor = '#0284c7'
      pinSymbol = 'P'
      statusBadge = 'Przegląd'
    }

    result.push({
      ...pt,
      mapLat: pt.approxLat,
      mapLng: pt.approxLng,
      pinColor,
      pinSymbol,
      statusBadge
    })
  })

  return result
})

const searchedBacklogDropdown = computed(() => {
  const q = backlogSearchQuery.value.toLowerCase().trim()
  const list = filteredBacklogItems.value
  if (!q) return list.slice(0, 12)
  return list
    .filter(b => `${b.qpLabel} ${b.ticketCodeLabel} ${b.displayAddress} ${b.issueDescription}`.toLowerCase().includes(q))
    .slice(0, 15)
})

const renderBacklogMarkers = () => {
  clearBacklogMarkers()
  if (!mapInstance || !showBacklogPins.value || !window.google?.maps) return

  filteredBacklogItems.value.forEach(item => {
    if (item.mapLat === null || item.mapLng === null) return

    const marker = new window.google.maps.Marker({
      position: { lat: item.mapLat, lng: item.mapLng },
      map: mapInstance,
      icon: {
        url: createBacklogPinSvg(item.pinSymbol, item.pinColor),
        scaledSize: new window.google.maps.Size(26, 32),
        anchor: new window.google.maps.Point(13, 32)
      },
      title: `[BACKLOG] ${item.qpLabel} — ${item.displayAddress}`,
      zIndex: 500
    })

    marker.addListener('click', () => {
      globalInfoWindows.forEach(iw => iw.close())
      selectedBacklogItem.value = item
      showBacklogDropdown.value = false
    })

    backlogMarkers.push(marker)
  })
}

watch(
  () => [showBacklogPins.value, filteredBacklogItems.value.length, backlogOnlySelectedTech.value],
  () => renderBacklogMarkers()
)

const toggleBacklogLayer = () => {
  showBacklogPins.value = !showBacklogPins.value
  persistLogisticsPrefs()
  if (!showBacklogPins.value) selectedBacklogItem.value = null
  renderBacklogMarkers()
}

const selectBacklogFromSearch = (bItem) => {
  selectedBacklogItem.value = bItem
  showBacklogDropdown.value = false
  if (mapInstance && bItem.mapLat !== null && bItem.mapLng !== null) {
    mapInstance.panTo({ lat: bItem.mapLat, lng: bItem.mapLng })
    mapInstance.setZoom(12)
  }
}

const addBacklogItemToRoute = async (bItem, alsoSaveInHarmonogram = false) => {
  if (!bItem) return
  const targetDate = adHocTargetDate.value || todayIsoStr()

  if (!adHocStops.value.some(s => s.stopKey === bItem.stopKey && s.date === targetDate)) {
    adHocStops.value.push({
      stopKey: bItem.stopKey,
      date: targetDate,
      pointData: { ...bItem, isAdHoc: true, savedInHarm: false },
      savedInHarm: false
    })
  }

  selectedBacklogItem.value = null

  if (alsoSaveInHarmonogram) {
    const ok = await persistStopInHarmonogram(bItem, targetDate, adHocStops.value.length)
    if (ok) {
      const added = adHocStops.value.find(s => s.stopKey === bItem.stopKey && s.date === targetDate)
      if (added) added.savedInHarm = true
      showToast(`Dodano ${bItem.qpLabel} do grafiku (${targetDate})!`)
    }
  } else {
    showToast(`Dodano ${bItem.qpLabel} do symulacji trasy.`)
  }

  await calculateOptimalRoute()
}

const persistStopInHarmonogram = async (pt, dateStr, seqIndex = 1) => {
  const activeTechId = effectiveSelectedTechId.value || document.getElementById('route-tech-select')?.value || ''
  if (!activeTechId) {
    showToast('Wybierz najpierw technika z paska u góry, aby zapisać wizytę w Harmonogramie.', 3200)
    return false
  }

  const startHour = Math.min(18, 6 + (Math.max(1, seqIndex) * 2))
  const endHour = Math.min(20, startHour + 2)
  const pad = n => String(n).padStart(2, '0')
  const t = pt.ticket || {}

  scheduleStore.saveEventToCloud({
    id: 'temp_' + Date.now(),
    ticket_id: String(t.ticket_code || t.ekoen_code || t.ticket_number || t.id || ''),
    technician_id: activeTechId,
    title: [pt.qpLabel !== 'ZLECENIE' ? pt.qpLabel : '', pt.city, t.title || t.subject || ''].filter(Boolean).join(' • ') || 'Wizyta serwisowa',
    description: pt.issueDescription || '',
    start_time: `${dateStr}T${pad(startHour)}:00:00`,
    end_time: `${dateStr}T${pad(endHour)}:00:00`,
    event_type: 'service',
    event_subtype: t.category || 'Awaria',
    all_day: 'NIE'
  })

  return true
}

const saveAdHocStopToSchedule = async (step) => {
  const ok = await persistStopInHarmonogram(step, step.dayDate, step.stopNumber || 1)
  if (!ok) return
  step.savedInHarm = true
  const adHocEntry = adHocStops.value.find(s => s.stopKey === step.stopKey && s.date === step.dayDate)
  if (adHocEntry) adHocEntry.savedInHarm = true
  showToast(`Zapisano ${step.qpLabel} w Harmonogramie!`)
}

// =========================================================
// RĘCZNA KOLEJNOŚĆ PRZYSTANKÓW (↑ / ↓) ORAZ POMIJANIE (✕)
// =========================================================
const moveStopOrder = (daySection, currentIdx, dir) => {
  const targetIdx = currentIdx + dir
  const keys = [...(daySection.stopKeysOrder || [])]
  if (targetIdx < 0 || targetIdx >= keys.length) return

  const temp = keys[currentIdx]
  keys[currentIdx] = keys[targetIdx]
  keys[targetIdx] = temp

  manualOrderByDate.value = {
    ...manualOrderByDate.value,
    [daySection.date]: keys
  }
  calculateOptimalRoute()
}

const resetDayManualOrder = (dateStr) => {
  const next = { ...manualOrderByDate.value }
  delete next[dateStr]
  manualOrderByDate.value = next
  calculateOptimalRoute()
}

const excludeOrRemoveStop = (step) => {
  if (step.isAdHoc) {
    adHocStops.value = adHocStops.value.filter(s => !(s.stopKey === step.stopKey && s.date === step.dayDate))
  } else if (!excludedStopKeys.value.includes(step.stopKey)) {
    excludedStopKeys.value.push(step.stopKey)
  }
  calculateOptimalRoute()
}

const restoreExcludedStops = () => {
  excludedStopKeys.value = []
  calculateOptimalRoute()
}

const clearAdHocStops = () => {
  adHocStops.value = []
  calculateOptimalRoute()
}

const LIGHT_GOOGLE_STYLES = [
  { featureType: 'poi', stylers: [{ visibility: 'off' }] }
]

const DARK_GOOGLE_STYLES = [
  { elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0b1120' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#334155' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#475569' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0b1120' }] }
]

watch(isDark, (dark) => {
  if (mapInstance) {
    mapInstance.setOptions({ styles: dark ? DARK_GOOGLE_STYLES : LIGHT_GOOGLE_STYLES })
  }
})

watch(activeAccentHex, (newHex) => {
  if (weekSchedule.value.length > 0 && weekSchedule.value[0]) {
    weekSchedule.value[0].color = newHex
    if (dayMapObjects[0]?.polyline) {
      dayMapObjects[0].polyline.setOptions({ strokeColor: newHex })
    }
  }
})

const initGoogleMaps = async () => {
  try {
    const { Map } = await importLibrary('maps')
    mapInstance = new Map(googleMapRef.value, {
      center: { lat: 52.0, lng: 19.0 },
      zoom: 6,
      mapTypeId: 'roadmap',
      disableDefaultUI: true,
      zoomControl: true,
      styles: isDark.value ? DARK_GOOGLE_STYLES : LIGHT_GOOGLE_STYLES
    })
    mapInstance.addListener('click', () => {
      globalInfoWindows.forEach(iw => iw.close())
      selectedBacklogItem.value = null
      showBacklogDropdown.value = false
      emit('map-click')
    })
    isMapLoading.value = false
    renderBacklogMarkers()
    if (effectiveSelectedTechId.value || adHocStops.value.length > 0) {
      calculateOptimalRoute()
    }
  } catch (e) {
    errorMessage.value = 'Błąd inicjalizacji mapy Google.'
    isMapLoading.value = false
  }
}

const getDistanceBetweenCoords = (lat1, lng1, lat2, lng2) => {
  const R = 6371
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2)
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)))
}

const getCurrentGpsPosition = () => {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Twoja przeglądarka nie obsługuje geolokalizacji GPS.'))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => reject(new Error('Brak dostępu do GPS. Zezwól na lokalizację w przeglądarce.')),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  })
}

const buildFullDayGoogleMapsUrls = (orderedCoords, dateLabel) => {
  if (!Array.isArray(orderedCoords) || orderedCoords.length < 2) return []
  const urls = []
  const maxLegsPerUrl = 10

  for (let startIdx = 0; startIdx < orderedCoords.length - 1; startIdx += maxLegsPerUrl) {
    const slice = orderedCoords.slice(startIdx, startIdx + maxLegsPerUrl + 1)
    if (slice.length < 2) break
    const origin = `${slice[0].lat},${slice[0].lng}`
    const dest = `${slice[slice.length - 1].lat},${slice[slice.length - 1].lng}`
    const middle = slice.slice(1, -1).map(c => `${c.lat},${c.lng}`)

    let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=driving`
    if (middle.length > 0) {
      url += `&waypoints=${encodeURIComponent(middle.join('|'))}`
    }
    urls.push(url)
  }

  return urls.map((url, idx) => ({
    url,
    label: urls.length > 1
      ? `Otwórz trasę w Google Maps (${dateLabel} • cz. ${idx + 1}/${urls.length})`
      : `Otwórz całą trasę dnia w Google Maps (${dateLabel})`
  }))
}

const toRouteWaypoint = (pt) => {
  if (pt.lat !== null && pt.lng !== null) {
    return { location: { latLng: { latitude: pt.lat, longitude: pt.lng } } }
  }
  return { address: pt.queryAddress }
}

const requestGoogleRoute = async (originWaypoint, destinationWaypoint, intermediateWaypoints, allowOptimize = true) => {
  const reqBody = {
    origin: originWaypoint,
    destination: destinationWaypoint,
    travelMode: 'DRIVE',
    routingPreference: 'TRAFFIC_UNAWARE',
    languageCode: 'pl',
    units: 'METRIC'
  }

  if (intermediateWaypoints.length > 0) {
    reqBody.intermediates = intermediateWaypoints
    if (allowOptimize && intermediateWaypoints.length > 1 && intermediateWaypoints.length <= 25) {
      reqBody.optimizeWaypointOrder = true
    }
  }

  const resp = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': API_KEY,
      'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.duration,routes.legs.distanceMeters,routes.legs.startLocation,routes.legs.endLocation,routes.legs.steps.navigationInstruction,routes.legs.steps.distanceMeters,routes.optimizedIntermediateWaypointIndex'
    },
    body: JSON.stringify(reqBody)
  })

  return await resp.json()
}

// =========================================================
// SILNIK AI AUTO-PLAN: GLOBALNY TSP + PODZIAŁ NA DNI I NOCLEGI
// =========================================================
const padClock = (n) => String(n).padStart(2, '0')

const formatClockTimeFromSec = (secFromMidnight) => {
  const clamped = Math.max(0, Math.min(23 * 3600 + 3540, Math.round(secFromMidnight)))
  const h = Math.floor(clamped / 3600)
  const m = Math.round((clamped % 3600) / 60)
  return `${padClock(m === 60 ? h + 1 : h)}:${padClock(m === 60 ? 0 : m)}`
}

const estimateRoadMetrics = (c1, c2) => {
  if (!c1 || !c2 || c1.lat == null || c2.lat == null) {
    return { km: 80, sec: 4200 }
  }
  const straightKm = getDistanceBetweenCoords(c1.lat, c1.lng, c2.lat, c2.lng)
  if (straightKm < 0.08) return { km: 0, sec: 0 }
  const roadKm = straightKm * 1.27
  const avgSpeedKmh = roadKm > 90 ? 74 : 52
  return {
    km: roadKm,
    sec: Math.round((roadKm / avgSpeedKmh) * 3600)
  }
}

const addDaysToIso = (isoStr, deltaDays) => {
  const [y, m, d] = String(isoStr).split('-').map(Number)
  const dt = new Date(y, m - 1, d + deltaDays)
  return `${dt.getFullYear()}-${padClock(dt.getMonth() + 1)}-${padClock(dt.getDate())}`
}

const diffDaysIso = (isoA, isoB) => {
  const [y1, m1, d1] = String(isoA).split('-').map(Number)
  const [y2, m2, d2] = String(isoB).split('-').map(Number)
  return Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86400000)
}

const getNextWorkingDateIso = (startIso, absenceSet, allowWeekend = false) => {
  let cur = startIso
  for (let guard = 0; guard < 30; guard++) {
    const [y, m, d] = cur.split('-').map(Number)
    const dow = new Date(y, m - 1, d).getDay()
    const isWeekend = dow === 0 || dow === 6
    if (!absenceSet.has(cur) && (allowWeekend || !isWeekend)) {
      return cur
    }
    cur = addDaysToIso(cur, 1)
  }
  return cur
}

const solveLocalTsp2Opt = (homeCoords, stopsList) => {
  if (stopsList.length <= 1) {
    return stopsList.map((s, idx) => ({
      ...s,
      resolvedCoords: { lat: s.approxLat ?? homeCoords.lat, lng: s.approxLng ?? homeCoords.lng },
      fromPrevDriveSec: idx === 0 ? estimateRoadMetrics(homeCoords, { lat: s.approxLat, lng: s.approxLng }).sec : 0,
      fromPrevMeters: 0
    }))
  }

  const remaining = stopsList.map(s => ({
    ...s,
    resolvedCoords: { lat: s.approxLat ?? homeCoords.lat, lng: s.approxLng ?? homeCoords.lng }
  }))

  const ordered = []
  let curr = homeCoords
  while (remaining.length > 0) {
    let bestIdx = 0
    let bestDist = Infinity
    remaining.forEach((cand, idx) => {
      const d = getDistanceBetweenCoords(curr.lat, curr.lng, cand.resolvedCoords.lat, cand.resolvedCoords.lng)
      if (d < bestDist) { bestDist = d; bestIdx = idx }
    })
    const picked = remaining.splice(bestIdx, 1)[0]
    ordered.push(picked)
    curr = picked.resolvedCoords
  }

  const routeLen = (arr) => {
    let sum = getDistanceBetweenCoords(homeCoords.lat, homeCoords.lng, arr[0].resolvedCoords.lat, arr[0].resolvedCoords.lng)
    for (let i = 1; i < arr.length; i++) {
      sum += getDistanceBetweenCoords(arr[i - 1].resolvedCoords.lat, arr[i - 1].resolvedCoords.lng, arr[i].resolvedCoords.lat, arr[i].resolvedCoords.lng)
    }
    sum += getDistanceBetweenCoords(arr[arr.length - 1].resolvedCoords.lat, arr[arr.length - 1].resolvedCoords.lng, homeCoords.lat, homeCoords.lng)
    return sum
  }

  let improved = true
  let iter = 0
  while (improved && iter < 40) {
    improved = false
    iter++
    for (let i = 0; i < ordered.length - 1; i++) {
      for (let k = i + 1; k < ordered.length; k++) {
        const candidate = [
          ...ordered.slice(0, i),
          ...ordered.slice(i, k + 1).reverse(),
          ...ordered.slice(k + 1)
        ]
        if (routeLen(candidate) + 0.5 < routeLen(ordered)) {
          ordered.splice(0, ordered.length, ...candidate)
          improved = true
        }
      }
    }
  }

  return ordered.map((st, idx) => {
    const prev = idx === 0 ? homeCoords : ordered[idx - 1].resolvedCoords
    const est = estimateRoadMetrics(prev, st.resolvedCoords)
    return { ...st, fromPrevDriveSec: est.sec, fromPrevMeters: Math.round(est.km * 1000) }
  })
}

const estimateOriginalScheduleKm = (homeCoords, stopsWithCoords) => {
  const byOrigDate = {}
  stopsWithCoords.forEach(s => {
    const d = s.originalDate || '9999-99-99'
    if (!byOrigDate[d]) byOrigDate[d] = []
    byOrigDate[d].push(s)
  })
  const dates = Object.keys(byOrigDate).sort()
  if (dates.length === 0) return 0

  let totalKm = 0
  let origin = homeCoords
  dates.forEach((d, dIdx) => {
    const list = byOrigDate[d]
    list.forEach(st => {
      totalKm += estimateRoadMetrics(origin, st.resolvedCoords).km
      origin = st.resolvedCoords
    })
    const isLast = dIdx === dates.length - 1
    const distHome = estimateRoadMetrics(origin, homeCoords).km
    if (isLast && includeReturnToBase.value) {
      totalKm += distHome
    } else if (accommodationPolicy.value === 'HOME_ONLY' || distHome < 105) {
      totalKm += distHome
      origin = homeCoords
    }
  })
  return totalKm
}

const buildAiMultiDayPlan = async (pooledStops, homeOriginWaypoint, initialHomeCoords, anchorDateIso, absenceSet, allowWeekend) => {
  let homeCoords = { ...initialHomeCoords }
  let orderedStops = []

  if (pooledStops.length <= 25) {
    try {
      const globalData = await requestGoogleRoute(
        homeOriginWaypoint,
        homeOriginWaypoint,
        pooledStops.map(toRouteWaypoint),
        true
      )
      const gRoute = globalData?.routes?.[0]
      if (gRoute && Array.isArray(gRoute.legs) && gRoute.legs.length >= pooledStops.length) {
        if (gRoute.legs[0]?.startLocation?.latLng) {
          homeCoords = {
            lat: gRoute.legs[0].startLocation.latLng.latitude,
            lng: gRoute.legs[0].startLocation.latLng.longitude
          }
        }
        const optIdx = Array.isArray(gRoute.optimizedIntermediateWaypointIndex) &&
          gRoute.optimizedIntermediateWaypointIndex.length === pooledStops.length
          ? gRoute.optimizedIntermediateWaypointIndex
          : pooledStops.map((_, i) => i)

        orderedStops = optIdx.map((origIdx, seqIdx) => {
          const baseStop = pooledStops[origIdx]
          const leg = gRoute.legs[seqIdx]
          const endLL = leg?.endLocation?.latLng
          const resolvedCoords = endLL
            ? { lat: endLL.latitude, lng: endLL.longitude }
            : { lat: baseStop.approxLat ?? homeCoords.lat, lng: baseStop.approxLng ?? homeCoords.lng }

          return {
            ...baseStop,
            lat: resolvedCoords.lat,
            lng: resolvedCoords.lng,
            approxLat: resolvedCoords.lat,
            approxLng: resolvedCoords.lng,
            resolvedCoords,
            fromPrevDriveSec: parseInt(String(leg?.duration || '0').replace('s', ''), 10) || 0,
            fromPrevMeters: leg?.distanceMeters || 0
          }
        })
      }
    } catch (e) {
      console.warn('Fallback do lokalnego 2-Opt TSP:', e)
    }
  }

  if (orderedStops.length === 0) {
    orderedStops = solveLocalTsp2Opt(homeCoords, pooledStops)
  }

  const originalChaosKm = estimateOriginalScheduleKm(homeCoords, orderedStops)

  const maxShiftSec = (Number(maxDailyHours.value) || 10) * 3600
  const workSecPerStop = (Number(serviceHoursPerStop.value) || 2) * 3600

  const plannedDays = []
  let curDate = getNextWorkingDateIso(anchorDateIso, absenceSet, allowWeekend)
  let originType = 'HOME'
  let dayStops = []
  let dayDriveSec = 0
  let dayWorkSec = 0

  for (let i = 0; i < orderedStops.length; i++) {
    const stop = orderedStops[i]
    let driveSec = stop.fromPrevDriveSec

    if (dayStops.length === 0) {
      driveSec = (i === 0 || originType === 'HOTEL')
        ? stop.fromPrevDriveSec
        : estimateRoadMetrics(homeCoords, stop.resolvedCoords).sec
    }

    const mandatoryReturnSec = (accommodationPolicy.value === 'HOME_ONLY' && includeReturnToBase.value)
      ? estimateRoadMetrics(stop.resolvedCoords, homeCoords).sec
      : 0

    const projectedSec = dayDriveSec + driveSec + dayWorkSec + workSecPerStop + mandatoryReturnSec

    if (dayStops.length > 0 && projectedSec > maxShiftSec) {
      const lastStop = dayStops[dayStops.length - 1]
      const nextDate = getNextWorkingDateIso(addDaysToIso(curDate, 1), absenceSet, allowWeekend)
      const gapDays = diffDaysIso(curDate, nextDate)

      const toHome = estimateRoadMetrics(lastStop.resolvedCoords, homeCoords)
      const homeToNext = estimateRoadMetrics(homeCoords, stop.resolvedCoords)
      const directKm = (stop.fromPrevMeters || 0) / 1000
      const detourKm = toHome.km + homeToNext.km - directKm

      const shouldSleepInHotel =
        accommodationPolicy.value === 'SMART_HOTEL' &&
        (gapDays <= 1 || toHome.km > 420) &&
        toHome.km > 95 &&
        (detourKm > 100 || (dayDriveSec + dayWorkSec + toHome.sec) > maxShiftSec + 2700)

      plannedDays.push({
        date: curDate,
        routePoints: dayStops,
        aiDecided: true,
        aiHotelTonight: shouldSleepInHotel,
        aiSavedKmTonight: shouldSleepInHotel ? Math.max(0, Math.round(detourKm)) : 0
      })

      curDate = nextDate
      originType = shouldSleepInHotel ? 'HOTEL' : 'HOME'
      dayStops = []
      dayDriveSec = 0
      dayWorkSec = 0

      driveSec = originType === 'HOTEL'
        ? stop.fromPrevDriveSec
        : estimateRoadMetrics(homeCoords, stop.resolvedCoords).sec
    }

    dayStops.push(stop)
    dayDriveSec += driveSec
    dayWorkSec += workSecPerStop
  }

  if (dayStops.length > 0) {
    plannedDays.push({
      date: curDate,
      routePoints: dayStops,
      aiDecided: true,
      aiHotelTonight: false,
      aiSavedKmTonight: 0
    })
  }

  return { plannedDays, homeCoords, originalChaosKm }
}

const calculateOptimalRoute = async () => {
  errorMessage.value = ''
  totalHotelsSuggested.value = 0
  estimatedKmSaved.value = 0
  aiPlanMeta.value = null
  aiAppliedFlash.value = false
  activeDayTab.value = 'ALL'

  if (!mapInstance) return
  isCalculating.value = true
  clearAllMapObjects()

  const activeTechId = effectiveSelectedTechId.value || document.getElementById('route-tech-select')?.value || ''
  const activeStartType = props.startType || document.getElementById('route-start-select')?.value || 'ZG'
  const activeCustomAddr = (props.customStartAddress || document.getElementById('route-custom-address')?.value || '').trim()
  const activeFrom = effectiveDateFrom.value
  const activeTo = effectiveDateTo.value

  if (!activeTechId && adHocStops.value.length === 0) {
    errorMessage.value = 'Wybierz technika z listy u góry lub dodaj zgłoszenia z Backlogu na mapie.'
    isCalculating.value = false
    renderBacklogMarkers()
    return
  }

  const pad2 = n => String(n).padStart(2, '0')
  const toIso = dt => `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`

  let technicianEvents = []
  const techAbsenceDates = new Set()

  if (activeTechId) {
    const techObj = props.techs.find(t =>
      String(t.id) === String(activeTechId) ||
      String(t.name || '').toLowerCase().trim() === String(activeTechId).toLowerCase().trim()
    )
    const techIdNorm = String(techObj?.id || activeTechId).toLowerCase().trim()
    const techNameNorm = String(techObj?.name || activeTechId).toLowerCase().trim()

    props.calendarEvents.forEach(ev => {
      const evTech = String(ev.technician_id || '').toLowerCase().trim()
      const evTechExt = String(ev.extendedProps?.technicianName || '').toLowerCase().trim()
      const isMatch = (techIdNorm && evTech === techIdNorm) || (techNameNorm && (evTech === techNameNorm || evTechExt === techNameNorm))
      if (!isMatch) return

      const evType = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase()
      if (evType === 'absence') {
        const sIso = String(ev.start_time || '').slice(0, 10)
        const eIso = String(ev.end_time || sIso).slice(0, 10)
        if (sIso) {
          let cur = sIso
          for (let g = 0; g < 60 && cur <= eIso; g++) {
            techAbsenceDates.add(cur)
            cur = addDaysToIso(cur, 1)
          }
        }
        return
      }
      technicianEvents.push(ev)
    })
  }

  const groupedByDate = {}
  technicianEvents.forEach(ev => {
    if (!ev.start_time) return
    const d = new Date(String(ev.start_time).replace(' ', 'T'))
    if (isNaN(d.getTime())) return
    const dStr = toIso(d)
    if (activeFrom && dStr < activeFrom) return
    if (activeTo && dStr > activeTo) return
    if (!groupedByDate[dStr]) groupedByDate[dStr] = []
    groupedByDate[dStr].push(ev)
  })

  adHocStops.value.forEach(ad => {
    if (activeFrom && ad.date < activeFrom) return
    if (activeTo && ad.date > activeTo) return
    if (!groupedByDate[ad.date]) groupedByDate[ad.date] = []
  })

  const sortedDates = Object.keys(groupedByDate).sort().slice(0, 14)
  if (sortedDates.length === 0) {
    isCalculating.value = false
    renderBacklogMarkers()
    return
  }

  let userGpsCoords = null
  if (activeStartType === 'GPS') {
    try {
      userGpsCoords = await getCurrentGpsPosition()
    } catch (gpsErr) {
      errorMessage.value = gpsErr.message
      isCalculating.value = false
      renderBacklogMarkers()
      return
    }
  }

  let homeBaseCoords = { lat: 51.9356, lng: 15.5062 }
  let homeOriginWaypoint = { address: 'Rozwojowa 9, Nowy Kisielin, Zielona Góra, Polska' }
  let homeBaseLabel = 'Biuro EKOEN Zielona Góra'

  if (activeStartType === 'WAW') {
    homeBaseCoords = { lat: 52.1815, lng: 20.9961 }
    homeOriginWaypoint = { address: 'Postępu 13, Warszawa, Polska' }
    homeBaseLabel = 'Biuro EKOEN Warszawa'
  } else if (activeStartType === 'GPS' && userGpsCoords) {
    homeBaseCoords = { lat: userGpsCoords.lat, lng: userGpsCoords.lng }
    homeOriginWaypoint = { location: { latLng: { latitude: userGpsCoords.lat, longitude: userGpsCoords.lng } } }
    homeBaseLabel = `Twoja lokalizacja GPS (${userGpsCoords.lat.toFixed(4)}, ${userGpsCoords.lng.toFixed(4)})`
  } else if (activeStartType === 'CUSTOM' && activeCustomAddr) {
    homeOriginWaypoint = { address: activeCustomAddr }
    homeBaseLabel = activeCustomAddr
  }

  const rawDaysData = []
  const allPooledStops = []
  let instanceCounter = 1

  sortedDates.forEach(date => {
    const events = groupedByDate[date] || []
    const dayPoints = []
    const seenInDay = new Set()

    events.forEach(ev => {
      const cleanTid = String(ev.ticket_id || '').replace(/^#/, '').trim().toLowerCase()
      const ticket = cleanTid
        ? props.tickets.find(t => {
            const cands = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code, t.t_id, t.t_code]
              .filter(Boolean)
              .map(x => String(x).replace(/^#/, '').trim().toLowerCase())
            return cands.includes(cleanTid)
          })
        : null

      const qpFromTitle = ((String(ev.title || '').match(/QP-\d+/i)) || [])[0] || ''
      const stationFallback = (!ticket && qpFromTitle)
        ? props.stations.find(s => getShortQpCode(s.public_id || s.name || '') === qpFromTitle.toUpperCase())
        : null

      const pt = buildRoutePointFromTicket(ticket || (qpFromTitle ? { qp_id: qpFromTitle } : null), stationFallback, ev.description || ev.title)
      if (!pt) return
      if (excludedStopKeys.value.includes(pt.stopKey)) return

      const dedupKey = `${pt.stopKey}::${cleanTid || ev.id}`
      if (seenInDay.has(dedupKey)) return
      seenInDay.add(dedupKey)

      const enrichedPt = {
        ...pt,
        stopInstanceKey: `${pt.stopKey}#${instanceCounter++}`,
        sourceEvent: ev,
        originalDate: date,
        isAdHoc: false,
        savedInHarm: true
      }
      dayPoints.push(enrichedPt)
      allPooledStops.push(enrichedPt)
    })

    adHocStops.value
      .filter(ad => ad.date === date)
      .forEach(ad => {
        const enrichedAd = {
          ...ad.pointData,
          stopInstanceKey: `${ad.stopKey}#ad_${instanceCounter++}`,
          sourceEvent: null,
          originalDate: ad.date,
          isAdHoc: true,
          savedInHarm: Boolean(ad.savedInHarm)
        }
        dayPoints.push(enrichedAd)
        allPooledStops.push(enrichedAd)
      })

    if (dayPoints.length > 0) {
      rawDaysData.push({ date, routePoints: dayPoints })
    }
  })

  if (allPooledStops.length === 0) {
    errorMessage.value = excludedStopKeys.value.length > 0
      ? 'Wszystkie wizyty w tym okresie zostały tymczasowo pominięte.'
      : 'Wizyty nie posiadają przypisanego adresu ani współrzędnych stacji.'
    isCalculating.value = false
    renderBacklogMarkers()
    return
  }

  let daysData = rawDaysData
  let originalChaosKm = 0
  const hasManualOverrides = Object.keys(manualOrderByDate.value).length > 0

  if (optimizationMode.value === 'AI_TOUR' && !hasManualOverrides) {
    const todayStr = todayIsoStr()
    const earliestOrig = sortedDates[0]
    const anchorIso = (activeFrom && activeFrom >= todayStr)
      ? activeFrom
      : (earliestOrig || activeFrom || todayStr)

    const hadWeekendJobs = sortedDates.some(d => {
      const [y, m, day] = d.split('-').map(Number)
      const dw = new Date(y, m - 1, day).getDay()
      return dw === 0 || dw === 6
    })

    const aiBuilt = await buildAiMultiDayPlan(
      allPooledStops,
      homeOriginWaypoint,
      homeBaseCoords,
      anchorIso,
      techAbsenceDates,
      hadWeekendJobs && sortedDates.length === 1
    )
    daysData = aiBuilt.plannedDays
    homeBaseCoords = aiBuilt.homeCoords
    originalChaosKm = aiBuilt.originalChaosKm
  }

  globalBounds = new window.google.maps.LatLngBounds()
  let carriedOverOrigin = null
  let carriedOverCity = ''
  const serviceSecPerStop = (Number(serviceHoursPerStop.value) || 2) * 3600

  for (let dIdx = 0; dIdx < daysData.length; dIdx++) {
    const dayEntry = daysData[dIdx]
    const currentDate = dayEntry.date
    const dayColor = resolveDayColor(dIdx)

    const manualKeys = manualOrderByDate.value[currentDate]
    const isManualOrder = Array.isArray(manualKeys) && manualKeys.length > 0
    const routePoints = isManualOrder
      ? [...dayEntry.routePoints].sort((a, b) => {
          const ia = manualKeys.indexOf(a.stopInstanceKey || a.stopKey)
          const ib = manualKeys.indexOf(b.stopInstanceKey || b.stopKey)
          return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib)
        })
      : dayEntry.routePoints

    const shouldOptimizeInsideDay = !isManualOrder && !dayEntry.aiDecided

    let dayOriginWaypoint = homeOriginWaypoint
    let dayOriginLabel = homeBaseLabel
    let isHotelStart = false

    if (accommodationPolicy.value === 'SMART_HOTEL' && carriedOverOrigin) {
      dayOriginWaypoint = carriedOverOrigin
      dayOriginLabel = `Nocleg: ${carriedOverCity}`
      isHotelStart = true
      carriedOverOrigin = null
    }

    let farthestIdx = routePoints.length - 1
    if (shouldOptimizeInsideDay) {
      let maxDist = -1
      routePoints.forEach((pt, idx) => {
        if (pt.approxLat !== null && pt.approxLng !== null) {
          const d = getDistanceBetweenCoords(homeBaseCoords.lat, homeBaseCoords.lng, pt.approxLat, pt.approxLng)
          if (d > maxDist) { maxDist = d; farthestIdx = idx }
        } else if (maxDist < 0) {
          farthestIdx = idx
        }
      })
    }

    const nextDayEntry = daysData[dIdx + 1]
    let isRoundTripToHome = includeReturnToBase.value
    let hotelTriggeredTonight = false

    if (dayEntry.aiDecided) {
      if (dayEntry.aiHotelTonight) {
        isRoundTripToHome = false
        hotelTriggeredTonight = true
        totalHotelsSuggested.value++
        estimatedKmSaved.value += (dayEntry.aiSavedKmTonight || 0)
      } else {
        isRoundTripToHome = includeReturnToBase.value
      }
    } else {
      const canConsiderHotelTonight =
        plannerMode.value === 'WEEK' &&
        accommodationPolicy.value === 'SMART_HOTEL' &&
        Boolean(nextDayEntry)
      if (canConsiderHotelTonight) isRoundTripToHome = false
    }

    let route = null
    let stationStopsOrder = []

    try {
      if (!isRoundTripToHome) {
        const destPt = routePoints[farthestIdx]
        const interData = routePoints.filter((_, idx) => idx !== farthestIdx)
        const data = await requestGoogleRoute(
          dayOriginWaypoint,
          toRouteWaypoint(destPt),
          interData.map(toRouteWaypoint),
          shouldOptimizeInsideDay
        )

        if (data.error) {
          errorMessage.value = `Błąd Google Routes (${currentDate}): ${data.error.message || 'Nie udało się wyznaczyć trasy.'}`
          continue
        }
        if (!data.routes || data.routes.length === 0) continue

        route = data.routes[0]
        const optIndices = shouldOptimizeInsideDay ? route.optimizedIntermediateWaypointIndex : null
        stationStopsOrder = interData.map((_, i) => interData[optIndices ? optIndices[i] : i])
        stationStopsOrder.push(destPt)

        if (!isHotelStart && activeStartType === 'CUSTOM' && route.legs?.[0]?.startLocation?.latLng) {
          homeBaseCoords = {
            lat: route.legs[0].startLocation.latLng.latitude,
            lng: route.legs[0].startLocation.latLng.longitude
          }
        }

        if (dayEntry.aiDecided && hotelTriggeredTonight && route.legs?.length > 0) {
          const lastLegEnd = route.legs[route.legs.length - 1].endLocation.latLng
          carriedOverOrigin = { location: { latLng: { latitude: lastLegEnd.latitude, longitude: lastLegEnd.longitude } } }
          carriedOverCity = destPt.city || destPt.qpLabel || 'Hotel w trasie'
        } else if (!dayEntry.aiDecided && nextDayEntry && accommodationPolicy.value === 'SMART_HOTEL' && route.legs?.length > 0) {
          const lastLegEnd = route.legs[route.legs.length - 1].endLocation.latLng
          const currentEndCity = (destPt.city || '').toLowerCase().trim()
          const distToBase = getDistanceBetweenCoords(lastLegEnd.latitude, lastLegEnd.longitude, homeBaseCoords.lat, homeBaseCoords.lng)

          const isNextNear = nextDayEntry.routePoints.some(nPt => {
            const nCity = (nPt.city || '').toLowerCase().trim()
            if (currentEndCity && nCity && (currentEndCity.includes(nCity) || nCity.includes(currentEndCity))) return true
            if (nPt.approxLat !== null && nPt.approxLng !== null) {
              return getDistanceBetweenCoords(lastLegEnd.latitude, lastLegEnd.longitude, nPt.approxLat, nPt.approxLng) < 120
            }
            return distToBase > 150
          })

          if (distToBase > 120 && isNextNear) {
            hotelTriggeredTonight = true
            totalHotelsSuggested.value++
            estimatedKmSaved.value += Math.round(distToBase * 1.8)
            carriedOverOrigin = { location: { latLng: { latitude: lastLegEnd.latitude, longitude: lastLegEnd.longitude } } }
            carriedOverCity = destPt.city || destPt.qpLabel || 'Hotel w trasie'
          } else if (includeReturnToBase.value) {
            isRoundTripToHome = true
          }
        }
      }

      if (isRoundTripToHome) {
        const data = await requestGoogleRoute(
          dayOriginWaypoint,
          homeOriginWaypoint,
          routePoints.map(toRouteWaypoint),
          shouldOptimizeInsideDay
        )
        if (data.error) {
          errorMessage.value = `Błąd Google Routes (${currentDate}): ${data.error.message || 'Nie udało się wyznaczyć pętli powrotnej.'}`
          continue
        }
        if (!data.routes || data.routes.length === 0) continue

        route = data.routes[0]
        const optIndices = shouldOptimizeInsideDay ? route.optimizedIntermediateWaypointIndex : null
        stationStopsOrder = routePoints.map((_, i) => routePoints[optIndices ? optIndices[i] : i])
      }

      if (!route || !route.legs || route.legs.length === 0) continue

      const decodedCoords = decodePolyline(route.polyline.encodedPolyline)
      const dayBounds = new window.google.maps.LatLngBounds()
      decodedCoords.forEach(c => {
        dayBounds.extend(c)
        globalBounds.extend(c)
      })

      const poly = new window.google.maps.Polyline({
        path: decodedCoords,
        geodesic: true,
        strokeColor: dayColor,
        strokeOpacity: 0.9,
        strokeWeight: 6,
        map: mapInstance
      })
      globalPolylines.push(poly)

      const dayMarkers = []
      const dayInfoWindows = []
      const daySteps = []
      const orderedDayCoords = []

      const startLoc = {
        lat: route.legs[0].startLocation.latLng.latitude,
        lng: route.legs[0].startLocation.latLng.longitude
      }
      orderedDayCoords.push(startLoc)

      if (!isHotelStart && activeStartType === 'CUSTOM') {
        homeBaseCoords = startLoc
      }

      const startMarker = new window.google.maps.Marker({
        position: startLoc,
        map: mapInstance,
        icon: {
          url: createCustomPinSvg('S', isHotelStart ? '#d97706' : activeAccentHex.value),
          scaledSize: new window.google.maps.Size(34, 42),
          anchor: new window.google.maps.Point(17, 42)
        },
        title: dayOriginLabel,
        zIndex: 1000
      })
      dayMarkers.push(startMarker)
      globalMarkers.push(startMarker)

      daySteps.push({
        isStartPoint: true,
        isHotelStart,
        label: `08:00 • ${dayOriginLabel}`,
        marker: markRaw(startMarker)
      })

      let clockCursorSec = 8 * 3600

      route.legs.forEach((leg, lIdx) => {
        const isReturnLeg = isRoundTripToHome && (lIdx === route.legs.length - 1)
        const legSec = parseInt(String(leg.duration).replace('s', ''), 10) || 0
        const legMeters = leg.distanceMeters || 0
        const legDistTxt = legMeters >= 1000 ? `${(legMeters / 1000).toFixed(1)} km` : `${legMeters} m`
        const isSame = legMeters < 50
        const endPos = {
          lat: leg.endLocation.latLng.latitude,
          lng: leg.endLocation.latLng.longitude
        }
        orderedDayCoords.push(endPos)

        clockCursorSec += legSec
        const arrivalClock = formatClockTimeFromSec(clockCursorSec)

        const prevLoc = lIdx === 0
          ? startLoc
          : { lat: route.legs[lIdx - 1].endLocation.latLng.latitude, lng: route.legs[lIdx - 1].endLocation.latLng.longitude }
        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${prevLoc.lat},${prevLoc.lng}&destination=${endPos.lat},${endPos.lng}&travelmode=driving`

        if (isReturnLeg) {
          daySteps.push({
            isReturnPoint: true,
            label: `${arrivalClock} • ${homeBaseLabel}`,
            legDuration: formatDuration(legSec),
            legDistanceText: legDistTxt,
            googleMapsUrl,
            marker: markRaw(startMarker)
          })
          return
        }

        const departClock = formatClockTimeFromSec(clockCursorSec + serviceSecPerStop)
        clockCursorSec += serviceSecPerStop

        const stepData = stationStopsOrder[lIdx]
        const stopNumber = lIdx + 1
        const pinColor = stepData.isAdHoc && !stepData.savedInHarm ? '#059669' : dayColor

        const movedFromLabel = (stepData.originalDate && stepData.originalDate !== currentDate)
          ? new Date(`${stepData.originalDate}T12:00:00`).toLocaleDateString('pl-PL', { weekday: 'short', day: '2-digit', month: '2-digit' })
          : ''

        const marker = new window.google.maps.Marker({
          position: endPos,
          map: mapInstance,
          icon: {
            url: createCustomPinSvg(String(stopNumber), pinColor),
            scaledSize: new window.google.maps.Size(34, 42),
            anchor: new window.google.maps.Point(17, 42)
          },
          title: `${stepData.qpLabel}${stepData.ticketCodeLabel ? ' (#' + stepData.ticketCodeLabel + ')' : ''}`,
          zIndex: 1001 + lIdx
        })

        // Jawne jasne tło i ciemny tekst wewnątrz dymka Google Maps (100% czytelności niezależnie od motywu)
        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="font-family: inherit; padding: 4px; min-width: 215px; background: #ffffff; color: #0f172a;">
              <div style="font-weight: 800; color: ${pinColor}; margin-bottom: 2px;">${stopNumber}. ${stepData.qpLabel} | ${currentDate} (${arrivalClock}–${departClock})</div>
              <div style="font-size: 11px; font-weight: 700; color: #1e293b;">${stepData.displayAddress}</div>
              <div style="font-size: 10px; color: #475569; margin-top: 4px; background: #f8fafc; padding: 5px; border-radius: 6px; border: 1px solid #e2e8f0;">
                ${stepData.issueDescription}
              </div>
            </div>
          `
        })

        marker.addListener('click', () => {
          globalInfoWindows.forEach(iw => iw.close())
          infoWindow.open({ anchor: marker, map: mapInstance })
        })
        dayMarkers.push(marker)
        dayInfoWindows.push(infoWindow)
        globalMarkers.push(marker)
        globalInfoWindows.push(infoWindow)

        const navSteps = (leg.steps || []).map(s => ({
          instruction: s.navigationInstruction?.instructions || 'Jedź trasą',
          maneuver: s.navigationInstruction?.maneuver || '',
          distanceText: (s.distanceMeters >= 1000) ? `${(s.distanceMeters / 1000).toFixed(1)} km` : `${s.distanceMeters} m`
        }))

        daySteps.push({
          ...stepData,
          stopNumber,
          totalDayStops: stationStopsOrder.length,
          dayDate: currentDate,
          timeWindowLabel: `${arrivalClock}–${departClock}`,
          plannedStartIso: `${currentDate}T${arrivalClock}:00`,
          plannedEndIso: `${currentDate}T${departClock}:00`,
          movedFromLabel,
          legDuration: isSame ? 'Na miejscu' : formatDuration(legSec),
          legDistanceText: isSame ? '' : legDistTxt,
          isSameLocation: isSame,
          isSuggestedHotelAfter: false,
          navigationSteps: navSteps,
          showNav: false,
          googleMapsUrl,
          marker: markRaw(marker),
          infoWindow: markRaw(infoWindow)
        })
      })

      if (hotelTriggeredTonight && daySteps.length > 1) {
        daySteps[daySteps.length - 1].isSuggestedHotelAfter = true
      }

      const totalDaySec = parseInt(String(route.duration).replace('s', ''), 10) || 0
      const totalDayWorkSec = stationStopsOrder.length * serviceSecPerStop
      const totalDayMeters = route.distanceMeters || 0
      const formattedDayName = new Date(`${currentDate}T12:00:00`).toLocaleDateString('pl-PL', {
        weekday: 'short',
        day: 'numeric',
        month: 'numeric'
      })

      dayMapObjects.push({
        polyline: poly,
        markers: dayMarkers,
        infoWindows: dayInfoWindows,
        bounds: dayBounds
      })

      weekSchedule.value.push({
        date: currentDate,
        dateName: formattedDayName,
        color: dayColor,
        isManualOrder,
        stopKeysOrder: stationStopsOrder.map(s => s.stopInstanceKey || s.stopKey),
        polyline: markRaw(poly),
        markers: dayMarkers.map(m => markRaw(m)),
        infoWindows: dayInfoWindows.map(iw => markRaw(iw)),
        steps: daySteps,
        bounds: markRaw(dayBounds),
        taskCount: stationStopsOrder.length,
        distanceMeters: totalDayMeters,
        durationSec: totalDaySec,
        dayStatsText: `${(totalDayMeters / 1000).toFixed(0)} km • Jazda ${formatDuration(totalDaySec)} + Serwis ${formatDuration(totalDayWorkSec)}`,
        fullDayMapsUrls: buildFullDayGoogleMapsUrls(orderedDayCoords, formattedDayName)
      })
    } catch (e) {
      console.error(`Błąd trasy dla dnia ${currentDate}:`, e)
      errorMessage.value = `Błąd wyznaczania trasy (${currentDate}): ${e.message || e}`
    }
  }

  if (weekSchedule.value.length > 0) {
    updateMapVisibility()
    const sumMeters = weekSchedule.value.reduce((acc, d) => acc + (d.distanceMeters || 0), 0)
    const sumStops = weekSchedule.value.reduce((acc, d) => acc + (d.taskCount || 0), 0)
    const aiTotalKm = sumMeters / 1000

    let movedCount = 0
    weekSchedule.value.forEach(d => {
      d.steps.forEach(st => {
        if (!st.isStartPoint && !st.isReturnPoint && st.originalDate && st.originalDate !== d.date) {
          movedCount++
        }
      })
    })

    aiPlanMeta.value = {
      movedCount,
      kmSavedVsOriginal: originalChaosKm > 0 ? Math.max(0, Math.round(originalChaosKm - aiTotalKm)) : 0
    }

    emit('route-calculated', {
      weekKey: props.weekKey,
      techId: activeTechId,
      distanceText: `${aiTotalKm.toFixed(0)} km`,
      stopsCount: sumStops
    })
  }

  isCalculating.value = false
  renderBacklogMarkers()
}

const applyAiPlanToSchedule = async () => {
  const activeTechId = effectiveSelectedTechId.value || document.getElementById('route-tech-select')?.value || ''
  if (!activeTechId || weekSchedule.value.length === 0) return

  isApplyingAiPlan.value = true
  try {
    for (const day of weekSchedule.value) {
      for (const step of day.steps) {
        if (step.isStartPoint || step.isReturnPoint) continue

        if (step.sourceEvent && step.sourceEvent.id) {
          const cleanOrig = { ...step.sourceEvent }
          delete cleanOrig.extendedProps
          delete cleanOrig.computedStyle

          scheduleStore.saveEventToCloud({
            ...cleanOrig,
            technician_id: activeTechId,
            start_time: step.plannedStartIso || `${day.date}T08:00:00`,
            end_time: step.plannedEndIso || `${day.date}T10:00:00`,
            all_day: 'NIE'
          })
          step.originalDate = day.date
          step.movedFromLabel = ''
        } else if (step.isAdHoc && !step.savedInHarm) {
          const t = step.ticket || {}
          scheduleStore.saveEventToCloud({
            id: `temp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
            ticket_id: String(t.ticket_code || t.ekoen_code || t.ticket_number || t.id || ''),
            technician_id: activeTechId,
            title: [step.qpLabel !== 'ZLECENIE' ? step.qpLabel : '', step.city, t.title || t.subject || ''].filter(Boolean).join(' • ') || 'Wizyta serwisowa',
            description: step.issueDescription || '',
            start_time: step.plannedStartIso || `${day.date}T08:00:00`,
            end_time: step.plannedEndIso || `${day.date}T10:00:00`,
            event_type: 'service',
            event_subtype: t.category || 'Awaria',
            all_day: 'NIE'
          })
          step.savedInHarm = true
          const adEntry = adHocStops.value.find(a => a.stopKey === step.stopKey)
          if (adEntry) adEntry.savedInHarm = true
        }
      }
    }

    if (aiPlanMeta.value) aiPlanMeta.value.movedCount = 0
    aiAppliedFlash.value = true
    showToast('Zapisano zoptymalizowany plan AI w Harmonogramie!')
    setTimeout(() => { aiAppliedFlash.value = false }, 3500)
  } finally {
    isApplyingAiPlan.value = false
  }
}

const focusStep = (step) => {
  if (step && step.marker && mapInstance) {
    if (isBelowLg.value && isMobileSheetExpanded.value) {
      isMobileSheetExpanded.value = false
    }
    globalInfoWindows.forEach(iw => iw.close())
    mapInstance.panTo(step.marker.getPosition())
    mapInstance.setZoom(13)
    if (isBelowLg.value && !isPanelCollapsed.value) {
      mapInstance.panBy(0, 95)
    }
    if (step.infoWindow) step.infoWindow.open({ anchor: step.marker, map: mapInstance })
  }
}

const formatDuration = (sec) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

const saveAllAdHocStopsToSchedule = async () => {
  let savedAny = false
  for (let i = 0; i < adHocStops.value.length; i++) {
    const entry = adHocStops.value[i]
    if (!entry.savedInHarm) {
      const ok = await persistStopInHarmonogram(entry.pointData, entry.date, i + 1)
      if (ok) {
        entry.savedInHarm = true
        savedAny = true
      }
    }
  }
  if (savedAny) showToast('Zapisano wszystkie symulowane wizyty w Harmonogramie!')
  await calculateOptimalRoute()
}

const copyItineraryToClipboard = async () => {
  const sections = displayedDaySections.value
  if (!sections.length) return

  const lines = []
  sections.forEach(day => {
    lines.push(`=== TRASA: ${day.dateName.toUpperCase()} (${day.date}) — ${day.dayStatsText} ===`)
    day.steps.forEach(st => {
      if (st.isStartPoint) {
        lines.push(`[START] ${st.label}`)
      } else if (st.isReturnPoint) {
        lines.push(`[POWRÓT] ${st.label} (${st.legDistanceText}, ${st.legDuration})`)
      } else {
        lines.push(`${st.stopNumber}. ${st.qpLabel}${st.ticketCodeLabel ? ' (#' + st.ticketCodeLabel + ')' : ''} — ${st.displayAddress} [${st.legDistanceText || '0 km'}, ${st.legDuration}]`)
      }
    })
    if (day.fullDayMapsUrls?.[0]?.url) {
      lines.push(`Nawigacja Google Maps: ${day.fullDayMapsUrls[0].url}`)
    }
    lines.push('')
  })

  await navigator.clipboard?.writeText(lines.join('\n').trim())
  copySuccessFlash.value = true
  showToast('Skopiowano rozpiskę trasy do schowka!', 2200)
  setTimeout(() => { copySuccessFlash.value = false }, 2200)
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadLogisticsPrefs()
})

const handleMobileBackStep = () => {
  if (selectedBacklogItem.value) {
    selectedBacklogItem.value = null
    return true
  }
  if (showBacklogDropdown.value) {
    showBacklogDropdown.value = false
    return true
  }
  if (isBelowLg.value && isMobileSheetExpanded.value) {
    isMobileSheetExpanded.value = false
    return true
  }
  if (isBelowLg.value && !isPanelCollapsed.value) {
    isPanelCollapsed.value = true
    return true
  }
  return false
}

defineExpose({
  calculateOptimalRoute,
  handleMobileBackStep
})

const backlogBarTopPx = ref(78)
let topBarResizeObs = null

const syncTopBarOffset = () => {
  const el = document.getElementById('map-top-controls-bar')
  if (el) {
    backlogBarTopPx.value = Math.max(66, el.offsetTop + el.offsetHeight + 10)
  }
}

onMounted(() => {
  loadLogisticsPrefs()
  consumePendingJumpContext()
  window.addEventListener('resize', handleLogisticsResize)
  window.addEventListener('ekoen:open-logistics', onExternalLogisticsJump)
  setTimeout(() => {
    syncTopBarOffset()
    const topEl = document.getElementById('map-top-controls-bar')
    if (topEl && typeof ResizeObserver !== 'undefined') {
      topBarResizeObs = new ResizeObserver(syncTopBarOffset)
      topBarResizeObs.observe(topEl)
    }
  }, 50)
  setTimeout(initGoogleMaps, 200)
})

onBeforeUnmount(() => {
  if (topBarResizeObs) {
    topBarResizeObs.disconnect()
    topBarResizeObs = null
  }
  window.removeEventListener('resize', handleLogisticsResize)
  window.removeEventListener('ekoen:open-logistics', onExternalLogisticsJump)
  if (autoRecalcTimer) clearTimeout(autoRecalcTimer)
  clearAllMapObjects()
  clearBacklogMarkers()
})
</script>

<style scoped>
.route-custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.route-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.route-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.route-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }

@keyframes routePulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes routeBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.route-card) { animation: routePulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.route-card) { animation: routeBreathe 5s ease-in-out infinite; }
</style>