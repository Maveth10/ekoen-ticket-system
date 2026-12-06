<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="emit('close')"
      class="fixed inset-0 z-[36400] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-2 md:p-4 font-sans animate-fadeIn"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full h-[96dvh] sm:h-full max-w-[1660px] max-h-[96dvh] sm:max-h-[96vh] flex flex-col overflow-hidden transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK STUDIA ANALITYKI (STANDARD EKOEN LIGHT / DARK)      -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                  Studio Raportu BI
                </h3>
                <span
                  class="px-2 py-0.5 rounded-lg text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider border truncate max-w-[180px]"
                  :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  {{ liveEval.schema.label.split('(')[0].trim() }}
                </span>
              </div>
              <p class="text-[10.5px] sm:text-[11px] text-slate-400 font-semibold truncate mt-0.5">
                Rekordy: <span class="font-mono font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ liveEval.totals.rowCount }}</span>
                • Grupy: <span class="font-mono font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ liveEval.series.length }}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="emit('close')"
            class="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- PRZEŁĄCZNIK KONFIGURACJA / PODGLĄD NA TELEFONACH I TABLETACH (< 1024px) -->
        <div
          class="lg:hidden px-3.5 py-2 border-b shrink-0"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div
            class="grid grid-cols-2 p-1 rounded-xl border gap-1"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="mobileStudioTab = 'CONFIG'"
              class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="mobileStudioTab === 'CONFIG'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              1. Konfiguracja
            </button>
            <button
              type="button"
              @click="mobileStudioTab = 'PREVIEW'"
              class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 truncate"
              :class="mobileStudioTab === 'PREVIEW'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              <span class="truncate">2. Podgląd</span>
              <span
                class="px-1.5 py-0.2 rounded-full text-[9.5px] font-mono text-white shrink-0"
                :style="{ backgroundColor: activeAccentHex }"
              >
                {{ liveEval.totals.rowCount }}
              </span>
            </button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- GŁÓWNY OBSZAR ROBOCZY: LEWA KONFIGURACJA (5) + PODGLĄD (7)   -->
        <!-- ============================================================ -->
        <div class="flex-1 flex flex-col lg:grid lg:grid-cols-12 gap-4 p-3 sm:p-4 overflow-hidden min-h-0">

          <!-- LEWA STRONA: 4 ZAKŁADKI KONFIGURACJI -->
          <div
            class="lg:col-span-5 flex-1 lg:flex-initial flex-col rounded-2xl border shadow-2xs overflow-hidden min-h-0"
            :class="[
              mobileStudioTab !== 'CONFIG' ? 'hidden lg:flex' : 'flex',
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            ]"
          >
            <!-- Lekki segmentowy pasek zakładek -->
            <div
              class="grid grid-cols-4 gap-1 p-1.5 border-b shrink-0"
              :class="isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100 border-slate-200/80'"
            >
              <button
                v-for="tb in STUDIO_TABS"
                :key="tb.id"
                type="button"
                @click="activeStudioTab = tb.id"
                class="py-2 px-2 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer text-center"
                :class="activeStudioTab === tb.id
                  ? (isDark ? 'bg-slate-800 shadow-xs' : 'bg-white shadow-xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800')"
                :style="activeStudioTab === tb.id ? { color: activeAccentHex } : {}"
              >
                {{ tb.label }}
              </button>
            </div>

            <div class="flex-1 overflow-y-auto modal-scrollbar p-4 space-y-4 text-xs">

              <!-- ZAKŁADKA 1: DANE, WYMIARY I OKRES -->
              <template v-if="activeStudioTab === 'DATA'">
                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">
                    1. Tabela / Moduł źródłowy
                  </label>
                  <select
                    :value="draft.dataset"
                    @change="onDraftDatasetChange($event.target.value)"
                    class="amm-input w-full h-10 px-3 rounded-xl border font-extrabold focus:outline-none cursor-pointer"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  >
                    <option v-for="ds in datasetList" :key="ds.id" :value="ds.id">{{ ds.label }}</option>
                  </select>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">2. Grupuj według (Oś główna X)</label>
                    <select
                      v-model="draft.groupBy"
                      class="amm-input w-full h-9 px-3 rounded-xl border font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option v-for="dim in liveEval.schema.dimensions" :key="dim.key" :value="dim.key">{{ dim.label }}</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-sky-500 mb-1">3. Podgrupa 2D / Seria (Opcjonalnie)</label>
                    <select
                      v-model="draft.subGroupBy"
                      class="amm-input w-full h-9 px-3 rounded-xl border font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-sky-500/10 border-sky-500/30 text-slate-100' : 'bg-sky-50/40 border-sky-200 text-slate-800'"
                    >
                      <option value="">-- Brak podziału 2D --</option>
                      <option v-for="dim in subDimensionOptions" :key="dim.key" :value="dim.key">{{ dim.label }}</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">4. Główna metryka (Wartość Y1)</label>
                    <select
                      v-model="draft.metricKey"
                      class="amm-input w-full h-9 px-3 rounded-xl border font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option v-for="m in liveEval.schema.metrics" :key="m.key" :value="m.key">{{ m.label }}</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-amber-500 mb-1">5. Druga metryka (Oś Y2 / Combo)</label>
                    <select
                      v-model="draft.secondaryMetricKey"
                      class="amm-input w-full h-9 px-3 rounded-xl border font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-slate-100' : 'bg-amber-50/40 border-amber-200 text-slate-800'"
                    >
                      <option value="">-- Brak drugiej metryki --</option>
                      <option v-for="m in liveEval.schema.metrics" :key="'sec_' + m.key" :value="m.key">{{ m.label }}</option>
                    </select>
                  </div>
                </div>

                <!-- Dynamiczny okres czasu -->
                <div
                  v-if="liveEval.schema.dateField"
                  class="p-3.5 rounded-2xl border space-y-2.5"
                  :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'"
                >
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">6. Zakres czasu (Dynamiczny lub stały)</label>
                  <select
                    v-model="draft.dynamicPeriod"
                    class="amm-input w-full h-9 px-3 rounded-xl border font-extrabold focus:outline-none cursor-pointer"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  >
                    <option v-for="dp in DYNAMIC_PERIODS" :key="dp.id" :value="dp.id">{{ dp.label }}</option>
                  </select>

                  <div v-if="draft.dynamicPeriod === 'CUSTOM'" class="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span class="block text-[9.5px] font-bold text-slate-400 mb-0.5">Data od:</span>
                      <input
                        v-model="draft.dateFrom"
                        type="date"
                        class="amm-input w-full h-8 px-2.5 rounded-lg border font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9.5px] font-bold text-slate-400 mb-0.5">Data do:</span>
                      <input
                        v-model="draft.dateTo"
                        type="date"
                        class="amm-input w-full h-8 px-2.5 rounded-lg border font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                  </div>
                  <div v-else-if="liveEval.dateBounds.from || liveEval.dateBounds.to" class="text-[10.5px] font-mono font-bold" :style="{ color: activeAccentHex }">
                    Aktywne okno: {{ liveEval.dateBounds.from }} → {{ liveEval.dateBounds.to }}
                  </div>
                </div>
              </template>

              <!-- ZAKŁADKA 2: WIZUALIZACJA I STYL WYKRESU -->
              <template v-else-if="activeStudioTab === 'CHART'">
                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Wybierz typ wykresu (12 wizualizacji)</label>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      v-for="ct in CHART_TYPES_META"
                      :key="ct.id"
                      type="button"
                      @click="draft.chartType = ct.id"
                      class="p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer"
                      :style="draft.chartType === ct.id ? { borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}14` } : {}"
                      :class="draft.chartType === ct.id ? '' : (isDark ? 'border-slate-800 bg-slate-950/60 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300')"
                    >
                      <div class="font-black text-[11px]" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ ct.label }}</div>
                      <div class="text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5">{{ ct.desc }}</div>
                    </button>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Paleta kolorystyczna</label>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      v-for="(th, thKey) in COLOR_THEMES"
                      :key="thKey"
                      type="button"
                      @click="draft.colorTheme = thKey"
                      class="p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-all"
                      :style="draft.colorTheme === thKey ? { borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}12` } : {}"
                      :class="draft.colorTheme === thKey ? 'font-black' : (isDark ? 'border-slate-800 bg-slate-950/60 font-semibold text-slate-300' : 'border-slate-200 bg-white font-semibold text-slate-600')"
                    >
                      <span class="text-[10.5px] truncate">{{ th.label }}</span>
                      <div class="flex items-center -space-x-1 shrink-0">
                        <span v-for="c in th.colors.slice(0, 4)" :key="c" class="w-3 h-3 rounded-full border border-white/80" :style="{ backgroundColor: c }"></span>
                      </div>
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Sortowanie osi</label>
                    <select
                      v-model="draft.sortBy"
                      class="amm-input w-full h-9 px-2.5 rounded-xl border font-bold cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="VAL_DESC">Wartość malejąco</option>
                      <option value="VAL_ASC">Wartość rosnąco</option>
                      <option value="KEY_ASC">Chronologicznie / A–Z</option>
                      <option value="KEY_DESC">Odwrotnie Z–A</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Limit pozycji (Top N)</label>
                    <select
                      v-model.number="draft.limit"
                      class="amm-input w-full h-9 px-2.5 rounded-xl border font-bold cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option :value="5">Top 5</option>
                      <option :value="10">Top 10</option>
                      <option :value="15">Top 15</option>
                      <option :value="24">Top 24 (2 lata mies.)</option>
                      <option :value="50">Top 50</option>
                      <option :value="999">Wszystkie bez limitu</option>
                    </select>
                  </div>
                </div>

                <!-- Linia celu / budżetu -->
                <div
                  class="grid grid-cols-2 gap-3 p-3 rounded-xl border"
                  :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'"
                >
                  <div>
                    <label class="block text-[9.5px] font-black uppercase text-rose-500 mb-1">Linia celu / budżetu (opcjonalnie)</label>
                    <input
                      v-model.number="draft.targetLine"
                      type="number"
                      step="any"
                      placeholder="np. 50000"
                      class="amm-input w-full h-8 px-2.5 rounded-lg border font-mono font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Etykieta linii celu</label>
                    <input
                      v-model="draft.targetLabel"
                      type="text"
                      placeholder="np. Plan miesięczny"
                      class="amm-input w-full h-8 px-2.5 rounded-lg border font-bold focus:outline-none"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                </div>

                <!-- Przełączniki opcji wykresu -->
                <div class="grid grid-cols-2 gap-2.5 pt-1">
                  <label
                    class="flex items-center gap-2 p-2.5 rounded-xl border font-bold cursor-pointer select-none"
                    :class="isDark ? 'border-slate-800 bg-slate-950/50 text-slate-200' : 'border-slate-200 bg-slate-50/60 text-slate-700'"
                  >
                    <input type="checkbox" v-model="draft.cumulative" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>Wartości narastająco</span>
                  </label>
                  <label
                    class="flex items-center gap-2 p-2.5 rounded-xl border font-bold cursor-pointer select-none"
                    :class="isDark ? 'border-slate-800 bg-slate-950/50 text-slate-200' : 'border-slate-200 bg-slate-50/60 text-slate-700'"
                  >
                    <input type="checkbox" v-model="draft.showDataLabels" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>Liczby nad wykresem</span>
                  </label>
                  <label
                    class="flex items-center gap-2 p-2.5 rounded-xl border font-bold cursor-pointer select-none"
                    :class="isDark ? 'border-slate-800 bg-slate-950/50 text-slate-200' : 'border-slate-200 bg-slate-50/60 text-slate-700'"
                  >
                    <input type="checkbox" v-model="draft.groupOthers" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>Grupuj resztę w „Pozostałe”</span>
                  </label>
                  <label
                    class="flex items-center gap-2 p-2.5 rounded-xl border font-bold cursor-pointer select-none"
                    :class="isDark ? 'border-slate-800 bg-slate-950/50 text-slate-200' : 'border-slate-200 bg-slate-50/60 text-slate-700'"
                  >
                    <input type="checkbox" v-model="draft.showGrid" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>Linie siatki tła</span>
                  </label>
                </div>
              </template>

              <!-- ZAKŁADKA 3: FILTRY WARUNKOWE -->
              <template v-else-if="activeStudioTab === 'FILTERS'">
                <div class="flex items-center justify-between gap-2 pb-2 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[10px] font-black uppercase text-slate-400">Łącznik reguł:</span>
                    <button
                      type="button"
                      @click="draft.filterLogic = 'AND'"
                      class="px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors"
                      :style="draft.filterLogic !== 'OR' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                      :class="draft.filterLogic !== 'OR' ? '' : (isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500')"
                    >WSZYSTKIE (ORAZ)</button>
                    <button
                      type="button"
                      @click="draft.filterLogic = 'OR'"
                      class="px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer transition-colors"
                      :style="draft.filterLogic === 'OR' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                      :class="draft.filterLogic === 'OR' ? '' : (isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-100 text-slate-500')"
                    >DOWOLNY (LUB)</button>
                  </div>

                  <button
                    type="button"
                    @click="addDraftFilter"
                    class="px-3 py-1.5 rounded-xl text-white text-[10px] font-black uppercase cursor-pointer hover:brightness-95"
                    :style="{ backgroundColor: activeAccentHex }"
                  >
                    + Dodaj warunek
                  </button>
                </div>

                <div v-if="draft.filters.length === 0" class="py-10 text-center text-slate-400 font-semibold">
                  Brak nałożonych filtrów — analizowane są wszystkie rekordy z wybranego okresu ({{ liveEval.totals.rowCount }}).
                </div>

                <div v-else class="space-y-2.5">
                  <div
                    v-for="(flt, fIdx) in draft.filters"
                    :key="flt.id"
                    class="p-3 rounded-xl border space-y-2"
                    :class="isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-200 bg-slate-50/70'"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <select
                        v-model="flt.field"
                        class="amm-input flex-1 h-8 px-2.5 rounded-lg border font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      >
                        <option v-for="col in liveEval.schema.columns" :key="col.key" :value="col.key">{{ col.label }}</option>
                      </select>
                      <button type="button" @click="draft.filters.splice(fIdx, 1)" class="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-500/10 font-black cursor-pointer">✕</button>
                    </div>

                    <div class="grid grid-cols-12 gap-2">
                      <select
                        v-model="flt.op"
                        class="amm-input col-span-5 h-8 px-2 rounded-lg border font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      >
                        <option value="eq">równa się (=)</option>
                        <option value="neq">różne od (≠)</option>
                        <option value="contains">zawiera</option>
                        <option value="not_contains">nie zawiera</option>
                        <option value="gt">większe (&gt;)</option>
                        <option value="gte">większe/równe (≥)</option>
                        <option value="lt">mniejsze (&lt;)</option>
                        <option value="not_empty">nie jest puste</option>
                        <option value="empty">jest puste</option>
                      </select>

                      <input
                        v-if="flt.op !== 'empty' && flt.op !== 'not_empty'"
                        v-model="flt.value"
                        :list="'studio_dl_' + fIdx"
                        type="text"
                        placeholder="Wybierz z listy lub wpisz..."
                        class="amm-input col-span-7 h-8 px-2.5 rounded-lg border font-bold focus:outline-none"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                      <datalist :id="'studio_dl_' + fIdx">
                        <option v-for="vOpt in getFieldSuggestions(flt.field)" :key="vOpt" :value="vOpt"></option>
                      </datalist>
                    </div>
                  </div>
                </div>
              </template>

              <!-- ZAKŁADKA 4: KOLUMNY TABELI I EKSPORT BEZPOŚREDNI -->
              <template v-else-if="activeStudioTab === 'EXPORT'">
                <div
                  class="p-3.5 rounded-2xl border space-y-2.5"
                  :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}35` }"
                >
                  <div class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                    Szybki eksport wypracowanego widoku
                  </div>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      @click="store.exportEvaluationToCsv(liveEval, 'DETAILS', effectiveModelTitle)"
                      class="py-2 px-3 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                      :class="isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'"
                    >
                      CSV Szczegóły (Excel)
                    </button>
                    <button
                      type="button"
                      @click="store.exportEvaluationToCsv(liveEval, 'SUMMARY', effectiveModelTitle)"
                      class="py-2 px-3 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                      :class="isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'"
                    >
                      CSV Podsumowanie Grup
                    </button>
                    <button
                      type="button"
                      @click="handleCopyClipboard"
                      class="py-2 px-3 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                      :class="isDark ? 'bg-slate-900 border-slate-700 hover:bg-slate-800 text-slate-200' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-700'"
                    >
                      {{ copyFlash ? '✓ Skopiowano do Excela!' : 'Kopiuj do schowka (Ctrl+V)' }}
                    </button>
                    <button
                      type="button"
                      :disabled="store.isExportingSheet"
                      @click="handleExportGoogleSheetFromModal"
                      class="py-2 px-3 rounded-xl text-white text-[10.5px] font-black uppercase cursor-pointer disabled:opacity-50 hover:brightness-95 transition-all"
                      :style="{ backgroundColor: activeAccentHex }"
                    >
                      {{ store.isExportingSheet ? 'Tworzenie...' : 'Utwórz Arkusz Google ↗' }}
                    </button>
                  </div>
                </div>

                <!-- Zarządzanie widocznością i kolejnością kolumn -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Kolejność i wybór kolumn raportu</span>
                    <button type="button" @click="selectAllColumns" class="text-[10px] font-black cursor-pointer" :style="{ color: activeAccentHex }">
                      Zaznacz wszystkie
                    </button>
                  </div>

                  <div class="space-y-1">
                    <div
                      v-for="(col, cIdx) in orderedSchemaColumns"
                      :key="col.key"
                      class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 transition-colors"
                      :style="isColChecked(col.key) ? { borderColor: `${activeAccentHex}45`, backgroundColor: `${activeAccentHex}10` } : {}"
                      :class="isColChecked(col.key) ? '' : (isDark ? 'border-slate-800 bg-slate-950/40 opacity-55' : 'border-slate-200 bg-slate-50/50 opacity-60')"
                    >
                      <label class="flex items-center gap-2.5 font-bold cursor-pointer flex-1" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                        <input type="checkbox" :checked="isColChecked(col.key)" @change="toggleDraftCol(col.key)" class="rounded" :style="{ accentColor: activeAccentHex }" />
                        <span>{{ col.label }}</span>
                      </label>
                      <div v-if="isColChecked(col.key)" class="flex items-center gap-1">
                        <button
                          type="button"
                          @click="moveDraftCol(col.key, -1)"
                          :disabled="cIdx === 0"
                          class="w-6 h-6 rounded border text-[10px] font-black disabled:opacity-30 cursor-pointer"
                          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                        >↑</button>
                        <button
                          type="button"
                          @click="moveDraftCol(col.key, 1)"
                          class="w-6 h-6 rounded border text-[10px] font-black cursor-pointer"
                          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                        >↓</button>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

            </div>
          </div>

          <!-- PRAWA STRONA: PODGLĄD FINALNY 1:1 (KPI + WYKRES + TABELA) -->
          <div
            class="lg:col-span-7 flex-1 lg:flex-initial flex-col gap-3 overflow-y-auto modal-scrollbar pr-0.5 sm:pr-1 min-h-0"
            :class="mobileStudioTab !== 'PREVIEW' ? 'hidden lg:flex' : 'flex'"
          >

            <!-- Mini KPI Podglądu -->
            <div class="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
              <div
                class="rounded-2xl border p-3.5 shadow-2xs"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="text-[9.5px] font-black uppercase truncate" :style="{ color: activeAccentHex }">{{ liveEval.primaryMetricDef?.label }}</div>
                <div class="text-lg font-black font-mono mt-0.5 truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
                  {{ formatMetric(liveEval.totals.primaryTotal, liveEval.primaryMetricDef?.unit) }}
                </div>
              </div>
              <div
                class="rounded-2xl border p-3.5 shadow-2xs"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="text-[9.5px] font-black uppercase text-slate-400">Pasujące rekordy / Grupy</div>
                <div class="text-lg font-black font-mono text-sky-500 mt-0.5">
                  {{ liveEval.totals.rowCount }} <span class="text-xs text-slate-400 font-bold">/ {{ liveEval.series.length }} gr.</span>
                </div>
              </div>
              <div
                class="rounded-2xl border p-3.5 shadow-2xs"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="text-[9.5px] font-black uppercase text-slate-400 truncate">
                  {{ liveEval.secondaryMetricDef ? liveEval.secondaryMetricDef.label : 'Średnia na grupę' }}
                </div>
                <div class="text-lg font-black font-mono text-amber-500 mt-0.5 truncate">
                  <template v-if="liveEval.secondaryMetricDef">
                    {{ formatMetric(liveEval.totals.secondaryTotal, liveEval.secondaryMetricDef.unit) }}
                  </template>
                  <template v-else>
                    {{ formatMetric(liveEval.series.length ? (liveEval.totals.primaryTotal / liveEval.series.length) : 0, liveEval.primaryMetricDef?.unit) }}
                  </template>
                </div>
              </div>
            </div>

            <!-- Karta Podglądu Wykresu Finalnego -->
            <div
              class="rounded-2xl border p-4 shadow-2xs"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between border-b pb-2.5 mb-2 gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <div class="min-w-0 flex items-center gap-2">
                  <span
                    class="px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest shrink-0"
                    :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }"
                  >
                    Podgląd na żywo
                  </span>
                  <span class="text-xs font-black truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ effectiveModelTitle }}
                  </span>
                </div>
                <span
                  v-if="previewDrill.group"
                  @click="previewDrill = { group: '', subGroup: '' }"
                  class="px-2.5 py-0.5 rounded-lg text-white text-[10px] font-black cursor-pointer shrink-0"
                  :style="{ backgroundColor: activeAccentHex }"
                >
                  Filtr: {{ previewDrill.group }} ✕
                </span>
              </div>

              <AnalyticsChart
                :series="liveEval.series"
                :subSeriesKeys="liveEval.subSeriesKeys"
                :chartType="draft.chartType"
                :colorTheme="draft.colorTheme"
                :unit="liveEval.primaryMetricDef?.unit || ''"
                :secondaryUnit="liveEval.secondaryMetricDef?.unit || ''"
                :primaryLabel="liveEval.primaryMetricDef?.label || ''"
                :secondaryLabel="liveEval.secondaryMetricDef?.label || ''"
                :targetLine="draft.targetLine"
                :targetLabel="draft.targetLabel"
                :showDataLabels="draft.showDataLabels"
                :showGrid="draft.showGrid"
                :selectedGroup="previewDrill.group"
                :selectedSubGroup="previewDrill.subGroup"
                @select-group="onPreviewSelectGroup"
              />
            </div>

            <!-- Podgląd Tabeli 1:1 (Z formatowaniem kwot i pigułek jak na głównym ekranie) -->
            <div
              class="rounded-2xl border shadow-2xs overflow-hidden flex flex-col flex-1 min-h-[210px]"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div
                class="px-4 py-2.5 border-b flex items-center justify-between"
                :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200/80'"
              >
                <div
                  class="flex items-center gap-1 p-0.5 rounded-xl border"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/60 border-slate-200'"
                >
                  <button
                    type="button"
                    @click="previewTableMode = 'SUMMARY'"
                    class="px-3 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer transition-all"
                    :class="previewTableMode === 'SUMMARY'
                      ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-800 shadow-2xs')
                      : 'text-slate-500'"
                  >
                    Tabela grup ({{ liveEval.series.length }})
                  </button>
                  <button
                    type="button"
                    @click="previewTableMode = 'DETAILS'"
                    class="px-3 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer transition-all"
                    :class="previewTableMode === 'DETAILS'
                      ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-800 shadow-2xs')
                      : 'text-slate-500'"
                  >
                    Podgląd rekordów ({{ previewDetailRows.length }})
                  </button>
                </div>
              </div>

              <div class="flex-1 overflow-auto modal-scrollbar max-h-60">
                <table v-if="previewTableMode === 'SUMMARY'" class="w-full text-left border-collapse text-xs">
                  <thead
                    class="sticky top-0 border-b text-[9.5px] font-black uppercase text-slate-400"
                    :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'"
                  >
                    <tr>
                      <th class="py-2 px-4">Grupa</th>
                      <th class="py-2 px-3 text-right">{{ liveEval.primaryMetricDef?.label }}</th>
                      <th v-if="liveEval.secondaryMetricDef" class="py-2 px-3 text-right">{{ liveEval.secondaryMetricDef.label }}</th>
                      <th class="py-2 px-3 text-right">Rekordy</th>
                      <th class="py-2 px-4 text-right">Udział</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                    <tr
                      v-for="s in liveEval.series"
                      :key="s.label"
                      @click="onPreviewSelectGroup({ group: s.label, subGroup: '' })"
                      class="cursor-pointer transition-colors"
                      :class="isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'"
                    >
                      <td class="py-2 px-4 font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-800'">{{ s.label }}</td>
                      <td class="py-2 px-3 text-right font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-900'">
                        {{ formatMetric(s.value, liveEval.primaryMetricDef?.unit) }}
                      </td>
                      <td v-if="liveEval.secondaryMetricDef" class="py-2 px-3 text-right font-mono font-bold text-slate-500">
                        {{ formatMetric(s.secondaryValue, liveEval.secondaryMetricDef.unit) }}
                      </td>
                      <td class="py-2 px-3 text-right font-mono text-slate-400">{{ s.count }}</td>
                      <td class="py-2 px-4 text-right font-mono font-bold" :style="{ color: activeAccentHex }">{{ s.sharePct }}%</td>
                    </tr>
                  </tbody>
                </table>

                <table v-else class="w-full text-left border-collapse text-xs">
                  <thead
                    class="sticky top-0 border-b text-[9.5px] font-black uppercase text-slate-400"
                    :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'"
                  >
                    <tr>
                      <th
                        v-for="col in liveEval.tableColumns"
                        :key="col.key"
                        class="py-2 px-3 whitespace-nowrap"
                        :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right' : ''"
                      >
                        {{ col.label }}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                    <tr
                      v-for="(r, idx) in previewDetailRows.slice(0, 35)"
                      :key="idx"
                      :class="isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'"
                    >
                      <td
                        v-for="col in liveEval.tableColumns"
                        :key="col.key"
                        class="py-1.5 px-3 whitespace-nowrap align-middle"
                        :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right font-mono' : ''"
                      >
                        <template v-if="col.type === 'money_eur'">
                          <span class="font-black" :class="isDark ? 'text-emerald-300' : 'text-slate-800'">{{ Number(r[col.key] || 0).toFixed(2) }} €</span>
                        </template>
                        <template v-else-if="col.type === 'money_pln'">
                          <span class="font-black" :class="Number(r[col.key] || 0) < 0 ? 'text-rose-500' : (isDark ? 'text-slate-100' : 'text-slate-800')">
                            {{ Number(r[col.key] || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł
                          </span>
                        </template>
                        <template v-else-if="col.type === 'code'">
                          <span class="font-mono font-black" :class="isDark ? 'text-slate-200' : 'text-slate-800'">{{ r[col.key] || '-' }}</span>
                        </template>
                        <template v-else-if="col.type === 'link'">
                          <a v-if="r[col.key]" :href="r[col.key]" target="_blank" rel="noopener noreferrer" class="text-[10px] font-black text-rose-500 underline">PDF ↗</a>
                          <span v-else class="text-slate-400">-</span>
                        </template>
                        <template v-else>
                          <span class="font-semibold block max-w-[220px] truncate" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                            {{ r[col.key] ?? '-' }}
                          </span>
                        </template>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>

        <!-- ============================================================ -->
        <!-- STOPKA ZAPISU Z AUTO-NAZWĄ I KOLEJKOWANIEM 0 ms              -->
        <!-- ============================================================ -->
        <div
          class="px-3.5 sm:px-6 py-3 sm:py-3.5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-center gap-2 flex-wrap flex-1 min-w-0">
            <div class="relative flex items-center flex-1 sm:flex-initial min-w-[180px] sm:w-80">
              <input
                v-model="modelForm.name"
                type="text"
                :placeholder="`Auto-nazwa: ${suggestedModelName}`"
                class="amm-input h-9 sm:h-10 w-full pl-3 pr-14 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-300 text-slate-800'"
              />
              <button
                v-if="!modelForm.name.trim()"
                type="button"
                @click="modelForm.name = suggestedModelName"
                class="absolute right-1.5 px-2 py-1 rounded-lg text-[9.5px] font-black uppercase cursor-pointer"
                :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }"
                title="Wstaw proponowaną nazwę modelu"
              >
                Użyj
              </button>
            </div>

            <select
              v-model="modelForm.category"
              class="amm-input h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl border text-xs font-extrabold focus:outline-none cursor-pointer max-w-[165px] sm:max-w-none truncate"
              :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            >
              <option v-for="cat in CATEGORY_TABS" :key="cat.id" :value="cat.id">{{ cat.label }}</option>
            </select>
          </div>

          <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
            <button
              v-if="editingExistingCustomId"
              type="button"
              @click="showDeleteConfirm = true"
              class="h-9 sm:h-10 px-3 sm:px-4 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-[11px] sm:text-xs font-black uppercase cursor-pointer transition-colors"
            >
              Usuń
            </button>

            <button
              type="button"
              @click="handleApplyWithoutSaving"
              class="h-9 sm:h-10 px-3 sm:px-4 rounded-xl border text-[11px] sm:text-xs font-extrabold cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200' : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'"
              title="Pokaż ten wykres i raport na głównym ekranie bez zapisywania na stałe"
            >
              Zastosuj
            </button>

            <button
              v-if="editingExistingCustomId"
              type="button"
              @click="handleSaveModel(false)"
              class="h-9 sm:h-10 px-3 sm:px-4 rounded-xl border-2 text-[11px] sm:text-xs font-black uppercase cursor-pointer transition-all"
              :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
            >
              Kopia
            </button>

            <button
              type="button"
              @click="handleSaveModel(true)"
              class="flex-1 sm:flex-initial h-9 sm:h-10 px-4 sm:px-6 rounded-xl text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-md cursor-pointer hover:brightness-95 transition-all whitespace-nowrap"
              :style="{ backgroundColor: activeAccentHex }"
            >
              {{ editingExistingCustomId ? 'Zapisz zmiany' : '★ Zapisz model' }}
            </button>
          </div>
        </div>

      </div>

      <!-- Modal potwierdzenia usunięcia własnego modelu raportu -->
      <ConfirmModal
        :show="showDeleteConfirm"
        :message="`Czy na pewno chcesz trwale usunąć zapisany model raportu „${editingModel?.name || ''}”?`"
        @cancel="showDeleteConfirm = false"
        @confirm="confirmDeleteExisting"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  useAnalyticsStore,
  DATASET_SCHEMAS,
  CHART_TYPES_META,
  COLOR_THEMES,
  DYNAMIC_PERIODS,
  CATEGORY_TABS
} from '../stores/useAnalyticsStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { enqueueSyncTask, useModalIntelligence } from '../composables/useModalIntelligence'
import AnalyticsChart from '../panels/analytics/AnalyticsChart.vue'
import ConfirmModal from '../common/ConfirmModal.vue'

const STUDIO_TABS = [
  { id: 'DATA', label: '1. Dane i Osie' },
  { id: 'CHART', label: '2. Wykres i Styl' },
  { id: 'FILTERS', label: '3. Filtry' },
  { id: 'EXPORT', label: '4. Kolumny / Eksport' }
]

const props = defineProps({
  show: { type: Boolean, default: false },
  initialConfig: { type: Object, default: null },
  editingModel: { type: Object, default: null }
})

const emit = defineEmits(['close', 'saved', 'applied'])

const store = useAnalyticsStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const { chargerModelSuggestions, unifiedClients } = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--amm-accent': activeAccentHex.value }))

const datasetList = Object.values(DATASET_SCHEMAS)

const mobileStudioTab = ref('CONFIG')
const activeStudioTab = ref('DATA')
const previewTableMode = ref('SUMMARY')
const previewDrill = ref({ group: '', subGroup: '' })
const copyFlash = ref(false)
const showDeleteConfirm = ref(false)

const draft = ref({
  dataset: 'BILLINGS',
  chartType: 'BAR',
  colorTheme: 'EKOEN',
  groupBy: 'month',
  subGroupBy: '',
  metricKey: 'total_revenue_pln',
  secondaryMetricKey: 'count',
  dynamicPeriod: 'ALL',
  dateFrom: '',
  dateTo: '',
  filterLogic: 'AND',
  filters: [],
  sortBy: 'VAL_DESC',
  limit: 15,
  groupOthers: true,
  cumulative: false,
  showDataLabels: true,
  showGrid: true,
  targetLine: null,
  targetLabel: '',
  visibleColumns: []
})

const modelForm = ref({
  name: '',
  category: 'MOJE RAPORTY'
})

const editingExistingCustomId = computed(() =>
  props.editingModel && !props.editingModel.isBuiltIn ? props.editingModel.id : ''
)

watch(() => props.show, (isOpen) => {
  if (!isOpen) return
  mobileStudioTab.value = 'CONFIG'
  activeStudioTab.value = 'DATA'
  previewDrill.value = { group: '', subGroup: '' }
  showDeleteConfirm.value = false

  const srcCfg = props.editingModel?.config || props.initialConfig || store.activeConfig
  const copy = JSON.parse(JSON.stringify(srcCfg))
  const schema = DATASET_SCHEMAS[copy.dataset] || DATASET_SCHEMAS.BILLINGS
  if (!Array.isArray(copy.visibleColumns) || copy.visibleColumns.length === 0) {
    copy.visibleColumns = schema.columns.map(c => c.key)
  }
  draft.value = { ...draft.value, ...copy }

  if (props.editingModel && !props.editingModel.isBuiltIn) {
    modelForm.value = {
      name: props.editingModel.name,
      category: props.editingModel.category || 'MOJE RAPORTY'
    }
  } else {
    modelForm.value = {
      name: '',
      category: store.activeCategory && store.activeCategory !== 'KSIĘGOWOŚĆ' ? store.activeCategory : 'MOJE RAPORTY'
    }
  }
})

const liveEval = computed(() => store.evaluateConfig(draft.value, ''))

// Automatyczna propozycja czytelnej nazwy modelu na bazie wybranych parametrów
const suggestedModelName = computed(() => {
  const mLabel = liveEval.value.primaryMetricDef?.label?.split('(')[0]?.trim() || 'Analiza'
  const dimObj = (liveEval.value.schema.dimensions || []).find(d => d.key === draft.value.groupBy)
  const dLabel = dimObj ? dimObj.label.toLowerCase() : draft.value.groupBy
  return `${mLabel} — wg: ${dLabel}`.slice(0, 60)
})

const effectiveModelTitle = computed(() =>
  modelForm.value.name.trim() || suggestedModelName.value
)

const subDimensionOptions = computed(() =>
  (liveEval.value.schema.dimensions || []).filter(d => d.key !== draft.value.groupBy)
)

const previewDetailRows = computed(() => {
  let rows = liveEval.value.filteredRows
  if (previewDrill.value.group && !previewDrill.value.group.startsWith('Pozostałe (')) {
    const gKey = draft.value.groupBy
    rows = rows.filter(r => (String(r[gKey] ?? '').trim() || 'Brak / Nieokreślone') === previewDrill.value.group)
  }
  if (previewDrill.value.subGroup && liveEval.value.subKeyField) {
    const sKey = liveEval.value.subKeyField
    rows = rows.filter(r => (String(r[sKey] ?? '').trim() || 'Brak') === previewDrill.value.subGroup)
  }
  return rows
})

const onDraftDatasetChange = (newDs) => {
  const schema = DATASET_SCHEMAS[newDs]
  if (!schema) return
  draft.value.dataset = newDs
  draft.value.groupBy = schema.dimensions[0]?.key || ''
  draft.value.subGroupBy = ''
  draft.value.metricKey = schema.metrics[0]?.key || 'count'
  draft.value.secondaryMetricKey = schema.metrics[1]?.key || ''
  draft.value.filters = []
  draft.value.visibleColumns = schema.columns.map(c => c.key)
  previewDrill.value = { group: '', subGroup: '' }
}

const addDraftFilter = () => {
  const firstCol = liveEval.value.schema.columns[0]?.key || ''
  draft.value.filters.push({
    id: `sf_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    field: firstCol,
    op: 'eq',
    value: ''
  })
}

