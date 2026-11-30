<template>
  <div
    class="absolute inset-0 flex z-0 overflow-hidden animate-fadeIn font-sans"
    :class="isDark ? 'ekoen-logistics-dark bg-slate-950' : 'bg-slate-50'"
  >
    <!-- ================================================================ -->
    <!-- LEWA STRONA: MAPA GOOGLE + WARSTWA BACKLOGU                      -->
    <!-- ================================================================ -->
    <div class="flex-1 h-full relative bg-slate-200 min-w-0">
      <div ref="googleMapRef" class="absolute inset-0 w-full h-full"></div>

      <!-- Ekran ładowania mapy -->
      <div v-if="isMapLoading" class="absolute inset-0 z-10 bg-slate-50 flex flex-col items-center justify-center">
        <div class="animate-spin rounded-full h-11 w-11 border-b-4 border-[#58b347] mb-3.5"></div>
        <p class="text-[11px] font-black text-slate-400 uppercase tracking-widest">Inicjalizacja silnika tras Google...</p>
      </div>

      <!-- PASEK BACKLOGU ZGŁOSZEŃ NA MAPIE (pod górnym paskiem wyboru) -->
      <div
        v-if="!isMapLoading"
        class="absolute top-[78px] left-6 z-20 flex items-center gap-2 flex-wrap max-w-[calc(100%-3rem)] transition-transform duration-300 ease-out"
        :class="isSidebarExpanded ? 'translate-x-[184px]' : 'translate-x-0'"
      >
        <button
          type="button"
          @click="toggleBacklogLayer"
          class="h-9 px-3.5 rounded-xl border shadow-md backdrop-blur-md text-[11px] font-black uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer"
          :class="showBacklogPins
            ? 'bg-slate-900/95 text-white border-slate-800'
            : 'bg-white/95 text-slate-600 border-slate-200 hover:bg-white'"
        >
          <span class="w-2.5 h-2.5 rounded-full" :class="showBacklogPins ? 'bg-red-500 animate-pulse' : 'bg-slate-300'"></span>
          <span>Backlog na mapie ({{ filteredBacklogItems.length }})</span>
        </button>

        <button
          v-if="showBacklogPins && selectedTechId"
          type="button"
          @click="backlogOnlySelectedTech = !backlogOnlySelectedTech"
          class="h-9 px-3 rounded-xl border shadow-md backdrop-blur-md text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
          :class="backlogOnlySelectedTech
            ? 'bg-[#58b347] text-white border-[#58b347]'
            : 'bg-white/95 text-slate-600 border-slate-200 hover:bg-white'"
          title="Pokaż tylko zgłoszenia przypisane do wybranego technika"
        >
          {{ backlogOnlySelectedTech ? 'Tylko wybrany technik' : 'Wszyscy technicy' }}
        </button>

        <!-- Szybka wyszukiwarka Backlogu -->
        <div v-if="showBacklogPins" class="relative" @click.stop>
          <input
            v-model="backlogSearchQuery"
            @focus="showBacklogDropdown = true"
            @input="showBacklogDropdown = true"
            type="text"
            placeholder="Szukaj w backlogu (QP, miasto, adres)..."
            class="h-9 w-64 px-3.5 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-md shadow-md text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] focus:bg-white"
          />
          <button
            v-if="backlogSearchQuery"
            type="button"
            @click="backlogSearchQuery = ''"
            class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-black cursor-pointer"
          >✕</button>

          <div
            v-if="showBacklogDropdown && searchedBacklogDropdown.length > 0"
            class="absolute left-0 top-full mt-1.5 w-80 max-h-64 overflow-y-auto route-custom-scrollbar bg-white border border-slate-200 rounded-2xl shadow-2xl z-30 divide-y divide-slate-100"
          >
            <div
              v-for="bItem in searchedBacklogDropdown"
              :key="bItem.stopKey"
              @click="selectBacklogFromSearch(bItem)"
              class="p-2.5 hover:bg-[#f0f7f1] cursor-pointer flex items-start justify-between gap-2 transition-colors"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-[11px] font-black font-mono text-slate-800">{{ bItem.qpLabel }}</span>
                  <span v-if="bItem.ticketCodeLabel" class="text-[10px] font-mono font-bold text-slate-400">#{{ bItem.ticketCodeLabel }}</span>
                  <span
                    v-if="bItem.lat === null"
                    class="text-[8.5px] font-black uppercase px-1.5 py-0.2 rounded bg-violet-50 text-slate-700 border border-violet-200"
                  >
                    Adres zlecenia
                  </span>
                </div>
                <div class="text-[10.5px] font-semibold text-slate-500 truncate mt-0.5">{{ bItem.displayAddress }}</div>
              </div>
              <span class="w-2.5 h-2.5 rounded-full shrink-0 mt-1" :style="{ backgroundColor: bItem.pinColor }"></span>
            </div>
          </div>
        </div>
      </div>

      <!-- KARTA WYBRANEGO ZGŁOSZENIA Z BACKLOGU (poprawiona szerokość w-[360px]) -->
      <div
        v-if="selectedBacklogItem"
        class="absolute top-[126px] left-6 z-30 w-[360px] bg-white/98 backdrop-blur-xl rounded-2xl border border-slate-200 shadow-2xl p-4 space-y-3 animate-fadeIn transition-transform duration-300 ease-out"
        :class="isSidebarExpanded ? 'translate-x-[184px]' : 'translate-x-0'"
        @click.stop
      >
        <div class="flex items-start justify-between gap-2 border-b border-slate-100 pb-2.5">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-xs font-black font-mono text-[#58b347] bg-[#f0f7f1] px-2 py-0.5 rounded-md border border-[#58b347]/30">
                {{ selectedBacklogItem.qpLabel }}
              </span>
              <span v-if="selectedBacklogItem.ticketCodeLabel" class="text-[11px] font-mono font-bold text-slate-500">
                #{{ selectedBacklogItem.ticketCodeLabel }}
              </span>
              <span
                class="text-[9px] font-black uppercase px-2 py-0.5 rounded-md text-white"
                :style="{ backgroundColor: selectedBacklogItem.pinColor }"
              >
                {{ selectedBacklogItem.statusBadge }}
              </span>
            </div>
            <div class="text-[11.5px] font-bold text-slate-700 mt-1.5 leading-snug">
              {{ selectedBacklogItem.displayAddress }}
            </div>
          </div>
          <button
            type="button"
            @click="selectedBacklogItem = null"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >✕</button>
        </div>

        <div class="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 max-h-24 overflow-y-auto route-custom-scrollbar leading-relaxed">
          {{ selectedBacklogItem.issueDescription }}
        </div>

        <div class="flex items-center justify-between gap-2 text-[10.5px] font-bold text-slate-500">
          <span>Dzień w trasie:</span>
          <input
            type="date"
            v-model="adHocTargetDate"
            class="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:border-[#58b347]"
          />
        </div>

        <div class="flex gap-2 pt-0.5">
          <button
            type="button"
            @click="addBacklogItemToRoute(selectedBacklogItem, false)"
            class="flex-1 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
          >
            + Symuluj w trasie
          </button>
          <button
            v-if="selectedTechId"
            type="button"
            @click="addBacklogItemToRoute(selectedBacklogItem, true)"
            class="py-2 px-3 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
            title="Dodaj do trasy i od razu zapisz wizytę w Harmonogramie"
          >
            + Do grafiku
          </button>
        </div>
      </div>

      <!-- DOLNY PRZEŁĄCZNIK WIDOKU DNI NA MAPIE -->
      <div
        v-if="plannerMode === 'WEEK' && weekSchedule.length > 0"
        class="absolute bottom-6 left-6 z-10 bg-white/95 backdrop-blur-md p-2 rounded-2xl border border-slate-200 shadow-xl flex items-center gap-1.5 flex-wrap max-w-xl transition-transform duration-300 ease-out"
        :class="isSidebarExpanded ? 'translate-x-[184px]' : 'translate-x-0'"
      >
        <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Widok trasy:</span>

        <button
          @click="setActiveDayTab('ALL')"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all border cursor-pointer"
          :class="activeDayTab === 'ALL' ? 'bg-[#58b347] text-white border-[#58b347] shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'"
        >
          Wszystkie dni
        </button>

        <button
          v-for="(day, dIdx) in weekSchedule"
          :key="dIdx"
          @click="setActiveDayTab(dIdx)"
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border cursor-pointer"
          :class="activeDayTab === dIdx ? 'bg-slate-900 text-white border-slate-900 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'"
        >
          <span class="w-2.5 h-2.5 rounded-full shadow-2xs" :style="{ backgroundColor: day.color }"></span>
          <span>{{ day.dateName }}</span>
          <span
            class="text-[10px] px-1.5 py-0.2 rounded-full font-black"
            :class="activeDayTab === dIdx ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'"
          >
            {{ day.taskCount }}
          </span>
        </button>
      </div>

      <!-- Przycisk przywrócenia prawego panelu (gdy zwinięty) -->
      <button
        v-if="isPanelCollapsed"
        type="button"
        @click="isPanelCollapsed = false"
        class="absolute top-6 right-6 z-30 h-[42px] px-4 rounded-xl bg-white/95 backdrop-blur-xl border border-slate-200 shadow-xl text-xs font-black uppercase tracking-wider text-slate-800 hover:border-[#58b347] hover:text-[#58b347] flex items-center gap-2 cursor-pointer transition-all"
      >
        <svg class="w-4 h-4 text-[#58b347]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
        <span>Planer trasy ({{ totalActiveStopsCount }})</span>
      </button>
    </div>

    <!-- ================================================================ -->
    <!-- PRAWA STRONA: INTELIGENTNY PANEL PLANERA TRAS EKOEN              -->
    <!-- ================================================================ -->
    <div
      v-show="!isPanelCollapsed"
      class="w-[440px] h-full bg-white shadow-[-10px_0_30px_rgba(0,0,0,0.06)] border-l border-slate-200 flex flex-col z-20 shrink-0"
    >
      <!-- Nagłówek Panelu + Tryby -->
      <div class="p-4 border-b border-slate-100 bg-slate-50/70 shrink-0">
        <div class="flex items-center justify-between gap-2 mb-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-[#58b347]/10 text-[#58b347] border border-[#58b347]/20 flex items-center justify-center shadow-2xs shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/><circle cx="6" cy="19" r="3"/></svg>
            </div>
            <div class="min-w-0">
              <h2 class="text-sm font-black text-slate-800 uppercase tracking-tight truncate">Planer Tras</h2>
              <p class="text-[10px] font-bold text-slate-400 truncate">Optymalizacja Google Routes</p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <span v-if="periodLabel" class="px-2.5 py-1 rounded-lg bg-[#f0f7f1] border border-[#58b347]/30 text-[#58b347] text-[10px] font-black uppercase tracking-wider max-w-[195px] truncate" :title="periodLabel">
              {{ periodLabel.split('—')[1]?.trim() || periodLabel }}
            </span>

            <button
              type="button"
              @click="isPanelCollapsed = true"
              class="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
              title="Zwiń boczny panel planera"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>

        <!-- Opcje trasy: Silnik AI, Czas pracy, Noclegi oraz Powrót do bazy -->
        <div class="pt-2.5 border-t border-slate-200/70 flex flex-col gap-2">
          <!-- Przełącznik trybu inteligencji planera -->
          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black text-slate-500 uppercase tracking-wider">Tryb planowania:</span>
            <div class="flex bg-slate-200/80 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                @click="setOptimizationMode('AI_TOUR')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer flex items-center gap-1"
                :class="optimizationMode === 'AI_TOUR' ? 'bg-[#58b347] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
                title="Zbiera wszystkie zlecenia z okresu, układa globalnie najkrótszą pętlę, dzieli na dni pracy i dobiera noclegi"
              >
                <span>✦ AI Auto-Plan</span>
              </button>
              <button
                type="button"
                @click="setOptimizationMode('BY_DAY')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="optimizationMode === 'BY_DAY' ? 'bg-slate-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
                title="Zachowuje sztywne przypisanie dni z kalendarza i optymalizuje kolejność tylko wewnątrz danego dnia"
              >
                Wg dni z grafiku
              </button>
            </div>
          </div>

          <!-- Parametry budżetu czasu pracy w trybie AI Auto-Plan -->
          <div v-if="optimizationMode === 'AI_TOUR'" class="grid grid-cols-2 gap-2 bg-white p-2 rounded-xl border border-slate-200/80">
            <div class="flex items-center justify-between gap-1">
              <span class="text-[9.5px] font-black uppercase text-slate-400">Serwis/stacja:</span>
              <select
                v-model.number="serviceHoursPerStop"
                @change="onAiParamsChange"
                class="h-6 px-1.5 rounded-md border border-slate-200 bg-slate-50 text-[10.5px] font-black text-slate-700 outline-none focus:border-[#58b347] cursor-pointer"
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
                class="h-6 px-1.5 rounded-md border border-slate-200 bg-slate-50 text-[10.5px] font-black text-slate-700 outline-none focus:border-[#58b347] cursor-pointer"
              >
                <option :value="8">8 h</option>
                <option :value="9">9 h</option>
                <option :value="10">10 h</option>
                <option :value="11">11 h</option>
                <option :value="12">12 h</option>
              </select>
            </div>
          </div>

          <div v-if="plannerMode === 'WEEK'" class="flex items-center justify-between">
            <span class="text-[10px] font-black text-slate-500 uppercase tracking-wider">Polityka noclegowa:</span>
            <div class="flex bg-slate-200/80 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                @click="setAccommodationPolicy('SMART_HOTEL')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="accommodationPolicy === 'SMART_HOTEL' ? 'bg-amber-500 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
                title="Rekomenduj nocleg, gdy powrót do bazy jest nieopłacalny"
              >
                Smart Hotel
              </button>
              <button
                type="button"
                @click="setAccommodationPolicy('HOME_ONLY')"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="accommodationPolicy === 'HOME_ONLY' ? 'bg-slate-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
                title="Każdy dzień zaczyna się i kończy w bazie domowej"
              >
                Baza domowa
              </button>
            </div>
          </div>

          <div class="flex items-center justify-between">
            <span class="text-[10px] font-black text-slate-500 uppercase tracking-wider">Powrót do bazy:</span>
            <div class="flex bg-slate-200/80 p-0.5 rounded-lg border border-slate-200">
              <button
                type="button"
                @click="setReturnToBase(true)"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="includeReturnToBase ? 'bg-[#58b347] text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
              >
                Wlicz powrót
              </button>
              <button
                type="button"
                @click="setReturnToBase(false)"
                class="px-2.5 py-1 rounded-md text-[10px] font-black transition-all cursor-pointer"
                :class="!includeReturnToBase ? 'bg-slate-800 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
              >
                Tylko dojazd
              </button>
            </div>
          </div>
        </div>

        <!-- Komunikat informacyjny / błąd -->
        <div v-if="errorMessage" class="mt-3 p-2.5 border border-rose-200 bg-rose-50 rounded-xl flex gap-2 items-start text-[11px] font-bold text-rose-700">
          <svg class="w-4 h-4 text-rose-500 shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span>{{ errorMessage }}</span>
        </div>

        <!-- KARTA REKOMENDACJI AI + ZAPIS NOWEGO PODZIAŁU DNI W HARMONOGRAMIE -->
        <div
          v-if="optimizationMode === 'AI_TOUR' && weekSchedule.length > 0 && aiPlanMeta"
          class="mt-2.5 p-3 bg-[#f0f7f1] border border-[#58b347]/35 rounded-xl space-y-2"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="text-[10.5px] font-bold text-slate-800 leading-snug">
              <span class="font-black text-[#58b347] uppercase tracking-wider">✦ Plan AI: {{ weekSchedule.length }} {{ weekSchedule.length === 1 ? 'dzień' : 'dni' }}</span>
              <span v-if="totalHotelsSuggested > 0" class="ml-1 text-amber-700 font-black">• {{ totalHotelsSuggested }} {{ totalHotelsSuggested === 1 ? 'nocleg' : 'noclegi' }}</span>
              <div class="text-[10px] text-slate-500 font-semibold mt-0.5">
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
            v-if="selectedTechId && (aiPlanMeta.movedCount > 0 || unsavedAdHocCount > 0 || aiAppliedFlash)"
            type="button"
            :disabled="isApplyingAiPlan"
            @click="applyAiPlanToSchedule"
            class="w-full py-2 px-3 rounded-lg text-white text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer shadow-xs disabled:opacity-50"
            :class="aiAppliedFlash ? 'bg-emerald-600' : 'bg-[#58b347] hover:bg-[#499b3a]'"
          >
            <template v-if="aiAppliedFlash">✓ Zapisano nowy podział dni i godzin w Harmonogramie!</template>
            <template v-else-if="isApplyingAiPlan">Zapisywanie planu w Harmonogramie...</template>
            <template v-else>Zapisz plan AI w Harmonogramie ({{ aiPlanMeta.movedCount + unsavedAdHocCount }} zmian)</template>
          </button>
        </div>

        <!-- Informacja o oszczędności z noclegu (w trybie klasycznym Wg grafiku) -->
        <div
          v-else-if="plannerMode === 'WEEK' && accommodationPolicy === 'SMART_HOTEL' && totalHotelsSuggested > 0"
          class="mt-2.5 p-2.5 bg-amber-50 border border-amber-200 rounded-xl flex items-center justify-between"
        >
          <div class="text-[10.5px] font-bold text-amber-900">
            Rekomendowany <span class="font-black text-amber-700">{{ totalHotelsSuggested }} nocleg w trasie</span>
            <span class="text-[9.5px] text-amber-700 font-semibold block">Oszczędność ~{{ estimatedKmSaved }} km pustych powrotów do bazy.</span>
          </div>
        </div>
      </div>

      <!-- Pasek KPI Trasy + Kopiowanie rozpiski dla technika -->
      <div v-if="currentStats.distance" class="px-4 py-3 border-b border-slate-100 bg-white shrink-0 space-y-2">
        <div class="grid grid-cols-3 gap-2">
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div class="text-[9px] font-black text-slate-400 uppercase tracking-wider">Dystans</div>
            <div class="text-sm font-black font-mono text-slate-800 mt-0.5">{{ currentStats.distance }}</div>
          </div>
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div class="text-[9px] font-black text-slate-400 uppercase tracking-wider">Czas jazdy</div>
            <div class="text-sm font-black font-mono text-slate-800 mt-0.5">{{ currentStats.duration }}</div>
          </div>
          <div class="p-2.5 rounded-xl bg-[#f0f7f1] border border-[#58b347]/30">
            <div class="text-[9px] font-black text-[#58b347] uppercase tracking-wider">Przystanki</div>
            <div class="text-sm font-black font-mono text-[#58b347] mt-0.5">{{ currentStats.stopsCount }} stacji</div>
          </div>
        </div>

        <button
          type="button"
          @click="copyItineraryToClipboard"
          class="w-full py-1.5 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-white hover:border-[#58b347] text-[10.5px] font-extrabold text-slate-600 hover:text-[#58b347] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <span>{{ copySuccessFlash ? '✓ Skopiowano rozpiskę trasy do schowka!' : 'Kopiuj rozpiskę trasy i linki dla serwisanta' }}</span>
        </button>
      </div>

      <!-- Zakładki Dni w Prawym Panelu -->
      <div v-if="plannerMode === 'WEEK' && weekSchedule.length > 0" class="flex border-b border-slate-200 bg-white px-3 overflow-x-auto shrink-0 no-scrollbar">
        <button
          @click="setActiveDayTab('ALL')"
          class="px-3 py-2 text-xs font-extrabold border-b-2 whitespace-nowrap transition-colors cursor-pointer"
          :class="activeDayTab === 'ALL' ? 'border-[#58b347] text-[#58b347]' : 'border-transparent text-slate-500 hover:text-slate-800'"
        >
          Wszystkie
        </button>
        <button
          v-for="(day, dIdx) in weekSchedule"
          :key="dIdx"
          @click="setActiveDayTab(dIdx)"
          class="px-3 py-2 text-xs font-bold border-b-2 whitespace-nowrap transition-colors flex items-center gap-1.5 cursor-pointer"
          :class="activeDayTab === dIdx ? 'border-[#58b347] text-[#58b347]' : 'border-transparent text-slate-500 hover:text-slate-800'"
        >
          <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: day.color }"></span>
          <span>{{ day.dateName }}</span>
          <span class="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded-full font-black">{{ day.taskCount }}</span>
        </button>
      </div>

      <!-- PASEK SYMULACJI / POMINIĘTYCH WIZYT -->
      <div
        v-if="excludedStopKeys.length > 0 || adHocStops.length > 0"
        class="px-4 py-2 bg-slate-100 border-b border-slate-200 flex items-center justify-between gap-2 text-[10px] font-bold shrink-0 flex-wrap"
      >
        <div class="text-slate-600 flex items-center gap-2">
          <span v-if="adHocStops.length > 0" class="text-[#58b347] font-black">
            +{{ adHocStops.length }} z Backlogu
          </span>
          <span v-if="excludedStopKeys.length > 0" class="text-rose-600 font-black">
            Pominięto: {{ excludedStopKeys.length }}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <button
            v-if="unsavedAdHocCount > 0 && selectedTechId"
            type="button"
            @click="saveAllAdHocStopsToSchedule"
            class="px-2 py-0.5 rounded bg-[#58b347] text-white font-black uppercase cursor-pointer"
          >
            Zapisz wszystkie ({{ unsavedAdHocCount }})
          </button>
          <button
            v-if="excludedStopKeys.length > 0"
            type="button"
            @click="restoreExcludedStops"
            class="px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-[#58b347] text-slate-700 font-black uppercase cursor-pointer"
          >
            Przywróć
          </button>
          <button
            v-if="adHocStops.length > 0"
            type="button"
            @click="clearAdHocStops"
            class="px-2 py-0.5 rounded bg-white border border-slate-300 hover:border-rose-400 text-rose-600 font-black uppercase cursor-pointer"
          >
            Wyczyść
          </button>
        </div>
      </div>

      <!-- Lista Kroków i Wskazówek -->
      <div class="flex-1 overflow-y-auto route-custom-scrollbar p-4 bg-[#f4f6f8] relative">
        <div v-if="weekSchedule.length === 0 && !isCalculating" class="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
          <svg class="w-12 h-12 text-slate-300 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>
          <p class="text-xs font-black text-slate-500 uppercase tracking-widest">
            {{ selectedTechId ? 'Brak wizyt w wybranym tygodniu' : 'Wybierz technika lub przystanek' }}
          </p>
          <p class="text-[11px] font-semibold text-slate-400 mt-1 max-w-xs leading-relaxed">
            <template v-if="selectedTechId">
              W wybranym okresie (<strong class="text-slate-600">{{ periodLabel }}</strong>) serwisant nie ma jeszcze wpisanych wizyt w Harmonogramie.
            </template>
            <template v-else>
              Wybierz serwisanta z górnego paska lub kliknij zgłoszenie z Backlogu na mapie, aby zasymulować trasę.
            </template>
          </p>

          <button
            v-if="selectedTechId && suggestedArchiveWeek"
            type="button"
            @click="$emit('select-week', suggestedArchiveWeek)"
            class="mt-4 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#58b347] text-xs font-black text-[#58b347] shadow-2xs transition-all cursor-pointer"
          >
            Otwórz {{ suggestedArchiveWeek.weekTitle }} ({{ suggestedArchiveWeek.visitCount }} wiz.) →
          </button>
        </div>

        <div v-else-if="isCalculating" class="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
          <div class="animate-spin rounded-full h-9 w-9 border-b-2 border-[#58b347] mb-2.5"></div>
          <p class="text-xs font-black text-slate-500 uppercase tracking-widest">Optymalizacja kolejności trasy...</p>
        </div>

        <!-- LISTA ETAPÓW DNIA -->
        <div v-else class="flex flex-col gap-6">
          <div v-for="(daySection, sIdx) in displayedDaySections" :key="sIdx" class="flex flex-col gap-3 relative">
            <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/80 flex-wrap">
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full" :style="{ backgroundColor: daySection.color }"></span>
                <span class="text-xs font-black text-slate-800 uppercase tracking-wider">{{ daySection.dateName }} ({{ daySection.date }})</span>
                <button
                  v-if="daySection.isManualOrder"
                  type="button"
                  @click="resetDayManualOrder(daySection.date)"
                  class="px-2 py-0.5 rounded-md bg-amber-100 hover:bg-amber-200 text-amber-900 text-[9px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  title="Przywróć automatyczną optymalizację kolejności Google"
                >
                  Ręczna • Auto ↻
                </button>
              </div>
              <span class="text-[10.5px] font-mono font-bold text-slate-500">{{ daySection.dayStatsText }}</span>
            </div>

            <!-- Oś czasu przystanków -->
            <div class="relative flex flex-col gap-3">
              <div class="absolute left-3.5 top-5 bottom-5 w-0.5 bg-slate-200 z-0"></div>

              <div v-for="(step, idx) in daySection.steps" :key="idx" class="relative z-10 flex gap-3 items-start group">
                <!-- Marker zsynchronizowany kolorystycznie z pinezką na mapie -->
                <button
                  type="button"
                  @click="focusStep(step)"
                  class="w-7 h-7 shrink-0 rounded-full flex items-center justify-center font-black text-[11px] shadow-xs border-2 transition-transform active:scale-90 cursor-pointer"
                  :class="step.isStartPoint
                    ? (step.isHotelStart ? 'bg-amber-500 border-amber-600 text-white' : 'bg-[#58b347] border-[#58b347] text-white')
                    : (step.isReturnPoint ? 'bg-slate-800 border-slate-900 text-white' : 'bg-white text-slate-800')"
                  :style="(!step.isStartPoint && !step.isReturnPoint) ? { borderColor: daySection.color, color: daySection.color } : {}"
                >
                  {{ step.isStartPoint ? 'S' : (step.isReturnPoint ? 'B' : step.stopNumber) }}
                </button>

                <!-- Karta Kroku -->
                <div
                  class="flex-1 bg-white border rounded-2xl p-3 shadow-2xs hover:border-[#58b347] transition-all cursor-pointer min-w-0"
                  :class="step.isAdHoc ? 'border-emerald-300 ring-1 ring-emerald-100' : 'border-slate-200/90'"
                  @click="focusStep(step)"
                >
                  <!-- 1. Punkt Startowy -->
                  <template v-if="step.isStartPoint">
                    <div class="flex items-center justify-between mb-1">
                      <span
                        class="text-[9.5px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wider text-slate-700"
                        :style="step.isHotelStart
                          ? 'background-color: rgba(245, 158, 11, 0.20); border-color: rgba(245, 158, 11, 0.50);'
                          : 'background-color: rgba(16, 185, 129, 0.18); border-color: rgba(16, 185, 129, 0.45);'"
                      >
                        {{ step.isHotelStart ? 'Wyjazd po noclegu' : 'Start trasy' }}
                      </span>
                    </div>
                    <div class="text-xs font-bold text-slate-800">{{ step.label }}</div>
                  </template>

                  <!-- 2. Punkt Powrotu do Bazy -->
                  <template v-else-if="step.isReturnPoint">
                    <div class="flex items-center justify-between mb-1 gap-2">
                      <span class="text-[9.5px] font-black px-2 py-0.5 rounded-md border uppercase tracking-wider bg-slate-100 text-slate-700 border-slate-200">
                        Powrót do bazy
                      </span>
                      <span class="text-[9.5px] font-mono font-black px-2 py-0.5 rounded-md border bg-slate-50 text-slate-600 border-slate-200">
                        {{ step.legDistanceText }} • {{ step.legDuration }}
                      </span>
                    </div>
                    <div class="text-xs font-bold text-slate-800">{{ step.label }}</div>
                    <div v-if="step.googleMapsUrl" class="mt-1.5 flex justify-end" @click.stop>
                      <a :href="step.googleMapsUrl" target="_blank" rel="noopener noreferrer" class="text-[10px] font-extrabold text-[#58b347] hover:underline">
                        Nawiguj powrót ↗
                      </a>
                    </div>
                  </template>

                  <!-- 3. Stacja / Zgłoszenie Serwisowe -->
                  <template v-else>
                    <div class="flex justify-between items-start mb-1.5 gap-2">
                      <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span class="text-[11px] font-black text-[#58b347] bg-[#f0f7f1] px-2 py-0.5 rounded-md border border-[#58b347]/30 font-mono">
                          {{ step.qpLabel }}
                        </span>
                        <span v-if="step.ticketCodeLabel" class="text-[10px] font-bold text-slate-400 font-mono">
                          #{{ step.ticketCodeLabel }}
                        </span>
                        <span
                          v-if="step.timeWindowLabel"
                          class="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200"
                          title="Szacowane okno wizyty serwisowej (przyjazd – wyjazd)"
                        >
                          {{ step.timeWindowLabel }}
                        </span>
                        <span
                          v-if="step.movedFromLabel"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-sky-50 text-slate-700 border border-sky-300"
                          :title="`AI przeniosło tę wizytę z dnia ${step.originalDate} na ${step.dayDate}`"
                        >
                          z {{ step.movedFromLabel }}
                        </span>
                        <span
                          v-if="step.isAdHoc && !step.savedInHarm"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-amber-50 text-slate-700 border border-amber-300"
                        >
                          Symulacja
                        </span>
                        <span
                          v-else-if="step.savedInHarm && step.isAdHoc"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#58b347] text-white"
                        >
                          ✓ Zapisano
                        </span>
                        <span
                          v-if="step.usedTicketAddress"
                          class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-violet-50 text-slate-700 border border-violet-200"
                          title="Lokalizacja pobrana priorytetowo ze zgłoszenia"
                        >
                          Adres zlecenia
                        </span>
                      </div>

                      <!-- Sterowanie przystankiem: ↑ ↓ ✕ -->
                      <div class="flex items-center gap-0.5 shrink-0" @click.stop>
                        <button
                          v-if="step.totalDayStops > 1"
                          type="button"
                          :disabled="step.stopNumber <= 1"
                          @click="moveStopOrder(daySection, step.stopNumber - 1, -1)"
                          class="w-5 h-5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-800 disabled:opacity-25 text-[11px] font-black flex items-center justify-center cursor-pointer disabled:cursor-default"
                          title="Przesuń przystanek wcześniej"
                        >↑</button>
                        <button
                          v-if="step.totalDayStops > 1"
                          type="button"
                          :disabled="step.stopNumber >= step.totalDayStops"
                          @click="moveStopOrder(daySection, step.stopNumber - 1, 1)"
                          class="w-5 h-5 rounded hover:bg-slate-100 text-slate-500 hover:text-slate-800 disabled:opacity-25 text-[11px] font-black flex items-center justify-center cursor-pointer disabled:cursor-default"
                          title="Przesuń przystanek później"
                        >↓</button>
                        <button
                          type="button"
                          @click="excludeOrRemoveStop(step)"
                          class="w-5 h-5 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 text-[11px] font-black flex items-center justify-center cursor-pointer"
                          :title="step.isAdHoc ? 'Usuń z symulacji trasy' : 'Pomiń tymczasowo w kalkulacji trasy'"
                        >✕</button>
                      </div>
                    </div>

                    <div class="flex items-center justify-between gap-2 mb-2">
                      <div class="text-[11px] font-bold text-slate-700 leading-snug truncate" :title="step.displayAddress">
                        {{ step.displayAddress }}
                      </div>
                      <span
                        v-if="step.legDuration"
                        class="text-[9.5px] font-mono font-black px-2 py-0.5 rounded-md border shrink-0 text-slate-700"
                        :style="step.isSameLocation
                          ? 'background-color: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.42);'
                          : 'background-color: rgba(148, 163, 184, 0.15); border-color: rgba(148, 163, 184, 0.38);'"
                      >
                        {{ step.legDistanceText ? `${step.legDistanceText} • ` : '' }}{{ step.legDuration }}
                      </span>
                    </div>

                    <!-- Zakres / Usterka (czytelny kontrast w jasnym i ciemnym motywie) -->
                    <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 text-[10.5px] text-slate-600 mb-2 leading-relaxed max-h-20 overflow-y-auto route-custom-scrollbar">
                      {{ step.issueDescription }}
                    </div>

                    <!-- Rekomendacja noclegu -->
                    <div v-if="step.isSuggestedHotelAfter" class="p-2 bg-amber-50 border border-amber-200 rounded-xl text-[10px] font-bold text-amber-900 mb-2">
                      Rekomendowany nocleg w rejonie (kolejny dzień w tej okolicy)
                    </div>

                    <!-- Nawigacja manewrów -->
                    <div v-if="step.navigationSteps && step.navigationSteps.length > 0" class="mt-2 pt-2 border-t border-slate-100" @click.stop>
                      <button
                        type="button"
                        @click="step.showNav = !step.showNav"
                        class="w-full flex items-center justify-between px-2.5 py-1.5 bg-slate-50 hover:bg-[#f0f7f1] text-slate-700 rounded-lg text-[10px] font-bold border border-slate-200 cursor-pointer transition-colors"
                      >
                        <span>Wskazówki dojazdu ({{ step.navigationSteps.length }} manewrów)</span>
                        <span>{{ step.showNav ? '▲' : '▼' }}</span>
                      </button>

                      <div v-show="step.showNav" class="mt-1.5 flex flex-col gap-1 max-h-44 overflow-y-auto route-custom-scrollbar p-1.5 bg-slate-50 rounded-lg border border-slate-200">
                        <div v-for="(nav, nIdx) in step.navigationSteps" :key="nIdx" class="flex items-start gap-1.5 text-[10px] py-1 border-b last:border-0 border-slate-200/70">
                          <span class="text-[11px]">{{ getManeuverIcon(nav.maneuver) }}</span>
                          <span class="flex-1 text-slate-700">{{ nav.instruction }}</span>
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
                        class="px-2.5 py-1 rounded-lg bg-[#58b347] hover:bg-[#499b3a] text-white text-[9.5px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        + Zapisz w grafiku ({{ step.dayDate }})
                      </button>
                      <span v-else></span>

                      <a
                        v-if="step.googleMapsUrl"
                        :href="step.googleMapsUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="text-[10px] font-extrabold text-[#58b347] hover:underline ml-auto"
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
                class="w-full py-2.5 px-4 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[11px] font-black uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 transition-colors"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>{{ gLink.label }}</span>
              </a>
            </div>
          </div>
        </div>
      </div>

</div>
  </div>
</template>

<script setup>
import { ref, computed, watch, markRaw, onMounted, onBeforeUnmount } from 'vue'
import { setOptions, importLibrary } from '@googlemaps/js-api-loader'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTheme } from '../../composables/useTheme'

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
  suggestedArchiveWeek: { type: Object, default: null },
  startType: { type: String, default: 'ZG' },
  customStartAddress: { type: String, default: '' }
})

