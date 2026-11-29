<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="emit('close')"
      class="fixed inset-0 z-[2160] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-2 md:p-4 font-sans"
    >
      <div class="bg-[#f4f6f8] rounded-3xl shadow-2xl border border-slate-200 w-full h-full max-w-[1660px] max-h-[96vh] flex flex-col overflow-hidden">

        <!-- NAGŁÓWEK STUDIA ANALITYKI -->
        <div class="px-6 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-[#58b347] text-white flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-sm font-black uppercase tracking-widest truncate">
                Studio Wykresu i Raportu (Kreator z Podglądem na Żywo)
              </h3>
              <p class="text-[11px] text-slate-400 font-semibold truncate mt-0.5">
                Źródło: <span class="text-[#7ce368] font-bold">{{ liveEval.schema.label }}</span>
                • Pasujące rekordy: <span class="text-white font-mono font-bold">{{ liveEval.totals.rowCount }}</span>
                • Grupy: <span class="text-white font-mono font-bold">{{ liveEval.series.length }}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="emit('close')"
            class="w-8 h-8 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >✕</button>
        </div>

        <!-- GŁÓWNY OBSZAR ROBOCZY: LEWA KONFIGURACJA (5 KOLUMN) + PRAWY PODGLĄD 1:1 (7 KOLUMN) -->
        <div class="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 overflow-hidden min-h-0">

          <!-- ============================================================ -->
          <!-- LEWA STRONA: 4 ZAKŁADKI KONFIGURACJI                         -->
          <!-- ============================================================ -->
          <div class="lg:col-span-5 flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden min-h-0">

            <div class="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 border-b border-slate-200 shrink-0">
              <button
                v-for="tb in STUDIO_TABS"
                :key="tb.id"
                type="button"
                @click="activeStudioTab = tb.id"
                class="py-2 px-2 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer text-center"
                :class="activeStudioTab === tb.id ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:bg-white'"
              >
                {{ tb.label }}
              </button>
            </div>

            <div class="flex-1 overflow-y-auto modal-scrollbar p-4 space-y-4 text-xs">

              <!-- ZAKŁADKA 1: DANE, WYMIARY I OKRES -->
              <template v-if="activeStudioTab === 'DATA'">
                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-[#499b3a] mb-1">1. Tabela / Moduł źródłowy</label>
                  <select
                    :value="draft.dataset"
                    @change="onDraftDatasetChange($event.target.value)"
                    class="w-full h-10 px-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white font-extrabold text-slate-800 focus:outline-none focus:border-[#58b347]"
                  >
                    <option v-for="ds in datasetList" :key="ds.id" :value="ds.id">{{ ds.label }}</option>
                  </select>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">2. Grupuj według (Oś główna X)</label>
                    <select v-model="draft.groupBy" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:border-[#58b347]">
                      <option v-for="dim in liveEval.schema.dimensions" :key="dim.key" :value="dim.key">{{ dim.label }}</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-blue-600 mb-1">3. Podgrupa 2D / Seria (Opcjonalnie)</label>
                    <select v-model="draft.subGroupBy" class="w-full h-9 px-3 rounded-xl border border-blue-200 bg-blue-50/30 font-bold text-slate-800 focus:outline-none focus:border-blue-500">
                      <option value="">-- Brak podziału 2D --</option>
                      <option v-for="dim in subDimensionOptions" :key="dim.key" :value="dim.key">{{ dim.label }}</option>
                    </select>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">4. Główna metryka (Wartość Y1)</label>
                    <select v-model="draft.metricKey" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:border-[#58b347]">
                      <option v-for="m in liveEval.schema.metrics" :key="m.key" :value="m.key">{{ m.label }}</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-amber-700 mb-1">5. Druga metryka (Oś Y2 dla Combo / KPI)</label>
                    <select v-model="draft.secondaryMetricKey" class="w-full h-9 px-3 rounded-xl border border-amber-200 bg-amber-50/30 font-bold text-slate-800 focus:outline-none focus:border-amber-500">
                      <option value="">-- Brak drugiej metryki --</option>
                      <option v-for="m in liveEval.schema.metrics" :key="'sec_' + m.key" :value="m.key">{{ m.label }}</option>
                    </select>
                  </div>
                </div>

                <!-- Dynamiczny okres czasu -->
                <div v-if="liveEval.schema.dateField" class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-600">6. Zakres czasu (Dynamiczny lub stały)</label>
                  <select v-model="draft.dynamicPeriod" class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-extrabold text-slate-800">
                    <option v-for="dp in DYNAMIC_PERIODS" :key="dp.id" :value="dp.id">{{ dp.label }}</option>
                  </select>

                  <div v-if="draft.dynamicPeriod === 'CUSTOM'" class="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span class="block text-[9.5px] font-bold text-slate-400 mb-0.5">Data od:</span>
                      <input v-model="draft.dateFrom" type="date" class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-700" />
                    </div>
                    <div>
                      <span class="block text-[9.5px] font-bold text-slate-400 mb-0.5">Data do:</span>
                      <input v-model="draft.dateTo" type="date" class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-700" />
                    </div>
                  </div>
                  <div v-else-if="liveEval.dateBounds.from || liveEval.dateBounds.to" class="text-[10.5px] font-mono font-bold text-[#499b3a]">
                    Aktywne okno: {{ liveEval.dateBounds.from }} → {{ liveEval.dateBounds.to }}
                  </div>
                </div>
              </template>

              <!-- ZAKŁADKA 2: WIZUALIZACJA I STYL WYKRESU -->
              <template v-else-if="activeStudioTab === 'CHART'">
                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">Wybierz typ wykresu (12 wizualizacji)</label>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      v-for="ct in CHART_TYPES_META"
                      :key="ct.id"
                      type="button"
                      @click="draft.chartType = ct.id"
                      class="p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer"
                      :class="draft.chartType === ct.id ? 'border-[#58b347] bg-[#f0f7f1]' : 'border-slate-200 bg-white hover:border-slate-300'"
                    >
                      <div class="font-black text-slate-800 text-[11px]">{{ ct.label }}</div>
                      <div class="text-[9.5px] font-semibold text-slate-400 leading-tight mt-0.5">{{ ct.desc }}</div>
                    </button>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">Paleta kolorystyczna</label>
                  <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <button
                      v-for="(th, thKey) in COLOR_THEMES"
                      :key="thKey"
                      type="button"
                      @click="draft.colorTheme = thKey"
                      class="p-2 rounded-xl border flex items-center justify-between gap-2 cursor-pointer"
                      :class="draft.colorTheme === thKey ? 'border-slate-900 bg-slate-50 font-black' : 'border-slate-200 bg-white font-semibold'"
                    >
                      <span class="text-[10.5px] truncate">{{ th.label }}</span>
                      <div class="flex items-center -space-x-1 shrink-0">
                        <span v-for="c in th.colors.slice(0, 4)" :key="c" class="w-3 h-3 rounded-full border border-white" :style="{ backgroundColor: c }"></span>
                      </div>
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Sortowanie osi</label>
                    <select v-model="draft.sortBy" class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800">
                      <option value="VAL_DESC">Wartość malejąco</option>
                      <option value="VAL_ASC">Wartość rosnąco</option>
                      <option value="KEY_ASC"> Chronologicznie / A–Z</option>
                      <option value="KEY_DESC">Odwrotnie Z–A</option>
                    </select>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">Limit pozycji (Top N)</label>
                    <select v-model.number="draft.limit" class="w-full h-9 px-2.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-800">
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
                <div class="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label class="block text-[9.5px] font-black uppercase text-rose-600 mb-1">Linia celu / budżetu (opcjonalnie)</label>
                    <input v-model.number="draft.targetLine" type="number" step="any" placeholder="np. 50000" class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-mono font-bold text-slate-800" />
                  </div>
                  <div>
                    <label class="block text-[9.5px] font-black uppercase text-slate-500 mb-1">Etykieta linii celu</label>
                    <input v-model="draft.targetLabel" type="text" placeholder="np. Plan miesięczny" class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-800" />
                  </div>
                </div>

                <!-- Przełączniki opcji wykresu -->
                <div class="grid grid-cols-2 gap-2.5 pt-1">
                  <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" v-model="draft.cumulative" class="rounded accent-[#58b347]" />
                    <span>Wartości narastająco</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" v-model="draft.showDataLabels" class="rounded accent-[#58b347]" />
                    <span>Pokaż liczby nad wyk.</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" v-model="draft.groupOthers" class="rounded accent-[#58b347]" />
                    <span>Grupuj resztę w „Pozostałe”</span>
                  </label>
                  <label class="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 font-bold text-slate-700 cursor-pointer">
                    <input type="checkbox" v-model="draft.showGrid" class="rounded accent-[#58b347]" />
                    <span>Pokaż linie siatki tła</span>
                  </label>
                </div>
              </template>

              <!-- ZAKŁADKA 3: FILTRY WARUNKOWE -->
              <template v-else-if="activeStudioTab === 'FILTERS'">
                <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div class="flex items-center gap-1.5">
                    <span class="text-[10px] font-black uppercase text-slate-500">Łącznik reguł:</span>
                    <button
                      type="button"
                      @click="draft.filterLogic = 'AND'"
                      class="px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer"
                      :class="draft.filterLogic !== 'OR' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'"
                    >WSZYSTKIE (ORAZ)</button>
                    <button
                      type="button"
                      @click="draft.filterLogic = 'OR'"
                      class="px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer"
                      :class="draft.filterLogic === 'OR' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'"
                    >DOWOLNY (LUB)</button>
                  </div>

                  <button
                    type="button"
                    @click="addDraftFilter"
                    class="px-3 py-1.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    + Dodaj warunek
                  </button>
                </div>

                <div v-if="draft.filters.length === 0" class="py-10 text-center text-slate-400 font-semibold">
                  Brak nałożonych filtrów — analizowane są wszystkie rekordy z wybranego okresu ({{ liveEval.totals.rowCount }}).
                </div>

                <div v-else class="space-y-2.5">
                  <div v-for="(flt, fIdx) in draft.filters" :key="flt.id" class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <select v-model="flt.field" class="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-800">
                        <option v-for="col in liveEval.schema.columns" :key="col.key" :value="col.key">{{ col.label }}</option>
                      </select>
                      <button type="button" @click="draft.filters.splice(fIdx, 1)" class="w-7 h-7 rounded-lg text-rose-500 hover:bg-rose-50 font-black cursor-pointer">✕</button>
                    </div>

                    <div class="grid grid-cols-12 gap-2">
                      <select v-model="flt.op" class="col-span-5 h-8 px-2 rounded-lg border border-slate-200 bg-white font-bold text-slate-700">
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
                        placeholder="Wartość..."
                        class="col-span-7 h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-bold text-slate-800 focus:outline-none focus:border-[#58b347]"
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
                <!-- Szybki eksport danych z podglądu -->
                <div class="p-3.5 rounded-2xl bg-slate-900 text-white space-y-2.5">
                  <div class="text-[10px] font-black uppercase tracking-widest text-[#7ce368]">Eksportuj wypracowany raport od ręki</div>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      @click="store.exportEvaluationToCsv(liveEval, 'DETAILS', modelForm.name || 'Raport_Wlasny')"
                      class="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10.5px] font-black uppercase cursor-pointer"
                    >
                      CSV Szczegóły (Excel)
                    </button>
                    <button
                      type="button"
                      @click="store.exportEvaluationToCsv(liveEval, 'SUMMARY', modelForm.name || 'Raport_Wlasny')"
                      class="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10.5px] font-black uppercase cursor-pointer"
                    >
                      CSV Podsumowanie Grup
                    </button>
                    <button
                      type="button"
                      @click="handleCopyClipboard"
                      class="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[10.5px] font-black uppercase cursor-pointer"
                    >
                      {{ copyFlash ? '✓ Skopiowano do Excela!' : 'Kopiuj do schowka (Ctrl+V)' }}
                    </button>
                    <button
                      type="button"
                      :disabled="store.isExportingSheet"
                      @click="handleExportGoogleSheetFromModal"
                      class="py-2 px-3 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase cursor-pointer disabled:opacity-50"
                    >
                      {{ store.isExportingSheet ? 'Tworzenie...' : 'Utwórz Arkusz Google ↗' }}
                    </button>
                  </div>
                </div>

                <!-- Zarządzanie widocznością i kolejnością kolumn -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-black uppercase tracking-wider text-slate-500">Kolejność i wybór kolumn raportu</span>
                    <div class="flex gap-2">
                      <button type="button" @click="selectAllColumns" class="text-[10px] font-black text-[#499b3a] cursor-pointer">Wszystkie</button>
                    </div>
                  </div>

                  <div class="space-y-1">
                    <div
                      v-for="(col, cIdx) in orderedSchemaColumns"
                      :key="col.key"
                      class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2"
                      :class="isColChecked(col.key) ? 'border-[#58b347]/40 bg-[#f0f7f1]/60' : 'border-slate-200 bg-slate-50/50 opacity-60'"
                    >
                      <label class="flex items-center gap-2.5 font-bold text-slate-800 cursor-pointer flex-1">
                        <input type="checkbox" :checked="isColChecked(col.key)" @change="toggleDraftCol(col.key)" class="rounded accent-[#58b347]" />
                        <span>{{ col.label }}</span>
                      </label>
                      <div v-if="isColChecked(col.key)" class="flex items-center gap-1">
                        <button type="button" @click="moveDraftCol(col.key, -1)" :disabled="cIdx === 0" class="w-6 h-6 rounded bg-white border border-slate-200 text-[10px] font-black disabled:opacity-30 cursor-pointer">↑</button>
                        <button type="button" @click="moveDraftCol(col.key, 1)" class="w-6 h-6 rounded bg-white border border-slate-200 text-[10px] font-black cursor-pointer">↓</button>
                      </div>
                    </div>
                  </div>
                </div>
              </template>

            </div>
          </div>

          <!-- ============================================================ -->
          <!-- PRAWA STRONA: PODGLĄD FINALNY 1:1 (KPI + WYKRES + TABELA)    -->
          <!-- ============================================================ -->
          <div class="lg:col-span-7 flex flex-col gap-3 overflow-y-auto modal-scrollbar pr-1 min-h-0">

            <!-- Mini KPI Podglądu -->
            <div class="grid grid-cols-3 gap-3 shrink-0">
              <div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                <div class="text-[9.5px] font-black uppercase text-slate-400 truncate">{{ liveEval.primaryMetricDef?.label }}</div>
                <div class="text-lg font-black font-mono text-slate-900 mt-0.5">
                  {{ formatMetric(liveEval.totals.primaryTotal, liveEval.primaryMetricDef?.unit) }}
                </div>
              </div>
              <div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                <div class="text-[9.5px] font-black uppercase text-slate-400">Pasujące rekordy / Grupy</div>
                <div class="text-lg font-black font-mono text-sky-700 mt-0.5">
                  {{ liveEval.totals.rowCount }} <span class="text-xs text-slate-400 font-bold">/ {{ liveEval.series.length }} gr.</span>
                </div>
              </div>
              <div class="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                <div class="text-[9.5px] font-black uppercase text-slate-400 truncate">
                  {{ liveEval.secondaryMetricDef ? liveEval.secondaryMetricDef.label : 'Średnia na grupę' }}
                </div>
                <div class="text-lg font-black font-mono text-amber-700 mt-0.5">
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
            <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
              <div class="flex items-center justify-between border-b border-slate-100 pb-2.5 mb-2">
                <div>
                  <span class="px-2 py-0.5 rounded bg-[#eaf5e9] text-[#499b3a] text-[9px] font-black uppercase tracking-widest mr-2">Podgląd na żywo</span>
                  <span class="text-xs font-black text-slate-800">{{ modelForm.name || 'Nowy model raportu' }}</span>
                </div>
                <span v-if="previewDrill.group" @click="previewDrill = { group: '', subGroup: '' }" class="px-2 py-0.5 rounded bg-slate-900 text-white text-[10px] font-bold cursor-pointer">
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

            <!-- Podgląd Tabeli (Przełącznik: Grupy vs Rekordy szczegółowe) -->
            <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden flex flex-col flex-1 min-h-[210px]">
              <div class="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="previewTableMode = 'SUMMARY'"
                    class="px-3 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer"
                    :class="previewTableMode === 'SUMMARY' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-white'"
                  >
                    Tabela grup ({{ liveEval.series.length }})
                  </button>
                  <button
                    type="button"
                    @click="previewTableMode = 'DETAILS'"
                    class="px-3 py-1 rounded-lg text-[10px] font-black uppercase cursor-pointer"
                    :class="previewTableMode === 'DETAILS' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-white'"
                  >
                    Podgląd rekordów ({{ previewDetailRows.length }})
                  </button>
                </div>
              </div>

              <div class="flex-1 overflow-auto modal-scrollbar max-h-60">
                <table v-if="previewTableMode === 'SUMMARY'" class="w-full text-left border-collapse text-xs">
                  <thead class="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9.5px] font-black uppercase text-slate-500">
                    <tr>
                      <th class="py-2 px-4">Grupa</th>
                      <th class="py-2 px-3 text-right">{{ liveEval.primaryMetricDef?.label }}</th>
                      <th v-if="liveEval.secondaryMetricDef" class="py-2 px-3 text-right">{{ liveEval.secondaryMetricDef.label }}</th>
                      <th class="py-2 px-3 text-right">Rekordy</th>
                      <th class="py-2 px-4 text-right">Udział</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    <tr v-for="s in liveEval.series" :key="s.label" class="hover:bg-slate-50">
                      <td class="py-2 px-4 font-bold text-slate-800">{{ s.label }}</td>
                      <td class="py-2 px-3 text-right font-mono font-black text-slate-900">{{ formatMetric(s.value, liveEval.primaryMetricDef?.unit) }}</td>
                      <td v-if="liveEval.secondaryMetricDef" class="py-2 px-3 text-right font-mono font-bold text-slate-600">{{ formatMetric(s.secondaryValue, liveEval.secondaryMetricDef.unit) }}</td>
                      <td class="py-2 px-3 text-right font-mono text-slate-500">{{ s.count }}</td>
                      <td class="py-2 px-4 text-right font-mono font-bold text-[#499b3a]">{{ s.sharePct }}%</td>
                    </tr>
                  </tbody>
                </table>

                <table v-else class="w-full text-left border-collapse text-xs">
                  <thead class="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9.5px] font-black uppercase text-slate-500">
                    <tr>
                      <th v-for="col in liveEval.tableColumns" :key="col.key" class="py-2 px-3 whitespace-nowrap">{{ col.label }}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    <tr v-for="(r, idx) in previewDetailRows.slice(0, 30)" :key="idx" class="hover:bg-slate-50">
                      <td v-for="col in liveEval.tableColumns" :key="col.key" class="py-1.5 px-3 whitespace-nowrap font-semibold text-slate-700">
                        {{ r[col.key] ?? '-' }}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </div>

        <!-- STOPKA ZAPISU I ZARZĄDZANIA MODELEM -->
        <div class="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between flex-wrap gap-3 shrink-0">
          <div class="flex items-center gap-2.5 flex-wrap flex-1 min-w-[280px]">
            <input
              v-model="modelForm.name"
              type="text"
              placeholder="Nazwa zapisywanego modelu (np. Marża EKOEN kwartalnie)..."
              class="h-10 w-72 px-3.5 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#58b347]"
            />
            <select v-model="modelForm.category" class="h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-extrabold text-slate-700">
              <option v-for="cat in CATEGORY_TABS" :key="cat.id" :value="cat.id">{{ cat.label }}</option>
            </select>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button
              v-if="editingExistingCustomId"
              type="button"
              @click="handleDeleteExisting"
              class="h-10 px-4 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-black uppercase cursor-pointer"
            >
              Usuń model
            </button>

            <button
              type="button"
              @click="handleApplyWithoutSaving"
              class="h-10 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer"
              title="Pokaż ten wykres i raport na głównym ekranie bez zapisywania na stałe"
            >
              Zastosuj na ekranie
            </button>

            <button
              v-if="editingExistingCustomId"
              type="button"
              :disabled="store.isSavingModel"
              @click="handleSaveModel(false)"
              class="h-10 px-4 rounded-xl border border-[#58b347] bg-[#f0f7f1] hover:bg-[#eaf5e9] text-[#499b3a] text-xs font-black uppercase cursor-pointer"
            >
              Zapisz jako kopię
            </button>

            <button
              type="button"
              :disabled="store.isSavingModel"
              @click="handleSaveModel(true)"
              class="h-10 px-6 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider shadow-md shadow-[#58b347]/25 cursor-pointer disabled:opacity-50"
            >
              {{ store.isSavingModel ? 'Zapisywanie...' : (editingExistingCustomId ? 'Zapisz zmiany w modelu' : '★ Zapisz nowy model') }}
            </button>
          </div>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import {
  useAnalyticsStore,
  DATASET_SCHEMAS,
  CHART_TYPES_META,
  COLOR_THEMES,
  DYNAMIC_PERIODS,
  CATEGORY_TABS
} from '../stores/useAnalyticsStore'
import AnalyticsChart from '../panels/analytics/AnalyticsChart.vue'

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
const datasetList = Object.values(DATASET_SCHEMAS)

const activeStudioTab = ref('DATA')
const previewTableMode = ref('SUMMARY')
const previewDrill = ref({ group: '', subGroup: '' })
const copyFlash = ref(false)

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
  activeStudioTab.value = 'DATA'
  previewDrill.value = { group: '', subGroup: '' }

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
      category: 'MOJE RAPORTY'
    }
  }
})

// Żywa ewaluacja roboczego modelu w piaskownicy modala
const liveEval = computed(() => store.evaluateConfig(draft.value, ''))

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
    if (set.size >= 45) break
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
  const res = await store.exportEvaluationToGoogleSheet(liveEval.value, 'CUSTOM', modelForm.value.name || 'Raport_Studio')
  if (res?.success && res.url) window.open(res.url, '_blank')
}

const handleApplyWithoutSaving = () => {
  store.applyAdHocConfig(draft.value)
  emit('applied')
  emit('close')
}

const handleSaveModel = async (overwriteIfEditing) => {
  const nameClean = modelForm.value.name.trim()
  if (!nameClean) {
    alert('Wpisz nazwę modelu w polu na dole kreatora!')
    return
  }

  const targetId = overwriteIfEditing && editingExistingCustomId.value ? editingExistingCustomId.value : ''
  const res = await store.saveModel({
    id: targetId,
    name: nameClean,
    category: modelForm.value.category,
    config: draft.value
  })

  if (res && res.success) {
    emit('saved', res.id)
    emit('close')
  } else {
    alert(res?.error || 'Nie udało się zapisać modelu.')
  }
}

const handleDeleteExisting = async () => {
  if (!editingExistingCustomId.value) return
  if (!confirm(`Usunąć na stałe model "${props.editingModel?.name}"?`)) return
  await store.deleteUserModel(editingExistingCustomId.value)
  emit('close')
}

const formatMetric = (val, unit = '') => {
  const n = Number(val) || 0
  if (unit === 'EUR') return `€ ${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (unit === 'PLN') return `${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`
  const str = Number.isInteger(n) ? n.toLocaleString('pl-PL') : n.toLocaleString('pl-PL', { maximumFractionDigits: 2 })
  return unit ? `${str} ${unit}` : str
}
</script>

<style scoped>
.modal-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>