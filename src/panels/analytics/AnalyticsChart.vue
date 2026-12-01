<template>
  <div :style="accentCssVars" class="w-full flex flex-col select-none">

    <!-- PUSTY STAN -->
    <div
      v-if="!series || series.length === 0"
      class="h-64 flex flex-col items-center justify-center text-slate-400 rounded-2xl border border-dashed"
      :class="isDark ? 'bg-[#0b1120]/60 border-slate-800' : 'bg-slate-50/60 border-slate-200'"
    >
      <svg class="w-10 h-10 mb-2 opacity-50" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
      <span class="text-xs font-bold uppercase tracking-widest">Brak danych dla wybranych filtrów</span>
    </div>

    <!-- ================================================================ -->
    <!-- 1. SŁUPKOWY PIONOWY (BAR) + LINIA CELU                           -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'BAR'" class="w-full pt-3">
      <div
        class="relative h-64 flex items-end gap-2.5 px-3 pt-10 pb-1 border-b overflow-x-auto chart-scrollbar"
        :class="isDark ? 'border-slate-800' : 'border-slate-200'"
      >
        <div v-if="showGrid" class="absolute inset-x-0 top-10 bottom-1 pointer-events-none flex flex-col justify-between">
          <div class="border-t border-dashed w-full" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'"></div>
          <div class="border-t border-dashed w-full" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'"></div>
          <div class="border-t border-dashed w-full" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'"></div>
          <div></div>
        </div>

        <!-- Linia celu / budżetu -->
        <div
          v-if="targetLinePct !== null"
          class="absolute inset-x-2 border-t-2 border-dashed border-rose-500 z-20 pointer-events-none flex justify-end"
          :style="{ bottom: `calc(${targetLinePct}% + 4px)` }"
        >
          <span class="px-2 py-0.5 -mt-5 rounded bg-rose-600 text-white text-[9px] font-black uppercase shadow-xs">
            {{ targetLabel || 'Cel' }}: {{ formatCompact(targetLine) }} {{ unit }}
          </span>
        </div>

        <div
          v-for="(item, idx) in series"
          :key="item.label"
          @click="emitSelect(item.label, '')"
          class="relative z-10 flex-1 min-w-[46px] max-w-[92px] h-full flex flex-col items-center justify-end group cursor-pointer"
          :class="isDimmed(item.label, '') ? 'opacity-35 hover:opacity-80' : ''"
        >
          <div
            v-if="showDataLabels"
            class="mb-1 text-[10px] font-black font-mono whitespace-nowrap"
            :class="isDark ? 'text-slate-200' : 'text-slate-700'"
          >
            {{ formatCompact(item.value) }}
          </div>
          <div
            class="w-full max-w-[44px] rounded-t-xl transition-all duration-300 shadow-xs group-hover:brightness-110 relative"
            :style="{ height: getBarHeightPct(item.value) + '%', backgroundColor: getColor(idx) }"
          >
            <div class="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-5 bg-slate-950 border border-slate-700 text-white rounded-xl px-3 py-2 text-[10.5px] shadow-2xl whitespace-nowrap z-30">
              <div class="font-black" :style="{ color: activeAccentHex }">{{ item.label }}</div>
              <div class="font-mono font-bold mt-0.5">{{ formatFull(item.value) }} {{ unit }}</div>
              <div class="text-slate-300 text-[9.5px]">Rekordy: {{ item.count }} ({{ item.sharePct }}%)</div>
            </div>
          </div>
        </div>
      </div>

      <div class="flex items-start gap-2.5 px-3 pt-2 overflow-x-auto no-scrollbar">
        <div v-for="item in series" :key="'b_lbl_' + item.label" @click="emitSelect(item.label, '')" class="flex-1 min-w-[46px] max-w-[92px] text-center cursor-pointer">
          <span
            class="block text-[10px] font-extrabold truncate transition-colors"
            :class="selectedGroup === item.label ? 'text-[var(--acc)] underline' : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-800')"
            :title="item.label"
          >
            {{ item.label }}
          </span>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 2. SKUMULOWANY 2D (STACKED_BAR)                                  -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'STACKED_BAR'" class="w-full pt-2 space-y-2">
      <div v-if="subSeriesKeys.length > 0" class="flex items-center gap-2 flex-wrap px-2">
        <span
          v-for="(sk, sIdx) in subSeriesKeys"
          :key="sk"
          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[10px] font-bold"
          :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
        >
          <span class="w-2.5 h-2.5 rounded-xs shrink-0" :style="{ backgroundColor: getColor(sIdx) }"></span>
          {{ sk }}
        </span>
      </div>

      <div
        class="relative h-60 flex items-end gap-2.5 px-3 pt-8 pb-1 border-b overflow-x-auto chart-scrollbar"
        :class="isDark ? 'border-slate-800' : 'border-slate-200'"
      >
        <div v-if="showGrid" class="absolute inset-x-0 top-8 bottom-1 pointer-events-none flex flex-col justify-between">
          <div class="border-t border-dashed w-full" :class="isDark ? 'border-slate-800/80' : 'border-slate-200/60'"></div>
          <div class="border-t border-dashed w-full" :class="isDark ? 'border-slate-800/80' : 'border-slate-200/60'"></div>
          <div class="border-t border-dashed w-full" :class="isDark ? 'border-slate-800/80' : 'border-slate-200/60'"></div>
          <div></div>
        </div>

        <div
          v-for="item in series"
          :key="item.label"
          class="relative z-10 flex-1 min-w-[50px] max-w-[92px] h-full flex flex-col items-center justify-end group"
          :class="selectedGroup && selectedGroup !== item.label ? 'opacity-35 hover:opacity-85' : ''"
        >
          <div
            v-if="showDataLabels"
            class="mb-1 text-[9.5px] font-black font-mono whitespace-nowrap"
            :class="isDark ? 'text-slate-200' : 'text-slate-700'"
          >
            {{ formatCompact(item.value) }}
          </div>
          <div
            class="w-full max-w-[46px] rounded-t-xl overflow-hidden flex flex-col-reverse shadow-xs cursor-pointer"
            :style="{ height: getBarHeightPct(item.value) + '%' }"
          >
            <div
              v-for="(seg, sIdx) in (item.breakdown && item.breakdown.length ? item.breakdown : [{ subKey: '', value: item.value }])"
              :key="seg.subKey || sIdx"
              v-show="seg.value > 0"
              @click.stop="emitSelect(item.label, seg.subKey)"
              class="w-full transition-all hover:brightness-110"
              :style="{
                height: (item.value > 0 ? Math.max(4, (seg.value / item.value) * 100) : 0) + '%',
                backgroundColor: getColor(sIdx)
              }"
              :title="`${item.label} • ${seg.subKey}: ${formatFull(seg.value)} ${unit}`"
            ></div>
          </div>
        </div>
      </div>

      <div class="flex items-start gap-2.5 px-3 overflow-x-auto no-scrollbar">
        <div v-for="item in series" :key="'st_l_' + item.label" @click="emitSelect(item.label, '')" class="flex-1 min-w-[50px] max-w-[92px] text-center cursor-pointer">
          <span
            class="block text-[10px] font-extrabold truncate"
            :class="selectedGroup === item.label ? 'text-[var(--acc)] underline' : (isDark ? 'text-slate-400' : 'text-slate-500')"
            :title="item.label"
          >
            {{ item.label }}
          </span>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 3. GRUPOWANY 2D (GROUPED_BAR)                                    -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'GROUPED_BAR'" class="w-full pt-2 space-y-2">
      <div v-if="subSeriesKeys.length > 0" class="flex items-center gap-2 flex-wrap px-2">
        <span
          v-for="(sk, sIdx) in subSeriesKeys"
          :key="sk"
          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border text-[10px] font-bold"
          :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
        >
          <span class="w-2.5 h-2.5 rounded-xs shrink-0" :style="{ backgroundColor: getColor(sIdx) }"></span>
          {{ sk }}
        </span>
      </div>

      <div
        class="relative h-60 flex items-end gap-4 px-3 pt-6 pb-1 border-b overflow-x-auto chart-scrollbar"
        :class="isDark ? 'border-slate-800' : 'border-slate-200'"
      >
        <div
          v-for="item in series"
          :key="item.label"
          class="flex-1 min-w-[80px] h-full flex items-end justify-center gap-1 px-1 border-r last:border-none"
          :class="[
            isDark ? 'border-slate-800' : 'border-slate-100',
            selectedGroup && selectedGroup !== item.label ? 'opacity-35' : ''
          ]"
        >
          <div
            v-for="(seg, sIdx) in (item.breakdown && item.breakdown.length ? item.breakdown : [{ subKey: '', value: item.value }])"
            :key="seg.subKey || sIdx"
            @click="emitSelect(item.label, seg.subKey)"
            class="flex-1 max-w-[20px] h-full flex flex-col items-center justify-end cursor-pointer group"
          >
            <div
              class="w-full rounded-t-md transition-all group-hover:brightness-110"
              :style="{
                height: Math.max(2, Math.round((Math.max(0, seg.value) / maxSubCellVal) * 100)) + '%',
                backgroundColor: getColor(sIdx)
              }"
              :title="`${item.label} • ${seg.subKey}: ${formatFull(seg.value)} ${unit}`"
            ></div>
          </div>
        </div>
      </div>

      <div class="flex items-start gap-4 px-3 overflow-x-auto no-scrollbar">
        <div v-for="item in series" :key="'gr_l_' + item.label" @click="emitSelect(item.label, '')" class="flex-1 min-w-[80px] text-center cursor-pointer">
          <span
            class="block text-[10px] font-extrabold truncate"
            :class="selectedGroup === item.label ? 'text-[var(--acc)] underline' : (isDark ? 'text-slate-400' : 'text-slate-600')"
          >
            {{ item.label }}
          </span>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 4. RANKING POZIOMY (HBAR — WZMOCNIONA ZEBRA + DARK MODE)         -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'HBAR'" class="w-full space-y-2 max-h-[330px] overflow-y-auto chart-scrollbar pr-1 py-1">
      <div
        v-for="(item, idx) in series"
        :key="item.label"
        @click="emitSelect(item.label, '')"
        class="p-2.5 rounded-xl border transition-all cursor-pointer hover:border-[var(--acc)]"
        :class="getHBarZebraClass(item.label, idx)"
      >
        <div class="flex items-center justify-between gap-3 text-xs mb-1.5">
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-5 h-5 rounded-md text-[10px] font-black text-white flex items-center justify-center shrink-0" :style="{ backgroundColor: getColor(idx) }">
              {{ idx + 1 }}
            </span>
            <span class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="item.label">
              {{ item.label }}
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span
              v-if="secondaryUnit && item.secondaryValue !== null"
              class="px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
            >
              {{ formatFull(item.secondaryValue) }} {{ secondaryUnit }}
            </span>
            <span class="font-mono font-black" :class="isDark ? 'text-slate-100' : 'text-slate-900'">
              {{ formatFull(item.value) }} <span class="text-[10px] text-slate-400">{{ unit }}</span>
            </span>
            <span class="text-[10px] font-bold text-slate-400 w-11 text-right">{{ item.sharePct }}%</span>
          </div>
        </div>
        <div class="w-full h-2.5 rounded-full overflow-hidden" :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-200/80'">
          <div class="h-full rounded-full transition-all duration-500" :style="{ width: Math.max(2, getBarHeightPct(item.value)) + '%', backgroundColor: getColor(idx) }"></div>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 5. WYKRES PARETO 80/20 ORAZ 6. HYBRYDOWY COMBO (2 OSIE)          -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'PARETO' || chartType === 'COMBO'" class="w-full pt-1">
      <div class="flex items-center justify-between px-2 mb-1 text-[10px] font-black flex-wrap gap-2">
        <div class="flex items-center gap-2" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
          <span class="w-3 h-3 rounded-xs inline-block" :style="{ backgroundColor: getColor(0) }"></span>
          <span>Oś 1 (Słupki): {{ primaryLabel || unit }}</span>
        </div>
        <div class="flex items-center gap-2" :class="isDark ? 'text-amber-400' : 'text-amber-600'">
          <span class="w-4 h-0.5 bg-amber-500 inline-block"></span>
          <span>{{ chartType === 'PARETO' ? 'Skumulowany udział % ( próg 80% )' : `Oś 2 (Linia): ${secondaryLabel || secondaryUnit || 'Wskaźnik 2'}` }}</span>
        </div>
      </div>

      <svg viewBox="0 0 800 255" class="w-full h-64 overflow-visible">
        <template v-if="showGrid">
          <line v-for="g in [30, 88, 146, 205]" :key="g" x1="32" :y1="g" x2="768" :y2="g" :stroke="svgGridStroke" stroke-dasharray="4 4" />
        </template>

        <!-- Linia progu 80% dla Pareto -->
        <g v-if="chartType === 'PARETO'">
          <line x1="32" :y1="205 - 0.8 * 175" x2="768" :y2="205 - 0.8 * 175" stroke="#ef4444" stroke-dasharray="5 4" stroke-width="1.5" />
          <text x="765" :y="205 - 0.8 * 175 - 4" text-anchor="end" font-size="9.5" font-weight="800" fill="#ef4444">Próg 80%</text>
        </g>

        <!-- Słupki Osi 1 -->
        <g v-for="pt in svgCartesianPoints" :key="'cb_' + pt.label" @click="emitSelect(pt.label, '')" class="cursor-pointer">
          <rect
            :x="pt.x - pt.barW / 2"
            :y="pt.y"
            :width="pt.barW"
            :height="Math.max(3, 205 - pt.y)"
            rx="5"
            :fill="getColor(0)"
            :opacity="isDimmed(pt.label, '') ? 0.3 : 0.9"
          />
          <text v-if="showDataLabels" :x="pt.x" :y="pt.y - 5" text-anchor="middle" font-size="9.5" font-weight="800" :fill="svgTextPrimary">
            {{ formatCompact(pt.value) }}
          </text>
          <text
            :x="pt.x"
            y="232"
            text-anchor="middle"
            font-size="9.5"
            font-weight="700"
            :fill="selectedGroup === pt.label ? activeAccentHex : svgTextMuted"
          >
            {{ pt.shortLabel }}
          </text>
        </g>

        <!-- Krzywa Osi 2 (Pareto % lub Metryka 2) -->
        <polyline
          v-if="svgCartesianPoints.length > 1"
          :points="svgCartesianPoints.map(p => `${p.x.toFixed(1)},${(chartType === 'PARETO' ? p.paretoY : p.secY).toFixed(1)}`).join(' ')"
          fill="none"
          stroke="#f59e0b"
          stroke-width="3"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <g v-for="pt in svgCartesianPoints" :key="'cpt_' + pt.label" @click="emitSelect(pt.label, '')" class="cursor-pointer">
          <circle :cx="pt.x" :cy="chartType === 'PARETO' ? pt.paretoY : pt.secY" r="4.5" :fill="svgNodeFill" stroke="#f59e0b" stroke-width="3" />
          <text
            v-if="showDataLabels"
            :x="pt.x"
            :y="(chartType === 'PARETO' ? pt.paretoY : pt.secY) - 9"
            text-anchor="middle"
            font-size="9"
            font-weight="800"
            :fill="isDark ? '#fbbf24' : '#b45309'"
          >
            {{ chartType === 'PARETO' ? `${pt.cumulativePct}%` : formatCompact(pt.secondaryValue || 0) }}
          </text>
        </g>
      </svg>
    </div>

    <!-- ================================================================ -->
    <!-- 7. LINIOWY (LINE) ORAZ 8. POWIERZCHNIOWY (AREA)                  -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'LINE' || chartType === 'AREA'" class="w-full pt-2">
      <svg viewBox="0 0 800 250" class="w-full h-64 overflow-visible">
        <defs>
          <linearGradient :id="areaGradId" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" :stop-color="getColor(0)" :stop-opacity="chartType === 'AREA' ? 0.44 : 0.18" />
            <stop offset="100%" :stop-color="getColor(0)" stop-opacity="0.0" />
          </linearGradient>
        </defs>

        <template v-if="showGrid">
          <line v-for="g in [30, 88, 146, 205]" :key="g" x1="28" :y1="g" x2="772" :y2="g" :stroke="svgGridStroke" stroke-dasharray="4 4" />
        </template>

        <!-- Linia celu -->
        <g v-if="targetLineY !== null">
          <line x1="28" :y1="targetLineY" x2="772" :y2="targetLineY" stroke="#ef4444" stroke-dasharray="5 4" stroke-width="1.8" />
          <text x="770" :y="targetLineY - 5" text-anchor="end" font-size="9.5" font-weight="800" fill="#ef4444">
            {{ targetLabel || 'Cel' }}: {{ formatCompact(targetLine) }}
          </text>
        </g>

        <path v-if="svgCartesianPoints.length > 1" :d="lineAreaPath" :fill="`url(#${areaGradId})`" />
        <polyline
          v-if="svgCartesianPoints.length > 1"
          :points="svgCartesianPoints.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')"
          fill="none"
          :stroke="getColor(0)"
          stroke-width="3.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        <g
          v-for="(pt, idx) in svgCartesianPoints"
          :key="'ln_' + pt.label"
          @click="emitSelect(pt.label, '')"
          @mouseenter="hoveredIdx = idx"
          @mouseleave="hoveredIdx = -1"
          class="cursor-pointer"
        >
          <circle :cx="pt.x" :cy="pt.y" r="14" fill="transparent" />
          <circle
            :cx="pt.x"
            :cy="pt.y"
            :r="hoveredIdx === idx || selectedGroup === pt.label ? 6.5 : 4.5"
            :fill="selectedGroup === pt.label ? getColor(0) : svgNodeFill"
            :stroke="getColor(0)"
            stroke-width="3"
          />
          <text v-if="showDataLabels" :x="pt.x" :y="pt.y - 10" text-anchor="middle" font-size="10" font-weight="800" :fill="svgTextPrimary">
            {{ formatCompact(pt.value) }}
          </text>
          <text :x="pt.x" y="234" text-anchor="middle" font-size="10" font-weight="700" :fill="selectedGroup === pt.label ? activeAccentHex : svgTextMuted">
            {{ pt.shortLabel }}
          </text>
        </g>
      </svg>
    </div>

    <!-- ================================================================ -->
    <!-- 9. PIERŚCIENIOWY (DONUT — ZEBRA + DARK MODE)                     -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'DONUT'" class="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center py-2">
      <div class="sm:col-span-5 flex items-center justify-center">
        <div class="relative w-52 h-52">
          <svg viewBox="0 0 220 220" class="w-full h-full">
            <circle cx="110" cy="110" r="76" fill="transparent" :stroke="isDark ? '#1e293b' : '#f1f5f9'" stroke-width="28" />
            <circle
              v-for="(sl, idx) in donutSlices"
              :key="sl.label"
              cx="110"
              cy="110"
              r="76"
              fill="transparent"
              :stroke="sl.color"
              :stroke-width="hoveredIdx === idx || selectedGroup === sl.label ? 34 : 28"
              :stroke-dasharray="`${sl.dash} ${sl.gap}`"
              :stroke-dashoffset="-sl.offset"
              transform="rotate(-90 110 110)"
              class="transition-all duration-300 cursor-pointer"
              :opacity="isDimmed(sl.label, '') ? 0.35 : 1"
              @mouseenter="hoveredIdx = idx"
              @mouseleave="hoveredIdx = -1"
              @click="emitSelect(sl.label, '')"
            />
          </svg>
          <div class="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
            <span class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 truncate max-w-full">
              {{ hoveredSlice ? hoveredSlice.label : 'Suma łącznie' }}
            </span>
            <span class="text-base font-black font-mono mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              {{ formatCompact(hoveredSlice ? hoveredSlice.value : totalPositiveSum) }}
            </span>
            <span class="text-[10px] font-bold" :style="{ color: hoveredSlice ? hoveredSlice.color : getColor(0) }">
              {{ hoveredSlice ? `${hoveredSlice.sharePct}% udziału` : unit }}
            </span>
          </div>
        </div>
      </div>

      <div class="sm:col-span-7 space-y-1.5 max-h-56 overflow-y-auto chart-scrollbar pr-1">
        <div
          v-for="(sl, idx) in donutSlices"
          :key="'leg_' + sl.label"
          @mouseenter="hoveredIdx = idx"
          @mouseleave="hoveredIdx = -1"
          @click="emitSelect(sl.label, '')"
          class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs cursor-pointer transition-all hover:border-[var(--acc)]"
          :class="getHBarZebraClass(sl.label, idx)"
        >
          <div class="flex items-center gap-2 min-w-0">
            <span class="w-3 h-3 rounded-full shrink-0" :style="{ backgroundColor: sl.color }"></span>
            <span class="font-bold truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ sl.label }}</span>
          </div>
          <div class="flex items-center gap-2 shrink-0 font-mono">
            <span class="font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ formatFull(sl.value) }} {{ unit }}</span>
            <span class="text-[10px] font-bold text-slate-400 w-11 text-right">{{ sl.sharePct }}%</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 10. LEJEK PROCESOWY / KONWERSJI (FUNNEL)                         -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'FUNNEL'" class="w-full py-2 space-y-2 max-h-[310px] overflow-y-auto chart-scrollbar">
      <div
        v-for="(item, idx) in series"
        :key="item.label"
        @click="emitSelect(item.label, '')"
        class="flex flex-col items-center cursor-pointer group"
        :class="isDimmed(item.label, '') ? 'opacity-40 hover:opacity-85' : ''"
      >
        <div
          class="h-10 rounded-2xl flex items-center justify-between px-4 text-white shadow-xs transition-all group-hover:scale-[1.01]"
          :class="selectedGroup === item.label ? 'ring-2 ring-white/80' : ''"
          :style="{
            width: Math.max(42, Math.round((Math.max(0, item.value) / maxVal) * 100)) + '%',
            backgroundColor: getColor(idx)
          }"
        >
          <span class="text-xs font-black truncate pr-2">{{ idx + 1 }}. {{ item.label }}</span>
          <span class="text-xs font-mono font-black shrink-0">
            {{ formatCompact(item.value) }} {{ unit }} ({{ item.sharePct }}%)
          </span>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 11. MAPA DRZEWA (TREEMAP)                                        -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'TREEMAP'" class="w-full py-1">
      <div class="flex flex-wrap gap-2 min-h-[240px] content-stretch">
        <div
          v-for="(item, idx) in series"
          :key="item.label"
          @click="emitSelect(item.label, '')"
          class="rounded-2xl p-3.5 text-white flex flex-col justify-between cursor-pointer transition-all hover:brightness-105 shadow-xs min-h-[78px] min-w-[135px]"
          :class="[
            isDimmed(item.label, '') ? 'opacity-35' : '',
            selectedGroup === item.label ? 'ring-2 ring-white' : ''
          ]"
          :style="{
            flexGrow: Math.max(1, Math.round(item.sharePct * 10)),
            flexBasis: item.sharePct >= 30 ? '42%' : (item.sharePct >= 15 ? '28%' : '18%'),
            backgroundColor: getColor(idx)
          }"
        >
          <div class="flex items-start justify-between gap-2">
            <span class="text-xs font-black leading-tight line-clamp-2">{{ item.label }}</span>
            <span class="px-1.5 py-0.5 rounded bg-black/25 text-[9.5px] font-mono font-black shrink-0">{{ item.sharePct }}%</span>
          </div>
          <div class="text-sm font-mono font-black mt-2">
            {{ formatFull(item.value) }} <span class="text-[10px] opacity-85">{{ unit }}</span>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- 12. MAPA CIEPŁA 2D / TABELA PRZESTAWNA (HEATMAP + DARK MODE)     -->
    <!-- ================================================================ -->
    <div v-else-if="chartType === 'HEATMAP'" class="w-full overflow-x-auto chart-scrollbar max-h-[330px] rounded-xl border" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
      <table class="w-full border-collapse text-[11px]">
        <thead class="sticky top-0 bg-[#0f172a] text-white z-10 text-[9.5px] font-black uppercase tracking-wider">
          <tr>
            <th class="py-2.5 px-3 text-left">Oś główna \ Podgrupa</th>
            <th v-for="sk in subSeriesKeys" :key="sk" class="py-2.5 px-2.5 text-right whitespace-nowrap">{{ sk }}</th>
            <th class="py-2.5 px-3 text-right bg-slate-800">SUMA</th>
          </tr>
        </thead>
        <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
          <tr
            v-for="(row, rIdx) in series"
            :key="row.label"
            :class="isDark ? (rIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
          >
            <td
              @click="emitSelect(row.label, '')"
              class="py-2 px-3 font-extrabold whitespace-nowrap cursor-pointer hover:text-[var(--acc)]"
              :class="selectedGroup === row.label ? 'text-[var(--acc)] underline' : (isDark ? 'text-slate-100' : 'text-slate-800')"
            >
              {{ row.label }}
            </td>
            <td
              v-for="sk in subSeriesKeys"
              :key="row.label + '_' + sk"
              @click="emitSelect(row.label, sk)"
              class="py-1.5 px-2.5 text-right font-mono font-bold cursor-pointer transition-transform hover:scale-[1.03] border"
              :class="isDark ? 'border-slate-900' : 'border-white'"
              :style="getHeatCellStyle(getSubVal(row, sk))"
              :title="`${row.label} × ${sk}: ${formatFull(getSubVal(row, sk))} ${unit}`"
            >
              {{ getSubVal(row, sk) > 0 ? formatCompact(getSubVal(row, sk)) : '-' }}
            </td>
            <td
              class="py-2 px-3 text-right font-mono font-black whitespace-nowrap"
              :class="isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-slate-100 text-slate-900'"
            >
              {{ formatCompact(row.value) }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>

  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { COLOR_THEMES } from '../../stores/useAnalyticsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

let chartSeq = 1

const props = defineProps({
  series: { type: Array, default: () => [] },
  subSeriesKeys: { type: Array, default: () => [] },
  chartType: { type: String, default: 'BAR' },
  colorTheme: { type: String, default: 'EKOEN' },
  unit: { type: String, default: '' },
  secondaryUnit: { type: String, default: '' },
  primaryLabel: { type: String, default: '' },
  secondaryLabel: { type: String, default: '' },
  targetLine: { type: Number, default: null },
  targetLabel: { type: String, default: '' },
  showDataLabels: { type: Boolean, default: true },
  showGrid: { type: Boolean, default: true },
  selectedGroup: { type: String, default: '' },
  selectedSubGroup: { type: String, default: '' }
})

const emit = defineEmits(['select-group'])

const { isDark, activeAccentHex, accentCssVars } = useModalIntelligence()

const areaGradId = `dynAreaGrad_${chartSeq++}`
const hoveredIdx = ref(-1)

// Dynamiczna paleta: gdy wybrano motyw EKOEN, pierwszy kolor podąża za dynamicznym akcentem użytkownika DEV (--acc)
const palette = computed(() => {
  const base = COLOR_THEMES[props.colorTheme]?.colors || COLOR_THEMES.EKOEN.colors
  if (!props.colorTheme || props.colorTheme === 'EKOEN') {
    return [activeAccentHex.value, ...base.slice(1)]
  }
  return base
})

const getColor = (idx) => palette.value[idx % palette.value.length]

// Kolory pomocnicze SVG dopasowane do jasnego i ciemnego motywu (#0b1120)
const svgGridStroke = computed(() => (isDark.value ? '#1e293b' : '#e2e8f0'))
const svgTextPrimary = computed(() => (isDark.value ? '#e2e8f0' : '#334155'))
const svgTextMuted = computed(() => (isDark.value ? '#94a3b8' : '#64748b'))
const svgNodeFill = computed(() => (isDark.value ? '#0b1120' : '#ffffff'))

const getHBarZebraClass = (label, idx) => {
  if (props.selectedGroup === label) {
    return 'border-[var(--acc)] bg-[var(--acc-soft)] shadow-2xs'
  }
  const dimmed = props.selectedGroup ? 'opacity-45 hover:opacity-95' : ''
  if (isDark.value) {
    return [
      idx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700',
      dimmed
    ]
  }
  return [
    idx % 2 === 0 ? 'bg-white border-slate-200/80' : 'bg-slate-200/65 border-slate-300/80',
    dimmed
  ]
}

const emitSelect = (group, subGroup = '') => {
  emit('select-group', { group, subGroup })
}

const isDimmed = (group, subGroup = '') => {
  if (!props.selectedGroup) return false
  if (props.selectedGroup !== group) return true
  if (props.selectedSubGroup && subGroup && props.selectedSubGroup !== subGroup) return true
  return false
}

const maxVal = computed(() => {
  if (!props.series.length) return 1
  const m = Math.max(...props.series.map(s => Math.max(0, Number(s.value) || 0)), Number(props.targetLine) || 0)
  return m > 0 ? m : 1
})

const maxSecondaryVal = computed(() => {
  if (!props.series.length) return 1
  const m = Math.max(...props.series.map(s => Math.max(0, Number(s.secondaryValue) || 0)))
  return m > 0 ? m : 1
})

const maxSubCellVal = computed(() => {
  const vals = props.series.flatMap(s => (s.breakdown || []).map(b => Math.max(0, Number(b.value) || 0)))
  const m = vals.length ? Math.max(...vals) : 0
  return m > 0 ? m : 1
})

const totalPositiveSum = computed(() =>
  props.series.reduce((acc, s) => acc + Math.max(0, Number(s.value) || 0), 0)
)

const getBarHeightPct = (val) => {
  const num = Math.max(0, Number(val) || 0)
  if (num === 0) return 2
  return Math.max(4, Math.round((num / maxVal.value) * 100))
}

const targetLinePct = computed(() => {
  const t = Number(props.targetLine)
  if (!t || t <= 0) return null
  return Math.min(98, Math.max(2, Math.round((t / maxVal.value) * 100)))
})

const targetLineY = computed(() => {
  const t = Number(props.targetLine)
  if (!t || t <= 0) return null
  const ratio = Math.min(1, t / maxVal.value)
  return 205 - ratio * 175
})

const formatCompact = (val) => {
  const n = Number(val) || 0
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(2).replace('.', ',') + ' mln'
  if (Math.abs(n) >= 10000) return (n / 1000).toFixed(1).replace('.', ',') + ' tys.'
  if (Number.isInteger(n)) return n.toLocaleString('pl-PL')
  return n.toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

const formatFull = (val) => {
  const n = Number(val) || 0
  if (Number.isInteger(n) && !['PLN', 'EUR'].includes(props.unit)) return n.toLocaleString('pl-PL')
  return n.toLocaleString('pl-PL', { minimumFractionDigits: ['PLN', 'EUR'].includes(props.unit) ? 2 : 0, maximumFractionDigits: 2 })
}

const svgCartesianPoints = computed(() => {
  const list = props.series || []
  if (!list.length) return []
  const padL = 44
  const padR = 44
  const topY = 30
  const botY = 205
  const plotW = 800 - padL - padR
  const plotH = botY - topY
  const stepW = plotW / Math.max(1, list.length)
  const barW = Math.min(38, Math.max(12, stepW * 0.56))

  return list.map((item, idx) => {
    const x = list.length === 1 ? 400 : padL + (idx / (list.length - 1)) * plotW
    const y = botY - (Math.max(0, Number(item.value) || 0) / maxVal.value) * plotH
    const secY = botY - (Math.max(0, Number(item.secondaryValue) || 0) / maxSecondaryVal.value) * plotH
    const paretoY = botY - (Math.min(100, Math.max(0, Number(item.cumulativePct) || 0)) / 100) * plotH
    const shortLabel = item.label.length > 11 ? item.label.slice(0, 10) + '…' : item.label
    return { ...item, x, y, secY, paretoY, barW, shortLabel }
  })
})

const lineAreaPath = computed(() => {
  const pts = svgCartesianPoints.value
  if (pts.length < 2) return ''
  const mid = pts.map(p => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
  return `M ${pts[0].x.toFixed(1)} 205 ${mid} L ${pts[pts.length - 1].x.toFixed(1)} 205 Z`
})

const CIRCUMFERENCE = 2 * Math.PI * 76
const donutSlices = computed(() => {
  const total = totalPositiveSum.value
  let accOffset = 0
  return (props.series || []).map((item, idx) => {
    const val = Math.max(0, Number(item.value) || 0)
    const dash = (total > 0 ? val / total : 0) * CIRCUMFERENCE
    const sl = { ...item, color: getColor(idx), dash, gap: Math.max(0, CIRCUMFERENCE - dash), offset: accOffset }
    accOffset += dash
    return sl
  })
})

const hoveredSlice = computed(() => (hoveredIdx.value >= 0 ? donutSlices.value[hoveredIdx.value] || null : null))

const getSubVal = (row, sk) => {
  const hit = (row.breakdown || []).find(b => b.subKey === sk)
  return hit ? hit.value : 0
}

const getHeatCellStyle = (val) => {
  if (!val || val <= 0) {
    return isDark.value
      ? { backgroundColor: 'rgba(11, 17, 32, 0.55)', color: '#475569' }
      : { backgroundColor: '#f8fafc', color: '#cbd5e1' }
  }
  const ratio = Math.min(1, Math.max(0.16, val / maxSubCellVal.value))
  const hex = getColor(0).replace('#', '')
  const r = parseInt(hex.substring(0, 2), 16) || 88
  const g = parseInt(hex.substring(2, 4), 16) || 179
  const b = parseInt(hex.substring(4, 6), 16) || 71
  const alpha = isDark.value ? Math.min(0.92, ratio * 0.88 + 0.08) : ratio * 0.86

  return {
    backgroundColor: `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`,
    color: isDark.value ? '#ffffff' : (ratio > 0.50 ? '#ffffff' : '#0f172a')
  }
}
</script>

<style scoped>
.chart-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.chart-scrollbar::-webkit-scrollbar-track { background: transparent; }
.chart-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.chart-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>