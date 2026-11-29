<template>
  <div class="w-full min-w-0 flex flex-col gap-4">

    <!-- ================================================================ -->
    <!-- TRYB 1: WYKRES I ANALIZA (INTERAKTYWNY KOKPIT BI)                -->
    <!-- ================================================================ -->
    <template v-if="workspaceMode === 'dashboard'">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">

        <!-- Karta Głównej Wizualizacji -->
        <div class="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex flex-col justify-between min-w-0">
          <div class="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5 mb-2 flex-wrap">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-sm font-black uppercase tracking-tight text-slate-800 truncate">{{ activeModelTitle }}</h2>
                <span
                  v-if="drill.group"
                  @click="$emit('clear-drill')"
                  class="px-2.5 py-0.5 rounded-lg bg-[#58b347] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <span>Filtr: {{ drill.group }}{{ drill.subGroup ? ` • ${drill.subGroup}` : '' }}</span>
                  <span>✕</span>
                </span>
              </div>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Kliknij dowolny słupek, wycinek lub komórkę macierzy, aby odfiltrować tabelę szczegółową poniżej.
              </p>
            </div>

            <!-- Szybki przełącznik typu wykresu -->
            <div class="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
              <button
                v-for="qt in QUICK_CHARTS"
                :key="qt.id"
                type="button"
                @click="cfg.chartType = qt.id"
                class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer hidden sm:inline-block"
                :class="cfg.chartType === qt.id ? 'bg-white text-[#58b347] shadow-2xs' : 'text-slate-500 hover:text-slate-800'"
              >
                {{ qt.short }}
              </button>
              <select
                v-model="cfg.chartType"
                class="h-7 px-2 rounded-lg bg-white border border-slate-200 text-[10.5px] font-black text-slate-700 focus:outline-none focus:border-[#58b347] cursor-pointer"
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

        <!-- Karta Rankingowa Zestawienia Grup -->
        <div class="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm flex flex-col overflow-hidden max-h-[430px] min-w-0">
          <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60 shrink-0">
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-slate-700">Zestawienie grup</span>
              <span class="ml-1.5 text-[10px] font-mono font-bold text-slate-400">({{ ev.series.length }})</span>
            </div>
            <div class="flex items-center gap-1.5">
              <button
                type="button"
                @click="$emit('copy-summary')"
                class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-extrabold text-slate-600 cursor-pointer"
              >
                Kopiuj
              </button>
              <button
                type="button"
                @click="$emit('csv-summary')"
                class="px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[10px] font-extrabold text-slate-600 cursor-pointer"
              >
                CSV
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-y-auto list-scrollbar divide-y divide-slate-100">
            <div v-if="ev.series.length === 0" class="py-16 text-center text-xs font-bold text-slate-400">
              Brak grup dla wybranych kryteriów.
            </div>
            <div
              v-for="(row, rIdx) in ev.series"
              :key="row.label"
              @click="$emit('select-group', { group: row.label, subGroup: '' })"
              class="px-4 py-2.5 cursor-pointer transition-colors"
              :class="drill.group === row.label ? 'bg-[#f0f7f1]' : 'hover:bg-slate-50/90'"
            >
              <div class="flex items-center justify-between gap-2 text-xs">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="text-[10px] font-mono font-black text-slate-400 w-4 shrink-0">{{ rIdx + 1 }}.</span>
                  <span class="font-bold text-slate-800 truncate" :title="row.label">{{ row.label }}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="font-mono font-black text-slate-800 whitespace-nowrap">
                    {{ formatValueByUnit(row.value, ev.primaryMetricDef?.unit) }}
                  </span>
                  <span class="text-[10px] font-mono font-bold text-[#58b347] w-11 text-right">{{ row.sharePct }}%</span>
                </div>
              </div>
              <div class="mt-1.5 flex items-center gap-2">
                <div class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div class="h-full rounded-full bg-[#58b347] transition-all duration-300" :style="{ width: `${Math.max(2, row.sharePct)}%` }"></div>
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
      <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div
          v-for="mod in galleryModels"
          :key="mod.id"
          @click="$emit('launch-model', mod)"
          class="bg-white rounded-2xl border p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 group"
          :class="activeModelId === mod.id ? 'border-[#58b347] ring-1 ring-[#58b347]/20' : 'border-slate-200/80 hover:border-[#58b347]/60'"
        >
          <div>
            <div class="flex items-center justify-between gap-2 mb-2">
              <span class="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200/80 text-[9.5px] font-black uppercase tracking-wider">
                {{ mod.category }}
              </span>
              <div class="flex items-center gap-1.5">
                <span v-if="mod.isDynamic" class="px-2 py-0.5 rounded-md bg-sky-50 text-slate-700 border border-sky-200 text-[9px] font-black uppercase">
                  Dynamiczny
                </span>
                <span class="px-2 py-0.5 rounded-md bg-[#f0f7f1] text-slate-700 border border-[#58b347]/30 text-[9px] font-black uppercase">
                  {{ getChartLabel(mod.config?.chartType) }}
                </span>
              </div>
            </div>

            <h3 class="text-sm font-black text-slate-800 group-hover:text-[#58b347] transition-colors leading-snug">
              {{ mod.name }}
            </h3>
            <p class="text-[11px] font-semibold text-slate-400 mt-1">
              Źródło: {{ getDatasetShortName(mod.config?.dataset) }}
            </p>
          </div>

          <div class="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
            <span class="text-[11px] font-black text-[#58b347] uppercase tracking-wider">Otwórz analizę →</span>
            <div class="flex items-center gap-1" @click.stop>
              <button
                type="button"
                @click="$emit('edit-model', mod)"
                class="px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#58b347] text-[10px] font-extrabold text-slate-600 hover:text-[#58b347] cursor-pointer"
              >
                {{ mod.isBuiltIn ? 'Klonuj w Studiu' : 'Edytuj' }}
              </button>
              <button
                v-if="!mod.isBuiltIn"
                type="button"
                @click="$emit('delete-model', mod)"
                class="px-2 py-1 rounded-lg border border-slate-200 hover:border-rose-300 text-[10px] font-extrabold text-slate-400 hover:text-rose-600 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- ================================================================ -->
    <!-- WSPÓLNA TABELA DANYCH SZCZEGÓŁOWYCH (DLA DASHBOARD ORAZ SHEET)   -->
    <!-- ================================================================ -->
    <div v-if="workspaceMode === 'dashboard' || workspaceMode === 'sheet'" class="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col min-w-0">

      <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between flex-wrap gap-3 bg-slate-50/50">
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="text-xs font-black uppercase tracking-widest text-slate-800">
            Rekordy raportu ({{ displayedDetailRows.length }})
          </span>
          <button
            v-if="drill.group"
            type="button"
            @click="$emit('clear-drill')"
            class="px-2.5 py-1 rounded-lg bg-[#58b347] text-white text-[10px] font-black flex items-center gap-1.5 cursor-pointer"
          >
            <span>Zawężono do grupy: {{ drill.group }}{{ drill.subGroup ? ` • ${drill.subGroup}` : '' }}</span>
            <span>✕</span>
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="$emit('copy-details')"
            class="h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-extrabold text-slate-600 cursor-pointer"
          >
            Kopiuj do Excela
          </button>
          <button
            type="button"
            @click="$emit('csv-details')"
            class="h-8 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-extrabold text-slate-600 cursor-pointer"
          >
            Pobierz CSV
          </button>
        </div>
      </div>

      <div class="w-full overflow-x-auto list-scrollbar">
        <table class="w-full min-w-[960px] text-left border-collapse table-auto select-none text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 sticky top-0 z-10">
            <tr>
              <th
                v-for="col in ev.tableColumns"
                :key="col.key"
                @click="sortDetailBy(col.key)"
                class="py-3.5 px-3.5 border-r border-slate-100 last:border-r-0 whitespace-nowrap cursor-pointer hover:bg-slate-100 transition-colors"
                :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right' : ''"
              >
                <span>{{ col.label }}</span>
                <span v-if="tableSort.key === col.key" class="ml-1 text-[#58b347]">
                  {{ tableSort.dir === 'asc' ? '▲' : '▼' }}
                </span>
              </th>
            </tr>
          </thead>

          <tbody class="divide-y divide-slate-100 bg-white">
            <tr v-if="paginatedDetailRows.length === 0">
              <td :colspan="ev.tableColumns.length || 1" class="p-12 text-center text-slate-400 font-bold">
                Brak rekordów spełniających kryteria aktywnego raportu.
              </td>
            </tr>

            <tr v-for="(r, rIdx) in paginatedDetailRows" :key="rIdx" class="hover:bg-slate-50/80 transition-colors">
              <td
                v-for="col in ev.tableColumns"
                :key="col.key"
                class="py-2.5 px-3.5 border-r border-slate-50 last:border-r-0 align-middle"
                :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right font-mono whitespace-nowrap' : ''"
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
                  <span class="font-black text-slate-800">{{ Number(r[col.key] || 0).toFixed(2) }} €</span>
                </template>

                <template v-else-if="col.type === 'money_pln'">
                  <span class="font-black" :class="Number(r[col.key] || 0) < 0 ? 'text-rose-600' : 'text-slate-800'">
                    {{ Number(r[col.key] || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł
                  </span>
                </template>

                <template v-else-if="col.type === 'code'">
                  <span
                    @click="r[col.key] && r[col.key] !== '-' ? $emit('copy-cell', r[col.key]) : null"
                    class="font-mono font-black text-slate-800"
                    :class="r[col.key] && r[col.key] !== '-' ? 'cursor-pointer hover:text-[#58b347]' : ''"
                  >
                    {{ r[col.key] || '-' }}
                  </span>
                </template>

                <!-- Spójne pigułki EKOEN: czytelny napis text-slate-700 na barwionym tle -->
                <template v-else-if="col.type === 'badge'">
                  <span
                    class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border whitespace-nowrap text-slate-700 inline-block"
                    :style="getPillInlineStyle(r[col.key])"
                  >
                    {{ r[col.key] || '-' }}
                  </span>
                </template>

                <template v-else>
                  <span class="font-semibold text-slate-700 block max-w-[280px] truncate" :title="String(r[col.key] ?? '')">
                    {{ r[col.key] ?? '-' }}
                  </span>
                </template>
              </td>
            </tr>
          </tbody>

          <!-- Przyklejony wiersz podsumowania sum kolumn liczbowych / walutowych -->
          <tfoot v-if="displayedDetailRows.length > 0" class="bg-slate-50 border-t-2 border-slate-200 text-xs font-black text-slate-800">
            <tr>
              <td
                v-for="(col, cIdx) in ev.tableColumns"
                :key="'sum_' + col.key"
                class="py-3 px-3.5 whitespace-nowrap"
                :class="['money_pln', 'money_eur', 'number'].includes(col.type) ? 'text-right font-mono' : ''"
              >
                <template v-if="cIdx === 0">SUMA ({{ displayedDetailRows.length }}):</template>
                <template v-else-if="col.type === 'money_eur'">{{ sumColumn(col.key).toFixed(2) }} €</template>
                <template v-else-if="col.type === 'money_pln'">{{ sumColumn(col.key).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) }} zł</template>
                <template v-else-if="col.type === 'number'">{{ sumColumn(col.key).toLocaleString('pl-PL', { maximumFractionDigits: 1 }) }}</template>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div v-if="displayedDetailRows.length > detailLimit" class="p-3.5 border-t border-slate-100 bg-slate-50/50 text-center">
        <button
          type="button"
          @click="detailLimit += 100"
          class="px-5 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#58b347] text-xs font-extrabold text-slate-600 hover:text-[#58b347] cursor-pointer shadow-2xs transition-colors"
        >
          Pokaż kolejne wiersze ({{ paginatedDetailRows.length }} z {{ displayedDetailRows.length }})
        </button>
      </div>

    </div>

  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { CHART_TYPES_META, DATASET_SCHEMAS } from '../../stores/useAnalyticsStore'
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

const detailLimit = ref(100)
const tableSort = ref({ key: '', dir: 'desc' })

watch(() => [props.activeModelId, props.drill.group, props.drill.subGroup], () => {
  detailLimit.value = 100
})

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

const sortDetailBy = (colKey) => {
  if (tableSort.value.key === colKey) {
    tableSort.value.dir = tableSort.value.dir === 'asc' ? 'desc' : 'asc'
  } else {
    tableSort.value = { key: colKey, dir: 'desc' }
  }
}

const sumColumn = (colKey) => {
  return (props.displayedDetailRows || []).reduce((acc, r) => acc + (Number(r[colKey]) || 0), 0)
}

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
.list-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>