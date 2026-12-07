<template>
  <div :style="accentCssVars" class="w-full min-w-0 relative z-10">

    <!-- ========================================================== -->
    <!-- TRYB 1: REJESTR OFERT I ARCHIWUM                           -->
    <!-- ========================================================== -->
    <template v-if="mode !== 'catalog'">

      <!-- A. WIDOK MOBILNY I TABLETOWY (< 1024px — KARTY Z PAROWANIEM QP ↔ ADRES I AKORDEONEM WERSJI) -->
      <div class="lg:hidden flex flex-col gap-3 pb-4">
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
              getRowLeftBorderClass(o),
              dragOverOfferId === o.id ? 'ring-2 ring-[var(--acc)]' : ''
            ]"
            @dragover.prevent="dragOverOfferId = o.id"
            @dragleave="dragOverOfferId === o.id ? (dragOverOfferId = '') : null"
            @drop.prevent="handleOfferRowFileDrop($event, o)"
          >
            <div class="p-3.5 space-y-2.5">
              <!-- Wiersz 1: Numer OES / Typ (Szkic vs Dodana oferta PDF vs Zlecenie) + Wersje + Kwota -->
              <div class="flex items-start justify-between gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span
                      v-if="getOfferIdentityMeta(o).isOes"
                      @click="$emit('copy', o.offer_number)"
                      class="font-mono font-black text-xs cursor-pointer hover:text-[var(--acc)]"
                      :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    >
                      {{ o.offer_number }}
                    </span>
                    <span
                      v-else
                      class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                      :class="getOfferIdentityMeta(o).badgeClass"
                    >
                      {{ getOfferIdentityMeta(o).label }}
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
                      <span>v{{ getCurrentVersionNo(o) }} ({{ o.versions.length }})</span>
                      <span class="transition-transform" :class="isExpanded(o.id) ? 'rotate-180' : ''">▼</span>
                    </button>
                  </div>

                  <div class="text-xs font-extrabold truncate mt-1" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ o.client_name || 'Brak klienta' }}
                  </div>
                </div>

                <div class="text-right shrink-0">
                  <div class="font-mono font-black text-sm text-[var(--acc)]">{{ formatMoney(o.total_netto) }}</div>
                  <div class="text-[10px] font-bold text-slate-400">
                    {{ o.offer_date ? formatOfferDate(o.offer_date) : 'Do wyceny' }}
                  </div>
                </div>
              </div>

              <!-- Wiersz 2: Obiekt / Stacje QP lub Kategoria Zakresu (Lokalizacja, Model, Masowa akcja, Inne) -->
              <div
                class="rounded-xl border px-2.5 py-2 space-y-1.5"
                :class="isDark ? 'bg-[#0b1120]/60 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'"
              >
                <div v-if="!getScopeTypeMeta(o).isStation" class="flex items-center justify-between gap-2">
                  <span class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider" :class="getScopeTypeMeta(o).badgeClass">
                    {{ getScopeTypeMeta(o).label }}
                  </span>
                  <button
                    v-if="auth.offerPermissions.canEdit"
                    type="button"
                    @click.stop="openAssignQpModal(o)"
                    class="text-[9.5px] font-bold text-slate-400 hover:text-[var(--acc)] cursor-pointer"
                  >
                    Zmień zakres ✎
                  </button>
                </div>

                <div v-if="getStationPairs(o).length === 0" class="flex items-center justify-between gap-2">
                  <span class="text-[11px] font-semibold italic text-slate-400">
                    {{ getScopeTypeMeta(o).isStation ? 'Bez przypisanej stacji QP' : 'Brak szczegółów zakresu' }}
                  </span>
                  <button
                    v-if="auth.offerPermissions.canEdit"
                    type="button"
                    @click.stop="openAssignQpModal(o)"
                    class="px-2.5 py-0.5 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider cursor-pointer shrink-0"
                  >
                    + Ustal obiekt / QP
                  </button>
                </div>

                <template v-else>
                  <div
                    v-for="(pair, pIdx) in getDisplayedStationPairs(o)"
                    :key="'mpair_' + o.id + '_' + pIdx"
                    class="flex items-start justify-between gap-2 text-[11px] pt-1 first:pt-0 border-t first:border-t-0"
                    :class="isDark ? 'border-slate-800/80' : 'border-slate-200/70'"
                  >
                    <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                      <span
                        v-if="pair.qp"
                        @click.stop="$emit('copy', pair.qp)"
                        class="px-1.5 py-0.5 rounded font-black text-[10.5px] shrink-0 cursor-pointer"
                        :class="getScopeTypeMeta(o).isStation
                          ? 'font-mono bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]'
                          : (isDark ? 'text-slate-100' : 'text-slate-800')"
                      >
                        {{ pair.qp }}
                      </span>
                      <button
                        v-else-if="auth.offerPermissions.canEdit && getScopeTypeMeta(o).isStation"
                        type="button"
                        @click.stop="openAssignQpModal(o)"
                        class="px-2 py-0.5 rounded border border-dashed border-[var(--acc)] text-[var(--acc)] text-[9.5px] font-black uppercase shrink-0 cursor-pointer"
                      >
                        + Dopisz QP
                      </button>
                      <span v-if="pair.location" class="font-semibold truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        {{ pair.location }}
                      </span>
                    </div>
                  </div>

                  <div v-if="getStationPairs(o).length > 2" class="pt-0.5 flex items-center justify-between">
                    <button
                      type="button"
                      @click.stop="toggleExpandOfferStations(o.id)"
                      class="text-[10px] font-black text-[var(--acc)] hover:underline cursor-pointer"
                    >
                      {{ isStationsExpanded(o.id) ? '▲ Zwiń listę' : `▼ Pokaż wszystkie (${getStationPairs(o).length})` }}
                    </button>
                  </div>
                </template>
              </div>

              <!-- Powiązane zgłoszenia + przycisk podpinania istniejących -->
              <div v-if="o.ticket_ids || (auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE')" class="flex flex-wrap items-center gap-1">
                <button
                  v-for="tid in splitTokens(o.ticket_ids)"
                  :key="'mtid_' + tid"
                  type="button"
                  @click.stop="$emit('jump-to-ticket', { ticketCode: tid, offer: o })"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-black font-mono cursor-pointer transition-all hover:brightness-95"
                  :class="isDark ? 'text-sky-200' : 'text-slate-800'"
                  style="background-color: rgba(14, 165, 233, 0.20); border-color: rgba(14, 165, 233, 0.50);"
                >
                  <span>#{{ tid }}</span>
                  <span class="text-[9px] opacity-75">↗</span>
                </button>
                <button
                  v-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                  type="button"
                  @click.stop="openLinkTicketModal(o)"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-dashed text-[9.5px] font-black uppercase cursor-pointer"
                  :class="isDark ? 'border-slate-700 text-slate-300 hover:border-[var(--acc)]' : 'border-slate-300 text-slate-600 hover:border-[var(--acc)]'"
                >
                  <span>🔗 {{ o.ticket_ids ? 'Zarządzaj' : 'Podepnij zgłosz.' }}</span>
                </button>
              </div>

              <div v-if="o.project_name || o.description" class="text-[11px] line-clamp-2 leading-snug" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ o.project_name || cleanScopeDisplay(o.description) }}
              </div>

              <!-- 3 Etapy pod kciuk -->
              <div class="grid grid-cols-3 gap-1.5 pt-0.5">
                <select
                  :value="o.status_offer"
                  :disabled="!auth.offerPermissions.canEdit"
                  @change="onStatusOfferChange(o, $event.target.value)"
                  class="px-1.5 py-1.5 rounded-lg border text-[9.5px] font-black uppercase truncate"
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
                  class="px-1.5 py-1.5 rounded-lg border text-[9.5px] font-black uppercase truncate"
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
                  class="px-1.5 py-1.5 rounded-lg border text-[9.5px] font-black uppercase truncate"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  :style="getStagePillStyle(o.status_billing, 'BILL')"
                >
                  <option class="bg-slate-900 text-white" value="NIEROZLICZONE">3. Nierozl.</option>
                  <option class="bg-slate-900 text-white" value="PRZEKAZANE DO FV">3. Do FV</option>
                  <option class="bg-slate-900 text-white" value="ROZLICZONE">3. Rozlicz.</option>
                </select>
              </div>

              <!-- Dolny pasek dokumentów i akcji -->
              <div class="flex items-center justify-between gap-2 pt-2 border-t flex-wrap" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                <div class="flex items-center gap-1.5 min-w-0 flex-wrap">
                  <a
                    v-if="o.pdf_url"
                    :href="o.pdf_url"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click="openPdfUrlSafe(o.pdf_url, $event)"
                    class="h-8 px-2.5 rounded-xl border text-[10px] font-black flex items-center gap-1 max-w-[175px]"
                    :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
                    :title="`Dodana oferta PDF: ${getOfferPdfDisplayName(o)}`"
                  >
                    <span class="truncate">📄 {{ getOfferPdfDisplayName(o) }}</span>
                  </a>
                  <button
                    v-else-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                    type="button"
                    @click.stop="triggerRowOfferPdfUpload(o)"
                    class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                    :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800'"
                    title="Dodaj gotowy plik PDF oferty z dysku (0 ms)"
                  >
                    <span>+ Dodaj ofertę</span>
                  </button>
                  <button
                    type="button"
                    @click="$emit('open-case-folder', o)"
                    class="h-8 px-2.5 rounded-xl bg-slate-800 text-white text-[10px] font-black cursor-pointer shrink-0"
                  >
                    Teczka
                  </button>
                  <button
                    v-if="!o.ticket_ids && auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                    type="button"
                    :disabled="sendingTicketOfferId === o.id"
                    @click.stop="$emit('send-to-tickets', o)"
                    class="h-8 px-2.5 rounded-xl border border-sky-400/50 bg-sky-500/15 text-[9.5px] font-black uppercase cursor-pointer"
                    :class="isDark ? 'text-sky-300' : 'text-sky-800'"
                  >
                    + Zlecenie
                  </button>
                </div>

                <div v-if="auth.offerPermissions.canEdit" class="flex items-center gap-1.5 ml-auto">
                  <button
                    v-if="canAttachToExistingOes(o)"
                    type="button"
                    @click="$emit('open-merge', o)"
                    class="h-8 px-2.5 rounded-xl border text-[9.5px] font-black uppercase tracking-wider cursor-pointer"
                    :class="isDark ? 'border-violet-500/40 bg-violet-500/15 text-violet-300' : 'border-violet-300 bg-violet-50 text-violet-800'"
                  >
                    Podepnij do OES
                  </button>
                  <button
                    type="button"
                    @click="emitOpenOffer(o, false, null)"
                    class="h-8 px-3 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    {{ o.pdf_url || o.snapshot ? 'Edytuj' : 'Wycena' }}
                  </button>
                  <button
                    type="button"
                    @click.stop="$emit('delete-offer', o)"
                    class="w-8 h-8 rounded-xl border flex items-center justify-center text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-rose-200 bg-rose-50/60'"
                    title="Usuń ofertę"
                  >
                    <svg class="w-3.5 h-3.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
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
                  @dragover.prevent="dragOverOfferId = o.id"
                  @dragleave="dragOverOfferId === o.id ? (dragOverOfferId = '') : null"
                  @drop.prevent="handleOfferRowFileDrop($event, o)"
                  :class="[
                    getZebraOfferRowClass(o, rIdx),
                    getRowLeftBorderClass(o),
                    hasVersions(o) ? 'cursor-pointer' : '',
                    highlightedOfferId === o.id || dragOverOfferId === o.id ? 'ring-2 ring-inset ring-[var(--acc)] !bg-[var(--acc-soft)]' : ''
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
                    <!-- 1. Oferta / Typ (OES vs Szkic do wyceny vs Zlecenie bez nr OES) + Akordeon Wersji + Flaga -->
                    <template v-if="col.id === 'offer_number'">
                      <div class="flex items-start justify-between gap-1.5">
                        <div
                          class="min-w-0 flex-1"
                          @mouseenter="hoveredCellKey = `${o.id}_offnum`"
                          @mouseleave="hoveredCellKey = ''"
                        >
                          <div
                            v-if="getOfferIdentityMeta(o).isOes || getCurrentFieldDiff(o, 'offer_number')"
                            @click.stop="getOfferIdentityMeta(o).isOes ? $emit('copy', o.offer_number) : null"
                            class="font-black font-mono truncate leading-snug transition-colors"
                            :class="[
                              getCurrentFieldDiff(o, 'offer_number')
                                ? ['px-2 py-0.5 rounded-md', hoveredCellKey === `${o.id}_offnum` ? diffRedClass : diffGreenClass]
                                : (isDark ? 'text-slate-100 hover:text-[var(--acc)]' : 'text-slate-800 hover:text-[var(--acc)]'),
                              getOfferIdentityMeta(o).isOes ? 'cursor-pointer' : ''
                            ]"
                            :title="o.offer_number"
                          >
                            {{
                              getCurrentFieldDiff(o, 'offer_number') && hoveredCellKey === `${o.id}_offnum`
                                ? getCurrentFieldDiff(o, 'offer_number').before
                                : o.offer_number
                            }}
                          </div>
                          <span
                            v-else
                            class="inline-block px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                            :class="getOfferIdentityMeta(o).badgeClass"
                          >
                            {{ getOfferIdentityMeta(o).label }}
                          </span>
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

                    <!-- 3. Obiekt / Zakres (Stacje QP 1:1 LUB Lokalizacja klienta / Model / Masowa akcja / Inne) -->
                    <template v-else-if="col.id === 'station'">
                      <!-- TRYB NIE-STACYJNY (Lokalizacja klienta / Model / Masowa akcja / Inne) -->
                      <div v-if="!getScopeTypeMeta(o).isStation" class="space-y-1" @click.stop>
                        <div class="flex items-center justify-between gap-1">
                          <span
                            class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider truncate"
                            :class="getScopeTypeMeta(o).badgeClass"
                          >
                            {{ getScopeTypeMeta(o).label }}
                          </span>
                          <button
                            v-if="auth.offerPermissions.canEdit"
                            type="button"
                            @click.stop="openAssignQpModal(o)"
                            class="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-[var(--acc)] cursor-pointer shrink-0"
                            title="Zmień typ zakresu lub przypisz stację QP"
                          >✎</button>
                        </div>

                        <div v-if="getStationPairs(o).length > 0" class="space-y-0.5">
                          <div
                            v-for="(pair, pIdx) in getDisplayedStationPairs(o)"
                            :key="`${o.id}_ns_${pIdx}`"
                            class="text-[11px] leading-snug"
                          >
                            <div v-if="pair.qp" class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'" :title="pair.qp">
                              {{ pair.qp }}
                            </div>
                            <div v-if="pair.location" class="text-[10.5px] text-slate-400 truncate" :title="pair.location">
                              {{ pair.location }}
                            </div>
                          </div>
                        </div>
                        <button
                          v-else-if="auth.offerPermissions.canEdit"
                          type="button"
                          @click.stop="openAssignQpModal(o)"
                          class="text-[10px] font-bold text-[var(--acc)] hover:underline cursor-pointer"
                        >
                          + Uzupełnij szczegóły
                        </button>
                      </div>

                      <!-- TRYB STACYJNY: Wariant A — brak stacji i brak adresu -->
                      <div v-else-if="getStationPairs(o).length === 0" class="space-y-1.5" @click.stop>
                        <span class="block text-[10.5px] italic text-slate-400">Bez obiektu / QP</span>
                        <button
                          v-if="auth.offerPermissions.canEdit"
                          type="button"
                          @click.stop="openAssignQpModal(o)"
                          class="px-2.5 py-1 rounded-lg border border-dashed border-[var(--acc)] bg-[var(--acc-soft)] hover:bg-[var(--acc)] text-[var(--acc)] hover:text-white text-[9.5px] font-black uppercase tracking-wider transition-colors cursor-pointer"
                        >
                          + Ustal obiekt / QP
                        </button>
                      </div>

                      <!-- TRYB STACYJNY: Wariant B — pojedyncza stacja QP -->
                      <div v-else-if="getStationPairs(o).length === 1" class="space-y-1" @click.stop>
                        <div
                          class="flex items-center gap-1.5 flex-wrap relative"
                          @mouseenter="hoveredCellKey = `${o.id}_qp`"
                          @mouseleave="hoveredCellKey = ''"
                        >
                          <span
                            v-if="getStationPairs(o)[0].qp"
                            @click.stop="$emit('copy', getStationPairs(o)[0].qp)"
                            class="px-2 py-0.5 rounded-md font-mono font-black text-[11px] border cursor-pointer transition-colors"
                            :class="getCurrentFieldDiff(o, 'station_qp')
                              ? (hoveredCellKey === `${o.id}_qp` ? diffRedClass : diffGreenClass)
                              : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)] hover:brightness-95'"
                            title="Kliknij, aby skopiować numer QP"
                          >
                            {{
                              getCurrentFieldDiff(o, 'station_qp') && hoveredCellKey === `${o.id}_qp`
                                ? getCurrentFieldDiff(o, 'station_qp').before
                                : getStationPairs(o)[0].qp
                            }}
                          </span>

                          <button
                            v-if="auth.offerPermissions.canEdit && !getStationPairs(o)[0].qp"
                            type="button"
                            @click.stop="openAssignQpModal(o)"
                            class="px-2 py-0.5 rounded-md border border-dashed border-[var(--acc)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[9.5px] font-black uppercase transition-colors cursor-pointer"
                          >
                            + Dopisz QP
                          </button>

                          <button
                            v-else-if="auth.offerPermissions.canEdit"
                            type="button"
                            @click.stop="openAssignQpModal(o)"
                            class="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-[var(--acc)] cursor-pointer"
                            title="Zmień stację lub typ zakresu"
                          >✎</button>
                        </div>

                        <input
                          v-if="auth.offerPermissions.canEdit && !String(o.station_location || '').includes('\n')"
                          type="text"
                          :value="getStationPairs(o)[0].location"
                          @blur="onInlineFieldBlur(o, 'station_location', $event.target.value)"
                          placeholder="+ lokalizacja..."
                          class="w-full px-1.5 py-0.5 -mx-1.5 rounded-md text-[11px] bg-transparent border border-transparent hover:border-slate-400/40 focus:border-[var(--acc)] focus:outline-none transition-all truncate"
                          :class="isDark ? 'text-slate-300 hover:bg-slate-900 focus:bg-[#0b1120]' : 'text-slate-600 hover:bg-white focus:bg-white'"
                          :title="getStationPairs(o)[0].location"
                        />
                        <div v-else-if="getStationPairs(o)[0].location" class="text-[11px] text-slate-400 leading-snug line-clamp-2" :title="getStationPairs(o)[0].location">
                          {{ getStationPairs(o)[0].location }}
                        </div>
                      </div>

                      <!-- TRYB STACYJNY: Wariant C — wiele stacji QP sparowanych 1:1 bez rozjeżdżania adresów -->
                      <div v-else class="space-y-1" @click.stop>
                        <div
                          v-for="(pair, pIdx) in getDisplayedStationPairs(o)"
                          :key="`${o.id}_st_${pIdx}`"
                          class="px-2 py-1 rounded-lg border text-[10.5px] leading-tight"
                          :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'"
                        >
                          <div class="flex items-center justify-between gap-1">
                            <span
                              v-if="pair.qp"
                              @click.stop="$emit('copy', pair.qp)"
                              class="font-mono font-black text-[var(--acc)] cursor-pointer hover:underline truncate"
                            >
                              {{ pair.qp }}
                            </span>
                            <span v-else class="text-[9.5px] italic text-amber-500 font-bold">Brak QP</span>
                            <span v-if="pair.model && pair.model !== '-'" class="text-[9px] font-bold text-slate-400 truncate max-w-[78px]">
                              {{ pair.model }}
                            </span>
                          </div>
                          <div v-if="pair.location" class="text-[10px] text-slate-400 truncate mt-0.5" :title="pair.location">
                            {{ pair.location }}
                          </div>
                        </div>

                        <div class="flex items-center justify-between gap-1 pt-0.5">
                          <button
                            v-if="getStationPairs(o).length > 2"
                            type="button"
                            @click.stop="toggleExpandOfferStations(o.id)"
                            class="text-[9.5px] font-black uppercase tracking-wider text-[var(--acc)] hover:underline cursor-pointer"
                          >
                            {{ isStationsExpanded(o.id) ? '▲ Zwiń' : `+ jeszcze ${getStationPairs(o).length - 2} stacji` }}
                          </button>
                          <button
                            v-if="auth.offerPermissions.canEdit && hasMissingQp(o)"
                            type="button"
                            @click.stop="openAssignQpModal(o)"
                            class="text-[9.5px] font-black uppercase text-amber-500 hover:underline cursor-pointer ml-auto"
                          >
                            + Dopisz QP
                          </button>
                        </div>
                      </div>

                      <span
                        v-if="o.eep_order && o.eep_order !== '-'"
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

                      <div
                        v-if="cleanScopeDisplay(o.description) && cleanScopeDisplay(o.description) !== o.project_name"
                        class="text-[11px] whitespace-pre-line line-clamp-2 leading-relaxed"
                        :class="isDark ? 'text-slate-300' : 'text-slate-600'"
                        :title="cleanScopeDisplay(o.description)"
                      >
                        {{ cleanScopeDisplay(o.description) }}
                      </div>
                      <div v-else-if="!o.project_name" class="text-[11px] italic text-slate-400">
                        Brak opisu zakresu prac...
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
                      <div v-if="o.ticket_ids" class="flex flex-wrap items-center gap-1 mb-1.5">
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
                        <button
                          v-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                          type="button"
                          @click.stop="openLinkTicketModal(o)"
                          class="w-6 h-[22px] rounded-md border flex items-center justify-center text-slate-400 hover:text-[var(--acc)] hover:border-[var(--acc)] transition-colors cursor-pointer"
                          :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                          title="Podepnij kolejne lub odepnij zgłoszenie / akcję GT"
                        >
                          <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                        </button>
                      </div>
                      <div
                        v-else-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                        class="flex items-center gap-1 mb-1.5"
                      >
                        <button
                          type="button"
                          :disabled="sendingTicketOfferId === o.id"
                          @click.stop="$emit('send-to-tickets', o)"
                          class="flex-1 min-w-0 px-2 py-1 rounded-lg border border-sky-400/50 bg-sky-500/15 hover:bg-sky-600 hover:text-white text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 truncate"
                          :class="isDark ? 'text-sky-300' : 'text-sky-800'"
                          title="Przekaż ofertę do realizacji — utworzy zlecenie (lub Akcję Grupową GT-XXX dla wielu stacji)"
                        >
                          {{ sendingTicketOfferId === o.id ? 'Tworzenie...' : '+ Zlecenie' }}
                        </button>
                        <button
                          type="button"
                          @click.stop="openLinkTicketModal(o)"
                          class="px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider transition-colors cursor-pointer shrink-0 hover:border-[var(--acc)] hover:text-[var(--acc)]"
                          :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
                          title="Podepnij już istniejące zgłoszenie / zlecenie / akcję GT do tej oferty"
                        >
                          🔗
                        </button>
                      </div>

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

                    <!-- 6. Etapy (1 / 2 / 3 — zwięzłe etykiety bez ucinania) -->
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
                          <option class="bg-slate-900 text-white" value="PRZYGOTOWANIE">1. Do wyceny</option>
                          <option class="bg-slate-900 text-white" value="OCZEKUJE NA AKCEPTACJE">1. Wysłana</option>
                          <option class="bg-slate-900 text-white" value="ZAAKCEPTOWANA">1. Akceptacja</option>
                          <option class="bg-slate-900 text-white" value="ANULOWANE">1. Anulowana</option>
                        </select>

                        <select
                          :value="o.status_exec"
                          :disabled="!auth.offerPermissions.canEdit"
                          @change="store.updateOfferField(o.id, 'status_exec', $event.target.value)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          :style="getStagePillStyle(o.status_exec, 'EXEC')"
                        >
                          <option class="bg-slate-900 text-white" value="OCZEKUJE">2. Oczekuje</option>
                          <option class="bg-slate-900 text-white" value="OCZEKUJE NA CZĘŚCI">2. Części</option>
                          <option class="bg-slate-900 text-white" value="W TOKU">2. W toku</option>
                          <option class="bg-slate-900 text-white" value="ZREALIZOWANO">2. Wykonano</option>
                          <option class="bg-slate-900 text-white" value="ANULOWANE">2. Anulowane</option>
                        </select>

                        <select
                          :value="o.status_billing"
                          :disabled="!auth.offerPermissions.canManageBilling"
                          @change="store.updateOfferField(o.id, 'status_billing', $event.target.value)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          :style="getStagePillStyle(o.status_billing, 'BILL')"
                        >
                          <option class="bg-slate-900 text-white" value="NIEROZLICZONE">3. Do rozlicz.</option>
                          <option class="bg-slate-900 text-white" value="PRZEKAZANE DO FV">3. Do faktury</option>
                          <option class="bg-slate-900 text-white" value="ROZLICZONE">3. Rozliczone</option>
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
                          @click="openPdfUrlSafe(o.pdf_url, $event)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black transition-colors truncate"
                          :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/35' : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'"
                          :title="`Dodana oferta PDF: ${getOfferPdfDisplayName(o)}`"
                        >
                          📄 {{ getOfferPdfDisplayName(o) }}
                        </a>
                        <button
                          v-else-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                          type="button"
                          @click.stop="triggerRowOfferPdfUpload(o)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase transition-colors cursor-pointer truncate"
                          :class="isDark ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'"
                          title="Wgraj gotowy plik PDF oferty z dysku (0 ms)"
                        >
                          + Dodaj ofertę
                        </button>
                        <button
                          type="button"
                          @click="$emit('open-case-folder', o)"
                          class="w-full px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-black transition-colors cursor-pointer truncate border border-slate-700"
                          title="Otwórz Teczkę Oferty (wrzucony tam PDF zostanie odczytany jako Oferta)"
                        >
                          Teczka
                        </button>
                      </div>
                    </template>

                    <!-- 9. Scalone Dokumenty i Akcje (z nazwą wgranego PDF i przyciskiem + Dodaj ofertę) -->
                    <template v-else-if="col.id === 'actions'">
                      <div class="flex flex-col gap-1" @click.stop>
                        <button
                          v-if="auth.offerPermissions.canEdit"
                          type="button"
                          @click="emitOpenOffer(o, false, null)"
                          class="w-full px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                          :class="o.pdf_url || o.snapshot
                            ? (isDark ? 'bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-500/35' : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-300')
                            : 'bg-[var(--acc)] hover:brightness-95 text-white shadow-xs'"
                        >
                          {{ o.pdf_url || o.snapshot ? 'Edytuj wycenę' : 'Kreator PDF' }}
                        </button>

                        <!-- PRZYCISK DODANEGO PLIKU OFERTY (Z NAZWĄ PLIKU) LUB "+ DODAJ OFERTĘ" -->
                        <a
                          v-if="!isDocsColVisible && o.pdf_url"
                          :href="o.pdf_url"
                          target="_blank"
                          rel="noopener noreferrer"
                          @click="openPdfUrlSafe(o.pdf_url, $event)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black flex items-center justify-between gap-1 transition-colors min-w-0"
                          :class="isDark ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/35' : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'"
                          :title="`Dodana oferta PDF: ${getOfferPdfDisplayName(o)} (kliknij, aby otworzyć)`"
                        >
                          <span class="truncate">📄 {{ getOfferPdfDisplayName(o) }}</span>
                          <span class="shrink-0 opacity-75">↗</span>
                        </a>
                        <button
                          v-else-if="!isDocsColVisible && !o.pdf_url && auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                          type="button"
                          @click.stop="triggerRowOfferPdfUpload(o)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                          :class="isDark ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300'"
                          title="Wgraj gotowy plik PDF oferty z dysku (0 ms) lub upuść plik PDF na wiersz"
                        >
                          <span>+ Dodaj ofertę</span>
                        </button>

                        <!-- DEDYKOWANY PRZYCISK PODPINANIA SZKICU DO ISTNIEJĄCEJ OFERTY OES -->
                        <button
                          v-if="auth.offerPermissions.canEdit && canAttachToExistingOes(o)"
                          type="button"
                          @click="$emit('open-merge', o)"
                          class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                          :class="isDark
                            ? 'border-violet-500/45 bg-violet-500/15 hover:bg-violet-500 hover:text-white text-violet-300'
                            : 'border-violet-300 bg-violet-50 hover:bg-violet-600 hover:text-white text-violet-800'"
                          title="Podepnij ten szkic / zlecenie pod istniejącą ofertę z numerem OES"
                        >
                          <span>Podepnij do OES</span>
                        </button>

                        <div class="flex items-center gap-1">
                          <button
                            v-if="!isDocsColVisible"
                            type="button"
                            @click="$emit('open-case-folder', o)"
                            class="flex-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[9.5px] font-black transition-colors cursor-pointer border border-slate-700"
                            title="Otwórz Teczkę Oferty na Dysku Google (wrzucony tam PDF zostanie odczytany jako Oferta)"
                          >
                            Teczka
                          </button>
                          <button
                            v-if="auth.offerPermissions.canEdit"
                            type="button"
                            @click="emitOpenOffer(o, true, null)"
                            class="flex-1 px-2 py-1 rounded-lg border text-[9.5px] font-bold transition-colors cursor-pointer whitespace-nowrap hover:border-[var(--acc)] hover:text-[var(--acc)]"
                            :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
                            title="Utwórz nową ofertę na bazie tej pozycji"
                          >
                            Kopiuj
                          </button>
                          <button
                            v-if="auth.offerPermissions.canEdit"
                            type="button"
                            @click.stop="$emit('delete-offer', o)"
                            class="w-7 h-[25px] rounded-lg border flex items-center justify-center shrink-0 text-rose-500 hover:bg-rose-600 hover:text-white hover:border-rose-600 transition-colors cursor-pointer"
                            :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
                            title="Usuń ofertę wraz z historią"
                          >
                            <svg class="w-3.5 h-3.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                          </button>
                        </div>
                      </div>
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

    <!-- SZYBKIE PRZYPISANIE STACJI QP LUB TYPU ZAKRESU OFERTY (BOTTOM SHEET NA MOBILE) -->
    <Teleport to="body">
      <div
        v-if="showAssignQpModal"
        :style="accentCssVars"
        @click.self="showAssignQpModal = false"
        class="fixed inset-0 z-[36300] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <div
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-lg overflow-hidden flex flex-col max-h-[88dvh]"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        >
          <div
            class="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-100 bg-slate-50/80'"
          >
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-black uppercase tracking-wider truncate">Obiekt lub zakres oferty</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                {{ assignTargetOffer?.offer_number && assignTargetOffer?.offer_number !== '-' ? assignTargetOffer.offer_number : (assignTargetOffer?.client_name || 'Szkic oferty') }}
              </p>
            </div>
            <button
              type="button"
              @click="showAssignQpModal = false"
              class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
              :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'"
            >✕</button>
          </div>

          <form @submit.prevent="submitAssignQp" class="p-5 space-y-4 overflow-y-auto offers-list-scrollbar">
            <!-- Wybór czego dotyczy oferta -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Czego dotyczy oferta?</label>
              <div class="flex flex-wrap gap-1.5">
                <button
                  v-for="sc in store.OFFER_SCOPE_TYPES"
                  :key="sc.id"
                  type="button"
                  @click="assignQpForm.scopeType = sc.id"
                  class="px-2.5 py-1.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
                  :class="assignQpForm.scopeType === sc.id
                    ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
                    : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-slate-600' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white')"
                >
                  {{ sc.label }}
                </button>
              </div>
            </div>

            <datalist id="quickScopeModelsList">
              <option v-for="mName in chargerModelSuggestions" :key="mName" :value="mName" />
            </datalist>

            <!-- Pole główne dopasowane do wybranego trybu -->
            <div class="relative">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                {{ activeAssignScopeConfig.col1Label }} *
              </label>
              <input
                v-model="assignQpForm.qp"
                @input="onAssignQpInput"
                :list="assignQpForm.scopeType === 'MODEL' ? 'quickScopeModelsList' : undefined"
                type="text"
                required
                :placeholder="assignScopePlaceholder"
                class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="[
                  assignQpForm.scopeType === 'STATION' ? 'font-mono font-black' : '',
                  isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'
                ]"
              />

              <div
                v-if="assignQpForm.scopeType === 'STATION' && assignQpSuggestions.length > 0"
                class="mt-1.5 rounded-2xl border max-h-40 overflow-y-auto offers-list-scrollbar divide-y"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 divide-slate-800' : 'bg-slate-50 border-slate-200 divide-slate-200/70'"
              >
                <button
                  v-for="cand in assignQpSuggestions"
                  :key="cand.id || cand.qp"
                  type="button"
                  @click="pickAssignStation(cand)"
                  class="w-full px-3 py-2 text-left hover:bg-[var(--acc-soft)] transition-colors cursor-pointer flex items-center justify-between gap-2"
                >
                  <div class="min-w-0">
                    <div class="text-xs font-mono font-black text-[var(--acc)]">{{ cand.qp }}</div>
                    <div class="text-[10.5px] font-semibold text-slate-400 truncate">
                      {{ [cand.clientName, cand.location].filter(Boolean).join(' • ') }}
                    </div>
                  </div>
                  <span v-if="cand.model && cand.model !== '-'" class="text-[9.5px] font-bold text-slate-400 shrink-0">{{ cand.model }}</span>
                </button>
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                {{ activeAssignScopeConfig.col2Label }} (opcjonalnie)
              </label>
              <input
                v-model="assignQpForm.location"
                type="text"
                :placeholder="assignQpForm.scopeType === 'STATION' ? 'Uzupełnia się z bazy stacji...' : 'Adres, region lub dodatkowe szczegóły...'"
                class="w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <div
              class="pt-2 flex items-center justify-end gap-2"
              style="padding-bottom: max(0.25rem, env(safe-area-inset-bottom, 0px));"
            >
              <button
                type="button"
                @click="showAssignQpModal = false"
                class="h-10 px-4 rounded-xl border text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
              >
                Anuluj
              </button>
              <button
                type="submit"
                :disabled="!assignQpForm.qp.trim()"
                class="h-10 px-5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-45"
              >
                Zapisz zakres
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- MODAL PODPINANIA / ODPINANIA ISTNIEJĄCYCH ZGŁOSZEŃ / ZLECEŃ / AKCJI GT DO OFERTY -->
    <Teleport to="body">
      <div
        v-if="showLinkTicketModal"
        :style="accentCssVars"
        @click.self="showLinkTicketModal = false"
        class="fixed inset-0 z-[36320] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <div
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[88dvh] flex flex-col overflow-hidden"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        >
          <div
            class="px-5 py-3.5 border-b flex items-center justify-between gap-3 shrink-0"
            :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'"
          >
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-black uppercase tracking-wider truncate">
                Powiązanie Zgłoszeń z Ofertą
                <span class="font-mono text-[var(--acc)]">
                  {{ linkTargetOffer?.offer_number && linkTargetOffer.offer_number !== '-' ? linkTargetOffer.offer_number : 'Szkic' }}
                </span>
              </h3>
              <p class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">
                {{ [linkTargetOffer?.client_name, linkTargetOffer?.station_qp ? String(linkTargetOffer.station_qp).replace(/\n+/g, ', ') : ''].filter(Boolean).join(' • ') }}
              </p>
            </div>
            <button
              type="button"
              @click="showLinkTicketModal = false"
              class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
              :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'"
            >✕</button>
          </div>

          <div class="p-4 sm:p-5 overflow-y-auto offers-list-scrollbar space-y-4 flex-1 min-h-0">
            <!-- Aktualnie przypisane zgłoszenia -->
            <div v-if="splitTokens(linkTargetOffer?.ticket_ids).length > 0" class="space-y-1.5">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Aktualnie przypisane ({{ splitTokens(linkTargetOffer?.ticket_ids).length }})
              </div>
              <div class="flex flex-wrap gap-1.5">
                <div
                  v-for="tok in splitTokens(linkTargetOffer?.ticket_ids)"
                  :key="'ol_lnk_' + tok"
                  class="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-mono font-black"
                  :class="isDark ? 'bg-sky-500/15 border-sky-500/35 text-sky-200' : 'bg-sky-50 border-sky-200 text-sky-900'"
                >
                  <span>#{{ tok }}</span>
                  <button
                    type="button"
                    @click="handleUnlinkTicketFromOffer(tok)"
                    class="px-1.5 py-0.2 rounded bg-rose-500/15 hover:bg-rose-600 text-rose-500 hover:text-white text-[9.5px] font-sans font-black uppercase cursor-pointer transition-colors"
                  >
                    Odepnij
                  </button>
                </div>
              </div>
            </div>

            <!-- Wyszukiwanie i podpinanie istniejących zgłoszeń / zleceń / akcji GT -->
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <label class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Wybierz istniejące zgłoszenie / zlecenie / akcję GT
                </label>
                <button
                  type="button"
                  @click="showLinkTicketModal = false; $emit('send-to-tickets', linkTargetOffer)"
                  class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)] hover:underline cursor-pointer"
                >
                  + Lub utwórz nowe z oferty
                </button>
              </div>

              <div class="flex items-center gap-2">
                <input
                  v-model="linkTicketSearchQuery"
                  type="search"
                  placeholder="Szukaj po #ID, QP-XXX-001, GT-001, kliencie lub tytule..."
                  class="flex-1 h-9 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-800'"
                />
                <button
                  v-if="canManualLinkTypedCode"
                  type="button"
                  @click="handleLinkTicketCandidate({ code: linkTicketSearchQuery.trim().replace(/^#/, ''), module: 'ekoen' })"
                  class="h-9 px-3 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
                >
                  Podepnij #{{ linkTicketSearchQuery.trim().replace(/^#/, '') }}
                </button>
              </div>

              <div
                class="max-h-64 overflow-y-auto offers-list-scrollbar divide-y rounded-xl border"
                :class="isDark ? 'border-slate-800 divide-slate-800 bg-[#0b1120]/60' : 'border-slate-200 divide-slate-100 bg-slate-50/50'"
              >
                <div v-if="candidateTicketsForOffer.length === 0" class="p-6 text-center text-xs font-bold text-slate-400">
                  Brak pasujących zgłoszeń do podpięcia. Możesz wpisać numer ręcznie powyżej.
                </div>

                <div
                  v-for="cand in candidateTicketsForOffer"
                  :key="'t_cand_' + cand.code"
                  class="px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors"
                  :class="isDark ? 'hover:bg-slate-800/70' : 'hover:bg-white'"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-xs font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-900'">#{{ cand.code }}</span>
                      <span v-if="cand.isGt" class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        AKCJA GT
                      </span>
                      <span v-if="cand.matchesQp" class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                        Zgodna stacja
                      </span>
                      <span v-else-if="cand.matchesClient" class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-sky-500/15 text-sky-500 border border-sky-500/30">
                        Ten sam klient
                      </span>
                      <span v-if="cand.qp" class="text-[10.5px] font-mono font-bold text-[var(--acc)]">{{ cand.qp }}</span>
                    </div>
                    <div class="text-[10.5px] text-slate-400 truncate mt-0.5">
                      {{ [cand.clientName, cand.title || cand.location].filter(Boolean).join(' • ') }}
                    </div>
                  </div>

                  <button
                    type="button"
                    @click="handleLinkTicketCandidate(cand)"
                    class="px-3 py-1.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-all"
                  >
                    Podepnij
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>

    <input
      ref="rowOfferPdfInput"
      type="file"
      accept=".pdf,application/pdf"
      class="hidden"
      @change="handleRowOfferPdfSelected"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useOffersStore } from '../../stores/useOffersStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useGroupTicketsStore } from '../../stores/useGroupTicketsStore'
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
  'editing-state-change', 'notify'
])

