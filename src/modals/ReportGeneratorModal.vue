<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="emit('close')"
      @paste="handleClipboardPaste"
      class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-2 md:p-4 font-sans animate-fadeIn"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full h-[95dvh] sm:h-full max-w-[1640px] max-h-[95dvh] sm:max-h-[96vh] flex flex-col overflow-hidden transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'"
        @click="closeAllAutocompletes"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK MODALA (SPÓJNY STANDARD EKOEN LIGHT / DARK)         -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>
            </div>

            <div class="min-w-0">
              <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                  Generator Raportów PDF
                </h3>
                <span
                  class="hidden sm:inline-block px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider border"
                  :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  {{ form.docType === 'INTERNAL' || module === 'ekoen' ? 'Zlecenie własne EKOEN' : 'Zlecenie producenta / Axon EEP' }}
                </span>
                <span
                  v-if="form.ekoId"
                  class="hidden md:inline-block px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                >
                  Teczka: {{ form.ekoId }}
                </span>
              </div>

              <p class="text-[10.5px] sm:text-[11px] text-slate-400 font-semibold truncate mt-0.5">
                Stacja: <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ form.qpNumber || '-' }}</span>
                • Zlecenie: <span class="font-mono font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ activeOrderRef || '-' }}</span>
                <span v-if="actionsEurSummary.totalEur > 0 && form.docType !== 'INTERNAL'" class="ml-1.5 text-amber-500">
                  • <span class="font-mono font-black">{{ actionsEurSummary.totalEur.toFixed(2) }} €</span>
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="emit('close')"
            class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- MOBILNY PRZEŁĄCZNIK 3 KROKÓW (< 1024px — PEŁNA WYSOKOŚĆ KAŻDEJ SEKCJI) -->
        <div
          class="lg:hidden px-3.5 py-2 border-b shrink-0"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div
            class="grid grid-cols-3 p-1 rounded-xl border gap-1"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="activeCreatorStep = 'REPORT'"
              class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="activeCreatorStep === 'REPORT'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              1. Raport
            </button>

            <button
              type="button"
              @click="activeCreatorStep = 'SETTLEMENT'"
              class="py-1.5 px-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 truncate"
              :class="activeCreatorStep === 'SETTLEMENT'
                ? (isDark ? 'bg-slate-800 shadow-2xs' : 'bg-white shadow-2xs')
                : 'text-slate-400'"
              :style="activeCreatorStep === 'SETTLEMENT' ? { color: activeAccentHex } : {}"
            >
              <span class="truncate">2. Rozlicz.</span>
              <span v-if="settlementSavedDone" class="text-[9.5px]">✓</span>
            </button>

            <button
              type="button"
              @click="openMobilePreviewStep"
              class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1 truncate"
              :class="activeCreatorStep === 'PREVIEW'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              <span class="truncate">3. Podgląd</span>
              <span v-if="previewBase64 || localPreviewHtmlDoc" class="w-1.5 h-1.5 rounded-full shrink-0" :style="{ backgroundColor: activeAccentHex }"></span>
            </button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- CIAŁO (1 AKTYWNY EKRAN NA MOBILE <1024px / 2 KOLUMNY >=1024px)-->
        <!-- ============================================================ -->
        <div class="flex-1 flex flex-col lg:grid lg:grid-cols-12 gap-3 sm:gap-4 p-3 sm:p-4 overflow-hidden min-h-0">

          <!-- LEWA KOLUMNA: FORMULARZ KREATORA + ROZLICZENIE -->
          <div
            class="flex-1 min-h-0 lg:col-span-7 overflow-y-auto report-scrollbar space-y-3.5 sm:space-y-4 sm:pr-1"
            :class="activeCreatorStep === 'PREVIEW' ? 'hidden lg:block' : ''"
          >

            <!-- Datalisty słownikowe Ekoenergetyka i Klienci -->
            <datalist id="rgmEkoModelsList">
              <option v-for="m in chargerModelSuggestions" :key="m" :value="m" />
            </datalist>
            <datalist id="rgmClientsList">
              <option v-for="c in clientNamesSuggestions" :key="c" :value="c" />
            </datalist>

            <!-- PRZEŁĄCZNIK KROKÓW DESKTOP (>= 1024px): 1. DOKUMENT PDF vs 2. ROZLICZENIE WIZYTY -->
            <div
              class="hidden lg:grid rounded-2xl border p-1.5 shadow-2xs grid-cols-2 gap-1.5 sticky top-0 z-30 backdrop-blur-xl transition-colors"
              :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-100/95 border-slate-200/90'"
            >
              <button
                type="button"
                @click="activeCreatorStep = 'REPORT'"
                class="py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                :class="activeCreatorStep !== 'SETTLEMENT'
                  ? (isDark ? 'bg-slate-800 text-white shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800')"
              >
                <span>1. Dokument / Raport PDF</span>
              </button>

              <button
                type="button"
                @click="activeCreatorStep = 'SETTLEMENT'"
                class="py-2.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer"
                :class="activeCreatorStep === 'SETTLEMENT'
                  ? (isDark ? 'bg-slate-800 shadow-xs' : 'bg-white shadow-xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-800')"
                :style="activeCreatorStep === 'SETTLEMENT' ? { color: activeAccentHex } : {}"
              >
                <span>2. Rozliczenie Zlecenia</span>
                <span
                  class="px-2 py-0.5 rounded-md text-[10px] font-mono font-black border"
                  :style="{ backgroundColor: `${activeAccentHex}16`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                >
                  {{ settlementSavedDone ? '✓ Zapisano' : settlementPreviewBadge }}
                </span>
              </button>
            </div>

            <!-- Baner walidacji bez blokujących alert() -->
            <div
              v-if="validationBanner"
              class="px-4 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold flex items-center justify-between gap-2 animate-fadeIn"
            >
              <span>{{ validationBanner }}</span>
              <button type="button" @click="validationBanner = ''" class="font-black cursor-pointer">✕</button>
            </div>

            <template v-if="activeCreatorStep !== 'SETTLEMENT'">
              <!-- WYBÓR RODZAJU DOKUMENTU I JĘZYKA SZABLONU (PL / EN) -->
              <div
                class="rounded-2xl border p-4 shadow-2xs space-y-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-3 flex-wrap">
                    <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      Rodzaj dokumentu
                    </span>

                    <!-- Przełącznik języka wzoru PDF: PL vs EN -->
                    <div
                      class="flex items-center p-0.5 rounded-xl border"
                      :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'"
                    >
                      <button
                        type="button"
                        @click="setDocLang('PL')"
                        class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                        :style="form.docLang !== 'EN' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                        :class="form.docLang !== 'EN' ? 'shadow-2xs' : 'text-slate-400 hover:text-slate-600'"
                      >
                        PL (Polski)
                      </button>
                      <button
                        type="button"
                        @click="setDocLang('EN')"
                        class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                        :style="form.docLang === 'EN' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                        :class="form.docLang === 'EN' ? 'shadow-2xs' : 'text-slate-400 hover:text-slate-600'"
                      >
                        EN (English)
                      </button>
                    </div>
                  </div>

                  <!-- Wyszukiwarka zleceń i stacji z natychmiastową listą podpowiedzi -->
                  <div class="flex items-center gap-1.5 relative w-full sm:w-auto" @click.stop>
                    <input
                      v-model="orderSearchInput"
                      @focus="showOrderSuggestions = true"
                      @input="showOrderSuggestions = true"
                      @keydown.enter.prevent="handleFetchOrder"
                      type="search"
                      placeholder="Nr zlecenia AC / QP..."
                      class="rgm-input h-9 sm:h-8 flex-1 min-w-0 sm:w-56 px-3 rounded-xl border text-xs font-bold font-mono focus:outline-none transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                    />
                    <button
                      type="button"
                      :disabled="store.isFetchingOrder"
                      @click="handleFetchOrder"
                      class="h-9 sm:h-8 px-3 rounded-xl text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50 hover:brightness-95 transition-all"
                      :style="{ backgroundColor: activeAccentHex }"
                    >
                      {{ store.isFetchingOrder ? 'Pobieranie...' : 'Pobierz z bazy' }}
                    </button>

                    <!-- Natychmiastowe podpowiedzi z pamięci RAM (0 ms) -->
                    <div
                      v-if="showOrderSuggestions && quickOrderMatches.length > 0"
                      class="absolute left-0 sm:left-auto right-0 top-full mt-1.5 sm:w-80 rounded-2xl border shadow-2xl z-50 max-h-56 overflow-y-auto report-scrollbar divide-y"
                      :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                    >
                      <button
                        v-for="cand in quickOrderMatches"
                        :key="cand.key"
                        type="button"
                        @mousedown.prevent="applyInstantOrderCandidate(cand)"
                        class="w-full px-3.5 py-2 text-left transition-colors cursor-pointer"
                        :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-800'">
                            {{ cand.code ? `#${cand.code}` : cand.qp }}
                          </span>
                          <span v-if="cand.qp" class="text-[10px] font-mono font-black" :style="{ color: activeAccentHex }">{{ cand.qp }}</span>
                        </div>
                        <div class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">
                          {{ [cand.clientName, cand.title || cand.model].filter(Boolean).join(' • ') }}
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                <div
                  v-if="fetchStatusMsg"
                  class="text-[11px] font-bold px-3 py-1.5 rounded-xl border"
                  :class="fetchStatusOk
                    ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                    : 'bg-rose-500/10 text-rose-500 border-rose-500/30'"
                >
                  {{ fetchStatusMsg }}
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                  <button
                    v-for="dt in DOC_TYPES"
                    :key="dt.id"
                    type="button"
                    :disabled="form.docLang === 'EN' && dt.onlyPl"
                    @click="selectDocMode(dt.id)"
                    class="p-2.5 rounded-xl border-2 text-left transition-all flex flex-col justify-between disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                    :style="form.docType === dt.id
                      ? { borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}12` }
                      : {}"
                    :class="form.docType === dt.id
                      ? 'shadow-2xs'
                      : (isDark ? 'border-slate-800 bg-slate-950/60 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300')"
                  >
                    <span
                      class="text-[9.5px] font-black uppercase tracking-wider"
                      :style="form.docType === dt.id ? { color: activeAccentHex } : {}"
                      :class="form.docType === dt.id ? '' : 'text-slate-400'"
                    >
                      {{ form.docLang === 'EN' ? (dt.badgeEn || dt.badge) : dt.badge }}
                    </span>
                    <div class="text-xs font-black leading-tight mt-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ form.docLang === 'EN' ? (dt.titleEn || dt.title) : dt.title }}
                    </div>
                    <div class="text-[10px] font-semibold text-slate-400 leading-tight mt-0.5">
                      {{ form.docLang === 'EN' ? (dt.subEn || dt.sub) : dt.sub }}
                    </div>
                  </button>
                </div>
              </div>

              <!-- 1. DANE ZLECENIA, STACJI I PIN TECHNIKA -->
              <div
                class="rounded-2xl border p-4 shadow-2xs space-y-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="text-[11px] font-black uppercase tracking-widest border-b pb-2" :class="isDark ? 'border-slate-800 text-slate-200' : 'border-slate-100 text-slate-700'">
                  1. Dane zlecenia, stacji i autoryzacja podpisu
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div v-if="form.docType === 'INTERNAL'" class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">Nr oferty OES / Zlecenia EKOEN *</label>
                    <input
                      v-model="form.manualOrderId"
                      type="text"
                      placeholder="np. OES/045/2026 lub EE_012"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black font-mono focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div v-else class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Numer zlecenia (AC / EEP) *</label>
                    <input
                      v-model="form.orderId"
                      type="text"
                      placeholder="np. 83420"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black font-mono focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>

                  <!-- Numer QP z podpowiedziami na żywo -->
                  <div class="sm:col-span-4 relative" @click.stop>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Numer QP (seryjny) *</label>
                    <input
                      v-model="form.qpNumber"
                      @focus="showQpDropdown = true"
                      @input="onQpFieldInput"
                      type="text"
                      placeholder="np. QP-20536"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black font-mono focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 focus:bg-white border-slate-200'"
                      :style="{ color: activeAccentHex }"
                    />
                    <div
                      v-if="showQpDropdown && qpStationSuggestions.length > 0"
                      class="absolute left-0 right-0 top-full mt-1 w-72 rounded-2xl border shadow-2xl z-40 max-h-52 overflow-y-auto report-scrollbar divide-y"
                      :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                    >
                      <button
                        v-for="st in qpStationSuggestions"
                        :key="st.id || st.qp"
                        type="button"
                        @mousedown.prevent="applyStationFromSuggestion(st)"
                        class="w-full px-3 py-2 text-left transition-colors cursor-pointer"
                        :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-mono font-black" :style="{ color: activeAccentHex }">{{ st.qp }}</span>
                          <span v-if="st.model && st.model !== '-'" class="text-[9.5px] font-bold text-slate-400 truncate">{{ st.model }}</span>
                        </div>
                        <div class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">
                          {{ [st.clientName, st.location].filter(Boolean).join(' • ') }}
                        </div>
                      </button>
                    </div>
                  </div>

                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Model stacji ładowania</label>
                    <input
                      v-model="form.stationModel"
                      @change="onStationModelChange"
                      list="rgmEkoModelsList"
                      type="text"
                      placeholder="np. Axon Easy 180"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient</label>
                    <input
                      v-model="form.client"
                      list="rgmClientsList"
                      type="text"
                      placeholder="np. ORLEN / EKOEN"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Operator punktu</label>
                    <input
                      v-model="form.operator"
                      list="rgmClientsList"
                      type="text"
                      placeholder="np. EKOEN"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Lokalizacja stacji</label>
                    <input
                      v-model="form.location"
                      type="text"
                      placeholder="Miasto, ulica"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-semibold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                    />
                  </div>
                </div>

                <!-- Dodatkowe parametry protokołów 5.1 / 5.2 / 5.3 / 5.4 -->
                <div
                  v-if="!isServiceMode"
                  class="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-xl border"
                  :style="{ backgroundColor: `${activeAccentHex}08`, borderColor: `${activeAccentHex}30` }"
                >
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Moc wyjściowa</label>
                    <input
                      v-model="form.power"
                      type="text"
                      placeholder="np. 180 kW"
                      class="rgm-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Rok produkcji</label>
                    <input
                      v-model="form.prodYear"
                      type="text"
                      placeholder="np. 2025"
                      class="rgm-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Typ i liczba złączy</label>
                    <input
                      v-model="form.connectors"
                      type="text"
                      placeholder="np. 2x CCS Combo 2"
                      class="rgm-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div class="sm:col-span-5">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Technik w raporcie *</label>
                    <select
                      v-model="form.technician"
                      @change="onTechnicianChange"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="">-- Wybierz serwisanta --</option>
                      <option v-for="tName in mergedTechniciansList" :key="tName" :value="tName">{{ tName }}</option>
                    </select>
                  </div>

                  <div class="sm:col-span-3">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data wizyty</label>
                    <input
                      v-model="form.date"
                      @change="syncDateToWorkTimes"
                      type="date"
                      class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>

                  <div v-if="isServiceMode" class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Typ wizyty</label>
                    <select
                      v-model="form.visitType"
                      class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="Pierwsza wizyta">Pierwsza wizyta</option>
                      <option value="Dodatkowa planowana wizyta">Dodatkowa planowana wizyta</option>
                      <option value="Dodatkowa nieplanowana wizyta">Dodatkowa nieplanowana wizyta</option>
                    </select>
                  </div>
                  <div v-else class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nr Certyfikatu AIST</label>
                    <input
                      v-model="form.certNumber"
                      type="text"
                      readonly
                      placeholder="Po wpisaniu PIN"
                      class="w-full h-9 px-3 rounded-xl border text-xs font-mono font-bold"
                      :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'"
                    />
                  </div>
                </div>

                <!-- PASEK AUTORYZACJI PIN I UPRAWNIEŃ SEP -->
                <div
                  class="p-3 rounded-2xl border grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end"
                  :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200/90'"
                >
                  <div class="col-span-1 sm:col-span-3">
                    <label class="block text-[9.5px] font-black uppercase tracking-wider text-rose-500 mb-1">PIN technika (4 cyfry)</label>
                    <input
                      v-model="form.techPin"
                      @input="onPinInput"
                      type="password"
                      inputmode="numeric"
                      pattern="[0-9]*"
                      maxlength="4"
                      placeholder="••••"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-center font-black tracking-widest text-sm focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-white' : 'bg-white border-slate-300 text-slate-900'"
                    />
                  </div>
                  <div class="col-span-1 sm:col-span-3">
                    <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">SEP E (Eksploatacja)</label>
                    <input
                      v-model="form.uprE"
                      type="text"
                      readonly
                      placeholder="-"
                      class="w-full h-9 px-2.5 rounded-xl border text-[11px] font-mono font-bold"
                      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
                    />
                  </div>
                  <div class="col-span-1 sm:col-span-3">
                    <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">SEP D (Dozór)</label>
                    <input
                      v-model="form.uprD"
                      type="text"
                      readonly
                      placeholder="-"
                      class="w-full h-9 px-2.5 rounded-xl border text-[11px] font-mono font-bold"
                      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
                    />
                  </div>
                  <div class="col-span-1 sm:col-span-3">
                    <div
                      class="h-9 px-2.5 rounded-xl border flex items-center justify-center text-[10.5px] font-black uppercase tracking-wider text-center"
                      :class="pinStatus === 'VALID'
                        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
                        : (pinStatus === 'INVALID'
                            ? 'bg-rose-500/15 text-rose-500 border-rose-500/35'
                            : (isDark ? 'bg-slate-900 text-slate-500 border-slate-800' : 'bg-white text-slate-400 border-slate-200'))"
                    >
                      {{ pinStatusLabel }}
                    </div>
                  </div>
                </div>

                <!-- Opis usterki + dane dla trybu INTERNAL -->
                <div v-if="isServiceMode" class="space-y-2.5">
                  <div v-if="form.docType === 'INTERNAL'" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Czas przyjęcia zgłoszenia</label>
                      <input
                        v-model="form.reportTime"
                        type="text"
                        placeholder="RRRR-MM-DD GG:MM"
                        class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Dane autoryzacji wykonawcy</label>
                      <input
                        v-model="form.contractorAuth"
                        type="text"
                        class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-semibold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Opis usterki ze zlecenia</label>
                    <textarea
                      v-model="form.description"
                      rows="2"
                      class="rgm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                    ></textarea>
                  </div>

                  <div v-if="form.docType === 'INTERNAL'">
                    <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">
                      2. Diagnoza i wykonane czynności (Raport Wewnętrzny EKOEN)
                    </label>
                    <textarea
                      v-model="form.diagnosis"
                      rows="3"
                      placeholder="Szczegółowy opis diagnozy i prac serwisowych..."
                      class="rgm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-emerald-50/20 border-emerald-200 text-slate-800'"
                    ></textarea>
                  </div>
                </div>
              </div>

              <!-- ========================================================== -->
              <!-- WARIANT A: SEKCJE RAPORTU SERWISOWEGO (STANDARD / INTERNAL)-->
              <!-- ========================================================== -->
              <template v-if="isServiceMode">

                <!-- CZĘŚCI ZAMIENNE -->
                <div
                  class="rounded-2xl border p-4 shadow-2xs space-y-2.5"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
                >
                  <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">Części zamienne</span>
                    <button
                      type="button"
                      @click="addPartRow()"
                      class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
                      :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                    >
                      + Dodaj część
                    </button>
                  </div>

                  <div class="space-y-2.5 sm:space-y-2">
                    <div
                      v-for="(part, pIdx) in form.parts"
                      :key="part.uid"
                      class="grid grid-cols-12 gap-2 items-center relative max-sm:p-2.5 max-sm:rounded-xl max-sm:border"
                      :class="isDark ? 'max-sm:bg-slate-950/50 max-sm:border-slate-800' : 'max-sm:bg-slate-50/70 max-sm:border-slate-200/80'"
                      @click.stop
                    >
                      <div :class="form.docType === 'INTERNAL' ? 'col-span-10 sm:col-span-7' : 'col-span-10 sm:col-span-5'" class="relative">
                        <input
                          v-model="part.name"
                          @focus="activePartUid = part.uid"
                          @input="activePartUid = part.uid"
                          type="text"
                          placeholder="Szukaj części z magazynu lub katalogu..."
                          class="rgm-input w-full h-9 sm:h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                        />
                        <div
                          v-if="activePartUid === part.uid && getPartSuggestions(part.name).length > 0"
                          class="absolute left-0 right-0 top-full mt-1 border rounded-xl shadow-2xl z-40 max-h-52 overflow-y-auto report-scrollbar divide-y"
                          :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                        >
                          <div
                            v-for="(cand, cIdx) in getPartSuggestions(part.name)"
                            :key="cIdx"
                            @mousedown.prevent="applyPartSuggestion(part, cand)"
                            class="px-3 py-2 cursor-pointer flex items-center justify-between gap-2 text-xs transition-colors"
                            :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                          >
                            <div class="min-w-0">
                              <div class="font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ cand.name }}</div>
                              <div class="text-[10px] font-mono text-slate-400">Indeks: {{ cand.index || '-' }}</div>
                            </div>
                            <span
                              class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase shrink-0 border"
                              :class="cand.source === 'MAGAZYN'
                                ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                                : (isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200')"
                            >
                              {{ cand.source }}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div class="col-span-2 sm:col-span-1 sm:order-last text-right">
                        <button type="button" @click="removePartRow(pIdx)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer">✕</button>
                      </div>

                      <div class="col-span-3 sm:col-span-2">
                        <input
                          v-model="part.qty"
                          type="number"
                          inputmode="decimal"
                          min="1"
                          step="any"
                          placeholder="Ilość"
                          class="rgm-input w-full h-9 sm:h-8 px-2 rounded-lg border text-xs font-black text-center focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                        />
                      </div>

                      <div :class="form.docType === 'INTERNAL' ? 'col-span-9 sm:col-span-2' : 'col-span-5 sm:col-span-2'">
                        <input
                          v-model="part.index"
                          type="text"
                          placeholder="SKU"
                          class="rgm-input w-full h-9 sm:h-8 px-2 rounded-lg border text-[11px] font-mono font-bold focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                        />
                      </div>

                      <div v-if="form.docType !== 'INTERNAL'" class="col-span-4 sm:col-span-2">
                        <select
                          v-model="part.type"
                          class="rgm-input w-full h-9 sm:h-8 px-1.5 rounded-lg border text-[11px] font-black focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                        >
                          <option value="MK1">MK1</option>
                          <option value="MD2">MD2</option>
                          <option value="MW3">MW3</option>
                          <option value="MP4">MP4</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- WYKONANE DZIAŁANIA (CENNIKI EEP LUB WPIS RĘCZNY) -->
                <div
                  class="rounded-2xl border p-4 shadow-2xs space-y-2.5"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
                >
                  <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      3. Wykonane działania (do Raportu PDF)
                    </span>
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <button
                        v-if="hasExistingSettlementActions"
                        type="button"
                        @click="pullActionsFromExistingSettlement(true)"
                        class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                        :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}40`, color: activeAccentHex }"
                        title="Załaduj pozycje cennikowe wybrane wcześniej w Rozliczeniu tego zlecenia"
                      >
                        ↻ Pobierz z rozliczenia
                      </button>
                      <button
                        v-if="rawTicketDiagnosis && form.docType === 'STANDARD'"
                        type="button"
                        @click="importActionsFromDiagnosis"
                        class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                        :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'"
                      >
                        + Wstaw z diagnozy
                      </button>
                      <button
                        type="button"
                        @click="addActionRow()"
                        class="px-3 py-1 rounded-lg text-white text-[10px] font-black uppercase tracking-wider cursor-pointer hover:brightness-95 transition-all"
                        :style="{ backgroundColor: activeAccentHex }"
                      >
                        + Dodaj działanie
                      </button>
                    </div>
                  </div>

                  <div class="space-y-2.5 sm:space-y-2">
                    <div
                      v-for="(act, aIdx) in form.actionRows"
                      :key="act.uid"
                      class="grid grid-cols-12 gap-2 items-center relative max-sm:p-2.5 max-sm:rounded-xl max-sm:border"
                      :class="isDark ? 'max-sm:bg-slate-950/50 max-sm:border-slate-800' : 'max-sm:bg-slate-50/70 max-sm:border-slate-200/80'"
                      @click.stop
                    >
                      <div :class="act.listKey === 'MANUAL' ? 'col-span-7 sm:col-span-3 sm:order-1' : 'col-span-7 sm:col-span-4 sm:order-1'">
                        <select
                          v-model="act.listKey"
                          @change="onActionListKeyChange(act)"
                          class="rgm-input w-full h-9 sm:h-8 px-2 rounded-lg border text-[11px] font-bold focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                        >
                          <option v-for="plKey in availablePriceListKeys" :key="plKey" :value="plKey">{{ plKey }}</option>
                          <option value="MANUAL">Wpis ręczny (€)</option>
                        </select>
                      </div>

                      <div class="col-span-3 sm:col-span-1 sm:order-4">
                        <input
                          v-model.number="act.qty"
                          type="number"
                          inputmode="numeric"
                          min="1"
                          class="rgm-input w-full h-9 sm:h-8 px-1 rounded-lg border text-xs font-black text-center focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                          title="Ilość"
                        />
                      </div>

                      <div class="col-span-2 sm:col-span-1 sm:order-5 text-right">
                        <button type="button" @click="removeActionRow(aIdx)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer">✕</button>
                      </div>

                      <div :class="act.listKey === 'MANUAL' ? 'col-span-8 sm:col-span-5 sm:order-2 relative' : 'col-span-12 sm:col-span-6 sm:order-2 relative'">
                        <input
                          v-model="act.displayText"
                          @focus="act.listKey !== 'MANUAL' ? (activeActionUid = act.uid) : null"
                          @input="onActionTextInput(act)"
                          type="text"
                          :placeholder="act.listKey === 'MANUAL' ? 'Wpisz usługę (Cennik Dodatkowy)...' : 'Wybierz z cennika lub szukaj...'"
                          class="rgm-input w-full h-9 sm:h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                        />
                        <div
                          v-if="activeActionUid === act.uid && act.listKey !== 'MANUAL' && getActionSuggestions(act).length > 0"
                          class="absolute left-0 right-0 top-full mt-1 border rounded-xl shadow-2xl z-40 max-h-56 overflow-y-auto report-scrollbar divide-y"
                          :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                        >
                          <div
                            v-for="(it, iIdx) in getActionSuggestions(act)"
                            :key="iIdx"
                            @mousedown.prevent="applyActionSuggestion(act, it)"
                            class="px-3 py-2 cursor-pointer text-xs transition-colors"
                            :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                          >
                            <div class="flex items-center justify-between gap-2">
                              <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ it.num }}.</span>
                              <span class="px-1.5 py-0.2 rounded font-mono font-black text-[10px]" :style="{ backgroundColor: `${activeAccentHex}15`, color: activeAccentHex }">
                                {{ it.price }} €
                              </span>
                            </div>
                            <div class="font-semibold mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-800'">{{ it.name }}</div>
                          </div>
                        </div>
                      </div>

                      <div v-if="act.listKey === 'MANUAL'" class="col-span-4 sm:col-span-2 sm:order-3 relative">
                        <input
                          v-model.number="act.itemPrice"
                          type="number"
                          inputmode="decimal"
                          min="0"
                          step="0.01"
                          placeholder="Kwota"
                          title="Cena jednostkowa EUR (zapisze się w arkuszu Cennik Dodatkowy)"
                          class="rgm-input w-full h-9 sm:h-8 pl-2 pr-5 rounded-lg border text-xs font-mono font-black text-right focus:outline-none"
                          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-emerald-50/40 border-emerald-300 text-slate-800'"
                        />
                        <span class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-black pointer-events-none" :style="{ color: activeAccentHex }">€</span>
                      </div>
                    </div>
                  </div>
                </div>

                <!-- CZAS PRACY ORAZ WNIOSKI KOŃCOWE -->
                <div
                  class="rounded-2xl border p-4 shadow-2xs space-y-3"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
                >
                  <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      4. Czas pracy i status końcowy stacji
                    </span>
                    <button
                      type="button"
                      @click="addWorkRow()"
                      class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                      :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'"
                    >
                      + Dodaj czas pracy
                    </button>
                  </div>

                  <div class="space-y-2 sm:space-y-1.5">
                    <div
                      v-for="(wt, wIdx) in form.workTimes"
                      :key="wt.uid"
                      class="grid grid-cols-12 gap-2 items-center max-sm:p-2.5 max-sm:rounded-xl max-sm:border"
                      :class="isDark ? 'max-sm:bg-slate-950/50 max-sm:border-slate-800' : 'max-sm:bg-slate-50/70 max-sm:border-slate-200/80'"
                    >
                      <input
                        v-model="wt.name"
                        type="text"
                        placeholder="Serwisant"
                        class="rgm-input col-span-10 sm:col-span-4 sm:order-1 h-9 sm:h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                      <div class="col-span-2 sm:col-span-1 sm:order-5 text-right">
                        <button type="button" @click="removeWorkRow(wIdx)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer">✕</button>
                      </div>
                      <input
                        v-model="wt.date"
                        type="date"
                        class="rgm-input col-span-6 sm:col-span-3 sm:order-2 h-9 sm:h-8 px-2 rounded-lg border text-xs font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      />
                      <input
                        v-model="wt.start"
                        type="time"
                        class="rgm-input col-span-3 sm:col-span-2 sm:order-3 h-9 sm:h-8 px-1.5 rounded-lg border text-xs font-bold text-center focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                      <input
                        v-model="wt.end"
                        type="time"
                        class="rgm-input col-span-3 sm:col-span-2 sm:order-4 h-9 sm:h-8 px-1.5 rounded-lg border text-xs font-bold text-center focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <div class="sm:col-span-8">
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komentarze / Wnioski w PDF</label>
                      <textarea
                        v-model="form.comments"
                        rows="2"
                        placeholder="Wnioski końcowe, zalecenia po wizycie..."
                        class="rgm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      ></textarea>
                    </div>

                    <div v-if="form.docType !== 'INTERNAL'" class="sm:col-span-4">
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Stacja przywrócona</label>
                      <div class="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          @click="form.restored = 'TAK'"
                          class="h-10 rounded-xl border font-black text-xs cursor-pointer transition-all"
                          :style="form.restored === 'TAK' ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex, color: '#ffffff' } : {}"
                          :class="form.restored === 'TAK' ? 'shadow-xs' : (isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-white text-slate-500 border-slate-200')"
                        >TAK</button>
                        <button
                          type="button"
                          @click="form.restored = 'NIE'"
                          class="h-10 rounded-xl border font-black text-xs cursor-pointer transition-all"
                          :class="form.restored === 'NIE'
                            ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                            : (isDark ? 'bg-slate-950 text-slate-400 border-slate-800' : 'bg-white text-slate-500 border-slate-200')"
                        >NIE</button>
                      </div>
                    </div>
                    <div v-else class="sm:col-span-4">
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Przedstawiciel klienta</label>
                      <input
                        v-model="form.clientSign"
                        type="text"
                        placeholder="Opcjonalnie imię i nazwisko"
                        class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                  </div>
                </div>
              </template>

              <!-- ========================================================== -->
              <!-- WARIANT B: PROTOKÓŁ POMIAROWY ZAŁ. 5.3                     -->
              <!-- ========================================================== -->
              <ReportMeasurementsSection
                v-else-if="form.docType === 'POMIARY'"
                :measurements="measurements"
                @reset-defaults="resetMeasurementsToStandard"
              />

              <!-- ========================================================== -->
              <!-- WARIANT C: CHECKLISTY PROTOKOŁÓW 5.1, 5.2, 5.4             -->
              <!-- ========================================================== -->
              <div
                v-else-if="isChecklistMode"
                class="rounded-2xl border p-4 shadow-2xs space-y-4"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[11px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                    Lista kontrolna protokołu ({{ form.docType }})
                  </span>
                  <button
                    type="button"
                    @click="setAllChecklistValues('Pozytywny')"
                    class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-all"
                    :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                  >
                    ✓ Ustaw wszystkie: Pozytywny
                  </button>
                </div>

                <div
                  v-if="form.docType === 'PRZEGLAD'"
                  class="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl border"
                  :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'"
                >
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data poprzedniej inspekcji</label>
                    <input
                      v-model="form.poDataPoprz"
                      type="text"
                      placeholder="np. 12.11.2025"
                      class="rgm-input w-full h-8 px-3 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Liczba poprzednich inspekcji</label>
                    <input
                      v-model="form.poLiczbaPoprz"
                      type="text"
                      placeholder="np. 1"
                      class="rgm-input w-full h-8 px-3 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                </div>

                <div v-for="(sec, sIdx) in activeChecklistSections" :key="sIdx" class="space-y-2">
                  <div
                    class="px-3 py-1.5 rounded-lg border-l-4 text-[11px] font-black uppercase tracking-wide"
                    :style="{ borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}10` }"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  >
                    {{ sec.title }}
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div
                      v-for="item in sec.items"
                      :key="item.id"
                      class="p-2 rounded-xl border flex items-center justify-between gap-2"
                      :class="isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50/50'"
                    >
                      <span class="text-[11px] font-semibold leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ item.text }}</span>
                      <select
                        v-model="form.checklist[item.id]"
                        class="h-7 px-2 rounded-lg border text-[10.5px] font-black shrink-0 cursor-pointer"
                        :class="[
                          isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200',
                          form.checklist[item.id] === 'Negatywny' ? 'text-rose-500' : (form.checklist[item.id] === 'N/D' ? 'text-slate-400' : 'text-emerald-500')
                        ]"
                      >
                        <option value="Pozytywny">Pozytywny</option>
                        <option value="Negatywny">Negatywny</option>
                        <option value="N/D">Nie dotyczy</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Uwagi do protokołu</label>
                  <textarea
                    v-model="form.comments"
                    rows="2"
                    placeholder="Brak uwag."
                    class="rgm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                  ></textarea>
                </div>
              </div>

              <!-- DOKUMENTACJA FOTOGRAFICZNA (APARAT / GALERIA / CTRL+V) -->
              <div
                class="rounded-2xl border p-4 shadow-2xs space-y-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    Dokumentacja fotograficzna ({{ photos.length }})
                  </span>
                  <span class="text-[10px] font-semibold text-slate-400">Wspiera także wklejanie ze schowka (Ctrl+V)</span>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <label
                    class="rgm-dropzone p-3 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-700 bg-slate-950/60' : 'border-slate-300 bg-slate-50/60'"
                  >
                    <span class="block text-xs font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">Zrób zdjęcie aparatem</span>
                    <span class="block text-[10px] font-semibold text-slate-400 mt-0.5">Bezpośrednio z telefonu / tabletu</span>
                    <input type="file" class="hidden" accept="image/*" capture="environment" @change="onPhotosSelected" />
                  </label>

                  <label
                    class="rgm-dropzone p-3 rounded-xl border-2 border-dashed text-center cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-700 bg-slate-950/60' : 'border-slate-300 bg-slate-50/60'"
                  >
                    <span class="block text-xs font-black" :style="{ color: activeAccentHex }">Wybierz z galerii / dysku</span>
                    <span class="block text-[10px] font-semibold text-slate-400 mt-0.5">Możesz zaznaczyć wiele zdjęć</span>
                    <input type="file" class="hidden" accept="image/*" multiple @change="onPhotosSelected" />
                  </label>
                </div>

                <div v-if="photos.length > 0" class="space-y-2">
                  <div
                    v-for="(ph, phIdx) in photos"
                    :key="ph.id"
                    class="p-2 rounded-xl border flex items-center gap-3"
                    :class="isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50'"
                  >
                    <img :src="ph.dataUrl" alt="" class="w-14 h-14 rounded-lg object-cover border shrink-0" :class="isDark ? 'border-slate-700' : 'border-slate-200'" />
                    <input
                      v-model="ph.caption"
                      type="text"
                      :placeholder="`Podpis pod zdjęciem ${phIdx + 1} (opcjonalnie)...`"
                      class="rgm-input flex-1 h-9 px-3 rounded-lg border text-xs font-semibold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                    <button type="button" @click="photos.splice(phIdx, 1)" class="px-2.5 py-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 text-xs font-black cursor-pointer">
                      Usuń
                    </button>
                  </div>
                </div>
              </div>
            </template>

            <!-- ========================================================== -->
            <!-- KROK 2: ROZLICZENIE ZLECENIA DO sys_billings (EEP / EKOEN) -->
            <!-- ========================================================== -->
            <div v-else class="space-y-4">

              <div
                class="rounded-2xl border p-4 shadow-2xs space-y-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between border-b pb-2.5 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    Tryb rozliczenia w sys_billings
                  </span>
                  <div
                    class="flex p-1 rounded-xl border"
                    :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200'"
                  >
                    <button
                      type="button"
                      @click="settlement.mode = 'EEP'"
                      class="px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
                      :style="settlement.mode === 'EEP' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                      :class="settlement.mode === 'EEP' ? 'shadow-xs' : 'text-slate-400 hover:text-slate-600'"
                    >
                      EEP / Producent (EUR)
                    </button>
                    <button
                      type="button"
                      @click="settlement.mode = 'EKOEN'"
                      class="px-3.5 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
                      :class="settlement.mode === 'EKOEN' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-600'"
                    >
                      Własne EKOEN (PLN)
                    </button>
                  </div>
                </div>

                <!-- Historia wcześniejszych wizyt z sys_billings + przejście do widoku wielowizytowego -->
                <div
                  v-if="orderSettlementHistory && orderSettlementHistory.found"
                  class="p-3 rounded-xl border text-xs space-y-1.5"
                  :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-amber-50/70 border-amber-200 text-amber-900'"
                >
                  <div class="flex items-center justify-between gap-2 flex-wrap font-black">
                    <span>Wcześniejsze rozliczenie w bazie ({{ orderSettlementHistory.status }})</span>
                    <div class="flex items-center gap-2">
                      <span v-if="orderSettlementHistory.totalEur > 0" class="font-mono" :style="{ color: activeAccentHex }">{{ orderSettlementHistory.totalEur.toFixed(2) }} €</span>
                      <button
                        type="button"
                        @click="switchToFullSettlementModal"
                        class="px-2.5 py-0.5 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:text-white' : 'bg-white border-amber-300 text-amber-900 hover:bg-amber-100'"
                      >
                        Pełny widok wizyt ↗
                      </button>
                    </div>
                  </div>
                  <div class="text-[11px] font-semibold opacity-90">
                    Ostatnia wizyta: {{ orderSettlementHistory.lastDate }} • {{ orderSettlementHistory.technician }}
                  </div>
                  <div class="text-[10.5px] opacity-80 whitespace-pre-line">{{ orderSettlementHistory.positions }}</div>
                  <div class="text-[10px] font-black uppercase pt-0.5">
                    ✓ Nowy zapis dopisze się jako kolejna zakładka wizyty (bez nadpisywania poprzednich).
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">Płatnik / Kontrahent</label>
                    <input
                      v-model="settlement.client"
                      list="rgmClientsList"
                      type="text"
                      placeholder="Na kogo rozliczenie..."
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data realizacji</label>
                    <input
                      v-model="form.date"
                      type="date"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Serwisant realizujący</label>
                    <select
                      v-model="form.technician"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="">-- Wybierz serwisanta --</option>
                      <option v-for="tName in mergedTechniciansList" :key="tName" :value="tName">{{ tName }}</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status bilingu</label>
                    <select
                      v-model="settlement.markAsFinalSettled"
                      :disabled="!canApproveBillingDirectly"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black disabled:opacity-75 focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                    >
                      <option :value="false">Wstępnie rozliczone (Do weryfikacji)</option>
                      <option v-if="canApproveBillingDirectly" :value="true">Rozliczone (Zatwierdzone)</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- WARIANT 1: ROZLICZENIE EEP (EUR) -->
              <div
                v-if="settlement.mode === 'EEP'"
                class="rounded-2xl border p-4 shadow-2xs space-y-3.5"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[11px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                    Kalkulator EEP (EUR) — Czynności, Dojazd i RBH
                  </span>
                  <button
                    type="button"
                    @click="addActionRow()"
                    class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-all"
                    :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                  >
                    + Dodaj czynność z cennika
                  </button>
                </div>

                <div class="space-y-2.5 sm:space-y-2">
                  <div
                    v-for="(act, aIdx) in form.actionRows"
                    :key="act.uid"
                    class="grid grid-cols-12 gap-2 items-center relative max-sm:p-2.5 max-sm:rounded-xl max-sm:border"
                    :class="isDark ? 'max-sm:bg-slate-950/50 max-sm:border-slate-800' : 'max-sm:bg-slate-50/70 max-sm:border-slate-200/80'"
                    @click.stop
                  >
                    <div :class="act.listKey === 'MANUAL' ? 'col-span-6 sm:col-span-3 sm:order-1' : 'col-span-6 sm:col-span-4 sm:order-1'">
                      <select
                        v-model="act.listKey"
                        @change="onActionListKeyChange(act)"
                        class="rgm-input w-full h-9 sm:h-8 px-2 rounded-lg border text-[11px] font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                      >
                        <option v-for="plKey in availablePriceListKeys" :key="plKey" :value="plKey">{{ plKey }}</option>
                        <option value="MANUAL">Wpis ręczny (€)</option>
                      </select>
                    </div>

                    <div class="col-span-2 sm:col-span-1 sm:order-4">
                      <input
                        v-model.number="act.qty"
                        type="number"
                        inputmode="numeric"
                        min="1"
                        class="rgm-input w-full h-9 sm:h-8 px-1 rounded-lg border text-xs font-black text-center focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>

                    <div class="col-span-2 sm:col-span-1 sm:order-5 text-right font-mono font-black text-[11px]" :style="{ color: activeAccentHex }">
                      {{ ((Number(act.itemPrice) || 0) * (Math.max(1, Number(act.qty) || 1))).toFixed(0) }}€
                    </div>

                    <div class="col-span-2 sm:col-span-1 sm:order-6 text-right">
                      <button type="button" @click="removeActionRow(aIdx)" class="w-8 h-8 sm:w-7 sm:h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer">✕</button>
                    </div>

                    <div :class="act.listKey === 'MANUAL' ? 'col-span-8 sm:col-span-4 sm:order-2 relative' : 'col-span-12 sm:col-span-5 sm:order-2 relative'">
                      <input
                        v-model="act.displayText"
                        @focus="act.listKey !== 'MANUAL' ? (activeActionUid = act.uid) : null"
                        @input="onActionTextInput(act)"
                        type="text"
                        :placeholder="act.listKey === 'MANUAL' ? 'Nazwa usługi (Cennik Dodatkowy)...' : 'Wybierz pozycję cennikową...'"
                        class="rgm-input w-full h-9 sm:h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                      <div
                        v-if="activeActionUid === act.uid && act.listKey !== 'MANUAL' && getActionSuggestions(act).length > 0"
                        class="absolute left-0 right-0 top-full mt-1 border rounded-xl shadow-2xl z-40 max-h-52 overflow-y-auto report-scrollbar divide-y"
                        :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                      >
                        <div
                          v-for="(it, iIdx) in getActionSuggestions(act)"
                          :key="iIdx"
                          @mousedown.prevent="applyActionSuggestion(act, it)"
                          class="px-3 py-2 cursor-pointer text-xs transition-colors"
                          :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                        >
                          <div class="flex justify-between font-black">
                            <span class="font-mono" :style="{ color: activeAccentHex }">{{ it.num }}.</span>
                            <span class="font-mono" :style="{ color: activeAccentHex }">{{ it.price }} €</span>
                          </div>
                          <div class="font-semibold mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ it.name }}</div>
                        </div>
                      </div>
                    </div>

                    <div v-if="act.listKey === 'MANUAL'" class="col-span-4 sm:col-span-2 sm:order-3 relative">
                      <input
                        v-model.number="act.itemPrice"
                        type="number"
                        inputmode="decimal"
                        min="0"
                        step="0.01"
                        placeholder="Kwota"
                        title="Cena jednostkowa EUR"
                        class="rgm-input w-full h-9 sm:h-8 pl-2 pr-5 rounded-lg border text-xs font-mono font-black text-right focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-emerald-50/40 border-emerald-300 text-slate-800'"
                      />
                      <span class="absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-black pointer-events-none" :style="{ color: activeAccentHex }">€</span>
                    </div>
                  </div>
                </div>

                <!-- Dojazd + RBH + Dodatkowy koszt -->
                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-sky-500 mb-1">Region cennikowy EEP</label>
                    <select
                      v-model.number="settlement.region"
                      @change="onSettlementRegionChange"
                      class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-sky-500/10 border-sky-500/30 text-slate-100' : 'bg-sky-50/60 border-sky-200 text-slate-800'"
                    >
                      <option :value="1">Reg. 1 (DE, AT, FR, NL — €90/h)</option>
                      <option :value="2">Reg. 2 (PL, CZ, SK, RO — €60/h)</option>
                      <option :value="3">Reg. 3 (CH, LU — €125/h)</option>
                      <option :value="4">Reg. 4 (DK, FI, SE, NO — €100/h)</option>
                    </select>
                  </div>

                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Dojazd serwisowy</label>
                    <select
                      v-model="settlement.travelType"
                      class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="FIXED_EEP">Ryczałt Reg. {{ settlement.region }} ({{ currentRegionRates.travel_flat }} €)</option>
                      <option value="NONE">Brak dojazdu (0 €)</option>
                      <option value="MANUAL">Własny ryczałt (€)</option>
                      <option value="KM">Kilometrówka (km × €/km)</option>
                    </select>
                  </div>

                  <div v-if="settlement.travelType === 'MANUAL'" class="sm:col-span-3">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kwota dojazdu (€)</label>
                    <input
                      v-model.number="settlement.manualTravelEur"
                      type="number"
                      step="1"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-black focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>

                  <template v-else-if="settlement.travelType === 'KM'">
                    <div class="sm:col-span-2">
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kilometry</label>
                      <input
                        v-model.number="settlement.travelKm"
                        type="number"
                        min="0"
                        class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-mono font-black focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>
                    <div class="sm:col-span-2">
                      <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Stawka €/km</label>
                      <input
                        v-model.number="settlement.travelRate"
                        type="number"
                        step="0.05"
                        class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-mono font-black focus:outline-none"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>
                  </template>

                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">Dodatkowe RBH</label>
                    <input
                      v-model.number="settlement.rbhHours"
                      type="number"
                      min="0"
                      step="0.5"
                      class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-mono font-black focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Stawka €/h</label>
                    <input
                      v-model.number="settlement.rbhRate"
                      type="number"
                      min="0"
                      step="5"
                      class="rgm-input w-full h-9 px-2.5 rounded-xl border text-xs font-mono font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-rose-500 mb-1">Dodatkowy koszt zlecenia (€)</label>
                    <input
                      v-model.number="settlement.orderCostEur"
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="np. materiały"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Sprawność stacji</label>
                    <select
                      v-model="settlement.stationStatus"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="TAK">TAK — Naprawiona</option>
                      <option value="NIE">NIE — Niesprawna</option>
                      <option value="PRZEGLĄD">PRZEGLĄD</option>
                    </select>
                  </div>
                  <div class="sm:col-span-4 flex items-end pb-2">
                    <label class="flex items-center gap-2 text-xs font-black text-amber-500 cursor-pointer select-none">
                      <input type="checkbox" v-model="settlement.statusRevisit" class="rounded accent-amber-500" />
                      <span>Wymagana ponowna wizyta</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komentarz / Zakres prac w rozliczeniu</label>
                  <textarea
                    v-model="settlement.comment"
                    rows="2"
                    placeholder="Notatka do weryfikacji bilingowej..."
                    class="rgm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                  ></textarea>
                </div>

                <!-- Podsumowanie EUR w czystym stylu Ekoen -->
                <div
                  class="p-3.5 rounded-2xl border flex items-center justify-between flex-wrap gap-2"
                  :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}35` }"
                >
                  <div class="text-[11px] font-semibold truncate max-w-md" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    Pozycje: <span class="font-mono font-bold" :class="isDark ? 'text-white' : 'text-slate-900'">{{ eepPositionsSummaryText }}</span>
                  </div>
                  <div class="flex items-baseline gap-2">
                    <span class="text-base font-black font-mono" :style="{ color: activeAccentHex }">
                      RAZEM: {{ calculatedEepTotalEur.toFixed(2) }} €
                    </span>
                    <span class="text-xs font-mono font-bold text-slate-400">
                      (~ {{ (calculatedEepTotalEur * activeNbpRate).toFixed(2) }} PLN)
                    </span>
                  </div>
                </div>
              </div>

              <!-- WARIANT 2: ROZLICZENIE WŁASNE EKOEN (PLN) -->
              <div
                v-else
                class="rounded-2xl border p-4 shadow-2xs space-y-3.5"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[11px] font-black uppercase tracking-widest text-sky-500">
                    Rozliczenie własne EKOEN (PLN) — Oferta OES, Koszty i Logistyka
                  </span>
                  <button
                    v-if="linkedOfferMatch"
                    type="button"
                    @click="applyLinkedOfferToSettlement"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer"
                    :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                  >
                    + Wstaw z oferty {{ linkedOfferMatch.offer_number }} ({{ Number(linkedOfferMatch.total_netto || 0).toFixed(2) }} zł)
                  </button>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div class="sm:col-span-5">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Numer oferty OES / Zlecenia *</label>
                    <input
                      v-model="settlement.offerNumber"
                      type="text"
                      placeholder="np. OES/045/2026 lub EE_014"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black font-mono focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div class="sm:col-span-4">
                    <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">Kwota do FV netto (PLN)</label>
                    <input
                      v-model.number="settlement.totalPln"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-black focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-emerald-50/30 border-emerald-200 text-emerald-900'"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Wystawiono FV</label>
                    <select
                      v-model="settlement.invoiceIssued"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="NIE">NIE</option>
                      <option value="TAK">TAK</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Zlecenie wew. bez FV (PLN)</label>
                    <input
                      v-model.number="settlement.internalCostPln"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-rose-500 mb-1">Koszt roboczy zlecenia (PLN)</label>
                    <input
                      v-model.number="settlement.laborCostPln"
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div class="sm:col-span-6">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Trasa przejazdu</label>
                    <input
                      v-model="settlement.route"
                      type="text"
                      placeholder="np. Zielona Góra - Wrocław - ZG"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Liczba km</label>
                    <input
                      v-model.number="settlement.km"
                      type="number"
                      min="0"
                      placeholder="0"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-mono font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div class="sm:col-span-3">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nocleg</label>
                    <select
                      v-model="settlement.lodging"
                      class="rgm-input w-full h-9 px-3 rounded-xl border text-xs font-black focus:outline-none"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="NIE">NIE</option>
                      <option value="TAK">TAK</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komentarz rozliczeniowy EKOEN</label>
                  <textarea
                    v-model="settlement.comment"
                    rows="2"
                    placeholder="Uwagi dla księgowości i koordynatora..."
                    class="rgm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                  ></textarea>
                </div>
              </div>

              <!-- Samodzielny zapis samego rozliczenia -->
              <div
                class="flex items-center justify-between gap-3 p-3.5 rounded-2xl border"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="text-xs font-bold" :class="settlementStatusMsg ? (settlementStatusOk ? 'text-emerald-500' : 'text-rose-500') : 'text-slate-400'">
                  {{ settlementStatusMsg || 'Możesz zapisać samo rozliczenie tutaj lub razem z zatwierdzeniem PDF na dole.' }}
                </div>
                <button
                  type="button"
                  :disabled="store.isSavingSettlement"
                  @click="handleStandaloneSaveSettlement"
                  class="px-4 py-2 rounded-xl text-white text-[11px] font-black uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50 hover:brightness-95 transition-all"
                  :style="{ backgroundColor: activeAccentHex }"
                >
                  {{ store.isSavingSettlement ? 'Zapisywanie...' : 'Zapisz samo rozliczenie' }}
                </button>
              </div>

            </div>

          </div>

          <!-- ============================================================ -->
          <!-- PRAWA KOLUMNA: PODGLĄD PDF NA ŻYWO                           -->
          <!-- ============================================================ -->
          <div
            class="flex-1 min-h-0 lg:col-span-5 flex-col rounded-2xl border shadow-2xs overflow-hidden lg:min-h-[380px]"
            :class="[
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90',
              activeCreatorStep === 'PREVIEW' ? 'flex' : 'hidden lg:flex'
            ]"
          >
            <div
              class="px-3.5 sm:px-4 py-3 border-b flex items-center justify-between gap-2 flex-wrap shrink-0"
              :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/70'"
            >
              <span class="text-[10.5px] sm:text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                Podgląd PDF
              </span>
              <div class="flex items-center gap-1.5 ml-auto">
                <button
                  v-if="previewBase64"
                  type="button"
                  @click="triggerBrowserDownload(previewBase64, previewFileName)"
                  class="lg:hidden px-2.5 py-1.5 rounded-xl text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
                  :style="{ backgroundColor: activeAccentHex }"
                >
                  Pobierz ↗
                </button>
                <button
                  type="button"
                  :disabled="store.isGeneratingPreview"
                  @click="handleGeneratePreview"
                  class="px-3 py-1.5 rounded-xl border-2 text-[10.5px] sm:text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-all"
                  :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
                >
                  <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                  <span>{{ store.isGeneratingPreview ? 'Renderowanie...' : 'Generuj podgląd' }}</span>
                </button>
              </div>
            </div>

            <div
              class="flex-1 relative flex items-center justify-center overflow-hidden"
              :class="isDark ? 'bg-slate-950/70' : 'bg-slate-100/80'"
            >
              <div v-if="store.isGeneratingPreview" class="text-center px-6 space-y-2 animate-pulse">
                <div class="text-xs font-black uppercase tracking-wider" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  Wypełnianie szablonu dokumentu...
                </div>
                <div class="text-[11px] font-semibold text-slate-400">
                  Wstawianie tabel, zdjęć i podpisu uprawnionego serwisanta
                </div>
              </div>

              <iframe
                v-else-if="previewBase64"
                :src="`data:application/pdf;base64,${previewBase64}`"
                class="w-full h-full border-0"
              ></iframe>

              <iframe
                v-else-if="localPreviewHtmlDoc"
                :srcdoc="localPreviewHtmlDoc"
                class="w-full h-full border-0 bg-white"
              ></iframe>

              <div v-else class="text-center px-6 sm:px-8 py-6 max-w-sm space-y-2">
                <svg class="w-12 h-12 text-slate-400/50 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                <div class="text-xs font-extrabold text-slate-500">Kliknij „Generuj podgląd”</div>
                <p class="text-[11px] text-slate-400 leading-relaxed">
                  Podgląd powstaje bezpiecznie w pamięci bez zaśmiecania Teczki Sprawy. Dopiero zatwierdzenie odkłada oficjalny plik na Dysku Google i pobiera kopię.
                </p>
                <p v-if="previewError" class="text-[11px] font-bold text-rose-500 pt-1">{{ previewError }}</p>
              </div>
            </div>
          </div>

        </div>

        <!-- ============================================================ -->
        <!-- STOPKA AKCJI (KOMPAKTOWA NA MOBILE + SAFE-AREA)              -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3 sm:py-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <label class="flex items-center gap-2 text-[11px] sm:text-xs font-extrabold cursor-pointer select-none min-w-0" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
            <input
              type="checkbox"
              v-model="alsoSaveSettlementOnCommit"
              :disabled="settlementSavedDone"
              class="w-4 h-4 rounded shrink-0"
              :style="{ accentColor: activeAccentHex }"
            />
            <span class="truncate">
              <span class="sm:hidden">Zapisz też rozliczenie</span>
              <span class="hidden sm:inline">Zapisz jednocześnie rozliczenie wizyty w <span class="font-mono" :style="{ color: activeAccentHex }">sys_billings</span></span>
              <span
                class="ml-1.5 px-2 py-0.5 rounded font-mono text-[10px] sm:text-[11px] border"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-800'"
              >
                {{ settlementPreviewBadge }}
              </span>
            </span>
          </label>

          <div class="flex items-center gap-2 w-full sm:w-auto sm:ml-auto justify-end">
            <button
              type="button"
              @click="emit('close')"
              class="px-4 sm:px-5 py-2.5 rounded-xl border text-[11px] sm:text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'"
            >
              Anuluj
            </button>

            <button
              type="button"
              :disabled="store.isCommitting || store.isGeneratingPreview || store.isSavingSettlement"
              @click="handleCommitAndSave"
              class="flex-1 sm:flex-initial px-4 sm:px-6 py-2.5 rounded-xl text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 hover:brightness-95 transition-all"
              :style="{ backgroundColor: activeAccentHex }"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg>
              <span class="sm:hidden">
                {{ store.isCommitting ? 'Zapisywanie...' : (alsoSaveSettlementOnCommit && !settlementSavedDone ? 'Zatwierdź PDF + Rozlicz' : 'Zatwierdź PDF') }}
              </span>
              <span class="hidden sm:inline">
                {{ store.isCommitting
                  ? 'Zapisywanie...'
                  : (alsoSaveSettlementOnCommit && !settlementSavedDone ? 'Zatwierdź PDF + Zapisz Rozliczenie' : 'Zatwierdź sam Raport PDF') }}
              </span>
            </button>
          </div>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useReportsStore } from '../stores/useReportsStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useBillingsStore } from '../stores/useBillingsStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence, normalizeShortQp } from '../composables/useModalIntelligence'
import { formatAccountName, matchOrFormatTechName } from '../composables/userFormat'
import ReportMeasurementsSection from './ReportMeasurementsSection.vue'

const DOC_TYPES = [
  { id: 'STANDARD', badge: 'EEP / Axon', badgeEn: 'Appx 5.5', title: 'Raport Serwisowy', titleEn: 'Service Report', sub: 'Gwarancyjny / Producent', subEn: 'Service order report' },
  { id: 'INTERNAL', badge: 'Własny PLN', badgeEn: 'Tylko PL', title: 'Wewn. EKOEN', titleEn: 'Wewn. EKOEN', sub: 'Komercyjny / Oferta OES', subEn: 'Szablon krajowy PL', onlyPl: true },
  { id: 'INSTALACJA', badge: 'Zał. 5.1', badgeEn: 'Appx 5.1', title: 'Instalacja', titleEn: 'Installation', sub: 'Protokół montażu', subEn: 'Installation protocol' },
  { id: 'URUCHOMIENIE', badge: 'Zał. 5.2', badgeEn: 'Appx 5.2', title: 'Uruchomienie', titleEn: 'Commissioning', sub: 'Odbiór i testy DC', subEn: 'Commissioning protocol' },
  { id: 'POMIARY', badge: 'Zał. 5.3', badgeEn: 'Appx 5.3', title: 'Pomiary', titleEn: 'Measurements', sub: 'PE / RISO / RCD / SWZ', subEn: 'Measurement protocol' },
  { id: 'PRZEGLAD', badge: 'Zał. 5.4', badgeEn: 'Appx 5.4', title: 'Przegląd', titleEn: 'Maintenance', sub: 'Okresowy roczny', subEn: 'Preventive maintenance' }
]

const CHECKLIST_DEFS = {
  PRZEGLAD: [
    {
      title: '1. Przygotowanie do badań kontrolnych i odbiorczych',
      items: [
        { id: 'PO_1_1', text: '1.1. Montaż urządzenia do podstawy (stacja stabilna)' },
        { id: 'PO_1_2', text: '1.2. Stan obudowy (brak pęknięć, korozji, zanieczyszczeń)' },
        { id: 'PO_1_3', text: '1.3. Zamki i uszczelki drzwi rewizyjnych' },
        { id: 'PO_1_4', text: '1.4. Tabliczki znamionowe (czytelność i kompletność)' },
        { id: 'PO_1_5', text: '1.5. Otwory wentylacyjne i czystość filtrów' },
        { id: 'PO_1_6', text: '1.6. Funkcjonalność komponentów mechanicznych i kabli' },
        { id: 'PO_1_7', text: '1.7. Sprawdzenie złączy ładowania i stanu pinów' }
      ]
    },
    {
      title: '2. Inspekcja instalacji elektrycznej urządzenia',
      items: [
        { id: 'PO_2_1', text: '2.1. Podłączenie do sieci (status, wartość)' },
        { id: 'PO_2_2', text: '2.2. Przewody ochronne PE (ciągłość i jakość)' },
        { id: 'PO_2_3', text: '2.3. Kable zasilające (stan izolacji, połączenia)' },
        { id: 'PO_2_4', text: '2.4. Urządzenia zabezpieczające i bezpieczniki' },
        { id: 'PO_2_5', text: '2.5. Obwód bezpieczeństwa (wyłącznik STOP, krańcówki)' },
        { id: 'PO_2_6', text: '2.6. Pomiary elektryczne instalacji' },
        { id: 'PO_2_7', text: '2.7. Dodatkowe pomiary magistrali CAN (60 Ω)' },
        { id: 'PO_2_8', text: '2.8. Pomiary przewodów ładowania (CCS, CHAdeMO, AC)' },
        { id: 'PO_2_9', text: '2.9. Pomiary termograficzne obwodów pod obciążeniem' },
        { id: 'PO_2_10', text: '2.10. Dostęp do Internetu (LAN / SIM / Wi-Fi)' }
      ]
    },
    {
      title: '3. Czynności konserwacyjne',
      items: [
        { id: 'PO_3_1', text: '3.1. System monitorowania (analiza błędów EOS z ostatniego m-ca)' },
        { id: 'PO_3_2', text: '3.2. Wersja oprogramowania / Aktualizacja firmware' },
        { id: 'PO_3_3', text: '3.3. Wymiana mat filtrów powietrza (wlot / wylot)' },
        { id: 'PO_3_4', text: '3.4. Wymiana / kontrola karty SD kontrolera CLC' },
        { id: 'PO_3_5', text: '3.5. Czyszczenie stacji (wewnątrz i na zewnątrz)' },
        { id: 'PO_3_6', text: '3.6. Wymiana komponentów eksploatacyjnych wg planu' }
      ]
    },
    {
      title: '4. Test operacyjny',
      items: [
        { id: 'PO_4_1', text: '4.1. Sprawdzenie procesu ładowania pojazdem EV / testerem' },
        { id: 'PO_4_2', text: '4.2. Wentylatory modułów mocy pod obciążeniem' },
        { id: 'PO_4_3', text: '4.3. Poprawność sygnalizacji świetlnej LED' },
        { id: 'PO_4_4', text: '4.4. Weryfikacja prawidłowego zakończenia ładowania (przycisk STOP)' }
      ]
    }
  ],
  URUCHOMIENIE: [
    {
      title: '1. Przygotowanie do kontroli i testów odbiorowych',
      items: [
        { id: 'URUCH_1_1', text: '1.1. Montaż urządzenia do podłoża (stabilność)' },
        { id: 'URUCH_1_2', text: '1.2. Stan obudowy (brak uszkodzeń)' },
        { id: 'URUCH_1_3', text: '1.3. Zamki i uszczelki drzwi rewizyjnych' },
        { id: 'URUCH_1_4', text: '1.4. Tabliczki znamionowe i zasilanie' },
        { id: 'URUCH_1_5', text: '1.5. Drożność otworów wentylacyjnych i filtry' },
        { id: 'URUCH_1_6', text: '1.6. Funkcjonalność komponentów mechanicznych' },
        { id: 'URUCH_1_7', text: '1.7. Sprawdzenie złączy i pinów ładowania' }
      ]
    },
    {
      title: '2. Inspekcja instalacji elektrycznej urządzenia',
      items: [
        { id: 'URUCH_2_1', text: '2.1. Podłączenie do sieci (stałe/tymczasowe, licznik OSD)' },
        { id: 'URUCH_2_2', text: '2.2. Przewody ochronne PE (ciągłość, przekrój)' },
        { id: 'URUCH_2_3', text: '2.3. Kable zasilające i jakość połączeń' },
        { id: 'URUCH_2_4', text: '2.4. Urządzenia zabezpieczające w stacji i w źródle' },
        { id: 'URUCH_2_5', text: '2.5. Obwód bezpieczeństwa i wyłącznik STOP' },
        { id: 'URUCH_2_6', text: '2.6. Pomiary elektryczne odbiorcze' },
        { id: 'URUCH_2_7', text: '2.7. Dostawa Internetu (LAN / SIM / Wi-Fi)' }
      ]
    },
    {
      title: '3. Test operacyjny',
      items: [
        { id: 'URUCH_3_1', text: '3.1. Test procesu ładowania z pojazdem EV / testerem DC' },
        { id: 'URUCH_3_2', text: '3.2. Praca modułów mocy i wentylatorów' },
        { id: 'URUCH_3_3', text: '3.3. Prawidłowe zatrzymanie procesu ładowania' }
      ]
    },
    {
      title: '4. Testy łączności i konfiguracji',
      items: [
        { id: 'URUCH_4_1', text: '4.1. Widoczność stacji online w systemie EOS / Backendzie' },
        { id: 'URUCH_4_2', text: '4.2. Wersja oprogramowania / Aktualizacja firmware' },
        { id: 'URUCH_4_3', text: '4.3. Konfiguracja routera LAN / GSM' },
        { id: 'URUCH_4_4', text: '4.4. Test i konfiguracja terminala płatniczego' },
        { id: 'URUCH_4_5', text: '4.5. Inicjacja ładowania (RFID / App / Karta)' },
        { id: 'URUCH_4_6', text: '4.6. Specjalne ustawienia i limit mocy klienta' }
      ]
    }
  ],
  INSTALACJA: [
    {
      title: '1. Przygotowanie do kontroli i testów odbiorowych',
      items: [
        { id: 'INST_1_1', text: '1.1. Montaż urządzenia do podstawy stabilny' },
        { id: 'INST_1_2', text: '1.2. Stan obudowy (brak pęknięć, korozji, zanieczyszczeń)' },
        { id: 'INST_1_3', text: '1.3. Funkcjonalne zamki i uszczelki drzwi' },
        { id: 'INST_1_4', text: '1.4. Tabliczki znamionowe i parametry' },
        { id: 'INST_1_5', text: '1.5. Otwory wentylacyjne i czyste filtry' },
        { id: 'INST_1_6', text: '1.6. Komponenty mechaniczne (klamki, śruby, stan kabli)' },
        { id: 'INST_1_7', text: '1.7. Sprawdzenie złączy ładowania i stanu pinów' }
      ]
    },
    {
      title: '2. Kontrola instalacji elektrycznej urządzenia',
      items: [
        { id: 'INST_2_1', text: '2.1. Podłączenie do sieci (stan, licznik OSD)' },
        { id: 'INST_2_2', text: '2.2. Przewody ochronne PE (ciągłość, przekrój)' },
        { id: 'INST_2_3', text: '2.3. Kable zasilające (stan izolacji, połączenia)' },
        { id: 'INST_2_4', text: '2.4. Urządzenia zabezpieczające w stacji i źródle' },
        { id: 'INST_2_5', text: '2.5. Obwód bezpieczeństwa (wyłącznik STOP, krańcówki)' },
        { id: 'INST_2_6', text: '2.6. Pomiary elektryczne odbiorcze' },
        { id: 'INST_2_7', text: '2.7. Połączenie internetowe (LAN / SIM / Wi-Fi)' }
      ]
    },
    {
      title: '3. Test działania',
      items: [
        { id: 'INST_3_1', text: '3.1. Sprawdzenie procesu ładowania EV / testerem' },
        { id: 'INST_3_2', text: '3.2. Praca modułów mocy i wentylatorów' },
        { id: 'INST_3_3', text: '3.3. Prawidłowe zakończenie procesu ładowania' }
      ]
    }
  ]
}

const buildDefaultMeasurements = () => ({
  gridSystem: 'TN-C-S',
  gridVoltage: '230/400 V',
  meterName: '',
  meterSerial: '',
  meterCert: '',
  meterName2: '',
  meterSerial2: '',
  meterCert2: '',
  notesPE: 'Brak uwag. Wynik pozytywny.',
  notesRISO: 'Brak uwag. Wynik pozytywny.',
  notesRCD: 'Brak uwag. Wynik pozytywny.',
  notesSWZ: 'Brak uwag. Wynik pozytywny.',
  peRows: [
    { p1: 'Główna szyna PE', p2: 'PE złącze DC1 (CCS A)', val: '<1Ω Nieprzerwany' },
    { p1: 'Główna szyna PE', p2: 'PE złącze DC2 (CCS B)', val: '<1Ω Nieprzerwany' },
    { p1: 'Główna szyna PE', p2: 'PE gniazdo TYPE 2 / AC', val: '<1Ω Nieprzerwany' },
    { p1: 'Główna szyna PE', p2: 'Elementy metalowe konstrukcyjne', val: '<1Ω Nieprzerwany' },
    { p1: 'Główna szyna PE', p2: 'Drzwi obudowy stacji', val: '<1Ω Nieprzerwany' }
  ],
  riso: {
    RISO_NAZWA_1: 'Wejściowy',
    RISO_NAPIECIE_1: '500 V',
    RISO_NAZWA_WYJ: 'Wyjściowy',
    RISO_L1_L2: '>2 GΩ',
    RISO_L1_L3: '>2 GΩ',
    RISO_L2_L3: '>2 GΩ',
    RISO_L1_N: '>2 GΩ',
    RISO_L2_N: '>2 GΩ',
    RISO_L3_N: '>2 GΩ',
    RISO_L1_PE: '>2 GΩ',
    RISO_L2_PE: '>2 GΩ',
    RISO_L3_PE: '>2 GΩ',
    RISO_N_PE: '>2 GΩ',
    outputs: [
      { name: 'Wyjście: CCS Combo A', voltage: '1000 V', dcdc: '>3 GΩ', pedcp: '>3 GΩ', pedcm: '>3 GΩ' },
      { name: 'Wyjście: CCS Combo B', voltage: '1000 V', dcdc: '>3 GΩ', pedcp: '>3 GΩ', pedcm: '>3 GΩ' }
    ]
  },
  rcdRows: [
    { name: 'RCD zasilający elektronikę 101Q11', din: '0.03', prad: '18.0', czas: '9', ub: '0.007', re: '0.39', test: 'TAK', ocena: 'TAK' },
    { name: 'RCD gniazda serwisowego 101Q4', din: '0.03', prad: '20.2', czas: '7', ub: '0.008', re: '0.39', test: 'TAK', ocena: 'TAK' },
    { name: 'RCD modułów mocy 101T13', din: '0.30', prad: '25.8', czas: '59', ub: '0.010', re: '0.39', test: 'TAK', ocena: 'TAK' },
    { name: 'RCD gniazda TYPE 2 450T3', din: '0.03', prad: '25.2', czas: '111', ub: '0.010', re: '0.39', test: 'TAK', ocena: 'TAK' }
  ],
  swzRows: [
    { obiekt: 'Zasilanie z SP L1-PE', typ: 'gG', inVal: '125', ta: '5.0', ia: '625', zpom: '0.086', ik: '2674', zdop: '0.37', ocena: 'TAK' },
    { obiekt: 'Zasilanie z SP L2-PE', typ: 'gG', inVal: '125', ta: '5.0', ia: '625', zpom: '0.087', ik: '2644', zdop: '0.37', ocena: 'TAK' },
    { obiekt: 'Zasilanie z SP L3-PE', typ: 'gG', inVal: '125', ta: '5.0', ia: '625', zpom: '0.083', ik: '2771', zdop: '0.37', ocena: 'TAK' },
    { obiekt: 'Gniazdo serwisowe 101Q4', typ: 'B', inVal: '16', ta: '0.4', ia: '80', zpom: '0.060', ik: '3833', zdop: '2.88', ocena: 'TAK' },
    { obiekt: 'Gniazdo TYPE 2 450Q2', typ: 'B', inVal: '32', ta: '0.4', ia: '160', zpom: '0.100', ik: '2300', zdop: '1.44', ocena: 'TAK' }
  ]
})

const props = defineProps({
  show: { type: Boolean, default: false },
  ticket: { type: Object, default: null },
  module: { type: String, default: 'axon' },
  displayCode: { type: String, default: '' }
})

const emit = defineEmits(['close', 'saved', 'open-settlement'])

const store = useReportsStore()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const billingsStore = useBillingsStore()
const storageStore = useStorageStore()
const offersStore = useOffersStore()
const techniciansStore = useTechniciansStore()
const { isDark, primaryColor } = useTheme()

const {
  ensureReferenceData,
  chargerModelSuggestions,
  unifiedClients,
  suggestStations,
  findStationByQp,
  suggestTickets
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!auth.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({
  '--rgm-accent': activeAccentHex.value,
  '--rgm-accent-soft': `${activeAccentHex.value}16`
}))

let uidSeq = 1
const nextUid = () => `rep_${Date.now()}_${uidSeq++}`

const orderSearchInput = ref('')
const showOrderSuggestions = ref(false)
const showQpDropdown = ref(false)
const fetchStatusMsg = ref('')
const fetchStatusOk = ref(true)
const validationBanner = ref('')

const activePartUid = ref('')
const activeActionUid = ref('')
const matchedPricelistKey = ref('')

const pinStatus = ref('NONE')
const pinErrorMsg = ref('')

const previewBase64 = ref('')
const previewFileName = ref('')
const localPreviewHtmlDoc = ref('')
const previewError = ref('')
const rawTicketDiagnosis = ref('')

const photos = ref([])
const measurements = ref(buildDefaultMeasurements())

const activeCreatorStep = ref('REPORT')
const alsoSaveSettlementOnCommit = ref(true)
const settlementSavedDone = ref(false)
const settlementStatusMsg = ref('')
const settlementStatusOk = ref(true)
const orderSettlementHistory = ref({ found: false })

const activeNbpRate = computed(() =>
  Number(billingsStore.nbpRate) || Number(store.eurRate) || 4.30
)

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

const settlement = ref({
  mode: 'EEP',
  client: '',
  region: 2,
  markAsFinalSettled: false,
  travelType: 'FIXED_EEP',
  manualTravelEur: 0,
  travelKm: 0,
  travelRate: 0.60,
  rbhHours: 0,
  rbhRate: 60,
  orderCostEur: 0,
  stationStatus: 'TAK',
  statusRevisit: false,
  offerNumber: '',
  totalPln: 0,
  internalCostPln: 0,
  laborCostPln: 0,
  invoiceIssued: 'NIE',
  route: '',
  km: 0,
  lodging: 'NIE',
  comment: ''
})

// Uwzględnienie Poziomu 0 (DEV) oraz ról zarządczych
const canApproveBillingDirectly = computed(() => {
  if (auth.isAdmin) return true
  const role = String(auth.user?.role || '').toUpperCase().trim()
  return ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER', 'DISPATCHER', 'KOORDYNATOR'].includes(role)
})

const clientNamesSuggestions = computed(() =>
  unifiedClients.value.list.slice(0, 25).map(c => c.name)
)

const actionsEurSummary = computed(() => {
  let totalEur = 0
  const grouped = {}
  ;(form.value.actionRows || []).forEach(r => {
    const qty = Math.max(1, Number(r.qty) || 1)
    const unitPrice = Number(r.itemPrice) || 0
    const cleanName = String(r.cleanText || r.displayText || '').trim()

    if (r.listKey && r.listKey !== 'MANUAL' && r.itemNum) {
      totalEur += unitPrice * qty
      const shortList = r.listKey.replace(/^cennik\s+/i, '').replace('Axon Easy', 'AXE').replace('Axon Side', 'AXS')
      if (!grouped[shortList]) grouped[shortList] = []
      grouped[shortList].push(qty > 1 ? `${r.itemNum} (x${qty})` : r.itemNum)
    } else if (r.listKey === 'MANUAL' && (cleanName || unitPrice > 0)) {
      totalEur += unitPrice * qty
      const label = cleanName || 'Usługa dodatkowa'
      if (!grouped['Dodatkowy']) grouped['Dodatkowy'] = []
      grouped['Dodatkowy'].push(qty > 1 ? `${label} (x${qty})` : label)
    }
  })
  return { totalEur, grouped }
})

const currentRegionRates = computed(() =>
  getRatesForRegion(Number(settlement.value.region) || 2)
)

const calculatedEepTotalEur = computed(() => {
  let travel = 0
  if (settlement.value.travelType === 'FIXED_EEP') travel = currentRegionRates.value.travel_flat
  else if (settlement.value.travelType === 'MANUAL') travel = Number(settlement.value.manualTravelEur) || 0
  else if (settlement.value.travelType === 'KM') {
    travel = (Number(settlement.value.travelKm) || 0) * (Number(settlement.value.travelRate) || 0)
  }
  const rbh = (Number(settlement.value.rbhHours) || 0) * (Number(settlement.value.rbhRate) || 0)
  return actionsEurSummary.value.totalEur + travel + rbh
})

const onSettlementRegionChange = () => {
  const regIdx = Number(settlement.value.region) || 2
  const rates = getRatesForRegion(regIdx)
  settlement.value.rbhRate = rates.rbg_rate
  settlement.value.travelRate = rates.travel_rate

  // Przelicz ceny wybranych pozycji cennikowych wg nowego Regionu (identycznie jak w SettlementModal)
  form.value.actionRows.forEach(act => {
    if (!act.listKey || act.listKey === 'MANUAL' || !act.itemNum) return
    const items = unifiedPriceLists.value[act.listKey] || []
    const found = items.find(it => String(it.num) === String(act.itemNum))
    if (found && Array.isArray(found.prices) && found.prices.length >= regIdx) {
      act.itemPrice = Number(found.prices[regIdx - 1]) || 0
    }
  })
}

const switchToFullSettlementModal = () => {
  const targetId = form.value.internalTicketId || form.value.orderId || form.value.ekoId
  emit('close')
  setTimeout(() => {
    emit('open-settlement', props.ticket || targetId)
  }, 80)
}

const eepPositionsSummaryText = computed(() => {
  const parts = []
  const grp = actionsEurSummary.value.grouped || {}
  Object.keys(grp).forEach(k => parts.push(`${k}: ${grp[k].join(', ')}`))
  if ((Number(settlement.value.rbhHours) || 0) > 0) parts.push(`+${settlement.value.rbhHours} RBH`)
  if (parts.length === 0) return settlement.value.travelType !== 'NONE' ? 'Sam dojazd serwisowy' : '-'
  return parts.join(' | ')
})

const settlementPreviewBadge = computed(() => {
  if (settlement.value.mode === 'EKOEN') {
    const pln = Number(settlement.value.totalPln) || Number(settlement.value.internalCostPln) || 0
    return `EKOEN: ${pln.toFixed(2)} PLN`
  }
  return `EEP: ${calculatedEepTotalEur.value.toFixed(2)} €`
})

const form = ref({
  docType: 'STANDARD',
  docLang: 'PL',
  internalTicketId: '',
  ekoId: '',
  orderId: '',
  manualOrderId: '',
  offerNettoPln: 0,
  qpNumber: '',
  client: '',
  operator: 'EKOEN',
  contractorAuth: 'EKOEN Sp. z o.o.\nul. Żelazna 51/53\n00-841 Warszawa',
  reportTime: '',
  stationModel: '',
  power: '',
  prodYear: '',
  connectors: '',
  location: '',
  technician: '',
  techPin: '',
  certNumber: '',
  uprE: '',
  uprD: '',
  date: '',
  visitType: 'Pierwsza wizyta',
  description: '',
  diagnosis: '',
  parts: [],
  actionRows: [],
  workTimes: [],
  comments: '',
  restored: 'TAK',
  clientSign: '',
  poDataPoprz: '',
  poLiczbaPoprz: '',
  checklist: {}
})

const isServiceMode = computed(() => form.value.docType === 'STANDARD' || form.value.docType === 'INTERNAL')
const isChecklistMode = computed(() => ['INSTALACJA', 'URUCHOMIENIE', 'PRZEGLAD'].includes(form.value.docType))
const activeChecklistSections = computed(() => CHECKLIST_DEFS[form.value.docType] || [])

const activeOrderRef = computed(() =>
  form.value.docType === 'INTERNAL'
    ? (form.value.manualOrderId || form.value.ekoId || form.value.orderId)
    : (form.value.orderId || form.value.ekoId)
)

// Wspólny słownik cenników łączący w 0 ms moduł Rozliczeń (billingsStore.pricelists) oraz reportsStore.priceLists
const unifiedPriceLists = computed(() => {
  const out = {}
  const regIdx = Number(settlement.value.region) || 2

  Object.entries(billingsStore.pricelists || {}).forEach(([rawKey, items]) => {
    const cleanKey = String(rawKey || '').replace(/^cennik\s+/i, '').trim()
    if (!cleanKey || !Array.isArray(items) || items.length === 0) return
    out[cleanKey] = items
      .map((it, origIdx) => ({ it, origIdx }))
      .filter(({ it }) => it && !String(it.lp || '').includes('L.p') && !String(it.name || '').toLowerCase().includes('aktywnoś'))
      .map(({ it, origIdx }) => {
        const pricesArr = Array.isArray(it.prices) ? it.prices : [Number(it.price) || 0, Number(it.price) || 0, Number(it.price) || 0, Number(it.price) || 0]
        return {
          origIdx,
          num: String(it.lp || it.num || origIdx + 1).trim(),
          lp: String(it.lp || it.num || origIdx + 1).trim(),
          name: String(it.name || '').trim(),
          prices: pricesArr,
          price: Number(pricesArr[regIdx - 1]) || Number(pricesArr[1]) || 0
        }
      })
  })

  Object.entries(store.priceLists || {}).forEach(([rawKey, items]) => {
    const cleanKey = String(rawKey || '').replace(/^cennik\s+/i, '').trim()
    if (!cleanKey || out[cleanKey] || !Array.isArray(items) || items.length === 0) return
    out[cleanKey] = items.map((it, origIdx) => {
      const pVal = Number(it.price) || 0
      const pricesArr = Array.isArray(it.prices) ? it.prices : [pVal, pVal, pVal, pVal]
      return {
        origIdx,
        num: String(it.num || it.lp || origIdx + 1).trim(),
        lp: String(it.lp || it.num || origIdx + 1).trim(),
        name: String(it.name || '').trim(),
        prices: pricesArr,
        price: Number(pricesArr[regIdx - 1]) || pVal
      }
    })
  })

  return out
})

const availablePriceListKeys = computed(() => Object.keys(unifiedPriceLists.value))

// Gdy cenniki doładują się w tle, automatycznie przełącz puste wiersze z "Wpis ręczny" na właściwy cennik stacji
watch(availablePriceListKeys, (keys) => {
  if (keys.length > 0 && form.value.docType !== 'INTERNAL') {
    onStationModelChange()
    const defKey = resolveDefaultListKey()
    if (defKey !== 'MANUAL') {
      form.value.actionRows.forEach(act => {
        if (act.listKey === 'MANUAL' && !act.displayText && !act.cleanText) {
          act.listKey = defKey
        }
      })
    }
  }
})

const baseKnownTechNames = computed(() => {
  const set = new Set()
  ;(store.technicians || []).forEach(t => { if (t) set.add(formatAccountName(t)) })
  ;(techniciansStore.technicians || []).forEach(t => { if (t?.name) set.add(formatAccountName(t.name)) })
  ;(ticketsStore.techList || []).forEach(t => {
    const nm = typeof t === 'string' ? t : t?.name
    if (nm && !/^[0-9a-f-]{24,}$/i.test(nm)) set.add(formatAccountName(nm))
  })
  set.delete('')
  return Array.from(set)
})

// Połączona lista techników ze wszystkich store'ów + zalogowane konto (0 ms)
const mergedTechniciansList = computed(() => {
  const set = new Set(baseKnownTechNames.value)
  const currentAccountTech = matchOrFormatTechName(
    auth.user?.full_name || auth.user?.name || auth.user?.username || auth.user?.email,
    baseKnownTechNames.value
  )
  if (currentAccountTech) set.add(currentAccountTech)
  if (form.value.technician && !/^[0-9a-f-]{24,}$/i.test(form.value.technician)) {
    set.add(formatAccountName(form.value.technician))
  }
  return Array.from(set).filter(Boolean).sort((a, b) => a.localeCompare(b, 'pl'))
})

const resolveTechHumanName = (rawVal) => {
  const s = String(rawVal || '').trim()
  if (!s) return ''
  const hit = (techniciansStore.technicians || []).find(t => String(t.id).toLowerCase() === s.toLowerCase())
  if (hit?.name) return formatAccountName(hit.name)
  if (/^[0-9a-f-]{24,}$/i.test(s)) return ''
  return matchOrFormatTechName(s, baseKnownTechNames.value)
}

const pinStatusLabel = computed(() => {
  if (pinStatus.value === 'CHECKING') return 'Weryfikacja PIN...'
  if (pinStatus.value === 'VALID') return '✓ Podpis aktywny'
  if (pinStatus.value === 'INVALID') return pinErrorMsg.value || 'Błędny PIN'
  return 'Brak PIN'
})

// Natychmiastowe podpowiedzi zleceń i stacji QP w górnej wyszukiwarce oraz polu QP
const quickOrderMatches = computed(() => {
  const q = orderSearchInput.value.trim()
  if (!q) return suggestTickets('', '', 8).map(t => ({ ...t, key: `tk_${t.code}` }))
  const tHits = suggestTickets(q, '', 8).map(t => ({ ...t, key: `tk_${t.code}` }))
  const sHits = suggestStations(q, '', 5).map(s => ({
    key: `st_${s.qp}`,
    code: s.activeTicketId || '',
    qp: s.qp,
    clientName: s.clientName,
    location: s.location,
    model: s.model,
    title: s.location
  }))
  return [...tHits, ...sHits].slice(0, 10)
})

const qpStationSuggestions = computed(() => suggestStations(form.value.qpNumber, form.value.client, 8))

const applyStationFromSuggestion = (st) => {
  form.value.qpNumber = st.qp
  if (st.clientName) {
    form.value.client = st.clientName
    form.value.operator = st.clientName
  }
  if (st.location) form.value.location = st.location
  if (st.model && st.model !== '-') {
    form.value.stationModel = st.model
    onStationModelChange()
  }
  showQpDropdown.value = false
}

const onQpFieldInput = () => {
  showQpDropdown.value = true
  const exact = findStationByQp(form.value.qpNumber)
  if (exact && normalizeShortQp(form.value.qpNumber) === exact.qp) {
    if (!form.value.location && exact.location) form.value.location = exact.location
    if (!form.value.client && exact.clientName) form.value.client = exact.clientName
    if (!form.value.stationModel && exact.model && exact.model !== '-') {
      form.value.stationModel = exact.model
      onStationModelChange()
    }
  }
}

const applyInstantOrderCandidate = (cand) => {
  showOrderSuggestions.value = false
  orderSearchInput.value = cand.code || cand.qp || ''
  if (cand.qp) form.value.qpNumber = cand.qp
  if (cand.clientName) {
    form.value.client = cand.clientName
    form.value.operator = cand.clientName
  }
  if (cand.location) form.value.location = cand.location
  if (cand.model && cand.model !== '-') {
    form.value.stationModel = cand.model
    onStationModelChange()
  }
  if (cand.code) {
    if (/^(EKO-|EE_)/i.test(String(cand.code).trim())) {
      form.value.ekoId = cand.code
      form.value.manualOrderId = cand.code
      selectDocMode('INTERNAL')
    } else {
      form.value.orderId = cand.code
    }
  }
  if (cand.description) form.value.description = cand.description
  if (cand.diagnosis) {
    rawTicketDiagnosis.value = cand.diagnosis
    form.value.diagnosis = cand.diagnosis
  }
  // Ciche dociągnięcie ewentualnej historii bilingowej i mocy/roku produkcji z GAS
  handleFetchOrder()
}

// Powiązana oferta OES z pamięci RAM dla szybkiego uzupełnienia rozliczenia EKOEN (PLN)
const linkedOfferMatch = computed(() => {
  const refLow = String(activeOrderRef.value || '').toLowerCase()
  const qpUp = String(form.value.qpNumber || '').toUpperCase()
  return (offersStore.offers || []).find(o => {
    if (o.status_offer === 'ANULOWANE' || !Number(o.total_netto)) return false
    const tIds = String(o.ticket_ids || '').toLowerCase()
    if (refLow && tIds.includes(refLow)) return true
    return Boolean(qpUp && String(o.station_qp || '').toUpperCase().includes(qpUp))
  }) || null
})

const applyLinkedOfferToSettlement = () => {
  if (!linkedOfferMatch.value) return
  if (linkedOfferMatch.value.offer_number && linkedOfferMatch.value.offer_number !== '-') {
    settlement.value.offerNumber = linkedOfferMatch.value.offer_number
  }
  settlement.value.totalPln = Number(linkedOfferMatch.value.total_netto) || 0
}

const invalidatePreview = () => {
  previewBase64.value = ''
  localPreviewHtmlDoc.value = ''
}

const resetMeasurementsToStandard = () => {
  const savedMetersAndGrid = {
    gridSystem: measurements.value.gridSystem,
    gridVoltage: measurements.value.gridVoltage,
    meterName: measurements.value.meterName,
    meterSerial: measurements.value.meterSerial,
    meterCert: measurements.value.meterCert,
    meterName2: measurements.value.meterName2,
    meterSerial2: measurements.value.meterSerial2,
    meterCert2: measurements.value.meterCert2
  }
  measurements.value = {
    ...buildDefaultMeasurements(),
    ...savedMetersAndGrid
  }
  invalidatePreview()
}

watch([form, measurements, photos], () => {
  if (previewBase64.value || localPreviewHtmlDoc.value) {
    invalidatePreview()
  }
}, { deep: true })

const initChecklistDefaults = (mode) => {
  const sections = CHECKLIST_DEFS[mode] || []
  sections.forEach(sec => {
    sec.items.forEach(it => {
      if (!form.value.checklist[it.id]) {
        form.value.checklist[it.id] = 'Pozytywny'
      }
    })
  })
}

const setAllChecklistValues = (val) => {
  activeChecklistSections.value.forEach(sec => {
    sec.items.forEach(it => {
      form.value.checklist[it.id] = val
    })
  })
  invalidatePreview()
}

const setDocLang = (lang) => {
  const normalized = lang === 'EN' ? 'EN' : 'PL'
  form.value.docLang = normalized
  if (normalized === 'EN' && form.value.docType === 'INTERNAL') {
    form.value.docType = 'STANDARD'
  }
  invalidatePreview()
}

const selectDocMode = (mode) => {
  if (form.value.docLang === 'EN' && mode === 'INTERNAL') return
  form.value.docType = mode
  if (CHECKLIST_DEFS[mode]) initChecklistDefaults(mode)
  if (mode === 'INTERNAL') {
    if (!form.value.manualOrderId) {
      form.value.manualOrderId = form.value.ekoId || form.value.orderId || ''
    }
    settlement.value.mode = 'EKOEN'
    if (!settlement.value.offerNumber) settlement.value.offerNumber = form.value.manualOrderId
  } else if (mode === 'STANDARD' && props.module !== 'ekoen') {
    settlement.value.mode = 'EEP'
  }
  invalidatePreview()
}

const closeAllAutocompletes = () => {
  activePartUid.value = ''
  activeActionUid.value = ''
  showOrderSuggestions.value = false
  showQpDropdown.value = false
}

// --- CZĘŚCI ZAMIENNE (POŁĄCZONY KATALOG Z MAGAZYNEM W 0 ms) ---
const mergedPartsCatalog = computed(() => {
  const byKey = new Map()
  ;(store.partsCatalog || []).forEach(c => {
    const k = `${c.index || ''}|${c.name || ''}`.toLowerCase()
    byKey.set(k, c)
  })
  ;(storageStore.parts || []).forEach(sp => {
    if (sp.vehicle_plate) return
    const idx = String(sp.id_sku || sp.sku || '').trim()
    const nm = String(sp.name || '').trim()
    if (!nm) return
    const k = `${idx}|${nm}`.toLowerCase()
    if (!byKey.has(k)) {
      byKey.set(k, { name: nm, index: idx, source: 'MAGAZYN' })
    }
  })
  return Array.from(byKey.values())
})

const addPartRow = (defaults = null) => {
  form.value.parts.push({
    uid: nextUid(),
    name: defaults?.name || '',
    qty: defaults?.qty || 1,
    index: defaults?.index || '',
    type: defaults?.type || 'MK1'
  })
}

const removePartRow = (idx) => {
  form.value.parts.splice(idx, 1)
  if (form.value.parts.length === 0) addPartRow()
  invalidatePreview()
}

const getPartSuggestions = (query) => {
  const catalog = mergedPartsCatalog.value
  const q = String(query || '').trim().toLowerCase()
  if (!q) return catalog.slice(0, 18)
  const words = q.split(/\s+/).filter(Boolean)
  const out = []
  for (let i = 0; i < catalog.length; i++) {
    const c = catalog[i]
    const hay = `${c.index || ''} ${c.name || ''}`.toLowerCase()
    if (words.every(w => hay.includes(w))) {
      out.push(c)
      if (out.length >= 20) break
    }
  }
  return out
}

const applyPartSuggestion = (part, cand) => {
  part.name = cand.name || ''
  part.index = cand.index || ''
  activePartUid.value = ''
  invalidatePreview()
}

// --- WYKONANE DZIAŁANIA Z CENNIKÓW EEP ---
const resolveDefaultListKey = () => {
  if (matchedPricelistKey.value && availablePriceListKeys.value.includes(matchedPricelistKey.value)) {
    return matchedPricelistKey.value
  }
  if (form.value.docType === 'INTERNAL' || availablePriceListKeys.value.length === 0) {
    return 'MANUAL'
  }
  return availablePriceListKeys.value[0]
}

const addActionRow = (defaults = null) => {
  form.value.actionRows.push({
    uid: nextUid(),
    listKey: defaults?.listKey || resolveDefaultListKey(),
    displayText: defaults?.displayText || '',
    cleanText: defaults?.cleanText || '',
    itemNum: defaults?.itemNum || '',
    itemPrice: defaults?.itemPrice || 0,
    qty: defaults?.qty || 1
  })
}

const removeActionRow = (idx) => {
  form.value.actionRows.splice(idx, 1)
  if (form.value.actionRows.length === 0) addActionRow()
  invalidatePreview()
}

const onActionListKeyChange = (act) => {
  if (act.listKey === 'MANUAL') {
    act.itemNum = ''
    act.itemPrice = Number(act.itemPrice) || 0
    act.cleanText = act.displayText
  } else {
    act.displayText = ''
    act.cleanText = ''
    act.itemNum = ''
    act.itemPrice = 0
  }
}

const onActionTextInput = (act) => {
  if (act.listKey === 'MANUAL') {
    act.cleanText = act.displayText
    // Podpowiedź ceny z lokalnego cennika Dodatkowy, jeśli ta sama usługa była już wcześniej dodana
    const typedLow = String(act.displayText || '').trim().toLowerCase()
    if (typedLow && !(Number(act.itemPrice) > 0)) {
      const dodItems = unifiedPriceLists.value['Dodatkowy'] || unifiedPriceLists.value['Dodatkowe'] || []
      const matched = dodItems.find(it => String(it.name || '').trim().toLowerCase() === typedLow)
      if (matched && Number(matched.price) > 0) {
        act.itemPrice = Number(matched.price)
      }
    }
  } else {
    activeActionUid.value = act.uid
    act.cleanText = act.displayText
  }
}

const getActionSuggestions = (act) => {
  const items = unifiedPriceLists.value[act.listKey] || []
  const q = String(act.displayText || '').trim().toLowerCase()
  if (!q) return items.slice(0, 35)
  return items.filter(it => `${it.num} ${it.name}`.toLowerCase().includes(q)).slice(0, 35)
}

const applyActionSuggestion = (act, it) => {
  act.displayText = `${it.num}. ${it.name}`
  act.cleanText = it.name
  act.itemNum = it.num
  const regIdx = Number(settlement.value.region) || 2
  act.origIdx = it.origIdx
  act.itemPrice = (Array.isArray(it.prices) && it.prices.length >= regIdx)
    ? (Number(it.prices[regIdx - 1]) || 0)
    : (Number(it.price) || 0)
  activeActionUid.value = ''
  invalidatePreview()
}

const importActionsFromDiagnosis = () => {
  if (!rawTicketDiagnosis.value) return
  const lines = rawTicketDiagnosis.value
    .split(/\r?\n/)
    .map(l => l.replace(/^---\s*WIZYTA.+---$/i, '').trim())
    .filter(Boolean)
  if (lines.length === 0) return

  if (form.value.actionRows.length === 1 && !form.value.actionRows[0].cleanText) {
    form.value.actionRows = []
  }
  lines.forEach(line => {
    addActionRow({ listKey: 'MANUAL', displayText: line, cleanText: line })
  })
}

const onStationModelChange = () => {
  const m = String(form.value.stationModel || '').toUpperCase()
  const keys = availablePriceListKeys.value
  if (!m || keys.length === 0) return

  let found = ''
  if (m.includes('1.3')) found = keys.find(k => k.includes('1.3')) || ''
  else if (m.includes('1.2')) found = keys.find(k => k.includes('1.2')) || ''
  else if (m.includes('1.0')) found = keys.find(k => k.includes('1.0')) || ''
  else if (m.includes('DLBS') || m.includes('SIDE')) found = keys.find(k => k.toUpperCase().includes('DLBS') || k.toUpperCase().includes('SIDE')) || ''
  else if (m.includes('SAT')) found = keys.find(k => k.toUpperCase().includes('SAT')) || ''
  else if (m.includes('EASY')) found = keys.find(k => k.toUpperCase().includes('EASY')) || ''

  if (found) {
    matchedPricelistKey.value = found
    form.value.actionRows.forEach(act => {
      if (!act.cleanText && act.listKey !== 'MANUAL') act.listKey = found
    })
  }
}

// --- CZAS PRACY I TECHNIK / PIN ---
const addWorkRow = (defaults = null) => {
  form.value.workTimes.push({
    uid: nextUid(),
    name: defaults?.name || form.value.technician || '',
    date: defaults?.date || form.value.date || store.today,
    start: defaults?.start || '08:00',
    end: defaults?.end || '16:00'
  })
}

const removeWorkRow = (idx) => {
  form.value.workTimes.splice(idx, 1)
  if (form.value.workTimes.length === 0) addWorkRow()
}

const syncDateToWorkTimes = () => {
  form.value.workTimes.forEach(w => { w.date = form.value.date })
  invalidatePreview()
}

const onTechnicianChange = () => {
  validationBanner.value = ''
  form.value.techPin = ''
  form.value.certNumber = ''
  form.value.uprE = ''
  form.value.uprD = ''
  pinStatus.value = 'NONE'
  if (form.value.workTimes.length > 0 && !form.value.workTimes[0].name) {
    form.value.workTimes[0].name = form.value.technician
  }
  invalidatePreview()
}

const onPinInput = async () => {
  const pin = String(form.value.techPin || '').trim()
  if (pin.length < 4) {
    pinStatus.value = 'NONE'
    return
  }
  if (!form.value.technician) {
    pinStatus.value = 'INVALID'
    pinErrorMsg.value = 'Wybierz technika!'
    return
  }

  pinStatus.value = 'CHECKING'
  const res = await store.verifyTechPin(form.value.technician, pin)
  if (res && res.success) {
    pinStatus.value = 'VALID'
    form.value.certNumber = res.certNumber || ''
    form.value.uprE = res.uprE || ''
    form.value.uprD = res.uprD || ''
    invalidatePreview()
  } else {
    pinStatus.value = 'INVALID'
    pinErrorMsg.value = res?.message || 'Błędny PIN'
  }
}

// --- KOMPRESJA ZDJĘĆ (APARAT, DYSK ORAZ SCHOWEK CTRL+V) ---
const compressPhotoFile = (file, maxWidth = 1200) => {
  return new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let w = img.width
        let h = img.height
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w)
          w = maxWidth
        }
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, w, h)
        resolve(canvas.toDataURL('image/jpeg', 0.75))
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })
}

const appendCompressedFiles = async (fileList) => {
  const files = Array.from(fileList || []).filter(f => f.type?.startsWith('image/'))
  for (const file of files) {
    const dataUrl = await compressPhotoFile(file, 1200)
    photos.value.push({ id: nextUid(), dataUrl, caption: '' })
  }
  if (files.length > 0) invalidatePreview()
}

const onPhotosSelected = async (e) => {
  await appendCompressedFiles(e.target.files)
  e.target.value = ''
}

const handleClipboardPaste = (e) => {
  const items = e.clipboardData?.items
  if (!items) return
  const imgFiles = []
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file' && items[i].type.startsWith('image/')) {
      const f = items[i].getAsFile()
      if (f) imgFiles.push(f)
    }
  }
  if (imgFiles.length > 0) appendCompressedFiles(imgFiles)
}

// --- PARSERY DIAGNOZY, CZĘŚCI I ISTNIEJĄCYCH ROZLICZEŃ (0 ms) ---
const cleanVisitHeadersFromText = (rawStr) => {
  const s = String(rawStr || '').trim()
  if (!s) return ''
  const blocks = s.split(/---\s*WIZYTA[^-\n]*---/gi).map(b => b.trim()).filter(Boolean)
  return blocks.length > 0 ? blocks[blocks.length - 1] : s
}

const parseTicketPartsForReport = (partsStr, ticketKeys = []) => {
  const out = []
  const seen = new Set()

  const addParsedPart = (nameRaw, qtyRaw, indexRaw) => {
    const cleanName = String(nameRaw || '').trim()
    if (!cleanName) return
    let idx = String(indexRaw || '').trim()
    if (!idx) {
      const catHit = mergedPartsCatalog.value.find(c => String(c.name || '').toLowerCase() === cleanName.toLowerCase())
      if (catHit?.index) idx = catHit.index
    }
    const dedup = `${idx.toLowerCase()}|${cleanName.toLowerCase()}`
    if (seen.has(dedup)) return
    seen.add(dedup)
    out.push({ uid: nextUid(), name: cleanName, qty: Number(qtyRaw) || 1, index: idx, type: 'MK1' })
  }

  String(partsStr || '')
    .split(/\r?\n/)
    .map(l => l.replace(/^[•\-*]\s*/, '').trim())
    .filter(l => l && !/^---\s*WIZYTA/i.test(l))
    .forEach(line => {
      let idx = ''
      let rest = line
      const mSku = rest.match(/^\[([^\]]+)\]\s*(.+)$/)
      if (mSku) { idx = mSku[1].trim(); rest = mSku[2].trim() }
      rest = rest.replace(/\s*\((?:Auto:[^)]+|ZG|WAW|WA|Terenowy|Magazyn[^)]*)\)\s*$/i, '').trim()

      let qty = 1
      const mTrailX = rest.match(/^(.+?)\s+x(\d+(?:[.,]\d+)?)$/i)
      const mStartX = rest.match(/^(\d+(?:[.,]\d+)?)\s*(?:x|szt\.?)\s+(.+)$/i)
      if (mTrailX) { rest = mTrailX[1].trim(); qty = parseFloat(mTrailX[2].replace(',', '.')) || 1 }
      else if (mStartX) { qty = parseFloat(mStartX[1].replace(',', '.')) || 1; rest = mStartX[2].trim() }

      if (!idx) {
        const mDash = rest.match(/^([A-Z0-9._-]{4,})\s+-\s+(.+)$/i)
        if (mDash) { idx = mDash[1].trim(); rest = mDash[2].trim() }
      }
      addParsedPart(rest, qty, idx)
    })

  // Dołączenie części wydanych przez operację ZUŻYCIE w module Magazyn (0 ms)
  const normKeys = ticketKeys.filter(Boolean).map(k => String(k).replace(/^#/, '').trim().toLowerCase())
  if (normKeys.length > 0) {
    ;(storageStore.logs || []).forEach(lg => {
      if (String(lg.operation_type || '').toUpperCase() !== 'ZUŻYCIE') return
      const lgCode = String(lg.ticket_id || '').split(/\s+/)[0].replace(/^#/, '').trim().toLowerCase()
      if (!lgCode || !normKeys.includes(lgCode)) return
      const sku = String(lg.part_sku || '').trim()
      const partObj = (storageStore.parts || []).find(p => String(p.id_sku || p.sku || '').toLowerCase() === sku.toLowerCase())
      addParsedPart(partObj?.name || sku, parseInt(lg.quantity, 10) || 1, partObj ? sku : '')
    })
  }

  return out
}

// Wyszukuje zapisane wcześniej rozliczenie (z SettlementModal / billingsStore / ticket.saved_data)
const cachedSettlementData = ref(null)

const findExistingSettlementInMemory = (keys = []) => {
  const needles = keys.filter(Boolean).map(k => String(k).replace(/^#/, '').trim().toLowerCase())
  if (props.ticket?.saved_data) {
    const sd = typeof props.ticket.saved_data === 'string'
      ? (() => { try { return JSON.parse(props.ticket.saved_data) } catch (_) { return null } })()
      : props.ticket.saved_data
    if (sd && Array.isArray(sd.visits_array) && sd.visits_array.length > 0) return sd
  }

  const hit = (billingsStore.billings || []).find(b =>
    [b.id, b.ticket_id, b.ticket_code].filter(Boolean).some(c => needles.includes(String(c).replace(/^#/, '').trim().toLowerCase()))
  )
  if (!hit?.saved_data) return null
  return typeof hit.saved_data === 'string'
    ? (() => { try { return JSON.parse(hit.saved_data) } catch (_) { return null } })()
    : hit.saved_data
}

const hasExistingSettlementActions = computed(() => {
  const visits = cachedSettlementData.value?.visits_array
  return Boolean(Array.isArray(visits) && visits.some(v => Array.isArray(v.selected_services) && v.selected_services.length > 0))
})

const pullActionsFromExistingSettlement = (forceOverwrite = false) => {
  const sd = cachedSettlementData.value
  if (!sd || !Array.isArray(sd.visits_array) || sd.visits_array.length === 0) return
  const lastV = sd.visits_array[sd.visits_array.length - 1] || sd.visits_array[0]

  // 1. Zaciągnięcie parametrów rozliczeniowych do Kroku 2
  const mode = String(lastV.settlement_mode || sd.settlement_mode || '').toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
  if (lastV.region) settlement.value.region = Number(lastV.region) || 2
  if (lastV.client) settlement.value.client = lastV.client
  settlement.value.mode = mode
  if (lastV.travel_type === 'km') {
    settlement.value.travelType = 'KM'
    settlement.value.travelKm = Number(lastV.travel_km) || 0
    settlement.value.travelRate = Number(lastV.travel_rate) || 0.60
  } else if (Number(lastV.travel_flat) === 0) {
    settlement.value.travelType = 'NONE'
  } else if (Number(lastV.travel_flat) && Number(lastV.travel_flat) !== 120) {
    settlement.value.travelType = 'MANUAL'
    settlement.value.manualTravelEur = Number(lastV.travel_flat)
  }
  if (lastV.rbg_qty !== undefined) settlement.value.rbhHours = Number(lastV.rbg_qty) || 0
  if (lastV.rbg_rate !== undefined) settlement.value.rbhRate = Number(lastV.rbg_rate) || 60
  if (lastV.order_cost_eur !== undefined) settlement.value.orderCostEur = Number(lastV.order_cost_eur) || 0
  if (lastV.status_fixed) {
    settlement.value.stationStatus = lastV.status_fixed
    form.value.restored = lastV.status_fixed === 'NIE' ? 'NIE' : 'TAK'
  }
  settlement.value.statusRevisit = Boolean(lastV.status_revisit)
  if (lastV.offer_number || sd.offer_number) settlement.value.offerNumber = lastV.offer_number || sd.offer_number
  if (lastV.total_pln) settlement.value.totalPln = Number(lastV.total_pln) || 0
  if (lastV.internal_cost_pln) settlement.value.internalCostPln = Number(lastV.internal_cost_pln) || 0
  if (lastV.labor_cost_pln) settlement.value.laborCostPln = Number(lastV.labor_cost_pln) || 0
  if (lastV.invoice_issued) settlement.value.invoiceIssued = lastV.invoice_issued
  if (lastV.route) settlement.value.route = lastV.route
  if (lastV.km) settlement.value.km = Number(lastV.km) || 0
  if (lastV.lodging) settlement.value.lodging = lastV.lodging
  if (lastV.notes && !settlement.value.comment) settlement.value.comment = lastV.notes

  if (!form.value.technician && lastV.tech) form.value.technician = resolveTechHumanName(lastV.tech)
  if (lastV.date) form.value.date = String(lastV.date).slice(0, 10)
  if (!form.value.comments && lastV.notes) form.value.comments = lastV.notes

  // 2. Zaciągnięcie wybranych pozycji cennikowych do Sekcji 3 (Wykonane działania w Raporcie PDF)
  const services = lastV.selected_services || []
  const isActionsEmpty = form.value.actionRows.length === 0 ||
    (form.value.actionRows.length === 1 && !form.value.actionRows[0].cleanText && !form.value.actionRows[0].displayText)

  if (services.length > 0 && (forceOverwrite || isActionsEmpty)) {
    const builtRows = services.map(svc => {
      const rawName = String(svc.name || '').trim()
      const qtyMatch = rawName.match(/\s*\(x(\d+(?:[.,]\d+)?)\)\s*$/i)
      const qty = qtyMatch ? (parseFloat(qtyMatch[1]) || 1) : 1
      const cleanText = rawName
        .replace(/^\[[^\]]+\]\s*/, '')
        .replace(/\s*\(x\d+(?:[.,]\d+)?\)\s*$/i, '')
        .trim()

      const rawPl = String(svc.plname || '').replace(/^cennik\s+/i, '').trim()
      const matchedPlKey = availablePriceListKeys.value.find(k => k.toLowerCase() === rawPl.toLowerCase()) || ''
      const lp = String(svc.lp || '').trim()
      const unitPrice = (Number(svc.price) || 0) / qty

      if (matchedPlKey && (lp || matchedPlKey !== 'Dodatkowe')) {
        return {
          uid: nextUid(),
          listKey: matchedPlKey,
          displayText: lp ? `${lp}. ${cleanText}` : cleanText,
          cleanText,
          itemNum: lp,
          itemPrice: unitPrice,
          qty
        }
      }

      return {
        uid: nextUid(),
        listKey: 'MANUAL',
        displayText: cleanText,
        cleanText,
        itemNum: lp,
        itemPrice: unitPrice,
        qty
      }
    })

    if (builtRows.length > 0) {
      form.value.actionRows = builtRows
      invalidatePreview()
    }
  }
}

// --- POBRANIE KONTEKSTU Z BAZY ---
const applyBackendOrderContext = (ctx) => {
  if (!ctx || !ctx.success) return

  if (ctx.internalTicketId) form.value.internalTicketId = ctx.internalTicketId
  if (ctx.ekoId) form.value.ekoId = ctx.ekoId
  if (ctx.orderId) form.value.orderId = ctx.orderId
  if (ctx.offerNumber || ctx.ekoId) {
    form.value.manualOrderId = ctx.offerNumber || ctx.ekoId || form.value.manualOrderId
  }
  form.value.offerNettoPln = Number(ctx.offerNettoPln) || 0

  if (ctx.qpNumber) form.value.qpNumber = ctx.qpNumber
  if (ctx.client) form.value.client = ctx.client
  if (ctx.operator) form.value.operator = ctx.operator
  if (ctx.location) form.value.location = ctx.location
  if (ctx.stationModel) {
    form.value.stationModel = ctx.stationModel
    onStationModelChange()
  }
  if (ctx.power) form.value.power = ctx.power
  if (ctx.prodYear) form.value.prodYear = ctx.prodYear
  if (ctx.connectors) form.value.connectors = ctx.connectors
  if (ctx.description) form.value.description = ctx.description
  if (ctx.reportTime) form.value.reportTime = ctx.reportTime
  if (ctx.visitType) form.value.visitType = ctx.visitType
  if (ctx.visitDate) form.value.date = ctx.visitDate

  if (ctx.diagnosis) {
    rawTicketDiagnosis.value = ctx.diagnosis
    const cleanedDiag = cleanVisitHeadersFromText(ctx.diagnosis)
    if (!form.value.diagnosis) form.value.diagnosis = cleanedDiag
    if (!form.value.comments) form.value.comments = cleanedDiag
  }

  if (ctx.assignedTech && !form.value.technician) {
    form.value.technician = resolveTechHumanName(ctx.assignedTech)
  }

  if (ctx.defaultWorkTime) {
    form.value.workTimes = [{
      uid: nextUid(),
      name: resolveTechHumanName(ctx.defaultWorkTime.name) || form.value.technician || '',
      date: ctx.defaultWorkTime.date || form.value.date,
      start: ctx.defaultWorkTime.start || '08:00',
      end: ctx.defaultWorkTime.end || '16:00'
    }]
  }

  const isPartsCurrentlyEmpty = form.value.parts.length === 0 || (form.value.parts.length === 1 && !form.value.parts[0].name)
  if (isPartsCurrentlyEmpty && Array.isArray(ctx.prefilledParts) && ctx.prefilledParts.length > 0) {
    form.value.parts = ctx.prefilledParts.map(p => ({
      uid: nextUid(),
      name: p.name || '',
      qty: p.qty || 1,
      index: p.index || '',
      type: p.type || 'MK1'
    }))
  }

  orderSettlementHistory.value = ctx.settlementHistory || { found: false }
  if (ctx.settlementHistory?.savedData && !cachedSettlementData.value) {
    cachedSettlementData.value = ctx.settlementHistory.savedData
    pullActionsFromExistingSettlement(false)
  }

  if (ctx.offerNumber) settlement.value.offerNumber = ctx.offerNumber
  else if (!settlement.value.offerNumber) settlement.value.offerNumber = ctx.ekoId || ctx.orderId || ''
  if (Number(ctx.offerNettoPln) > 0 && !settlement.value.totalPln) {
    settlement.value.totalPln = Number(ctx.offerNettoPln)
  }
  if (ctx.isEkoenOrder) {
    settlement.value.mode = 'EKOEN'
  }
}

const handleFetchOrder = async () => {
  const q = orderSearchInput.value.trim()
  if (!q) return
  showOrderSuggestions.value = false
  fetchStatusMsg.value = ''
  const res = await store.fetchOrderContext({ query: q })
  if (res && res.success) {
    if (res.isEkoenOrder) selectDocMode('INTERNAL')
    applyBackendOrderContext(res)
    fetchStatusOk.value = true
    fetchStatusMsg.value = `✓ Pobrano dane zlecenia ${res.orderId || res.ekoId} (${res.qpNumber || '-'})`
  } else {
    fetchStatusOk.value = false
    fetchStatusMsg.value = res?.message || 'Nie znaleziono dodatkowych danych zlecenia w bazie.'
  }
}

const initFromTicketProp = async () => {
  ensureReferenceData()
  if (!Object.keys(billingsStore.pricelists || {}).length) {
    billingsStore.fetchBillingsData(true)
  }
  if (!storageStore.parts?.length) {
    storageStore.fetchStorageData(true)
  }

  previewBase64.value = ''
  previewFileName.value = ''
  localPreviewHtmlDoc.value = ''
  previewError.value = ''
  validationBanner.value = ''
  fetchStatusMsg.value = ''
  pinStatus.value = 'NONE'
  photos.value = []
  measurements.value = buildDefaultMeasurements()
  activeCreatorStep.value = 'REPORT'
  settlementSavedDone.value = false
  settlementStatusMsg.value = ''
  alsoSaveSettlementOnCommit.value = true
  orderSettlementHistory.value = { found: false }
  cachedSettlementData.value = null

  const t = props.ticket
  const isOwnEkoen = props.module === 'ekoen' && !t?.axon_ticket_id
  const catUp = String(t?.category || '').toUpperCase()

  let initialDocType = isOwnEkoen ? 'INTERNAL' : 'STANDARD'
  if (catUp.includes('PRZEGL')) initialDocType = 'PRZEGLAD'
  else if (catUp.includes('URUCHOM')) initialDocType = 'URUCHOMIENIE'
  else if (catUp.includes('INSTAL')) initialDocType = 'INSTALACJA'

  const shortQp = normalizeShortQp(t?.qp_id || t?.station_id)
  const stMem = shortQp ? findStationByQp(shortQp) : null
  const codeStr = String(props.displayCode || t?.ekoen_code || t?.ticket_code || t?.ticket_number || t?.id || '').replace(/^#/, '').trim()
  const locStr = (t ? [t.city, t.address || t.street].filter(Boolean).join(', ') : '') || stMem?.location || ''
  const clientResolved = t?.client || stMem?.clientName || (props.module === 'ekoen' ? 'EKOEN' : '')
  const modelResolved = t?.product || (stMem?.model && stMem.model !== '-' ? stMem.model : '')

  const autoRegion = detectRegionByCountry(stMem?.raw?.country || t?.country || 'Polska')
  const autoRates = getRatesForRegion(autoRegion)

  settlement.value = {
    mode: isOwnEkoen ? 'EKOEN' : 'EEP',
    client: clientResolved,
    region: autoRegion,
    markAsFinalSettled: false,
    travelType: 'FIXED_EEP',
    manualTravelEur: 0,
    travelKm: 0,
    travelRate: autoRates.travel_rate,
    rbhHours: 0,
    rbhRate: autoRates.rbg_rate,
    orderCostEur: 0,
    stationStatus: initialDocType === 'PRZEGLAD' ? 'PRZEGLĄD' : 'TAK',
    statusRevisit: false,
    offerNumber: codeStr,
    totalPln: 0,
    internalCostPln: 0,
    laborCostPln: 0,
    invoiceIssued: 'NIE',
    route: '',
    km: 0,
    lodging: 'NIE',
    comment: ''
  }

  await store.ensureInitialized()

  // Wykrycie wizyty w Harmonogramie w 0 ms (data + godziny pracy + serwisant)
  const ticketMatchKeys = [codeStr, t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code].filter(Boolean)
  const schedEv = (scheduleStore.events || []).find(ev =>
    ev.event_type !== 'absence' &&
    ticketMatchKeys.some(k => String(k).replace(/^#/, '').toLowerCase() === String(ev.ticket_id || '').replace(/^#/, '').toLowerCase())
  )

  const defaultTech =
    resolveTechHumanName(t?.technician_id || t?.technician || schedEv?.technician_id) ||
    resolveTechHumanName(auth.user?.full_name || auth.user?.name || auth.user?.username || auth.user?.email)

  const visitDateMem = schedEv?.start_time ? String(schedEv.start_time).slice(0, 10) : store.today
  const startHrMem = (schedEv?.start_time && String(schedEv.start_time).includes('T'))
    ? String(schedEv.start_time).split('T')[1].slice(0, 5)
    : '08:00'
  const endHrMem = (schedEv?.end_time && String(schedEv.end_time).includes('T'))
    ? String(schedEv.end_time).split('T')[1].slice(0, 5)
    : '16:00'

  rawTicketDiagnosis.value = t?.raw_diagnoza || ''
  const cleanedDiag = cleanVisitHeadersFromText(t?.raw_diagnoza || '')
  const instantParts = parseTicketPartsForReport(t?.parts_str || '', ticketMatchKeys)

  form.value = {
    docType: initialDocType,
    docLang: 'PL',
    internalTicketId: t?.id ? String(t.id) : '',
    ekoId: props.module === 'ekoen' ? codeStr : (t?.linked_ekoen_id || ''),
    orderId: props.module === 'axon' ? codeStr : (t?.axon_ticket_id || codeStr),
    manualOrderId: props.module === 'ekoen' ? codeStr : '',
    offerNettoPln: 0,
    qpNumber: shortQp,
    client: clientResolved,
    operator: clientResolved || 'EKOEN',
    contractorAuth: 'EKOEN Sp. z o.o.\nul. Żelazna 51/53\n00-841 Warszawa',
    reportTime: String(t?.created_at || '').substring(0, 16).replace('T', ' '),
    stationModel: modelResolved,
    power: '',
    prodYear: '',
    connectors: '',
    location: locStr,
    technician: defaultTech,
    techPin: '',
    certNumber: '',
    uprE: '',
    uprD: '',
    date: visitDateMem,
    visitType: 'Pierwsza wizyta',
    description: t?.description || '',
    diagnosis: cleanedDiag,
    parts: instantParts.length > 0 ? instantParts : [{ uid: nextUid(), name: '', qty: 1, index: '', type: 'MK1' }],
    actionRows: [],
    workTimes: [{ uid: nextUid(), name: defaultTech, date: visitDateMem, start: startHrMem, end: endHrMem }],
    comments: cleanedDiag,
    restored: 'TAK',
    clientSign: '',
    poDataPoprz: '',
    poLiczbaPoprz: '',
    checklist: {}
  }

  onStationModelChange()
  addActionRow()
  if (CHECKLIST_DEFS[initialDocType]) initChecklistDefaults(initialDocType)

  // Natychmiastowe wczytanie czynności z istniejącego rozliczenia (jeśli było już zrobione w Rozliczeniach / Wstępnym)
  const memSettlement = findExistingSettlementInMemory(ticketMatchKeys)
  if (memSettlement) {
    cachedSettlementData.value = memSettlement
    pullActionsFromExistingSettlement(false)
  }

  if (codeStr || shortQp) {
    orderSearchInput.value = codeStr || shortQp
    const fullCtx = await store.fetchOrderContext({
      query: codeStr || shortQp,
      ticketId: t?.id || codeStr,
      qpId: shortQp
    })
    if (fullCtx && fullCtx.success) {
      applyBackendOrderContext(fullCtx)
    }
  }
}

watch(() => props.show, (visible) => {
  if (visible) initFromTicketProp()
})

// --- BUDOWA PAYLOADU POD SILNIK DOCS W Code.gs ---
const buildReportPayload = () => {
  const visitD = new Date(form.value.date || new Date())
  const nextYearD = new Date(visitD)
  nextYearD.setFullYear(visitD.getFullYear() + 1)

  const cleanParts = form.value.parts
    .filter(p => String(p.name || '').trim())
    .map(p => ({
      name: String(p.name).trim(),
      qty: p.qty || 1,
      index: String(p.index).trim(),
      type: form.value.docType === 'INTERNAL' ? '' : (p.type || 'MK1')
    }))

  const manualServices = syncManualRowsToLocalPricelist()

  const cleanActions = form.value.actionRows
    .map(a => String(a.cleanText || a.displayText || '').trim())
    .filter(Boolean)

  const cleanWorkTimes = form.value.workTimes
    .filter(w => String(w.name || '').trim())
    .map(w => ({
      name: String(w.name).trim(),
      date: w.date || form.value.date,
      start: w.start || '08:00',
      end: w.end || '16:00'
    }))

  const checklistCopy = { ...form.value.checklist }
  if (form.value.docType === 'PRZEGLAD') {
    checklistCopy.PO_DATA_POPRZ = form.value.poDataPoprz.trim() || '....................'
    checklistCopy.PO_LICZBA_POPRZ = form.value.poLiczbaPoprz.trim() || '....................'
  }

  const m = measurements.value

  return {
    docType: form.value.docType,
    docLang: form.value.docLang || 'PL',
    internalTicketId: form.value.internalTicketId,
    ekoId: form.value.ekoId,
    orderId: form.value.docType === 'INTERNAL'
      ? (form.value.manualOrderId.trim() || form.value.ekoId || form.value.orderId.trim())
      : form.value.orderId.trim(),
    qpNumber: form.value.qpNumber.trim(),
    client: form.value.client.trim() || 'EKOEN',
    operator: form.value.operator.trim() || form.value.client.trim() || 'EKOEN',
    contractorAuth: form.value.contractorAuth.trim(),
    reportTime: form.value.reportTime.trim(),
    location: form.value.location.trim(),
    stationModel: form.value.stationModel.trim(),
    power: form.value.power.trim(),
    prodYear: form.value.prodYear.trim(),
    connectors: form.value.connectors.trim(),
    description: form.value.description.trim(),
    diagnosis: form.value.diagnosis.trim(),
    technician: form.value.technician,
    techPin: form.value.techPin.trim(),
    certNumber: form.value.certNumber.trim(),
    uprE: form.value.uprE.trim(),
    uprD: form.value.uprD.trim(),
    approvedBy: form.value.uprD ? form.value.technician : '',
    date: form.value.date,
    nextDate: nextYearD.toISOString().split('T')[0],
    visitType: form.value.visitType,
    restored: form.value.restored,
    clientSign: form.value.clientSign.trim(),
    comments: form.value.comments.trim(),
    parts: cleanParts,
    actions: cleanActions,
    manualServices, 
    workTimes: cleanWorkTimes,
    checklist: checklistCopy,
    photos: photos.value.map(p => ({ dataUrl: p.dataUrl, caption: p.caption })),

    gridSystem: m.gridSystem,
    gridVoltage: m.gridVoltage,
    meterName: m.meterName,
    meterSerial: m.meterSerial,
    meterCert: m.meterCert,
    meterName2: m.meterName2,
    meterSerial2: m.meterSerial2,
    meterCert2: m.meterCert2,
    notesPE: m.notesPE,
    notesRISO: m.notesRISO,
    notesRCD: m.notesRCD,
    notesSWZ: m.notesSWZ,
    peRows: m.peRows,
    peValues: m.peRows.map(r => r.val),
    riso: m.riso,
    rcdRows: m.rcdRows,
    swzRows: m.swzRows
  }
}

// Czysty podgląd dokumentu A4 dla środowiska lokalnego (bez napisów "DEV")
const escHtml = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const buildCleanLocalHtmlPreview = (p) => {
  const docTitleMap = {
    STANDARD: 'Raport Serwisowy (EEP / Producent)',
    INTERNAL: 'Raport Serwisowy EKOEN',
    INSTALACJA: 'Protokół Instalacji (Załącznik 5.1)',
    URUCHOMIENIE: 'Protokół Uruchomienia (Załącznik 5.2)',
    POMIARY: 'Protokół Pomiarów Elektrycznych (Załącznik 5.3)',
    PRZEGLAD: 'Protokół Przeglądu Okresowego (Załącznik 5.4)'
  }
  const title = docTitleMap[p.docType] || 'Dokument Serwisowy'
  const actionsHtml = (p.actions || []).map((a, i) => `<li>${i + 1}. ${escHtml(a)}</li>`).join('')
  const partsHtml = (p.parts || []).map(pt =>
    `<tr><td style="padding:5px;border:1px solid #cbd5e1;">${escHtml(pt.name)}</td><td style="padding:5px;border:1px solid #cbd5e1;font-family:monospace;">${escHtml(pt.index || '-')}</td><td style="padding:5px;border:1px solid #cbd5e1;text-align:center;">${escHtml(pt.qty)}</td></tr>`
  ).join('')

  return `<meta charset="utf-8"><style>
    body{font-family:Arial,sans-serif;color:#0f172a;font-size:11.5px;line-height:1.45;margin:24px;}
    .hd{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #58b347;padding-bottom:10px;margin-bottom:14px;}
    .br{font-size:18px;font-weight:900;}.br span{color:#58b347;}
    table.meta{width:100%;border-collapse:collapse;margin-bottom:14px;}
    table.meta td{padding:7px 9px;border:1px solid #e2e8f0;background:#f8fafc;width:50%;vertical-align:top;}
    .sec{font-size:10px;font-weight:800;text-transform:uppercase;color:#58b347;margin:14px 0 6px;letter-spacing:0.06em;}
    table.t{width:100%;border-collapse:collapse;margin-bottom:10px;}
    table.t th{background:#0f172a;color:#fff;padding:6px;font-size:10px;text-align:left;}
  </style><div>
    <div class="hd">
      <div><div class="br">EKO<span>EN</span> SERWIS</div><div style="font-size:11px;font-weight:700;color:#475569;margin-top:2px;">${escHtml(title)}</div></div>
      <div style="text-align:right;font-size:10.5px;">
        <div>Zlecenie: <strong>${escHtml(p.orderId || '-')}</strong></div>
        <div>Data: <strong>${escHtml(p.date || '-')}</strong></div>
      </div>
    </div>
    <table class="meta"><tr>
      <td><strong>Stacja QP:</strong> ${escHtml(p.qpNumber)}<br><strong>Model:</strong> ${escHtml(p.stationModel || '-')}<br><strong>Lokalizacja:</strong> ${escHtml(p.location || '-')}</td>
      <td><strong>Klient / Operator:</strong> ${escHtml(p.client)} / ${escHtml(p.operator)}<br><strong>Serwisant:</strong> ${escHtml(p.technician)}<br><strong>Uprawnienia SEP:</strong> E: ${escHtml(p.uprE || '-')} | D: ${escHtml(p.uprD || '-')}</td>
    </tr></table>
    ${p.description ? `<div class="sec">Opis zgłoszenia</div><div style="padding:8px 10px;border:1px solid #e2e8f0;border-radius:6px;">${escHtml(p.description)}</div>` : ''}
    ${p.diagnosis ? `<div class="sec">Diagnoza</div><div style="padding:8px 10px;border:1px solid #e2e8f0;border-radius:6px;white-space:pre-line;">${escHtml(p.diagnosis)}</div>` : ''}
    ${actionsHtml ? `<div class="sec">Wykonane czynności</div><ul style="margin:0;padding-left:18px;">${actionsHtml}</ul>` : ''}
    ${partsHtml ? `<div class="sec">Części zamienne</div><table class="t"><thead><tr><th>Nazwa</th><th>SKU</th><th style="text-align:center;">Ilość</th></tr></thead><tbody>${partsHtml}</tbody></table>` : ''}
    ${p.comments ? `<div class="sec">Uwagi / Wnioski</div><div style="padding:8px 10px;background:#f8fafc;border-left:3px solid #58b347;">${escHtml(p.comments)}</div>` : ''}
  </div>`
}

const validateForm = () => {
  validationBanner.value = ''
  if (!form.value.qpNumber.trim()) {
    validationBanner.value = 'Podaj numer seryjny stacji (QP) w sekcji 1.'
    activeCreatorStep.value = 'REPORT'
    return false
  }
  if (!form.value.technician) {
    validationBanner.value = 'Wybierz serwisanta sporządzającego dokument w sekcji 1.'
    activeCreatorStep.value = 'REPORT'
    return false
  }
  if (form.value.techPin.trim() && pinStatus.value === 'INVALID') {
    validationBanner.value = pinErrorMsg.value || 'Wprowadzony kod PIN technika jest nieprawidłowy.'
    activeCreatorStep.value = 'REPORT'
    return false
  }
  return true
}

const persistDraftForSettlementModal = (committedPdfUrl = '') => {
  store.saveReportDraftForTicket(
    [form.value.orderId, form.value.ekoId, form.value.manualOrderId, form.value.internalTicketId],
    {
      docType: form.value.docType,
      client: form.value.client,
      qpNumber: form.value.qpNumber,
      technician: form.value.technician,
      date: form.value.date,
      visitType: form.value.visitType,
      restored: form.value.restored,
      comments: form.value.comments || form.value.diagnosis || '',
      pdfUrl: committedPdfUrl,
      actionRows: form.value.actionRows
        .filter(a => String(a.cleanText || a.displayText || '').trim())
        .map(a => ({
          listKey: a.listKey,
          itemNum: a.itemNum,
          cleanText: a.cleanText || a.displayText,
          displayText: a.displayText,
          itemPrice: Number(a.itemPrice) || 0,
          qty: Math.max(1, Number(a.qty) || 1)
        }))
    }
  )
}

const handleGeneratePreview = async () => {
  if (!validateForm()) return
  previewError.value = ''
  persistDraftForSettlementModal('')
  const payload = buildReportPayload()
  const res = await store.previewReportPdf(payload)

  if (res && res.success && res.base64) {
    previewBase64.value = res.base64
    localPreviewHtmlDoc.value = ''
    previewFileName.value = res.fileName || 'Raport.pdf'
  } else if (res && res.isDevLocal) {
    localPreviewHtmlDoc.value = buildCleanLocalHtmlPreview(payload)
    previewFileName.value = res.fileName
  } else {
    previewError.value = res?.message || 'Nie udało się wygenerować podglądu PDF.'
  }
}

const triggerBrowserDownload = (base64Str, fileName) => {
  if (!base64Str) return
  const link = document.createElement('a')
  link.href = `data:application/pdf;base64,${base64Str}`
  link.download = fileName || 'Raport_EKOEN.pdf'
  link.click()
}

// Natychmiastowe (0 ms) rozpropagowanie nowego raportu PDF i statusu rozliczenia do otwartych tabel
const broadcastReportAndSettlementInstant = ({ pdfUrl, settlementStatus, amountLabel }) => {
  const refs = [form.value.orderId, form.value.ekoId, form.value.manualOrderId, form.value.internalTicketId]
    .filter(Boolean)
    .map(r => String(r).replace(/^#/, '').toLowerCase())

  const patchTicketArr = (arr) => {
    if (!Array.isArray(arr)) return
    arr.forEach(item => {
      const hit = [item.id, item.ticket_code, item.ticket_number, item.ekoen_code, item.t_id, item.t_code]
        .filter(Boolean)
        .some(k => refs.includes(String(k).replace(/^#/, '').toLowerCase()))
      if (hit) {
        if (pdfUrl) item.report_url = pdfUrl
        if (settlementStatus) item.ticket_status = settlementStatus
        if (amountLabel) item.settlement_status = amountLabel
      }
    })
  }

  patchTicketArr(ticketsStore.tickets)
  patchTicketArr(ticketsStore.moduleMemory?.axon)
  patchTicketArr(ticketsStore.moduleMemory?.ekoen)
  patchTicketArr(ticketsStore.moduleMemory?.historia)
  patchTicketArr(scheduleStore.tickets)

  if (pdfUrl) {
    ;(offersStore.offers || []).forEach(off => {
      const tokens = String(off.ticket_ids || '').toLowerCase().split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim())
      if (refs.some(r => tokens.includes(r)) || refs.includes(String(off.offer_number || '').toLowerCase())) {
        off.hasReport = true
      }
    })

    ;(billingsStore.billings || []).forEach(b => {
      const hit = [b.id, b.ticket_id, b.ticket_code]
        .filter(Boolean)
        .some(k => refs.includes(String(k).replace(/^#/, '').toLowerCase()))
      if (hit) b.report_url = pdfUrl
    })
  }
}

const syncManualRowsToLocalPricelist = () => {
  const manualList = []
  if (!billingsStore.pricelists || typeof billingsStore.pricelists !== 'object') {
    billingsStore.pricelists = {}
  }
  if (!Array.isArray(billingsStore.pricelists['Dodatkowy'])) {
    billingsStore.pricelists['Dodatkowy'] = Array.isArray(billingsStore.pricelists['Dodatkowe'])
      ? [...billingsStore.pricelists['Dodatkowe']]
      : []
  }
  const targetArr = billingsStore.pricelists['Dodatkowy']

  ;(form.value.actionRows || []).forEach(a => {
    if (a.listKey !== 'MANUAL') return
    const cleanName = String(a.cleanText || a.displayText || '').trim()
    if (!cleanName) return
    const unitPrice = Math.round((Number(a.itemPrice) || 0) * 100) / 100
    const qty = Math.max(1, Number(a.qty) || 1)

    let itemIdx = targetArr.findIndex(it => String(it.name || '').trim().toLowerCase() === cleanName.toLowerCase())
    if (itemIdx > -1) {
      if (unitPrice > 0) {
        targetArr[itemIdx].prices = [unitPrice, unitPrice, unitPrice, unitPrice]
      }
    } else {
      let maxNum = 0
      targetArr.forEach(it => {
        const m = String(it.lp || '').match(/(\d+)/)
        if (m) {
          const n = parseInt(m[1], 10)
          if (!isNaN(n) && n > maxNum && n < 10000) maxNum = n
        }
      })
      const nextLp = String(maxNum + 1)
      targetArr.push({
        lp: nextLp,
        name: cleanName,
        time: 0,
        prices: [unitPrice, unitPrice, unitPrice, unitPrice]
      })
      itemIdx = targetArr.length - 1
    }

    manualList.push({
      name: cleanName,
      price: unitPrice,
      qty,
      lp: String(targetArr[itemIdx].lp || itemIdx + 1),
      origIdx: itemIdx
    })
  })

  if (manualList.length > 0) {
    billingsStore.persistQuickCache?.()
  }
  return manualList
}

const buildSettlementPayload = (committedPdfUrl = '') => {
  const s = settlement.value
  const effectiveOrderId = s.mode === 'EKOEN'
    ? (s.offerNumber.trim() || form.value.manualOrderId.trim() || form.value.ekoId || form.value.orderId.trim())
    : (form.value.orderId.trim() || form.value.ekoId)

  const regNum = Number(s.region) || 2
  const regRates = getRatesForRegion(regNum)
  const syncedManual = syncManualRowsToLocalPricelist()

  const preparedServices = []
  ;(form.value.actionRows || []).forEach((a, idx) => {
    const qty = Math.max(1, Number(a.qty) || 1)
    const unitPrice = Number(a.itemPrice) || 0
    const cleanText = String(a.cleanText || a.displayText || '').trim()

    if (a.listKey === 'MANUAL') {
      if (!cleanText && unitPrice <= 0) return
      const mHit = syncedManual.find(m => m.name.toLowerCase() === cleanText.toLowerCase())
      const lp = mHit?.lp || ''
      const origIdx = mHit?.origIdx ?? idx
      preparedServices.push({
        isManual: true,
        plname: 'Dodatkowy',
        chkId: `mas_chk_Dodatkowy_${origIdx}`,
        lp,
        cleanName: cleanText || 'Usługa dodatkowa',
        name: lp ? `[${lp}] ${cleanText}` : (cleanText || 'Usługa dodatkowa'),
        unitPrice,
        qty,
        price: Math.round(unitPrice * qty * 100) / 100
      })
      return
    }

    if (!a.listKey || !a.itemNum) return
    const cleanPl = String(a.listKey).replace(/^cennik\s+/i, '').trim()
    const plItems = unifiedPriceLists.value[cleanPl] || []
    const itemHit = plItems.find(it => String(it.num) === String(a.itemNum))
    const origIdx = a.origIdx !== undefined ? a.origIdx : (itemHit ? itemHit.origIdx : -1)

    if (origIdx >= 0) {
      preparedServices.push({
        plname: cleanPl,
        chkId: `mas_chk_${cleanPl.replace(/[^a-zA-Z0-9]/g, '_')}_${origIdx}`,
        lp: String(a.itemNum),
        name: `[${a.itemNum}] ${cleanText}`,
        unitPrice,
        qty,
        price: Math.round(unitPrice * qty * 100) / 100
      })
      return
    }

    const shortPl = cleanPl.replace('Axon Easy', 'AXE').replace('Axon Side', 'AXS')
    preparedServices.push({
      plname: cleanPl || 'Dodatkowy',
      chkId: `mas_chk_CUSTOM_REP_${Date.now()}_${idx}`,
      lp: String(a.itemNum),
      name: `[${shortPl} #${a.itemNum}] ${cleanText}${qty > 1 ? ` (x${qty})` : ''}`,
      unitPrice,
      qty,
      price: Math.round(unitPrice * qty * 100) / 100
    })
  })

  return {
    settlementMode: s.mode,
    region: regNum,
    markAsFinalSettled: Boolean(s.markAsFinalSettled && canApproveBillingDirectly.value),
    internalTicketId: form.value.internalTicketId,
    ekoId: form.value.ekoId,
    orderId: effectiveOrderId,
    offerNumber: s.offerNumber.trim() || form.value.manualOrderId.trim(),
    client: (s.client || form.value.client || '').trim() || 'EKOEN',
    qpNumber: form.value.qpNumber.trim(),
    stationModel: form.value.stationModel.trim(),
    date: form.value.date,
    technician: form.value.technician,
    visitType: form.value.visitType,
    preparedServices,
    selectedActions: form.value.actionRows
      .filter(a => (a.listKey !== 'MANUAL' && a.itemNum) || (a.listKey === 'MANUAL' && (String(a.cleanText || a.displayText || '').trim() || Number(a.itemPrice) > 0)))
      .map(a => ({
        listKey: a.listKey,
        itemNum: a.itemNum,
        itemPrice: Number(a.itemPrice) || 0,
        qty: Math.max(1, Number(a.qty) || 1),
        cleanText: String(a.cleanText || a.displayText || '').trim()
      })),
    travelType: s.travelType,
    travelFlat: s.travelType === 'FIXED_EEP' ? regRates.travel_flat : (s.travelType === 'MANUAL' ? (Number(s.manualTravelEur) || 0) : 0),
    manualTravelEur: Number(s.manualTravelEur) || 0,
    travelKm: Number(s.travelKm) || 0,
    travelRate: Number(s.travelRate) || regRates.travel_rate,
    rbhHours: Number(s.rbhHours) || 0,
    rbhRate: Number(s.rbhRate) || regRates.rbg_rate,
    orderCostEur: Number(s.orderCostEur) || 0,
    stationStatus: s.stationStatus || (form.value.docType === 'PRZEGLAD' ? 'PRZEGLĄD' : (form.value.restored === 'NIE' ? 'NIE' : 'TAK')),
    statusRevisit: Boolean(s.statusRevisit),
    totalPln: Number(s.totalPln) || 0,
    internalCostPln: Number(s.internalCostPln) || 0,
    laborCostPln: Number(s.laborCostPln) || 0,
    invoiceIssued: s.invoiceIssued || 'NIE',
    route: s.route.trim(),
    km: Number(s.km) || 0,
    lodging: s.lodging || 'NIE',
    settlementComment: s.comment.trim() || form.value.comments.trim(),
    reportUrl: committedPdfUrl
  }
}

const handleStandaloneSaveSettlement = async () => {
  if (!form.value.technician) {
    validationBanner.value = 'Wybierz serwisanta realizującego przed zapisaniem rozliczenia.'
    return
  }
  settlementStatusMsg.value = ''
  const res = await store.saveReportSettlement(buildSettlementPayload(''))
  if (res && res.success) {
    settlementSavedDone.value = true
    settlementStatusOk.value = true
    settlementStatusMsg.value = `✓ ${res.message}`
    broadcastReportAndSettlementInstant({
      pdfUrl: '',
      settlementStatus: res.ticket_status,
      amountLabel: res.amountLabel
    })
    emit('saved', {
      settlementSaved: true,
      ticket_status: res.ticket_status,
      billing_state: res.billing_state,
      amountLabel: res.amountLabel,
      settlementMode: settlement.value.mode
    })
  } else {
    settlementStatusOk.value = false
    settlementStatusMsg.value = res?.message || 'Błąd zapisu rozliczenia.'
  }
}

const handleCommitAndSave = async () => {
  if (!validateForm()) return
  const payload = buildReportPayload()

  if (previewBase64.value) {
    payload.preGeneratedBase64 = previewBase64.value
  }

  const savedOrderRefs = [form.value.orderId, form.value.ekoId, form.value.manualOrderId, form.value.internalTicketId]
    .filter(Boolean)
    .map(r => String(r).replace(/^#/, '').toLowerCase())

  // 0 ms: natychmiastowa rejestracja raportu w tabeli i Teczce Sprawy, a zapis na Google Drive leci w kolejce FIFO
  const commitRes = await store.commitReportPdf(payload, {
    onCommittedInBackground: (driveRes) => {
      if (!driveRes?.pdfUrl) return
      ;[
        ticketsStore.tickets,
        ticketsStore.moduleMemory?.axon,
        ticketsStore.moduleMemory?.ekoen,
        ticketsStore.moduleMemory?.historia,
        scheduleStore.tickets
      ].forEach(arr => {
        if (!Array.isArray(arr)) return
        arr.forEach(item => {
          const hit = [item.id, item.ticket_code, item.ticket_number, item.ekoen_code, item.t_id, item.t_code]
            .filter(Boolean)
            .some(k => savedOrderRefs.includes(String(k).replace(/^#/, '').toLowerCase()))
          if (hit) {
            item.report_url = driveRes.pdfUrl
            if (driveRes.folderUrl) item.attachments_url = driveRes.folderUrl
          }
        })
      })
      ticketsStore.persistModuleCache?.(ticketsStore.activeModule, ticketsStore.tickets)
      ;(billingsStore.billings || []).forEach(b => {
        const hit = [b.id, b.ticket_id, b.ticket_code]
          .filter(Boolean)
          .some(k => savedOrderRefs.includes(String(k).replace(/^#/, '').toLowerCase()))
        if (hit) b.report_url = driveRes.pdfUrl
      })
    }
  })

  if (commitRes && commitRes.success) {
    persistDraftForSettlementModal(commitRes.pdfUrl || '')

    let settlementRes = null
    if (alsoSaveSettlementOnCommit.value && !settlementSavedDone.value) {
      settlementRes = await store.saveReportSettlement(buildSettlementPayload(commitRes.pdfUrl || ''))
      if (settlementRes?.success) settlementSavedDone.value = true
    }

    broadcastReportAndSettlementInstant({
      pdfUrl: commitRes.pdfUrl || '',
      settlementStatus: settlementRes?.ticket_status || '',
      amountLabel: settlementRes?.amountLabel || ''
    })

    emit('saved', {
      ...commitRes,
      docType: form.value.docType,
      settlementSaved: Boolean(settlementRes?.success),
      ticket_status: settlementRes?.ticket_status || '',
      billing_state: settlementRes?.billing_state || '',
      amountLabel: settlementRes?.amountLabel || ''
    })
    emit('close')
  } else {
    validationBanner.value = commitRes?.message || 'Nie udało się zapisać raportu w Teczce Sprawy.'
  }
}

const openMobilePreviewStep = () => {
  activeCreatorStep.value = 'PREVIEW'
  if (!previewBase64.value && !localPreviewHtmlDoc.value && !store.isGeneratingPreview && form.value.qpNumber.trim() && form.value.technician) {
    handleGeneratePreview()
  }
}

const onKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
  if (activePartUid.value || activeActionUid.value || showOrderSuggestions.value || showQpDropdown.value) {
    closeAllAutocompletes()
    return
  }
  emit('close')
}

const handleReportMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  if (activeCreatorStep.value !== 'REPORT') {
    activeCreatorStep.value = 'REPORT'
    return
  }
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('ekoen:mobile-back', handleReportMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('ekoen:mobile-back', handleReportMobileBack)
})
</script>

<style scoped>
.rgm-input:focus {
  border-color: var(--rgm-accent);
}
.rgm-dropzone:hover {
  border-color: var(--rgm-accent);
  background-color: var(--rgm-accent-soft);
}
.report-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.report-scrollbar::-webkit-scrollbar-track { background: transparent; }
.report-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.report-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--rgm-accent); }
</style>