const getFieldSuggestions = (fieldKey) => {
  if (!fieldKey) return []
  const set = new Set()
  const rows = store.enrichedDatasets[draft.value.dataset] || []
  for (let i = 0; i < rows.length; i++) {
    const v = String(rows[i][fieldKey] ?? '').trim()
    if (v && v !== '-') set.add(v)
    if (set.size >= 50) break
  }

  // Dodatkowe podpowiedzi słownikowe (modele Ekoenergetyka / klienci), gdy zbiór jest jeszcze mały
  if (fieldKey.includes('model')) {
    chargerModelSuggestions.value.forEach(m => set.add(m))
  } else if (fieldKey === 'client') {
    unifiedClients.value.list.slice(0, 20).forEach(c => set.add(c.name))
  }

  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'))
}

const orderedSchemaColumns = computed(() => {
  const all = liveEval.value.schema.columns || []
  const vis = draft.value.visibleColumns || []
  const checked = vis.map(k => all.find(c => c.key === k)).filter(Boolean)
  const unchecked = all.filter(c => !vis.includes(c.key))
  return [...checked, ...unchecked]
})

const isColChecked = (key) => (draft.value.visibleColumns || []).includes(key)

const toggleDraftCol = (key) => {
  const cur = draft.value.visibleColumns || []
  if (cur.includes(key)) {
    if (cur.length > 1) draft.value.visibleColumns = cur.filter(k => k !== key)
  } else {
    draft.value.visibleColumns = [...cur, key]
  }
}

