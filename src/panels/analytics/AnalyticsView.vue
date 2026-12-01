<template>
  <div
    :style="accentCssVars"
    class="flex flex-col w-full h-full relative z-10 overflow-y-auto overflow-x-hidden analytics-custom-scrollbar font-sans transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllPopovers"
  >
    <div class="w-full flex flex-col pb-16 min-h-full">

      <!-- ================================================================ -->
      <!-- 1. UNIWERSALNE KPI (MODELE W AKTYWNEJ KATEGORII)                 -->
      <!-- ================================================================ -->
      <UniversalKpi
        title="Analityka i Raporty"
        :subtitle="headerSubtitle"
        :views="[
          { label: 'Wykres i Analiza', value: 'dashboard' },
          { label: 'Arkusz Danych', value: 'sheet' },
          { label: 'Biblioteka Modeli', value: 'gallery' }
        ]"
        :activeView="store.workspaceMode"
        :activeTabs="[store.activeModelId]"
        :tabs="categoryKpiTabs"
        :tabCounts="modelRecordCounts"
        @switch-view="switchWorkspaceMode"
        @select-tab="selectModelFromKpi"
        @open-modal="openStudioNew"
        @edit-tab="openStudioForTab"
        @delete-tab="confirmDeleteUserModelById"
      />

      <!-- PASEK SZYBKIEGO PRZEŁĄCZANIA OBSZARÓW TEMATYCZNYCH (DZIAŁA W MODERN BENTO, CLASSIC I NA MOBILE) -->
      <div
        v-if="store.workspaceMode !== 'gallery'"
        class="px-3.5 sm:px-6 pt-3 flex items-center gap-1.5 overflow-x-auto no-scrollbar"
      >
        <button
          v-for="cat in CATEGORY_TABS"
          :key="cat.id"
          type="button"
          @click="store.setCategory(cat.id)"
          class="px-3.5 py-1.5 rounded-xl border text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 shrink-0"
          :class="store.activeCategory === cat.id
            ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-sm'
            : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white' : 'bg-white border-slate-200/90 text-slate-600 hover:border-slate-300 hover:text-slate-900')"
        >
          <span>{{ cat.label }}</span>
          <span
            class="text-[9.5px] font-mono px-1.5 py-0.2 rounded-md"
            :class="store.activeCategory === cat.id
              ? 'bg-white/20 text-white'
              : (isDark ? 'bg-[#0b1120] text-slate-400' : 'bg-slate-100 text-slate-500')"
          >
            {{ getModelsCountForCat(cat.id) }}
          </span>
        </button>
      </div>

      <!-- ================================================================ -->
      <!-- 2. UNIWERSALNA WYSZUKIWARKA + MENU NARZĘDZIOWE                   -->
      <!-- ================================================================ -->
      <UniversalSearch
        :queries="store.searchQueriesMain"
        placeholder="Filtruj dane raportu (np. Orlen, QP-20536, Bartosz, EKOEN, 2026-11)..."
        @add-row="store.searchQueriesMain.push({ id: 'aq_' + Date.now(), logic: 'AND', text: '' })"
        @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
      >
        <template #actions>
          <!-- Licznik Widocznych -->
          <div
            class="border rounded-xl px-3.5 sm:px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2 whitespace-nowrap"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
          >
            <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            <span class="hidden sm:inline">WIDOCZNYCH:</span>
            <span class="text-[var(--acc)] font-black text-sm sm:ml-1">{{ displayedDetailRows.length }}</span>
          </div>

          <!-- POPOVER 1: OKRES DANYCH I KURS NBP -->
          <div class="relative mr-2">
            <button
              type="button"
              @click.stop="togglePopover('period')"
              class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
              :class="cfg.dynamicPeriod !== 'ALL' || cfg.cumulative
                ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
                : (isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')"
            >
              <svg class="w-4 h-4 shrink-0" :class="cfg.dynamicPeriod !== 'ALL' ? 'text-[var(--acc)]' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              <span>{{ activePeriodShortLabel }}</span>
            </button>

            <div
              v-if="openPopover === 'period'"
              @click.stop
              class="absolute right-0 top-full mt-2 w-80 border rounded-2xl shadow-xl z-[160] p-4 space-y-3.5 animate-fadeIn"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Okno czasu i waluty</span>
                <button
                  v-if="cfg.dynamicPeriod !== 'ALL' || cfg.cumulative"
                  type="button"
                  @click="cfg.dynamicPeriod = 'ALL'; cfg.cumulative = false"
                  class="text-[10px] font-black uppercase text-rose-500 hover:text-rose-400 cursor-pointer"
                >
                  Resetuj
                </button>
              </div>

              <div v-if="ev.schema.dateField" class="grid grid-cols-2 gap-1.5">
                <button
                  v-for="dp in quickPeriodButtons"
                  :key="dp.id"
                  type="button"
                  @click="cfg.dynamicPeriod = dp.id"
                  class="px-3 py-2 rounded-xl border text-[11px] font-bold text-left transition-all cursor-pointer"
                  :class="cfg.dynamicPeriod === dp.id
                    ? 'bg-[var(--acc-soft)] border-[var(--acc)] text-[var(--acc)] font-black'
                    : (isDark ? 'bg-[#0b1120]/70 border-slate-800 text-slate-300 hover:border-slate-700' : 'bg-slate-50/70 border-slate-200/80 text-slate-600 hover:bg-white')"
                >
                  {{ dp.short }}
                </button>
              </div>
              <div v-else class="text-xs font-semibold text-slate-400 py-1">
                Wybrane źródło danych przedstawia bieżący stan bazowy (bez filtra dat).
              </div>

              <div v-if="ev.schema.dateField && cfg.dynamicPeriod === 'CUSTOM'" class="grid grid-cols-2 gap-2 pt-1">
                <div>
                  <span class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Od:</span>
                  <input
                    v-model="cfg.dateFrom"
                    type="date"
                    class="w-full h-8 px-2 rounded-lg border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'"
                  />
                </div>
                <div>
                  <span class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Do:</span>
                  <input
                    v-model="cfg.dateTo"
                    type="date"
                    class="w-full h-8 px-2 rounded-lg border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-700'"
                  />
                </div>
              </div>

              <div class="pt-2.5 border-t space-y-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <label
                  class="flex items-center justify-between p-2 rounded-xl cursor-pointer"
                  :class="isDark ? 'bg-[#0b1120]/70 text-slate-200' : 'bg-slate-50/80 text-slate-700'"
                >
                  <span class="text-xs font-extrabold">Wartości narastająco</span>
                  <input type="checkbox" v-model="cfg.cumulative" class="rounded accent-[var(--acc)]" />
                </label>

                <div
                  class="flex items-center justify-between p-2 rounded-xl"
                  :class="isDark ? 'bg-[#0b1120]/70 text-slate-300' : 'bg-slate-50/80 text-slate-600'"
                >
                  <span class="text-xs font-bold">Kurs 1 EUR (NBP):</span>
                  <div class="flex items-center gap-1.5">
                    <input
                      v-model.number="store.nbpRate"
                      @change="store.persistAnalyticsUiConfig()"
                      type="number"
                      step="0.0001"
                      class="w-20 h-7 px-2 rounded-lg border text-right font-mono text-xs font-black text-[var(--acc)] focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
                    />
                    <span class="text-[10px] font-black text-slate-400">PLN</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- POPOVER 2: KOLUMNY I STYL WYKRESU -->
          <div class="relative mr-2">
            <button
              type="button"
              @click.stop="togglePopover('columns')"
              class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-colors flex items-center gap-2 h-[42px] cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
            >
              <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
              <span>Kolumny</span>
            </button>

            <div
              v-if="openPopover === 'columns'"
              @click.stop
              class="absolute right-0 top-full mt-2 w-64 border rounded-2xl shadow-xl z-[160] p-4 space-y-3 animate-fadeIn"
              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
            >
              <div>
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Paleta kolorów wykresu</p>
                <div class="grid grid-cols-3 gap-1.5">
                  <button
                    v-for="(th, thKey) in COLOR_THEMES"
                    :key="thKey"
                    type="button"
                    @click="cfg.colorTheme = thKey"
                    class="p-1.5 rounded-lg border flex items-center justify-center gap-1 cursor-pointer transition-colors"
                    :class="cfg.colorTheme === thKey
                      ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                      : (isDark ? 'border-slate-700 hover:border-slate-600' : 'border-slate-200 hover:border-slate-300')"
                    :title="th.label"
                  >
                    <span
                      v-for="(c, ci) in th.colors.slice(0, 3)"
                      :key="c"
                      class="w-2.5 h-2.5 rounded-full"
                      :style="{ backgroundColor: thKey === 'EKOEN' && ci === 0 ? activeAccentHex : c }"
                    ></span>
                  </button>
                </div>
              </div>

              <div class="border-t pt-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Widoczne kolumny tabeli</p>
                <div class="max-h-60 overflow-y-auto analytics-custom-scrollbar pr-1 space-y-1">
                  <div
                    v-for="col in ev.schema.columns"
                    :key="col.key"
                    @click.stop="toggleVisibleColumn(col.key)"
                    class="flex items-center gap-3 w-full cursor-pointer px-2.5 py-2 rounded-xl transition-all"
                    :class="isColVisible(col.key)
                      ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                      : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-50')"
                  >
                    <div class="w-1.5 h-5 rounded-full shrink-0" :class="isColVisible(col.key) ? 'bg-[var(--acc)]' : (isDark ? 'bg-slate-700' : 'bg-slate-200')"></div>
                    <span class="text-[11px] font-black uppercase tracking-wider truncate">{{ col.label }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- POPOVER 3: EKSPORT I GENERATOR DOKUMENTÓW -->
          <div class="relative mr-2">
            <button
              type="button"
              :disabled="store.isExportingSheet"
              @click.stop="togglePopover('export')"
              class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-colors flex items-center gap-2 h-[42px] cursor-pointer disabled:opacity-50 whitespace-nowrap hover:border-[var(--acc)] hover:text-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
            >
              <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
              <span>{{ store.isExportingSheet ? 'Eksport...' : 'Eksportuj' }}</span>
            </button>

            <div
              v-if="openPopover === 'export'"
              @click.stop
              class="absolute right-0 top-full mt-2 w-72 border rounded-2xl shadow-xl z-[160] p-3 space-y-1.5 animate-fadeIn"
              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
            >
              <button
                type="button"
                @click="openPopover = ''; handleExportAccountingPack()"
                class="w-full p-3 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-white text-left transition-colors cursor-pointer"
              >
                <div class="text-[11px] font-black uppercase tracking-wider" :style="{ color: activeAccentHex }">
                  Pakiet Księgowy 3w1 (Sheets ↗)
                </div>
                <div class="text-[10px] text-slate-300 mt-0.5">Podsumowanie + EEP (EUR) + EKOEN (PLN)</div>
              </button>

              <button
                type="button"
                @click="openPopover = ''; handleExportCurrentSheet()"
                class="w-full px-3 py-2.5 rounded-xl hover:bg-[var(--acc-soft)] hover:text-[var(--acc)] text-left text-xs font-extrabold transition-colors cursor-pointer flex items-center justify-between"
                :class="isDark ? 'text-slate-200' : 'text-slate-700'"
              >
                <span>Utwórz Arkusz Google z raportu</span>
                <span>↗</span>
              </button>

              <button
                type="button"
                @click="openPopover = ''; store.exportEvaluationToCsv(ev, 'DETAILS', activeModelTitle); showToast('Pobrano rekordy szczegółowe (.CSV)!')"
                class="w-full px-3 py-2 rounded-xl text-left text-xs font-bold cursor-pointer transition-colors"
                :class="isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-50'"
              >
                Pobierz rekordy szczegółowe (.CSV)
              </button>

              <button
                type="button"
                @click="openPopover = ''; store.exportEvaluationToCsv(ev, 'SUMMARY', activeModelTitle); showToast('Pobrano zestawienie grup (.CSV)!')"
                class="w-full px-3 py-2 rounded-xl text-left text-xs font-bold cursor-pointer transition-colors"
                :class="isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-50'"
              >
                Pobierz zestawienie grup (.CSV)
              </button>

              <div class="border-t pt-1.5 mt-1" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <button
                  type="button"
                  @click="openPopover = ''; showStandalonePdfModal = true"
                  class="w-full px-3 py-2 rounded-xl text-left text-xs font-extrabold cursor-pointer transition-colors"
                  :class="isDark ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300' : 'bg-sky-50/70 hover:bg-sky-100 text-slate-700'"
                >
                  + Generator Protokołów 5.1–5.4 (PDF)
                </button>
              </div>
            </div>
          </div>

          <!-- Konfiguracja aktywnego modelu w Studiu -->
          <button
            type="button"
            @click.stop="openStudioEditCurrent"
            class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
          >
            <span>Konfiguruj</span>
          </button>

          <!-- Główny przycisk kreatora nowego modelu -->
          <button
            type="button"
            @click.stop="openStudioNew"
            class="bg-[var(--acc)] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
            :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Nowy Raport</span>
          </button>
        </template>
      </UniversalSearch>

      <!-- ================================================================ -->
      <!-- 3. 4 KARTY PODSUMOWANIA ANALITYCZNEGO                            -->
      <!-- ================================================================ -->
      <div v-if="!isInitialColdLoading && store.workspaceMode !== 'gallery'" class="px-3.5 sm:px-6 pt-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 sm:gap-4">

        <div
          class="analytics-card rounded-2xl border p-4 shadow-sm flex items-center justify-between gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-[var(--acc)] truncate">{{ ev.primaryMetricDef?.label }}</div>
            <div class="text-xl sm:text-2xl font-black font-mono tracking-tight mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              {{ formatValueByUnit(ev.totals.primaryTotal, ev.primaryMetricDef?.unit) }}
            </div>
            <div class="text-[10px] font-bold text-slate-400 mt-1 truncate">{{ ev.schema.label.split('(')[0] }}</div>
          </div>
          <div
            class="w-11 h-11 rounded-xl bg-[var(--acc)] text-white border border-[var(--acc)] shadow-sm flex items-center justify-center shrink-0"
            :style="{ boxShadow: `0 6px 16px ${hexWithAlpha(activeAccentHex, 0.30)}` }"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
          </div>
        </div>

        <div
          class="analytics-card rounded-2xl border p-4 shadow-sm flex items-center justify-between gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Analizowane rekordy</div>
            <div class="text-xl sm:text-2xl font-black font-mono tracking-tight mt-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              {{ ev.totals.rowCount }}
            </div>
            <div class="text-[10px] font-bold text-slate-400 mt-1">Grupy na wykresie: {{ ev.series.length }}</div>
          </div>
          <div
            class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
            :class="isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/30' : 'bg-sky-50 text-sky-600 border-sky-100'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>
          </div>
        </div>

        <div
          class="analytics-card rounded-2xl border p-4 shadow-sm flex items-center justify-between gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">
              {{ ev.secondaryMetricDef ? ev.secondaryMetricDef.label : 'Średnia na grupę' }}
            </div>
            <div class="text-xl sm:text-2xl font-black font-mono tracking-tight mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              <template v-if="ev.secondaryMetricDef">
                {{ formatValueByUnit(ev.totals.secondaryTotal, ev.secondaryMetricDef.unit) }}
              </template>
              <template v-else>
                {{ formatValueByUnit(ev.series.length ? (ev.totals.primaryTotal / ev.series.length) : 0, ev.primaryMetricDef?.unit) }}
              </template>
            </div>
            <div class="text-[10px] font-bold text-slate-400 mt-1 truncate">Wskaźnik uzupełniający</div>
          </div>
          <div
            class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
            :class="isDark ? 'bg-amber-500/15 text-amber-300 border-amber-500/30' : 'bg-amber-50 text-amber-600 border-amber-100'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
          </div>
        </div>

        <div
          @click="topLeader ? onChartSelectGroup({ group: topLeader.label, subGroup: '' }) : null"
          class="analytics-card rounded-2xl border p-4 shadow-sm flex items-center justify-between gap-3 transition-all"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800 hover:border-[var(--acc)]' : 'bg-white border-slate-200/80 hover:border-[var(--acc)]',
            topLeader ? 'cursor-pointer' : ''
          ]"
        >
          <div class="min-w-0">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Lider zestawienia (Top 1)</div>
            <div class="text-base font-black tracking-tight mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="topLeader?.label || '-'">
              {{ topLeader?.label || 'Brak danych' }}
            </div>
            <div class="text-[10px] font-bold font-mono text-[var(--acc)] mt-1 truncate">
              {{ topLeader ? `${formatValueByUnit(topLeader.value, ev.primaryMetricDef?.unit)} (${topLeader.sharePct}%)` : '-' }}
            </div>
          </div>
          <div
            class="w-11 h-11 rounded-xl border flex items-center justify-center shrink-0"
            :class="isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/30' : 'bg-violet-50 text-violet-600 border-violet-100'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
          </div>
        </div>

      </div>

      <!-- ================================================================ -->
      <!-- 4. GŁÓWNA PRZESTRZEŃ ROBOCZA (AnalyticsList.vue)                 -->
      <!-- ================================================================ -->
      <div class="px-3.5 sm:px-6 pt-4 pb-8 flex-1 flex flex-col relative shrink-0 w-full min-w-0">
        <div v-if="isInitialColdLoading" class="flex-1 flex flex-col gap-3 w-full">
          <SkeletonCard v-for="n in 4" :key="n" />
        </div>

        <AnalyticsList
          v-else
          :workspaceMode="store.workspaceMode"
          :cfg="cfg"
          :ev="ev"
          :activeModelId="store.activeModelId"
          :activeModelTitle="activeModelTitle"
          :drill="drill"
          :displayedDetailRows="displayedDetailRows"
          :galleryModels="galleryFilteredModels"
          @select-group="onChartSelectGroup"
          @clear-drill="drill = { group: '', subGroup: '' }"
          @copy-summary="copySummaryToClipboard"
          @csv-summary="store.exportEvaluationToCsv(ev, 'SUMMARY', activeModelTitle); showToast('Pobrano zestawienie grup (.CSV)!')"
          @copy-details="copyDetailsToClipboard"
          @csv-details="store.exportEvaluationToCsv(ev, 'DETAILS', activeModelTitle); showToast('Pobrano rekordy szczegółowe (.CSV)!')"
          @copy-cell="val => copyTextWithToast(val)"
          @launch-model="launchModelFromGallery"
          @edit-model="openStudioForModel"
          @delete-model="mod => confirmDeleteUserModelById(mod.id)"
        />
      </div>

    </div>

    <!-- TOAST -->
    <div
      v-show="toast.show"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
      :style="{
        backgroundColor: activeAccentHex,
        boxShadow: `0 10px 30px ${hexWithAlpha(activeAccentHex, 0.45)}`
      }"
    >
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
    </div>

    <!-- ================================================================ -->
    <!-- MODALE                                                           -->
    <!-- ================================================================ -->
    <ConfirmModal
      :show="confirmModal.show"
      :message="confirmModal.message"
      @cancel="confirmModal.show = false"
      @confirm="executeConfirm"
    />

    <AnalyticsModelModal
      :show="showStudioModal"
      :initialConfig="studioInitialConfig"
      :editingModel="studioEditingModel"
      @close="showStudioModal = false"
      @applied="drill = { group: '', subGroup: '' }; showToast('Zastosowano własną konfigurację!')"
      @saved="drill = { group: '', subGroup: '' }; showToast('Zapisano model raportu w chmurze!')"
    />

    <ReportGeneratorModal
      :show="showStandalonePdfModal"
      :ticket="null"
      module="axon"
      displayCode=""
      @close="showStandalonePdfModal = false"
      @saved="store.fetchAnalyticsData(true)"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAnalyticsStore, CATEGORY_TABS, COLOR_THEMES } from '../../stores/useAnalyticsStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { isChannelBusy, useModalIntelligence } from '../../composables/useModalIntelligence'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import SkeletonCard from '../../common/SkeletonCard.vue'
