<template>
  <div :style="accentCssVars" class="w-full min-w-0 relative z-10">

    <!-- ========================================================== -->
    <!-- TRYB 1: REJESTR OFERT I ARCHIWUM                           -->
    <!-- ========================================================== -->
    <template v-if="mode !== 'catalog'">

      <!-- A. WIDOK MOBILNY I TABLETOWY (< 1024px — KARTY Z AKORDEONEM WERSJI) -->
      <div class="lg:hidden flex flex-col gap-3 pb-6">
        <div
          v-if="totalOffersCount === 0"
          class="offer-card p-10 text-center font-bold rounded-2xl border shadow-sm"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'"
        >
          Brak ofert spełniających wybrane kryteria.
        </div>

        <template v-else v-for="group in groupedOfferRows" :key="'mgrp_' + group.key">
          <div
            v-if="groupByClient"
            class="px-4 py-2.5 rounded-xl border flex items-center justify-between gap-2 flex-wrap"
            :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-slate-200/80 border-slate-300'"
          >
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-black text-xs" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ group.clientName }}</span>
              <span class="px-2 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-black">{{ group.items.length }} zlec.</span>
              <span class="font-mono font-black text-xs text-[var(--acc)]">{{ formatMoney(group.sumNetto) }}</span>
            </div>
          </div>

          <div
            v-for="(o, mIdx) in group.items"
            :key="'moff_' + o.id"
            class="offer-card rounded-2xl border overflow-hidden transition-all shadow-2xs"
            :class="[
              getMobileCardZebraClass(o, mIdx),
              getRowLeftBorderClass(o)
            ]"
          >
            <div class="p-3.5 space-y-2.5">
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span
                      @click="o.offer_number && o.offer_number !== '-' ? $emit('copy', o.offer_number) : null"
                      class="font-mono font-black text-xs"
                      :class="[
                        isDark ? 'text-slate-100' : 'text-slate-800',
                        o.offer_number && o.offer_number !== '-' ? 'cursor-pointer hover:text-[var(--acc)]' : ''
                      ]"
                    >
                      {{ o.offer_number && o.offer_number !== '-' ? o.offer_number : 'SZKIC (bez nr OES)' }}
                    </span>

                    <button
                      v-if="hasVersions(o)"
                      type="button"
                      @click.stop="store.toggleOfferVersionsAccordion(o.id)"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
                      :class="isExpanded(o.id)
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200')"
                    >
                      <span>v{{ getCurrentVersionNo(o) }} • Historia ({{ o.versions.length }})</span>
                      <span class="transition-transform" :class="isExpanded(o.id) ? 'rotate-180' : ''">▼</span>
                    </button>
                  </div>

                  <div class="text-xs font-extrabold truncate mt-1" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ o.client_name || 'Brak klienta' }}
                  </div>
                </div>

                <div class="text-right shrink-0">
                  <div class="font-mono font-black text-sm text-[var(--acc)]">{{ formatMoney(o.total_netto) }}</div>
                  <div class="text-[10px] font-bold text-slate-400">{{ o.offer_date ? formatOfferDate(o.offer_date) : 'Szkic' }}</div>
                </div>
              </div>

              <div class="flex items-center gap-2 flex-wrap text-[11px]">
                <span v-if="o.station_qp" class="font-mono font-black text-[var(--acc)]">{{ String(o.station_qp).replace(/\n+/g, ', ') }}</span>
                <span v-if="o.station_location" class="text-slate-400 truncate">• {{ String(o.station_location).replace(/\n+/g, ', ') }}</span>
              </div>

              <div v-if="o.ticket_ids" class="flex flex-wrap gap-1">
                <button
                  v-for="tid in splitTokens(o.ticket_ids)"
                  :key="'mtid_' + tid"
                  type="button"
                  @click.stop="$emit('jump-to-ticket', { ticketCode: tid, offer: o })"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-black font-mono cursor-pointer transition-all hover:brightness-95"
                  :class="isDark ? 'text-sky-200' : 'text-slate-800'"
                  style="background-color: rgba(14, 165, 233, 0.20); border-color: rgba(14, 165, 233, 0.50);"
                  :title="`Przejdź do zgłoszenia #${tid} w Centrum Zgłoszeń`"
                >
                  <span>#{{ tid }}</span>
                  <span class="text-[9px] opacity-75">↗</span>
                </button>
              </div>

              <div v-if="o.project_name || o.description" class="text-[11px] line-clamp-2" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ o.project_name || o.description }}
              </div>

              <div class="grid grid-cols-3 gap-1.5 pt-1">
                <select
                  :value="o.status_offer"
                  :disabled="!auth.offerPermissions.canEdit"
                  @change="onStatusOfferChange(o, $event.target.value)"
                  class="px-1.5 py-1 rounded-lg border text-[9px] font-black uppercase truncate"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  :style="getStagePillStyle(o.status_offer, 'OFFER')"
                >
                  <option class="bg-slate-900 text-white" value="PRZYGOTOWANIE">1. Szkic</option>
                  <option class="bg-slate-900 text-white" value="OCZEKUJE NA AKCEPTACJE">1. Wysłana</option>
                  <option class="bg-slate-900 text-white" value="ZAAKCEPTOWANA">1. Akcept.</option>
                  <option class="bg-slate-900 text-white" value="ANULOWANE">1. Anul.</option>
                </select>

                <select
                  :value="o.status_exec"
                  :disabled="!auth.offerPermissions.canEdit"
                  @change="store.updateOfferField(o.id, 'status_exec', $event.target.value)"
                  class="px-1.5 py-1 rounded-lg border text-[9px] font-black uppercase truncate"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  :style="getStagePillStyle(o.status_exec, 'EXEC')"
                >
                  <option class="bg-slate-900 text-white" value="OCZEKUJE">2. Oczekuje</option>
                  <option class="bg-slate-900 text-white" value="OCZEKUJE NA CZĘŚCI">2. Części</option>
                  <option class="bg-slate-900 text-white" value="W TOKU">2. W toku</option>
                  <option class="bg-slate-900 text-white" value="ZREALIZOWANO">2. Zrealiz.</option>
                  <option class="bg-slate-900 text-white" value="ANULOWANE">2. Anul.</option>
                </select>

                <select
                  :value="o.status_billing"
                  :disabled="!auth.offerPermissions.canManageBilling"
                  @change="store.updateOfferField(o.id, 'status_billing', $event.target.value)"
                  class="px-1.5 py-1 rounded-lg border text-[9px] font-black uppercase truncate"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  :style="getStagePillStyle(o.status_billing, 'BILL')"
                >
                  <option class="bg-slate-900 text-white" value="NIEROZLICZONE">3. Nierozl.</option>
                  <option class="bg-slate-900 text-white" value="PRZEKAZANE DO FV">3. Do FV</option>
                  <option class="bg-slate-900 text-white" value="ROZLICZONE">3. Rozlicz.</option>
                </select>
              </div>

              <div class="flex items-center justify-between gap-2 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                <div class="flex items-center gap-1.5">
                  <a
                    v-if="o.pdf_url"
                    :href="o.pdf_url"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black"
                    :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
                  >
                    PDF
                  </a>
                  <button
                    type="button"
                    @click="$emit('open-case-folder', o)"
                    class="px-2.5 py-1 rounded-lg bg-slate-800 text-white text-[10px] font-black cursor-pointer"
                  >
                    Teczka
                  </button>
                </div>

                <div v-if="auth.offerPermissions.canEdit" class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="emitOpenOffer(o, false, null)"
                    class="px-3 py-1 rounded-lg bg-[var(--acc)] text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    {{ o.pdf_url || o.snapshot ? 'Edytuj' : 'Wycena PDF' }}
                  </button>
                  <button
                    type="button"
                    @click.stop="$emit('delete-offer', o)"
                    class="w-7 h-7 rounded-lg border flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-rose-200 bg-rose-50/60'"
                    title="Usuń ofertę"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Mobilny akordeon poprzednich wersji -->
            <div
              v-if="hasVersions(o) && isExpanded(o.id)"
              class="border-t p-3 space-y-2"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100/90 border-slate-200'"
            >
              <div class="text-[9.5px] font-black uppercase tracking-widest text-emerald-500">
                Poprzednie wersje oferty ({{ getPreviousVersions(o).length }})
              </div>
              <div
                v-for="ver in getPreviousVersions(o)"
                :key="'mver_' + ver.version_id"
                @click="emitOpenOffer(o, false, ver)"
                class="p-2.5 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition-colors hover:border-emerald-500"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/35 font-mono font-black text-[10px]">
                      v{{ ver.version_no }}
                    </span>
                    <span class="text-[10px] font-mono font-bold text-slate-400">{{ formatDateTime(ver.saved_at) }}</span>
                  </div>
                  <div v-if="ver.diff?.changedLabels?.length" class="flex flex-wrap gap-1 mt-1">
                    <span
                      v-for="lbl in ver.diff.changedLabels.slice(0, 3)"
                      :key="lbl"
                      class="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-500 text-[9px] font-extrabold"
                    >
                      {{ lbl }}
                    </span>
                  </div>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <div class="font-mono font-black text-xs" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ formatMoney(ver.total_netto) }}</div>
                  <button
                    v-if="auth.offerPermissions.canEdit"
                    type="button"
                    @click.stop="$emit('delete-version', { offer: o, version: ver })"
                    class="w-6 h-6 rounded-md border flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-rose-200 bg-rose-50'"
                    :title="`Usuń wersję v${ver.version_no}`"
                  >✕</button>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- B. WIDOK DESKTOPOWY TABELI (>= 1024px — ZEBRA + AKORDEON WERSJI) -->
      <div
        class="offer-card hidden lg:block border rounded-2xl shadow-sm relative z-10 w-full pb-16"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
      >
        <table class="w-full border-collapse table-fixed text-left select-none relative z-10">
          <thead
            class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[90] shadow-sm"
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
                @click="col.sortable ? $emit('sort', col.id) : null"
                :style="col.width === 'auto' ? '' : `width: ${col.width};`"
                class="py-3.5 px-3 border-r last:border-r-0 first:rounded-tl-2xl last:rounded-tr-2xl transition-colors"
                :class="[
                  isDark ? 'border-slate-800' : 'border-slate-200/70',
                  col.sortable ? (isDark ? 'cursor-pointer hover:bg-slate-900' : 'cursor-pointer hover:bg-slate-200/60') : '',
                  col.align === 'center' ? 'text-center' : (col.align === 'right' ? 'text-right' : '')
                ]"
              >
                <div class="flex items-center gap-1 min-w-0 pointer-events-none" :class="col.align === 'center' ? 'justify-center' : (col.align === 'right' ? 'justify-end' : 'justify-between')">
                  <span class="truncate">{{ col.label }}</span>
                  <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                    <path v-else d="m18 15-6-6-6 6"/>
                  </svg>
                </div>
              </th>
            </tr>
          </thead>

          <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <tr v-if="totalOffersCount === 0">
              <td :colspan="visibleColumns.length" class="p-12 text-center text-slate-400 font-bold">
                Brak ofert spełniających wybrane kryteria.
              </td>
            </tr>

            <template v-else v-for="group in groupedOfferRows" :key="group.key">
              <!-- Nagłówek grupy klienta -->
              <tr
                v-if="groupByClient"
                class="border-t-2"
                :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-200/80 border-slate-300'"
              >
                <td :colspan="visibleColumns.length" class="py-2.5 px-4">
                  <div class="flex items-center justify-between flex-wrap gap-2">
                    <div class="flex items-center gap-2.5 flex-wrap">
                      <span class="font-black text-sm" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ group.clientName }}</span>
                      <span class="px-2 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-black">{{ group.items.length }} zlec.</span>
                      <span class="font-black text-[var(--acc)] font-mono text-xs">
                        Razem: {{ formatMoney(group.sumNetto) }} netto
                      </span>
                    </div>
                    <button
                      v-if="auth.offerPermissions.canManageBilling"
                      type="button"
                      @click="$emit('mark-group-collective', group.items)"
                      class="px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-700 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      Oznacz grupę jako FV zbiorcza
                    </button>
                  </div>
                </td>
              </tr>

              <!-- Wiersz główny oferty + rozwijany pod spodem akordeon poprzednich wersji -->
              <template v-for="(o, rIdx) in group.items" :key="o.id">
                <tr
                  @click="onOfferRowBackgroundClick($event, o)"
                  :class="[
                    getZebraOfferRowClass(o, rIdx),
                    getRowLeftBorderClass(o),
                    hasVersions(o) ? 'cursor-pointer' : '',
                    highlightedOfferId === o.id ? 'ring-2 ring-inset ring-[var(--acc)] !bg-[var(--acc-soft)]' : ''
                  ]"
                  class="transition-colors hover:bg-[var(--acc-soft)] align-top"
                >
                  <td
                    v-for="col in visibleColumns"
                    :key="col.id"
                    class="py-3 px-3 border-r last:border-r-0 min-w-0"
                    :class="[
                      isDark ? 'border-slate-800/80' : 'border-slate-200/60',
                      col.align === 'center' ? 'text-center' : (col.align === 'right' ? 'text-right' : '')
                    ]"
                  >
                    <!-- 1. Oferta / Data + Akordeon Wersji + Flaga -->
                    <template v-if="col.id === 'offer_number'">
                      <div class="flex items-start justify-between gap-1.5">
                        <div
                          class="min-w-0 flex-1"
                          @mouseenter="hoveredCellKey = `${o.id}_offnum`"
                          @mouseleave="hoveredCellKey = ''"
                        >
                          <div
                            @click.stop="o.offer_number && o.offer_number !== '-' ? $emit('copy', o.offer_number) : null"
                            class="font-black font-mono truncate leading-snug transition-colors"
                            :class="[
                              getCurrentFieldDiff(o, 'offer_number')
                                ? [
                                    'px-2 py-0.5 rounded-md',
                                    hoveredCellKey === `${o.id}_offnum` ? diffRedClass : diffGreenClass
                                  ]
                                : (isDark ? 'text-slate-100' : 'text-slate-800'),
                              o.offer_number && o.offer_number !== '-' ? 'cursor-pointer' : ''
                            ]"
                          >
                            {{
                              getCurrentFieldDiff(o, 'offer_number') && hoveredCellKey === `${o.id}_offnum`
                                ? getCurrentFieldDiff(o, 'offer_number').before
                                : (o.offer_number && o.offer_number !== '-' ? o.offer_number : 'SZKIC (bez nr OES)')
                            }}
                          </div>
                        </div>

                        <button
                          type="button"
                          :disabled="!auth.offerPermissions.canEdit"
                          @click.stop="store.toggleFlag(o.id)"
                          class="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:cursor-default"
                          :class="o.is_flagged
                            ? (isDark ? 'bg-rose-500/25 text-rose-300' : 'bg-rose-100 text-rose-600')
                            : 'text-slate-400 opacity-55 hover:opacity-100 hover:text-rose-500'"
                          :title="o.is_flagged ? 'Zdejmij flagę uwagi' : 'Oznacz jako wymagające uwagi'"
                        >
                          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
                        </button>
                      </div>

                      <div
                        class="text-[11px] font-bold font-mono mt-1 w-fit transition-colors"
                        :class="getCurrentFieldDiff(o, 'offer_date')
                          ? ['px-2 py-0.5 rounded-md', hoveredCellKey === `${o.id}_offdate` ? diffRedClass : diffGreenClass]
                          : (o.offer_date ? 'text-slate-400' : 'text-amber-500')"
                        @mouseenter="hoveredCellKey = `${o.id}_offdate`"
                        @mouseleave="hoveredCellKey = ''"
                      >
                        {{
                          getCurrentFieldDiff(o, 'offer_date') && hoveredCellKey === `${o.id}_offdate`
                            ? getCurrentFieldDiff(o, 'offer_date').before
                            : (o.offer_date ? formatOfferDate(o.offer_date) : 'Czeka na wycenę')
                        }}
                      </div>

                      <div v-if="o.requested_by || o.author" class="text-[10px] text-slate-400 font-semibold mt-0.5 truncate">
                        {{ o.requested_by ? `Zgł.: ${o.requested_by}` : o.author }}
                      </div>

                      <!-- Przycisk rozwijania akordeonu poprzednich wersji -->
                      <button
                        v-if="hasVersions(o)"
                        type="button"
                        @click.stop="store.toggleOfferVersionsAccordion(o.id)"
                        class="mt-2 w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider flex items-center justify-between gap-1 transition-all cursor-pointer"
                        :class="isExpanded(o.id)
                          ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                          : (isDark
                            ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35'
                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300')"
                      >
                        <span>v{{ getCurrentVersionNo(o) }} • Wersje ({{ o.versions.length }})</span>
                        <svg class="w-3 h-3 transition-transform duration-200 shrink-0" :class="isExpanded(o.id) ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="6 9 12 15 18 9"/></svg>
                      </button>
                    </template>

                    <!-- 2. Klient (zielony -> czerwony z poprzednim wpisem na hoverze) -->
                    <template v-else-if="col.id === 'client'">
                      <div
                        class="relative w-full"
                        @mouseenter="hoveredCellKey = `${o.id}_client`"
                        @mouseleave="hoveredCellKey = ''"
                        @focusin="focusedCellKey = `${o.id}_client`"
                        @focusout="focusedCellKey = ''"
                      >
                        <input
                          v-if="auth.offerPermissions.canEdit"
                          type="text"
                          :value="o.client_name"
                          @blur="onInlineFieldBlur(o, 'client_name', $event.target.value)"
                          placeholder="Wpisz klienta..."
                          class="w-full px-2 py-0.5 -mx-1.5 rounded-md font-extrabold bg-transparent border transition-all truncate focus:outline-none focus:border-[var(--acc)]"
                          :class="getCurrentFieldDiff(o, 'client_name')
                            ? diffGreenClass
                            : (isDark ? 'text-slate-100 border-transparent hover:border-slate-700 hover:bg-slate-900 focus:bg-[#0b1120]' : 'text-slate-800 border-transparent hover:border-slate-300 hover:bg-white focus:bg-white')"
                        />
                        <div
                          v-else
                          class="font-extrabold leading-snug truncate"
                          :class="getCurrentFieldDiff(o, 'client_name') ? ['px-2 py-0.5 rounded-md', diffGreenClass] : (isDark ? 'text-slate-100' : 'text-slate-800')"
                        >
                          {{ o.client_name || 'Brak klienta' }}
                        </div>

                        <div
                          v-if="getCurrentFieldDiff(o, 'client_name') && hoveredCellKey === `${o.id}_client` && focusedCellKey !== `${o.id}_client`"
                          class="cell-swap-inline font-extrabold"
                          :class="diffRedOverlayClass"
                        >
                          <span class="truncate">{{ getCurrentFieldDiff(o, 'client_name').before }}</span>
                        </div>
                      </div>

                      <div v-if="o.client_nip" class="text-[10px] font-mono text-slate-400 mt-0.5 truncate">NIP: {{ o.client_nip }}</div>
                      <div v-if="o.client_contact" class="text-[10px] text-slate-400 mt-0.5 line-clamp-2" :title="o.client_contact">{{ o.client_contact }}</div>
                    </template>

                    <!-- 3. Stacje QP / Lokalizacja (zielony -> czerwony z poprzednim wpisem na hoverze) -->
                    <template v-else-if="col.id === 'station'">
                      <div
                        class="relative w-full"
                        @mouseenter="hoveredCellKey = `${o.id}_qp`"
                        @mouseleave="hoveredCellKey = ''"
                        @focusin="focusedCellKey = `${o.id}_qp`"
                        @focusout="focusedCellKey = ''"
                      >
                        <input
                          v-if="auth.offerPermissions.canEdit && !String(o.station_qp || '').includes('\n')"
                          type="text"
                          :value="o.station_qp"
                          @blur="onInlineFieldBlur(o, 'station_qp', $event.target.value)"
                          placeholder="QP-..."
                          class="w-full px-2 py-0.5 -mx-1.5 rounded-md font-black font-mono bg-transparent border transition-all truncate focus:outline-none focus:border-[var(--acc)]"
                          :class="getCurrentFieldDiff(o, 'station_qp')
                            ? diffGreenClass
                            : [
                                'text-[var(--acc)] border-transparent hover:border-slate-400/40',
                                isDark ? 'hover:bg-slate-900 focus:bg-[#0b1120]' : 'hover:bg-white focus:bg-white'
                              ]"
                        />
                        <div
                          v-else
                          class="font-black font-mono whitespace-pre-line leading-snug"
                          :class="getCurrentFieldDiff(o, 'station_qp') ? ['px-2 py-0.5 rounded-md', diffGreenClass] : 'text-[var(--acc)]'"
                        >
                          {{ o.station_qp || '-' }}
                        </div>

                        <div
                          v-if="getCurrentFieldDiff(o, 'station_qp') && hoveredCellKey === `${o.id}_qp` && focusedCellKey !== `${o.id}_qp`"
                          class="cell-swap-inline font-mono font-black"
                          :class="diffRedOverlayClass"
                        >
                          <span class="truncate">{{ getCurrentFieldDiff(o, 'station_qp').before }}</span>
                        </div>
                      </div>

                      <input
                        v-if="auth.offerPermissions.canEdit && !String(o.station_location || '').includes('\n')"
                        type="text"
                        :value="o.station_location"
                        @blur="onInlineFieldBlur(o, 'station_location', $event.target.value)"
                        placeholder="Lokalizacja..."
                        class="w-full px-1.5 py-0.5 -mx-1.5 mt-0.5 rounded-md text-[11px] bg-transparent border border-transparent hover:border-slate-400/40 focus:border-[var(--acc)] focus:outline-none transition-all truncate"
                        :class="isDark ? 'text-slate-300 hover:bg-slate-900 focus:bg-[#0b1120]' : 'text-slate-500 hover:bg-white focus:bg-white'"
                        :title="o.station_location"
                      />
                      <div v-else-if="o.station_location" class="text-[11px] text-slate-400 whitespace-pre-line mt-0.5 leading-snug">
                        {{ o.station_location }}
                      </div>

                      <span
                        v-if="o.eep_order"
                        class="inline-block mt-1 px-1.5 py-0.5 rounded border text-[9.5px] font-mono font-bold truncate max-w-full"
                        :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                      >
                        EEP/AC: {{ o.eep_order }}
                      </span>
                    </template>

                    <!-- 4. Zakres prac / Notatki -->
                    <template v-else-if="col.id === 'scope'">
                      <div v-if="isMergedDraft(o)" class="mb-1">
                        <span
                          class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border"
                          :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-200 text-slate-700 border-slate-300'"
                        >
                          Scalono do OES
                        </span>
                      </div>

                      <div v-if="o.project_name" class="font-extrabold leading-snug mb-0.5 line-clamp-2" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="o.project_name">
                        {{ o.project_name }}
                      </div>

                      <div class="text-[11px] whitespace-pre-line line-clamp-3 leading-relaxed" :class="isDark ? 'text-slate-300' : 'text-slate-600'" :title="o.description">
                        {{ o.description || 'Brak opisu zakresu prac...' }}
                      </div>

                      <div class="mt-1.5">
                        <input
                          v-if="auth.offerPermissions.canEdit"
                          type="text"
                          :value="o.internal_notes"
                          @blur="onInlineNoteBlur(o, $event.target.value)"
                          placeholder="+ notatka wewnętrzna..."
                          class="w-full px-2 py-1 rounded-lg text-[11px] font-bold bg-transparent border border-transparent hover:border-slate-400/40 focus:border-[var(--acc)] focus:outline-none transition-all truncate"
                          :class="[
                            isDark ? 'hover:bg-slate-900 focus:bg-[#0b1120]' : 'hover:bg-white focus:bg-white',
                            o.internal_notes ? 'text-rose-500' : 'text-slate-400'
                          ]"
                        />
                        <div v-else-if="o.internal_notes" class="text-[11px] font-bold text-rose-500">
                          {{ o.internal_notes }}
                        </div>
                      </div>
                    </template>

                    <!-- 5. Zgłoszenia / Grafik / Raporty -->
                    <template v-else-if="col.id === 'relations'">
                      <div v-if="o.ticket_ids" class="flex flex-wrap gap-1 mb-1.5">
                        <button
                          v-for="tid in splitTokens(o.ticket_ids)"
                          :key="tid"
                          type="button"
                          @click.stop="$emit('jump-to-ticket', { ticketCode: tid, offer: o })"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-black font-mono cursor-pointer transition-all hover:scale-[1.02] hover:brightness-95"
                          :class="isDark ? 'text-sky-200' : 'text-slate-800'"
                          style="background-color: rgba(14, 165, 233, 0.20); border-color: rgba(14, 165, 233, 0.50);"
                          :title="`Przejdź do zgłoszenia #${tid} w Centrum Zgłoszeń`"
                        >
                          <span>#{{ tid }}</span>
                          <span class="text-[9px] opacity-75">↗</span>
                        </button>
                      </div>
                      <button
                        v-else-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                        type="button"
                        :disabled="sendingTicketOfferId === o.id"
                        @click.stop="$emit('send-to-tickets', o)"
                        class="w-full mb-1.5 px-2 py-1 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-600 hover:text-white text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 truncate"
                        :class="isDark ? 'text-sky-300' : 'text-sky-800'"
                        title="Utwórz zgłoszenie EKO-RRRR-XXX w Zgłoszeniach i Backlogu Harmonogramu"
                      >
                        {{ sendingTicketOfferId === o.id ? 'Tworzenie EKO...' : '+ Do realizacji (EKO)' }}
                      </button>

                      <div v-if="o.scheduledVisits && o.scheduledVisits.length > 0" class="flex flex-col gap-1">
                        <div
                          v-for="v in o.scheduledVisits.slice(0, 3)"
                          :key="v.id"
                          class="px-2 py-1 rounded-lg border text-[10px] font-bold leading-tight truncate"
                          :class="isDark ? 'text-emerald-200' : 'text-slate-800'"
                          style="background-color: rgba(16, 185, 129, 0.18); border-color: rgba(16, 185, 129, 0.48);"
                          :title="`${formatShortDate(v.start_time)} • ${v.title || 'Wizyta'}`"
                        >
                          {{ formatShortDate(v.start_time) }} • {{ v.title || 'Wizyta' }}
                        </div>
                      </div>
                      <div
                        v-else
                        class="px-2 py-1 rounded-lg border border-dashed text-slate-400 text-[10px] font-bold text-center truncate"
                        :class="isDark ? 'border-slate-700' : 'border-slate-300/80'"
                      >
                        Brak wizyty w grafiku
                      </div>

                      <div v-if="o.visitReports && o.visitReports.length > 0" class="flex flex-wrap gap-1 mt-1.5">
                        <a
                          v-for="rep in o.visitReports"
                          :key="rep.url"
                          :href="rep.url"
                          target="_blank"
                          rel="noopener noreferrer"
                          @click.stop
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9.5px] font-black transition-colors hover:brightness-95"
                          :class="isDark ? 'text-teal-200' : 'text-slate-800'"
                          style="background-color: rgba(20, 184, 166, 0.22); border-color: rgba(20, 184, 166, 0.52);"
                          title="Otwórz raport serwisowy"
                        >
                          <span>Raport #{{ rep.label }}</span>
                        </a>
                      </div>
                      <div
                        v-else-if="o.status_exec === 'ZREALIZOWANO' && o.status_offer !== 'ANULOWANE'"
                        class="mt-1.5 inline-block px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase"
                        :class="isDark ? 'text-red-200' : 'text-red-800'"
                        style="background-color: rgba(239, 68, 68, 0.22); border-color: rgba(239, 68, 68, 0.55);"
                      >
                        Brak raportu!
                      </div>

                      <div
                        v-if="o.settlementText"
                        class="mt-1.5 px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold leading-tight truncate"
                        :class="isDark ? 'text-emerald-200' : 'text-emerald-900'"
                        style="background-color: rgba(16, 185, 129, 0.20); border-color: rgba(16, 185, 129, 0.50);"
                      >
                        ✓ {{ o.settlementText }}
                      </div>
                    </template>

                    <!-- 6. Etapy (1 / 2 / 3) -->
                    <template v-else-if="col.id === 'stages'">
                      <div class="flex flex-col gap-1" @click.stop>
                        <select
                          :value="o.status_offer"
                          :disabled="!auth.offerPermissions.canEdit"
                          @change="onStatusOfferChange(o, $event.target.value)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          :style="getStagePillStyle(o.status_offer, 'OFFER')"
                        >
                          <option class="bg-slate-900 text-white" value="PRZYGOTOWANIE">1. PRZYGOTOWANIE</option>
                          <option class="bg-slate-900 text-white" value="OCZEKUJE NA AKCEPTACJE">1. WYSŁANA</option>
                          <option class="bg-slate-900 text-white" value="ZAAKCEPTOWANA">1. ZAAKCEPTOWANA</option>
                          <option class="bg-slate-900 text-white" value="ANULOWANE">1. ANULOWANE</option>
                        </select>

                        <select
                          :value="o.status_exec"
                          :disabled="!auth.offerPermissions.canEdit"
                          @change="store.updateOfferField(o.id, 'status_exec', $event.target.value)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          :style="getStagePillStyle(o.status_exec, 'EXEC')"
                        >
                          <option class="bg-slate-900 text-white" value="OCZEKUJE">2. OCZEKUJE</option>
                          <option class="bg-slate-900 text-white" value="OCZEKUJE NA CZĘŚCI">2. CZEKA NA CZĘŚCI</option>
                          <option class="bg-slate-900 text-white" value="W TOKU">2. W TOKU</option>
                          <option class="bg-slate-900 text-white" value="ZREALIZOWANO">2. ZREALIZOWANO</option>
                          <option class="bg-slate-900 text-white" value="ANULOWANE">2. ANULOWANE</option>
                        </select>

                        <select
                          :value="o.status_billing"
                          :disabled="!auth.offerPermissions.canManageBilling"
                          @change="store.updateOfferField(o.id, 'status_billing', $event.target.value)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          :style="getStagePillStyle(o.status_billing, 'BILL')"
                        >
                          <option class="bg-slate-900 text-white" value="NIEROZLICZONE">3. NIEROZLICZONE</option>
                          <option class="bg-slate-900 text-white" value="PRZEKAZANE DO FV">3. DO FAKTURY</option>
                          <option class="bg-slate-900 text-white" value="ROZLICZONE">3. ROZLICZONE</option>
                        </select>
                      </div>
                    </template>

                    <!-- 7. Kwota netto (z zielonym podświetleniem i hoverem poprzedniej kwoty, jeśli edytowano) -->
                    <template v-else-if="col.id === 'amount'">
                      <input
                        v-if="editingAmountId === o.id"
                        type="number"
                        step="0.01"
                        v-model="editingAmountVal"
                        @click.stop
                        @blur="commitInlineAmount(o)"
                        @keydown.enter.prevent="commitInlineAmount(o)"
                        @keydown.esc="editingAmountId = ''"
                        class="w-full h-7 px-2 rounded-lg border border-[var(--acc)] text-right font-mono font-black text-xs focus:outline-none"
                        :class="isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-white text-slate-800'"
                      />
                      <div
                        v-else
                        @click.stop="startInlineAmount(o)"
                        @mouseenter="hoveredCellKey = `${o.id}_amt`"
                        @mouseleave="hoveredCellKey = ''"
                        class="inline-grid items-center justify-items-end font-black font-mono text-sm whitespace-nowrap px-2 py-0.5 rounded-md transition-colors"
                        :class="[
                          getCurrentFieldDiff(o, 'total_netto')
                            ? (hoveredCellKey === `${o.id}_amt` ? diffRedClass : diffGreenClass)
                            : (isDark ? 'text-slate-100' : 'text-slate-800'),
                          auth.offerPermissions.canEdit ? 'cursor-pointer' : ''
                        ]"
                      >
                        <span
                          class="col-start-1 row-start-1 transition-opacity duration-150"
                          :class="getCurrentFieldDiff(o, 'total_netto') && hoveredCellKey === `${o.id}_amt` ? 'opacity-0' : 'opacity-100'"
                        >
                          {{ formatMoney(o.total_netto) }}
                        </span>
                        <span
                          v-if="getCurrentFieldDiff(o, 'total_netto')"
                          class="col-start-1 row-start-1 transition-opacity duration-150"
                          :class="hoveredCellKey === `${o.id}_amt` ? 'opacity-100' : 'opacity-0'"
                        >
                          {{ getCurrentFieldDiff(o, 'total_netto').before }}
                        </span>
                      </div>

                      <div class="mt-1.5">
                        <button
                          type="button"
                          :disabled="!auth.offerPermissions.canManageBilling"
                          @click.stop="store.toggleCollective(o.id)"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-black border transition-all cursor-pointer disabled:cursor-default whitespace-nowrap"
                          :class="o.is_collective
                            ? (isDark ? 'text-violet-200' : 'text-violet-900')
                            : 'text-slate-400 border-dashed border-slate-500/35 hover:border-violet-400 hover:text-violet-500'"
                          :style="o.is_collective ? 'background-color: rgba(139, 92, 246, 0.22); border-color: rgba(139, 92, 246, 0.55);' : ''"
                        >
                          {{ o.is_collective ? 'FV zbiorcza' : '+ FV zbiorcza' }}
                        </button>
                      </div>
                    </template>

                    <!-- 8. Dokumenty -->
                    <template v-else-if="col.id === 'docs'">
                      <div class="flex flex-col gap-1 items-center" @click.stop>
                        <a
                          v-if="o.pdf_url"
                          :href="o.pdf_url"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="w-full px-2 py-1 rounded-lg border text-[10px] font-black transition-colors truncate"
                          :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/35' : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'"
                        >
                          PDF Oferty
                        </a>
                        <button
                          type="button"
                          @click="$emit('open-case-folder', o)"
                          class="w-full px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-black transition-colors cursor-pointer truncate border border-slate-700"
                          title="Podgląd plików i wgrywanie raportów / zdjęć na Dysk Google"
                        >
                          Teczka
                        </button>
                      </div>
                    </template>

                    <!-- 9. Akcje -->
                    <template v-else-if="col.id === 'actions'">
                      <div v-if="auth.offerPermissions.canEdit" class="flex flex-col gap-1" @click.stop>
                        <button
                          type="button"
                          @click="emitOpenOffer(o, false, null)"
                          class="w-full px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                          :class="o.pdf_url || o.snapshot
                            ? (isDark ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35' : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300')
                            : 'bg-[var(--acc)] hover:brightness-95 text-white shadow-xs'"
                        >
                          {{ o.pdf_url || o.snapshot ? 'Edytuj' : 'Wycena PDF' }}
                        </button>

                        <div class="flex items-center gap-1">
                          <button
                            type="button"
                            @click="emitOpenOffer(o, true, null)"
                            class="flex-1 min-w-0 px-1.5 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer truncate hover:border-[var(--acc)] hover:text-[var(--acc)]"
                            :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
                            title="Utwórz nową ofertę na bazie tej pozycji"
                          >
                            Kopiuj
                          </button>

                          <button
                            type="button"
                            @click.stop="$emit('delete-offer', o)"
                            class="w-7 h-[26px] rounded-lg border flex items-center justify-center shrink-0 text-rose-500 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer"
                            :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
                            title="Usuń ofertę wraz z historią"
                          >
                            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>

                        <button
                          v-if="(!o.offer_number || o.offer_number === '-') && o.status_offer !== 'ANULOWANE'"
                          type="button"
                          @click="$emit('open-merge', o)"
                          class="w-full px-2 py-1 rounded-lg border text-[10px] font-extrabold transition-colors cursor-pointer truncate"
                          :class="isDark ? 'border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 text-violet-300' : 'border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-800'"
                          title="Włącz tę prośbę / szkic do istniejącej oferty OES"
                        >
                          Włącz do OES
                        </button>
                      </div>
                      <span v-else class="text-[10px] font-bold text-slate-400">Podgląd</span>
                    </template>
                  </td>
                </tr>

                <!-- ================================================================ -->
                <!-- ROZWINIĘTY AKORDEON POPRZEDNICH WERSJI OFERTY (v-if — 0ms DOM)   -->
                <!-- ================================================================ -->
                <tr
                  v-if="hasVersions(o) && isExpanded(o.id)"
                  :key="o.id + '_ver_accordion'"
                  :class="isDark ? 'bg-[#0b1120]/90' : 'bg-slate-100/90'"
                >
                  <td :colspan="visibleColumns.length" class="p-0 border-b-2 border-emerald-500/40">
                    <div class="pl-7 pr-5 py-4 relative">
                      <div class="absolute left-3.5 top-3 bottom-4 w-0.5 bg-emerald-500/45 rounded-full"></div>

                      <!-- Pasek podsumowania aktualnej wersji względem poprzedniej -->
                      <div class="flex items-center gap-2 flex-wrap mb-3">
                        <span
                          @click.stop="emitOpenOffer(o, false, getCurrentNode(o))"
                          class="px-2.5 py-0.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-mono font-black text-[10px] uppercase tracking-wider cursor-pointer transition-colors"
                          title="Otwórz aktualną wersję wyceny z podglądem zmian"
                        >
                          Aktualna: v{{ getCurrentVersionNo(o) }}
                        </span>
                        <span class="text-[11px] font-extrabold uppercase tracking-wider" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          Historia zapisanych wersji wyceny ({{ getPreviousVersions(o).length }})
                        </span>

                        <!-- Zielone pigułki zmienionych elementów -> na hoverze czerwone z poprzednim wpisem -->
                        <template v-if="getCurrentNode(o)?.diff?.hasDiff">
                          <span class="text-[10px] font-bold text-slate-400 ml-1">Zmieniono w v{{ getCurrentVersionNo(o) }}:</span>
                          <span
                            v-for="chg in getDiffBadgesList(getCurrentNode(o).diff)"
                            :key="'cur_chg_' + chg.key"
                            @click.stop="emitOpenOffer(o, false, getCurrentNode(o))"
                            @mouseenter="hoveredCellKey = `cur_${o.id}_${chg.key}`"
                            @mouseleave="hoveredCellKey = ''"
                            class="px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold transition-colors select-none cursor-pointer max-w-[320px] truncate"
                            :class="hoveredCellKey === `cur_${o.id}_${chg.key}` ? diffRedClass : diffGreenClass"
                          >
                            {{ hoveredCellKey === `cur_${o.id}_${chg.key}` ? `${chg.label}: ${chg.before}` : `${chg.label}: ${chg.after}` }}
                          </span>
                        </template>
                      </div>

                      <!-- Lista poprzednich wersji (kliknięcie wiersza otwiera daną wersję — bez zdublowanego przycisku po prawej) -->
                      <div class="rounded-xl border overflow-visible" :class="isDark ? 'border-slate-800' : 'border-slate-200/90'">
                        <div
                          v-for="(ver, vIdx) in getPreviousVersions(o)"
                          :key="ver.version_id"
                          @click.stop="emitOpenOffer(o, false, ver)"
                          class="group/ver px-4 py-2.5 flex items-center justify-between gap-4 flex-wrap border-b last:border-b-0 transition-colors cursor-pointer hover:bg-emerald-500/10"
                          :class="[
                            isDark
                              ? (vIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700/80')
                              : (vIdx % 2 === 0 ? 'bg-white border-slate-200/80' : 'bg-slate-200/60 border-slate-300/70'),
                            vIdx === 0 ? 'rounded-t-xl' : '',
                            vIdx === getPreviousVersions(o).length - 1 ? 'rounded-b-xl' : ''
                          ]"
                        >
                          <!-- Lewa część: oznaczenie wersji (jedyny punkt wejścia) + czas + autor -->
                          <div class="flex items-center gap-3 min-w-[230px]">
                            <span
                              class="px-2.5 py-1 rounded-lg border font-mono font-black text-[11px] shrink-0 transition-colors group-hover/ver:border-emerald-500 group-hover/ver:text-emerald-500"
                              :class="ver.version_no === 1
                                ? (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700')
                                : (isDark ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')"
                            >
                              v{{ ver.version_no }}{{ ver.version_no === 1 ? ' • Pierwotna' : '' }}
                            </span>

                            <div class="min-w-0">
                              <div class="text-xs font-extrabold flex items-center gap-2" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                                <span class="font-mono">{{ formatDateTime(ver.saved_at) }}</span>
                                <span v-if="ver.offer_number && ver.offer_number !== '-'" class="text-[10.5px] font-mono text-slate-400">
                                  ({{ ver.offer_number }})
                                </span>
                              </div>
                              <div class="text-[10px] font-semibold text-slate-400">
                                Zapisano przez: <strong :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ ver.author || 'Biuro EKOEN' }}</strong>
                              </div>
                            </div>
                          </div>

                          <!-- Środek: Zielone pigułki zmienionych elementów -> na hoverze czerwone z poprzednim wpisem -->
                          <div class="flex-1 flex items-center gap-1.5 flex-wrap min-w-[200px]">
                            <template v-if="ver.diff && ver.diff.hasDiff">
                              <span class="text-[9.5px] font-black uppercase tracking-wider text-emerald-500 mr-1">
                                Zmiany względem v{{ ver.previousVersionNo }}:
                              </span>
                              <span
                                v-for="chg in getDiffBadgesList(ver.diff)"
                                :key="ver.version_id + '_' + chg.key"
                                @mouseenter="hoveredCellKey = `${ver.version_id}_${chg.key}`"
                                @mouseleave="hoveredCellKey = ''"
                                class="px-2.5 py-0.5 rounded-md text-[10.5px] font-extrabold transition-colors select-none max-w-[300px] truncate"
                                :class="hoveredCellKey === `${ver.version_id}_${chg.key}` ? diffRedClass : diffGreenClass"
                              >
                                {{ hoveredCellKey === `${ver.version_id}_${chg.key}` ? `${chg.label}: ${chg.before}` : `${chg.label}: ${chg.after}` }}
                              </span>
                            </template>
                            <span v-else class="text-[10.5px] font-semibold italic text-slate-400">
                              Pierwsza zapisana wersja bazowa wyceny ({{ ver.data?.client_name || o.client_name || '-' }})
                            </span>
                          </div>

                          <!-- Prawa część: Kwota netto wersji + PDF archiwalny (bez zdublowanego przycisku Wejdź) -->
                          <div class="flex items-center gap-2.5 shrink-0 ml-auto">
                            <div class="text-right">
                              <div class="font-mono font-black text-xs" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                                {{ formatMoney(ver.total_netto) }}
                              </div>
                              <div
                                v-if="ver.diff?.fields?.total_netto"
                                class="text-[9.5px] font-mono font-extrabold"
                                :class="ver.diff.fields.total_netto.delta >= 0 ? 'text-emerald-500' : 'text-rose-500'"
                              >
                                {{ ver.diff.fields.total_netto.delta >= 0 ? '+' : '' }}{{ formatMoney(ver.diff.fields.total_netto.delta) }}
                              </div>
                            </div>

                            <a
                              v-if="ver.pdf_url"
                              :href="ver.pdf_url"
                              target="_blank"
                              rel="noopener noreferrer"
                              @click.stop
                              class="px-2.5 py-1.5 rounded-lg border text-[10px] font-black transition-colors"
                              :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 border-rose-500/35 text-rose-300' : 'bg-rose-50 hover:bg-rose-100 border-rose-200 text-rose-700'"
                              :title="`Otwórz wygenerowany plik PDF dla wersji v${ver.version_no}`"
                            >
                              PDF v{{ ver.version_no }}
                            </a>

                            <button
                              v-if="auth.offerPermissions.canEdit"
                              type="button"
                              @click.stop="$emit('delete-version', { offer: o, version: ver })"
                              class="w-7 h-7 rounded-lg border flex items-center justify-center text-slate-400 hover:text-white hover:bg-rose-600 hover:border-rose-600 transition-colors cursor-pointer"
                              :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
                              :title="`Usuń wersję historyczną v${ver.version_no}`"
                            >
                              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </td>
                </tr>
              </template>
            </template>
          </tbody>
        </table>
      </div>
    </template>

    <!-- ========================================================== -->
    <!-- TRYB 2: CENNIK OFERTOWY ORAZ INDEKSY MAGAZYNOWE sys_parts  -->
    <!-- ========================================================== -->
    <div
      v-else
      class="offer-card border rounded-2xl shadow-sm max-md:overflow-x-auto pb-6 offers-list-scrollbar"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
    >
      <table v-if="catalogSourceTab === 'OFFER_CATALOG'" class="w-full border-collapse table-fixed text-left">
        <thead
          class="sticky top-0 border-b text-[10px] font-black uppercase tracking-widest z-[90]"
          :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
        >
          <tr>
            <th class="py-3.5 px-4 w-28">Typ</th>
            <th class="py-3.5 px-4 w-44">Kod / Indeks</th>
            <th class="py-3.5 px-4">Nazwa usługi / części</th>
            <th class="py-3.5 px-4 w-40 text-right">Cena jedn. netto</th>
            <th v-if="auth.offerPermissions.canEditCatalog" class="py-3.5 px-4 w-24 text-center">Akcje</th>
          </tr>
        </thead>
        <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
          <tr v-if="filteredCatalog.length === 0">
            <td :colspan="auth.offerPermissions.canEditCatalog ? 5 : 4" class="p-12 text-center font-bold text-slate-400">
              Brak pozycji cennika spełniających kryteria wyszukiwania.
            </td>
          </tr>
          <tr
            v-for="(item, cIdx) in filteredCatalog"
            :key="item.id"
            class="transition-colors hover:bg-[var(--acc-soft)]"
            :class="isDark ? (cIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (cIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
          >
            <td class="py-2.5 px-4">
              <span
                class="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase border"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                :style="item.item_type === 'PART'
                  ? 'background-color: rgba(14, 165, 233, 0.20); border-color: rgba(14, 165, 233, 0.52);'
                  : 'background-color: rgba(16, 185, 129, 0.20); border-color: rgba(16, 185, 129, 0.52);'"
              >
                {{ item.item_type === 'PART' ? 'Część' : 'Usługa' }}
              </span>
            </td>
            <td class="py-2.5 px-4">
              <input
                v-if="auth.offerPermissions.canEditCatalog"
                type="text"
                :value="item.code"
                @blur="$emit('update-catalog-row', { item, patch: { code: $event.target.value } })"
                placeholder="-"
                class="w-full px-2 py-1 rounded-lg font-mono font-bold bg-transparent border border-transparent hover:border-slate-400/40 focus:border-[var(--acc)] focus:outline-none"
                :class="isDark ? 'text-slate-300 focus:bg-[#0b1120]' : 'text-slate-600 focus:bg-white'"
              />
              <span v-else class="font-mono font-bold text-slate-400">{{ item.code || '-' }}</span>
            </td>
            <td class="py-2.5 px-4">
              <input
                v-if="auth.offerPermissions.canEditCatalog"
                type="text"
                :value="item.name"
                @blur="$emit('update-catalog-row', { item, patch: { name: $event.target.value } })"
                class="w-full px-2 py-1 rounded-lg font-bold bg-transparent border border-transparent hover:border-slate-400/40 focus:border-[var(--acc)] focus:outline-none"
                :class="isDark ? 'text-slate-100 focus:bg-[#0b1120]' : 'text-slate-800 focus:bg-white'"
              />
              <span v-else class="font-bold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ item.name }}</span>
            </td>
            <td class="py-2.5 px-4 text-right">
              <input
                v-if="auth.offerPermissions.canEditCatalog"
                type="number"
                step="0.01"
                :value="item.unit_price_pln"
                @blur="$emit('update-catalog-row', { item, patch: { unit_price_pln: parseFloat($event.target.value) || 0 } })"
                class="w-32 px-2 py-1 rounded-lg text-right font-mono font-black bg-transparent border border-transparent hover:border-slate-400/40 focus:border-[var(--acc)] focus:outline-none"
                :class="isDark ? 'text-slate-100 focus:bg-[#0b1120]' : 'text-slate-800 focus:bg-white'"
              />
              <span v-else class="font-mono font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ formatMoney(item.unit_price_pln) }}</span>
            </td>
            <td v-if="auth.offerPermissions.canEditCatalog" class="py-2.5 px-4 text-center">
              <button
                type="button"
                @click="$emit('delete-catalog-item', item)"
                class="px-2.5 py-1 rounded-lg text-[10px] font-black text-rose-500 hover:bg-rose-500/15 border border-transparent hover:border-rose-500/35 cursor-pointer transition-colors"
              >
                Usuń
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <table v-else class="w-full min-w-[760px] border-collapse table-fixed text-left">
        <thead
          class="sticky top-0 border-b text-[10px] font-black uppercase tracking-widest z-[90]"
          :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
        >
          <tr>
            <th class="py-3.5 px-4 w-44">Indeks SKU (sys_parts)</th>
            <th class="py-3.5 px-4 w-40">Kategoria</th>
            <th class="py-3.5 px-4">Nazwa części</th>
            <th class="py-3.5 px-4 w-36 text-right">Cena z magazynu</th>
            <th v-if="auth.offerPermissions.canEditCatalog" class="py-3.5 px-4 w-36 text-center">Cennik handlowy</th>
          </tr>
        </thead>
        <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
          <tr v-if="filteredWarehouseParts.length === 0">
            <td :colspan="auth.offerPermissions.canEditCatalog ? 5 : 4" class="p-12 text-center font-bold text-slate-400">
              Brak części magazynowych pasujących do wyszukiwania.
            </td>
          </tr>
          <tr
            v-for="(wp, wIdx) in filteredWarehouseParts"
            :key="wp.id"
            class="transition-colors hover:bg-[var(--acc-soft)]"
            :class="isDark ? (wIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (wIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
          >
            <td class="py-2.5 px-4 font-mono font-black text-[var(--acc)] truncate">
              <span @click="$emit('copy', wp.code)" class="cursor-pointer hover:underline">{{ wp.code || '-' }}</span>
            </td>
            <td class="py-2.5 px-4 text-slate-400 font-bold truncate">{{ wp.category || '-' }}</td>
            <td class="py-2.5 px-4 font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="wp.name">{{ wp.name }}</td>
            <td class="py-2.5 px-4 text-right font-mono font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ formatMoney(wp.unit_price_pln) }}</td>
            <td v-if="auth.offerPermissions.canEditCatalog" class="py-2.5 px-4 text-center">
              <button
                type="button"
                @click="$emit('copy-warehouse-part', wp)"
                class="px-2.5 py-1 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] hover:bg-[var(--acc)] text-[var(--acc)] hover:text-white text-[10px] font-black cursor-pointer transition-colors"
              >
                + Do cennika
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useOffersStore } from '../../stores/useOffersStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatOfferDatePl } from '../../composables/offerVersioning'

