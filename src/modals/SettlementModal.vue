<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      class="fixed inset-0 z-[36400] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn sm:pt-20 font-sans"
      :style="accentVars"
    >
      <div class="relative w-full max-w-[1360px]">

        <!-- ============================================================== -->
        <!-- ZAKŁADKI WIZYT DESKTOP (>= 640px: WIZYTA I, II, III...)        -->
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

            <button
              v-if="v.id === activeVisitId && idx > 0"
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
          <!-- Nagłówek -->
          <div
            class="px-4 sm:px-6 md:px-8 py-3.5 sm:py-4 border-b flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2.5 sm:gap-4 shrink-0 relative z-30"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          >
            <div class="flex items-start justify-between gap-3 w-full sm:w-auto min-w-0">
              <div class="flex items-center gap-3 min-w-0">
                <div
                  class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border shrink-0"
                  :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
                </div>
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                    <h3 class="text-xs sm:text-base font-black tracking-tight uppercase" :class="isDark ? 'text-white' : 'text-slate-800'">
                      Rozliczenie
                    </h3>
                    <span
                      class="px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-mono font-black border"
                      :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                    >
                      #{{ currentTicketDisplayId }}
                    </span>
                    <span
                      v-if="stationMeta.qp"
                      class="px-2 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-mono font-black border"
                      :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                    >
                      {{ stationMeta.qp }}
                    </span>
                  </div>
                  <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                    {{ [stationMeta.model, stationMeta.client, stationMeta.country].filter(Boolean).join(' • ') }}
                  </p>
                </div>
              </div>

              <button
                type="button"
                @click="$emit('close')"
                class="sm:hidden w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-rose-400' : 'bg-slate-50 border-slate-200 text-slate-400'"
              >✕</button>
            </div>

            <div class="flex items-center gap-2 flex-wrap w-full sm:w-auto sm:ml-auto justify-between sm:justify-end">
              <!-- Przełącznik trybu rozliczenia: EEP (EUR) vs EKOEN (PLN) -->
              <div
                class="flex p-1 rounded-xl border"
                :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'"
              >
                <button
                  type="button"
                  @click="settlementMode = 'EEP'"
                  class="px-2.5 sm:px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                  :style="settlementMode === 'EEP' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                  :class="settlementMode === 'EEP' ? 'shadow-xs' : 'text-slate-400 hover:text-slate-600'"
                >
                  EEP (EUR)
                </button>
                <button
                  type="button"
                  @click="settlementMode = 'EKOEN'"
                  class="px-2.5 sm:px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                  :class="settlementMode === 'EKOEN' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-600'"
                >
                  EKOEN (PLN)
                </button>
              </div>

              <div class="flex items-center gap-1.5">
                <a
                  v-if="activeReportUrl"
                  :href="activeReportUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 px-2.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                  title="Otwórz wygenerowany raport PDF"
                >
                  <span>PDF ↗</span>
                </a>

                <div
                  class="px-2.5 py-1.5 rounded-xl border text-[9.5px] sm:text-[10px] font-mono font-black uppercase tracking-wider flex items-center gap-1"
                  :style="{ backgroundColor: `${activeAccentHex}12`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  <span class="hidden sm:inline">1 EUR =</span>
                  <span>{{ (Number(nbpRate) || 4.30).toFixed(4) }} zł</span>
                </div>

                <button
                  type="button"
                  @click="$emit('close')"
                  class="hidden sm:flex w-9 h-9 rounded-xl border items-center justify-center transition-colors cursor-pointer"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-rose-400' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-slate-100'"
                >✕</button>
              </div>
            </div>
          </div>

          <!-- MOBILNY PASEK WIZYT (<640px) ORAZ PRZEŁĄCZNIK 2 SEKCJI (<1024px) -->
          <div
            class="lg:hidden px-3.5 py-2.5 border-b shrink-0 space-y-2"
            :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
          >
            <!-- Pigułki Wizyt na telefonie (< 640px) -->
            <div class="sm:hidden flex items-center gap-1.5 overflow-x-auto stl-no-scrollbar pb-0.5">
              <div
                v-for="(v, idx) in visits"
                :key="'msv_' + v.id"
                @click="switchVisit(v.id)"
                class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
                :class="v.id === activeVisitId
                  ? 'text-white shadow-xs'
                  : (isDark ? 'bg-[#0b1120] border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
                :style="v.id === activeVisitId ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
              >
                <span>Wizyta {{ v.label }}</span>
                <button
                  v-if="v.id === activeVisitId && idx > 0"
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

            <!-- Przełącznik 2 sekcji pod kciuk (< 1024px) -->
            <div
              class="grid grid-cols-2 p-1 rounded-xl border gap-1"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
            >
              <button
                type="button"
                @click="mobileSettleTab = 'PARAMS'"
                class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                :class="mobileSettleTab === 'PARAMS'
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                1. Parametry wizyty
              </button>
              <button
                type="button"
                @click="mobileSettleTab = 'CALC'"
                class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 truncate"
                :class="mobileSettleTab === 'CALC'
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                <span class="truncate">2. Kalkulator</span>
                <span
                  class="px-1.5 py-0.2 rounded-full text-[9.5px] font-mono text-white shrink-0"
                  :style="{ backgroundColor: settlementMode === 'EKOEN' ? '#0284c7' : activeAccentHex }"
                >
                  {{ settlementMode === 'EKOEN' ? `${(Number(activeVisit.total_pln) || 0).toFixed(0)} zł` : `€${(Number(currentVisitTotalEur) || 0).toFixed(0)}` }}
                </span>
              </button>
            </div>
          </div>

          <!-- Ciało Modala -->
          <div
            class="flex-1 overflow-y-auto ticket-custom-scrollbar p-3.5 sm:p-5 md:p-6"
            :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
          >
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">

              <!-- ======================================================== -->
              <!-- LEWA KOLUMNA: Parametry Wizyty i Komentarz               -->
              <!-- ======================================================== -->
              <div
                class="lg:col-span-4 flex-col gap-4"
                :class="mobileSettleTab !== 'PARAMS' ? 'hidden lg:flex' : 'flex'"
              >
                <div
                  class="border rounded-2xl p-5 shadow-2xs space-y-4"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                >
                  <div class="flex items-center justify-between border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Parametry wizyty</h4>
                    <span class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                      WIZYTA {{ activeVisit.label }}
                    </span>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest mb-1.5" :style="{ color: activeAccentHex }">
                      Płatnik / Kontrahent
                    </label>
                    <input
                      type="text"
                      v-model="activeVisit.client"
                      placeholder="Na kogo wystawić rozliczenie..."
                      class="stl-input w-full border rounded-xl px-3.5 py-2 text-xs font-extrabold focus:outline-none transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                    />
                  </div>

                  <!-- Region EEP lub Oferta OES (z podpowiedzią z sys_offers!) -->
                  <div v-if="settlementMode === 'EEP'">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-sky-500 mb-1.5">
                      Region cennikowy EEP
                    </label>
                    <select
                      v-model.number="activeVisit.region"
                      @change="recalculateRegionRates"
                      class="stl-input w-full border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-sky-500/10 border-sky-500/30 text-slate-100' : 'bg-sky-50/60 border-sky-200 text-slate-800'"
                    >
                      <option :value="1">Region 1 (AT, DE, FR, NL — €90/h)</option>
                      <option :value="2">Region 2 (PL, CZ, SK, RO — €60/h)</option>
                      <option :value="3">Region 3 (CH, LU — €125/h)</option>
                      <option :value="4">Region 4 (DK, FI, SE, NO — €100/h)</option>
                    </select>
                  </div>

                  <div v-else class="space-y-1.5">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-sky-500">
                      Numer oferty OES / Zlecenia EKOEN
                    </label>
                    <input
                      type="text"
                      v-model="activeVisit.offer_number"
                      placeholder="np. OES/045/2026 lub EE_014"
                      class="stl-input w-full border rounded-xl px-3.5 py-2 text-xs font-black font-mono focus:outline-none"
                      :class="isDark ? 'bg-sky-500/10 border-sky-500/30 text-sky-200' : 'bg-sky-50/60 border-sky-200 text-sky-900'"
                    />
                    <button
                      v-if="detectedLinkedOffer"
                      type="button"
                      @click="applyLinkedOfferToVisit"
                      class="w-full py-1.5 px-2.5 rounded-lg border text-[10px] font-black flex items-center justify-between cursor-pointer transition-colors"
                      :style="{ backgroundColor: `${activeAccentHex}12`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                    >
                      <span class="truncate">Wstaw z oferty: {{ detectedLinkedOffer.offer_number }}</span>
                      <span class="font-mono shrink-0">{{ Number(detectedLinkedOffer.total_netto || 0).toFixed(2) }} PLN</span>
                    </button>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Przypisany Serwisant</label>
                    <select
                      v-model="activeVisit.tech"
                      class="stl-input w-full border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700'"
                    >
                      <option value="">-- Wybierz Serwisanta --</option>
                      <option
                        v-if="activeVisit.tech && !availableTechs.includes(activeVisit.tech)"
                        :value="activeVisit.tech"
                      >
                        {{ activeVisit.tech }} (archiwalny)
                      </option>
                      <option v-for="t in availableTechs" :key="t" :value="t">{{ t }}</option>
                    </select>
                  </div>

                  <div class="grid grid-cols-2 gap-3">
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Data Wizyty</label>
                      <input
                        type="date"
                        v-model="activeVisit.date"
                        class="stl-input w-full border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700'"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Typ Realizacji</label>
                      <select
                        v-model="activeVisit.type"
                        class="stl-input w-full border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700'"
                      >
                        <option value="Awaryjne">Awaryjne</option>
                        <option value="Planowane">Planowane</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Wynik wizyty</label>
                    <select
                      v-model="activeVisit.status_fixed"
                      class="stl-input w-full border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700'"
                    >
                      <option value="TAK">Stacja Naprawiona</option>
                      <option value="NIE">Nienaprawiona</option>
                      <option value="PRZEGLĄD">Przegląd / Maintenance</option>
                    </select>

                    <label class="flex items-center gap-2 mt-3 cursor-pointer select-none">
                      <input type="checkbox" v-model="activeVisit.status_revisit" class="rounded accent-amber-500" />
                      <span class="text-[10.5px] font-black uppercase tracking-wider text-amber-500">Wymagana ponowna wizyta</span>
                    </label>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Komentarz do rozliczenia</label>
                    <textarea
                      v-model="activeVisit.notes"
                      rows="3"
                      placeholder="Wykonane czynności, uwagi do faktury..."
                      class="stl-input w-full border rounded-xl px-3 py-2 text-xs font-medium focus:outline-none resize-none ticket-custom-scrollbar"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    ></textarea>
                  </div>
                </div>
              </div>

              <!-- ======================================================== -->
              <!-- PRAWA KOLUMNA: Kalkulator EEP (EUR) lub EKOEN (PLN)      -->
              <!-- ======================================================== -->
              <div
                class="lg:col-span-8 flex-col gap-4"
                :class="mobileSettleTab !== 'CALC' ? 'hidden lg:flex' : 'flex'"
              >
                <template v-if="settlementMode === 'EEP'">
                  <div
                    class="border rounded-2xl shadow-2xs flex flex-col overflow-hidden"
                    :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                  >
                    <div
                      class="px-5 py-4 border-b flex flex-col gap-3"
                      :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50/60 border-slate-100'"
                    >
                      <div class="flex items-center justify-between gap-2 flex-wrap">
                        <h4 class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          Wykonane Usługi (Cenniki Ekoenergetyka)
                        </h4>
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <button
                            v-if="linkedReportDraft && linkedReportDraft.actionRows?.length > 0"
                            type="button"
                            @click="applyReportDraftToActiveVisit(linkedReportDraft)"
                            class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                            :style="{ backgroundColor: `${activeAccentHex}16`, borderColor: `${activeAccentHex}45`, color: activeAccentHex }"
                            title="Zaznacz w cenniku czynności wpisane wcześniej w Generatorze Raportu PDF"
                          >
                            ↻ Pobierz czynności z Raportu ({{ linkedReportDraft.actionRows.length }})
                          </button>
                          <button
                            v-if="recommendedPricelist && (!activeVisit.pricelists || !activeVisit.pricelists.includes(recommendedPricelist))"
                          type="button"
                          @click="selectedPricelistId = recommendedPricelist; addPricelistBlock()"
                          class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                          :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}40`, color: activeAccentHex }"
                        >
                          + Podpowiedź dla modelu: {{ recommendedPricelist }}
                          </button>
                        </div>
                      </div>

                      <div class="flex gap-2.5 flex-wrap sm:flex-nowrap">
                        <select
                          v-model="selectedPricelistId"
                          class="stl-input flex-1 border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                        >
                          <option value="">-- Wybierz cennik ładowarki --</option>
                          <option v-for="pl in availablePricelists" :key="pl" :value="pl">{{ pl }}</option>
                        </select>
                        <button
                          type="button"
                          @click="addPricelistBlock"
                          class="font-extrabold px-4 py-2 rounded-xl text-xs uppercase tracking-wider transition-all text-white cursor-pointer shrink-0 hover:brightness-95"
                          :style="{ backgroundColor: activeAccentHex }"
                        >
                          + Dodaj cennik
                        </button>
                      </div>

                      <div
                        class="stl-input relative flex items-center border rounded-xl overflow-hidden transition-colors"
                        :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                      >
                        <div class="flex items-center justify-center pl-3 w-8 h-full shrink-0 text-slate-400">
                          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                        </div>
                        <input
                          type="text"
                          v-model="serviceSearchQuery"
                          placeholder="Filtruj rozwinięty cennik po nazwie usługi lub L.p..."
                          class="w-full pl-2 pr-3 py-2 text-xs font-bold bg-transparent focus:outline-none"
                          :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-700'"
                        />
                      </div>

                      <div class="flex items-center gap-2 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">
                        <input
                          type="text"
                          v-model="customServiceName"
                          @keydown.enter.prevent="addCustomService"
                          placeholder="Pozycja spoza cennika..."
                          class="stl-input flex-1 border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none"
                          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                        />
                        <input
                          type="number"
                          v-model.number="customServicePrice"
                          @keydown.enter.prevent="addCustomService"
                          placeholder="Kwota €"
                          class="stl-input w-24 border rounded-xl px-3 py-2 text-xs font-black font-mono text-center focus:outline-none shrink-0"
                          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                        />
                        <button
                          type="button"
                          @click="addCustomService"
                          class="px-3.5 py-2 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                          :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'"
                        >
                          + Dodaj
                        </button>
                      </div>
                    </div>

                    <div class="p-4 min-h-[210px] ticket-custom-scrollbar overflow-y-auto max-h-[340px] space-y-2">
                      <div v-if="!activeVisit.pricelists || activeVisit.pricelists.length === 0" class="text-center text-xs font-bold text-slate-400 py-10 uppercase tracking-widest">
                        Wybierz cennik z listy powyżej, aby zaznaczyć wykonane czynności.
                      </div>

                      <div
                        v-for="plName in activeVisit.pricelists"
                        :key="plName"
                        class="flex flex-col border rounded-xl overflow-hidden transition-all"
                        :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-white'"
                      >
                        <div
                          @click="togglePricelistAccordion(plName)"
                          class="flex items-center justify-between p-3 border-b cursor-pointer select-none transition-colors"
                          :class="isDark ? 'bg-slate-900 hover:bg-slate-800 border-slate-800' : 'bg-slate-50 hover:bg-slate-100 border-slate-100'"
                        >
                          <h5
                            class="text-[11px] font-black uppercase tracking-widest flex items-center gap-2"
                            :style="expandedPricelist === plName ? { color: activeAccentHex } : {}"
                          >
                            <svg class="w-4 h-4 transition-transform duration-200" :class="expandedPricelist === plName ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="6 9 12 15 18 9"/></svg>
                            <span>{{ plName }}</span>
                          </h5>
                          <button
                            type="button"
                            @click.stop="removePricelistBlock(plName)"
                            class="text-slate-400 hover:text-rose-500 transition-colors text-[9.5px] font-black uppercase tracking-wider cursor-pointer"
                          >
                            Usuń cennik
                          </button>
                        </div>

                        <div v-show="expandedPricelist === plName" class="flex flex-col gap-1.5 p-2.5">
                          <label
                            v-for="item in getFilteredItems(plName)"
                            :key="item.id"
                            class="flex items-center gap-3 p-2.5 border rounded-xl cursor-pointer transition-all select-none"
                            :style="isServiceSelected(item.id) ? { borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}12` } : {}"
                            :class="isServiceSelected(item.id) ? '' : (isDark ? 'border-slate-800 bg-slate-900 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300')"
                          >
                            <input
                              type="checkbox"
                              :checked="isServiceSelected(item.id)"
                              @change="toggleService(item, $event)"
                              class="rounded shrink-0"
                              :style="{ accentColor: activeAccentHex }"
                            />
                            <span class="flex-1 text-xs font-bold truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'" :title="item.displayName">
                              {{ item.displayName }}
                            </span>

                            <!-- Krotność wykonania pozycji (dotykowy rozmiar na mobile) -->
                            <div
                              v-if="isServiceSelected(item.id) && plName !== 'Dodatkowe'"
                              @click.prevent.stop
                              class="inline-flex items-center rounded-lg border overflow-hidden shrink-0"
                              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                            >
                              <button
                                type="button"
                                @click.prevent.stop="changeServiceQty(item, -1)"
                                class="w-7 h-7 sm:w-5 sm:h-5 flex items-center justify-center text-xs sm:text-[11px] font-black hover:bg-black/10 active:scale-95 cursor-pointer"
                              >−</button>
                              <span
                                class="px-1.5 text-[10.5px] sm:text-[10px] font-mono font-black"
                                :style="getSelectedServiceQty(item.id) > 1 ? { color: activeAccentHex } : {}"
                              >
                                x{{ getSelectedServiceQty(item.id) }}
                              </span>
                              <button
                                type="button"
                                @click.prevent.stop="changeServiceQty(item, 1)"
                                class="w-7 h-7 sm:w-5 sm:h-5 flex items-center justify-center text-xs sm:text-[11px] font-black hover:bg-black/10 active:scale-95 cursor-pointer"
                              >+</button>
                            </div>

                            <span
                              v-if="item.time"
                              class="text-[10px] font-mono font-bold px-2 py-0.5 rounded border shrink-0"
                              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'"
                            >
                              {{ item.time }} h
                            </span>
                            <span class="text-xs font-mono font-black w-16 text-right shrink-0" :style="{ color: activeAccentHex }">
                              €{{ ((Number(item.price) || 0) * (isServiceSelected(item.id) && plName !== 'Dodatkowe' ? getSelectedServiceQty(item.id) : 1)).toFixed(2) }}
                            </span>
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Robocizna i Dojazd -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div
                      class="border rounded-2xl p-4 shadow-2xs"
                      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                    >
                      <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Dodatkowe Godziny (RBH)</h4>
                      <div class="flex items-center gap-3">
                        <div class="flex-1">
                          <label class="block text-[9px] font-bold uppercase text-slate-400 mb-1">Godziny</label>
                          <input
                            type="number"
                            v-model.number="activeVisit.rbg_qty"
                            min="0"
                            step="0.5"
                            class="stl-input w-full border rounded-xl px-3 py-2 text-sm font-black font-mono text-center focus:outline-none"
                            :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                          />
                        </div>
                        <div class="text-slate-400 font-black mt-4">×</div>
                        <div class="flex-1">
                          <label class="block text-[9px] font-bold uppercase text-slate-400 mb-1">Stawka (€)</label>
                          <input
                            type="number"
                            v-model.number="activeVisit.rbg_rate"
                            min="0"
                            class="stl-input w-full border rounded-xl px-3 py-2 text-sm font-black font-mono text-center focus:outline-none"
                            :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                          />
                        </div>
                      </div>
                    </div>

                    <div
                      class="border rounded-2xl p-4 shadow-2xs"
                      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                    >
                      <div class="flex items-center justify-between mb-3">
                        <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Dojazd</h4>
                        <div
                          class="flex p-0.5 rounded-lg border"
                          :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'"
                        >
                          <button
                            type="button"
                            @click="activeVisit.travel_type = 'ryczalt'"
                            class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase transition-all cursor-pointer"
                            :class="activeVisit.travel_type === 'ryczalt' ? (isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-800 shadow-2xs') : 'text-slate-400'"
                          >Ryczałt</button>
                          <button
                            type="button"
                            @click="activeVisit.travel_type = 'km'"
                            class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase transition-all cursor-pointer"
                            :class="activeVisit.travel_type === 'km' ? (isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-800 shadow-2xs') : 'text-slate-400'"
                          >Kilometry</button>
                        </div>
                      </div>

                      <div v-if="activeVisit.travel_type === 'ryczalt'">
                        <label class="block text-[9px] font-bold uppercase text-slate-400 mb-1">Kwota Ryczałtu (€)</label>
                        <input
                          type="number"
                          v-model.number="activeVisit.travel_flat"
                          min="0"
                          class="stl-input w-full border rounded-xl px-3 py-2 text-sm font-black font-mono text-center focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        />
                      </div>
                      <div v-else class="flex items-center gap-3">
                        <div class="flex-1">
                          <label class="block text-[9px] font-bold uppercase text-slate-400 mb-1">Kilometry</label>
                          <input
                            type="number"
                            v-model.number="activeVisit.travel_km"
                            min="0"
                            class="stl-input w-full border rounded-xl px-3 py-2 text-sm font-black font-mono text-center focus:outline-none"
                            :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                          />
                        </div>
                        <div class="text-slate-400 font-black mt-4">×</div>
                        <div class="flex-1">
                          <label class="block text-[9px] font-bold uppercase text-slate-400 mb-1">Stawka/KM (€)</label>
                          <input
                            type="number"
                            v-model.number="activeVisit.travel_rate"
                            min="0"
                            step="0.05"
                            class="stl-input w-full border rounded-xl px-3 py-2 text-sm font-black font-mono text-center focus:outline-none"
                            :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Dodatkowy koszt własny zlecenia EEP -->
                  <div
                    class="border rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-4"
                    :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                  >
                    <div>
                      <h4 class="text-[10px] font-black uppercase tracking-widest text-rose-500">Dodatkowy koszt własny zlecenia (EUR)</h4>
                      <p class="text-[10px] font-semibold text-slate-400 mt-0.5">Ewidencja zakupu zewnętrznego lub podwykonawcy na tej wizycie.</p>
                    </div>
                    <input
                      type="number"
                      v-model.number="activeVisit.order_cost_eur"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      class="w-32 border rounded-xl px-3 py-2 text-sm font-black font-mono text-right text-rose-500 focus:outline-none"
                      :class="isDark ? 'bg-rose-500/10 border-rose-500/30' : 'bg-rose-50/40 border-rose-200'"
                    />
                  </div>
                </template>

                <!-- KALKULATOR ROZLICZENIA WŁASNEGO EKOEN (PLN) -->
                <div v-else class="flex flex-col gap-4">
                  <div
                    class="border rounded-2xl p-6 shadow-2xs space-y-5"
                    :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                  >
                    <div class="border-b pb-3 flex items-center justify-between" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                      <div>
                        <h4 class="text-xs font-black uppercase tracking-widest text-sky-500">Rozliczenie Komercyjne / Wewnętrzne EKOEN (PLN)</h4>
                        <p class="text-[10.5px] font-semibold text-slate-400 mt-0.5"> Dane finansowe i logistyczne wizyty pod zestawienia księgowe.</p>
                      </div>
                      <span class="px-3 py-1 rounded-lg bg-sky-500/15 text-sky-500 border border-sky-500/30 text-[10px] font-black uppercase">
                        Wizyta {{ activeVisit.label }}
                      </span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label class="block text-[10px] font-black uppercase tracking-widest mb-1.5" :style="{ color: activeAccentHex }">Kwota do FV netto (PLN)</label>
                        <input
                          type="number"
                          v-model.number="activeVisit.total_pln"
                          step="0.01"
                          placeholder="0.00"
                          class="stl-input w-full border rounded-xl px-3.5 py-2.5 text-sm font-black font-mono focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-emerald-50/40 border-emerald-200 text-slate-800'"
                        />
                      </div>
                      <div>
                        <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Zlecenie wew. bez FV (PLN)</label>
                        <input
                          type="number"
                          v-model.number="activeVisit.internal_cost_pln"
                          step="0.01"
                          placeholder="0.00"
                          class="stl-input w-full border rounded-xl px-3.5 py-2.5 text-sm font-black font-mono focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        />
                      </div>
                      <div>
                        <label class="block text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1.5">Koszt roboczy (PLN)</label>
                        <input
                          type="number"
                          v-model.number="activeVisit.labor_cost_pln"
                          step="0.01"
                          placeholder="0.00"
                          class="w-full border rounded-xl px-3.5 py-2.5 text-sm font-black font-mono text-rose-500 focus:outline-none"
                          :class="isDark ? 'bg-rose-500/10 border-rose-500/30' : 'bg-rose-50/30 border-rose-200'"
                        />
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-4 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                      <div class="sm:col-span-3">
                        <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Wystawiono FV</label>
                        <select
                          v-model="activeVisit.invoice_issued"
                          class="stl-input w-full border rounded-xl px-3 py-2.5 text-xs font-black focus:outline-none cursor-pointer"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        >
                          <option value="NIE">NIE</option>
                          <option value="TAK">TAK</option>
                        </select>
                      </div>

                      <div class="sm:col-span-5">
                        <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Trasa przejazdu</label>
                        <input
                          type="text"
                          v-model="activeVisit.route"
                          placeholder="np. Zielona Góra - Wrocław - ZG"
                          class="stl-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        />
                      </div>

                      <div class="sm:col-span-2">
                        <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Kilometry</label>
                        <input
                          type="number"
                          v-model.number="activeVisit.km"
                          min="0"
                          placeholder="0"
                          class="stl-input w-full border rounded-xl px-3 py-2.5 text-xs font-black font-mono text-center focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        />
                      </div>

                      <div class="sm:col-span-2">
                        <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Nocleg</label>
                        <select
                          v-model="activeVisit.lodging"
                          class="stl-input w-full border rounded-xl px-3 py-2.5 text-xs font-black focus:outline-none cursor-pointer"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        >
                          <option value="NIE">NIE</option>
                          <option value="TAK">TAK</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          </div>

          <!-- ============================================================ -->
          <!-- STOPKA PODSUMOWUJĄCA (KOMPAKTOWA NA MOBILE + SAFE-AREA)      -->
          <!-- ============================================================ -->
          <div
            class="px-3.5 sm:px-6 md:px-8 py-3 sm:py-4 border-t shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
          >
            <div v-if="settlementMode === 'EEP'" class="flex items-center justify-between sm:justify-start gap-4 sm:gap-6">
              <div class="hidden sm:flex flex-col border-r pr-6" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
                <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Wizyta {{ activeVisit.label }}</span>
                <span class="text-lg font-black font-mono" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  € {{ (Number(currentVisitTotalEur) || 0).toFixed(2) }}
                </span>
              </div>

              <div class="flex sm:flex-col items-baseline sm:items-start justify-between w-full sm:w-auto gap-2">
                <span class="text-[9.5px] sm:text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                  Łącznie EEP:
                </span>
                <div class="flex items-baseline gap-2">
                  <span class="text-lg sm:text-2xl md:text-3xl font-black font-mono tracking-tight" :style="{ color: activeAccentHex }">
                    € {{ (Number(globalTotalEur) || 0).toFixed(2) }}
                  </span>
                  <span class="text-[10.5px] sm:text-xs font-mono font-bold text-slate-400">
                    (~ {{ ((Number(globalTotalEur) || 0) * (Number(nbpRate) || 4.3)).toFixed(0) }} zł)
                  </span>
                </div>
              </div>
            </div>

            <div v-else class="flex items-center justify-between sm:justify-start gap-4 sm:gap-6">
              <div class="hidden sm:flex flex-col border-r pr-6" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
                <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Wizyta {{ activeVisit.label }} (FV)</span>
                <span class="text-lg font-black font-mono" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  {{ (Number(activeVisit.total_pln) || 0).toFixed(2) }} PLN
                </span>
              </div>

              <div class="flex sm:flex-col items-baseline sm:items-start justify-between w-full sm:w-auto gap-2">
                <span class="text-[9.5px] sm:text-[10px] font-black text-sky-500 uppercase tracking-widest">
                  Łącznie EKOEN:
                </span>
                <div class="flex items-baseline gap-2">
                  <span class="text-lg sm:text-2xl md:text-3xl font-black font-mono text-sky-500 tracking-tight">
                    {{ (Number(globalTotalPln) || 0).toFixed(2) }} PLN
                  </span>
                  <span v-if="globalInternalPln > 0" class="text-[10.5px] sm:text-xs font-extrabold text-slate-400">
                    (+ wew: {{ globalInternalPln.toFixed(0) }} zł)
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1.5 sm:gap-2.5 w-full sm:w-auto sm:ml-auto justify-end">
              <button
                v-if="canDelete"
                type="button"
                @click="confirmModalState = { show: true, type: 'delete_settlement' }"
                class="bg-rose-500/10 text-rose-500 border border-rose-500/30 font-extrabold py-2.5 px-3 sm:px-4 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider hover:bg-rose-500 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                Usuń
              </button>

              <button
                type="button"
                @click="$emit('close')"
                class="border font-extrabold py-2.5 px-3.5 sm:px-5 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
              >
                Anuluj
              </button>

              <button
                v-if="!isAlreadySettled"
                type="button"
                :disabled="isSaving"
                @click="saveSettlement(true)"
                class="border font-black py-2.5 px-3 sm:px-4 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300 hover:bg-amber-500 hover:text-white' : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-500 hover:text-white'"
                title="Zapisz kalkulację jako Wstępnie rozliczone (do późniejszej weryfikacji)"
              >
                Wstępnie
              </button>

              <button
                type="button"
                @click="saveSettlement(false)"
                :disabled="isSaving"
                class="flex-1 sm:flex-initial text-white font-black py-2.5 px-4 sm:px-7 rounded-xl text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest transition-all shadow-md flex items-center justify-center gap-1.5 sm:gap-2 disabled:opacity-50 cursor-pointer hover:brightness-95"
                :style="{ backgroundColor: activeAccentHex }"
              >
                <span class="truncate">{{ saveBtnText }}</span>
                <svg v-if="!isSaving" class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              </button>
            </div>
          </div>

        </div>
      </div>

      <!-- Wspólny ConfirmModal dla usuwania wizyty lub całego rozliczenia -->
      <ConfirmModal
        :show="confirmModalState.show"
        :message="confirmModalState.type === 'delete_settlement'
          ? 'Czy na pewno chcesz całkowicie usunąć to rozliczenie? Kalkulacja zostanie wyczyszczona, a zgłoszenie wróci do puli.'
          : 'Czy na pewno chcesz usunąć wybraną zakładkę wizyty z rozliczenia?'"
        @cancel="confirmModalState.show = false"
        @confirm="executeConfirmModal"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { useTicketAutoStatus } from '../composables/useTicketAutoStatus'
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  useBillingsStore,
  toRomanVisitLabel,
  formatVisitCanonicalLine,
  upgradeHistoricalVisitsWithPricelists,
  resolveCanonicalPricelistName
} from '../stores/useBillingsStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useReportsStore } from '../stores/useReportsStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence, normalizeShortQp } from '../composables/useModalIntelligence'
import ConfirmModal from '../common/ConfirmModal.vue'

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const props = defineProps({
  show: Boolean,
  ticketId: [String, Number]
})