import AnalyticsList from './AnalyticsList.vue'
import AnalyticsModelModal from '../../modals/AnalyticsModelModal.vue'
import ReportGeneratorModal from '../../modals/ReportGeneratorModal.vue'

const quickPeriodButtons = [
  { id: 'ALL', short: 'Cały okres' },
  { id: 'THIS_MONTH', short: 'Ten miesiąc' },
  { id: 'PREV_MONTH', short: 'Poprz. miesiąc' },
  { id: 'LAST_30_DAYS', short: 'Ostatnie 30 dni' },
  { id: 'LAST_90_DAYS', short: 'Ostatnie 90 dni' },
  { id: 'THIS_QUARTER', short: 'Ten kwartał' },
  { id: 'YTD', short: 'YTD (Ten rok)' },
  { id: 'LAST_12_MONTHS', short: 'Ostatnie 12 mies.' },
  { id: 'CUSTOM', short: 'Własny (Od–Do)' }
]

const CHART_ICONS = {
  BAR: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>`,
  STACKED_BAR: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6" height="16" rx="1"/><rect x="14" y="9" width="6" height="11" rx="1"/><line x1="4" y1="11" x2="10" y2="11"/><line x1="14" y1="14" x2="20" y2="14"/></svg>`,
  GROUPED_BAR: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="4" height="12" rx="1"/><rect x="9" y="4" width="4" height="16" rx="1"/><rect x="17" y="11" width="4" height="9" rx="1"/></svg>`,
  HBAR: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="15" y2="12"/><line x1="4" y1="18" x2="11" y2="18"/></svg>`,
  PARETO: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="20" x2="6" y2="10"/><line x1="12" y1="20" x2="12" y2="14"/><line x1="18" y1="20" x2="18" y2="17"/><path d="M5 10 C 10 5, 14 4, 20 4"/></svg>`,
  COMBO: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="12" width="4" height="8"/><rect x="10" y="9" width="4" height="11"/><rect x="16" y="14" width="4" height="6"/><polyline points="4 8 12 4 20 7"/></svg>`,
  LINE: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>`,
  AREA: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18v-6l6-5 5 4 7-6v13H3z"/></svg>`,
  DONUT: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>`,
  FUNNEL: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
  TREEMAP: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="10" height="18" rx="1.5"/><rect x="15" y="3" width="6" height="9" rx="1.5"/><rect x="15" y="14" width="6" height="7" rx="1.5"/></svg>`,
  HEATMAP: `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/></svg>`
}