const moveDraftCol = (key, dir) => {
  const arr = [...(draft.value.visibleColumns || [])]
  const idx = arr.indexOf(key)
  const target = idx + dir
  if (idx === -1 || target < 0 || target >= arr.length) return
  const tmp = arr[idx]
  arr[idx] = arr[target]
  arr[target] = tmp
  draft.value.visibleColumns = arr
}

const selectAllColumns = () => {
  draft.value.visibleColumns = (liveEval.value.schema.columns || []).map(c => c.key)
}

const onPreviewSelectGroup = ({ group, subGroup }) => {
  if (previewDrill.value.group === group && previewDrill.value.subGroup === subGroup) {
    previewDrill.value = { group: '', subGroup: '' }
  } else {
    previewDrill.value = { group, subGroup }
    previewTableMode.value = 'DETAILS'
  }
}

const handleCopyClipboard = async () => {
  await store.copyEvaluationToClipboard(liveEval.value, previewTableMode.value)
  copyFlash.value = true
  setTimeout(() => { copyFlash.value = false }, 2200)
}

const handleExportGoogleSheetFromModal = async () => {
  const res = await store.exportEvaluationToGoogleSheet(liveEval.value, 'CUSTOM', effectiveModelTitle.value)
  if (res?.success && res.url) window.open(res.url, '_blank')
}