const emit = defineEmits(['close', 'save'])

const store = useBillingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const offersStore = useOffersStore()
const reportsStore = useReportsStore()
const { getOperationalStatus } = useTicketAutoStatus()
const techniciansStore = useTechniciansStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const { canDeleteRecords, ensureReferenceData, findStationByQp, unifiedTickets } = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--stl-accent': activeAccentHex.value }))

const nbpRate = computed(() => Number(store.nbpRate) || 4.30)
const isSaving = ref(false)
const currentTicket = ref(null)
const settlementMode = ref('EEP')
const parsedSavedRoot = ref(null)

const visits = ref([])
const activeVisitId = ref(null)
const mobileSettleTab = ref('PARAMS')
const selectedPricelistId = ref('')
const expandedPricelist = ref('')
const serviceSearchQuery = ref('')
const customServiceName = ref('')
const customServicePrice = ref(0)
const confirmModalState = ref({ show: false, type: '', targetId: null })

const availableTechs = computed(() => {
  const inactiveNames = new Set(
    (techniciansStore.technicians || [])
      .filter(t => String(t?.is_active ?? 'TAK').toUpperCase() === 'NIE')
      .map(t => String(t?.name || '').trim().toLowerCase())
      .filter(Boolean)
  )
  const set = new Set()
  const add = (t) => {
    if (t && typeof t === 'object' && String(t.is_active ?? 'TAK').toUpperCase() === 'NIE') return
    const nm = typeof t === 'string' ? t.trim() : String(t?.name || '').trim()
    if (!nm || /^[0-9a-f-]{24,}$/i.test(nm)) return
    if (inactiveNames.has(nm.toLowerCase())) return
    set.add(nm)
  }
  ;(store.techList || []).forEach(add)
  ;(techniciansStore.technicians || []).forEach(add)
  ;(ticketsStore.techList || []).forEach(add)
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'))
})

