<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      class="fixed inset-0 z-[35200] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn sm:pt-20 font-sans"
      :style="accentVars"
    >
      <div class="relative w-full max-w-[1440px]" @click="closeSearchDropdown">

        <!-- ============================================================== -->
        <!-- KONTENER NA ZAKŁADKI WIZYT DESKTOP (>= 640px)                   -->
        <!-- ============================================================== -->
        <div class="hidden sm:flex absolute bottom-[calc(100%-1px)] left-6 md:left-8 items-end gap-1.5 overflow-x-auto overflow-y-hidden z-[30] pointer-events-auto max-w-[calc(100%-3rem)] ticket-custom-scrollbar">
          <div
            v-for="(v, idx) in visits"
            :key="v.id"
            @click="switchVisit(v.id)"
            class="text-[11px] tracking-widest uppercase flex items-center justify-center relative transition-all select-none rounded-t-[16px]"
            :class="v.id === activeVisitId
              ? [
                  'font-black z-[50] pt-3.5 pb-[15px] px-7 border-l border-t border-r translate-y-[1px]',
                  isDark ? 'bg-slate-900 border-slate-800 border-b-slate-900' : 'bg-white border-slate-200 border-b-white'
                ]
              : [
                  'font-bold z-[10] cursor-pointer pt-2.5 pb-2.5 px-5 border',
                  isDark ? 'bg-slate-800/90 text-slate-400 border-slate-700 hover:bg-slate-800 hover:text-slate-200' : 'bg-slate-200/90 text-slate-500 border-slate-300/80 hover:bg-slate-300/80 hover:text-slate-700'
                ]"
            :style="v.id === activeVisitId ? { color: activeAccentHex } : {}"
          >
            <span>WIZYTA {{ v.label }}</span>
            <span
              v-if="v.parts && v.parts.length > 0"
              class="ml-1.5 px-1.5 py-0.2 rounded-full text-[9px] font-mono font-black"
              :style="v.id === activeVisitId
                ? { backgroundColor: `${activeAccentHex}20`, color: activeAccentHex }
                : { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)' }"
            >
              {{ v.parts.reduce((a, b) => a + (Number(b.qty) || 0), 0) }}
            </span>

            <button
              v-if="v.id === activeVisitId && idx > 0 && !visitHasLockedForeignParts(v)"
              type="button"
              @click.stop="promptDeleteVisit(v.id)"
              class="ml-2 -mr-2 w-4 h-4 flex items-center justify-center rounded-full bg-rose-500 text-white hover:bg-rose-600 hover:scale-110 transition-all shadow-2xs cursor-pointer"
              title="Usuń wizytę"
            >
              <svg class="w-2.5 h-2.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <button
            type="button"
            @click="addVisit"
            class="pt-2.5 pb-2.5 px-5 rounded-t-[16px] text-[10px] font-black text-white transition-all cursor-pointer flex items-center justify-center gap-1.5 z-[10] ml-1 shrink-0 hover:brightness-95 shadow-xs"
            :style="{ backgroundColor: activeAccentHex }"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>DODAJ WIZYTĘ</span>
          </button>
        </div>

        <!-- ============================================================== -->
        <!-- GŁÓWNY KONTENER MODALA (BOTTOM SHEET NA MOBILE)                 -->
        <!-- ============================================================== -->
        <div
          class="rounded-t-3xl sm:rounded-[24px] w-full overflow-hidden flex flex-col h-[94dvh] sm:h-auto max-h-[94dvh] sm:max-h-[86vh] relative z-20 shadow-[0_20px_60px_rgba(0,0,0,0.25)] border transition-colors"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        >
          <!-- Nagłówek Modala z automatycznym kontekstem stacji Ekoenergetyka -->
          <div
            class="px-4 sm:px-6 md:px-8 py-3.5 sm:py-4 flex justify-between items-start gap-3 shrink-0 relative z-30 border-b"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          >
            <div class="flex items-start gap-3 min-w-0">
              <div
                class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border shrink-0 mt-0.5"
                :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              </div>

              <div class="min-w-0">
                <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h3 class="text-sm sm:text-base font-black tracking-tight uppercase" :class="isDark ? 'text-white' : 'text-slate-800'">
                    Diagnoza i Części
                  </h3>
                  <span
                    class="px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-mono font-black border"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                  >
                    #{{ currentTicketCode }}
                  </span>
                  <span
                    v-if="stationContext.qp"
                    class="px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-mono font-black border"
                    :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                  >
                    {{ stationContext.qp }}
                  </span>
                  <span
                    v-if="stationContext.model"
                    class="hidden sm:inline-block px-2 py-0.5 rounded-lg text-[10.5px] font-extrabold border"
                    :class="isDark ? 'bg-slate-800/80 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                  >
                    {{ stationContext.model }}
                  </span>
                </div>

                <div class="flex items-center gap-2 flex-wrap mt-1 text-[11px] font-semibold text-slate-400">
                  <span v-if="stationContext.client || stationContext.location" class="truncate max-w-[230px] sm:max-w-xl">
                    {{ [stationContext.client, stationContext.location].filter(Boolean).join(' • ') }}
                  </span>
                  <button
                    v-if="ticketFaultSummary"
                    type="button"
                    @click="showOriginalIssue = !showOriginalIssue"
                    class="text-[10px] font-black uppercase tracking-wider underline cursor-pointer"
                    :style="{ color: activeAccentHex }"
                  >
                    {{ showOriginalIssue ? 'Ukryj opis' : 'Treść zgłoszenia' }}
                  </button>
                </div>

                <div
                  v-if="showOriginalIssue && ticketFaultSummary"
                  class="mt-2 p-2.5 sm:p-3 rounded-xl border text-xs font-medium leading-relaxed max-w-3xl max-h-24 overflow-y-auto ticket-custom-scrollbar"
                  :class="isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200/80 text-slate-600'"
                >
                  {{ ticketFaultSummary }}
                </div>
              </div>
            </div>

            <button
              type="button"
              @click="$emit('close')"
              class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-rose-400' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-slate-100'"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <!-- MOBILNY PASEK WIZYT (<640px) ORAZ PRZEŁĄCZNIK 3 SEKCJI (<1024px) -->
          <div
            class="lg:hidden px-3.5 py-2.5 border-b shrink-0 space-y-2"
            :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
          >
            <!-- Pigułki Wizyt na telefonie (< 640px) -->
            <div class="sm:hidden flex items-center gap-1.5 overflow-x-auto diag-no-scrollbar pb-0.5">
              <div
                v-for="(v, idx) in visits"
                :key="'mv_' + v.id"
                @click="switchVisit(v.id)"
                class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                :class="v.id === activeVisitId
                  ? 'text-white shadow-xs'
                  : (isDark ? 'bg-[#0b1120] border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
                :style="v.id === activeVisitId ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
              >
                <span>Wizyta {{ v.label }}</span>
                <span v-if="v.parts && v.parts.length > 0" class="px-1.5 py-0.2 rounded-full text-[9.5px] font-mono bg-black/15">
                  {{ v.parts.reduce((a, b) => a + (Number(b.qty) || 0), 0) }}
                </span>
                <button
                  v-if="v.id === activeVisitId && idx > 0 && !visitHasLockedForeignParts(v)"
                  type="button"
                  @click.stop="promptDeleteVisit(v.id)"
                  class="ml-0.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[9px] flex items-center justify-center"
                >✕</button>
              </div>

              <button
                type="button"
                @click="addVisit"
                class="h-8 px-3 rounded-xl border border-dashed text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
                :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
              >
                + Wizyta
              </button>
            </div>

            <!-- Przełącznik 3 kolumn pod kciuk (< 1024px) -->
            <div
              class="grid grid-cols-3 p-1 rounded-xl border gap-1"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
            >
              <button
                type="button"
                @click="mobileDiagTab = 'DIAG'"
                class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                :class="mobileDiagTab === 'DIAG'
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                Diagnoza
              </button>
              <button
                type="button"
                @click="mobileDiagTab = 'PARTS'"
                class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1"
                :class="mobileDiagTab === 'PARTS'
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                <span class="truncate">Zużyte</span>
                <span
                  v-if="activeVisitPartsQty > 0"
                  class="px-1.5 py-0.2 rounded-full text-[9.5px] font-mono text-white shrink-0"
                  :style="{ backgroundColor: activeAccentHex }"
                >
                  {{ activeVisitPartsQty }}
                </span>
              </button>
              <button
                type="button"
                @click="mobileDiagTab = 'CATALOG'"
                class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                :class="mobileDiagTab === 'CATALOG'
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                Katalog
              </button>
            </div>
          </div>

          <!-- Ciało Modala (Sekcje mobilne <1024px / Grid 3-kolumnowy >=1024px) -->
          <div
            class="flex-1 overflow-y-auto ticket-custom-scrollbar p-3.5 sm:p-5 md:p-6"
            :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
          >
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-start h-full">

              <!-- ======================================================== -->
              <!-- KOLUMNA 1: Diagnoza Usterki + Szybkie frazy + Notatki    -->
              <!-- ======================================================== -->
              <div
                class="flex-col gap-4"
                :class="mobileDiagTab !== 'DIAG' ? 'hidden lg:flex' : 'flex'"
              >
                <div
                  class="border rounded-2xl shadow-2xs overflow-hidden"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                >
                  <button
                    type="button"
                    @click="accState.diag = !accState.diag"
                    class="w-full px-5 py-3.5 flex items-center justify-between border-b transition-colors text-left cursor-pointer"
                    :class="isDark ? 'bg-slate-950/40 hover:bg-slate-800/60 border-slate-800' : 'bg-slate-50/80 hover:bg-slate-100/80 border-slate-100'"
                  >
                    <span class="text-xs font-black uppercase tracking-widest flex items-center gap-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      <svg class="w-4 h-4" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                      <span>Diagnoza Usterki *</span>
                    </span>
                    <svg class="w-4 h-4 text-slate-400 transition-transform duration-200" :class="accState.diag ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                  </button>

                  <div v-show="accState.diag" class="p-4 space-y-3">
                    <textarea
                      v-model="activeVisit.diag"
                      placeholder="Opisz rozpoznaną przyczynę usterki oraz wykonane czynności na stacji..."
                      class="diag-input w-full border rounded-xl px-4 py-3 text-xs font-medium focus:outline-none transition-colors resize-none ticket-custom-scrollbar min-h-[150px]"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    ></textarea>

                    <!-- Szybkie frazy diagnostyczne pod infrastrukturę Ekoenergetyka -->
                    <div class="space-y-1.5">
                      <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400">Szybkie frazy diagnostyczne</div>
                      <div class="flex flex-wrap gap-1.5">
                        <button
                          v-for="phrase in QUICK_DIAG_SNIPPETS"
                          :key="phrase.short"
                          type="button"
                          @click="appendDiagSnippet(phrase.full)"
                          class="diag-chip px-2 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer"
                          :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                        >
                          + {{ phrase.short }}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  class="border rounded-2xl shadow-2xs overflow-hidden"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                >
                  <button
                    type="button"
                    @click="accState.notes = !accState.notes"
                    class="w-full px-5 py-3.5 flex items-center justify-between border-b transition-colors text-left cursor-pointer"
                    :class="isDark ? 'bg-slate-950/40 hover:bg-slate-800/60 border-slate-800' : 'bg-slate-50/80 hover:bg-slate-100/80 border-slate-100'"
                  >
                    <span class="text-xs font-black uppercase tracking-widest flex items-center gap-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      <svg class="w-4 h-4" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                      <span>Komentarz Dodatkowy</span>
                    </span>
                    <svg class="w-4 h-4 text-slate-400 transition-transform duration-200" :class="accState.notes ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                  </button>
                  <div v-show="accState.notes" class="p-4">
                    <textarea
                      v-model="activeVisit.notes"
                      placeholder="Dodatkowe zalecenia, uwagi dla rozliczeń lub zapotrzebowanie na kolejną wizytę..."
                      class="diag-input w-full border rounded-xl px-4 py-3 text-xs font-medium focus:outline-none transition-colors resize-none ticket-custom-scrollbar min-h-[110px]"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    ></textarea>
                  </div>
                </div>

                <!-- Szybkie wgrywanie zdjęć, logów i PDF prosto do Teczki Sprawy (0 ms + kolejka FIFO w tle) -->
                <div
                  class="border rounded-2xl p-4 shadow-2xs space-y-2.5 transition-colors"
                  :class="[
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80',
                    isDiagDropActive ? 'ring-2 ring-[var(--diag-accent)]' : ''
                  ]"
                  @dragover.prevent="isDiagDropActive = true"
                  @dragleave.prevent="isDiagDropActive = false"
                  @drop.prevent="handleDiagFilesDrop"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10.5px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      Pliki i zdjęcia do Teczki Sprawy
                    </span>
                    <span v-if="diagQueuedFilesNames.length > 0" class="text-[10px] font-mono font-black" :style="{ color: activeAccentHex }">
                      ✓ Dodano: {{ diagQueuedFilesNames.length }}
                    </span>
                  </div>

                  <div class="grid grid-cols-2 gap-2">
                    <label
                      class="h-9 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200 hover:border-slate-500' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'"
                    >
                      <span>📷 Aparat</span>
                      <input type="file" accept="image/*" capture="environment" class="hidden" @change="handleDiagFilesSelected" />
                    </label>
                    <label
                      class="h-9 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}40`, color: activeAccentHex }"
                    >
                      <span>+ Wgraj pliki</span>
                      <input type="file" multiple class="hidden" @change="handleDiagFilesSelected" />
                    </label>
                  </div>

                  <div v-if="diagQueuedFilesNames.length > 0" class="flex flex-wrap gap-1 pt-0.5">
                    <span
                      v-for="(fn, fIdx) in diagQueuedFilesNames"
                      :key="'dqf_' + fIdx"
                      class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-bold truncate max-w-full"
                      :class="isDark ? 'bg-slate-950 border-slate-800 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
                    >
                      ✓ {{ fn }}
                    </span>
                  </div>
                  <p v-else class="text-[10px] font-medium text-slate-400">
                    Upuść pliki tutaj lub wybierz powyżej — trafią do Teczki w 0 ms i prześlą się w tle.
                  </p>
                </div>
              </div>

              <!-- ======================================================== -->
              <!-- KOLUMNA 2: Pobranie z Magazynu + Zużyte Części           -->
              <!-- ======================================================== -->
              <div
                class="flex-col gap-4 h-full"
                :class="mobileDiagTab !== 'PARTS' ? 'hidden lg:flex' : 'flex'"
              >
                <div
                  class="border rounded-2xl p-5 shadow-2xs h-full flex flex-col"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                >
                  <div class="flex flex-col gap-2.5 mb-4 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <div class="flex items-center justify-between gap-2 flex-wrap">
                      <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        Pobranie z Magazynu
                      </h4>
                      <div
                        class="flex p-1 rounded-xl border gap-1"
                        :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200/60'"
                      >
                        <button
                          v-for="wh in WAREHOUSE_TABS"
                          :key="wh.id"
                          type="button"
                          @click="warehouseType = wh.id; techMissingWarning = false"
                          class="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer"
                          :class="warehouseType === wh.id
                            ? (isDark ? 'bg-slate-800 shadow-xs' : 'bg-white shadow-xs')
                            : 'text-slate-400 hover:text-slate-600'"
                          :style="warehouseType === wh.id ? { color: activeAccentHex } : {}"
                        >
                          {{ wh.label }}
                        </button>
                      </div>
                    </div>

                    <!-- Wybór auta serwisanta dla magazynu terenowego -->
                    <div
                      v-if="warehouseType === 'terenowy'"
                      class="flex items-center gap-2 border rounded-xl px-3 py-1.5 transition-colors"
                      :class="selectedTechName
                        ? (isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200')
                        : 'border-amber-400 bg-amber-500/10'"
                    >
                      <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400 shrink-0">Auto technika:</span>
                      <select
                        v-model="selectedTechName"
                        :disabled="isTechnician && availableTechNames.length > 0"
                        @change="techMissingWarning = false"
                        class="w-full bg-transparent text-xs font-extrabold outline-none cursor-pointer disabled:cursor-default"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                      >
                        <option v-if="!isTechnician || availableTechNames.length === 0" value="">-- Wybierz serwisanta --</option>
                        <option v-for="tName in availableTechNames" :key="tName" :value="tName">{{ tName }}</option>
                      </select>
                      <span
                        v-if="isTechnician && selectedTechName"
                        class="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded border shrink-0"
                        :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                      >
                        Moje auto
                      </span>
                    </div>
                    <p v-if="techMissingWarning" class="text-[10.5px] font-bold text-amber-500">
                      Wybierz auto technika powyżej lub przełącz magazyn na Zieloną Górę / Warszawę.
                    </p>
                  </div>

                  <!-- Wyszukiwarka części z podpowiedziami na żywo -->
                  <div class="relative mb-4" @click.stop>
                    <div class="relative">
                      <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                      </div>
                      <input
                        type="text"
                        v-model="partSearchQuery"
                        @focus="isPartDropdownOpen = true"
                        @input="isPartDropdownOpen = true"
                        @keydown.enter.prevent="onPartSearchEnter"
                        placeholder="Szukaj części (Nazwa lub SKU)..."
                        class="diag-input w-full border rounded-xl pl-9 pr-8 py-2.5 text-xs font-bold focus:outline-none transition-colors"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                      />
                      <button
                        v-if="partSearchQuery"
                        type="button"
                        @click="partSearchQuery = ''; isPartDropdownOpen = false"
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
                      >✕</button>
                    </div>

                    <div
                      v-if="isPartDropdownOpen && (partSearchResults.length > 0 || partSearchQuery.trim())"
                      class="absolute top-full left-0 right-0 mt-1 border rounded-2xl shadow-2xl z-50 max-h-60 overflow-y-auto ticket-custom-scrollbar divide-y"
                      :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                    >
                      <div
                        v-for="m in partSearchResults"
                        :key="m.sku || m.name"
                        @click="selectPart(m.name, m.sku)"
                        class="p-2.5 cursor-pointer flex items-center justify-between transition-colors group"
                        :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                      >
                        <div class="flex flex-col min-w-0 pr-3">
                          <span class="text-xs font-bold truncate transition-colors" :class="isDark ? 'text-slate-100' : 'text-slate-700'">{{ m.name }}</span>
                          <span class="text-[9.5px] font-mono text-slate-400 font-bold">
                            {{ m.sku || 'Brak SKU' }} • Auto: {{ getStockBySource(m, 'terenowy') }} | ZG: {{ getStockBySource(m, 'zg_stock') }} | WAW: {{ getStockBySource(m, 'warsaw_stock') }}
                          </span>
                        </div>
                        <div
                          class="text-[10px] font-black uppercase tracking-wider px-2 py-1 rounded-lg border shrink-0"
                          :style="getStock(m) > 0
                            ? { color: activeAccentHex, backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}38` }
                            : {}"
                          :class="getStock(m) > 0 ? '' : 'text-rose-500 bg-rose-500/10 border-rose-500/30'"
                        >
                          Stan: {{ getStock(m) }}
                        </div>
                      </div>

                      <button
                        v-if="partSearchQuery.trim()"
                        type="button"
                        @click="addCustomPart(partSearchQuery)"
                        class="w-full p-3 cursor-pointer flex items-center justify-center transition-colors border-t sticky bottom-0 z-10"
                        :class="isDark ? 'bg-slate-950 hover:bg-slate-800 border-slate-800' : 'bg-slate-50 hover:bg-slate-100 border-slate-200'"
                        :style="{ color: activeAccentHex }"
                      >
                        <span class="text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                          <span>DODAJ SPOZA LISTY: "{{ partSearchQuery.trim() }}"</span>
                        </span>
                      </button>
                    </div>
                  </div>

                  <!-- Lista zużytych części w aktywnej wizycie -->
                  <div
                    class="flex-1 border rounded-xl overflow-hidden flex flex-col"
                    :class="isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50/50'"
                  >
                    <div
                      class="border-b px-3.5 py-2 text-[9.5px] font-black uppercase tracking-widest text-slate-400 flex justify-between"
                      :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100/80 border-slate-200'"
                    >
                      <span>Części zużyte (Wizyta {{ activeVisit.label || 'I' }})</span>
                      <span :style="{ color: activeAccentHex }">{{ activeVisit.parts ? activeVisit.parts.reduce((a, b) => a + b.qty, 0) : 0 }} szt.</span>
                    </div>

                    <div class="flex-1 overflow-y-auto p-2.5 space-y-2 ticket-custom-scrollbar min-h-[210px]">
                      <div v-if="!activeVisit.parts || activeVisit.parts.length === 0" class="text-center text-xs font-bold text-slate-400 py-10 uppercase tracking-widest">
                        Brak części na liście.
                      </div>

                      <div
                        v-else
                        v-for="(p, idx) in activeVisit.parts"
                        :key="idx"
                        class="flex items-center justify-between border rounded-xl p-2.5 shadow-2xs"
                        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                      >
                        <div class="flex flex-col min-w-0 pr-2">
                          <span class="text-xs font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="p.name">{{ p.name }}</span>
                          <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                            <span v-if="p.sku && !String(p.sku).startsWith('NEW-')" class="text-[9.5px] font-mono text-slate-400">{{ p.sku }}</span>
                            <span
                              class="text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded border"
                              :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'"
                            >
                              {{ formatSourceBadge(p) }}
                            </span>
                          </div>
                        </div>

                        <div v-if="canModifyConsumedPart(p)" class="flex items-center gap-2 shrink-0">
                          <div
                            class="flex items-center rounded-lg border"
                            :class="isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-100 border-slate-200'"
                          >
                            <button type="button" @click="updatePartQty(idx, -1)" class="px-2 py-0.5 text-xs font-black text-slate-400 hover:text-rose-500 cursor-pointer">-</button>
                            <span class="px-2 text-xs font-black font-mono" :style="{ color: activeAccentHex }">{{ p.qty }}</span>
                            <button type="button" @click="updatePartQty(idx, 1)" class="px-2 py-0.5 text-xs font-black text-slate-400 hover:text-emerald-500 cursor-pointer">+</button>
                          </div>
                          <button type="button" @click="removePart(idx)" class="text-slate-400 hover:text-rose-500 transition-colors p-1 cursor-pointer">
                            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                        <div
                          v-else
                          class="px-2.5 py-1 rounded-lg border text-xs font-black font-mono shrink-0 opacity-75"
                          :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
                          title="Część pobrana z auta innego serwisanta (zablokowana przed zmianą)"
                        >
                          x{{ p.qty }}
                        </div>
                      </div>
                    </div>
                  </div>

                </div>
              </div>

              <!-- ======================================================== -->
              <!-- KOLUMNA 3: Katalog Części Stacji z szybkim filtrem       -->
              <!-- ======================================================== -->
              <div
                class="flex-col h-full border rounded-2xl shadow-2xs overflow-hidden flex-1"
                :class="[
                  isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80',
                  mobileDiagTab !== 'CATALOG' ? 'hidden lg:flex' : 'flex'
                ]"
              >
                <div
                  class="p-4 border-b shrink-0 space-y-2.5"
                  :style="{ backgroundColor: `${activeAccentHex}12` }"
                  :class="isDark ? 'border-slate-800' : 'border-slate-100'"
                >
                  <div class="flex items-center justify-between gap-2">
                    <h4 class="text-[10px] font-black uppercase tracking-widest flex items-center gap-2" :style="{ color: activeAccentHex }">
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                      <span>Wybierz z katalogu stacji</span>
                    </h4>
                    <span class="text-[10px] font-mono font-bold text-slate-400">{{ unifiedCatalogList.length }} poz.</span>
                  </div>

                  <input
                    v-model="catalogQuickFilter"
                    type="text"
                    placeholder="Filtruj kategorie i części..."
                    class="diag-input w-full h-8 px-3 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
                  />
                </div>

                <div class="flex-1 overflow-y-auto p-3 flex flex-col gap-2 ticket-custom-scrollbar max-h-[430px]">
                  <div v-if="Object.keys(groupedCatalog).length === 0" class="text-center text-xs font-bold text-slate-400 py-8 uppercase tracking-widest">
                    Brak pasujących części w katalogu.
                  </div>

                  <div
                    v-for="(parts, cat) in groupedCatalog"
                    :key="cat"
                    class="border rounded-xl overflow-hidden shadow-2xs"
                    :style="{ borderColor: `${activeAccentHex}35` }"
                    :class="isDark ? 'bg-slate-900' : 'bg-white'"
                  >
                    <button
                      type="button"
                      @click="toggleCat(cat)"
                      class="w-full px-3.5 py-2.5 flex items-center justify-between transition-colors text-left border-b cursor-pointer"
                      :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}22` }"
                    >
                      <span class="text-[10px] font-black uppercase tracking-widest truncate pr-2" :style="{ color: activeAccentHex }">
                        {{ cat }} ({{ parts.length }})
                      </span>
                      <svg
                        class="w-4 h-4 shrink-0 transition-transform duration-200"
                        :style="{ color: activeAccentHex }"
                        :class="(expandedCats[cat] || catalogQuickFilter.trim()) ? 'rotate-180' : ''"
                        viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"
                      ><polyline points="6 9 12 15 18 9"/></svg>
                    </button>

                    <div
                      v-show="expandedCats[cat] || Boolean(catalogQuickFilter.trim())"
                      class="flex flex-col divide-y"
                      :class="isDark ? 'bg-slate-900 divide-slate-800' : 'bg-white divide-slate-100'"
                    >
                      <div
                        v-for="m in parts"
                        :key="m.sku || m.name"
                        @click="addPartToList(m.name, 1, m.sku)"
                        class="p-2.5 cursor-pointer flex items-center justify-between transition-colors group"
                        :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                      >
                        <div class="flex flex-col min-w-0 pr-2">
                          <span class="text-[11px] font-bold truncate transition-colors" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ m.name }}</span>
                          <span class="text-[9px] font-mono text-slate-400">
                            {{ m.sku || '-' }} • A:{{ getStockBySource(m, 'terenowy') }} | ZG:{{ getStockBySource(m, 'zg_stock') }} | WAW:{{ getStockBySource(m, 'warsaw_stock') }}
                          </span>
                        </div>
                        <span
                          class="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded border shrink-0"
                          :style="getStock(m) > 0
                            ? { color: activeAccentHex, backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}38` }
                            : {}"
                          :class="getStock(m) > 0 ? '' : 'text-rose-500 bg-rose-500/10 border-rose-500/30'"
                        >
                          {{ getStock(m) }}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

          <!-- Stopka Modala (kompaktowa na 360px+ z obsługą safe-area) -->
          <div
            class="px-3.5 sm:px-6 md:px-8 py-3.5 sm:py-4 border-t shrink-0 flex items-center justify-between gap-2 relative z-20"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
          >
            <button
              type="button"
              @click="proceedToSettlement"
              class="border font-black py-2.5 px-3 sm:px-5 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-2xs flex items-center gap-1.5 group cursor-pointer shrink-0"
              :class="isDark
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500 hover:text-white'
                : 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-500 hover:text-white'"
            >
              <svg class="w-4 h-4 shrink-0 group-hover:scale-110 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12h4l2-9 5 18 3-10 4 3"/><path d="M22 12h-2"/></svg>
              <span class="sm:hidden">Rozlicz</span>
              <span class="hidden sm:inline">Wstępne Rozliczenie</span>
            </button>

            <div class="flex gap-2 sm:gap-3 ml-auto">
              <button
                type="button"
                @click="$emit('close')"
                class="border font-extrabold py-2.5 px-3.5 sm:px-6 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
              >
                Anuluj
              </button>
              <button
                type="button"
                @click="save"
                class="text-white font-black py-2.5 px-4 sm:px-7 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md flex items-center gap-1.5 sm:gap-2 cursor-pointer hover:brightness-95"
                :style="{ backgroundColor: activeAccentHex }"
              >
                <span class="sm:hidden">Zapisz</span>
                <span class="hidden sm:inline">Zapisz Diagnozę</span>
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
            </div>
          </div>

        </div>
      </div>

      <!-- Modal potwierdzenia usunięcia zakładki wizyty -->
      <ConfirmModal
        :show="confirmDeleteVisitModal.show"
        message="Czy na pewno chcesz usunąć wybraną wizytę wraz z przypisaną do niej listą części?"
        @cancel="confirmDeleteVisitModal.show = false"
        @confirm="confirmDeleteVisitNow"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useBillingsStore } from '../stores/useBillingsStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useTechniciansStore, isTechActive } from '../stores/useTechniciansStore'
import { useMapStore } from '../stores/useMapStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import {
  useModalIntelligence,
  normalizeShortQp,
  enqueueCaseFilesUpload
} from '../composables/useModalIntelligence'
import ConfirmModal from '../common/ConfirmModal.vue'

const WAREHOUSE_TABS = [
  { id: 'terenowy', label: 'Terenowy' },
  { id: 'zg_stock', label: 'Zielona Góra' },
  { id: 'warsaw_stock', label: 'Warszawa' }
]

const QUICK_DIAG_SNIPPETS = [
  { short: 'Przewód / wtyczka CCS2', full: 'Stwierdzono uszkodzenie mechaniczne / termiczne złącza CCS2 — zakwalifikowano do wymiany.' },
  { short: 'Moduł mocy DC', full: 'Wykryto błąd modułu mocy DC w sekcji prostownikowej — wykonano diagnostykę i weryfikację adresacji CAN.' },
  { short: 'Komunikacja PLC / EVCC', full: 'Błąd komunikacji sesji ładowania (PLC / kontroler EVCC) — wykonano restart, weryfikację okablowania CP/PP i testy.' },
  { short: 'Zabezpieczenie RCD / MCB', full: 'Zadziałanie zabezpieczenia nadprądowego / różnicowoprądowego — zweryfikowano rezystancję izolacji i przywrócono zasilanie.' },
  { short: 'Stycznik DC / AC', full: 'Weryfikacja toru siłowego oraz pracy styczników — skontrolowano styki pomocnicze i momenty dokręcenia.' },
  { short: 'Test ładowania OK', full: 'Po wykonanych pracach przeprowadzono pełny test sesji ładowania — stacja sprawna i dostępna w systemie.' }
]

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const props = defineProps({
  show: Boolean,
  ticketId: [String, Number],
  ticket: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save', 'open-settlement'])

const store = useTicketsStore()
const billingsStore = useBillingsStore()
const storageStore = useStorageStore()
const scheduleStore = useScheduleStore()
const techniciansStore = useTechniciansStore()
const mapStore = useMapStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const {
  isTechnician,
  myTechName,
  isMyTechRecord,
  ensureReferenceData,
  findStationByQp
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({
  '--diag-accent': activeAccentHex.value,
  '--diag-accent-soft': `${activeAccentHex.value}16`
}))

const visits = ref([])
const initialPartsSnapshot = ref([])
const activeVisitId = ref(null)
const mobileDiagTab = ref('DIAG')
const warehouseType = ref('terenowy')
const selectedTechName = ref('')
const techMissingWarning = ref(false)
const partSearchQuery = ref('')
const isPartDropdownOpen = ref(false)
const catalogQuickFilter = ref('')
const expandedCats = ref({})
const showOriginalIssue = ref(false)
const accState = ref({ diag: true, notes: false })
const confirmDeleteVisitModal = ref({ show: false, visitId: null })
const isDiagDropActive = ref(false)
const diagQueuedFilesNames = ref([])

const pushFilesFromDiagnoseToCaseFolder = async (fileList) => {
  const arr = Array.from(fileList || []).filter(Boolean)
  if (arr.length === 0) return
  const t = currentTicket.value || {}
  const tCode = String(currentTicketCode.value || '').trim()
  const tId = String(t.id || props.ticketId || tCode).trim()
  const mod = (t.ekoen_code || t.ticket_number || store.activeModule === 'ekoen') ? 'ekoen' : 'axon'

  arr.forEach(f => diagQueuedFilesNames.value.push(f.name))

  await enqueueCaseFilesUpload({
    keys: [tCode, tId, t.ticket_code, t.ticket_number, t.ekoen_code],
    ticketId: tCode || tId,
    internalId: tId,
    qpId: stationContext.value.qp || '',
    attachmentsUrl: t.attachments_url || '',
    module: mod,
    categoryTag: '[DIAGNOZA]',
    files: arr,
    onFileSynced: (res, _committed, sharedFolderUrl) => {
      if (sharedFolderUrl && currentTicket.value) {
        currentTicket.value.attachments_url = sharedFolderUrl
      }
    }
  })
}

const handleDiagFilesSelected = async (e) => {
  await pushFilesFromDiagnoseToCaseFolder(e.target.files)
  if (e.target) e.target.value = ''
}

const handleDiagFilesDrop = async (e) => {
  isDiagDropActive.value = false
  await pushFilesFromDiagnoseToCaseFolder(e.dataTransfer?.files)
}

const closeSearchDropdown = () => {
  isPartDropdownOpen.value = false
}

const handleKeydown = (e) => {
  if (!props.show) return
  if (e.key === 'Escape') {
    if (confirmDeleteVisitModal.value.show) {
      confirmDeleteVisitModal.value.show = false
      return
    }
    if (isPartDropdownOpen.value) {
      isPartDropdownOpen.value = false
      return
    }
    emit('close')
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))

// Tłumaczenie UUID na imię i nazwisko (z pominięciem archiwalnych na liście wyboru auta)
const allKnownTechs = computed(() => {
  const mapById = new Map()
  const namesSet = new Set()
  const inactiveLow = new Set(
    (techniciansStore.technicians || [])
      .filter(t => !isTechActive(t))
      .map(t => String(t?.name || '').trim().toLowerCase())
      .filter(Boolean)
  )

  const addTech = (t) => {
    if (!t) return
    if (typeof t === 'string') {
      const clean = t.trim()
      if (clean && !/^[0-9a-f-]{24,}$/i.test(clean) && !inactiveLow.has(clean.toLowerCase())) {
        namesSet.add(clean)
      }
      return
    }
    const nm = String(t.name || '').trim()
    if (nm) {
      if (t.id) mapById.set(String(t.id).toLowerCase(), nm)
      if (isTechActive(t) && !inactiveLow.has(nm.toLowerCase())) {
        namesSet.add(nm)
      }
    }
  }

  ;(store.techList || []).forEach(addTech)
  ;(techniciansStore.technicians || []).forEach(addTech)
  ;(mapStore.techs || []).forEach(addTech)
  ;(scheduleStore.techList || []).forEach(addTech)

  return {
    names: Array.from(namesSet).sort((a, b) => a.localeCompare(b, 'pl')),
    mapById
  }
})

const resolveTechHumanName = (rawTech) => {
  const s = String(rawTech || '').trim()
  if (!s) return ''
  const hit = allKnownTechs.value.mapById.get(s.toLowerCase())
  if (hit) return hit
  return /^[0-9a-f-]{24,}$/i.test(s) ? '' : s
}

const currentTicket = computed(() => {
  if (props.ticket && (!props.ticketId || String(props.ticket.id) === String(props.ticketId))) {
    return props.ticket
  }
  if (!props.ticketId) return null
  const reqId = String(props.ticketId).replace(/^#/, '').toLowerCase().trim()

  const pools = [
    store.tickets || [],
    scheduleStore.tickets || [],
    billingsStore.billings || []
  ]

  for (const pool of pools) {
    const found = pool.find(x =>
      [x.id, x.ticket_code, x.ticket_number, x.ekoen_code, x.ticket_id, x.t_id, x.t_code]
        .filter(Boolean)
        .some(code => String(code).replace(/^#/, '').toLowerCase().trim() === reqId)
    )
    if (found) return found
  }
  return null
})

const currentTicketCode = computed(() => {
  const t = currentTicket.value
  if (!t) return props.ticketId || '-'
  return String(t.ekoen_code || t.ticket_code || t.ticket_number || t.ticket_id || t.id || '-').replace(/^#/, '')
})

// Kontekst stacji Ekoenergetyka i klienta pobierany w 0 ms z useModalIntelligence
const stationContext = computed(() => {
  const t = currentTicket.value || {}
  const qp = normalizeShortQp(t.qp_id || t.station_id || t.qp || t.t_qp)
  const st = qp ? findStationByQp(qp) : null
  const modelRaw = String(st?.model && st.model !== '-' ? st.model : (t.product || '')).trim()
  const client = String(t.client || t.contact_name || st?.clientName || '').trim()
  const location = [t.city, t.address || t.street].filter(Boolean).join(', ') || st?.location || ''

  return { qp, model: modelRaw, client, location }
})

const ticketFaultSummary = computed(() => {
  const t = currentTicket.value
  if (!t) return ''
  return [t.title || t.subject, t.description].filter(Boolean).join(' — ')
})

const availableTechNames = computed(() => {
  if (isTechnician.value) {
    const own = myTechName.value || allKnownTechs.value.names.find(n => isMyTechRecord(n)) || ''
    return own ? [own] : []
  }
  const list = [...allKnownTechs.value.names]
  const ticketTech = resolveTechHumanName(currentTicket.value?.technician_id || currentTicket.value?.technician)
  if (ticketTech && !list.includes(ticketTech)) list.unshift(ticketTech)
  return list
})

const activeVisit = computed(() =>
  visits.value.find(v => v.id === activeVisitId.value) || { diag: '', notes: '', parts: [] }
)

const activeVisitPartsQty = computed(() =>
  (activeVisit.value.parts || []).reduce((sum, p) => sum + (Number(p.qty) || 0), 0)
)

const appendDiagSnippet = (text) => {
  const cur = String(activeVisit.value.diag || '').trim()
  if (cur.includes(text)) return
  activeVisit.value.diag = cur ? `${cur}\n${text}` : text
}

// Żywy katalog części łączący store.partsCatalog oraz storageStore.parts (0 ms widoczności zmian z Magazynu)
const IGNORE_STOCK_COLS = new Set([
  'id_sku', 'sku', 'id', 'name', 'category', 'unit', 'price', 'origin', 'invoice',
  'used_stock', 'min_stock', 'serial_number', 'vehicle_plate', 'vehicle_type',
  'service_status', 'inspection_date', 'insurance_date', 'is_muted',
  'mobile_muted', 'notes', 'created_at'
])

const unifiedCatalogList = computed(() => {
  const byKey = new Map()

  ;(store.partsCatalog || []).forEach(p => {
    const key = String(p.sku || p.name || '').toLowerCase().trim()
    if (!key) return
    byKey.set(key, {
      sku: p.sku || '',
      name: p.name || '',
      category: p.category || '',
      used_total: Number(p.used_total) || 0,
      stocks: { ...(p.stocks || {}) }
    })
  })

  ;(storageStore.parts || []).forEach(sp => {
    if (sp.vehicle_plate) return
    const sku = String(sp.id_sku || sp.sku || '').trim()
    const name = String(sp.name || '').trim()
    const key = (sku || name).toLowerCase()
    if (!key) return

    const stocks = {}
    Object.keys(sp).forEach(col => {
      const low = col.toLowerCase().trim()
      if (!IGNORE_STOCK_COLS.has(low)) {
        stocks[low] = parseFloat(sp[col]) || 0
      }
    })

    const existing = byKey.get(key)
    if (existing) {
      existing.name = name || existing.name
      existing.category = sp.category || existing.category
      existing.stocks = { ...existing.stocks, ...stocks }
    } else {
      byKey.set(key, {
        sku,
        name: name || sku,
        category: sp.category || 'INNE',
        used_total: parseFloat(sp.used_stock) || 0,
        stocks
      })
    }
  })

  return Array.from(byKey.values())
})

const findSkuByName = (partName) => {
  if (!partName) return ''
  const low = partName.toLowerCase().trim()
  const found = unifiedCatalogList.value.find(p => String(p.name || '').toLowerCase().trim() === low)
  return found?.sku || ''
}

const parseSourceTag = (tagRaw, fallbackTech) => {
  const tag = String(tagRaw || '').trim()
  const up = tag.toUpperCase()
  if (up === 'ZG' || up.includes('ZIELONA')) return { warehouse: 'zg_stock', tech: '' }
  if (up === 'WAW' || up === 'WA' || up.includes('WARSZAWA')) return { warehouse: 'warsaw_stock', tech: '' }
  if (up.startsWith('AUTO:')) {
    return { warehouse: 'terenowy', tech: tag.slice(5).trim() || fallbackTech }
  }
  return { warehouse: 'terenowy', tech: fallbackTech }
}

const parsePartsBlock = (pContent, fallbackTech) => {
  if (!pContent || !pContent.trim()) return []
  const result = []

  const rawItems = pContent
    .split(/\n|,\s*(?=(?:\[[^\]]+\]\s*)?.+?\s+x\d+\b)/)
    .map(s => s.replace(/^[•\-*]\s*/, '').trim())
    .filter(Boolean)

  rawItems.forEach(line => {
    const match = line.match(/^(?:\[([^\]]+)\]\s*)?(.+?)\s+x(\d+)(?:\s*\(([^)]+)\))?$/i)
    if (match) {
      const parsedName = match[2].trim()
      const parsedSku = (match[1] ? match[1].trim() : '') || findSkuByName(parsedName)
      const parsedQty = parseInt(match[3], 10) || 1
      const src = parseSourceTag(match[4], fallbackTech)

      result.push({
        sku: parsedSku,
        name: parsedName,
        qty: parsedQty,
        warehouse: src.warehouse,
        tech: src.tech
      })
    }
  })

  return result
}

const parseVisitsText = (diagStr, notesStr, partsStr, fallbackTech) => {
  const vList = []
  const dStr = diagStr || ''
  const nStr = notesStr || ''
  const pStr = partsStr || ''

  const labels = new Set()
  ;[dStr, nStr, pStr].forEach(str => {
    const matches = str.match(/--- WIZYTA (.+?) ---/g)
    if (matches) {
      matches.forEach(m => labels.add(m.replace(/--- WIZYTA /g, '').replace(/ ---/g, '').trim()))
    }
  })

  if (labels.size === 0) {
    vList.push({
      id: Date.now(),
      label: 'I',
      diag: dStr.trim(),
      notes: nStr.trim(),
      parts: parsePartsBlock(pStr, fallbackTech)
    })
    return vList
  }

  const extractBlock = (fullStr, label) => {
    const regex = new RegExp(`--- WIZYTA ${label} ---\\n([\\s\\S]*?)(?=--- WIZYTA |$)`)
    const match = fullStr.match(regex)
    return match ? match[1].trim() : ''
  }

  let i = 0
  labels.forEach(label => {
    vList.push({
      id: Date.now() + i,
      label,
      diag: extractBlock(dStr, label),
      notes: extractBlock(nStr, label),
      parts: parsePartsBlock(extractBlock(pStr, label), fallbackTech)
    })
    i++
  })

  return vList
}

const flattenVisitsParts = (visitsArr) => {
  const flat = []
  visitsArr.forEach(v => {
    ;(v.parts || []).forEach(p => {
      flat.push({
        sku: p.sku || '',
        name: p.name || '',
        qty: parseInt(p.qty, 10) || 0,
        warehouse: p.warehouse || 'terenowy',
        tech: p.tech || ''
      })
    })
  })
  return flat
}

// Wykrywanie serwisanta także z zaplanowanej wizyty w Harmonogramie, jeśli pole na zgłoszeniu jest puste
const detectFallbackTechFromSchedule = () => {
  const codeLow = String(currentTicketCode.value || '').toLowerCase()
  if (!codeLow || codeLow === '-') return ''
  const hit = (scheduleStore.events || []).find(ev =>
    String(ev.ticket_id || '').replace(/^#/, '').toLowerCase() === codeLow &&
    String(ev.event_type || '').toLowerCase() !== 'absence'
  )
  return hit ? resolveTechHumanName(hit.technician_id) : ''
}

watch(() => [props.show, props.ticketId], ([isOpen]) => {
  if (!isOpen) return
  ensureReferenceData()
  if (!storageStore.parts?.length && storageStore.fetchStorageData) {
    storageStore.fetchStorageData(true)
  }

  mobileDiagTab.value = 'DIAG'
  isDiagDropActive.value = false
  diagQueuedFilesNames.value = []
  techMissingWarning.value = false
  partSearchQuery.value = ''
  catalogQuickFilter.value = ''
  isPartDropdownOpen.value = false
  showOriginalIssue.value = false

  const t = currentTicket.value || {}
  const ticketTech =
    resolveTechHumanName(t.technician_id || t.technician || t.tech) ||
    detectFallbackTechFromSchedule()
  const activeVanTech = isTechnician.value
    ? (availableTechNames.value[0] || myTechName.value || '')
    : ticketTech

  selectedTechName.value = activeVanTech
  warehouseType.value = activeVanTech ? 'terenowy' : 'zg_stock'

  visits.value = parseVisitsText(t.raw_diagnoza, t.notes, t.parts_str, ticketTech)
  initialPartsSnapshot.value = JSON.parse(JSON.stringify(flattenVisitsParts(visits.value)))
  activeVisitId.value = visits.value[0]?.id || null
  accState.value = {
    diag: true,
    notes: Boolean(activeVisit.value.notes)
  }
})

const canModifyConsumedPart = (p) => {
  if (!p) return false
  if (!isTechnician.value) return true
  if (p.warehouse === 'zg_stock' || p.warehouse === 'warsaw_stock' || p.warehouse === 'wa_stock') return true
  return !p.tech || isMyTechRecord(p.tech)
}

const visitHasLockedForeignParts = (v) =>
  Boolean(isTechnician.value && Array.isArray(v?.parts) && v.parts.some(p => !canModifyConsumedPart(p)))

const switchVisit = (id) => { activeVisitId.value = id }

const addVisit = () => {
  const nextIdx = visits.value.length
  const label = ROMAN_NUMERALS[nextIdx] || String(nextIdx + 1)
  const newV = { id: Date.now(), label, diag: '', notes: '', parts: [] }
  visits.value.push(newV)
  activeVisitId.value = newV.id
}

const promptDeleteVisit = (id) => {
  const target = visits.value.find(v => v.id === id)
  if (visitHasLockedForeignParts(target)) return
  confirmDeleteVisitModal.value = { show: true, visitId: id }
}

const confirmDeleteVisitNow = () => {
  const id = confirmDeleteVisitModal.value.visitId
  confirmDeleteVisitModal.value = { show: false, visitId: null }
  const idx = visits.value.findIndex(v => v.id === id)
  if (idx <= 0 || visitHasLockedForeignParts(visits.value[idx])) return

  visits.value.splice(idx, 1)
  visits.value.forEach((v, index) => {
    v.label = ROMAN_NUMERALS[index] || String(index + 1)
  })
  activeVisitId.value = visits.value[visits.value.length - 1].id
}

const groupedCatalog = computed(() => {
  const q = catalogQuickFilter.value.toLowerCase().trim()
  const groups = {}

  unifiedCatalogList.value.forEach(p => {
    let cat = p.category ? p.category.replace(/\s*\([^)]*\)/g, '').trim() : 'INNE'
    if (!cat) cat = 'INNE'
    if (q && !`${cat} ${p.name} ${p.sku}`.toLowerCase().includes(q)) return
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(p)
  })
  return groups
})

const toggleCat = (cat) => { expandedCats.value[cat] = !expandedCats.value[cat] }

const getStockBySource = (part, sourceType) => {
  if (!part || !part.stocks) return 0
  if (sourceType === 'zg_stock') return part.stocks.zg_stock ?? part.stocks.main_stock ?? 0
  if (sourceType === 'warsaw_stock' || sourceType === 'wa_stock') return part.stocks.warsaw_stock ?? part.stocks.wa_stock ?? 0

  const techName = String(selectedTechName.value || resolveTechHumanName(currentTicket.value?.technician_id) || '').toLowerCase().trim()
  if (!techName) return 0
  const keys = Object.keys(part.stocks)
  const exactKey = keys.find(k => k.toLowerCase().trim() === techName)
  if (exactKey) return part.stocks[exactKey] || 0
  const partialKey = keys.find(k => k.toLowerCase().includes(techName) || techName.includes(k.toLowerCase()))
  return partialKey ? (part.stocks[partialKey] || 0) : 0
}

const getStock = (part) => getStockBySource(part, warehouseType.value)

const partSearchResults = computed(() => {
  const q = partSearchQuery.value.toLowerCase().trim()
  if (!q) return []
  return unifiedCatalogList.value
    .filter(p => String(p.name || '').toLowerCase().includes(q) || String(p.sku || '').toLowerCase().includes(q))
    .slice(0, 20)
})

const onPartSearchEnter = () => {
  const q = partSearchQuery.value.trim()
  if (!q) return
  const exactSku = partSearchResults.value.find(p => String(p.sku || '').toLowerCase() === q.toLowerCase())
  if (exactSku) {
    selectPart(exactSku.name, exactSku.sku)
    return
  }
  addCustomPart(q)
}

const selectPart = (name, sku) => {
  if (addPartToList(name, 1, sku)) {
    partSearchQuery.value = ''
    isPartDropdownOpen.value = false
  }
}

const addCustomPart = (name) => {
  if (!name.trim()) return
  selectPart(name.trim(), 'NEW-' + Date.now().toString().slice(-6))
}

const addPartToList = (name, qty, sku = '') => {
  if (isTechnician.value && warehouseType.value === 'terenowy') {
    selectedTechName.value = availableTechNames.value[0] || myTechName.value || ''
  }
  if (warehouseType.value === 'terenowy' && !selectedTechName.value) {
    techMissingWarning.value = true
    return false
  }
  techMissingWarning.value = false

  const v = activeVisit.value
  if (!v.parts) v.parts = []

  const curWh = warehouseType.value
  const curTech = curWh === 'terenowy' ? selectedTechName.value : ''

  const existing = v.parts.find(p =>
    p.name === name &&
    (p.sku || '') === (sku || '') &&
    p.warehouse === curWh &&
    (p.tech || '') === curTech
  )

  if (existing) existing.qty += qty
  else v.parts.push({ name, qty, sku, warehouse: curWh, tech: curTech })
  return true
}

const updatePartQty = (idx, delta) => {
  const v = activeVisit.value
  if (!v.parts || !canModifyConsumedPart(v.parts[idx])) return
  v.parts[idx].qty += delta
  if (v.parts[idx].qty <= 0) v.parts.splice(idx, 1)
}

const removePart = (idx) => {
  const v = activeVisit.value
  if (!v?.parts || !canModifyConsumedPart(v.parts[idx])) return
  v.parts.splice(idx, 1)
}

const formatSourceBadge = (p) => {
  if (p.warehouse === 'zg_stock') return 'ZG'
  if (p.warehouse === 'warsaw_stock' || p.warehouse === 'wa_stock') return 'WAW'
  return p.tech ? `Auto: ${p.tech}` : 'Terenowy'
}

const formatPartLine = (p) => {
  const skuPrefix = (p.sku && !String(p.sku).startsWith('NEW-')) ? `[${p.sku}] ` : ''
  return `${skuPrefix}${p.name} x${p.qty} (${formatSourceBadge(p)})`
}

const computePartsDeltaOperations = () => {
  const makeKey = (p) => `${String(p.sku || p.name).toLowerCase().trim()}|${p.warehouse || 'terenowy'}|${String(p.tech || '').toLowerCase().trim()}`
  const map = new Map()

  initialPartsSnapshot.value.forEach(p => {
    const k = makeKey(p)
    const cur = map.get(k) || { sku: p.sku || '', name: p.name, warehouse: p.warehouse || 'terenowy', tech: p.tech || '', oldQty: 0, newQty: 0 }
    cur.oldQty += (parseInt(p.qty, 10) || 0)
    map.set(k, cur)
  })

  flattenVisitsParts(visits.value).forEach(p => {
    const k = makeKey(p)
    const cur = map.get(k) || { sku: p.sku || '', name: p.name, warehouse: p.warehouse || 'terenowy', tech: p.tech || '', oldQty: 0, newQty: 0 }
    if (p.sku) cur.sku = p.sku
    cur.newQty += (parseInt(p.qty, 10) || 0)
    map.set(k, cur)
  })

  const ops = []
  map.forEach(item => {
    const delta = item.newQty - item.oldQty
    if (delta !== 0) {
      ops.push({
        sku: item.sku,
        name: item.name,
        warehouse: item.warehouse,
        tech: item.tech,
        delta
      })
    }
  })
  return ops
}

// Natychmiastowa (0 ms) aktualizacja stanów części zarówno w ticketsStore, jak i w głównym Magazynie (storageStore)
const applyInstantCrossStoreInventoryDelta = (ops) => {
  if (!ops || ops.length === 0) return

  ops.forEach(op => {
    const isRealSku = op.sku && !String(op.sku).startsWith('NEW-')
    const skuLow = String(op.sku || '').toLowerCase()
    const nameLow = String(op.name || '').toLowerCase()

    // 1. Katalog wewnątrz Zgłoszeń
    const catHit = (store.partsCatalog || []).find(p =>
      (isRealSku && String(p.sku || '').toLowerCase() === skuLow) ||
      String(p.name || '').toLowerCase() === nameLow
    )
    if (catHit?.stocks) {
      if (op.warehouse === 'zg_stock') catHit.stocks.zg_stock = (parseFloat(catHit.stocks.zg_stock) || 0) - op.delta
      else if (op.warehouse === 'warsaw_stock' || op.warehouse === 'wa_stock') catHit.stocks.warsaw_stock = (parseFloat(catHit.stocks.warsaw_stock) || 0) - op.delta
      else if (op.tech) {
        const tLow = op.tech.toLowerCase().trim()
        const key = Object.keys(catHit.stocks).find(k => k.toLowerCase().trim() === tLow || k.toLowerCase().includes(tLow))
        if (key) catHit.stocks[key] = (parseFloat(catHit.stocks[key]) || 0) - op.delta
      }
      catHit.used_total = Math.max(0, (parseFloat(catHit.used_total) || 0) + op.delta)
    }

    // 2. Główny Magazyn (storageStore.parts i logs to shallowRef — kopiujemy referencje tablic dla reakcji w 0 ms)
    if (Array.isArray(storageStore.parts)) {
      const nextStorageParts = [...storageStore.parts]
      const spIdx = nextStorageParts.findIndex(sp =>
        (isRealSku && String(sp.id_sku || sp.sku || '').toLowerCase() === skuLow) ||
        String(sp.name || '').toLowerCase() === nameLow
      )
      if (spIdx > -1) {
        const storageHit = { ...nextStorageParts[spIdx] }
        if (op.warehouse === 'zg_stock') storageHit.zg_stock = (parseFloat(storageHit.zg_stock) || 0) - op.delta
        else if (op.warehouse === 'warsaw_stock' || op.warehouse === 'wa_stock') storageHit.warsaw_stock = (parseFloat(storageHit.warsaw_stock) || 0) - op.delta
        else if (op.tech) {
          const tLow = op.tech.toLowerCase().trim()
          const colKey = Object.keys(storageHit).find(k => k.toLowerCase().trim() === tLow || k.toLowerCase().includes(tLow))
          if (colKey) storageHit[colKey] = (parseFloat(storageHit[colKey]) || 0) - op.delta
        }
        storageHit.used_stock = Math.max(0, (parseFloat(storageHit.used_stock) || 0) + op.delta)
        nextStorageParts[spIdx] = storageHit
        storageStore.parts = nextStorageParts
      }
    }

    if (Array.isArray(storageStore.logs)) {
      storageStore.logs = [
        {
          id: 'LOG_TMP_' + Date.now() + Math.random(),
          date: new Date().toISOString(),
          operation_type: op.delta > 0 ? 'ZUŻYCIE' : 'KOREKTA ZUŻYCIA',
          part_sku: isRealSku ? op.sku : op.name,
          quantity: Math.abs(op.delta),
          technician_id: op.warehouse === 'zg_stock' ? 'ZG' : (op.warehouse === 'warsaw_stock' ? 'WA' : (op.tech || 'TEREN')),
          ticket_id: String(currentTicketCode.value || ''),
          notes: `${op.delta > 0 ? 'Zużyto na zleceniu:' : 'Korekta na zleceniu:'} ${currentTicketCode.value} | Część: ${op.name}`
        },
        ...storageStore.logs
      ]
    }
  })
}

// Natychmiastowe odświeżenie pól diagnozy i części we wszystkich pulach Zgłoszeń, Harmonogramie i Bilingach (0 ms)
const patchTicketAcrossStores = (updatedFields) => {
  const codeLow = String(currentTicketCode.value || '').toLowerCase()
  const rawIdLow = String(currentTicket.value?.id || '').toLowerCase()

  const patchInArray = (arr) => {
    if (!Array.isArray(arr)) return
    arr.forEach(item => {
      const hit = [item.id, item.ticket_code, item.ticket_number, item.ekoen_code, item.ticket_id, item.t_id, item.t_code]
        .filter(Boolean)
        .some(c => {
          const norm = String(c).replace(/^#/, '').toLowerCase()
          return (codeLow && norm === codeLow) || (rawIdLow && norm === rawIdLow)
        })
      if (hit) {
        item.raw_diagnoza = updatedFields.raw_diagnoza
        item.notes = updatedFields.notes
        item.parts_str = updatedFields.parts_str
      }
    })
  }

  patchInArray(store.tickets)
  patchInArray(store.moduleMemory?.axon)
  patchInArray(store.moduleMemory?.ekoen)
  patchInArray(store.moduleMemory?.historia)
  patchInArray(scheduleStore.tickets)
  patchInArray(billingsStore.billings)
  store.persistModuleCache?.(store.activeModule, store.tickets)
}

const buildUpdatedTicket = () => {
  let combinedDiag = ''
  let combinedNotes = ''
  const combinedPartsStrParts = []

  visits.value.forEach(v => {
    if (v.diag && v.diag.trim()) combinedDiag += `--- WIZYTA ${v.label} ---\n${v.diag.trim()}\n\n`
    if (v.notes && v.notes.trim()) combinedNotes += `--- WIZYTA ${v.label} ---\n${v.notes.trim()}\n\n`
    if (v.parts && v.parts.length > 0) {
      const pLines = v.parts.map(formatPartLine).join('\n')
      combinedPartsStrParts.push(`--- WIZYTA ${v.label} ---\n${pLines}`)
    }
  })

  const partsOps = computePartsDeltaOperations()
  applyInstantCrossStoreInventoryDelta(partsOps)
  initialPartsSnapshot.value = JSON.parse(JSON.stringify(flattenVisitsParts(visits.value)))

  const updatedTicket = {
    ...(currentTicket.value || { id: props.ticketId }),
    qp_id: stationContext.value.qp || currentTicket.value?.qp_id || '',
    raw_diagnoza: combinedDiag.trim(),
    notes: combinedNotes.trim(),
    parts_str: combinedPartsStrParts.join('\n\n'),
    warehouse_type: warehouseType.value,
    diagnose_tech: selectedTechName.value || resolveTechHumanName(currentTicket.value?.technician_id) || '',
    parts_operations: partsOps,
    from_diagnose: true
  }

  patchTicketAcrossStores(updatedTicket)
  return updatedTicket
}

const save = () => {
  const updatedTicket = buildUpdatedTicket()
  emit('save', updatedTicket)
  emit('close')
}

const proceedToSettlement = () => {
  const updatedTicket = buildUpdatedTicket()
  emit('save', updatedTicket)
  emit('close')
  setTimeout(() => {
    emit('open-settlement', updatedTicket)
  }, 80)
}
</script>

<style scoped>
.diag-no-scrollbar::-webkit-scrollbar { display: none; }
.diag-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.diag-input:focus {
  border-color: var(--diag-accent);
}
.diag-chip:hover {
  border-color: var(--diag-accent);
  background-color: var(--diag-accent-soft);
  color: var(--diag-accent);
}
.ticket-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.ticket-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--diag-accent); }
</style>