const handleApplyWithoutSaving = () => {
  store.applyAdHocConfig(draft.value)
  emit('applied')
  emit('close')
}

// Natychmiastowe (0 ms) zastosowanie na ekranie i zamknięcie okna + kolejkowany zapis w tle
const handleSaveModel = (overwriteIfEditing) => {
  const finalName = modelForm.value.name.trim() || suggestedModelName.value
  const finalCategory = modelForm.value.category || 'MOJE RAPORTY'
  const configSnapshot = JSON.parse(JSON.stringify(draft.value))
  const targetId = (overwriteIfEditing && editingExistingCustomId.value)
    ? editingExistingCustomId.value
    : `MOD_${Date.now()}`

  // 1. Natychmiastowe odświeżenie widoku głównego w 0 ms
  store.activeCategory = finalCategory
  store.applyAdHocConfig(configSnapshot)

  emit('saved', targetId)
  emit('close')

  // 2. Sekwencyjny zapis do chmury w tle bez blokowania interfejsu
  enqueueSyncTask('analytics_models', () =>
    store.saveModel({
      id: targetId,
      name: finalName,
      category: finalCategory,
      config: configSnapshot
    })
  )
}

const confirmDeleteExisting = () => {
  const idToDelete = editingExistingCustomId.value
  showDeleteConfirm.value = false
  if (!idToDelete) return
  emit('close')
  enqueueSyncTask('analytics_models', () => store.deleteUserModel(idToDelete))
}

const formatMetric = (val, unit = '') => {
  const n = Number(val) || 0
  if (unit === 'EUR') return `€ ${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (unit === 'PLN') return `${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`
  const str = Number.isInteger(n) ? n.toLocaleString('pl-PL') : n.toLocaleString('pl-PL', { maximumFractionDigits: 2 })
  return unit ? `${str} ${unit}` : str
}

const handleKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
  if (showDeleteConfirm.value) {
    showDeleteConfirm.value = false
    return
  }
  emit('close')
}

const handleStudioMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  if (showDeleteConfirm.value) {
    showDeleteConfirm.value = false
    return
  }
  if (mobileStudioTab.value === 'PREVIEW') {
    mobileStudioTab.value = 'CONFIG'
    return
  }
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleStudioMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleStudioMobileBack)
})
</script>

<style scoped>
.amm-input:focus {
  border-color: var(--amm-accent);
}
.modal-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>