<template>
  <div class="bg-white border border-slate-200/80 rounded-2xl shadow-sm relative z-10 w-full min-w-0 max-xl:overflow-x-auto pb-6 offers-list-scrollbar">

    <!-- ========================================================== -->
    <!-- TRYB 1: REJESTR OFERT I ARCHIWUM                           -->
    <!-- ========================================================== -->
    <template v-if="mode !== 'catalog'">
      <table class="w-full min-w-[1060px] border-collapse table-fixed text-left select-none relative z-10">
        <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 sticky top-0 z-[90] shadow-2xs">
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
              class="py-3.5 px-3 border-r border-slate-100 last:border-r-0 transition-colors"
              :class="[
                col.sortable ? 'cursor-pointer hover:bg-slate-100' : '',
                col.align === 'center' ? 'text-center' : (col.align === 'right' ? 'text-right' : '')
              ]"
            >
              <div class="flex items-center gap-1 min-w-0 pointer-events-none" :class="col.align === 'center' ? 'justify-center' : (col.align === 'right' ? 'justify-end' : 'justify-between')">
                <span class="truncate">{{ col.label }}</span>
                <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                  <path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>
          </tr>
        </thead>

        <tbody class="divide-y divide-slate-100 text-xs bg-white">
          <tr v-if="totalOffersCount === 0">
            <td :colspan="visibleColumns.length" class="p-12 text-center text-slate-400 font-bold bg-white">
              Brak ofert spełniających wybrane kryteria.
            </td>
          </tr>

          <template v-else v-for="group in groupedOfferRows" :key="group.key">
            <!-- Nagłówek grupy klienta -->
            <tr v-if="groupByClient" class="bg-slate-100/90 border-t-2 border-slate-200">
              <td :colspan="visibleColumns.length" class="py-2.5 px-4">
                <div class="flex items-center justify-between flex-wrap gap-2">
                  <div class="flex items-center gap-2.5 flex-wrap">
                    <span class="font-black text-slate-800 text-sm">{{ group.clientName }}</span>
                    <span class="px-2 py-0.5 rounded-full bg-slate-800 text-white text-[10px] font-black">{{ group.items.length }} zlec.</span>
                    <span class="font-black text-[#58b347] font-mono text-xs">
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

            <!-- Wiersze ofert -->
            <tr
              v-for="o in group.items"
              :key="o.id"
              :class="[
                getRowHighlightClass(o),
                highlightedOfferId === o.id ? 'ring-2 ring-inset ring-[#58b347] bg-[#f0f7f1]' : ''
              ]"
              class="transition-colors hover:bg-slate-50/80 align-top"
            >
              <td
                v-for="col in visibleColumns"
                :key="col.id"
                class="py-3 px-3 border-r border-slate-50 last:border-r-0 min-w-0"
                :class="col.align === 'center' ? 'text-center' : (col.align === 'right' ? 'text-right' : '')"
              >
                <!-- 1. Oferta / Data + dyskretna flaga "Wymaga uwagi" -->
                <template v-if="col.id === 'offer_number'">
                  <div class="flex items-start justify-between gap-1.5">
                    <div
                      @click="o.offer_number && o.offer_number !== '-' ? $emit('copy', o.offer_number) : null"
                      class="font-black font-mono text-slate-800 truncate leading-snug min-w-0 flex-1"
                      :class="o.offer_number && o.offer_number !== '-' ? 'cursor-pointer hover:text-[#58b347]' : ''"
                      :title="o.offer_number && o.offer_number !== '-' ? `${o.offer_number} (kliknij, aby skopiować)` : ''"
                    >
                      {{ o.offer_number && o.offer_number !== '-' ? o.offer_number : 'SZKIC (bez nr OES)' }}
                    </div>

                    <button
                      type="button"
                      :disabled="!auth.offerPermissions.canEdit"
                      @click.stop="store.toggleFlag(o.id)"
                      class="w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all cursor-pointer disabled:cursor-default"
                      :class="o.is_flagged ? 'bg-rose-100 text-rose-600' : 'text-slate-300 hover:text-rose-500 hover:bg-rose-50'"
                      :title="o.is_flagged ? 'Zdejmij flagę uwagi' : 'Oznacz jako wymagające uwagi'"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
                    </button>
                  </div>
                  <div class="text-[11px] font-bold mt-1" :class="o.offer_date ? 'text-slate-500' : 'text-amber-600'">
                    {{ o.offer_date || 'Czeka na wycenę' }}
                  </div>
                  <div v-if="o.requested_by || o.author" class="text-[10px] text-slate-400 font-semibold mt-0.5 truncate">
                    {{ o.requested_by ? `Zgł.: ${o.requested_by}` : o.author }}
                  </div>
                </template>

                <!-- 3. Klient -->
                <template v-else-if="col.id === 'client'">
                  <input
                    v-if="auth.offerPermissions.canEdit"
                    type="text"
                    :value="o.client_name"
                    @blur="onInlineFieldBlur(o, 'client_name', $event.target.value)"
                    placeholder="Wpisz klienta..."
                    class="w-full px-1.5 py-0.5 -mx-1.5 rounded-md font-extrabold text-slate-800 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none transition-all truncate"
                    :title="o.client_name"
                  />
                  <div v-else class="font-extrabold text-slate-800 leading-snug truncate" :title="o.client_name">{{ o.client_name || 'Brak klienta' }}</div>
                  <div v-if="o.client_nip" class="text-[10px] font-mono text-slate-500 mt-0.5 truncate">NIP: {{ o.client_nip }}</div>
                  <div v-if="o.client_contact" class="text-[10px] text-slate-500 mt-0.5 line-clamp-2" :title="o.client_contact">{{ o.client_contact }}</div>
                </template>

                <!-- 4. Stacje QP / Lokalizacja -->
                <template v-else-if="col.id === 'station'">
                  <input
                    v-if="auth.offerPermissions.canEdit && !String(o.station_qp || '').includes('\n')"
                    type="text"
                    :value="o.station_qp"
                    @blur="onInlineFieldBlur(o, 'station_qp', $event.target.value)"
                    placeholder="QP-..."
                    class="w-full px-1.5 py-0.5 -mx-1.5 rounded-md font-black font-mono text-[#58b347] bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none transition-all truncate"
                  />
                  <div v-else class="font-black font-mono text-[#58b347] whitespace-pre-line leading-snug">
                    {{ o.station_qp || '-' }}
                  </div>

                  <input
                    v-if="auth.offerPermissions.canEdit && !String(o.station_location || '').includes('\n')"
                    type="text"
                    :value="o.station_location"
                    @blur="onInlineFieldBlur(o, 'station_location', $event.target.value)"
                    placeholder="Lokalizacja..."
                    class="w-full px-1.5 py-0.5 -mx-1.5 mt-0.5 rounded-md text-[11px] text-slate-500 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none transition-all truncate"
                    :title="o.station_location"
                  />
                  <div v-else-if="o.station_location" class="text-[11px] text-slate-500 whitespace-pre-line mt-0.5 leading-snug">
                    {{ o.station_location }}
                  </div>

                  <span v-if="o.eep_order" class="inline-block mt-1 px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[9.5px] font-mono font-bold text-slate-600 truncate max-w-full">
                    EEP/AC: {{ o.eep_order }}
                  </span>
                </template>

                <!-- 5. Zakres prac / Notatki -->
                <template v-else-if="col.id === 'scope'">
                  <div v-if="isMergedDraft(o)" class="mb-1">
                    <span class="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[9.5px] font-black uppercase tracking-wider">
                      Scalono do OES
                    </span>
                  </div>
                  <div v-if="o.project_name" class="font-extrabold text-slate-800 leading-snug mb-0.5 line-clamp-2" :title="o.project_name">
                    {{ o.project_name }}
                  </div>
                  <div class="text-[11px] text-slate-600 whitespace-pre-line line-clamp-3 leading-relaxed" :title="o.description">
                    {{ o.description || 'Brak opisu zakresu prac...' }}
                  </div>
                  <div class="mt-1.5">
                    <input
                      v-if="auth.offerPermissions.canEdit"
                      type="text"
                      :value="o.internal_notes"
                      @blur="onInlineNoteBlur(o, $event.target.value)"
                      placeholder="+ notatka wewnętrzna..."
                      class="w-full px-2 py-1 rounded-lg text-[11px] font-bold bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none transition-all truncate"
                      :class="o.internal_notes ? 'text-rose-600' : 'text-slate-400'"
                    />
                    <div v-else-if="o.internal_notes" class="text-[11px] font-bold text-rose-600">
                      {{ o.internal_notes }}
                    </div>
                  </div>
                </template>

                <!-- 6. Zgłoszenia / Grafik / Raporty -->
                <template v-else-if="col.id === 'relations'">
                  <div v-if="o.ticket_ids" class="flex flex-wrap gap-1 mb-1.5">
                    <span
                      v-for="tid in splitTokens(o.ticket_ids)"
                      :key="tid"
                      @click="$emit('copy', tid)"
                      class="px-2 py-0.5 rounded-md text-slate-700 border text-[10px] font-black font-mono cursor-pointer hover:brightness-95"
                      style="background-color: rgba(14, 165, 233, 0.18); border-color: rgba(14, 165, 233, 0.48);"
                      title="Kliknij, aby skopiować ID zlecenia"
                    >
                      #{{ tid }}
                    </span>
                  </div>
                  <button
                    v-else-if="auth.offerPermissions.canEdit && o.status_offer !== 'ANULOWANE'"
                    type="button"
                    :disabled="sendingTicketOfferId === o.id"
                    @click="$emit('send-to-tickets', o)"
                    class="w-full mb-1.5 px-2 py-1 rounded-lg border border-sky-300 bg-sky-50/70 hover:bg-sky-600 text-slate-700 hover:text-white text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50 truncate"
                    title="Utwórz zgłoszenie EE_XXX w Zgłoszeniach i Backlogu Harmonogramu"
                  >
                    {{ sendingTicketOfferId === o.id ? 'Tworzenie EE...' : '+ Do realizacji (EE)' }}
                  </button>

                  <div v-if="o.scheduledVisits && o.scheduledVisits.length > 0" class="flex flex-col gap-1">
                    <div
                      v-for="v in o.scheduledVisits.slice(0, 3)"
                      :key="v.id"
                      class="px-2 py-1 rounded-lg border text-slate-700 text-[10px] font-bold leading-tight truncate"
                      style="background-color: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45);"
                      :title="`${formatShortDate(v.start_time)} • ${v.title || 'Wizyta'}`"
                    >
                      {{ formatShortDate(v.start_time) }} • {{ v.title || 'Wizyta' }}
                    </div>
                  </div>
                  <div v-else class="px-2 py-1 rounded-lg border border-dashed border-slate-200 text-slate-400 text-[10px] font-bold text-center truncate">
                    Brak wizyty w grafiku
                  </div>

                  <div v-if="o.visitReports && o.visitReports.length > 0" class="flex flex-wrap gap-1 mt-1.5">
                    <a
                      v-for="rep in o.visitReports"
                      :key="rep.url"
                      :href="rep.url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-slate-700 text-[9.5px] font-black transition-colors hover:brightness-95"
                      style="background-color: rgba(20, 184, 166, 0.20); border-color: rgba(20, 184, 166, 0.50);"
                      title="Otwórz raport serwisowy"
                    >
                      <span>Raport #{{ rep.label }}</span>
                    </a>
                  </div>
                  <div
                    v-else-if="o.status_exec === 'ZREALIZOWANO' && o.status_offer !== 'ANULOWANE'"
                    class="mt-1.5 inline-block px-2 py-0.5 rounded-md border text-slate-700 text-[9.5px] font-black uppercase"
                    style="background-color: rgba(239, 68, 68, 0.22); border-color: rgba(239, 68, 68, 0.55);"
                  >
                    Brak raportu!
                  </div>

                  <div
                    v-if="o.settlementText"
                    class="mt-1.5 px-2 py-0.5 rounded-md border text-slate-700 text-[9.5px] font-extrabold leading-tight truncate"
                    style="background-color: rgba(16, 185, 129, 0.20); border-color: rgba(16, 185, 129, 0.50);"
                  >
                    ✓ {{ o.settlementText }}
                  </div>
                </template>

                <!-- 7. Etapy (1 / 2 / 3) -->
                <template v-else-if="col.id === 'stages'">
                  <div class="flex flex-col gap-1">
                    <select
                      :value="o.status_offer"
                      :disabled="!auth.offerPermissions.canEdit"
                      @change="onStatusOfferChange(o, $event.target.value)"
                      class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide text-slate-700 cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                      :style="getStagePillStyle(o.status_offer, 'OFFER')"
                    >
                      <option value="PRZYGOTOWANIE">1. PRZYGOTOWANIE</option>
                      <option value="OCZEKUJE NA AKCEPTACJE">1. WYSŁANA</option>
                      <option value="ZAAKCEPTOWANA">1. ZAAKCEPTOWANA</option>
                      <option value="ANULOWANE">1. ANULOWANE</option>
                    </select>

                    <select
                      :value="o.status_exec"
                      :disabled="!auth.offerPermissions.canEdit"
                      @change="store.updateOfferField(o.id, 'status_exec', $event.target.value)"
                      class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide text-slate-700 cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                      :style="getStagePillStyle(o.status_exec, 'EXEC')"
                    >
                      <option value="OCZEKUJE">2. OCZEKUJE</option>
                      <option value="OCZEKUJE NA CZĘŚCI">2. CZEKA NA CZĘŚCI</option>
                      <option value="W TOKU">2. W TOKU</option>
                      <option value="ZREALIZOWANO">2. ZREALIZOWANO</option>
                      <option value="ANULOWANE">2. ANULOWANE</option>
                    </select>

                    <select
                      :value="o.status_billing"
                      :disabled="!auth.offerPermissions.canManageBilling"
                      @change="store.updateOfferField(o.id, 'status_billing', $event.target.value)"
                      class="w-full px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wide text-slate-700 cursor-pointer disabled:opacity-70 disabled:cursor-default focus:outline-none"
                      :style="getStagePillStyle(o.status_billing, 'BILL')"
                    >
                      <option value="NIEROZLICZONE">3. NIEROZLICZONE</option>
                      <option value="PRZEKAZANE DO FV">3. DO FAKTURY</option>
                      <option value="ROZLICZONE">3. ROZLICZONE</option>
                    </select>
                  </div>
                </template>

                <!-- 8. Kwota netto + FV zbiorcza -->
                <template v-else-if="col.id === 'amount'">
                  <input
                    v-if="editingAmountId === o.id"
                    type="number"
                    step="0.01"
                    v-model="editingAmountVal"
                    @blur="commitInlineAmount(o)"
                    @keydown.enter.prevent="commitInlineAmount(o)"
                    @keydown.esc="editingAmountId = ''"
                    class="w-full h-7 px-2 rounded-lg border border-[#58b347] bg-white text-right font-mono font-black text-xs text-slate-800 focus:outline-none"
                  />
                  <div
                    v-else
                    @click="startInlineAmount(o)"
                    class="font-black font-mono text-sm text-slate-800 whitespace-nowrap truncate"
                    :class="auth.offerPermissions.canEdit ? 'cursor-pointer hover:text-[#58b347]' : ''"
                    :title="auth.offerPermissions.canEdit ? 'Kliknij, aby szybko zmienić kwotę netto' : ''"
                  >
                    {{ formatMoney(o.total_netto) }}
                  </div>

                  <button
                    type="button"
                    :disabled="!auth.offerPermissions.canManageBilling"
                    @click="store.toggleCollective(o.id)"
                    class="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9.5px] font-black border transition-all cursor-pointer disabled:cursor-default whitespace-nowrap"
                    :class="o.is_collective
                      ? 'text-slate-700'
                      : 'bg-slate-50 text-slate-400 border-dashed border-slate-200 hover:border-violet-300 hover:text-violet-600'"
                    :style="o.is_collective ? 'background-color: rgba(139, 92, 246, 0.22); border-color: rgba(139, 92, 246, 0.55);' : ''"
                  >
                    {{ o.is_collective ? 'FV zbiorcza' : '+ FV zbiorcza' }}
                  </button>
                </template>

                <!-- 9. Dokumenty -->
                <template v-else-if="col.id === 'docs'">
                  <div class="flex flex-col gap-1 items-center">
                    <a
                      v-if="o.pdf_url"
                      :href="o.pdf_url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="w-full px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-black transition-colors truncate"
                    >
                      PDF Oferty
                    </a>
                    <button
                      type="button"
                      @click="$emit('open-case-folder', o)"
                      class="w-full px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-black transition-colors cursor-pointer truncate"
                      title="Podgląd plików i wgrywanie raportów / zdjęć na Dysk Google"
                    >
                      Teczka
                    </button>
                  </div>
                </template>

                <!-- 10. Akcje -->
                <template v-else-if="col.id === 'actions'">
                  <div v-if="auth.offerPermissions.canEdit" class="flex flex-col gap-1">
                    <button
                      type="button"
                      @click="$emit('open-creator', { offer: o, isCopy: false })"
                      class="w-full px-2 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                      :class="o.pdf_url || o.snapshot
                        ? 'bg-sky-50 hover:bg-sky-100 text-slate-700 border border-sky-300'
                        : 'bg-[#58b347] hover:bg-[#499b3a] text-white shadow-xs'"
                    >
                      {{ o.pdf_url || o.snapshot ? 'Edytuj' : 'Wycena PDF' }}
                    </button>

                    <button
                      type="button"
                      @click="$emit('open-creator', { offer: o, isCopy: true })"
                      class="w-full px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-[10px] font-bold transition-colors cursor-pointer truncate"
                    >
                      Kopiuj nową
                    </button>

                    <button
                      v-if="(!o.offer_number || o.offer_number === '-') && o.status_offer !== 'ANULOWANE'"
                      type="button"
                      @click="$emit('open-merge', o)"
                      class="w-full px-2 py-1 rounded-lg border border-violet-300 bg-violet-50/80 hover:bg-violet-100 text-slate-700 text-[10px] font-extrabold transition-colors cursor-pointer truncate"
                      title="Włącz tę prośbę / szkic do istniejącej oferty OES"
                    >
                      Włącz do OES
                    </button>
                  </div>
                  <span v-else class="text-[10px] font-bold text-slate-400">Podgląd</span>
                </template>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </template>

    <!-- ========================================================== -->
    <!-- TRYB 2: CENNIK OFERTOWY ORAZ INDEKSY MAGAZYNOWE sys_parts  -->
    <!-- ========================================================== -->
    <template v-else>
      <table v-if="catalogSourceTab === 'OFFER_CATALOG'" class="w-full border-collapse table-fixed text-left">
        <thead class="sticky top-0 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 z-[90]">
          <tr>
            <th class="py-3.5 px-4 w-28">Typ</th>
            <th class="py-3.5 px-4 w-44">Kod / Indeks</th>
            <th class="py-3.5 px-4">Nazwa usługi / części</th>
            <th class="py-3.5 px-4 w-40 text-right">Cena jedn. netto</th>
            <th v-if="auth.offerPermissions.canEditCatalog" class="py-3.5 px-4 w-24 text-center">Akcje</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-xs bg-white">
          <tr v-if="filteredCatalog.length === 0">
            <td :colspan="auth.offerPermissions.canEditCatalog ? 5 : 4" class="p-12 text-center font-bold text-slate-400">
              Brak pozycji cennika spełniających kryteria wyszukiwania.
            </td>
          </tr>
          <tr v-for="item in filteredCatalog" :key="item.id" class="hover:bg-slate-50">
            <td class="py-2.5 px-4">
              <span
                class="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase border text-slate-700"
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
                class="w-full px-2 py-1 rounded-lg font-mono font-bold text-slate-600 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none"
              />
              <span v-else class="font-mono font-bold text-slate-500">{{ item.code || '-' }}</span>
            </td>
            <td class="py-2.5 px-4">
              <input
                v-if="auth.offerPermissions.canEditCatalog"
                type="text"
                :value="item.name"
                @blur="$emit('update-catalog-row', { item, patch: { name: $event.target.value } })"
                class="w-full px-2 py-1 rounded-lg font-bold text-slate-800 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none"
              />
              <span v-else class="font-bold text-slate-800">{{ item.name }}</span>
            </td>
            <td class="py-2.5 px-4 text-right">
              <input
                v-if="auth.offerPermissions.canEditCatalog"
                type="number"
                step="0.01"
                :value="item.unit_price_pln"
                @blur="$emit('update-catalog-row', { item, patch: { unit_price_pln: parseFloat($event.target.value) || 0 } })"
                class="w-32 px-2 py-1 rounded-lg text-right font-mono font-black text-slate-800 bg-transparent hover:bg-white focus:bg-white border border-transparent hover:border-slate-200 focus:border-[#58b347] focus:outline-none"
              />
              <span v-else class="font-mono font-black text-slate-800">{{ formatMoney(item.unit_price_pln) }}</span>
            </td>
            <td v-if="auth.offerPermissions.canEditCatalog" class="py-2.5 px-4 text-center">
              <button
                type="button"
                @click="$emit('delete-catalog-item', item)"
                class="px-2.5 py-1 rounded-lg text-[10px] font-black text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 cursor-pointer transition-colors"
              >
                Usuń
              </button>
            </td>
          </tr>
        </tbody>
      </table>

      <table v-else class="w-full border-collapse table-fixed text-left">
        <thead class="sticky top-0 bg-slate-50 border-b border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-400 z-[90]">
          <tr>
            <th class="py-3.5 px-4 w-44">Indeks SKU (sys_parts)</th>
            <th class="py-3.5 px-4 w-40">Kategoria</th>
            <th class="py-3.5 px-4">Nazwa części</th>
            <th class="py-3.5 px-4 w-36 text-right">Cena z magazynu</th>
            <th v-if="auth.offerPermissions.canEditCatalog" class="py-3.5 px-4 w-36 text-center">Cennik handlowy</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-xs bg-white">
          <tr v-if="filteredWarehouseParts.length === 0">
            <td :colspan="auth.offerPermissions.canEditCatalog ? 5 : 4" class="p-12 text-center font-bold text-slate-400">
              Brak części magazynowych pasujących do wyszukiwania.
            </td>
          </tr>
          <tr v-for="wp in filteredWarehouseParts" :key="wp.id" class="hover:bg-slate-50">
            <td class="py-2.5 px-4 font-mono font-black text-sky-700 truncate">
              <span @click="$emit('copy', wp.code)" class="cursor-pointer hover:text-[#58b347]">{{ wp.code || '-' }}</span>
            </td>
            <td class="py-2.5 px-4 text-slate-500 font-bold truncate">{{ wp.category || '-' }}</td>
            <td class="py-2.5 px-4 font-bold text-slate-800 truncate" :title="wp.name">{{ wp.name }}</td>
            <td class="py-2.5 px-4 text-right font-mono font-black text-slate-700">{{ formatMoney(wp.unit_price_pln) }}</td>
            <td v-if="auth.offerPermissions.canEditCatalog" class="py-2.5 px-4 text-center">
              <button
                type="button"
                @click="$emit('copy-warehouse-part', wp)"
                class="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-slate-700 border border-sky-300 text-[10px] font-black cursor-pointer transition-colors"
              >
                + Do cennika
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </template>

  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useOffersStore } from '../../stores/useOffersStore'
