<template>
  <div :style="accentCssVars" class="px-3.5 sm:px-6 lg:px-8 pt-4 pb-8 flex-1 flex flex-col relative shrink-0">

    <div
      v-if="isLoading && (!groupedBillings || groupedBillings.length === 0)"
      class="p-10 sm:p-12 text-center text-slate-400 font-bold rounded-2xl border shadow-sm w-full animate-pulse"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
    >
      Ładowanie bilingów...
    </div>

    <div
      v-else-if="!groupedBillings || groupedBillings.length === 0"
      class="p-10 sm:p-12 text-center text-slate-400 font-bold rounded-2xl border shadow-sm w-full"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
    >
      Brak zgłoszeń spełniających kryteria rozliczeń.
    </div>

    <div v-else class="w-full flex flex-col gap-3.5 relative z-10 pb-28">

      <div
        v-for="(group, gIdx) in groupedBillings"
        :key="group.key"
        class="billing-card group w-full flex flex-col border rounded-2xl shadow-sm transition-colors duration-200"
        :class="getGroupContainerClass(group, gIdx)"
      >

        <!-- =============================================================== -->
        <!-- NAGŁÓWEK AKORDEONU MIESIĄCA / GRUPY (RESPONSYWNY)               -->
        <!-- =============================================================== -->
        <div
          @click="$emit('toggle-accordion', group.key)"
          class="flex flex-wrap lg:flex-nowrap items-center justify-between p-3.5 sm:p-4 cursor-pointer select-none transition-colors gap-3"
          :class="[getGroupHeaderClass(group), isGroupOpen(group) ? 'rounded-t-2xl' : 'rounded-2xl']"
        >
          <!-- Lewa Strona -->
          <div class="flex items-center gap-3.5 flex-1 min-w-[210px] pointer-events-none">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center font-black shadow-2xs border shrink-0" :class="getGroupIconClass(group)">
              <svg v-if="group.key === '9999-99'" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <svg v-else-if="group.key === '9999-98'" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4Z"/></svg>
              <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <div class="flex flex-col min-w-0">
              <h3 class="text-xs sm:text-sm font-black tracking-tight uppercase truncate" :class="getGroupTextClass(group)">
                {{ group.label }}
              </h3>
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 whitespace-nowrap">
                {{ group.items.length }} ZGŁOSZEŃ W GRUPIE
              </span>
            </div>
          </div>

          <!-- Środek (Średnia — widoczna od md) -->
          <div
            class="hidden md:flex flex-col justify-center shrink-0 w-[220px] xl:w-[270px] px-5 border-l pointer-events-none whitespace-nowrap"
            :class="isDark ? 'border-slate-800' : 'border-slate-200/70'"
          >
            <span class="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-0.5 truncate w-full">
              Średnia wartość na zgłoszenie
            </span>
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
              <span class="text-[13px] font-black font-mono tracking-tight" :class="isDark ? 'text-slate-200' : 'text-slate-600'">
                {{ getGroupAvg(group) }}
              </span>
            </div>
          </div>

          <!-- Prawa Strona -->
          <div
            class="flex items-center justify-end gap-3.5 shrink-0 ml-auto lg:w-[250px] xl:w-[270px] lg:border-l lg:pl-5 whitespace-nowrap"
            :class="isDark ? 'lg:border-slate-800' : 'lg:border-slate-200/70'"
          >
            <div class="flex flex-col items-end">
              <div class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                ROZLICZONO:
                <span class="font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  {{ group.settledCount }} / {{ group.items.length }}
                </span>
              </div>
              <div class="flex items-center gap-2 mt-1 z-10 relative">
                <span
                  class="text-[13.5px] sm:text-[14px] font-black font-mono tracking-tight"
                  :class="group.key === '9999-99' ? 'text-orange-500' : (group.key === '9999-98' ? 'text-sky-500' : 'text-[var(--acc)]')"
                >
                  {{ getGroupTotal(group) }}
                </span>
                <button
                  type="button"
                  @click.stop="$emit('toggle-currency', group.key)"
                  class="text-[9px] font-black uppercase tracking-widest border rounded-md px-1.5 py-0.5 shadow-2xs transition-colors shrink-0 cursor-pointer"
                  :class="getCurrencyBtnClass(group.key)"
                >
                  {{ getCurrencyCode(group.key) === 'EUR' ? '€ ➔ PLN' : 'PLN ➔ €' }}
                </button>
              </div>
            </div>

            <div
              class="flex items-center justify-center w-8 h-8 rounded-full border transition-transform duration-200 ml-0.5 shrink-0"
              :class="getGroupChevronClass(group)"
            >
              <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- WNĘTRZE AKORDEONU (v-if — ZERO UKRYTYCH TABEL W ZWINIĘTYCH GRUPACH) -->
        <!-- =============================================================== -->
        <div
          v-if="isGroupOpen(group)"
          class="border-t"
          :class="isDark ? 'bg-[#0b1120]/85 border-slate-800' : 'bg-slate-50/85 border-slate-200/80'"
        >

          <!-- A. KARTY MOBILNE I TABLETOWE (< 1024px) -->
          <div class="lg:hidden divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <div
              v-for="(item, mIdx) in group.items"
              :key="'mbil_' + item.id"
              class="p-3.5 space-y-2.5 transition-colors"
              :class="[
                getZebraRowClass(item, mIdx),
                getRowLeftBorderClass(item)
              ]"
            >
              <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-start gap-2 min-w-0">
                  <!-- Dotykowy obszar zaznaczania pozycji -->
                  <button
                    type="button"
                    @click.stop="$emit('toggle-select', item.id)"
                    class="w-6 h-7 -ml-1 flex items-center justify-center shrink-0 cursor-pointer"
                    title="Zaznacz pozycję"
                  >
                    <span
                      class="w-1.5 h-5 rounded-full transition-all"
                      :class="selectedIds.includes(item.id)
                        ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                        : (isDark ? 'bg-slate-700' : 'bg-slate-300')"
                    ></span>
                  </button>

                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span
                        @click.stop="$emit('copy', item.ticket_id)"
                        class="font-mono font-black text-xs cursor-pointer hover:text-[var(--acc)]"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                      >
                        #{{ item.ticket_id || '-' }}
                      </span>
                      <span
                        @click.stop="$emit('copy', item.qp)"
                        class="font-mono font-black text-xs text-[var(--acc)] cursor-pointer hover:underline"
                      >
                        {{ item.qp || '-' }}
                      </span>
                      <span
                        class="px-2 py-0.5 rounded text-[8.5px] font-black uppercase border"
                        :class="getStatusBadgeMeta(item).boxClass"
                      >
                        {{ getStatusBadgeMeta(item).label }}
                      </span>
                      <span
                        v-if="getSummary(item).revisit"
                        class="px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase"
                        :class="isDark ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-rose-100 text-rose-700 border-rose-200'"
                      >
                        Ponowna wizyta!
                      </span>
                    </div>

                    <div class="text-[11px] font-extrabold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                      {{ item.client || '-' }} • {{ getEffectiveDateText(item) }}
                    </div>
                  </div>
                </div>

                <!-- Prawa kolumna: Kwota + Tryb + Plakietka FV -->
                <div class="text-right shrink-0">
                  <div class="font-mono font-black text-xs sm:text-[13px]" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ getSummary(item).amountText }}
                  </div>
                  <div class="flex items-center justify-end gap-1 mt-0.5 flex-wrap">
                    <span
                      v-if="getSummary(item).fvBadge"
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border"
                      :class="getSummary(item).fvIssued
                        ? (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                        : (isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300')"
                    >
                      {{ getSummary(item).fvBadge }}
                    </span>
                    <span
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border"
                      :class="getSummary(item).mode === 'EKOEN'
                        ? (isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200')
                        : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'"
                    >
                      {{ getSummary(item).mode }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Zakres cennikowy / Oferta + Trasa / Notatki -->
              <div
                v-if="getSummary(item).detailsPrimary || getSummary(item).detailsSecondary"
                class="rounded-xl px-2.5 py-2 border space-y-0.5"
                :class="isDark ? 'bg-[#0b1120]/55 border-slate-800/90' : 'bg-slate-50/90 border-slate-200/70'"
              >
                <div v-if="getSummary(item).detailsPrimary" class="text-[11px] font-bold leading-snug line-clamp-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  {{ getSummary(item).detailsPrimary }}
                </div>
                <div v-if="getSummary(item).detailsSecondary" class="text-[10.5px] font-medium text-slate-400 leading-snug line-clamp-2">
                  {{ getSummary(item).detailsSecondary }}
                </div>
              </div>

              <!-- Dolny pasek akcji pod kciuk -->
              <div class="flex items-center justify-between gap-2 pt-1">
                <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <span
                    v-if="getTechDisplayMeta(item).lastTech"
                    class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase border truncate max-w-[155px]"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    :style="getTechPillStyle(getTechDisplayMeta(item).lastTech)"
                    :title="getTechDisplayMeta(item).tooltip"
                  >
                    {{ getTechDisplayMeta(item).lastTech }}{{ getTechDisplayMeta(item).extraCount > 0 ? ` (+${getTechDisplayMeta(item).extraCount})` : '' }}
                  </span>

                  <button
                    v-if="getItemVisits(item).length > 1"
                    type="button"
                    @click.stop="toggleRowVisits(item.id)"
                    class="h-7 px-2.5 rounded-lg border text-[9.5px] font-black uppercase flex items-center gap-1 cursor-pointer active:scale-95 transition-all"
                    :class="expandedRowIds.has(item.id)
                      ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
                      : (isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200')"
                  >
                    <span>Wizyty ({{ getItemVisits(item).length }})</span>
                  </button>
                </div>

                <div class="flex items-center gap-1.5 shrink-0 ml-auto">
                  <a
                    v-if="getSummary(item).reportUrl"
                    :href="getSummary(item).reportUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click.stop
                    class="h-8 px-2.5 rounded-xl border text-[9.5px] font-black uppercase flex items-center justify-center"
                    :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
                  >
                    PDF
                  </a>
                  <button
                    type="button"
                    @click.stop="$emit('open-settlement', item.id)"
                    class="h-8 border font-extrabold px-3.5 rounded-xl text-[10px] uppercase tracking-wider cursor-pointer active:scale-95 transition-all"
                    :class="getActionBtnClass(item)"
                  >
                    {{ getActionBtnText(item) }}
                  </button>
                </div>
              </div>

              <!-- Rozwinięte wizyty na karcie mobilnej -->
              <div
                v-if="expandedRowIds.has(item.id) && getItemVisits(item).length > 1"
                class="pt-2 space-y-1.5"
              >
                <div
                  v-for="(v, vIdx) in getItemVisits(item)"
                  :key="'mv_' + v.key"
                  class="p-2.5 rounded-xl border text-[11px] space-y-1"
                  :class="isDark
                    ? (vIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700')
                    : (vIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-100 border-slate-200')"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-black text-[10px] text-violet-500 uppercase truncate">
                      Wizyta {{ v.label }} • {{ v.date }}{{ v.tech ? ` • ${v.tech}` : '' }}
                    </span>
                    <div class="flex items-center gap-1.5 shrink-0">
                      <span class="font-mono font-black">{{ v.amountText }}</span>
                      <a
                        v-if="v.reportUrl"
                        :href="v.reportUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click.stop
                        class="px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase"
                        :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
                      >PDF</a>
                    </div>
                  </div>
                  <div class="font-semibold leading-snug line-clamp-2" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    {{ v.scopeText }}
                  </div>
                  <div v-if="v.notes" class="text-[10px] text-slate-400 line-clamp-1">{{ v.notes }}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- B. WIDOK DESKTOPOWY TABELI (>= 1024px — WZMOCNIONA ZEBRA) -->
          <div class="hidden lg:block w-full rounded-b-2xl">
            <table class="w-full text-left border-collapse table-fixed select-none">
              <thead
                class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[80] shadow-sm"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
              >
                <tr>
                  <th
                    v-for="(col, idx) in visibleColumns"
                    :key="col.id"
                    :draggable="!col.locked"
                    @dragstart="$emit('drag-start', idx)"
                    @dragover.prevent
                    @drop="$emit('drop-col', idx)"
                    :style="col.width === 'auto' ? '' : `width: ${col.width};`"
                    class="py-3.5 px-3 border-r last:border-none cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-800 hover:bg-slate-900' : 'border-slate-200/70 hover:bg-slate-200/60'"
                    @click="col.sortable ? $emit('sort', col.id) : null"
                  >
                    <div class="flex items-center justify-between w-full pointer-events-none">
                      <div v-if="col.id === 'selection'" class="flex items-center justify-center w-full pointer-events-auto">
                        <div
                          @click.stop="$emit('toggle-select-all-in-group', group)"
                          class="w-1.5 h-5 rounded-full cursor-pointer transition-all"
                          :class="isAllSelected(group)
                            ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                            : (isDark ? 'bg-slate-700 hover:bg-slate-500' : 'bg-slate-300 hover:bg-slate-400')"
                        ></div>
                      </div>
                      <span v-else class="truncate">{{ col.label }}</span>

                      <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[var(--acc)] inline ml-1 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                        <path v-else d="m18 15-6-6-6 6"/>
                      </svg>
                    </div>
                  </th>
                </tr>
              </thead>

              <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <template v-for="(item, idx) in group.items" :key="item.id">
                  <tr
                    @click="getItemVisits(item).length > 1 ? toggleRowVisits(item.id) : null"
                    class="transition-colors group/row hover:bg-[var(--acc-soft)]"
                    :class="[
                      getZebraRowClass(item, idx),
                      getRowLeftBorderClass(item),
                      getItemVisits(item).length > 1 ? 'cursor-pointer' : '',
                      expandedRowIds.has(item.id) ? '!bg-[var(--acc-soft)]' : ''
                    ]"
                  >
                    <td
                      v-for="col in visibleColumns"
                      :key="col.id"
                      class="py-3.5 px-3 border-r last:border-r-0 align-middle overflow-hidden"
                      :class="isDark ? 'border-slate-800/80' : 'border-slate-200/60'"
                    >
                      <!-- Checkbox -->
                      <div v-if="col.id === 'selection'" class="flex items-center justify-center">
                        <div
                          @click.stop="$emit('toggle-select', item.id)"
                          class="w-1.5 h-6 rounded-full cursor-pointer transition-all"
                          :class="selectedIds.includes(item.id)
                            ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                            : (isDark ? 'bg-slate-700 group-hover/row:bg-slate-500' : 'bg-slate-300 group-hover/row:bg-slate-400')"
                        ></div>
                      </div>

                      <!-- Akcje / Weryfikuj -->
                      <div v-else-if="col.id === 'actions'" class="flex items-center justify-center w-full">
                        <button
                          @click.stop="$emit('open-settlement', item.id)"
                          class="border font-extrabold px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-widest transition-all shadow-2xs w-full flex items-center justify-center gap-1.5 cursor-pointer"
                          :class="getActionBtnClass(item)"
                        >
                          <span>{{ getActionBtnText(item) }}</span>
                          <svg v-if="getSummary(item).isSettled && item.billing_state !== 'CORRECTED'" class="w-3.5 h-3.5 pointer-events-none shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                          <svg v-else-if="item.billing_state === 'CORRECTED'" class="w-3.5 h-3.5 pointer-events-none shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4Z"/></svg>
                          <svg v-else class="w-3.5 h-3.5 pointer-events-none shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="9 18 15 12 9 6"/></svg>
                        </button>
                      </div>

                      <!-- Status + Ponowna wizyta -->
                      <div v-else-if="col.id === 'status'" class="flex flex-col items-start gap-1">
                        <span class="px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 border shadow-2xs whitespace-nowrap" :class="getStatusBadgeMeta(item).boxClass">
                          <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="getStatusBadgeMeta(item).dotClass"></span>
                          {{ getStatusBadgeMeta(item).label }}
                        </span>
                        <span
                          v-if="getSummary(item).revisit"
                          class="px-2 py-0.5 rounded border text-[8.5px] font-black uppercase tracking-wider whitespace-nowrap"
                          :class="isDark ? 'bg-rose-500/20 text-rose-300 border-rose-500/40' : 'bg-rose-100 text-rose-700 border-rose-200'"
                        >
                          Ponowna wizyta!
                        </span>
                      </div>

                      <!-- ID Zgłoszenia + Przełącznik pod-akordeonu wizyt -->
                      <div v-else-if="col.id === 'ticket_id'" class="flex flex-col items-start gap-1 min-w-0">
                        <span
                          @click.stop="$emit('copy', item.ticket_id)"
                          class="font-mono font-black text-sm cursor-pointer hover:text-[var(--acc)] block truncate max-w-full transition-colors"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          title="Kopiuj ID"
                        >
                          {{ item.ticket_id || '-' }}
                        </span>
                        <button
                          v-if="getItemVisits(item).length > 1"
                          type="button"
                          @click.stop="toggleRowVisits(item.id)"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                          :class="expandedRowIds.has(item.id)
                            ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
                            : (isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35 hover:bg-violet-500/25' : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100')"
                          title="Rozwiń szczegóły poszczególnych wizyt"
                        >
                          <span>Wizyty: {{ getItemVisits(item).length }}</span>
                          <svg class="w-2.5 h-2.5 transition-transform duration-200" :class="expandedRowIds.has(item.id) ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="6 9 12 15 18 9"/></svg>
                        </button>
                      </div>

                      <!-- Stacja i Klient (bez kopiowania po kliknięciu klienta) -->
                      <div v-else-if="col.id === 'station'" class="min-w-0">
                        <div
                          @click.stop="$emit('copy', item.qp)"
                          class="font-mono font-black mb-0.5 cursor-pointer hover:text-[var(--acc)] block truncate max-w-full transition-colors"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          title="Kopiuj Stację"
                        >
                          {{ item.qp || '-' }}
                        </div>
                        <div
                          class="text-[10px] font-bold text-slate-400 uppercase tracking-wider block truncate max-w-full"
                          :title="item.client || ''"
                        >
                          {{ item.client || '-' }}
                        </div>
                      </div>

                      <!-- Data realizacji / rozliczenia (ostatnia wizyta) -->
                      <div v-else-if="col.id === 'closed_date'">
                        <div class="font-bold font-mono text-xs whitespace-nowrap" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          {{ getEffectiveDateText(item) }}
                        </div>
                        <div v-if="item.created_at || item.created_date || item.start_datetime" class="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest whitespace-nowrap">
                          Utw: {{ formatDate(item.created_at || item.created_date || item.start_datetime) }}
                        </div>
                      </div>

                      <!-- OSTATNI TECHNIK -->
                      <div v-else-if="col.id === 'technician'">
                        <span
                          class="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-wider uppercase border w-full shadow-2xs text-center"
                          :class="getTechDisplayMeta(item).lastTech
                            ? (isDark ? 'text-slate-100' : 'text-slate-800')
                            : (isDark ? 'text-slate-500 bg-slate-900 border-slate-800' : 'text-slate-400 bg-slate-50 border-slate-200')"
                          :style="getTechDisplayMeta(item).lastTech ? getTechPillStyle(getTechDisplayMeta(item).lastTech) : ''"
                          :title="getTechDisplayMeta(item).tooltip"
                        >
                          <span class="truncate">{{ getTechDisplayMeta(item).lastTech || 'Brak technika' }}</span>
                          <span
                            v-if="getTechDisplayMeta(item).extraCount > 0"
                            class="px-1 py-0.2 rounded bg-black/15 text-[8.5px] font-mono shrink-0"
                          >
                            +{{ getTechDisplayMeta(item).extraCount }}
                          </span>
                        </span>
                      </div>

                      <!-- ZAKRES / LOGISTYKA -->
                      <div v-else-if="col.id === 'details'" class="flex flex-col gap-0.5 min-w-0">
                        <div
                          class="text-[11px] font-bold truncate"
                          :class="isDark ? 'text-slate-200' : 'text-slate-700'"
                          :title="getSummary(item).detailsTooltip || getSummary(item).detailsPrimary"
                        >
                          {{ getSummary(item).detailsPrimary || '-' }}
                        </div>
                        <div v-if="getSummary(item).detailsSecondary" class="text-[10px] font-semibold text-slate-400 truncate" :title="getSummary(item).detailsSecondary">
                          {{ getSummary(item).detailsSecondary }}
                        </div>
                      </div>

                      <!-- KWOTA / TRYB -->
                      <div v-else-if="col.id === 'amount'" class="flex items-center justify-between gap-1.5">
                        <div class="flex flex-col min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span
                              class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider border shrink-0"
                              :class="getSummary(item).mode === 'EKOEN'
                                ? (isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200')
                                : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'"
                            >
                              {{ getSummary(item).mode }}
                            </span>
                            <span class="font-black font-mono text-xs truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                              {{ getSummary(item).amountText }}
                            </span>
                          </div>
                          <div class="flex items-center gap-1.5 mt-0.5">
                            <span
                              v-if="getSummary(item).fvBadge"
                              class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border shrink-0"
                              :class="getSummary(item).fvIssued
                                ? (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                                : (isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-100 text-amber-800 border-amber-300')"
                            >
                              {{ getSummary(item).fvBadge }}
                            </span>
                            <span v-if="getSummary(item).subText" class="text-[9.5px] font-bold text-slate-400 truncate">
                              {{ getSummary(item).subText }}
                            </span>
                          </div>
                        </div>

                        <a
                          v-if="getSummary(item).reportUrl"
                          :href="getSummary(item).reportUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          @click.stop
                          class="px-1.5 py-1 rounded-md border text-[9px] font-black uppercase shrink-0 transition-colors"
                          :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300' : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'"
                          title="Otwórz podpisany Raport PDF"
                        >
                          PDF
                        </a>
                      </div>

                    </td>
                  </tr>

                  <!-- ZAGNIEŻDŻONY AKORDEON: ROZBICIE NA POSZCZEGÓLNE WIZYTY (ZEBRA + DARK MODE) -->
                  <tr
                    v-if="expandedRowIds.has(item.id) && getItemVisits(item).length > 1"
                    :class="isDark ? 'bg-[#0b1120]/90' : 'bg-slate-100/90'"
                  >
                    <td :colspan="visibleColumns.length" class="p-0 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div class="px-6 py-3.5 ml-6 border-l-2 border-[var(--acc)] flex flex-col gap-2">
                        <div class="flex items-center justify-between gap-3 pb-1">
                          <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            Rozbicie na wizyty ({{ getItemVisits(item).length }}) — Zgłoszenie #{{ item.ticket_id }} • {{ item.qp || '-' }}
                          </span>
                          <button
                            type="button"
                            @click.stop="$emit('open-settlement', item.id)"
                            class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)] hover:underline cursor-pointer"
                          >
                            Edytuj wizyty w kalkulatorze →
                          </button>
                        </div>

                        <div
                          v-for="(v, vIdx) in getItemVisits(item)"
                          :key="v.key"
                          class="border rounded-xl px-4 py-2.5 shadow-2xs grid grid-cols-1 md:grid-cols-12 items-center gap-3"
                          :class="isDark
                            ? (vIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700')
                            : (vIdx % 2 === 0 ? 'bg-white border-slate-200/90' : 'bg-slate-200/60 border-slate-300/80')"
                        >
                          <div class="md:col-span-3 flex items-center gap-2.5 min-w-0">
                            <span
                              class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider shrink-0"
                              :class="isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'"
                            >
                              Wizyta {{ v.label }}
                            </span>
                            <span class="font-bold font-mono text-xs whitespace-nowrap" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ v.date }}</span>
                            <span v-if="v.type" class="text-[9.5px] font-bold text-slate-400 uppercase truncate">{{ v.type }}</span>
                          </div>

                          <div class="md:col-span-2 min-w-0">
                            <span
                              class="inline-block px-2.5 py-1 rounded-lg text-[9.5px] font-black tracking-wider uppercase border truncate max-w-full text-center"
                              :class="v.tech
                                ? (isDark ? 'text-slate-100' : 'text-slate-800')
                                : (isDark ? 'text-slate-500 bg-slate-900 border-slate-800' : 'text-slate-400 bg-slate-50 border-slate-200')"
                              :style="v.tech ? getTechPillStyle(v.tech) : ''"
                            >
                              {{ v.tech || 'Brak technika' }}
                            </span>
                          </div>

                          <div class="md:col-span-5 min-w-0 flex flex-col">
                            <span class="text-[11px] font-bold truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'" :title="v.scopeText">{{ v.scopeText }}</span>
                            <span v-if="v.notes" class="text-[10px] font-medium text-slate-400 truncate mt-0.5" :title="v.notes">{{ v.notes }}</span>
                          </div>

                          <div class="md:col-span-2 flex items-center justify-end gap-2 shrink-0">
                            <span
                              v-if="v.revisit"
                              class="px-1.5 py-0.5 rounded border text-[8.5px] font-black uppercase"
                              :class="isDark ? 'bg-rose-500/20 text-rose-300 border-rose-500/35' : 'bg-rose-50 text-rose-700 border-rose-200'"
                            >
                              Ponowna
                            </span>
                            <span class="font-mono font-black text-xs" :class="v.isPreviewOnly ? 'text-slate-400' : (isDark ? 'text-slate-100' : 'text-slate-800')">
                              {{ v.amountText }}
                            </span>
                            <a
                              v-if="v.reportUrl"
                              :href="v.reportUrl"
                              target="_blank"
                              rel="noopener noreferrer"
                              @click.stop
                              class="px-1.5 py-0.5 rounded border text-[9px] font-black uppercase transition-colors"
                              :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300' : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'"
                              title="Raport PDF z tej wizyty"
                            >
                              PDF
                            </a>
                          </div>
                        </div>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>

        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  useBillingsStore,
  toRomanVisitLabel,
  formatVisitScopeSummary,
  formatVisitCanonicalLine,
  parseUniversalItemsStrToVisits
} from '../../stores/useBillingsStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useMapStore } from '../../stores/useMapStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

const props = defineProps({
  groupedBillings: { type: Array, default: () => [] },
  isLoading: Boolean,
  visibleColumns: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  currentSort: { type: Object, default: () => ({}) },
  openAccordions: { type: Array, default: () => [] }
})

defineEmits([
  'toggle-accordion', 'toggle-currency', 'toggle-select-all-in-group',
  'toggle-select', 'copy', 'open-settlement', 'sort', 'drag-start', 'drop-col'
])

const ROMAN_LABELS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const store = useBillingsStore()
const techniciansStore = useTechniciansStore()
const mapStore = useMapStore()
const scheduleStore = useScheduleStore()

const { isDark, activeAccentHex, accentCssVars, hexWithAlpha } = useModalIntelligence()

const expandedRowIds = ref(new Set())

const isGroupOpen = (group) =>
  props.openAccordions.includes(group.key) || props.groupedBillings.length === 1

const toggleRowVisits = (itemId) => {
  const next = new Set(expandedRowIds.value)
  if (next.has(itemId)) next.delete(itemId)
  else next.add(itemId)
  expandedRowIds.value = next
}

const parseSavedJson = (item) => {
  const raw = item?.saved_data
  if (!raw) return null
  if (typeof raw === 'object') return raw
  try { return JSON.parse(raw) } catch (_) { return null }
}

const parseSingleTokenToDate = (rawToken) => {
  if (!rawToken) return null
  if (rawToken instanceof Date) return isNaN(rawToken.getTime()) ? null : rawToken
  const clean = String(rawToken).replace(/\([^)]*\)/g, '').trim()
  if (!clean || clean === '-' || clean.toLowerCase() === 'brak daty') return null

  const mIso = clean.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
  if (mIso) {
    const d = new Date(parseInt(mIso[1], 10), parseInt(mIso[2], 10) - 1, parseInt(mIso[3], 10), 12, 0, 0)
    return isNaN(d.getTime()) ? null : d
  }

  const mPl = clean.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/)
  if (mPl) {
    const d = new Date(parseInt(mPl[3], 10), parseInt(mPl[2], 10) - 1, parseInt(mPl[1], 10), 12, 0, 0)
    return isNaN(d.getTime()) ? null : d
  }

  const direct = new Date(clean)
  return isNaN(direct.getTime()) ? null : direct
}

const extractLatestDateObj = (rawVal) => {
  if (!rawVal || rawVal === '-' || rawVal === 'Brak daty') return null
  if (rawVal instanceof Date) return isNaN(rawVal.getTime()) ? null : rawVal
  const tokens = String(rawVal).split(/[,;\n|]+/).map(s => s.trim()).filter(Boolean)
  let latest = null
  for (let i = 0; i < tokens.length; i++) {
    const d = parseSingleTokenToDate(tokens[i])
    if (d && (!latest || d.getTime() >= latest.getTime())) {
      latest = d
    }
  }
  return latest || parseSingleTokenToDate(rawVal)
}

const formatDateObjPl = (d) => {
  if (!d || isNaN(d.getTime())) return '-'
  const pad = n => String(n).padStart(2, '0')
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`
}

const formatDate = (dStr) => {
  const d = extractLatestDateObj(dStr)
  return d ? formatDateObjPl(d) : '-'
}

const beautifyHistoricalScopeText = (rawStr) => {
  if (!rawStr) return ''
  let s = String(rawStr)
    .replace(/^"+|"+$/g, '')
    .replace(/\[\s*Wizyta\s+(\d+)/gi, (_, num) => `[Wizyta ${toRomanVisitLabel(num)}`)
    .replace(/\b(AXE|Axon\s*Easy)\s*(\d),(\d)\b/gi, 'AXE $2.$3')
    .replace(/\bAxon\s*Easy\b/gi, 'AXE')
    .replace(/\b(?:Axon\s*Side\s*DLBS|AX\s*Side\s*DLBS)\b/gi, 'AXS DLBS')
    .replace(/(^|\|\s*|:\s*)DLBS\s+(?=\d)/gi, '$1AXS DLBS: ')
    .replace(/,\s*(?=\d)/g, ', ')
    .replace(/\|\s*\|+/g, '|')
    .replace(/\|\s*(?=\(\d+(?:[.,]\d+)?\s*€\)\s*$)/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()

  // Ochrona przed podwójnym dopiskiem RBH / Dojazd w dawnych ręcznych zapisach
  s = s.replace(/\+?\s*(\d+(?:[.,]\d+)?\s*RBH)\s*\|\s*\+\s*\1/gi, '| + $1')
  s = s.replace(/\+?\s*(Dojazd\s*\([^)]+\))\s*\|\s*\+\s*\1/gi, '| + $1')
  return s.replace(/^[|\s]+|[|\s]+$/g, '').trim()
}

const cleanBillingNotesText = (rawNotes, visitsCount = 1) => {
  if (!rawNotes) return ''
  return String(rawNotes)
    .replace(/---\s*WIZYTA\s+([IVX0-9]+)[^-]*---\s*\n?/gi, (_, lbl) =>
      visitsCount > 1 ? `[Wizyta ${toRomanVisitLabel(lbl)}]: ` : ''
    )
    .replace(/\[\s*Wizyta\s+([IVX0-9]+)[^\]]*\]\s*:?\s*/gi, (_, lbl) =>
      visitsCount > 1 ? `[Wizyta ${toRomanVisitLabel(lbl)}]: ` : ''
    )
    .replace(/\r?\n+/g, visitsCount > 1 ? ' • ' : ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

const effectiveVisitsWeakCache = new WeakMap()

const resolveEffectiveVisitsForItem = (item) => {
  if (!item || typeof item !== 'object') return []
  const plCount = Object.keys(store.pricelists || {}).length
  const cached = effectiveVisitsWeakCache.get(item)
  if (cached && cached.plCount === plCount) return cached.visits

  const sd = parseSavedJson(item)
  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase().trim()
  const mode = String(sd?.settlement_mode || item?.settlement_mode || '').toUpperCase() === 'EKOEN' ||
    /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/.test(dispId) ? 'EKOEN' : 'EEP'

  let visits = []
  if (Array.isArray(sd?.visits_array) && sd.visits_array.length > 0) {
    visits = sd.visits_array.map((v, idx) => ({
      ...v,
      label: toRomanVisitLabel(v?.label, idx),
      tech: v?.tech || sd?.tech || item?.technician || '',
      date: v?.date || sd?.date || item?.closed_date || ''
    }))
  } else {
    const rawItems = String(sd?.items_str || item?.items_str || '').trim()
    if (rawItems && rawItems !== '-' && !/^do weryfikacji cennikowej$/i.test(rawItems)) {
      visits = parseUniversalItemsStrToVisits(rawItems, {
        mode,
        date: sd?.date || item?.closed_date || item?.date || '',
        tech: sd?.tech || item?.technician || '',
        client: sd?.client || item?.client || 'EKOEN',
        totalEur: parseFloat(sd?.total_eur ?? item?.total_eur) || 0,
        totalPln: parseFloat(sd?.total_pln ?? item?.total_pln) || 0,
        offerNumber: sd?.offer_number || item?.offer_number || '',
        notes: sd?.notes || item?.notes || '',
        pricelists: store.pricelists || {}
      })
    }
  }

  effectiveVisitsWeakCache.set(item, { plCount, visits })
  return visits
}

const getEffectiveDateText = (item) => {
  const sd = parseSavedJson(item)
  const visits = resolveEffectiveVisitsForItem(item)
  let latestVisitDate = null
  visits.forEach(v => {
    const vd = extractLatestDateObj(v?.date)
    if (vd && (!latestVisitDate || vd.getTime() >= latestVisitDate.getTime())) {
      latestVisitDate = vd
    }
  })

  if (latestVisitDate) return formatDateObjPl(latestVisitDate)

  const fallback = sd?.date || item?.date || item?.closed_date || item?.date_closed || item?.end_datetime || item?.updated_at
  const formatted = formatDate(fallback)
  return formatted !== '-' ? formatted : 'W trakcie / Bieżące'
}

const getTechDisplayMeta = (item) => {
  const sd = parseSavedJson(item)
  const visits = resolveEffectiveVisitsForItem(item)

  if (visits.length > 0) {
    let bestTech = ''
    let bestTime = -1
    const uniqueTechs = []
    const seenLow = new Set()

    visits.forEach(v => {
      const t = String(v?.tech || '').trim()
      if (t) {
        if (!seenLow.has(t.toLowerCase())) {
          seenLow.add(t.toLowerCase())
          uniqueTechs.push(t)
        }
        const vd = extractLatestDateObj(v?.date)
        const ms = vd ? vd.getTime() : 0
        if (ms >= bestTime) {
          bestTime = ms
          bestTech = t
        }
      }
    })

    const resolvedLast = bestTech || String(item?.technician || sd?.tech || '').split(',').pop().trim()
    const extraCount = Math.max(0, uniqueTechs.length - 1)
    const tooltip = extraCount > 0
      ? `Ostatnia wizyta: ${resolvedLast} • Wszystkie wizyty: ${uniqueTechs.join(', ')}`
      : resolvedLast
    return { lastTech: resolvedLast, extraCount, tooltip }
  }

  const rawTech = String(sd?.tech || item?.technician || '').trim()
  const parts = rawTech.split(',').map(s => s.trim()).filter(Boolean)
  const lastTech = parts.length > 0 ? parts[parts.length - 1] : ''
  const extraCount = Math.max(0, parts.length - 1)
  return {
    lastTech,
    extraCount,
    tooltip: extraCount > 0 ? `Ostatni: ${lastTech} • Wszyscy: ${parts.join(', ')}` : lastTech
  }
}

// ============================================================================
// ZBUFOROWANE SŁOWNIKI O(1) DLA PODSUMOWAŃ FINANSOWYCH ORAZ WIZYT (0ms RENDER)
// ============================================================================
const computeSummaryOnce = (item) => {
  const sd = parseSavedJson(item)
  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase().trim()
  const rawMode = String(item?.settlement_mode || sd?.settlement_mode || '').toUpperCase()
  const mode = rawMode === 'EKOEN' || (!rawMode && /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/.test(dispId)) ? 'EKOEN' : 'EEP'
  const reportUrl = sd?.report_url || item?.report_url || item?.raport_url || ''
  const visits = resolveEffectiveVisitsForItem(item)
  const visitsCount = visits.length
  const revisit = String(sd?.status_revisit || '').toUpperCase() === 'TAK' ||
    visits.some(v => Boolean(v.status_revisit))

  const explicitState = String(item?.billing_state || sd?.billing_state || '').toUpperCase()
  const isExplicitSettled = explicitState === 'SETTLED' || explicitState === 'CORRECTED'

  const combined = [
    item?.billing_state,
    sd?.billing_state,
    item?.billing_status,
    sd?.status_rozliczenia,
    sd?.ticket_status,
    item?.ticket_status,
    item?.status
  ].filter(Boolean).join(' | ').toUpperCase()

  const isPrelim = !isExplicitSettled && (
    explicitState === 'PRE_SETTLED' ||
    combined.includes('WSTĘPN') ||
    combined.includes('WSTEPN')
  )

  const hasSavedMoney = (parseFloat(sd?.total_eur) > 0 || parseFloat(sd?.total_pln) > 0 || parseFloat(sd?.internal_cost_pln) > 0) && !isPrelim
  const isSettled = !isPrelim && Boolean(
    item?.billing_state === 'SETTLED' ||
    item?.billing_state === 'CORRECTED' ||
    sd?.billing_state === 'SETTLED' ||
    sd?.billing_state === 'CORRECTED' ||
    combined.includes('POPRAWION') ||
    (combined.includes('ROZLICZON') && !combined.includes('NIEROZLICZON')) ||
    hasSavedMoney
  )

  const cleanedNotes = cleanBillingNotesText(sd?.notes || item?.notes || '', Math.max(1, visitsCount))

  if (mode === 'EKOEN') {
    const pln = parseFloat(sd?.total_pln ?? item?.total_pln) || 0
    const intPln = parseFloat(sd?.internal_cost_pln ?? item?.internal_cost_pln) || 0
    const fvIssued = String(sd?.invoice_issued || item?.invoice_issued || '').toUpperCase() === 'TAK'
    const amountText = pln > 0 ? `${pln.toFixed(2)} PLN` : (intPln > 0 ? `Wew: ${intPln.toFixed(2)} zł` : '0.00 PLN')
    const fvBadge = pln > 0 ? (fvIssued ? 'FV: TAK' : 'FV: NIE') : ''

    const v0 = visits[0] || {}
    const offerNum = String(sd?.offer_number || item?.offer_number || v0.offer_number || '').trim()
    const validOffer = offerNum && offerNum !== '-' ? offerNum : ''
    const route = String(sd?.route || item?.route || v0.route || '').trim()
    const km = parseFloat(sd?.km ?? item?.km ?? v0.km) || 0
    const hasLodging = String(sd?.lodging || item?.lodging || v0.lodging || '').toUpperCase() === 'TAK'

    const logParts = []
    if (route) logParts.push(route)
    if (km > 0) logParts.push(`${km} km`)
    if (hasLodging) logParts.push('Nocleg')

    if (visitsCount > 1) {
      const canonicalLines = visits.map((v, idx) => formatVisitCanonicalLine(v, idx, 'EKOEN'))
      return {
        mode,
        isPrelim,
        isSettled,
        amountText,
        fvBadge,
        fvIssued,
        revisit,
        subText: validOffer || `Wizyty: ${visitsCount}`,
        detailsPrimary: canonicalLines.join(' • '),
        detailsTooltip: canonicalLines.join('\n'),
        detailsSecondary: cleanedNotes || logParts.join(' • '),
        reportUrl
      }
    }

    const primaryLabel = validOffer
      ? `Oferta: ${validOffer}`
      : (intPln > 0 && pln === 0 ? 'Zlecenie wewnętrzne EKOEN' : (cleanedNotes || 'Zlecenie własne EKOEN'))

    return {
      mode,
      isPrelim,
      isSettled,
      amountText,
      fvBadge,
      fvIssued,
      revisit,
      subText: validOffer,
      detailsPrimary: primaryLabel,
      detailsTooltip: visitsCount === 1 ? formatVisitCanonicalLine(v0, 0, 'EKOEN') : primaryLabel,
      detailsSecondary: logParts.join(' • ') || (validOffer ? cleanedNotes : ''),
      reportUrl
    }
  }

  const eur = parseFloat(sd?.total_eur ?? item?.total_eur) || 0
  let detailsPrimary = 'Do weryfikacji cennikowej'
  let detailsTooltip = ''

  if (visitsCount > 1) {
    const canonicalLines = visits.map((v, idx) =>
      beautifyHistoricalScopeText(formatVisitCanonicalLine(v, idx, 'EEP'))
    )
    detailsPrimary = canonicalLines.join(' • ')
    detailsTooltip = canonicalLines.join('\n')
  } else if (visitsCount === 1) {
    const v0 = visits[0]
    const singleScope = beautifyHistoricalScopeText(formatVisitScopeSummary(v0, 'EEP').scopeText)
    detailsPrimary = (singleScope && singleScope !== 'Rozliczenie wizyty')
      ? singleScope
      : ((isSettled || isPrelim) ? 'Rozliczenie dojazdu / Praca serwisanta' : 'Do weryfikacji cennikowej')
    detailsTooltip = beautifyHistoricalScopeText(formatVisitCanonicalLine(v0, 0, 'EEP'))
  } else {
    const rawItems = beautifyHistoricalScopeText(
      String(sd?.items_str || item?.items_str || '').replace(/---\s*WIZYTA[^-]+---\n?/gi, '').replace(/\n+/g, ' | ').trim()
    )
    if (rawItems && rawItems !== '-') {
      detailsPrimary = rawItems
      detailsTooltip = rawItems
    }
  }

  return {
    mode: 'EEP',
    isPrelim,
    isSettled,
    amountText: eur > 0 ? `€ ${eur.toFixed(2)}` : '-',
    fvBadge: '',
    fvIssued: false,
    revisit,
    subText: visitsCount > 1 ? `Wizyty: ${visitsCount}` : '',
    detailsPrimary,
    detailsTooltip: detailsTooltip || detailsPrimary,
    detailsSecondary: cleanedNotes,
    reportUrl
  }
}

const summaryByItemMap = computed(() => {
  const map = new Map()
  ;(props.groupedBillings || []).forEach(g => {
    ;(g.items || []).forEach(it => {
      map.set(it.id, computeSummaryOnce(it))
    })
  })
  return map
})

const getSummary = (item) => summaryByItemMap.value.get(item.id) || computeSummaryOnce(item)

const scheduleVisitsByTicketMap = computed(() => {
  const map = new Map()
  ;(scheduleStore.events || []).forEach(ev => {
    const evType = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase()
    if (evType === 'absence') return
    const tid = String(ev.ticket_id || '').replace(/^#/, '').trim().toLowerCase()
    if (!tid || tid === 'null' || tid === 'undefined') return
    if (!map.has(tid)) map.set(tid, [])
    map.get(tid).push(ev)
  })
  map.forEach(list => {
    list.sort((a, b) => String(a.start_time || '').localeCompare(String(b.start_time || '')))
  })
  return map
})

const buildVisitsForItem = (item) => {
  const sd = parseSavedJson(item)
  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase().trim()
  const rootMode = String(sd?.settlement_mode || item?.settlement_mode || '').toUpperCase() === 'EKOEN' ||
    /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/.test(dispId) ? 'EKOEN' : 'EEP'

  const effectiveVisits = resolveEffectiveVisitsForItem(item)

  if (effectiveVisits.length > 0) {
    return effectiveVisits.map((v, idx) => {
      const vMode = String(v.settlement_mode || rootMode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
      const label = toRomanVisitLabel(v.label, idx)

      if (vMode === 'EKOEN') {
        const pln = parseFloat(v.total_pln) || 0
        const intPln = parseFloat(v.internal_cost_pln) || 0
        const offerNum = String(v.offer_number || '').trim()
        const parts = []
        if (offerNum && offerNum !== '-') parts.push(`Oferta: ${offerNum}`)
        if (v.route) parts.push(`Trasa: ${v.route}`)
        if (parseFloat(v.km) > 0) parts.push(`${v.km} km`)
        if (String(v.lodging || '').toUpperCase() === 'TAK') parts.push('Nocleg')

        return {
          key: v.id || `${item.id}_v_${idx}`,
          label,
          date: formatDate(v.date),
          type: v.type || '',
          tech: v.tech || item.technician || '',
          scopeText: parts.join(' • ') || 'Rozliczenie wizyty EKOEN',
          notes: cleanBillingNotesText(v.notes, 1),
          amountText: pln > 0 ? `${pln.toFixed(2)} PLN` : (intPln > 0 ? `Wew: ${intPln.toFixed(2)} zł` : '0.00 PLN'),
          revisit: Boolean(v.status_revisit),
          reportUrl: v.report_url || '',
          isPreviewOnly: false
        }
      }

      const { scopeText, visitEur } = formatVisitScopeSummary(v, 'EEP')
      const cleanScope = beautifyHistoricalScopeText(scopeText)

      return {
        key: v.id || `${item.id}_v_${idx}`,
        label,
        date: formatDate(v.date),
        type: v.type || '',
        tech: v.tech || item.technician || '',
        scopeText: (cleanScope && cleanScope !== 'Rozliczenie wizyty') ? cleanScope : 'Wizyta serwisowa EEP',
        notes: cleanBillingNotesText(v.notes, 1),
        amountText: `€ ${visitEur.toFixed(2)}`,
        revisit: Boolean(v.status_revisit),
        reportUrl: v.report_url || '',
        isPreviewOnly: false
      }
    })
  }

  const lookupKeys = [item?.ticket_id, item?.id, sd?.eko_id]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  for (const k of lookupKeys) {
    const calEvents = scheduleVisitsByTicketMap.value.get(k)
    if (calEvents && calEvents.length > 1) {
      return calEvents.map((ev, idx) => ({
        key: ev.id || `${item.id}_cal_${idx}`,
        label: ROMAN_LABELS[idx] || String(idx + 1),
        date: formatDate(String(ev.start_time || '').slice(0, 10)),
        type: ev.event_subtype || 'Wizyta',
        tech: ev.extendedProps?.technicianName || ev.technician_id || item.technician || '',
        scopeText: ev.title || 'Wizyta zaplanowana w harmonogramie',
        notes: ev.description || '',
        amountText: 'Do wyceny',
        revisit: false,
        reportUrl: '',
        isPreviewOnly: true
      }))
    }
  }

  const rawDiag = String(item?.raw_diagnoza || sd?.raw_diagnoza || '')
  const diagBlocks = rawDiag.split(/---\s*WIZYTA\s+([IVX0-9]+)[^-]*---/i)
  if (diagBlocks.length >= 5) {
    const parsed = []
    for (let i = 1; i < diagBlocks.length; i += 2) {
      const lbl = toRomanVisitLabel(diagBlocks[i], parsed.length)
      const content = String(diagBlocks[i + 1] || '').trim()
      parsed.push({
        key: `${item.id}_diag_${i}`,
        label: lbl,
        date: '-',
        type: 'Z diagnozy',
        tech: item.technician || '',
        scopeText: content.split('\n')[0] || 'Opis z diagnozy',
        notes: content.split('\n').slice(1).join(' '),
        amountText: 'Do wyceny',
        revisit: false,
        reportUrl: '',
        isPreviewOnly: true
      })
    }
    if (parsed.length > 1) return parsed
  }

  return []
}

const visitsByItemIdMap = computed(() => {
  const map = new Map()
  ;(props.groupedBillings || []).forEach(g => {
    ;(g.items || []).forEach(it => {
      map.set(it.id, buildVisitsForItem(it))
    })
  })
  return map
})

const getItemVisits = (item) => visitsByItemIdMap.value.get(item.id) || []

const isAllSelected = (group) =>
  group.items.length > 0 && group.items.every(i => props.selectedIds.includes(i.id))

const techColorLookup = computed(() => {
  const map = new Map()
  Object.entries(store.techMap || {}).forEach(([k, col]) => {
    if (k && col) map.set(k.trim().toLowerCase(), col)
  })
  ;[...(techniciansStore.technicians || []), ...(mapStore.techs || [])].forEach(t => {
    const nm = t?.name
    const col = t?.zone_color || t?.color
    if (nm && col) map.set(nm.trim().toLowerCase(), col)
  })
  return map
})

const getTechPillStyle = (techId) => {
  if (!techId || String(techId).trim() === '') return {}
  const first = String(techId).split(',')[0].trim().toLowerCase()
  const techColor = techColorLookup.value.get(first) || activeAccentHex.value
  return {
    backgroundColor: hexWithAlpha(techColor, isDark.value ? 0.28 : 0.24),
    borderColor: hexWithAlpha(techColor, 0.65)
  }
}

const getStatusBadgeMeta = (item) => {
  const sum = getSummary(item)
  if (sum.isPrelim) {
    return {
      label: 'WSTĘPNE',
      boxClass: isDark.value ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-blue-50 text-blue-600 border-blue-200',
      dotClass: 'bg-sky-500 animate-pulse'
    }
  }
  const stUp = String(item?.status || item?.ticket_status || '').toUpperCase()
  if (item?.billing_state === 'CORRECTED' || stUp.includes('POPRAWION')) {
    return {
      label: 'POPRAWIONE',
      boxClass: isDark.value ? 'bg-indigo-500/20 text-indigo-300 border-indigo-500/35' : 'bg-indigo-50 text-indigo-700 border-indigo-200',
      dotClass: 'bg-indigo-500'
    }
  }
  if (sum.isSettled) {
    return {
      label: 'ROZLICZONE',
      boxClass: isDark.value ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dotClass: 'bg-emerald-500'
    }
  }
  if (stUp.includes('ANULOW')) {
    return {
      label: 'ANULOWANE',
      boxClass: isDark.value ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200',
      dotClass: 'bg-red-500'
    }
  }
  return {
    label: 'DO ROZLICZENIA',
    boxClass: isDark.value ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-700 border-amber-200',
    dotClass: 'bg-amber-500 animate-pulse'
  }
}

// Wzmocniona zebra wierszy i lewy akcent ostrzegawczy
const getZebraRowClass = (item, idx) => {
  if (props.selectedIds.includes(item.id)) return 'bg-[var(--acc-soft)]'
  if (isDark.value) return idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  return idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
}

const getRowLeftBorderClass = (item) => {
  const sum = getSummary(item)
  if (sum.revisit) return 'border-l-4 !border-l-rose-500'
  if (sum.mode === 'EKOEN' && sum.fvBadge === 'FV: NIE') return 'border-l-4 !border-l-amber-500'
  if (sum.isSettled) return 'border-l-4 !border-l-[var(--acc)]'
  return ''
}

const getActionBtnText = (item) => {
  const sum = getSummary(item)
  if (item.billing_state === 'CORRECTED') return 'Poprawione'
  if (sum.isSettled) return 'Rozliczone'
  if (sum.isPrelim) return 'Weryfikuj'
  return 'Rozlicz'
}

const getActionBtnClass = (item) => {
  const sum = getSummary(item)
  if (item.billing_state === 'CORRECTED') {
    return isDark.value
      ? 'text-indigo-300 bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500/35'
      : 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border-indigo-200'
  }
  if (sum.isSettled) {
    return 'text-[var(--acc)] bg-[var(--acc-soft)] hover:brightness-95 border-[var(--acc-border)]'
  }
  if (sum.isPrelim) {
    return isDark.value
      ? 'text-sky-300 bg-sky-500/15 hover:bg-sky-500/25 border-sky-500/35'
      : 'text-blue-600 bg-white hover:bg-blue-50 border-blue-200 hover:border-blue-300'
  }
  return isDark.value
    ? 'text-slate-200 bg-slate-900 border-slate-700 hover:bg-[var(--acc)] hover:text-white hover:border-[var(--acc)]'
    : 'text-slate-700 bg-white border-slate-200 hover:bg-[var(--acc)] hover:text-white hover:border-[var(--acc)]'
}

const getCurrencyCode = (key) => store.groupCurrency[key] || 'EUR'

const getCurrencyBtnClass = (key) => {
  if (getCurrencyCode(key) === 'PLN') {
    return 'border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
  }
  return isDark.value
    ? 'border-slate-700 text-slate-400 bg-slate-900 hover:text-[var(--acc)] hover:border-[var(--acc)]'
    : 'border-slate-200 text-slate-500 bg-white hover:text-[var(--acc)] hover:border-[var(--acc)]'
}

const getGroupTotal = (group) => {
  const curr = getCurrencyCode(group.key)
  const eurPart = group.key === '9999-98' ? (group.prelimEur || 0) : (group.eepEur || 0)
  const plnPart = group.key === '9999-98' ? (group.prelimPln || 0) : (group.ekoenPln || 0)

  if (curr === 'EUR' && eurPart > 0 && plnPart > 0) {
    return `€ ${eurPart.toFixed(2)} + ${plnPart.toFixed(0)} zł`
  }
  if (curr === 'EUR' && eurPart === 0 && plnPart > 0) {
    return `${plnPart.toFixed(2)} PLN`
  }
  return curr === 'EUR' ? `€ ${group.totalEur.toFixed(2)}` : `${(group.totalEur * store.nbpRate).toFixed(2)} PLN`
}

const getGroupAvg = (group) => {
  const denom = group.key === '9999-98' ? (group.items?.length || 0) : group.settledCount
  if (!denom) return '€ 0.00'
  const avg = group.totalEur / denom
  const curr = getCurrencyCode(group.key)
  return curr === 'EUR' ? `€ ${avg.toFixed(2)}` : `${(avg * store.nbpRate).toFixed(2)} PLN`
}

const getGroupContainerClass = (group, gIdx) => {
  const open = isGroupOpen(group)
  if (!open) {
    if (isDark.value) {
      return gIdx % 2 === 0
        ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
        : 'bg-slate-800 border-slate-700 hover:border-slate-600'
    }
    return gIdx % 2 === 0
      ? 'bg-white border-slate-200 hover:border-slate-300'
      : 'bg-slate-200/75 border-slate-300/90 hover:border-slate-400'
  }
  const baseBg = isDark.value ? 'bg-slate-900' : 'bg-white'
  if (group.key === '9999-99') return `${baseBg} border-orange-500 ring-1 ring-orange-500/25 shadow-md`
  if (group.key === '9999-98') return `${baseBg} border-sky-500 ring-1 ring-sky-500/25 shadow-md`
  return `${baseBg} border-[var(--acc)] ring-1 ring-[var(--acc-border)] shadow-md`
}

const getGroupHeaderClass = (group) => {
  if (!isGroupOpen(group)) return 'hover:bg-[var(--acc-soft)]'
  if (group.key === '9999-99') return isDark.value ? 'bg-orange-500/15' : 'bg-orange-500/10'
  if (group.key === '9999-98') return isDark.value ? 'bg-sky-500/15' : 'bg-sky-500/10'
  return 'bg-[var(--acc-soft)]'
}

const getGroupIconClass = (group) => {
  if (group.key === '9999-99') {
    return isDark.value ? 'bg-orange-500/20 text-orange-400 border-orange-500/35' : 'bg-orange-50 text-orange-500 border-orange-200'
  }
  if (group.key === '9999-98') {
    return isDark.value ? 'bg-sky-500/20 text-sky-400 border-sky-500/35' : 'bg-blue-50 text-blue-500 border-blue-200'
  }
  return 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'
}

const getGroupTextClass = (group) => {
  if (group.key === '9999-99') return isDark.value ? 'text-orange-400' : 'text-orange-600'
  if (group.key === '9999-98') return isDark.value ? 'text-sky-400' : 'text-blue-700'
  return isDark.value ? 'text-slate-100' : 'text-slate-800'
}

const getGroupChevronClass = (group) => {
  if (!isGroupOpen(group)) {
    return isDark.value ? 'text-slate-400 border-slate-700 bg-slate-900' : 'text-slate-400 border-slate-200 bg-white'
  }
  if (group.key === '9999-99') return 'rotate-180 text-orange-500 border-orange-500 bg-orange-500/10'
  if (group.key === '9999-98') return 'rotate-180 text-sky-500 border-sky-500 bg-sky-500/10'
  return 'rotate-180 text-[var(--acc)] border-[var(--acc)] bg-[var(--acc-soft)]'
}
</script>

<style scoped>
.billings-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.billings-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.billings-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.billings-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>