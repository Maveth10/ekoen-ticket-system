<template>
  <div :style="accentCssVars" class="flex-1 min-w-0 flex flex-col gap-3 h-full">
    <template v-if="store.activeModule !== 'logs'">
      <div
        v-if="groupedParts.length === 0"
        class="p-8 sm:p-12 text-center font-bold rounded-2xl border w-full shadow-sm"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'"
      >
        Brak asortymentu spełniającego kryteria wyszukiwania.
      </div>

      <div
        v-for="(group, gIdx) in groupedParts"
        :key="group.id"
        class="storage-card w-full flex flex-col transition-colors duration-200 rounded-2xl border mb-2.5 shadow-sm"
        :class="getGroupCardClass(group.id, gIdx)"
      >
        <!-- Nagłówek Akordeonu -->
        <div
          @click="$emit('toggle-category', group.id)"
          class="flex items-center justify-between p-3.5 sm:p-4 cursor-pointer select-none transition-colors gap-3 sm:gap-4"
          :class="isExpanded(group.id)
            ? (isDark ? 'rounded-t-2xl border-b border-slate-800 bg-[var(--acc-soft)]' : 'rounded-t-2xl border-b border-slate-200 bg-[var(--acc-soft)]')
            : 'rounded-2xl hover:bg-[var(--acc-soft)]'"
        >
          <div class="flex items-center gap-3 flex-1 min-w-0">
            <!-- WIDOK CENTRALNY LUB KOSZYK OGÓLNY -->
            <template v-if="isGeneral(group.id) || store.activeModule !== 'mobile'">
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-lg font-black transition-colors"
                :class="isExpanded(group.id)
                  ? 'text-[var(--acc)] bg-[var(--acc-soft)] border border-[var(--acc-border)]'
                  : (isDark ? 'text-slate-400 bg-slate-800' : 'text-slate-500 bg-slate-100')"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              </div>
              <div class="flex flex-col min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3
                    class="text-[13px] sm:text-[14px] font-black tracking-tight uppercase truncate"
                    :class="isExpanded(group.id) ? 'text-[var(--acc)]' : (isDark ? 'text-slate-100' : 'text-slate-800')"
                  >
                    {{ group.name }}
                  </h3>
                  <span
                    v-if="store.activeModule === 'zg_central' && getGroupLowStockCount(group) > 0"
                    class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0"
                    :class="isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200'"
                  >
                    Niski stan: {{ getGroupLowStockCount(group) }}
                  </span>
                </div>
                <span class="text-[10px] font-bold uppercase tracking-widest mt-0.5" :class="isExpanded(group.id) ? 'text-[var(--acc)] opacity-85' : 'text-slate-400'">
                  {{ group.items.length }} POZYCJI • ŁĄCZNIE {{ getGroupTotalQty(group) }} SZT.
                </span>
              </div>
            </template>

            <!-- WIDOK TECHNIKA (W TERENIE) -->
            <template v-else>
              <div
                class="w-10 h-10 rounded-[14px] flex items-center justify-center text-white font-black text-sm shrink-0 shadow-sm"
                :style="{ backgroundColor: group.color || activeAccentHex }"
              >
                {{ getInitials(group.name) }}
              </div>

              <div class="flex flex-col justify-center min-w-0">
                <h3 class="text-[13px] font-black tracking-wider uppercase truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ group.name }}
                </h3>
                <span v-if="group.items.length > 0" class="text-[9.5px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                  {{ group.items.length }} POZYCJI • {{ getGroupTotalQty(group) }} SZT. W AUCIE
                </span>
                <span v-else class="text-[9.5px] font-bold text-slate-400 opacity-60 uppercase tracking-widest mt-0.5">
                  BRAK CZĘŚCI W AUCIE
                </span>
              </div>
            </template>
          </div>

          <div
            class="flex items-center justify-center w-8 h-8 rounded-full border transition-transform duration-200 shrink-0"
            :class="isExpanded(group.id)
              ? 'rotate-180 border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
              : (isDark ? 'text-slate-400 border-slate-700 bg-slate-800' : 'text-slate-400 border-slate-200 bg-white')"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>

        <!-- WNĘTRZE AKORDEONU (v-if zamiast v-show — bez overflow-hidden, aby działało sticky thead) -->
        <div v-if="isExpanded(group.id)" class="w-full rounded-b-2xl">

          <!-- A. WIDOK MOBILNY I TABLETOWY (< 1024px — KARTY POD KCIUK BEZ POZIOMEGO SCROLLA) -->
          <div class="lg:hidden flex flex-col divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-300/70'">
            <div v-if="group.items.length === 0" class="py-6 px-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Brak przypisanego sprzętu.
            </div>

            <div
              v-for="(p, pIdx) in group.items"
              :key="'mob_' + (p.id_sku || p.sku || p.id)"
              @click="$emit('lock-part', p.id_sku || p.sku || p.id)"
              class="p-3.5 flex flex-col gap-2.5 transition-colors cursor-pointer active:bg-[var(--acc-soft)]"
              :class="getPartRowClass(p, pIdx)"
            >
              <div class="flex items-start justify-between gap-2.5">
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap mb-0.5">
                    <span
                      @click.stop="$emit('copy-sku', p.id_sku || p.sku)"
                      class="inline-block text-[10.5px] font-mono font-black text-[var(--acc)] hover:underline"
                    >
                      {{ p.id_sku || p.sku || '-' }}
                    </span>

                    <span
                      v-if="p.vehicle_plate"
                      class="px-1.5 py-0.5 rounded text-[9px] font-mono font-black uppercase border"
                      :class="isDark ? 'bg-sky-500/15 border-sky-500/35 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'"
                    >
                      {{ p.vehicle_plate }}
                    </span>
                    <span
                      v-else-if="p.serial_number"
                      class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold border"
                      :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                    >
                      S/N: {{ p.serial_number }}
                    </span>
                  </div>

                  <div class="text-xs font-extrabold leading-snug break-words" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ p.name }}
                  </div>

                  <div v-if="p.inspection_date || p.insurance_date" class="flex items-center gap-2 flex-wrap mt-1 text-[10px] font-mono font-bold text-slate-400">
                    <span v-if="p.inspection_date">Badanie/Wzorc.: {{ String(p.inspection_date).slice(0, 10) }}</span>
                    <span v-if="p.insurance_date">• OC: {{ String(p.insurance_date).slice(0, 10) }}</span>
                  </div>
                </div>

                <!-- Liczniki stanów na karcie mobilnej -->
                <div class="flex items-center gap-1.5 shrink-0">
                  <div
                    class="px-2.5 py-1 rounded-xl border text-center min-w-[52px]"
                    :class="getMainStockVal(p) <= store.lowStockThreshold
                      ? (isDark ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-red-50 border-red-200 text-red-600')
                      : (isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800')"
                  >
                    <span class="block text-[8px] font-black uppercase opacity-70">{{ store.activeModule === 'mobile' ? 'Auto' : 'ZG' }}</span>
                    <span class="font-mono font-black text-xs">{{ getMainStockVal(p) }}</span>
                  </div>

                  <div
                    v-if="store.activeModule !== 'mobile'"
                    class="px-2 py-1 rounded-xl border text-center min-w-[46px]"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
                  >
                    <span class="block text-[8px] font-black uppercase opacity-70">WAW</span>
                    <span class="font-mono font-black text-xs">{{ parseInt(p.warsaw_stock, 10) || 0 }}</span>
                  </div>
                </div>
              </div>

              <!-- Przyciski operacji pod kciuk: Magazyn Centralny -->
              <div
                v-if="store.activeModule !== 'mobile'"
                class="grid gap-1.5 pt-0.5"
                :class="isTechnician ? 'grid-cols-2' : 'grid-cols-3'"
              >
                <button
                  type="button"
                  @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'PRZESUNIĘCIE', 'ZG', isTechnician ? (ownStorageTechId || 'WA') : 'WA')"
                  class="h-9 rounded-xl border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider active:scale-95 transition-transform cursor-pointer"
                  :class="isDark ? 'bg-slate-900' : 'bg-white'"
                >
                  {{ isTechnician ? '↕ Na moje auto' : '↕ Przesuń' }}
                </button>

                <button
                  v-if="!isTechnician"
                  type="button"
                  @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'DOSTAWA', '', 'ZG')"
                  class="h-9 rounded-xl border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider active:scale-95 transition-transform cursor-pointer"
                  :class="isDark ? 'bg-slate-900' : 'bg-white'"
                >
                  + Dostawa
                </button>

                <button
                  type="button"
                  @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'ZUŻYCIE', 'ZG', '')"
                  class="h-9 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider shadow-xs active:scale-95 transition-transform cursor-pointer"
                >
                  ✓ Zużycie
                </button>
              </div>

              <!-- Przyciski operacji pod kciuk: W Terenie (Auta) -->
              <div v-else-if="canOperateMobileGroup(group)" class="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'PRZESUNIĘCIE', resolveMobileSourceId(group, p), 'ZG')"
                  class="h-9 rounded-xl border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider active:scale-95 transition-transform cursor-pointer"
                  :class="isDark ? 'bg-slate-900' : 'bg-white'"
                >
                  ↕ Zwróć do ZG
                </button>
                <button
                  type="button"
                  @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'ZUŻYCIE', resolveMobileSourceId(group, p), '')"
                  class="h-9 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider shadow-xs active:scale-95 transition-transform cursor-pointer"
                >
                  ✓ Zużycie
                </button>
              </div>

              <!-- Dla technika przeglądającego cudze auto: czytelny przycisk podglądu stanów zamiast zablokowanej akcji -->
              <div v-else class="flex items-center justify-between pt-0.5 text-[10px] font-bold text-slate-400">
                <span>Podgląd wyposażenia innego serwisanta</span>
                <span class="text-[var(--acc)] font-black uppercase">Stany ›</span>
              </div>
            </div>
          </div>

          <!-- B. WIDOK DESKTOPOWY (>= 1024px — WZMOCNIONA ZEBRA + PRZYKLEJONY NAGŁÓWEK) -->
          <div class="hidden lg:block w-full rounded-b-2xl">
            <table class="w-full text-left border-collapse table-fixed">
              <thead
                class="text-[9px] font-black uppercase tracking-widest border-b sticky top-0 z-[70] shadow-sm"
                :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
              >
                <tr>
                  <th class="py-3 px-4 xl:px-6 w-32 xl:w-36">SKU / Indeks</th>
                  <th class="py-3 px-4 w-auto pr-4">Nazwa Części</th>
                  <th class="py-3 px-2 w-20 xl:w-24 text-center">{{ store.activeModule === 'mobile' ? 'W AUCIE' : 'MAGAZYN' }}</th>
                  <th v-if="store.activeModule !== 'mobile'" class="py-3 px-2 w-16 xl:w-20 text-center">WAW</th>
                  <th class="py-3 px-3 w-20 xl:w-24 text-center text-red-400">Zużyte</th>
                  <th class="py-3 px-4 xl:px-6 w-[285px] xl:w-[310px] text-right">Akcje</th>
                </tr>
              </thead>
              <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="group.items.length === 0">
                  <td :colspan="store.activeModule !== 'mobile' ? 6 : 5" class="py-8 px-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Brak przypisanego sprzętu.
                  </td>
                </tr>
                <tr
                  v-else
                  v-for="(p, pIdx) in group.items"
                  :key="p.id_sku || p.sku || p.id"
                  class="transition-colors cursor-pointer group/row"
                  :class="getPartRowClass(p, pIdx)"
                  @click="$emit('lock-part', p.id_sku || p.sku || p.id)"
                  @mouseenter="$emit('hover-part', p.id_sku || p.sku || p.id)"
                >
                  <td class="py-3.5 px-6 text-[11px] font-mono font-bold align-middle" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    <span
                      @click.stop="$emit('copy-sku', p.id_sku || p.sku)"
                      class="hover:text-[var(--acc)] transition-colors cursor-pointer"
                      title="Kliknij, aby skopiować indeks SKU"
                    >
                      {{ p.id_sku || p.sku || '-' }}
                    </span>
                  </td>

                  <td class="py-3.5 px-4 align-middle">
                    <span class="font-bold text-[13px] leading-relaxed break-words block w-full pr-2" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ p.name }}
                    </span>
                  </td>

                  <td
                    class="py-3.5 px-2 align-middle text-center font-black text-sm"
                    :class="getMainStockVal(p) <= store.lowStockThreshold ? 'text-red-500' : (isDark ? 'text-slate-100' : 'text-slate-800')"
                  >
                    {{ getMainStockVal(p) }}
                  </td>

                  <td
                    v-if="store.activeModule !== 'mobile'"
                    class="py-3.5 px-2 align-middle text-center font-black text-sm"
                    :class="(parseInt(p.warsaw_stock, 10) || 0) <= store.lowStockThreshold ? 'text-red-500' : (isDark ? 'text-slate-200' : 'text-slate-800')"
                  >
                    {{ parseInt(p.warsaw_stock, 10) || 0 }}
                  </td>

                  <td
                    class="py-3.5 px-4 align-middle text-center font-bold text-sm"
                    :class="(parseInt(p.used_stock, 10) || 0) > 0 ? 'text-red-500 font-black' : 'text-slate-400 opacity-60'"
                  >
                    {{ (parseInt(p.used_stock, 10) || 0) > 0 ? parseInt(p.used_stock, 10) : '-' }}
                  </td>

                  <td class="py-3.5 px-6 align-middle">
                    <div v-if="store.activeModule !== 'mobile'" class="flex justify-end items-center gap-1.5 w-full opacity-100 xl:opacity-75 xl:group-hover/row:opacity-100 transition-opacity">
                      <button
                        @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'PRZESUNIĘCIE', 'ZG', isTechnician ? (ownStorageTechId || 'WA') : 'WA')"
                        class="text-[9px] font-extrabold border border-[var(--acc-border)] text-[var(--acc)] px-2 py-1.5 rounded-lg hover:bg-[var(--acc-soft)] shadow-2xs uppercase tracking-widest transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                        :class="isDark ? 'bg-slate-900' : 'bg-white'"
                        title="Przesuń między magazynem a autem lub oddziałem"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M17 3v18"/><path d="m21 7-4-4-4 4"/><path d="M7 21V3"/><path d="m3 17 4 4 4-4"/></svg> PRZESUŃ
                      </button>
                      <button
                        v-if="!isTechnician"
                        @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'DOSTAWA', '', 'ZG')"
                        class="text-[9px] font-extrabold border border-[var(--acc-border)] text-[var(--acc)] px-2.5 py-1.5 rounded-lg hover:bg-[var(--acc-soft)] shadow-2xs uppercase tracking-widest transition-colors flex items-center gap-1 shrink-0 whitespace-nowrap cursor-pointer"
                        :class="isDark ? 'bg-slate-900' : 'bg-white'"
                        title="Zarejestruj nową dostawę"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> DOSTAWA
                      </button>
                      <button
                        @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'ZUŻYCIE', 'ZG', '')"
                        class="text-[9px] font-extrabold border border-[var(--acc)] bg-[var(--acc)] text-white px-3 py-1.5 rounded-lg hover:brightness-95 shadow-sm uppercase tracking-widest flex items-center gap-1 transition-all shrink-0 whitespace-nowrap cursor-pointer"
                      >
                        ZUŻYCIE <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                      </button>
                    </div>

                    <div v-else-if="canOperateMobileGroup(group)" class="flex justify-end items-center gap-2 w-full whitespace-nowrap opacity-100 xl:opacity-75 xl:group-hover/row:opacity-100 transition-opacity">
                      <button
                        @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'PRZESUNIĘCIE', resolveMobileSourceId(group, p), 'ZG')"
                        class="text-[9px] font-extrabold border border-[var(--acc-border)] text-[var(--acc)] px-3 py-1.5 rounded-lg hover:bg-[var(--acc-soft)] shadow-2xs uppercase tracking-widest flex items-center gap-1 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                        :class="isDark ? 'bg-slate-900' : 'bg-white'"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M17 3v18"/><path d="m21 7-4-4-4 4"/><path d="M7 21V3"/><path d="m3 17 4 4 4-4"/></svg> ZWRÓĆ
                      </button>
                      <button
                        @click.stop="$emit('open-movement', (p.id_sku || p.sku || p.id), 'ZUŻYCIE', resolveMobileSourceId(group, p), '')"
                        class="text-[9px] font-extrabold border border-[var(--acc)] bg-[var(--acc)] text-white px-3 py-1.5 rounded-lg hover:brightness-95 shadow-sm uppercase tracking-widest flex items-center gap-1 transition-all shrink-0 whitespace-nowrap cursor-pointer"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg> ZUŻYCIE
                      </button>
                    </div>
                    <div v-else class="text-right text-[10px] font-bold text-slate-400">Podgląd</div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </template>

    <!-- ZAPASOWY WIDOK LOGÓW (z przyklejonym nagłówkiem) -->
    <div
      v-else
      class="w-full border rounded-2xl shadow-sm min-h-max"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
    >
      <div class="w-full max-lg:overflow-x-auto custom-scrollbar">
        <table class="w-full text-left border-collapse table-fixed select-none max-lg:min-w-[820px]">
          <thead
            class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[70] shadow-sm"
            :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
          >
            <tr>
              <th class="py-4 px-6 w-40">DATA OPERACJI</th>
              <th class="py-4 px-5 w-36">TYP RUCHU</th>
              <th class="py-4 px-5 w-auto min-w-[200px]">ASORTYMENT</th>
              <th class="py-4 px-5 w-24 text-center">ILOŚĆ</th>
              <th class="py-4 px-6 w-64">POWIĄZANIA / CEL</th>
            </tr>
          </thead>
          <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <tr v-if="filteredLogs.length === 0">
              <td colspan="5" class="p-12 text-center text-slate-400 font-bold">Brak historii operacji.</td>
            </tr>
            <tr
              v-else
              v-for="(log, idx) in filteredLogs"
              :key="idx"
              class="transition-colors hover:bg-[var(--acc-soft)]"
              :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
            >
              <td class="py-3.5 px-6 text-[11px] font-bold text-slate-400 font-mono tracking-wide leading-relaxed" v-html="formatDate(log.created_at || log.timestamp || log.date)"></td>

              <td class="py-3.5 px-5">
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest border"
                  :class="isZuzycie(log.operation_type)
                    ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200')
                    : isPrzesuniecie(log.operation_type)
                      ? (isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/30' : 'bg-blue-50 text-blue-600 border-blue-200')
                      : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'"
                >
                  {{ isZuzycie(log.operation_type) ? 'ZUŻYCIE' : isPrzesuniecie(log.operation_type) ? 'PRZESUNIĘCIE' : 'DOSTAWA' }}
                </span>
              </td>

              <td class="py-3.5 px-5">
                <div class="flex flex-col">
                  <span class="font-bold text-[12px] leading-tight break-words w-full" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ getPartDetails(log).name }}</span>
                  <span class="text-[10px] font-mono text-slate-400 mt-0.5">{{ getPartDetails(log).sku }}</span>
                </div>
              </td>

              <td class="py-3.5 px-5 text-center">
                <span
                  class="inline-block px-3 py-1 rounded-lg border font-black text-[13px]"
                  :class="[
                    isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-white border-slate-200',
                    isZuzycie(log.operation_type) ? 'text-red-500' : isPrzesuniecie(log.operation_type) ? 'text-sky-500' : 'text-[var(--acc)]'
                  ]"
                >
                  {{ isZuzycie(log.operation_type) ? '-' : '+' }}{{ log.quantity }}
                  <span class="text-[9px] text-slate-400 uppercase font-bold">{{ getPartDetails(log).unit }}</span>
                </span>
              </td>

              <td class="py-3.5 px-6 text-[11px] font-bold flex flex-col gap-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                <span class="flex items-center gap-1.5 flex-wrap">
                  <span class="text-slate-400">{{ getLogLocationName(log.source) }}</span>
                  <svg v-if="log.destination" class="w-3 h-3 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="9 18 15 12 9 6"/></svg>
                  <span v-if="log.destination">{{ getLogLocationName(log.destination) }}</span>
                </span>
                <span
                  v-if="log.ticket_id || log.ticket_code"
                  class="text-[9px] font-bold px-1.5 py-0.5 rounded w-max border mt-1 truncate max-w-[200px]"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
                >
                  ZGŁ.: {{ log.ticket_id || log.ticket_code }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStorageStore } from '../../stores/useStorageStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