const STATIC_THEME_HEX = {
  OCEAN: '#0284c7',
  SPECTRUM: '#2563eb',
  VIOLET: '#7c3aed',
  AMBER: '#d97706',
  ROSE: '#e11d48'
}

const store = useAnalyticsStore()
const settingsStore = useSettingsStore()

const {
  isDark,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const cfg = computed(() => store.activeConfig)
const ev = computed(() => store.activeEvaluation)

const openPopover = ref('')
const drill = ref({ group: '', subGroup: '' })

const showStudioModal = ref(false)
const studioInitialConfig = ref(null)
const studioEditingModel = ref(null)
const showStandalonePdfModal = ref(false)
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const toast = ref({ show: false, msg: '' })
const showToast = (msg, ms = 2500) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, ms)
}

const closeAllPopovers = () => { openPopover.value = '' }
const togglePopover = (name) => {
  openPopover.value = openPopover.value === name ? '' : name
}

const hasAnyDatasetRows = computed(() =>
  Object.values(store.enrichedDatasets || {}).some(arr => Array.isArray(arr) && arr.length > 0)
)

const isInitialColdLoading = computed(() =>
  store.isLoading && !hasAnyDatasetRows.value
)

const activeCategoryLabel = computed(() =>
  CATEGORY_TABS.find(c => c.id === store.activeCategory)?.label || 'Analityka BI'
)