const formatOfferDate = (raw) => formatOfferDatePl(raw)

const props = defineProps({
  mode: { type: String, default: 'offers' },
  totalOffersCount: { type: Number, default: 0 },
  groupedOfferRows: { type: Array, default: () => [] },
  groupByClient: Boolean,
  visibleColumns: { type: Array, default: () => [] },
  currentSort: { type: Object, default: () => ({}) },
  highlightedOfferId: { type: String, default: '' },
  sendingTicketOfferId: { type: String, default: '' },
  catalogSourceTab: { type: String, default: 'OFFER_CATALOG' },
  filteredCatalog: { type: Array, default: () => [] },
  filteredWarehouseParts: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'sort', 'drag-start', 'drop-col', 'copy',
  'mark-group-collective', 'send-to-tickets', 'jump-to-ticket',
  'open-creator', 'open-merge', 'open-case-folder',
  'delete-offer', 'delete-version',
  'update-catalog-row', 'delete-catalog-item', 'copy-warehouse-part',
  'editing-state-change'
])

const store = useOffersStore()
const auth = useAuthStore()
const { isDark, accentCssVars } = useModalIntelligence()

const editingAmountId = ref('')
const editingAmountVal = ref(0)
const hoveredCellKey = ref('')
const focusedCellKey = ref('')