const props = defineProps({
  groupedParts: { type: Array, default: () => [] },
  filteredLogs: { type: Array, default: () => [] }
})

const emit = defineEmits(['toggle-category', 'lock-part', 'hover-part', 'open-movement', 'copy-sku'])
const store = useStorageStore()
const {
  isDark,
  canManage,
  isTechnician,
  myTechId,
  isMyTechRecord,
  activeAccentHex,
  accentCssVars
} = useModalIntelligence()

const ownStorageTechId = computed(() => {
  const own = (store.techs || []).find(t => isMyTechRecord(t))
  return own?.id || myTechId.value || ''
})

const getTechQtyOnPart = (part, techName) => {
  if (!part || !techName) return 0
  if (part[techName] !== undefined) return parseInt(part[techName], 10) || 0
  const low = String(techName).trim().toLowerCase()
  const key = Object.keys(part).find(k => k.trim().toLowerCase() === low)
  return key ? (parseInt(part[key], 10) || 0) : 0
}

const canOperateMobileGroup = (group) => {
  if (canManage.value || !isTechnician.value) return true
  if (isGeneral(group?.id)) return Boolean(ownStorageTechId.value)
  return isMyTechRecord(group?.id) || isMyTechRecord(group?.name)
}

const resolveMobileSourceId = (group, part) => {
  if (group?.id && !isGeneral(group.id)) return group.id
  if (isTechnician.value && ownStorageTechId.value) return ownStorageTechId.value
  const firstHolder = (store.techs || []).find(t => getTechQtyOnPart(part, t?.name) > 0)
  return firstHolder?.id || 'ZG'
}