const headerSubtitle = computed(() => {
  const syncTxt = store.lastSyncTime ? ` • Live Sync (${store.lastSyncTime})` : ''
  return `${activeCategoryLabel.value} • Kurs EUR: ${Number(store.nbpRate || 4.3).toFixed(4)} PLN${syncTxt}`
})

const activePeriodShortLabel = computed(() => {
  const found = quickPeriodButtons.find(b => b.id === cfg.value.dynamicPeriod)
  const base = found ? found.short : 'Okres'
  return cfg.value.cumulative ? `${base} (Narast.)` : base
})

const getModelsCountForCat = (catId) => {
  if (catId === 'MOJE RAPORTY') return store.customModels.length
  return store.allModels.filter(m => m.category === catId).length
}

const modelsInActiveCategory = computed(() => {
  if (store.activeCategory === 'MOJE RAPORTY') return store.customModels
  return store.allModels.filter(m => m.category === store.activeCategory)
})

const categoryKpiTabs = computed(() => {
  if (store.workspaceMode === 'gallery') return []
  return modelsInActiveCategory.value.map(mod => {
    const thKey = mod.config?.colorTheme
    const resolvedColor = (!thKey || thKey === 'EKOEN')
      ? activeAccentHex.value
      : (STATIC_THEME_HEX[thKey] || activeAccentHex.value)

    return {
      id: mod.id,
      name: mod.name.toUpperCase(),
      filter: mod.isBuiltIn ? 'SYSTEM' : 'CUSTOM',
      color: resolvedColor,
      icon: CHART_ICONS[mod.config?.chartType] || CHART_ICONS.BAR
    }
  })
})