const availablePricelists = computed(() => Object.keys(store.pricelists || {}))

const detectRegionByCountry = (countryStr) => {
  const c = String(countryStr || '').toUpperCase()
  if (/(NIEMCY|GERMANY|\bDE\b|AUSTRIA|\bAT\b|FRANCJA|FRANCE|\bFR\b|HOLANDIA|NETHERLANDS|\bNL\b|BELGIA)/.test(c)) return 1
  if (/(SZWAJCARIA|SWITZERLAND|\bCH\b|LUKSEMBURG|\bLU\b)/.test(c)) return 3
  if (/(DANIA|DENMARK|\bDK\b|SZWECJA|SWEDEN|\bSE\b|NORWEGIA|NORWAY|\bNO\b|FINLANDIA|\bFI\b)/.test(c)) return 4
  return 2
}

const getRatesForRegion = (regionIdx) => {
  if (regionIdx === 1) return { travel_flat: 170, rbg_rate: 90, travel_rate: 0.80 }
  if (regionIdx === 3) return { travel_flat: 245, rbg_rate: 125, travel_rate: 1.20 }
  if (regionIdx === 4) return { travel_flat: 190, rbg_rate: 100, travel_rate: 0.90 }
  return { travel_flat: 120, rbg_rate: 60, travel_rate: 0.60 }
}