const getMainStockVal = (p) =>
  store.activeModule === 'zg_central' ? (parseInt(p.zg_stock, 10) || 0) : (parseInt(p.stockOverride, 10) || 0)

const isZuzycie = (op) => String(op || '').toUpperCase().replace('Ż', 'Z') === 'ZUZYCIE'
const isPrzesuniecie = (op) => String(op || '').toUpperCase().replace('Ę', 'E') === 'PRZESUNIECIE'

// Wzmocniona zebra kart akordeonu i wierszy
const getGroupCardClass = (groupId, gIdx) => {
  if (isExpanded(groupId)) {
    return isDark.value
      ? 'bg-slate-900 border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
      : 'bg-white border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
  }
  if (isDark.value) {
    return gIdx % 2 === 0
      ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
      : 'bg-slate-800 border-slate-700 hover:border-slate-500'
  }
  return gIdx % 2 === 0
    ? 'bg-white border-slate-200 hover:border-slate-300'
    : 'bg-slate-200/75 border-slate-300/90 hover:border-slate-400'
}

const getPartRowClass = (p, pIdx) => {
  const key = p.id_sku || p.sku || p.id
  if (store.lockedPartId === key) {
    return 'bg-[var(--acc-soft)] ring-1 ring-inset ring-[var(--acc-border)]'
  }
  if (isDark.value) {
    return [
      'hover:bg-[var(--acc-soft)]',
      pIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
    ]
  }
  return [
    'hover:bg-[var(--acc-soft)]',
    pIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
  ]
}