const modelRecordCounts = computed(() => {
  const counts = {}
  if (store.workspaceMode === 'gallery') return counts
  modelsInActiveCategory.value.forEach(mod => {
    const res = store.evaluateConfig(mod.config, '', store.searchQueriesMain)
    counts[mod.id] = res.totals.rowCount
  })
  return counts
})

const galleryFilteredModels = computed(() => {
  const validQ = (store.searchQueriesMain || []).filter(q => String(q.text || '').trim() !== '')
  if (validQ.length === 0) return store.allModels
  return store.allModels.filter(mod => {
    const hay = `${mod.name} ${mod.category} ${mod.config?.dataset || ''}`.toLowerCase()
    return validQ.every(q => hay.includes(String(q.text).toLowerCase().trim()))
  })
})

const switchWorkspaceMode = (mode) => {
  store.workspaceMode = mode
  store.persistAnalyticsUiConfig()
}

const selectModelFromKpi = (modelId) => {
  const found = store.allModels.find(m => m.id === modelId)
  if (!found) return
  drill.value = { group: '', subGroup: '' }
  store.applyModel(found)
  if (store.workspaceMode === 'gallery') store.workspaceMode = 'dashboard'
}

const launchModelFromGallery = (mod) => {
  drill.value = { group: '', subGroup: '' }
  store.applyModel(mod)
  store.workspaceMode = 'dashboard'
}