const stationMeta = computed(() => {
  const t = currentTicket.value || {}
  const qp = normalizeShortQp(t.qp || t.qp_id || t.station_id)
  const st = qp ? findStationByQp(qp) : null
  const model = (st?.model && st.model !== '-') ? st.model : (t.product || t.manufacturer || '')
  const country = st?.raw?.country || t.country || 'Polska'
  const client = t.client || st?.clientName || ''
  return { qp, model, country, client }
})

// Podpowiedź cennika Ekoenergetyka na podstawie modelu stacji
const recommendedPricelist = computed(() => {
  const mdl = String(stationMeta.value.model || '').toLowerCase()
  if (!mdl) return ''
  const pls = availablePricelists.value
  if (mdl.includes('easy')) return pls.find(p => p.toLowerCase().includes('easy')) || ''
  if (mdl.includes('side') || mdl.includes('dlbs')) return pls.find(p => p.toLowerCase().includes('side') || p.toLowerCase().includes('dlbs')) || ''
  if (mdl.includes('sat')) return pls.find(p => p.toLowerCase().includes('sat')) || ''
  return ''
})

// Powiązana oferta OES z modułu Ofert dla trybu EKOEN (PLN)
const detectedLinkedOffer = computed(() => {
  const disp = String(currentTicketDisplayId.value || '').toLowerCase()
  const qp = stationMeta.value.qp
  return (offersStore.offers || []).find(o => {
    if (o.status_offer === 'ANULOWANE') return false
    const tTokens = String(o.ticket_ids || '').toLowerCase().split(/[,;\s]+/)
    if (disp && disp !== '-' && tTokens.includes(disp)) return true
    return Boolean(qp && String(o.station_qp || '').toUpperCase().includes(qp) && Number(o.total_netto) > 0)
  }) || null
})