const isExpanded = (id) => {
  if (store.activeModule === 'zg_central') return (store.expandedCategoriesZG || []).includes(id)
  if (store.activeModule === 'mobile') return (store.expandedCategoriesMobile || []).includes(id)
  return false
}

const isGeneral = (id) => id === 'WIDOK OGÓLNY (WSZYSTKIE CZĘŚCI)'

const getGroupTotalQty = (group) => {
  if (!group?.items?.length) return 0
  if (store.activeModule === 'mobile') {
    return group.items.reduce((acc, p) => acc + (parseInt(p.stockOverride, 10) || 0), 0)
  }
  return group.items.reduce((acc, p) => acc + (parseInt(p.zg_stock, 10) || 0), 0)
}

const getGroupLowStockCount = (group) => {
  if (!group?.items?.length) return 0
  const thr = store.lowStockThreshold !== undefined ? Number(store.lowStockThreshold) : 3
  return group.items.filter(p => (parseInt(p.zg_stock, 10) || 0) <= thr).length
}

const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const formatDate = (raw) => {
  if (!raw) return 'Brak daty'
  try {
    const d = new Date(raw)
    if (isNaN(d.getTime())) return String(raw).replace('T', ' ').substring(0, 16)
    const formatter = new Intl.DateTimeFormat('pl-PL', {
      timeZone: 'Europe/Warsaw', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
    })
    const parts = formatter.formatToParts(d)
    const vals = {}
    parts.forEach(p => { vals[p.type] = p.value })
    return `${vals.year}-${vals.month}-${vals.day}<br><span class="text-[10px] text-slate-400 font-medium">${vals.hour}:${vals.minute}</span>`
  } catch (e) {
    return String(raw).replace('T', ' ').substring(0, 16)
  }
}