const activeModelObj = computed(() =>
  store.allModels.find(m => m.id === store.activeModelId) || null
)

const activeModelTitle = computed(() =>
  activeModelObj.value?.name || `Analiza własna: ${ev.value.schema.label.split('(')[0].trim()}`
)

const topLeader = computed(() => {
  if (!ev.value.series.length) return null
  return [...ev.value.series].sort((a, b) => b.value - a.value)[0]
})

const openStudioNew = () => {
  studioEditingModel.value = null
  studioInitialConfig.value = cfg.value
  showStudioModal.value = true
}

const openStudioEditCurrent = () => {
  studioEditingModel.value = activeModelObj.value
  studioInitialConfig.value = cfg.value
  showStudioModal.value = true
}

const openStudioForModel = (mod) => {
  studioEditingModel.value = mod
  studioInitialConfig.value = mod.config
  showStudioModal.value = true
}

const openStudioForTab = (tab) => {
  const mod = store.allModels.find(m => m.id === tab.id)
  if (mod) openStudioForModel(mod)
}

const confirmDeleteUserModelById = (modelId) => {
  const mod = store.customModels.find(m => m.id === modelId)
  if (!mod) return
  confirmModal.value = {
    show: true,
    message: `Usunąć zapisany model raportu "${mod.name}"?`,
    onConfirm: async () => {
      await store.deleteUserModel(modelId)
      showToast('Usunięto własny model raportu')
    }
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const isColVisible = (colKey) => {
  const vis = cfg.value.visibleColumns || []
  return vis.length === 0 || vis.includes(colKey)
}

const toggleVisibleColumn = (colKey) => {
  if (!Array.isArray(cfg.value.visibleColumns) || cfg.value.visibleColumns.length === 0) {
    cfg.value.visibleColumns = ev.value.schema.columns.map(c => c.key)
  }
  if (cfg.value.visibleColumns.includes(colKey)) {
    if (cfg.value.visibleColumns.length > 1) {
      cfg.value.visibleColumns = cfg.value.visibleColumns.filter(k => k !== colKey)
    }
  } else {
    cfg.value.visibleColumns = [...cfg.value.visibleColumns, colKey]
  }
}

const onChartSelectGroup = ({ group, subGroup = '' }) => {
  if (drill.value.group === group && drill.value.subGroup === subGroup) {
    drill.value = { group: '', subGroup: '' }
  } else {
    drill.value = { group, subGroup }
  }
}

const displayedDetailRows = computed(() => {
  let rows = ev.value.filteredRows
  if (drill.value.group && !drill.value.group.startsWith('Pozostałe (')) {
    const gKey = cfg.value.groupBy
    rows = rows.filter(r => (String(r[gKey] ?? '').trim() || 'Brak / Nieokreślone') === drill.value.group)
  }
  if (drill.value.subGroup && ev.value.subKeyField) {
    const sKey = ev.value.subKeyField
    rows = rows.filter(r => (String(r[sKey] ?? '').trim() || 'Brak') === drill.value.subGroup)
  }
  return rows
})

const copyTextWithToast = (val) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => {
    showToast(`Skopiowano: ${val}`, 1800)
  })
}