const applyLinkedOfferToVisit = () => {
  if (!detectedLinkedOffer.value) return
  if (detectedLinkedOffer.value.offer_number && detectedLinkedOffer.value.offer_number !== '-') {
    activeVisit.value.offer_number = detectedLinkedOffer.value.offer_number
  }
  if (Number(detectedLinkedOffer.value.total_netto) > 0) {
    activeVisit.value.total_pln = Number(detectedLinkedOffer.value.total_netto)
  }
  if (detectedLinkedOffer.value.client_name) {
    activeVisit.value.client = detectedLinkedOffer.value.client_name
  }
}

const ensureVisitExtendedFields = (v, fallbackOfferNum = '') => ({
  order_cost_eur: 0,
  offer_number: fallbackOfferNum,
  total_pln: 0,
  internal_cost_pln: 0,
  labor_cost_pln: 0,
  invoice_issued: 'NIE',
  route: '',
  km: 0,
  lodging: 'NIE',
  report_url: '',
  ...v
})

const parseVisitsFromText = (diagStr, notesStr, defaultRegion = 2) => {
  const vArr = []
  const dStr = diagStr || ''
  const nStr = notesStr || ''
  const rates = getRatesForRegion(defaultRegion)

  if (dStr.includes('--- WIZYTA ')) {
    const dBlocks = dStr.split(/--- WIZYTA (.+?) ---\n/)
    const nBlocks = nStr.split(/--- WIZYTA (.+?) ---\n/)

    for (let i = 1; i < dBlocks.length; i += 2) {
      const label = dBlocks[i].trim()
      if (!label) continue
      const nIdx = nBlocks.indexOf(label)
      const note = nIdx !== -1 && nBlocks[nIdx + 1] ? nBlocks[nIdx + 1].trim() : ''

      vArr.push({
        id: Date.now() + i,
        label,
        client: '',
        tech: '',
        date: '',
        type: 'Planowane',
        status_fixed: 'TAK',
        status_revisit: false,
        notes: note,
        region: defaultRegion,
        travel_type: 'ryczalt',
        travel_flat: rates.travel_flat,
        travel_km: 0,
        travel_rate: rates.travel_rate,
        rbg_qty: 0,
        rbg_rate: rates.rbg_rate,
        checkboxes: [],
        pricelists: [],
        selected_services: []
      })
    }
  } else if (dStr.trim() !== '' || nStr.trim() !== '') {
    vArr.push({
      id: Date.now(),
      label: 'I',
      client: '',
      tech: '',
      date: '',
      type: 'Planowane',
      status_fixed: 'TAK',
      status_revisit: false,
      notes: nStr.trim(),
      region: defaultRegion,
      travel_type: 'ryczalt',
      travel_flat: rates.travel_flat,
      travel_km: 0,
      travel_rate: rates.travel_rate,
      rbg_qty: 0,
      rbg_rate: rates.rbg_rate,
      checkboxes: [],
      pricelists: [],
      selected_services: []
    })
  }

  if (vArr.length === 0) {
    vArr.push({
      id: Date.now(),
      label: 'I',
      client: '',
      tech: '',
      date: '',
      type: 'Planowane',
      status_fixed: 'TAK',
      status_revisit: false,
      notes: '',
      region: defaultRegion,
      travel_type: 'ryczalt',
      travel_flat: rates.travel_flat,
      travel_km: 0,
      travel_rate: rates.travel_rate,
      rbg_qty: 0,
      rbg_rate: rates.rbg_rate,
      checkboxes: [],
      pricelists: [],
      selected_services: []
    })
  }
  return vArr
}