const store = useOffersStore()
const auth = useAuthStore()
const ticketsStore = useTicketsStore()
const gtStore = useGroupTicketsStore()
const {
  isDark,
  accentCssVars,
  ensureReferenceData,
  chargerModelSuggestions,
  findStationByQp,
  suggestStations,
  suggestTickets,
  unifiedTickets
} = useModalIntelligence()

const showLinkTicketModal = ref(false)
const linkTargetOffer = ref(null)
const linkTicketSearchQuery = ref('')

const openLinkTicketModal = (offer) => {
  ensureReferenceData()
  ticketsStore.ensureAllTicketPoolsLoaded?.()
  if (!gtStore.hasLoaded) gtStore.fetchGroupTickets(true)
  linkTargetOffer.value = offer
  linkTicketSearchQuery.value = ''
  showLinkTicketModal.value = true
}

const isExternalAxonTicketItem = (itemOrCode) => {
  if (itemOrCode && typeof itemOrCode === 'object') {
    const mod = String(itemOrCode.module || itemOrCode.source || itemOrCode.sourceType || '').toLowerCase()
    if (mod === 'axon') return true
    if (itemOrCode.raw && !itemOrCode.raw.ekoen_code && !itemOrCode.raw.ticket_number && !itemOrCode.raw.gt_id) return true
    const c = String(itemOrCode.code || '').replace(/^#/, '').trim()
    return /^(?:\d+|AC-\d{4}-\d+)$/i.test(c)
  }
  const clean = String(itemOrCode || '').replace(/^#/, '').trim()
  return /^(?:\d+|AC-\d{4}-\d+)$/i.test(clean)
}

const canManualLinkTypedCode = computed(() => {
  const clean = linkTicketSearchQuery.value.trim().replace(/^#/, '')
  if (clean.length < 3 || /\s/.test(clean) || isExternalAxonTicketItem(clean)) return false
  const already = splitTokens(linkTargetOffer.value?.ticket_ids).map(s => s.toLowerCase())
  return !already.includes(clean.toLowerCase())
})

const candidateTicketsForOffer = computed(() => {
  if (!showLinkTicketModal.value || !linkTargetOffer.value) return []
  const off = linkTargetOffer.value
  const alreadySet = new Set(splitTokens(off.ticket_ids).map(t => t.toLowerCase()))
  const qRaw = linkTicketSearchQuery.value.trim()
  const qLow = qRaw.replace(/^#/, '').toLowerCase()

  const offQps = getStationPairs(off).map(p => String(p.qp || '').toLowerCase()).filter(Boolean)
  const offClientLow = String(off.client_name || '').trim().toLowerCase()

  const poolMap = new Map()
  const pushCand = (item) => {
    const code = String(item?.code || '').replace(/^#/, '').trim()
    if (!code || (!item?.isGt && isExternalAxonTicketItem(item))) return
    if (alreadySet.has(code.toLowerCase()) || poolMap.has(code.toLowerCase())) return
    const itemQpLow = String(item.qp || '').toLowerCase()
    const itemClientLow = String(item.clientName || '').trim().toLowerCase()
    const matchesQp = Boolean(itemQpLow && offQps.some(oq => itemQpLow.includes(oq) || oq.includes(itemQpLow)))
    const matchesClient = Boolean(offClientLow && offClientLow !== 'ekoen' && itemClientLow && itemClientLow === offClientLow)
    if (qLow) {
      const hay = `${code} ${item.qp || ''} ${item.clientName || ''} ${item.title || ''} ${item.location || ''}`.toLowerCase()
      if (!hay.includes(qLow)) return
    }
    poolMap.set(code.toLowerCase(), { ...item, code, matchesQp, matchesClient })
  }

  ;(gtStore.groups || []).forEach(g => {
    if (!g?.gt_number) return
    const gtQps = (g.items || []).map(i => i.station_qp).filter(Boolean).slice(0, 4).join(', ')
    pushCand({
      code: g.gt_number,
      isGt: true,
      module: 'gt',
      qp: gtQps || `${(g.items || []).length} stacji`,
      clientName: g.client_name || '',
      title: g.title || '',
      location: ''
    })
  })

  ;(suggestTickets(qRaw, offQps[0] || '', 25) || []).forEach(tk => pushCand(tk))
  ;(unifiedTickets.value?.list || []).slice(0, 80).forEach(tk => pushCand(tk))

  return Array.from(poolMap.values())
    .sort((a, b) => {
      if (a.matchesQp !== b.matchesQp) return a.matchesQp ? -1 : 1
      if (a.matchesClient !== b.matchesClient) return a.matchesClient ? -1 : 1
      return String(b.code).localeCompare(String(a.code), 'pl', { numeric: true })
    })
    .slice(0, 35)
})

const handleLinkTicketCandidate = async (cand) => {
  if (!linkTargetOffer.value || !cand?.code) return
  await store.linkTicketToOffer({
    offerId: linkTargetOffer.value.id,
    ticketCode: cand.code,
    ticketModule: cand.isGt ? 'gt' : (cand.module || 'ekoen'),
    mode: 'LINK',
    stationQp: !cand.isGt ? (cand.qp || '') : '',
    stationLocation: cand.location || ''
  })
  linkTicketSearchQuery.value = ''
  emit('notify', `Podpięto #${cand.code} do oferty!`)
}

const handleUnlinkTicketFromOffer = async (tok) => {
  if (!linkTargetOffer.value || !tok) return
  await store.linkTicketToOffer({
    offerId: linkTargetOffer.value.id,
    ticketCode: tok,
    mode: 'UNLINK'
  })
  emit('notify', `Odpięto #${tok} od oferty.`)
}

const isDocsColVisible = computed(() =>
  (props.visibleColumns || []).some(c => c.id === 'docs')
)

// Każdy szkic lub pozycja bez nadanego numeru OES może zostać podpięta pod istniejącą ofertę OES
const canAttachToExistingOes = (o) =>
  Boolean(o && !store.hasOfficialOesNumber(o) && o.status_offer !== 'ANULOWANE')

const getScopeTypeMeta = (o) => {
  const typeId = store.resolveOfferScopeType(o)
  if (typeId === 'CLIENT_LOCATION') {
    return {
      id: typeId,
      isStation: false,
      label: 'Lokalizacja klienta',
      badgeClass: isDark.value ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'
    }
  }
  if (typeId === 'MODEL') {
    return {
      id: typeId,
      isStation: false,
      label: 'Model / Sprzęt',
      badgeClass: isDark.value ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35' : 'bg-indigo-50 text-indigo-700 border-indigo-200'
    }
  }
  if (typeId === 'BULK_ACTION') {
    return {
      id: typeId,
      isStation: false,
      label: 'Masowa akcja',
      badgeClass: isDark.value ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'
    }
  }
  if (typeId === 'OTHER') {
    return {
      id: typeId,
      isStation: false,
      label: 'Inne / Części',
      badgeClass: isDark.value ? 'bg-amber-500/15 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'
    }
  }
  return { id: 'STATION', isStation: true, label: 'Stacje QP', badgeClass: '' }
}

const stationPairsByOfferMap = computed(() => {
  const map = new Map()
  ;(props.groupedOfferRows || []).forEach(group => {
    ;(group.items || []).forEach(o => {
      const isSt = store.resolveOfferScopeType(o) === 'STATION'
      map.set(o.id, store.extractOfferStationsPairs(o, isSt ? findStationByQp : null))
    })
  })
  return map
})

const getStationPairs = (o) => stationPairsByOfferMap.value.get(o.id) || []
const hasMissingQp = (o) => {
  if (!getScopeTypeMeta(o).isStation) return false
  const pairs = getStationPairs(o)
  return pairs.length === 0 || pairs.some(p => !p.qp)
}

const expandedStationsIds = ref(new Set())
const isStationsExpanded = (offerId) => expandedStationsIds.value.has(String(offerId))
const toggleExpandOfferStations = (offerId) => {
  const key = String(offerId)
  const next = new Set(expandedStationsIds.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedStationsIds.value = next
}
const getDisplayedStationPairs = (o) => {
  const all = getStationPairs(o)
  return (all.length > 2 && !isStationsExpanded(o.id)) ? all.slice(0, 2) : all
}

const rowOfferPdfInput = ref(null)
const pdfUploadTargetOffer = ref(null)
const dragOverOfferId = ref('')

const getOfferPdfDisplayName = (o) => {
  const raw = String(o?.pdf_name || '').replace(/^\[[^\]]+\]\s*/, '').trim()
  if (raw) return raw
  if (o?.offer_number && o.offer_number !== '-') {
    return `${String(o.offer_number).replace(/[\/\\?%*:|"<>]+/g, '_')}.pdf`
  }
  return 'Oferta.pdf'
}

const openPdfUrlSafe = (url, event) => {
  const raw = String(url || '').trim()
  if (!raw.startsWith('data:')) return
  if (event) event.preventDefault()
  try {
    const parts = raw.split(',')
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'application/pdf'
    const bin = atob(parts[1] || '')
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }))
    window.open(blobUrl, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
  } catch (_) {}
}

const triggerRowOfferPdfUpload = (offer) => {
  if (!offer) return
  pdfUploadTargetOffer.value = offer
  if (rowOfferPdfInput.value) {
    rowOfferPdfInput.value.value = ''
    rowOfferPdfInput.value.click()
  }
}

const handleRowOfferPdfSelected = async (e) => {
  const file = e.target?.files?.[0]
  if (e.target) e.target.value = ''
  if (!file || !pdfUploadTargetOffer.value) return

  const res = await store.attachOfferPdfFromFile({
    file,
    offerId: pdfUploadTargetOffer.value.id
  })
  if (res?.success) {
    emit('notify', `Dodano ofertę (${file.name}) — zapis w Teczce w tle!`)
  } else {
    emit('notify', res?.error || 'Błąd wgrywania oferty PDF.')
  }
}

const readDroppedFileDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = (ev) => resolve(String(ev.target?.result || ''))
    r.onerror = (err) => reject(err)
    r.readAsDataURL(file)
  })

const handleOfferRowFileDrop = async (e, offer) => {
  dragOverOfferId.value = ''
  if (!offer || !auth.offerPermissions.canEdit) return
  const files = Array.from(e.dataTransfer?.files || []).filter(Boolean)
  if (files.length === 0) return

  for (const f of files) {
    const isPdf = String(f.type || '').toLowerCase().includes('pdf') || /\.pdf$/i.test(f.name)
    if (isPdf) {
      await store.attachOfferPdfFromFile({ file: f, offerId: offer.id })
      emit('notify', `Dodano ofertę PDF (${f.name}) — zapis w tle!`)
    } else {
      const dataUrl = await readDroppedFileDataUrl(f)
      await store.uploadFileToOfferFolder({
        offerId: offer.id,
        categoryTag: '[AUTO]',
        fileName: f.name,
        mimeType: f.type || 'application/octet-stream',
        base64Data: dataUrl
      })
      emit('notify', `Dodano załącznik (${f.name}) do Teczki Oferty!`)
    }
  }
}

const getOfferIdentityMeta = (o) => {
  if (store.hasOfficialOesNumber(o)) {
    return { isOes: true, isDraft: false, label: o.offer_number, badgeClass: '' }
  }
  if (o?.pdf_url || o?.pdf_name) {
    return {
      isOes: false,
      isDraft: false,
      label: 'DODANO OFERTĘ PDF',
      badgeClass: isDark.value
        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
        : 'bg-emerald-50 text-emerald-800 border-emerald-300'
    }
  }
  if (store.isOfferDraft(o)) {
    return {
      isOes: false,
      isDraft: true,
      label: 'SZKIC DO WYCENY',
      badgeClass: isDark.value
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
        : 'bg-amber-50 text-amber-800 border-amber-300'
    }
  }
  return {
    isOes: false,
    isDraft: false,
    label: 'ZLECENIE (bez OES)',
    badgeClass: isDark.value
      ? 'bg-sky-500/15 text-sky-300 border-sky-500/35'
      : 'bg-sky-50 text-sky-800 border-sky-200'
  }
}

const cleanScopeDisplay = (rawText) => {
  if (!rawText) return ''
  return String(rawText)
    .replace(/Diagnoza:\s*---\s*WIZYTA\s+[IVX0-9]+\s*---\s*/gi, 'Diagnoza: ')
    .replace(/---\s*WIZYTA\s+[IVX0-9]+[^-]*---\s*/gi, '')
    .trim()
}

// Modal szybkiego ustalenia stacji QP lub typu zakresu oferty
const showAssignQpModal = ref(false)
const assignTargetOffer = ref(null)
const assignQpForm = ref({ scopeType: 'STATION', qp: '', location: '', model: '' })

const activeAssignScopeConfig = computed(() =>
  (store.OFFER_SCOPE_TYPES || []).find(s => s.id === assignQpForm.value.scopeType) || {
    id: 'STATION',
    col1Label: 'Numer stacji QP',
    col2Label: 'Lokalizacja stacji'
  }
)

const assignScopePlaceholder = computed(() => {
  const t = assignQpForm.value.scopeType
  if (t === 'CLIENT_LOCATION') return 'np. Gruczno / Zajezdnia MPK / Magazyn klienta...'
  if (t === 'MODEL') return 'np. Axon Easy 180 / Mobilka / Moduł SPM1B...'
  if (t === 'BULK_ACTION') return 'np. Etap I — 4 stacje / Przegląd sieci...'
  if (t === 'OTHER') return 'np. Części zamienne / Wysyłka kurierska...'
  return 'Wpisz np. QP-20536...'
})

const openAssignQpModal = (offer) => {
  ensureReferenceData()
  assignTargetOffer.value = offer
  const detectedType = store.resolveOfferScopeType(offer)
  const firstPair = getStationPairs(offer)[0] || {}
  assignQpForm.value = {
    scopeType: detectedType,
    qp: firstPair.qp || '',
    location: firstPair.location || '',
    model: firstPair.model || ''
  }
  showAssignQpModal.value = true
}

const assignQpSuggestions = computed(() => {
  if (!showAssignQpModal.value || assignQpForm.value.scopeType !== 'STATION') return []
  return suggestStations(assignQpForm.value.qp, assignTargetOffer.value?.client_name || '', 6)
})

const onAssignQpInput = () => {
  if (assignQpForm.value.scopeType !== 'STATION') return
  const hit = findStationByQp(assignQpForm.value.qp)
  if (hit) {
    if (!assignQpForm.value.location && hit.location) assignQpForm.value.location = hit.location
    if (hit.model && hit.model !== '-') assignQpForm.value.model = hit.model
  }
}

const pickAssignStation = (cand) => {
  assignQpForm.value = {
    scopeType: 'STATION',
    qp: cand.qp,
    location: cand.location || assignQpForm.value.location,
    model: cand.model || '-'
  }
}

const submitAssignQp = async () => {
  if (!assignTargetOffer.value || !assignQpForm.value.qp.trim()) return
  const target = assignTargetOffer.value
  const scType = assignQpForm.value.scopeType
  const rawQpTrim = assignQpForm.value.qp.trim()
  const primaryTxt = scType === 'STATION'
    ? (/^\d{3,6}$/.test(rawQpTrim) ? `QP-${rawQpTrim}` : rawQpTrim.toUpperCase())
    : rawQpTrim
  const locTxt = assignQpForm.value.location.trim()
  showAssignQpModal.value = false

  if (scType === 'STATION') {
    const res = await store.assignStationToOffer(target.id, {
      qp: primaryTxt,
      location: locTxt,
      model: assignQpForm.value.model
    })
    if (res?.success) emit('notify', `Przypisano stację ${primaryTxt} do oferty!`)
    return
  }

  if (target.snapshot && typeof target.snapshot === 'object') {
    const nextSnap = {
      ...JSON.parse(JSON.stringify(target.snapshot)),
      scopeType: scType,
      stations: [{ qp: primaryTxt, location: locTxt || '-', model: assignQpForm.value.model || '-' }]
    }
    const res = await store.saveOffer({
      ...target,
      scope_type: scType,
      scopeType: scType,
      station_qp: primaryTxt,
      station_location: locTxt,
      snapshot: nextSnap,
      snapshot_json: JSON.stringify(nextSnap),
      saveAsDraft: !store.hasOfficialOesNumber(target),
      assignNewNumber: false
    })
    if (res?.success) emit('notify', 'Zaktualizowano zakres oferty!')
    return
  }

  target.scope_type = scType
  await store.updateOfferField(target.id, 'scope_type', scType)
  await store.updateOfferField(target.id, 'station_qp', primaryTxt)
  await store.updateOfferField(target.id, 'station_location', locTxt)
  emit('notify', 'Zaktualizowano zakres oferty!')
}

const handleListMobileBack = (e) => {
  if (showAssignQpModal.value && !e.defaultPrevented) {
    e.preventDefault()
    showAssignQpModal.value = false
  }
}

onMounted(() => window.addEventListener('ekoen:mobile-back', handleListMobileBack))
onUnmounted(() => window.removeEventListener('ekoen:mobile-back', handleListMobileBack))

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
  if (store.isOfferDraft(o)) return 'border-l-4 !border-l-amber-500'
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