const partsByKeyMap = computed(() => {
  const map = new Map()
  ;(store.parts || []).forEach(x => {
    if (x.id_sku) map.set(String(x.id_sku).trim().toLowerCase(), x)
    if (x.sku) map.set(String(x.sku).trim().toLowerCase(), x)
    if (x.id) map.set(String(x.id).trim().toLowerCase(), x)
  })
  return map
})

const techNameByIdMap = computed(() => {
  const map = new Map()
  ;(store.techs || []).forEach(t => {
    if (t?.id) map.set(String(t.id).trim(), t.name)
  })
  return map
})

const getPartDetails = (log) => {
  const logIdStr = String(log.part_id || log.part_sku || log.sku || '').trim().toLowerCase()
  const p = logIdStr ? partsByKeyMap.value.get(logIdStr) : null
  return {
    name: p ? p.name : 'Nieznany element',
    sku: p ? (p.id_sku || p.sku) : (log.part_id || log.part_sku || '-'),
    unit: p ? (p.unit || 'szt.') : 'SZT.'
  }
}

const getLogLocationName = (locId) => {
  if (!locId) return '-'
  if (locId === 'ZG') return 'Magazyn (Zielona Góra)'
  if (locId === 'WAW' || locId === 'WA') return 'Magazyn (Warszawa)'
  return techNameByIdMap.value.get(String(locId).trim()) || locId
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>