const initData = () => {
  ensureReferenceData()
  mobileSettleTab.value = 'PARAMS'
  confirmModalState.value = { show: false, type: '', targetId: null }
  const reqId = String(props.ticketId || '').replace(/^#/, '').toLowerCase().trim()

  // Szukamy zarówno w billingsStore, jak i w ticketsStore / unifiedTickets (gdy otwarto prosto z DiagnoseModal!)
  let t = (store.billings || []).find(x =>
    [x.id, x.ticket_id, x.ticket_code].filter(Boolean).some(k => String(k).replace(/^#/, '').toLowerCase().trim() === reqId)
  )

  const utFallback = unifiedTickets.value.byCode.get(reqId)

  if (t || utFallback) {
    const rawT = t || utFallback.raw || {}
    const qpNorm = normalizeShortQp(rawT.qp || rawT.qp_id || rawT.station_id || utFallback?.qp)
    const stObj = qpNorm ? findStationByQp(qpNorm) : null

    currentTicket.value = {
      ...JSON.parse(JSON.stringify(rawT)),
      qp: qpNorm || 'Brak stacji',
      client: rawT.client || rawT.contact_name || utFallback?.clientName || stObj?.clientName || 'EKOEN',
      product: rawT.product || rawT.manufacturer || stObj?.model || '-',
      country: rawT.country || stObj?.raw?.country || 'Polska',
      technician: rawT.technician || rawT.technician_id || ''
    }
  } else {
    currentTicket.value = {
      id: props.ticketId,
      ticket_id: props.ticketId,
      ticket_code: props.ticketId,
      qp: '',
      client: 'EKOEN',
      product: '-',
      country: 'Polska'
    }
  }

  let sd = currentTicket.value.saved_data
  if (typeof sd === 'string') {
    try { sd = JSON.parse(sd) } catch (_) { sd = null }
  }
  parsedSavedRoot.value = sd || null

  const dispCodeUp = String(currentTicket.value.ekoen_code || currentTicket.value.ticket_code || currentTicket.value.ticket_id || currentTicket.value.id || '').toUpperCase()
  if (sd?.settlement_mode) {
    settlementMode.value = String(sd.settlement_mode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
  } else if (/^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/.test(dispCodeUp)) {
    settlementMode.value = 'EKOEN'
  } else {
    settlementMode.value = 'EEP'
  }

  const autoRegion = detectRegionByCountry(currentTicket.value.country)
  const defaultOfferRef = sd?.offer_number || (settlementMode.value === 'EKOEN' ? dispCodeUp : '')

  // Sprawdzenie daty ostatniej wizyty w Harmonogramie jako domyślnej daty realizacji
  const schedHit = (scheduleStore.events || []).find(ev =>
    String(ev.ticket_id || '').replace(/^#/, '').toLowerCase() === reqId &&
    String(ev.event_type || '').toLowerCase() !== 'absence'
  )
  const fallbackDate = schedHit?.start_time
    ? String(schedHit.start_time).slice(0, 10)
    : String(currentTicket.value.closed_date || currentTicket.value.date_closed || new Date().toISOString()).slice(0, 10)

  const rawItemsStr = String(sd?.items_str || currentTicket.value.items_str || '').trim()
  const upgradeOpts = {
    mode: settlementMode.value,
    region: autoRegion,
    date: sd?.date || fallbackDate,
    tech: sd?.tech || currentTicket.value.technician || '',
    client: sd?.client || currentTicket.value.client || 'EKOEN',
    totalEur: parseFloat(sd?.total_eur ?? currentTicket.value.total_eur) || 0,
    totalPln: parseFloat(sd?.total_pln ?? currentTicket.value.total_pln) || 0,
    offerNumber: defaultOfferRef,
    notes: currentTicket.value.notes || sd?.notes || '',
    reportUrl: currentTicket.value.report_url || sd?.report_url || ''
  }

  const hydratedHistorical = upgradeHistoricalVisitsWithPricelists(
    sd?.visits_array,
    store.pricelists || {},
    rawItemsStr,
    upgradeOpts
  )

  if (hydratedHistorical.length > 0) {
    visits.value = hydratedHistorical.map(v => ensureVisitExtendedFields(v, defaultOfferRef))
  } else {
    const diagnoza = currentTicket.value.raw_diagnoza || sd?.raw_diagnoza || ''
    const notatki = currentTicket.value.notes || sd?.notes || ''
    visits.value = parseVisitsFromText(diagnoza, notatki, autoRegion).map((v, idx) => {
      v.label = toRomanVisitLabel(v.label, idx)
      v.client = currentTicket.value.client || ''
      v.tech = currentTicket.value.technician || ''
      v.date = v.date || fallbackDate
      return ensureVisitExtendedFields(v, defaultOfferRef)
    })
  }

  if (visits.value.length > 0) {
    activeVisitId.value = visits.value[visits.value.length - 1].id
    expandedPricelist.value = visits.value[visits.value.length - 1].pricelists?.[0] || ''
  }

  if (!store.pricelists || Object.keys(store.pricelists).length === 0) {
    store.fetchBillingsData?.()
  }

  const hasSavedVisits = hydratedHistorical.length > 0
  if (!hasSavedVisits && linkedReportDraft.value) {
    applyReportDraftToActiveVisit(linkedReportDraft.value)
  }
}

const linkedReportDraft = computed(() =>
  reportsStore.getReportDraftForTicket([
    props.ticketId,
    currentTicketDisplayId.value,
    currentTicket.value?.id,
    currentTicket.value?.ticket_code,
    currentTicket.value?.ekoen_code
  ])
)

const applyReportDraftToActiveVisit = (draft) => {
  if (!draft || !activeVisit.value) return
  const v = activeVisit.value

  if (draft.client && (!v.client || v.client === 'EKOEN')) v.client = draft.client
  if (draft.technician) v.tech = draft.technician
  if (draft.date) v.date = draft.date
  if (draft.visitType) v.type = String(draft.visitType).toLowerCase().includes('nieplanowana') ? 'Awaryjne' : 'Planowane'
  v.status_fixed = draft.docType === 'PRZEGLAD' ? 'PRZEGLĄD' : (draft.restored === 'NIE' ? 'NIE' : 'TAK')
  if (draft.pdfUrl) v.report_url = draft.pdfUrl
  if (draft.comments && !v.notes) v.notes = draft.comments

  if (!Array.isArray(draft.actionRows) || draft.actionRows.length === 0) return

  if (!v.pricelists) v.pricelists = []
  if (!v.checkboxes) v.checkboxes = []
  if (!v.selected_services) v.selected_services = []

  const regionIdx = Number(v.region) || 2
  const manualNotes = []

  draft.actionRows.forEach((act, idx) => {
    const rawList = String(act.listKey || '').replace(/^cennik\s+/i, '').trim()
    const matchedPl = resolveCanonicalPricelistName(rawList, availablePricelists.value)
    const qty = Math.max(1, Number(act.qty) || 1)

    if (matchedPl && store.pricelists?.[matchedPl] && act.itemNum) {
      const plItems = store.pricelists[matchedPl] || []
      const itemIdx = plItems.findIndex(it => String(it.lp || '').trim() === String(act.itemNum).trim())

      if (itemIdx > -1) {
        const orig = plItems[itemIdx]
        const chkId = `mas_chk_${matchedPl.replace(/[^a-zA-Z0-9]/g, '_')}_${itemIdx}`
        const unitPrice = Number(orig.prices && orig.prices.length >= regionIdx ? orig.prices[regionIdx - 1] : (orig.price || act.itemPrice || 0))
        const dispName = orig.lp ? `[${orig.lp}] ${orig.name}` : orig.name

        if (!v.pricelists.includes(matchedPl)) v.pricelists.push(matchedPl)
        const ex = v.selected_services.find(s => s.id === chkId)
        if (ex) {
          ex.qty = Math.max(ex.qty || 1, qty)
          ex.unitPrice = unitPrice
          ex.price = Math.round(unitPrice * ex.qty * 100) / 100
        } else {
          v.checkboxes.push(chkId)
          v.selected_services.push({
            id: chkId,
            plname: matchedPl,
            lp: orig.lp || '',
            name: dispName,
            unitPrice,
            qty,
            price: Math.round(unitPrice * qty * 100) / 100
          })
        }
        expandedPricelist.value = matchedPl
        return
      }
    }

    const totalPrice = (Number(act.itemPrice) || 0) * qty
    if (totalPrice > 0) {
      if (!v.pricelists.includes('Dodatkowe')) v.pricelists.push('Dodatkowe')
      const customId = `mas_chk_CUSTOM_REP_${Date.now()}_${idx}`
      const prefix = matchedPl && act.itemNum ? `[${matchedPl} #${act.itemNum}] ` : ''
      const qtySuffix = qty > 1 ? ` (x${qty})` : ''
      v.checkboxes.push(customId)
      v.selected_services.push({
        id: customId,
        plname: 'Dodatkowe',
        lp: act.itemNum || '',
        name: `${prefix}${act.cleanText || act.displayText}${qtySuffix}`,
        unitPrice: Number(act.itemPrice) || totalPrice,
        qty: 1,
        price: totalPrice
      })
      if (!expandedPricelist.value) expandedPricelist.value = 'Dodatkowe'
    } else if (act.cleanText) {
      manualNotes.push(act.cleanText)
    }
  })

  if (manualNotes.length > 0 && !v.notes) {
    v.notes = manualNotes.join('\n')
  }
}

// Gdy cenniki doładują się po otwarciu modala -> dopnij checkboxy historyczne lub szkic raportu
watch(() => availablePricelists.value.length, (len) => {
  if (!props.show || len === 0) return
  if (visits.value.length > 0) {
    visits.value = upgradeHistoricalVisitsWithPricelists(
      visits.value,
      store.pricelists || {},
      '',
      { mode: settlementMode.value, region: activeVisit.value?.region || 2 }
    )
    if (!expandedPricelist.value && activeVisit.value?.pricelists?.length > 0) {
      expandedPricelist.value = activeVisit.value.pricelists[0]
    }
  }
  if (linkedReportDraft.value && (!activeVisit.value.selected_services || activeVisit.value.selected_services.length === 0)) {
    applyReportDraftToActiveVisit(linkedReportDraft.value)
  }
})

watch(() => props.show, (isOpen) => {
  if (isOpen) initData()
})

const currentTicketDisplayId = computed(() =>
  String(currentTicket.value?.ekoen_code || currentTicket.value?.ticket_code || currentTicket.value?.ticket_number || currentTicket.value?.ticket_id || currentTicket.value?.id || '-').replace(/^#/, '')
)

const activeVisit = computed({
  get: () => visits.value.find(v => v.id === activeVisitId.value) || {},
  set: (val) => {
    const idx = visits.value.findIndex(v => v.id === activeVisitId.value)
    if (idx !== -1) visits.value[idx] = val
  }
})

const activeReportUrl = computed(() =>
  activeVisit.value?.report_url ||
  parsedSavedRoot.value?.report_url ||
  currentTicket.value?.report_url ||
  currentTicket.value?.raport_url ||
  ''
)

const switchVisit = (id) => {
  activeVisitId.value = id
  expandedPricelist.value = activeVisit.value.pricelists?.[0] || ''
}

const addVisit = () => {
  const nextIdx = visits.value.length
  const label = ROMAN_NUMERALS[nextIdx] || String(nextIdx + 1)
  const v1 = visits.value[0] || {}
  const reg = v1.region || 2
  const rates = getRatesForRegion(reg)

  const newVisit = ensureVisitExtendedFields({
    id: Date.now(),
    label,
    client: v1.client || '',
    tech: v1.tech || '',
    date: new Date().toISOString().slice(0, 10),
    type: 'Planowane',
    status_fixed: 'TAK',
    status_revisit: false,
    notes: '',
    region: reg,
    travel_type: 'ryczalt',
    travel_flat: rates.travel_flat,
    travel_km: 0,
    travel_rate: rates.travel_rate,
    rbg_qty: 0,
    rbg_rate: rates.rbg_rate,
    checkboxes: [],
    pricelists: [],
    selected_services: []
  }, v1.offer_number || '')

  visits.value.push(newVisit)
  activeVisitId.value = newVisit.id
}

const promptDeleteVisit = (id) => {
  const idx = visits.value.findIndex(v => v.id === id)
  if (idx <= 0) return
  confirmModalState.value = { show: true, type: 'delete_visit', targetId: id }
}

const executeConfirmModal = () => {
  const { type, targetId } = confirmModalState.value
  confirmModalState.value = { show: false, type: '', targetId: null }

  if (type === 'delete_visit') {
    const idx = visits.value.findIndex(v => v.id === targetId)
    if (idx <= 0) return
    visits.value.splice(idx, 1)
    visits.value.forEach((v, i) => { v.label = ROMAN_NUMERALS[i] || String(i + 1) })
    activeVisitId.value = visits.value[visits.value.length - 1].id
  } else if (type === 'delete_settlement') {
    executeDeleteSettlement()
  }
}

const addPricelistBlock = () => {
  if (!selectedPricelistId.value) return
  if (!activeVisit.value.pricelists) activeVisit.value.pricelists = []
  if (!activeVisit.value.pricelists.includes(selectedPricelistId.value)) {
    activeVisit.value.pricelists.push(selectedPricelistId.value)
    expandedPricelist.value = selectedPricelistId.value
  }
  selectedPricelistId.value = ''
}

const togglePricelistAccordion = (plName) => {
  expandedPricelist.value = expandedPricelist.value === plName ? '' : plName
  serviceSearchQuery.value = ''
}

const removePricelistBlock = (plName) => {
  activeVisit.value.pricelists = (activeVisit.value.pricelists || []).filter(p => p !== plName)
  activeVisit.value.selected_services = (activeVisit.value.selected_services || []).filter(s => s.plname !== plName)
  const prefix = `mas_chk_${plName.replace(/[^a-zA-Z0-9]/g, '_')}`
  activeVisit.value.checkboxes = (activeVisit.value.checkboxes || []).filter(chk => !chk.includes(prefix))
}

const getFilteredItems = (plName) => {
  if (!activeVisit.value.selected_services) activeVisit.value.selected_services = []

  if (plName === 'Dodatkowe') {
    return activeVisit.value.selected_services
      .filter(s => s.plname === 'Dodatkowe')
      .map(s => ({
        id: s.id,
        displayName: s.name,
        price: Number(s.price) || 0,
        plname: 'Dodatkowe',
        time: ''
      }))
  }

  const items = store.pricelists?.[plName] || []
  const regionIdx = Number(activeVisit.value.region) || 2

  let mapped = items.map((item, index) => {
    const price = Number(item.prices && item.prices.length >= regionIdx ? item.prices[regionIdx - 1] : (item.price || 0))
    const displayName = item.lp ? `[${item.lp}] ${item.name}` : item.name
    return {
      id: `mas_chk_${plName.replace(/[^a-zA-Z0-9]/g, '_')}_${index}`,
      originalId: index,
      name: item.name,
      lp: item.lp || '',
      displayName,
      time: item.time || '',
      price,
      plname: plName
    }
  }).filter(item => !String(item.lp).includes('L.p') && !String(item.name).toLowerCase().includes('aktywnoś'))

  const term = serviceSearchQuery.value.toLowerCase().trim()
  if (term) {
    mapped = mapped.filter(m => m.displayName.toLowerCase().includes(term))
  }
  return mapped
}

const isServiceSelected = (chkId) =>
  Boolean(activeVisit.value.checkboxes && activeVisit.value.checkboxes.includes(chkId))

const getSelectedServiceQty = (chkId) => {
  const hit = (activeVisit.value.selected_services || []).find(s => s.id === chkId)
  return Math.max(1, Number(hit?.qty) || 1)
}

const changeServiceQty = (item, delta) => {
  const hit = (activeVisit.value.selected_services || []).find(s => s.id === item.id)
  if (!hit) return
  const nextQty = Math.max(1, Math.min(20, (Number(hit.qty) || 1) + delta))
  const unitPrice = Number(item.price ?? hit.unitPrice) || 0
  hit.qty = nextQty
  hit.unitPrice = unitPrice
  hit.price = Math.round(unitPrice * nextQty * 100) / 100
}

const toggleService = (item, event) => {
  const isChecked = event.target.checked
  if (!activeVisit.value.checkboxes) activeVisit.value.checkboxes = []
  if (!activeVisit.value.selected_services) activeVisit.value.selected_services = []

  if (isChecked) {
    const unitPrice = Number(item.price) || 0
    activeVisit.value.checkboxes.push(item.id)
    activeVisit.value.selected_services.push({
      id: item.id,
      plname: item.plname,
      lp: item.lp,
      name: item.displayName,
      unitPrice,
      qty: 1,
      price: unitPrice
    })
  } else {
    activeVisit.value.checkboxes = activeVisit.value.checkboxes.filter(id => id !== item.id)
    activeVisit.value.selected_services = activeVisit.value.selected_services.filter(s => s.id !== item.id)
  }
}

const addCustomService = () => {
  const name = customServiceName.value.trim()
  const price = Number(customServicePrice.value) || 0
  if (!name) return

  if (!activeVisit.value.pricelists) activeVisit.value.pricelists = []
  if (!activeVisit.value.pricelists.includes('Dodatkowe')) {
    activeVisit.value.pricelists.push('Dodatkowe')
    expandedPricelist.value = 'Dodatkowe'
  }

  const customId = 'mas_chk_CUSTOM_' + Date.now()
  if (!activeVisit.value.checkboxes) activeVisit.value.checkboxes = []
  if (!activeVisit.value.selected_services) activeVisit.value.selected_services = []

  activeVisit.value.checkboxes.push(customId)
  activeVisit.value.selected_services.push({
    id: customId,
    plname: 'Dodatkowe',
    lp: '',
    name,
    unitPrice: price,
    qty: 1,
    price
  })

  if (typeof google !== 'undefined' && google.script?.run && price > 0) {
    try { google.script.run.saveCustomServiceToPricelist({ name, price }) } catch (_) {}
  }

  customServiceName.value = ''
  customServicePrice.value = 0
}

const recalculateRegionRates = () => {
  const regionIdx = Number(activeVisit.value.region) || 2
  const rates = getRatesForRegion(regionIdx)
  activeVisit.value.travel_flat = rates.travel_flat
  activeVisit.value.rbg_rate = rates.rbg_rate
  activeVisit.value.travel_rate = rates.travel_rate

  visits.value.forEach(v => {
    ;(v.selected_services || []).forEach(svc => {
      if (svc.plname !== 'Dodatkowe') {
        const items = store.pricelists?.[svc.plname] || []
        const originalItem = items.find(i =>
          (svc.lp && String(i.lp || '').trim() === String(svc.lp).trim()) ||
          (i.lp ? `[${i.lp}] ${i.name}` : i.name) === svc.name
        )
        if (originalItem?.prices && originalItem.prices.length >= regionIdx) {
          const unitPrice = Number(originalItem.prices[regionIdx - 1]) || 0
          const qty = Math.max(1, Number(svc.qty) || 1)
          svc.unitPrice = unitPrice
          svc.price = Math.round(unitPrice * qty * 100) / 100
        }
      }
    })
  })
}

const currentVisitTotalEur = computed(() => {
  let eur = 0
  const v = activeVisit.value
  if (!v) return 0

  ;(v.selected_services || []).forEach(svc => { eur += (Number(svc.price) || 0) })
  eur += ((Number(v.rbg_qty) || 0) * (Number(v.rbg_rate) || 0))
  eur += v.travel_type === 'ryczalt'
    ? (Number(v.travel_flat) || 0)
    : ((Number(v.travel_km) || 0) * (Number(v.travel_rate) || 0))

  return Number(eur) || 0
})

const globalTotalEur = computed(() => {
  let total = 0
  visits.value.forEach(v => {
    let vEur = 0
    ;(v.selected_services || []).forEach(svc => { vEur += (Number(svc.price) || 0) })
    vEur += ((Number(v.rbg_qty) || 0) * (Number(v.rbg_rate) || 0))
    vEur += v.travel_type === 'ryczalt'
      ? (Number(v.travel_flat) || 0)
      : ((Number(v.travel_km) || 0) * (Number(v.travel_rate) || 0))
    total += vEur
  })
  return Number(total) || 0
})

const globalTotalPln = computed(() =>
  visits.value.reduce((acc, v) => acc + (Number(v.total_pln) || 0), 0)
)

const globalInternalPln = computed(() =>
  visits.value.reduce((acc, v) => acc + (Number(v.internal_cost_pln) || 0), 0)
)

const bState = computed(() => currentTicket.value?.billing_state || 'NEW')
const tStatus = computed(() => currentTicket.value?.ticket_status || '')
const isAlreadySettled = computed(() =>
  bState.value === 'SETTLED' || bState.value === 'CORRECTED' || tStatus.value === 'Rozliczone' || tStatus.value === 'Poprawione'
)

const saveBtnText = computed(() => {
  if (isSaving.value) return 'ZAPISYWANIE...'
  if (bState.value === 'PRE_SETTLED' || tStatus.value.toLowerCase().includes('wstępn')) return 'WERYFIKUJ I ROZLICZ'
  if (isAlreadySettled.value) return 'ZAPISZ POPRAWKĘ'
  return 'ROZLICZ ZGŁOSZENIE'
})

const canDelete = computed(() =>
  canDeleteRecords.value &&
  (bState.value === 'PRE_SETTLED' || bState.value === 'SETTLED' || bState.value === 'CORRECTED' || tStatus.value.toLowerCase().includes('rozlicz'))
)

// Natychmiastowa (0 ms) synchronizacja rozliczenia w Zgłoszeniach, Harmonogramie i Rozliczeniach
const broadcastSettlementAcrossStores = (payload) => {
  const codeLow = String(payload.ticket_id || '').replace(/^#/, '').toLowerCase()
  const rawLow = String(payload.raw_id || '').replace(/^#/, '').toLowerCase()

  const badgeTxt = payload.is_deleted
    ? ''
    : (payload.billing_state === 'PRE_SETTLED'
        ? 'Wstępnie rozliczone'
        : (payload.settlement_mode === 'EKOEN'
            ? `Rozliczone (${Number(payload.total_pln || 0).toFixed(2)} PLN)`
            : `Rozliczone (${Number(payload.total_eur || 0).toFixed(2)} €)`))

  const patchTicketsArr = (arr) => {
    if (!Array.isArray(arr)) return
    arr.forEach(item => {
      const hit = [item.id, item.ticket_code, item.ticket_number, item.ekoen_code, item.t_id, item.t_code]
        .filter(Boolean)
        .some(k => {
          const norm = String(k).replace(/^#/, '').toLowerCase()
          return norm === codeLow || (rawLow && norm === rawLow)
        })
      if (hit) {
        item.ticket_status = payload.is_deleted ? 'Wykonano' : payload.ticket_status
        item.settlement_status = badgeTxt
        item.saved_data = payload.is_deleted ? null : payload
      }
    })
  }

  patchTicketsArr(ticketsStore.tickets)
  patchTicketsArr(scheduleStore.tickets)

  if (Array.isArray(store.billings)) {
    const bIdx = store.billings.findIndex(b =>
      [b.id, b.ticket_id, b.ticket_code].filter(Boolean).some(k => {
        const norm = String(k).replace(/^#/, '').toLowerCase()
        return norm === codeLow || (rawLow && norm === rawLow)
      })
    )
    if (bIdx > -1) {
      store.billings[bIdx] = {
        ...store.billings[bIdx],
        billing_state: payload.is_deleted ? '' : payload.billing_state,
        ticket_status: payload.is_deleted ? 'Wykonano' : payload.ticket_status,
        total_eur: payload.is_deleted ? '0.00' : payload.total_eur,
        items_str: payload.is_deleted ? '' : payload.items_str,
        saved_data: payload.is_deleted ? null : payload
      }
    }
  }
}

const saveSettlement = (asPreSettled = false) => {
  isSaving.value = true
  const mode = settlementMode.value

  const combinedItemsParts = []
  const combinedNotesArr = []
  let globalRbh = 0
  let globalTravelEur = 0
  let globalOrderCostEur = 0
  let sumLaborPln = 0
  let sumKm = 0

  const lastVisit = visits.value[visits.value.length - 1] || visits.value[0] || {}
  const mainClient = visits.value[0]?.client || ''
  const mainTech = lastVisit.tech || visits.value[0]?.tech || ''
  const mainDate = lastVisit.date || visits.value[0]?.date || ''
  const mainType = lastVisit.type || 'Planowane'
  const mainFixed = lastVisit.status_fixed || 'TAK'
  const mainRevisit = lastVisit.status_revisit ? 'TAK' : 'NIE'

  const multiVisitCount = visits.value.length

  visits.value.forEach((v, vIdx) => {
    v.label = toRomanVisitLabel(v.label, vIdx)
    v.settlement_mode = mode

    if (mode === 'EKOEN') {
      sumLaborPln += (Number(v.labor_cost_pln) || 0)
      sumKm += (Number(v.km) || 0)
    } else {
      const vRbhQty = Number(v.rbg_qty) || 0
      globalRbh += vRbhQty
      if (v.travel_type === 'ryczalt') {
        globalTravelEur += (Number(v.travel_flat) || 0)
      } else {
        globalTravelEur += (Number(v.travel_km) || 0) * (Number(v.travel_rate) || 0)
        sumKm += (Number(v.travel_km) || 0)
      }
      globalOrderCostEur += (Number(v.order_cost_eur) || 0)
    }

    combinedItemsParts.push(formatVisitCanonicalLine(v, vIdx, mode))

    if (v.notes && v.notes.trim() !== '') {
      combinedNotesArr.push(
        multiVisitCount > 1 ? `[Wizyta ${v.label}]: ${v.notes.trim()}` : v.notes.trim()
      )
    }
  })

  const finalSaveStatus = asPreSettled
    ? 'Wstępnie rozliczone'
    : (isAlreadySettled.value ? 'Poprawione' : 'Rozliczone')
  const finalBillingState = asPreSettled
    ? 'PRE_SETTLED'
    : (isAlreadySettled.value ? 'CORRECTED' : 'SETTLED')
  const finalAmountEuro = mode === 'EEP' ? Number(globalTotalEur.value).toFixed(2) : '0.00'

  const payload = {
    ticket_id: currentTicketDisplayId.value,
    settlement_mode: mode,
    offer_number: lastVisit.offer_number || parsedSavedRoot.value?.offer_number || '',
    client: mainClient,
    qp: stationMeta.value.qp || currentTicket.value?.qp || 'Brak stacji',
    station_model: stationMeta.value.model || '',
    date: mainDate,
    tech: mainTech,
    type: mainType,
    items_str: combinedItemsParts.join('\n'),
    total_eur: finalAmountEuro,
    order_cost_eur: mode === 'EEP' ? Number(globalOrderCostEur.toFixed(2)) : 0,
    total_pln: mode === 'EKOEN' ? Number(globalTotalPln.value.toFixed(2)) : 0,
    internal_cost_pln: mode === 'EKOEN' ? Number(globalInternalPln.value.toFixed(2)) : 0,
    labor_cost_pln: mode === 'EKOEN' ? Number(sumLaborPln.toFixed(2)) : 0,
    invoice_issued: lastVisit.invoice_issued || 'NIE',
    route: lastVisit.route || '',
    km: sumKm,
    lodging: lastVisit.lodging || 'NIE',
    report_url: activeReportUrl.value || '',
    status_fixed: mainFixed,
    status_revisit: mainRevisit,
    notes: combinedNotesArr.join('\n\n'),
    rbh: globalRbh,
    travel: `${globalTravelEur} EUR`,
    raw_id: props.ticketId,
    ui_state: null,
    visits_array: JSON.parse(JSON.stringify(visits.value)),
    status_rozliczenia: finalSaveStatus,
    ticket_status: finalSaveStatus,
    billing_state: finalBillingState
  }

  broadcastSettlementAcrossStores(payload)
  emit('save', payload)
  setTimeout(() => { isSaving.value = false }, 600)
}

const executeDeleteSettlement = () => {
  if (!canDeleteRecords.value) return
  isSaving.value = true
  const payload = {
    ticket_id: currentTicketDisplayId.value,
    raw_id: props.ticketId,
    status_rozliczenia: 'Wykonano',
    ticket_status: 'Wykonano',
    billing_state: 'NEW',
    total_eur: 0,
    rbh: 0,
    travel: '0 EUR',
    visits_array: [],
    items_str: '',
    notes: '',
    client: currentTicket.value?.client,
    qp: stationMeta.value.qp || currentTicket.value?.qp,
    tech: '',
    date: '',
    type: '',
    status_fixed: '',
    status_revisit: '',
    is_deleted: true
  }

  broadcastSettlementAcrossStores(payload)
  emit('save', payload)
  setTimeout(() => { isSaving.value = false }, 600)
}

const handleKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
  if (confirmModalState.value.show) {
    confirmModalState.value.show = false
    return
  }
  emit('close')
}

const handleSettlementMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  if (confirmModalState.value.show) {
    confirmModalState.value.show = false
    return
  }
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleSettlementMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleSettlementMobileBack)
})
</script>

<style scoped>
.stl-no-scrollbar::-webkit-scrollbar { display: none; }
.stl-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.stl-input:focus {
  border-color: var(--stl-accent);
}
.ticket-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.ticket-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--stl-accent); }
</style>