const copySummaryToClipboard = async () => {
  await store.copyEvaluationToClipboard(ev.value, 'SUMMARY')
  showToast('Skopiowano zestawienie grup do schowka!')
}

const copyDetailsToClipboard = async () => {
  await store.copyEvaluationToClipboard({ ...ev.value, filteredRows: displayedDetailRows.value }, 'DETAILS')
  showToast('Skopiowano tabelę do schowka (Ctrl+V w Excelu)!')
}

const handleExportAccountingPack = async () => {
  const res = await store.exportEvaluationToGoogleSheet(ev.value, 'ACCOUNTING_PACK')
  if (res?.success && res.url) {
    window.open(res.url, '_blank')
    showToast('Wygenerowano Pakiet Księgowy 3w1 w Google Sheets!')
  } else if (res?.fallbackCsv) {
    showToast('Pobrano zestawienie w pliku .CSV!')
  } else if (res && !res.success) {
    showToast(res.error || 'Błąd generowania pakietu dla księgowości.', 3400)
  }
}

const handleExportCurrentSheet = async () => {
  const res = await store.exportEvaluationToGoogleSheet(ev.value, 'CUSTOM', activeModelTitle.value)
  if (res?.success && res.url) {
    window.open(res.url, '_blank')
    showToast('Utworzono Arkusz Google z aktywnego raportu!')
  } else if (res?.fallbackCsv) {
    showToast('Pobrano raport w pliku .CSV!')
  } else if (res && !res.success) {
    showToast(res.error || 'Błąd eksportu arkusza.', 3400)
  }
}