// =========================================================
// ZBUFOROWANY INDEKS O(1) ŁAŃCUCHÓW WERSJI I RÓŻNIC (DIFF)
// =========================================================
const versionChainsByOfferMap = computed(() => {
  const map = new Map()
  ;(props.groupedOfferRows || []).forEach(group => {
    ;(group.items || []).forEach(o => {
      if (Array.isArray(o.versions) && o.versions.length > 0) {
        map.set(o.id, store.getOfferVersionChain(o))
      }
    })
  })
  return map
})

const hasVersions = (o) => Boolean(o?.versions && o.versions.length > 0)
const isExpanded = (offerId) => store.expandedOfferIds.includes(String(offerId))
const getCurrentVersionNo = (o) => o?.current_version_no || ((o?.versions?.length || 0) + 1)

const getChain = (o) => versionChainsByOfferMap.value.get(o.id) || []
const getCurrentNode = (o) => getChain(o)[0] || null
const getPreviousVersions = (o) => getChain(o).slice(1)

const getCurrentFieldDiff = (o, fieldKey) => {
  if (!hasVersions(o)) return null
  return getCurrentNode(o)?.diff?.fields?.[fieldKey] || null
}

// Buduje listę zielonych pigułek zmian z kompletnymi opisami na hoverze
const diffGreenClass = computed(() =>
  isDark.value ? 'ol-diff-green-dark' : 'ol-diff-green-light'
)