const emit = defineEmits(['map-click', 'select-week', 'route-calculated'])

const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const googleMapRef = ref(null)
const isMapLoading = ref(true)
const isCalculating = ref(false)
const errorMessage = ref('')
const isPanelCollapsed = ref(false)
const copySuccessFlash = ref(false)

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
  dIdx === 0 ? (primaryColor.value || '#58b347') : SECONDARY_DAY_COLORS[(dIdx - 1) % SECONDARY_DAY_COLORS.length]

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
  if (props.selectedTechId || weekSchedule.value.length > 0 || adHocStops.value.length > 0) {
    calculateOptimalRoute()
  }
}

const onAiParamsChange = () => {
  persistLogisticsPrefs()
  if (optimizationMode.value === 'AI_TOUR' && (props.selectedTechId || weekSchedule.value.length > 0 || adHocStops.value.length > 0)) {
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
  () => [props.dateFrom, props.dateTo, activeDayTab.value, weekSchedule.value.length],
  () => {
    if (activeDayTab.value !== 'ALL' && weekSchedule.value[activeDayTab.value]?.date) {
      adHocTargetDate.value = weekSchedule.value[activeDayTab.value].date
      return
    }
    const today = todayIsoStr()
    if (props.dateFrom && props.dateTo) {
      adHocTargetDate.value = (today >= props.dateFrom && today <= props.dateTo) ? today : props.dateFrom
    } else {
      adHocTargetDate.value = today
    }
  },
  { immediate: true }
)

// Automatyczne przeliczenie trasy przy każdej zmianie technika, wybranego tygodnia/zakresu lub bazy startowej
watch(
  () => [props.selectedTechId, props.dateFrom, props.dateTo, props.startType],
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
  if (props.selectedTechId || weekSchedule.value.length > 0 || adHocStops.value.length > 0) calculateOptimalRoute()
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

const updateMapVisibility = () => {
  if (!mapInstance || dayMapObjects.length === 0) return
  globalInfoWindows.forEach(iw => iw.close())

  if (activeDayTab.value === 'ALL') {
    dayMapObjects.forEach(dayObj => {
      if (dayObj.polyline) dayObj.polyline.setVisible(true)
      dayObj.markers.forEach(m => m.setVisible(true))
    })
    if (globalBounds && !globalBounds.isEmpty()) {
      mapInstance.fitBounds(globalBounds)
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
      mapInstance.fitBounds(current.bounds)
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

// Wspólny ekstraktor danych lokalizacyjnych ze zgłoszenia i stacji (Priorytet #1: adres ze zgłoszenia)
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

  // PRIORYTET #1: Adres ze zgłoszenia (obsługa stacji mobilnych)
  if (tCity || tStreet) {
    addressStr = buildSearchAddress(tStreet, tCity, tCountry)
    usedTicketAddress = true
  }
  // PRIORYTET #2: GPS z bazy stacji
  else if (stationApproxLat !== null && stationApproxLng !== null) {
    lat = stationApproxLat
    lng = stationApproxLng
  }
  // PRIORYTET #3: Adres z bazy stacji
  else if (station && (station.city || station.street || station.street_number)) {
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
  const st = String(t.status || t.t_status || '').toLowerCase()
  const intSt = String(t.ticket_status || '').toLowerCase()
  if (
    st.includes('zamknięt') || st.includes('zakończ') || st.includes('closed') ||
    st.includes('cancel') || st.includes('anulowan') || st.includes('zrealizowano')
  ) return true
  if (
    intSt.includes('wykonano') ||
    (intSt.includes('rozliczone') && !intSt.includes('nierozliczone'))
  ) return true
  return false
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
    ;(day.stopKeysOrder || []).forEach(k => set.add(k))
  })
  return set
})

const filteredBacklogItems = computed(() => {
  const scheduledSet = scheduledFutureTicketRefs.value
  const inRouteSet = activeRouteStopKeys.value
  const seenKeys = new Set()

  const selTechObj = props.selectedTechId
    ? props.techs.find(t => String(t.id) === String(props.selectedTechId))
    : null
  const selTechIdLow = String(props.selectedTechId || '').toLowerCase().trim()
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
    await persistStopInHarmonogram(bItem, targetDate, adHocStops.value.length)
    const added = adHocStops.value.find(s => s.stopKey === bItem.stopKey && s.date === targetDate)
    if (added) added.savedInHarm = true
  }

  await calculateOptimalRoute()
}

const persistStopInHarmonogram = async (pt, dateStr, seqIndex = 1) => {
  const activeTechId = props.selectedTechId || document.getElementById('route-tech-select')?.value || ''
  if (!activeTechId) {
    alert('Wybierz najpierw technika z paska u góry, aby zapisać wizytę w Harmonogramie.')
    return false
  }

  const startHour = Math.min(18, 6 + (Math.max(1, seqIndex) * 2))
  const endHour = Math.min(20, startHour + 2)
  const pad = n => String(n).padStart(2, '0')
  const t = pt.ticket || {}

  await scheduleStore.saveEventToCloud({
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
  { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
  { featureType: 'poi', stylers: [{ visibility: 'off' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#334155' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#475569' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0f172a' }] }
]

watch(isDark, (dark) => {
  if (mapInstance) {
    mapInstance.setOptions({ styles: dark ? DARK_GOOGLE_STYLES : LIGHT_GOOGLE_STYLES })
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
    if (props.selectedTechId) {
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

// Lokalny 2-Opt TSP (fallback powyżej 25 przystanków)
const solveLocalTsp2Opt = (homeCoords, stopsList) => {
  if (stopsList.length <= 1) return stopsList.map((s, idx) => ({ ...s, resolvedCoords: { lat: s.approxLat ?? homeCoords.lat, lng: s.approxLng ?? homeCoords.lng }, fromPrevDriveSec: idx === 0 ? estimateRoadMetrics(homeCoords, { lat: s.approxLat, lng: s.approxLng }).sec : 0, fromPrevMeters: 0 }))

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

  // Wygładzenie pętli 2-Opt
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

  // 1. Globalne ułożenie pętli po prawdziwej sieci drogowej Google Routes API (do 25 punktów pośrednich)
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

  // 2. Inteligentny podział pętli na dni robocze wg budżetu godzin (Jazda + Serwis) oraz Smart Hotel
  const maxShiftSec = (Number(maxDailyHours.value) || 10) * 3600
  const workSecPerStop = (Number(serviceHoursPerStop.value) || 2) * 3600

  const plannedDays = []
  let curDate = getNextWorkingDateIso(anchorDateIso, absenceSet, allowWeekend)
  let originType = 'HOME' // 'HOME' | 'HOTEL'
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
      // Zamknięcie bieżącego dnia przed przystankiem `stop` i decyzja: Nocleg czy Baza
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

  const activeTechId = props.selectedTechId || document.getElementById('route-tech-select')?.value || ''
  const activeStartType = props.startType || document.getElementById('route-start-select')?.value || 'ZG'
  const activeCustomAddr = (props.customStartAddress || document.getElementById('route-custom-address')?.value || '').trim()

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
    if (props.dateFrom && dStr < props.dateFrom) return
    if (props.dateTo && dStr > props.dateTo) return
    if (!groupedByDate[dStr]) groupedByDate[dStr] = []
    groupedByDate[dStr].push(ev)
  })

  adHocStops.value.forEach(ad => {
    if (props.dateFrom && ad.date < props.dateFrom) return
    if (props.dateTo && ad.date > props.dateTo) return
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

  // Budowa punktów przystankowych z zachowaniem referencji do oryginalnego zdarzenia z Harmonogramu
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

  // Uruchomienie globalnego silnika AI Auto-Plan (gdy aktywny i brak ręcznego sortowania dnia)
  if (optimizationMode.value === 'AI_TOUR' && !hasManualOverrides) {
    const todayStr = todayIsoStr()
    const earliestOrig = sortedDates[0]
    const anchorIso = (props.dateFrom && props.dateFrom >= todayStr)
      ? props.dateFrom
      : (earliestOrig || props.dateFrom || todayStr)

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
          url: createCustomPinSvg('S', isHotelStart ? '#d97706' : '#16a34a'),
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

      let clockCursorSec = 8 * 3600 // Start zmiany o 08:00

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

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="font-family: inherit; padding: 4px; min-width: 215px;">
              <div style="font-weight: 800; color: ${pinColor}; margin-bottom: 2px;">${stopNumber}. ${stepData.qpLabel} | ${currentDate} (${arrivalClock}–${departClock})</div>
              <div style="font-size: 11px; font-weight: 700; color: #334155;">${stepData.displayAddress}</div>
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

// Zapisanie wyliczonego przez AI podziału dni i godzin bezpośrednio do Harmonogramu
const applyAiPlanToSchedule = async () => {
  const activeTechId = props.selectedTechId || document.getElementById('route-tech-select')?.value || ''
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
    setTimeout(() => { aiAppliedFlash.value = false }, 3500)
  } finally {
    isApplyingAiPlan.value = false
  }
}

const focusStep = (step) => {
  if (step && step.marker && mapInstance) {
    globalInfoWindows.forEach(iw => iw.close())
    mapInstance.panTo(step.marker.getPosition())
    mapInstance.setZoom(13)
    if (step.infoWindow) step.infoWindow.open({ anchor: step.marker, map: mapInstance })
  }
}

const formatDuration = (sec) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  return h > 0 ? `${h}h ${m}m` : `${m}m`
}

const saveAllAdHocStopsToSchedule = async () => {
  for (let i = 0; i < adHocStops.value.length; i++) {
    const entry = adHocStops.value[i]
    if (!entry.savedInHarm) {
      const ok = await persistStopInHarmonogram(entry.pointData, entry.date, i + 1)
      if (ok) entry.savedInHarm = true
    }
  }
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
  setTimeout(() => { copySuccessFlash.value = false }, 2200)
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadLogisticsPrefs()
})

defineExpose({
  calculateOptimalRoute
})

onMounted(() => {
  loadLogisticsPrefs()
  setTimeout(initGoogleMaps, 250)
})

onBeforeUnmount(() => {
  if (autoRecalcTimer) clearTimeout(autoRecalcTimer)
  clearAllMapObjects()
  clearBacklogMarkers()
})
</script>

<style scoped>
.route-custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.route-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.route-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(var(--ekoen-primary-rgb), 0.35); border-radius: 10px; }
.route-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(var(--ekoen-primary-rgb), 0.8); }
.no-scrollbar::-webkit-scrollbar { display: none; }

.ekoen-logistics-dark .bg-white,
.ekoen-logistics-dark .bg-white\/95,
.ekoen-logistics-dark .bg-white\/98 {
  background-color: rgba(15, 23, 42, 0.95) !important;
  border-color: #334155 !important;
  color: #f1f5f9 !important;
}
.ekoen-logistics-dark .bg-slate-50,
.ekoen-logistics-dark .bg-slate-50\/70,
.ekoen-logistics-dark .bg-\[\#f4f6f8\],
.ekoen-logistics-dark .bg-slate-100 {
  background-color: #0f172a !important;
  border-color: #1e293b !important;
}
.ekoen-logistics-dark .text-slate-800,
.ekoen-logistics-dark .text-slate-700 {
  color: #f1f5f9 !important;
}
.ekoen-logistics-dark .text-slate-600,
.ekoen-logistics-dark .text-slate-500 {
  color: #94a3b8 !important;
}
</style>