const formatValueByUnit = (val, unit = '') => {
  const n = Number(val) || 0
  if (unit === 'EUR') return `€ ${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (unit === 'PLN') return `${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PLN`
  const formatted = Number.isInteger(n) ? n.toLocaleString('pl-PL') : n.toLocaleString('pl-PL', { maximumFractionDigits: 2 })
  return unit ? `${formatted} ${unit}` : formatted
}

watch(() => store.activeCategory, () => {
  drill.value = { group: '', subGroup: '' }
})

watch(() => settingsStore.cloudSyncVersion, () => {
  store.loadAnalyticsUiConfig()
})

let silentSyncTimer = null

onMounted(() => {
  store.loadAnalyticsUiConfig()
  store.fetchAnalyticsData(hasAnyDatasetRows.value)

  silentSyncTimer = setInterval(() => {
    const busy =
      store.isExportingSheet ||
      store.isSavingModel ||
      showStudioModal.value ||
      showStandalonePdfModal.value ||
      confirmModal.value.show ||
      Boolean(openPopover.value) ||
      isChannelBusy('analytics_models')

    if (!busy) {
      store.fetchAnalyticsData(true)
    }
  }, 60000)
})

onUnmounted(() => {
  if (silentSyncTimer) {
    clearInterval(silentSyncTimer)
    silentSyncTimer = null
  }
})
</script>

<style scoped>
.analytics-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.analytics-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.analytics-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.analytics-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }

@keyframes analyticsPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes analyticsBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.analytics-card) { animation: analyticsPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.analytics-card) { animation: analyticsBreathe 5s ease-in-out infinite; }
</style>