const diffRedClass = computed(() =>
  isDark.value ? 'ol-diff-red-dark' : 'ol-diff-red-light'
)

const diffRedOverlayClass = computed(() =>
  isDark.value ? 'ol-diff-red-overlay-dark' : 'ol-diff-red-overlay-light'
)

const getDiffBadgesList = (diffObj) => {
  if (!diffObj || !diffObj.hasDiff) return []
  const list = []
  Object.entries(diffObj.fields || {}).forEach(([k, meta]) => {
    list.push({ key: `f_${k}`, label: meta.label, before: meta.before || '-', after: meta.after || '-' })
  })
  Object.entries(diffObj.snapshotFields || {}).forEach(([k, meta]) => {
    list.push({ key: `sf_${k}`, label: meta.label, before: meta.before || '-', after: meta.after || '-' })
  })
  if (diffObj.stations?.changed) {
    list.push({ key: 'stations_arr', label: 'Stacje QP', before: 'poprzednia lista QP', after: 'zaktualizowano' })
  }
  if (diffObj.items?.anyChanged) {
    list.push({ key: 'items_arr', label: 'Pozycje kosztorysu', before: 'poprzedni kosztorys', after: 'zaktualizowano' })
  }
  return list
}

const onOfferRowBackgroundClick = (e, offer) => {
  if (!hasVersions(offer)) return
  if (e.target?.closest('input, select, textarea, button, a, label, option')) return
  store.toggleOfferVersionsAccordion(offer.id)
}

