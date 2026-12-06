<template>
  <div :style="accentCssVars" class="w-full max-w-full min-w-0 flex-1 flex flex-col gap-4">

    <!-- ================================================================ -->
    <!-- TRYB 1: WYKRES I ANALIZA (INTERAKTYWNY KOKPIT BI)                -->
    <!-- ================================================================ -->
    <template v-if="workspaceMode === 'dashboard'">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 w-full min-w-0">

        <!-- Karta Głównej Wizualizacji -->
        <div
          class="analytics-card lg:col-span-8 rounded-2xl border shadow-sm p-4 sm:p-5 flex flex-col justify-between min-w-0 transition-colors"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div
            class="flex items-center justify-between gap-3 border-b pb-3.5 mb-2 flex-wrap"
            :class="isDark ? 'border-slate-800' : 'border-slate-100'"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-sm font-black uppercase tracking-tight truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ activeModelTitle }}
                </h2>
                <button
                  v-if="drill.group"
                  type="button"
                  @click="$emit('clear-drill')"
                  class="px-2.5 py-0.5 rounded-lg bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-2xs hover:brightness-95"
                >
                  <span>Filtr: {{ drill.group }}{{ drill.subGroup ? ` • ${drill.subGroup}` : '' }}</span>
                  <span>✕</span>
                </button>
              </div>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Kliknij dowolny słupek, wycinek lub komórkę macierzy, aby odfiltrować tabelę szczegółową poniżej.
              </p>
            </div>

            <!-- Szybki przełącznik typu wykresu -->
            <div
              class="flex items-center gap-1 p-1 rounded-xl border shrink-0 max-w-full overflow-x-auto no-scrollbar"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
            >
              <button
                v-for="qt in QUICK_CHARTS"
                :key="qt.id"
                type="button"
                @click="cfg.chartType = qt.id"
                class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer hidden xl:inline-block shrink-0"
                :class="cfg.chartType === qt.id
                  ? 'bg-[var(--acc)] text-white shadow-2xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800')"
              >
                {{ qt.short }}
              </button>
              <select
                v-model="cfg.chartType"
                class="h-7 px-2 rounded-lg border text-[10.5px] font-black focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
              >
                <option v-for="ct in CHART_TYPES_META" :key="ct.id" :value="ct.id">{{ ct.label }}</option>
              </select>
            </div>
          </div>

          <AnalyticsChart
            :series="ev.series"
            :subSeriesKeys="ev.subSeriesKeys"
            :chartType="cfg.chartType"
            :colorTheme="cfg.colorTheme"
            :unit="ev.primaryMetricDef?.unit || ''"
            :secondaryUnit="ev.secondaryMetricDef?.unit || ''"
            :primaryLabel="ev.primaryMetricDef?.label || ''"
            :secondaryLabel="ev.secondaryMetricDef?.label || ''"
            :targetLine="cfg.targetLine"
            :targetLabel="cfg.targetLabel"
            :showDataLabels="cfg.showDataLabels"
            :showGrid="cfg.showGrid"
            :selectedGroup="drill.group"
            :selectedSubGroup="drill.subGroup"
            @select-group="$emit('select-group', $event)"
          />
        </div>

        <!-- Karta Rankingowa Zestawienia Grup (ze wzmocnioną zebrą) -->
        <div
          class="analytics-card lg:col-span-4 rounded-2xl border shadow-sm flex flex-col overflow-hidden max-h-[430px] min-w-0 transition-colors"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div
            class="px-4 sm:px-5 py-3.5 border-b flex items-center justify-between shrink-0"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-100 bg-slate-50/70'"
          >
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                Zestawienie grup
              </span>
              <span class="ml-1.5 text-[10px] font-mono font-bold text-slate-400">({{ ev.series.length }})</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                @click="$emit('copy-summary')"
                class="px-2.5 py-1 rounded-lg border text-[10px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
              >
                Kopiuj
              </button>
              <button
                type="button"
                @click="$emit('csv-summary')"
                class="px-2.5 py-1 rounded-lg border text-[10px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
              >
                CSV
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto list-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <div v-if="ev.series.length === 0" class="py-16 text-center text-xs font-bold text-slate-400">
              Brak grup dla wybranych kryteriów.
            </div>
            <div
              v-for="(row, rIdx) in ev.series"
              :key="row.label"
              @click="$emit('select-group', { group: row.label, subGroup: '' })"
              class="px-4 py-2.5 cursor-pointer transition-colors hover:bg-[var(--acc-soft)]"
              :class="getGroupZebraClass(row.label, rIdx)"
            >
              <div class="flex items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-[10px] font-mono font-black text-slate-400 w-5 shrink-0">{{ rIdx + 1 }}.</span>
                  <span class="font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="row.label">
                    {{ row.label }}
                  </span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="font-mono font-black whitespace-nowrap" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ formatValueByUnit(row.value, ev.primaryMetricDef?.unit) }}
                  </span>
                  <span class="text-[10px] font-mono font-bold text-[var(--acc)] w-11 text-right">{{ row.sharePct }}%</span>
                </div>
              </div>
              <div class="mt-1.5 flex items-center gap-2">
                <div class="flex-1 h-1.5 rounded-full overflow-hidden" :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-200/80'">
                  <div class="h-full rounded-full bg-[var(--acc)] transition-all duration-300" :style="{ width: `${Math.max(2, row.sharePct)}%` }"></div>
                </div>
                <span class="text-[9.5px] font-mono font-semibold text-slate-400 shrink-0">{{ row.count }} poz.</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </template>

    <!-- ================================================================ -->
    <!-- TRYB 3: BIBLIOTEKA WSZYSTKICH MODELI (42 WBUDOWANE + WŁASNE)     -->
    <!-- ================================================================ -->
    <template v-else-if="workspaceMode === 'gallery'">
      <div
        v-if="galleryModels.length === 0"
        class="analytics-card p-12 text-center font-bold text-slate-400 rounded-2xl border shadow-sm"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        Brak modeli analitycznych spełniających wpisane kryteria wyszukiwania.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div
          v-for="(mod, mIdx) in galleryModels"
          :key="mod.id"
          @click="$emit('launch-model', mod)"
          class="analytics-card rounded-2xl border p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 group"
          :class="activeModelId === mod.id
            ? 'border-[var(--acc)] ring-1 ring-[var(--acc-border)] bg-[var(--acc-soft)]'
            : (isDark
              ? (mIdx % 2 === 0 ? 'bg-slate-900 border-slate-800 hover:border-[var(--acc)]' : 'bg-slate-800/90 border-slate-700 hover:border-[var(--acc)]')
              : (mIdx % 2 === 0 ? 'bg-white border-slate-200/80 hover:border-[var(--acc)]' : 'bg-slate-100/90 border-slate-300/80 hover:border-[var(--acc)]'))"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-2 flex-wrap">
              <span
                class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                :class="isDark ? 'bg-[#0b1120] text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200/80'"
              >
                {{ mod.category }}
              </span>
              <div class="flex items-center gap-1.5">
                <span
                  v-if="mod.isDynamic"
                  class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase"
                  :class="isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'"
                >
                  Dynamiczny
                </span>
                <span class="px-2 py-0.5 rounded-md bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] text-[9px] font-black uppercase">
                  {{ getChartLabel(mod.config?.chartType) }}
                </span>
              </div>
            </div>

            <h3
              class="text-sm font-black group-hover:text-[var(--acc)] transition-colors leading-snug"
              :class="isDark ? 'text-slate-100' : 'text-slate-800'"
            >
              {{ mod.name }}
            </h3>
            <p class="text-[11px] font-semibold text-slate-400 mt-1">
              Źródło: {{ getDatasetShortName(mod.config?.dataset) }}
            </p>
          </div>

          <div
            class="pt-3 border-t flex items-center justify-between gap-2"
            :class="isDark ? 'border-slate-800' : 'border-slate-200/70'"
          >
            <span class="text-[11px] font-black text-[var(--acc)] uppercase tracking-wider">Otwórz analizę →</span>
            <div class="flex items-center gap-1" @click.stop>
              <button
                type="button"
                @click="$emit('edit-model', mod)"
                class="px-2.5 py-1 rounded-lg border hover:border-[var(--acc)] hover:text-[var(--acc)] text-[10px] font-extrabold transition-colors cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
              >
                {{ mod.isBuiltIn ? 'Klonuj w Studiu' : 'Edytuj' }}
              </button>
              <button
                v-if="!mod.isBuiltIn"
                type="button"
                @click="$emit('delete-model', mod)"
                class="px-2 py-1 rounded-lg border hover:border-rose-400 text-[10px] font-extrabold text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ================================================================ -->
    <!-- WSPÓLNA TABELA DANYCH SZCZEGÓŁOWYCH (DASHBOARD ORAZ SHEET)       -->
    <!-- ================================================================ -->
    <div
      v-if="workspaceMode === 'dashboard' || workspaceMode === 'sheet'"
      class="analytics-card w-full max-w-full min-w-0 overflow-hidden rounded-2xl border shadow-sm flex flex-col transition-colors"
      :class="[
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80',
        workspaceMode === 'sheet' ? 'flex-1' : ''
      ]"
    >
      <!-- Nagłówek sekcji rekordów -->
      <div
        class="px-4 sm:px-5 py-3.5 rounded-t-2xl border-b flex items-center justify-between flex-wrap gap-3"
        :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-100 bg-slate-50/60'"
      >
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
            Rekordy raportu ({{ displayedDetailRows.length }})
          </span>
          <button
            v-if="drill.group"
            type="button"
            @click="$emit('clear-drill')"
            class="px-2.5 py-1 rounded-lg bg-[var(--acc)] text-white text-[10px] font-black flex items-center gap-1.5 cursor-pointer hover:brightness-95"
          >
            <span>Zawężono do grupy: {{ drill.group }}{{ drill.subGroup ? ` • ${drill.subGroup}` : '' }}</span>
            <span>✕</span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="$emit('copy-details')"
            class="h-8 px-3 rounded-xl border text-[11px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
            :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
          >
            Kopiuj do Excela
          </button>
          <button
            type="button"
            @click="$emit('csv-details')"
            class="h-8 px-3 rounded-xl border text-[11px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
            :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
          >
            Pobierz CSV
          </button>
        </div>
      </div>

      <!-- A. WIDOK KART MOBILNYCH (< 768px — ZE WZMOCNIONĄ ZEBRĄ) -->
      <div class="md:hidden divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
        <div v-if="paginatedDetailRows.length === 0" class="p-10 text-center text-slate-400 font-bold text-xs">
          Brak rekordów spełniających kryteria aktywnego raportu.
        </div>

        <div
          v-for="(r, mIdx) in paginatedDetailRows"
          :key="'m_an_' + mIdx"
          class="p-3.5 space-y-2 text-xs"
          :class="getDetailZebraClass(mIdx)"
        >
          <div class="grid grid-cols-2 gap-x-3 gap-y-1.5">
            <div
              v-for="col in ev.tableColumns"
              :key="'mc_' + col.key"
              class="min-w-0"
              :class="col.type === 'text' && String(r[col.key] || '').length > 28 ? 'col-span-2' : ''"
            >
              <span class="block text-[9px] font-black uppercase tracking-wider text-slate-400 truncate">{{ col.label }}</span>

              <a
                v-if="col.type === 'link' && r[col.key]"
                :href="r[col.key]"
                target="_blank"
                rel="noopener noreferrer"
                class="mt-0.5 inline-block px-2 py-0.5 rounded border text-[9.5px] font-black uppercase"
                :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
              >
                PDF ↗
              </a>
              <span
                v-else-if="col.type === 'money_eur'"
                class="font-mono font-black"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
              >
                {{ Number(r[col.key] || 0).toFixed(2) }} €
              </span>
              <span
                v-else-if="col.type === 'money_pln'"
                class="font-mono font-black"
                :class="Number(r[col.key] || 0) < 0 ? 'text-rose-500' : (isDark ? 'text-slate-100' : 'text-slate-800')"
              >
                {{ Number(r[col.key] || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł
              </span>
              <span
                v-else-if="col.type === 'code'"
                @click="r[col.key] && r[col.key] !== '-' ? $emit('copy-cell', r[col.key]) : null"
                class="font-mono font-black text-[var(--acc)] truncate block cursor-pointer"
              >
                {{ r[col.key] || '-' }}
              </span>
              <span
                v-else-if="col.type === 'badge'"
                class="mt-0.5 px-2 py-0.5 rounded text-[9px] font-black uppercase border inline-block"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                :style="getPillInlineStyle(r[col.key])"
              >
                {{ r[col.key] || '-' }}
              </span>
              <span v-else class="font-semibold truncate block" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                {{ r[col.key] ?? '-' }}
              </span>
            </div>
          </div>
        </div>

        </div>

      <!-- B. WIDOK TABELI DESKTOPOWEJ (>= 768px — PEŁNA WYSOKOŚĆ Z CIĄGŁYM INFINITY SCROLLEM W DÓŁ) -->
      <div
        ref="desktopTableWrapRef"
        class="hidden md:block w-full max-w-full overflow-x-auto list-scrollbar relative"
      >
        <table
          class="w-full text-left border-collapse select-none text-[11.5px]"
          :class="ev.tableColumns.length <= 10 ? 'table-fixed' : 'table-auto'"
        >
          <colgroup v-if="ev.tableColumns.length <= 10">
            <col
              v-for="col in ev.tableColumns"
              :key="'cg_' + col.key"
              :style="getCompactColWidthStyle(col)"
            />
          </colgroup>

          <thead
            class="border-b text-[9.5px] font-black uppercase tracking-wider sticky top-0 z-[40] shadow-xs"
            :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
          >
            <tr>
              <th
                v-for="col in ev.tableColumns"
                :key="col.key"
                @click="sortDetailBy(col.key)"
                class="py-2.5 px-2.5 border-r last:border-r-0 leading-tight cursor-pointer transition-colors align-middle"
                :class="[
                  isDark ? 'border-slate-800 hover:bg-slate-900' : 'border-slate-200/70 hover:bg-slate-200/60',
                  ['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right whitespace-nowrap' : 'whitespace-normal max-w-[145px]'
                ]"
              >
                <span>{{ col.label }}</span>
                <span v-if="tableSort.key === col.key" class="ml-1 text-[var(--acc)]">
                  {{ tableSort.dir === 'asc' ? '▲' : '▼' }}
                </span>
              </th>
            </tr>
          </thead>

          <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <tr v-if="paginatedDetailRows.length === 0">
              <td :colspan="ev.tableColumns.length || 1" class="p-12 text-center text-slate-400 font-bold">
                Brak rekordów spełniających kryteria aktywnego raportu.
              </td>
            </tr>

            <tr
              v-for="(r, rIdx) in paginatedDetailRows"
              :key="rIdx"
              class="transition-colors hover:bg-[var(--acc-soft)]"
              :class="getDetailZebraClass(rIdx)"
            >
              <td
                v-for="col in ev.tableColumns"
                :key="col.key"
                class="py-2 px-2.5 border-r last:border-r-0 align-middle"
                :class="[
                  isDark ? 'border-slate-800/80' : 'border-slate-200/60',
                  ['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right font-mono whitespace-nowrap' : 'min-w-0'
                ]"
              >
                <template v-if="col.type === 'link'">
                  <a
                    v-if="r[col.key]"
                    :href="r[col.key]"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase inline-block whitespace-nowrap transition-colors"
                    :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/35' : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'"
                  >
                    PDF ↗
                  </a>
                  <span v-else class="text-slate-400 opacity-50">-</span>
                </template>

                <template v-else-if="col.type === 'money_eur'">
                  <span class="font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ Number(r[col.key] || 0).toFixed(2) }} €
                  </span>
                </template>

                <template v-else-if="col.type === 'money_pln'">
                  <span class="font-black" :class="Number(r[col.key] || 0) < 0 ? 'text-rose-500' : (isDark ? 'text-slate-100' : 'text-slate-800')">
                    {{ Number(r[col.key] || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł
                  </span>
                </template>

                <template v-else-if="col.type === 'code'">
                  <span
                    @click="r[col.key] && r[col.key] !== '-' ? $emit('copy-cell', r[col.key]) : null"
                    class="font-mono font-black transition-colors block max-w-[130px] truncate"
                    :class="[
                      isDark ? 'text-slate-100' : 'text-slate-800',
                      r[col.key] && r[col.key] !== '-' ? 'cursor-pointer hover:text-[var(--acc)]' : ''
                    ]"
                    :title="String(r[col.key] || '')"
                  >
                    {{ r[col.key] || '-' }}
                  </span>
                </template>

                <template v-else-if="col.type === 'badge'">
                  <span
                    class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border max-w-[138px] truncate inline-block align-middle"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    :style="getPillInlineStyle(r[col.key])"
                    :title="String(r[col.key] || '')"
                  >
                    {{ r[col.key] || '-' }}
                  </span>
                </template>

                <template v-else>
                  <span
                    class="font-semibold block truncate"
                    :class="[
                      isDark ? 'text-slate-200' : 'text-slate-700',
                      ev.tableColumns.length > 10 ? 'max-w-[180px] xl:max-w-[220px]' : 'w-full'
                    ]"
                    :title="String(r[col.key] ?? '')"
                  >
                    {{ r[col.key] ?? '-' }}
                  </span>
                </template>
              </td>
            </tr>
          </tbody>

          <!-- Przyklejony wiersz podsumowania sum kolumn liczbowych / walutowych (zawsze widoczny na dole tabeli) -->
          <tfoot
            v-if="displayedDetailRows.length > 0"
            class="border-t-2 text-[11px] font-black sticky bottom-0 z-[30]"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-100 border-slate-300 text-slate-800'"
          >
            <tr>
              <td
                v-for="(col, cIdx) in ev.tableColumns"
                :key="'sum_' + col.key"
                class="py-2.5 px-2.5 whitespace-nowrap"
                :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right font-mono' : ''"
              >
                <template v-if="cIdx === 0">
                  <span class="text-[var(--acc)]">SUMA ({{ displayedDetailRows.length }}):</span>
                </template>
                <template v-else-if="col.type === 'money_eur'">
                  {{ (columnSumsMap[col.key] || 0).toFixed(2) }} €
                </template>
                <template v-else-if="col.type === 'money_pln'">
                  {{ (columnSumsMap[col.key] || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł
                </template>
                <template v-else-if="col.type === 'number'">
                  {{ (columnSumsMap[col.key] || 0).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) }}
                </template>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Wspólny czujnik i pasek ciągłego doczytywania w dół (Infinity Scroll dla PC i Mobile) -->
      <div
        v-if="hasMoreDetailRows"
        ref="infiniteSentinelRef"
        class="px-4 py-3 border-t flex items-center justify-between gap-3 text-[11px] font-bold"
        :class="isDark ? 'bg-[#0b1120]/70 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
      >
        <span>
          Wyświetlono <strong class="font-mono text-[var(--acc)]">{{ paginatedDetailRows.length }}</strong> z <strong class="font-mono">{{ sortedDetailRows.length }}</strong> rekordów
        </span>
        <button
          type="button"
          @click="loadMoreRowsSilently"
          class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
        >
          Wczytaj kolejne +{{ Math.min(PAGE_BATCH_SIZE, sortedDetailRows.length - paginatedDetailRows.length) }}
        </button>
      </div>

    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { CHART_TYPES_META, DATASET_SCHEMAS } from '../../stores/useAnalyticsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import AnalyticsChart from './AnalyticsChart.vue'

const QUICK_CHARTS = [
  { id: 'BAR', short: 'Słupki' },
  { id: 'STACKED_BAR', short: '2D' },
  { id: 'HBAR', short: 'Ranking' },
  { id: 'PARETO', short: 'Pareto' },
  { id: 'COMBO', short: 'Combo' },
  { id: 'AREA', short: 'Trend' },
  { id: 'HEATMAP', short: 'Tabela 2D' }
]

const props = defineProps({
  workspaceMode: { type: String, default: 'dashboard' },
  cfg: { type: Object, required: true },
  ev: { type: Object, required: true },
  activeModelId: { type: String, default: '' },
  activeModelTitle: { type: String, default: '' },
  drill: { type: Object, default: () => ({ group: '', subGroup: '' }) },
  displayedDetailRows: { type: Array, default: () => [] },
  galleryModels: { type: Array, default: () => [] }
})

defineEmits([
  'select-group', 'clear-drill',
  'copy-summary', 'csv-summary',
  'copy-details', 'csv-details', 'copy-cell',
  'launch-model', 'edit-model', 'delete-model'
])

const { isDark, accentCssVars } = useModalIntelligence()

const PAGE_BATCH_SIZE = 100
const detailLimit = ref(PAGE_BATCH_SIZE)
const tableSort = ref({ key: '', dir: 'desc' })
const desktopTableWrapRef = ref(null)
const infiniteSentinelRef = ref(null)

const getCompactColWidthStyle = (col) => {
  if (col.type === 'link') return { width: '64px' }
  if (col.type === 'number') return { width: '72px' }
  if (col.key === 'date' || col.key === 'month' || col.key === 'quarter') return { width: '92px' }
  if (col.type === 'code') return { width: '104px' }
  if (col.type === 'badge') return { width: '116px' }
  if (col.type === 'money_eur' || col.type === 'money_pln') return { width: '112px' }
  return { width: 'auto' }
}

const getGroupZebraClass = (label, rIdx) => {
  if (props.drill.group === label) {
    return 'bg-[var(--acc-soft)] border-l-4 border-l-[var(--acc)]'
  }
  if (isDark.value) {
    return rIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  }
  return rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
}

const getDetailZebraClass = (rIdx) => {
  if (isDark.value) return rIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  return rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
}

const sortedDetailRows = computed(() => {
  const rows = props.displayedDetailRows || []
  if (!tableSort.value.key) return rows
  const k = tableSort.value.key
  const mul = tableSort.value.dir === 'asc' ? 1 : -1
  return [...rows].sort((a, b) => {
    const va = a[k]
    const vb = b[k]
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mul
    return String(va ?? '').localeCompare(String(vb ?? ''), 'pl', { numeric: true }) * mul
  })
})

const paginatedDetailRows = computed(() =>
  sortedDetailRows.value.slice(0, detailLimit.value)
)

const hasMoreDetailRows = computed(() =>
  detailLimit.value < sortedDetailRows.value.length
)

let isAppendingBatch = false
let boundScrollRoot = null
let infiniteIo = null

const resolveScrollRoot = () => {
  const anchor = infiniteSentinelRef.value || desktopTableWrapRef.value
  return anchor?.closest?.('.analytics-custom-scrollbar') || null
}

const checkScrollProximityAndLoad = () => {
  if (!hasMoreDetailRows.value) return
  const root = boundScrollRoot || resolveScrollRoot()
  if (!root) return
  if (root.scrollHeight - root.scrollTop - root.clientHeight < 750) {
    loadMoreRowsSilently()
  }
}

const loadMoreRowsSilently = () => {
  if (isAppendingBatch || !hasMoreDetailRows.value) return
  isAppendingBatch = true
  detailLimit.value = Math.min(
    sortedDetailRows.value.length,
    detailLimit.value + PAGE_BATCH_SIZE
  )
  nextTick(() => {
    isAppendingBatch = false
    checkScrollProximityAndLoad()
  })
}

const disconnectInfiniteScroll = () => {
  if (infiniteIo) {
    infiniteIo.disconnect()
    infiniteIo = null
  }
  if (boundScrollRoot) {
    boundScrollRoot.removeEventListener('scroll', checkScrollProximityAndLoad)
    boundScrollRoot = null
  }
}

const setupInfiniteScroll = () => {
  disconnectInfiniteScroll()
  const sentinelEl = infiniteSentinelRef.value
  const root = resolveScrollRoot()

  if (root) {
    boundScrollRoot = root
    boundScrollRoot.addEventListener('scroll', checkScrollProximityAndLoad, { passive: true })
  }

  if (sentinelEl && typeof IntersectionObserver !== 'undefined') {
    infiniteIo = new IntersectionObserver(
      (entries) => {
        if (entries.some(en => en.isIntersecting)) {
          loadMoreRowsSilently()
        }
      },
      { root: root || null, rootMargin: '850px 0px' }
    )
    infiniteIo.observe(sentinelEl)
  }

  checkScrollProximityAndLoad()
}

watch(infiniteSentinelRef, () => {
  nextTick(() => setupInfiniteScroll())
})

watch(
  () => [
    props.workspaceMode,
    props.activeModelId,
    props.drill.group,
    props.drill.subGroup,
    props.cfg?.dataset,
    props.cfg?.dynamicPeriod,
    tableSort.value.key,
    tableSort.value.dir
  ],
  () => {
    detailLimit.value = PAGE_BATCH_SIZE
    nextTick(() => setupInfiniteScroll())
  }
)

onMounted(() => {
  nextTick(() => setupInfiniteScroll())
})

onBeforeUnmount(() => {
  disconnectInfiniteScroll()
})

const sortDetailBy = (colKey) => {
  if (tableSort.value.key === colKey) {
    tableSort.value.dir = tableSort.value.dir === 'asc' ? 'desc' : 'asc'
  } else {
    tableSort.value = { key: colKey, dir: 'desc' }
  }
}

// Jednokrotne zbuforowane sumowanie wszystkich kolumn liczbowych / walutowych (zamiast O(N*M) w każdym renderze)
const columnSumsMap = computed(() => {
  const sums = {}
  const numCols = (props.ev?.tableColumns || []).filter(c => ['money_pln', 'money_eur', 'number'].includes(c.type))
  if (numCols.length === 0) return sums

  numCols.forEach(c => { sums[c.key] = 0 })
  const rows = props.displayedDetailRows || []
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    for (let j = 0; j < numCols.length; j++) {
      const k = numCols[j].key
      sums[k] += Number(r[k]) || 0
    }
  }
  return sums
})

const formatValueByUnit = (val, unit = '') => {
  const n = Number(val) || 0
  if (unit === 'EUR') return `€ ${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (unit === 'PLN') return `${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł`
  const formatted = Number.isInteger(n) ? n.toLocaleString('pl-PL') : n.toLocaleString('pl-PL', { maximumFractionDigits: 2 })
  return unit ? `${formatted} ${unit}` : formatted
}

const getChartLabel = (typeId) =>
  CHART_TYPES_META.find(c => c.id === typeId)?.label || 'Słupkowy'

const getDatasetShortName = (dsKey) =>
  (DATASET_SCHEMAS[dsKey]?.label || dsKey || '').split('(')[0].trim()

const getPillInlineStyle = (rawVal) => {
  const v = String(rawVal || '').toUpperCase()
  if (
    v === 'EEP' || v === 'TAK' || v === 'OK' ||
    (v.includes('ROZLICZONE') && !v.includes('WSTĘPN') && !v.includes('NIEROZLICZONE') && !v.includes('DO ROZLICZENIA')) ||
    v === 'ZAAKCEPTOWANA' || v === 'ZREALIZOWANO' || v === 'SPRAWNA'
  ) {
    return 'background-color: rgba(16, 185, 129, 0.22); border-color: rgba(16, 185, 129, 0.56);'
  }
  if (v === 'EKOEN' || v.includes('WSTĘPN') || v.includes('WYSŁANA') || v.includes('WIZYTA')) {
    return 'background-color: rgba(14, 165, 233, 0.20); border-color: rgba(14, 165, 233, 0.54);'
  }
  if (v === 'NIE' || v.includes('BRAK RAPORTU') || v.includes('NISKI') || v.includes('AWARIA') || v.includes('ANULOW')) {
    return 'background-color: rgba(239, 68, 68, 0.22); border-color: rgba(239, 68, 68, 0.56);'
  }
  return 'background-color: rgba(245, 158, 11, 0.22); border-color: rgba(245, 158, 11, 0.56);'
}
</script>

<style scoped>
.list-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.list-scrollbar::-webkit-scrollbar-track { background: transparent; }
.list-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.list-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>