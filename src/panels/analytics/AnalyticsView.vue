<template>
  <div class="w-full h-full bg-[#f4f6f8] overflow-y-auto overflow-x-hidden analytics-scrollbar font-sans">
    <div class="w-full flex flex-col pb-16 min-h-full">

      <!-- ================================================================ -->
      <!-- 1. GÓRNY PASEK CENTRUM ANALITYKI I RAPORTÓW                      -->
      <!-- ================================================================ -->
      <div class="bg-white border-b border-slate-200/80 px-8 py-5 shrink-0">
        <div class="flex items-start justify-between flex-wrap gap-4">
          <div>
            <div class="flex items-center gap-2.5 flex-wrap">
              <h1 class="text-xl font-black text-slate-800 tracking-tight">Analityka i Raporty</h1>
              <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-[#eaf5e9] text-[#499b3a] border border-[#58b347]/30 flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 rounded-full bg-[#58b347] animate-pulse"></span>
                <span>Live Sync 60s</span>
              </span>
              <span v-if="store.lastSyncTime" class="text-[10.5px] font-mono font-bold text-slate-400">
                ({{ store.lastSyncTime }})
              </span>
            </div>
            <p class="text-xs text-slate-500 font-medium mt-0.5">
              42 gotowe modele analityczne, tabele przestawne 2D, kreator własnych wykresów oraz pakiety dla księgowości.
            </p>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <!-- Kurs EUR NBP -->
            <div class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-1.5 text-[11px] font-bold text-slate-600">
              <span>1 EUR =</span>
              <input
                v-model.number="store.nbpRate"
                type="number"
                step="0.0001"
                class="w-16 bg-white border border-slate-200 rounded-md px-1.5 py-0.5 text-center font-mono font-black text-[#499b3a] focus:outline-none focus:border-[#58b347]"
              />
              <span>PLN</span>
            </div>

            <!-- Przycisk otwarcia Studia (Nowy wykres / raport) -->
            <button
              type="button"
              @click="openStudioNew"
              class="h-9 px-4 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider shadow-sm shadow-[#58b347]/25 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <span>+ Nowy Wykres / Raport</span>
            </button>

            <!-- Edycja aktywnego modelu w Studiu -->
            <button
              type="button"
              @click="openStudioEditCurrent"
              class="h-9 px-3.5 rounded-xl border border-slate-300 bg-white hover:border-[#58b347] text-slate-700 hover:text-[#499b3a] text-xs font-extrabold transition-colors cursor-pointer"
            >
              Konfiguruj / Edytuj
            </button>

            <!-- Generator Protokołów 5.1-5.4 / Raportów PDF -->
            <button
              type="button"
              @click="showStandalonePdfModal = true"
              class="h-9 px-3.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-extrabold transition-colors cursor-pointer"
            >
              + Protokół PDF
            </button>

            <!-- 3-zakładkowy Pakiet dla Księgowości -->
            <button
              type="button"
              :disabled="store.isExportingSheet"
              @click="handleExportAccountingPack"
              class="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider shadow-xs transition-all cursor-pointer disabled:opacity-50"
              title="Generuje Arkusz Google z 3 zakładkami: Podsumowanie + EEP (EUR) + EKOEN (PLN)"
            >
              {{ store.isExportingSheet ? 'Generowanie...' : 'Pakiet Księgowy (Sheets)' }}
            </button>

            <!-- Menu szybkiego eksportu aktywnego widoku -->
            <button
              type="button"
              :disabled="store.isExportingSheet"
              @click="handleExportCurrentSheet"
              class="h-9 px-3 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              Sheets ↗
            </button>

            <button
              type="button"
              @click="store.exportEvaluationToCsv(ev, 'DETAILS', activeModelTitle)"
              class="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-extrabold cursor-pointer"
            >
              CSV
            </button>
          </div>
        </div>

        <!-- ZAKŁADKI KATEGORII MODELI -->
        <div class="mt-4 pt-3 border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            v-for="cat in CATEGORY_TABS"
            :key="cat.id"
            type="button"
            @click="switchCategory(cat.id)"
            class="px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5"
            :class="store.activeCategory === cat.id
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'"
          >
            <span>{{ cat.label }}</span>
            <span
              class="px-1.5 py-0.2 rounded-md text-[9.5px] font-mono"
              :class="store.activeCategory === cat.id ? 'bg-white/20 text-white' : 'bg-white text-slate-500'"
            >
              {{ getModelsInCategory(cat.id).length }}
            </span>
          </button>
        </div>

        <!-- KARTY WYBORU KONKRETNEGO MODELU W WYBRANEJ KATEGORII -->
        <div class="mt-2.5 flex items-center gap-2 flex-wrap">
          <div v-if="modelsInActiveCategory.length === 0" class="text-xs font-semibold text-slate-400 py-1">
            Brak zapisanych własnych modeli w tej kategorii — kliknij <strong>„+ Nowy Wykres / Raport”</strong>, aby stworzyć własny szablon.
          </div>

          <button
            v-for="mod in modelsInActiveCategory"
            :key="mod.id"
            type="button"
            @click="selectPresetModel(mod)"
            class="px-3 py-1.5 rounded-xl text-[11.5px] font-extrabold border transition-all flex items-center gap-1.5 cursor-pointer"
            :class="store.activeModelId === mod.id
              ? 'bg-[#58b347] text-white border-[#58b347] shadow-xs'
              : 'bg-white text-slate-700 border-slate-200 hover:border-[#58b347]/60'"
          >
            <span
              v-if="mod.isDynamic"
              class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase tracking-wider"
              :class="store.activeModelId === mod.id ? 'bg-white/25 text-white' : 'bg-sky-50 text-sky-700 border border-sky-200'"
              title="Model dynamiczny — zakres dat przesuwa się automatycznie z kalendarzem"
            >
              DYN
            </span>
            <span>{{ mod.name }}</span>
          </button>
        </div>

        <!-- SZYBKI PASEK OKRESU DAT NA EKRANIE GŁÓWNYM -->
        <div v-if="ev.schema.dateField" class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">Okno czasu:</span>
            <button
              v-for="dp in quickPeriodButtons"
              :key="dp.id"
              type="button"
              @click="cfg.dynamicPeriod = dp.id"
              class="px-2.5 py-1 rounded-lg border text-[10.5px] font-bold cursor-pointer transition-colors"
              :class="cfg.dynamicPeriod === dp.id ? 'bg-slate-800 text-white border-slate-800' : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-white'"
            >
              {{ dp.short }}
            </button>

            <div v-if="cfg.dynamicPeriod === 'CUSTOM'" class="flex items-center gap-1.5 ml-1">
              <input v-model="cfg.dateFrom" type="date" class="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700" />
              <span class="text-slate-400">—</span>
              <input v-model="cfg.dateTo" type="date" class="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700" />
            </div>
            <span v-else-if="ev.dateBounds.from" class="ml-2 text-[11px] font-mono font-bold text-[#499b3a]">
              {{ ev.dateBounds.from }} → {{ ev.dateBounds.to }}
            </span>
          </div>

          <label class="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 cursor-pointer select-none">
            <input type="checkbox" v-model="cfg.cumulative" class="rounded accent-[#58b347]" />
            <span>Narastająco</span>
          </label>
        </div>
      </div>

      <!-- SZKIELET TYLKO PRZY PIERWSZYM OTWARCIU -->
      <div v-if="store.isLoading" class="px-8 py-16 text-center text-slate-400 font-bold animate-pulse">
        Inicjalizacja hurtowni danych EKOEN BI...
      </div>

      <template v-else>
        <!-- ============================================================== -->
        <!-- 2. KAFELKI KPI AKTYWNEGO RAPORTU                               -->
        <!-- ============================================================== -->
        <div class="px-8 pt-5 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <div class="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-[#58b347] p-4 shadow-2xs">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">{{ ev.primaryMetricDef?.label }}</div>
            <div class="text-xl font-black font-mono text-slate-900 mt-1">
              {{ formatValueByUnit(ev.totals.primaryTotal, ev.primaryMetricDef?.unit) }}
            </div>
            <div class="text-[11px] font-semibold text-slate-400 mt-0.5 truncate">{{ ev.schema.label.split('(')[0] }}</div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-sky-500 p-4 shadow-2xs">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Analizowane rekordy</div>
            <div class="text-xl font-black font-mono text-sky-700 mt-1">{{ ev.totals.rowCount }}</div>
            <div class="text-[11px] font-semibold text-slate-400 mt-0.5">Grupy na wykresie: {{ ev.series.length }}</div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-amber-500 p-4 shadow-2xs">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400 truncate">
              {{ ev.secondaryMetricDef ? ev.secondaryMetricDef.label : 'Średnia na grupę' }}
            </div>
            <div class="text-xl font-black font-mono text-amber-700 mt-1">
              <template v-if="ev.secondaryMetricDef">
                {{ formatValueByUnit(ev.totals.secondaryTotal, ev.secondaryMetricDef.unit) }}
              </template>
              <template v-else>
                {{ formatValueByUnit(ev.series.length ? (ev.totals.primaryTotal / ev.series.length) : 0, ev.primaryMetricDef?.unit) }}
              </template>
            </div>
            <div class="text-[11px] font-semibold text-slate-400 mt-0.5">Wskaźnik pomocniczy</div>
          </div>

          <div class="bg-white rounded-2xl border border-slate-200/90 border-l-4 border-l-violet-500 p-4 shadow-2xs">
            <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Lider zestawienia (Top 1)</div>
            <div class="text-sm font-black text-slate-800 truncate mt-1" :title="topLeader?.label || '-'">
              {{ topLeader?.label || '-' }}
            </div>
            <div class="text-[11px] font-mono font-bold text-violet-700 mt-0.5">
              {{ topLeader ? `${formatValueByUnit(topLeader.value, ev.primaryMetricDef?.unit)} (${topLeader.sharePct}%)` : '-' }}
            </div>
          </div>
        </div>

        <!-- ============================================================== -->
        <!-- 3. GŁÓWNY WYKRES INTERAKTYWNY + TABELA PODSUMOWANIA GRUP       -->
        <!-- ============================================================== -->
        <div class="px-8 pt-4 grid grid-cols-1 lg:grid-cols-12 gap-4">

          <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
            <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-2 flex-wrap">
              <div>
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-800">{{ activeModelTitle }}</h2>
                <p class="text-[10.5px] font-semibold text-slate-400 mt-0.5">
                  Kliknij element wykresu lub komórkę macierzy, aby zawęzić tabelę rekordów poniżej.
                </p>
              </div>

              <!-- Szybka zmiana typu wizualizacji jednym kliknięciem -->
              <select
                v-model="cfg.chartType"
                class="h-8 px-3 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-black text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer"
              >
                <option v-for="ct in CHART_TYPES_META" :key="ct.id" :value="ct.id">Wykres: {{ ct.label }}</option>
              </select>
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
              @select-group="onChartSelectGroup"
            />
          </div>

          <!-- Prawa tabela zgrupowana -->
          <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs flex flex-col overflow-hidden max-h-[430px]">
            <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0">
              <span class="text-[11px] font-black uppercase tracking-widest text-slate-700">Zestawienie grup</span>
              <div class="flex items-center gap-1.5">
                <button
                  type="button"
                  @click="copySummaryToClipboard"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-extrabold text-slate-600 cursor-pointer"
                >
                  {{ copiedSummaryFlash ? '✓ Skopiowano' : 'Kopiuj' }}
                </button>
                <button
                  type="button"
                  @click="store.exportEvaluationToCsv(ev, 'SUMMARY', activeModelTitle)"
                  class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-extrabold text-slate-600 cursor-pointer"
                >
                  CSV
                </button>
              </div>
            </div>

            <div class="flex-1 overflow-y-auto analytics-scrollbar">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="sticky top-0 bg-slate-50 border-b border-slate-200 text-[9.5px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th class="py-2.5 px-4">Grupa</th>
                    <th class="py-2.5 px-3 text-right">Wartość</th>
                    <th class="py-2.5 px-3 text-right">Poz.</th>
                    <th class="py-2.5 px-4 text-right">Udział</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr
                    v-for="row in ev.series"
                    :key="row.label"
                    @click="onChartSelectGroup({ group: row.label, subGroup: '' })"
                    class="cursor-pointer transition-colors"
                    :class="drill.group === row.label ? 'bg-[#f0f7f1] font-bold' : 'hover:bg-slate-50'"
                  >
                    <td class="py-2 px-4 font-bold text-slate-800 truncate max-w-[160px]" :title="row.label">{{ row.label }}</td>
                    <td class="py-2 px-3 text-right font-mono font-black text-slate-800 whitespace-nowrap">
                      {{ formatValueByUnit(row.value, ev.primaryMetricDef?.unit) }}
                    </td>
                    <td class="py-2 px-3 text-right font-mono text-slate-500">{{ row.count }}</td>
                    <td class="py-2 px-4 text-right font-mono font-bold text-[#499b3a]">{{ row.sharePct }}%</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

        </div>

        <!-- ============================================================== -->
        <!-- 4. TABELA REKORDÓW SZCZEGÓŁOWYCH Z SORTOWANIEM I EKSPORTEM      -->
        <!-- ============================================================== -->
        <div class="px-8 pt-4">
          <div class="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col">

            <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-slate-50/40">
              <div class="flex items-center gap-2.5 flex-wrap">
                <span class="text-xs font-black uppercase tracking-widest text-slate-800">
                  Rekordy źródłowe ({{ displayedDetailRows.length }})
                </span>

                <button
                  v-if="drill.group"
                  type="button"
                  @click="drill = { group: '', subGroup: '' }"
                  class="px-2.5 py-1 rounded-lg bg-[#58b347] text-white text-[10.5px] font-black flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Filtr z wykresu: {{ drill.group }}{{ drill.subGroup ? ` • ${drill.subGroup}` : '' }}</span>
                  <span>✕</span>
                </button>
              </div>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="copyDetailsToClipboard"
                  class="h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-extrabold text-slate-600 cursor-pointer"
                >
                  {{ copiedDetailsFlash ? '✓ Skopiowano tabelę!' : 'Kopiuj do Excela' }}
                </button>

                <div class="relative w-64">
                  <input
                    v-model="store.quickSearch"
                    type="text"
                    placeholder="Szukaj w wynikach raportu..."
                    class="w-full h-8 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347]"
                  />
                  <button
                    v-if="store.quickSearch"
                    type="button"
                    @click="store.quickSearch = ''"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 text-xs font-black cursor-pointer"
                  >✕</button>
                </div>
              </div>
            </div>

            <div class="overflow-x-auto analytics-scrollbar">
              <table class="w-full text-left border-collapse text-xs">
                <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-wider text-slate-500">
                  <tr>
                    <th
                      v-for="col in ev.tableColumns"
                      :key="col.key"
                      @click="sortDetailBy(col.key)"
                      class="py-3 px-4 whitespace-nowrap cursor-pointer hover:bg-slate-100 transition-colors select-none"
                      :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right' : ''"
                    >
                      <span>{{ col.label }}</span>
                      <span v-if="tableSort.key === col.key" class="ml-1 text-[#58b347]">
                        {{ tableSort.dir === 'asc' ? '▲' : '▼' }}
                      </span>
                    </th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-if="paginatedDetailRows.length === 0">
                    <td :colspan="ev.tableColumns.length || 1" class="py-10 text-center text-slate-400 font-bold">
                      Brak rekordów spełniających kryteria wybranego raportu.
                    </td>
                  </tr>
                  <tr v-for="(r, rIdx) in paginatedDetailRows" :key="rIdx" class="hover:bg-slate-50/80">
                    <td
                      v-for="col in ev.tableColumns"
                      :key="col.key"
                      class="py-2.5 px-4 align-middle"
                      :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right font-mono' : ''"
                    >
                      <template v-if="col.type === 'link'">
                        <a
                          v-if="r[col.key]"
                          :href="r[col.key]"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-black uppercase inline-block"
                        >
                          PDF ↗
                        </a>
                        <span v-else class="text-slate-300">-</span>
                      </template>

                      <template v-else-if="col.type === 'money_eur'">
                        <span class="font-black text-emerald-700">{{ Number(r[col.key] || 0).toFixed(2) }} €</span>
                      </template>

                      <template v-else-if="col.type === 'money_pln'">
                        <span class="font-black" :class="Number(r[col.key] || 0) < 0 ? 'text-rose-600' : 'text-slate-800'">
                          {{ Number(r[col.key] || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł
                        </span>
                      </template>

                      <template v-else-if="col.type === 'code'">
                        <span class="font-mono font-black text-slate-800">{{ r[col.key] || '-' }}</span>
                      </template>

                      <template v-else-if="col.type === 'badge'">
                        <span class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase border whitespace-nowrap" :class="getCellBadgeClass(r[col.key])">
                          {{ r[col.key] || '-' }}
                        </span>
                      </template>

                      <template v-else>
                        <span class="font-semibold text-slate-700 block max-w-xs truncate" :title="String(r[col.key] ?? '')">
                          {{ r[col.key] ?? '-' }}
                        </span>
                      </template>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="displayedDetailRows.length > detailLimit" class="p-3.5 border-t border-slate-100 bg-slate-50/50 text-center">
              <button
                type="button"
                @click="detailLimit += 100"
                class="px-5 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-extrabold text-slate-600 cursor-pointer shadow-2xs"
              >
                Pokaż kolejne wiersze ({{ paginatedDetailRows.length }} z {{ displayedDetailRows.length }})
              </button>
            </div>

          </div>
        </div>
      </template>

    </div>

    <!-- STUDIO KREATORA I EDYCJI WYKRESU / RAPORTU (src/modals/AnalyticsModelModal.vue) -->
    <AnalyticsModelModal
      :show="showStudioModal"
      :initialConfig="studioInitialConfig"
      :editingModel="studioEditingModel"
      @close="showStudioModal = false"
      @applied="drill = { group: '', subGroup: '' }"
      @saved="drill = { group: '', subGroup: '' }"
    />

    <!-- SAMODZIELNY GENERATOR PROTOKOŁÓW 5.1-5.4 I RAPORTÓW PDF -->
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
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAnalyticsStore, CATEGORY_TABS, CHART_TYPES_META } from '../../stores/useAnalyticsStore'
import AnalyticsChart from './AnalyticsChart.vue'
import AnalyticsModelModal from '../../modals/AnalyticsModelModal.vue'
import ReportGeneratorModal from '../../modals/ReportGeneratorModal.vue'

const quickPeriodButtons = [
  { id: 'ALL', short: 'Cały okres' },
  { id: 'THIS_MONTH', short: 'Ten miesiąc' },
  { id: 'PREV_MONTH', short: 'Poprz. miesiąc' },
  { id: 'LAST_30_DAYS', short: '30 dni' },
  { id: 'LAST_90_DAYS', short: '90 dni' },
  { id: 'THIS_QUARTER', short: 'Ten kwartał' },
  { id: 'YTD', short: 'YTD (Ten rok)' },
  { id: 'LAST_12_MONTHS', short: '12 mies.' },
  { id: 'CUSTOM', short: 'Od – Do' }
]

const store = useAnalyticsStore()
const cfg = computed(() => store.activeConfig)
const ev = computed(() => store.activeEvaluation)

const drill = ref({ group: '', subGroup: '' })
const detailLimit = ref(100)
const tableSort = ref({ key: '', dir: 'desc' })

const showStudioModal = ref(false)
const studioInitialConfig = ref(null)
const studioEditingModel = ref(null)
const showStandalonePdfModal = ref(false)

const copiedSummaryFlash = ref(false)
const copiedDetailsFlash = ref(false)

const getModelsInCategory = (catId) => {
  if (catId === 'MOJE RAPORTY') {
    return store.customModels
  }
  return store.allModels.filter(m => m.category === catId)
}

const modelsInActiveCategory = computed(() => getModelsInCategory(store.activeCategory))

const switchCategory = (catId) => {
  store.activeCategory = catId
  const list = getModelsInCategory(catId)
  if (list.length > 0 && !list.some(m => m.id === store.activeModelId)) {
    selectPresetModel(list[0])
  }
}

const selectPresetModel = (mod) => {
  drill.value = { group: '', subGroup: '' }
  detailLimit.value = 100
  tableSort.value = { key: '', dir: 'desc' }
  store.applyModel(mod)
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

const onChartSelectGroup = ({ group, subGroup = '' }) => {
  if (drill.value.group === group && drill.value.subGroup === subGroup) {
    drill.value = { group: '', subGroup: '' }
  } else {
    drill.value = { group, subGroup }
  }
  detailLimit.value = 100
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

  if (tableSort.value.key) {
    const k = tableSort.value.key
    const mul = tableSort.value.dir === 'asc' ? 1 : -1
    rows = [...rows].sort((a, b) => {
      const va = a[k]
      const vb = b[k]
      if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * mul
      return String(va ?? '').localeCompare(String(vb ?? ''), 'pl') * mul
    })
  }
  return rows
})

const paginatedDetailRows = computed(() =>
  displayedDetailRows.value.slice(0, detailLimit.value)
)

const sortDetailBy = (colKey) => {
  if (tableSort.value.key === colKey) {
    tableSort.value.dir = tableSort.value.dir === 'asc' ? 'desc' : 'asc'
  } else {
    tableSort.value = { key: colKey, dir: 'desc' }
  }
}

const copySummaryToClipboard = async () => {
  await store.copyEvaluationToClipboard(ev.value, 'SUMMARY')
  copiedSummaryFlash.value = true
  setTimeout(() => { copiedSummaryFlash.value = false }, 2000)
}

const copyDetailsToClipboard = async () => {
  await store.copyEvaluationToClipboard({ ...ev.value, filteredRows: displayedDetailRows.value }, 'DETAILS')
  copiedDetailsFlash.value = true
  setTimeout(() => { copiedDetailsFlash.value = false }, 2000)
}

const handleExportAccountingPack = async () => {
  const res = await store.exportEvaluationToGoogleSheet(ev.value, 'ACCOUNTING_PACK')
  if (res?.success && res.url) window.open(res.url, '_blank')
  else if (res && !res.success) alert(res.error || 'Błąd generowania pakietu dla księgowości.')
}

const handleExportCurrentSheet = async () => {
  const res = await store.exportEvaluationToGoogleSheet(ev.value, 'CUSTOM', activeModelTitle.value)
  if (res?.success && res.url) window.open(res.url, '_blank')
  else if (res && !res.success) alert(res.error || 'Błąd eksportu arkusza.')
}

const formatValueByUnit = (val, unit = '') => {
  const n = Number(val) || 0
  if (unit === 'EUR') return `€ ${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  if (unit === 'PLN') return `${n.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PLN`
  const formatted = Number.isInteger(n) ? n.toLocaleString('pl-PL') : n.toLocaleString('pl-PL', { maximumFractionDigits: 2 })
  return unit ? `${formatted} ${unit}` : formatted
}

const getCellBadgeClass = (rawVal) => {
  const v = String(rawVal || '').toUpperCase()
  if (v === 'EEP' || v === 'TAK' || v === 'OK' || (v.includes('ROZLICZONE') && !v.includes('WSTĘPN') && !v.includes('NIEROZLICZONE')) || v === 'ZAAKCEPTOWANA' || v === 'ZREALIZOWANO' || v === 'SPRAWNA') {
    return 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (v === 'EKOEN' || v.includes('WSTĘPN') || v.includes('WYSŁANA') || v.includes('WIZYTA')) {
    return 'bg-sky-50 text-sky-700 border-sky-200'
  }
  if (v === 'NIE' || v.includes('BRAK RAPORTU') || v.includes('NISKI') || v.includes('AWARIA') || v.includes('ANULOW')) {
    return 'bg-rose-50 text-rose-700 border-rose-200'
  }
  return 'bg-amber-50 text-amber-800 border-amber-200'
}

// Ciche odświeżanie w tle co 60 sekund bez mrugania interfejsu
let silentSyncTimer = null

onMounted(() => {
  store.fetchAnalyticsData(false)
  silentSyncTimer = setInterval(() => {
    if (!store.isExportingSheet && !store.isSavingModel) {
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
.analytics-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.analytics-scrollbar::-webkit-scrollbar-track { background: transparent; }
.analytics-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.analytics-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>