import { useAuthStore } from '../../stores/useAuthStore'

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
  'mark-group-collective', 'send-to-tickets',
  'open-creator', 'open-merge', 'open-case-folder',
  'update-catalog-row', 'delete-catalog-item', 'copy-warehouse-part',
  'editing-state-change'
])

const store = useOffersStore()
const auth = useAuthStore()

const editingAmountId = ref('')
const editingAmountVal = ref(0)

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

const splitTokens = (raw) => String(raw || '').split(/[,;\s]+/).map(s => s.trim()).filter(Boolean)

const isMergedDraft = (offer) => String(offer?.internal_notes || '').toLowerCase().includes('włączono do oferty')

const getRowHighlightClass = (o) => {
  if (o.is_flagged) return 'bg-rose-50/55'
  if (o.status_offer === 'ANULOWANE' || o.status_exec === 'ANULOWANE') return 'bg-slate-100/70 opacity-65'
  if (o.status_billing === 'ROZLICZONE' || o.status_billing === 'PRZEKAZANE DO FV') return 'bg-emerald-50/35'
  if (o.status_offer === 'PRZYGOTOWANIE' || !o.offer_number || o.offer_number === '-') return 'bg-amber-50/35'
  return 'bg-white'
}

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
    return 'background-color: rgba(139, 92, 246, 0.20); border-color: rgba(139, 92, 246, 0.55);'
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
.offers-list-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>