const emitOpenOffer = (offer, isCopy = false, versionNode = null) => {
  emit('open-creator', {
    offer,
    isCopy,
    versionNode,
    chain: hasVersions(offer) ? getChain(offer) : []
  })
}

// =========================================================
// WZMOCNIONA ZEBRA + AKCENTY STATUSÓW BEZ PSUCIA KONTRASTU
// =========================================================
const getZebraOfferRowClass = (o, rIdx) => {
  const cancelled = o.status_offer === 'ANULOWANE' || o.status_exec === 'ANULOWANE'
  const baseZebra = isDark.value
    ? (rIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800')
    : (rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')

  return [
    baseZebra,
    cancelled ? 'opacity-55' : '',
    hasVersions(o) && isExpanded(o.id) ? (isDark.value ? '!bg-emerald-950/30' : '!bg-emerald-50/60') : ''
  ]
}

const getMobileCardZebraClass = (o, mIdx) => {
  const cancelled = o.status_offer === 'ANULOWANE' || o.status_exec === 'ANULOWANE'
  const base = isDark.value
    ? (mIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700')
    : (mIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/75 border-slate-300/90')
  return [base, cancelled ? 'opacity-60' : '']
}

const getRowLeftBorderClass = (o) => {
  if (o.is_flagged) return 'border-l-4 !border-l-rose-500'
  if (hasVersions(o) && isExpanded(o.id)) return 'border-l-4 !border-l-emerald-500'
  if (o.status_billing === 'ROZLICZONE' || o.status_billing === 'PRZEKAZANE DO FV') return 'border-l-4 !border-l-teal-500'
  if (o.status_offer === 'PRZYGOTOWANIE' || !o.offer_number || o.offer_number === '-') return 'border-l-4 !border-l-amber-500'
  return ''
}

const formatMoney = (val) => {
  const num = Number(val) || 0
  return num.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'
}

const formatShortDate = (raw) => {
  if (!raw) return '-'
  const clean = String(raw).replace(' ', 'T').substring(0, 10)
  const parts = clean.split('-')
  return parts.length === 3 ? `${parts[2]}.${parts[1]}` : clean
}

const formatDateTime = (raw) => {
  if (!raw) return '-'
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16).replace('T', ' ')
  return d.toLocaleString('pl-PL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const splitTokens = (raw) =>
  String(raw || '').split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim()).filter(Boolean)

const isMergedDraft = (offer) => String(offer?.internal_notes || '').toLowerCase().includes('włączono do oferty')

const getStagePillStyle = (st, kind) => {
  if (st === 'ANULOWANE') {
    return 'background-color: rgba(148, 163, 184, 0.18); border-color: rgba(148, 163, 184, 0.45);'
  }
  if (
    st === 'ZAAKCEPTOWANA' ||
    st === 'ZREALIZOWANO' ||
    st === 'ROZLICZONE' ||
    st === 'PRZEKAZANE DO FV'
  ) {
    return 'background-color: rgba(16, 185, 129, 0.22); border-color: rgba(16, 185, 129, 0.58);'
  }
  if (st === 'OCZEKUJE NA AKCEPTACJE' || st === 'W TOKU') {
    return 'background-color: rgba(14, 165, 233, 0.22); border-color: rgba(14, 165, 233, 0.58);'
  }
  if (kind === 'EXEC' && st === 'OCZEKUJE NA CZĘŚCI') {
    return 'background-color: rgba(139, 92, 246, 0.20); border-color: rgba(139, 92, 233, 0.55);'
  }
  return 'background-color: rgba(245, 158, 11, 0.22); border-color: rgba(245, 158, 11, 0.58);'
}

const onStatusOfferChange = async (offer, nextStatus) => {
  await store.updateOfferField(offer.id, 'status_offer', nextStatus)
  if (nextStatus === 'ANULOWANE') {
    await store.updateOfferField(offer.id, 'status_exec', 'ANULOWANE')
  }
}

const onInlineFieldBlur = (offer, fieldName, rawVal) => {
  const clean = String(rawVal || '').trim()
  if (clean === String(offer[fieldName] || '').trim()) return
  store.updateOfferField(offer.id, fieldName, clean)
}

const onInlineNoteBlur = (offer, nextVal) => {
  const clean = String(nextVal || '').trim()
  if (clean === String(offer.internal_notes || '').trim()) return
  store.updateOfferField(offer.id, 'internal_notes', clean)
}

const startInlineAmount = (offer) => {
  if (!auth.offerPermissions.canEdit) return
  editingAmountId.value = offer.id
  editingAmountVal.value = Number(offer.total_netto) || 0
  emit('editing-state-change', true)
}

const commitInlineAmount = async (offer) => {
  if (editingAmountId.value !== offer.id) return
  const num = parseFloat(String(editingAmountVal.value).replace(',', '.')) || 0
  editingAmountId.value = ''
  emit('editing-state-change', false)
  if (num === (Number(offer.total_netto) || 0)) return
  await store.updateOfferField(offer.id, 'total_netto', num)
}
</script>

<style scoped>
.offers-list-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.offers-list-scrollbar::-webkit-scrollbar-track { background: transparent; }
.offers-list-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.offers-list-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

.ol-diff-green-dark {
  background-color: rgba(16, 185, 129, 0.16) !important;
  border: 1px solid rgba(34, 197, 94, 0.24) !important;
  border-left: 3px solid #22c55e !important;
  color: #4ade80 !important;
}
.ol-diff-green-light {
  background-color: rgba(16, 185, 129, 0.13) !important;
  border: 1px solid rgba(22, 163, 74, 0.25) !important;
  border-left: 3px solid #16a34a !important;
  color: #15803d !important;
}
.ol-diff-red-dark {
  background-color: rgba(239, 68, 68, 0.17) !important;
  border: 1px solid rgba(239, 68, 68, 0.28) !important;
  border-left: 3px solid #ef4444 !important;
  color: #f87171 !important;
}
.ol-diff-red-light {
  background-color: rgba(239, 68, 68, 0.13) !important;
  border: 1px solid rgba(239, 68, 68, 0.30) !important;
  border-left: 3px solid #ef4444 !important;
  color: #dc2626 !important;
}
.ol-diff-red-overlay-dark {
  background-color: #2c1618 !important;
  border: 1px solid rgba(239, 68, 68, 0.32) !important;
  border-left: 3px solid #ef4444 !important;
  color: #f87171 !important;
}
.ol-diff-red-overlay-light {
  background-color: #fef2f2 !important;
  border: 1px solid rgba(239, 68, 68, 0.32) !important;
  border-left: 3px solid #ef4444 !important;
  color: #dc2626 !important;
}
.cell-swap-inline {
  position: absolute;
  inset: 0 -6px;
  pointer-events: none;
  display: flex;
  align-items: center;
  padding: 0 8px;
  border-radius: 6px;
  z-index: 20;
}
</style>