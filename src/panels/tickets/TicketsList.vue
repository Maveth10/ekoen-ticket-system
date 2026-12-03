<template>
  <!-- SKELETON LOADER (Tylko przy absolutnie pustej bazie na start — cichy sync w tle nie mruga) -->
  <div v-if="isLoading && (!tickets || tickets.length === 0)" class="px-6 pt-6 pb-8 flex-1 flex flex-col gap-3 w-full">
    <SkeletonCard v-for="n in 6" :key="n" />
  </div>

  <!-- RESPONSYWNA LISTA ZGŁOSZEŃ (KARTY MOBILNE <1024px + TABELA DESKTOPOWA >=1024px) -->
  <div v-else class="px-4 sm:px-6 lg:px-8 pt-2 pb-16 flex-1 flex flex-col relative shrink-0 min-h-0 w-full">

    <!-- WIDOK MOBILNY I TABLETOWY (< 1024px) -->
    <div class="lg:hidden flex flex-col gap-3">
      <div v-if="tickets.length === 0" class="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs font-bold text-slate-400">
        Brak zgłoszeń pasujących do wybranych filtrów.
      </div>

      <div
        v-for="(t, idx) in tickets"
        :key="'mob_' + t.id"
        class="border rounded-2xl p-4 shadow-2xs space-y-3 transition-colors"
        :class="isDark
          ? (idx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700')
          : (idx % 2 === 0 ? 'bg-white border-slate-200/90' : 'bg-slate-200/75 border-slate-300/85')"
      >
        <!-- Górny pasek karty: QP + Kod + Linki EOS / AC -->
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                @click="$emit('open-analytics', t.qp_id || t.station_id)"
                class="text-sm font-black font-mono text-[#58b347] hover:underline cursor-pointer"
              >
                {{ getShortQp(t.qp_id || t.station_id) }}
              </button>
              <span
                @click="$emit('copy', getTicketIdDisplay(t, idx))"
                class="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10.5px] font-mono font-black text-slate-700 cursor-pointer"
              >
                #{{ getTicketIdDisplay(t, idx) }}
              </span>
              <span class="text-[10px] font-extrabold uppercase text-sky-600">
                {{ t.category || t.priority || 'SERWIS' }}
              </span>
            </div>
            <div class="text-xs font-extrabold text-slate-800 mt-1 truncate">
              {{ t.client || 'EKOEN' }}
              <span v-if="t.city" class="font-semibold text-slate-400"> • {{ t.city }}</span>
            </div>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <a
              v-if="getEosUrl(t)"
              :href="getEosUrl(t)"
              target="_blank"
              rel="noopener noreferrer"
              class="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[9.5px] font-black text-slate-600"
            >EOS ↗</a>
            <a
              v-if="getAxonUrl(t)"
              :href="getAxonUrl(t)"
              target="_blank"
              rel="noopener noreferrer"
              class="px-2 py-1 rounded-lg border border-slate-200 bg-slate-50 text-[9.5px] font-black text-slate-600"
            >AC ↗</a>
          </div>
        </div>

        <!-- Tytuł i skrót opisu -->
        <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
          <div v-if="t.title || t.subject" class="font-black text-slate-800 mb-0.5">{{ t.title || t.subject }}</div>
          <div class="text-[11px] text-slate-600 line-clamp-3 whitespace-pre-line">{{ t.description || '-' }}</div>
        </div>

        <!-- Zużyte części / Diagnoza (widoczne w 0 ms) -->
        <div
          v-if="getCombinedPartsText(t) || t.raw_diagnoza"
          @click="$emit('open-storage-op', t)"
          class="p-2.5 rounded-xl border border-[#58b347]/30 bg-[#f0f7f1] text-[11px] space-y-1 cursor-pointer"
        >
          <div v-if="getCombinedPartsText(t)" class="font-bold text-slate-800 whitespace-pre-line">
            <span class="text-[9.5px] font-black uppercase text-[#58b347] mr-1">Części:</span>{{ getCombinedPartsText(t) }}
          </div>
          <div v-if="t.raw_diagnoza" class="text-slate-600 line-clamp-2">
            <span class="text-[9.5px] font-black uppercase text-slate-500 mr-1">Diagnoza:</span>{{ t.raw_diagnoza }}
          </div>
        </div>

        <!-- Szybka zmiana Technika i Statusu (natywne pod dotyk) -->
        <div class="grid grid-cols-2 gap-2">
          <select
            :value="getTechDisplayName(t.technician_id)"
            @change="$emit('change-tech', t, $event.target.value)"
            class="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-800 outline-none"
          >
            <option value="">-- Brak technika --</option>
            <option v-for="tech in availableScheduleTechs" :key="tech.id || tech.name || tech" :value="tech.name || tech">
              {{ tech.name || tech }}
            </option>
          </select>

          <select
            :value="rowStatus(t).isAuto ? rowStatus(t).effectiveStatus : rowStatus(t).operationalStatus"
            @change="$emit('change-status', t, $event.target.value)"
            class="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 text-[11px] font-extrabold text-slate-800 outline-none"
          >
            <option v-if="rowStatus(t).isAuto" :value="rowStatus(t).effectiveStatus" disabled>
              {{ rowStatus(t).effectiveStatus }} (Auto)
            </option>
            <option value="Oczekuje na części">Oczekuje na części</option>
            <option value="Oczekuje na realizację">Oczekuje na realizację</option>
            <option value="Wykonano">Wykonano</option>
          </select>
        </div>

        <!-- Dolny pasek akcji mobilnych -->
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 border-t border-slate-100 items-center">
          <button
            type="button"
            @click="$emit('open-diagnose', t.id || t.ticket_code || t.ticket_number)"
            class="h-8 px-2.5 rounded-xl border border-slate-200 bg-white text-[10px] font-black uppercase tracking-wider text-slate-700 cursor-pointer"
          >
            Diagnoza / Części
          </button>

          <button
            type="button"
            @click="$emit('open-schedule-modal', t)"
            class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider truncate cursor-pointer"
            :class="getTicketScheduleEvent(t) ? 'border-sky-200 bg-sky-50 text-sky-700' : 'border-slate-200 bg-white text-slate-600'"
          >
            {{ getTicketScheduleEvent(t) ? `Grafik: ${formatScheduleDate(getTicketScheduleEvent(t).start_time)}` : '+ Zaplanuj' }}
          </button>

          <div class="flex items-center gap-1">
            <a
              v-if="rowReport(t, idx).hasExistingReport"
              :href="rowReport(t, idx).url"
              target="_blank"
              rel="noopener noreferrer"
              class="flex-1 h-8 px-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px] font-black uppercase flex items-center justify-center truncate"
            >
              {{ rowReport(t, idx).label }} ↗
            </a>
            <button
              type="button"
              @click="openReportGenerator(t, idx)"
              class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase cursor-pointer"
              :class="rowReport(t, idx).hasExistingReport ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'flex-1 border-slate-200 bg-white text-slate-700'"
            >
              {{ rowReport(t, idx).hasExistingReport ? '+' : '+ Raport PDF' }}
            </button>
            <button
              type="button"
              @click="$emit('open-attachments', t)"
              class="h-8 w-8 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 cursor-pointer"
              title="Teczka Sprawy"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            </button>
          </div>

          <TicketOfferAction
            :ticket="t"
            :module="resolveRowModule(t)"
            :displayCode="getTicketIdDisplay(t, idx)"
            fullWidth
            @open-offer-editor="$emit('open-offer-editor', $event)"
            @jump-to-offer="$emit('jump-to-offer', $event)"
          />

          <div class="col-span-2 sm:col-span-1 flex items-center gap-1">
            <button
              type="button"
              @click="openRowSettlement(t, idx)"
              class="flex-1 min-w-0 h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-between gap-1 cursor-pointer transition-colors"
              :class="rowSettlement(t).badgeClass"
              :title="rowSettlement(t).title"
            >
              <span class="truncate">{{ rowSettlement(t).label }}</span>
              <span>{{ rowSettlement(t).hasSettlement ? '✎' : '+' }}</span>
            </button>
            <button
              type="button"
              @click="jumpToRowBilling(t, idx)"
              class="h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              :class="rowSettlement(t).jumpBtnClass"
              title="Otwórz w module Rozliczenia i Biling"
            >
              <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- WIDOK DESKTOPOWY TABELI (>= 1024px) -->
    <div
      class="hidden lg:block border rounded-2xl shadow-sm relative z-10 w-full pb-14 min-h-[320px] transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
    >
      <table class="w-full text-left border-collapse table-fixed select-none relative z-10">
        <thead
          class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[100] shadow-sm transition-colors"
          :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
        >
          <tr>
            <th v-for="(col, idx) in visibleColumns" :key="col.id" 
                :draggable="!col.locked"
                @dragstart="$emit('drag-start', idx)"
                @dragover.prevent
                @drop="$emit('drop-col', idx)"
                :style="col.width === 'auto' ? 'min-width: 190px;' : `width: ${col.width};`" 
                class="py-3.5 px-3 border-r last:border-none first:rounded-tl-2xl last:rounded-tr-2xl cursor-pointer transition-colors"
                :class="isDark ? 'border-slate-800 hover:bg-slate-800/80 hover:text-slate-200' : 'border-slate-200/70 hover:bg-slate-200/60'"
                @click="col.sortable ? $emit('sort', col.id) : null">
              
              <div class="flex items-center justify-between w-full pointer-events-none">
                <div v-if="col.id === 'actions'" class="flex items-center justify-center w-full pointer-events-auto">
                  <div @click.stop="$emit('toggle-select-all')" class="w-1.5 h-5 rounded-full cursor-pointer transition-all" :class="isAllSelected ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-300 hover:bg-slate-400'"></div>
                </div>
                <span v-else class="truncate">{{ col.label }}</span>
                
                <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[#58b347] inline ml-1 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                  <path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>
          </tr>
        </thead>
        <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800 bg-slate-900' : 'divide-slate-200 bg-white'">
          <tr v-if="tickets.length === 0">
            <td :colspan="visibleColumns.length" class="p-8 text-center text-slate-400 font-bold">Brak zgłoszeń pasujących do filtrów.</td>
          </tr>
          
          <tr
            v-for="(t, idx) in tickets"
            :key="t.id"
            class="transition-colors border-b hover:bg-[#eaf5e9]/80"
            :class="[
              isDark ? 'border-slate-800' : 'border-slate-200/90',
              selectedIds.includes(t.id)
                ? 'bg-[#f0f7f1]'
                : (isDark
                  ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85')
                  : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'))
            ]"
          >
            <td
              v-for="col in visibleColumns"
              :key="col.id"
              class="py-3 px-3 border-r last:border-r-0 align-top"
              :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'"
            >
              
              <!-- AKCJE -->
              <div v-if="col.id === 'actions'" class="flex items-center justify-center h-[48px]">
                <div @click.stop="$emit('toggle-select', t.id)" class="w-1.5 h-6 rounded-full cursor-pointer transition-all" :class="selectedIds.includes(t.id) ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-200 group-hover:bg-slate-300'"></div>
              </div>

              <!-- ID I STATUS -->
              <div v-else-if="col.id === 'code'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                <!-- GÓRNA LINIA: ID + POWIĄZANE ZGŁOSZENIE EKOEN (W ZAKŁADCE AXON) -->
                <div class="flex items-center gap-1.5 flex-wrap mb-1.5">
                  <span @click.stop="$emit('copy', getTicketIdDisplay(t, idx))" class="font-black tracking-wider text-[13px] cursor-pointer hover:opacity-70 transition-opacity text-slate-800" title="Kliknij, aby skopiować ID">{{ getTicketIdDisplay(t, idx) }}</span>
                  <span
                    v-if="t.linked_ekoen_id && store.activeModule !== 'ekoen'"
                    @click.stop="$emit('copy', t.linked_ekoen_id)"
                    class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-black tracking-wider uppercase border cursor-pointer transition-colors"
                    :class="isDark
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25'
                      : 'bg-cyan-50 text-cyan-900 border-cyan-300 hover:bg-cyan-100'"
                    :title="`Powiązane zgłoszenie Ekoen: ${t.linked_ekoen_id} (kliknij, aby skopiować)`"
                  >
                    {{ t.linked_ekoen_id }}
                  </span>
                </div>

                <div v-if="store.activeModule !== 'ekoen'" @click.stop="$emit('copy', t.status)" class="text-[10px] font-bold text-slate-500 tracking-wider text-left mb-0.5 uppercase cursor-pointer hover:text-slate-800 transition-colors w-fit" title="Kopiuj status">{{ t.status || 'BRAK STATUSU' }}</div>
                <div @click.stop="$emit('copy', t.category || t.priority)" class="text-[10px] font-bold text-blue-600 tracking-wider text-left uppercase cursor-pointer hover:text-blue-800 transition-colors w-fit" title="Kopiuj kategorię">{{ t.category || t.priority || 'INNE' }}</div>

                <!-- LINK AXON CONNECT (W ZAKŁADCE AXON / HISTORIA) -->
                <a 
                  v-if="getAxonUrl(t)" 
                  :href="getAxonUrl(t)" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  @click.stop
                  class="mt-auto mb-1 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-800 text-slate-600 hover:text-white px-2.5 py-1 rounded-lg border border-slate-200 hover:border-slate-800 transition-all active:scale-95 w-fit group"
                  title="Otwórz zlecenie w Axon Connect"
                >
                  <span class="text-[9px] font-black tracking-[0.14em] uppercase leading-none">AXON</span>
                  <svg class="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                </a>

                <!-- PRZEKAZANIE DO AXON CONNECT (TYLKO W ZAKŁADCE EKOEN) -->
                <div v-else-if="store.activeModule === 'ekoen'" class="mt-auto mb-1 w-full">
                  <!-- STAN 1: Pole do wpisania ID z Axona (po kliknięciu przekaż lub podczas edycji) -->
                  <div v-if="editingAxonLinkId === t.id || (isForwardedToAxon(t) && !t.axon_ticket_id)" class="flex flex-col gap-1 w-full" @click.stop>
                    <div class="flex items-center justify-between">
                      <span class="text-[8px] font-black uppercase tracking-wider text-amber-700">Wpisz ID z Axon</span>
                      <button type="button" @click.stop="cancelAxonForward(t, idx)" class="text-[10px] font-black text-slate-400 hover:text-red-500 leading-none px-1" title="Anuluj przekazanie do Axon">✕</button>
                    </div>
                    <div class="flex items-center gap-1">
                      <input
                        type="text"
                        :value="getDraftAxonId(t)"
                        @input="setDraftAxonId(t.id, $event.target.value)"
                        @keydown.enter.prevent="saveAxonIdForEkoen(t, idx)"
                        placeholder="ID np. 584"
                        class="w-full min-w-0 text-[10px] font-mono font-bold text-slate-900 bg-amber-50/70 border border-amber-300 rounded-lg px-2 py-1 outline-none focus:border-[#58b347] focus:bg-white"
                      />
                      <button
                        type="button"
                        @click.stop="saveAxonIdForEkoen(t, idx)"
                        class="px-2 py-1 rounded-lg bg-[#58b347] hover:bg-[#499b3a] text-white text-[10px] font-black shrink-0 shadow-sm cursor-pointer"
                        title="Zapisz powiązane ID Axon"
                      >
                        ✓
                      </button>
                    </div>
                  </div>

                  <!-- STAN 2: Uzupełnione ID z Axona (link + edycja) -->
                  <div v-else-if="t.axon_ticket_id" class="flex items-center gap-1">
                    <a
                      :href="`https://axon-connect.ekoenergetyka.com.pl/partner/service-jobs/${encodeURIComponent(t.axon_ticket_id)}`"
                      target="_blank"
                      rel="noopener noreferrer"
                      @click.stop
                      class="inline-flex items-center gap-1 bg-slate-50 hover:bg-slate-800 text-slate-800 hover:text-white px-2 py-1 rounded-lg border border-slate-200 hover:border-slate-800 transition-all text-[9px] font-black tracking-wider uppercase truncate"
                      :title="`Otwórz powiązane zlecenie Axon #${t.axon_ticket_id}`"
                    >
                      <span>AC #{{ t.axon_ticket_id }}</span>
                      <svg class="w-2.5 h-2.5 shrink-0 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </a>
                    <button
                      type="button"
                      @click.stop="startEditAxonId(t)"
                      class="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                      title="Zmień lub usuń ID Axon"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                    </button>
                  </div>

                  <!-- STAN 3: Domyślny przycisk przekazania -->
                  <button
                    v-else
                    type="button"
                    @click.stop="initiateAxonForward(t, idx)"
                    class="inline-flex items-center gap-1 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-indigo-300 transition-all active:scale-95 text-[9px] font-black tracking-wider uppercase w-fit cursor-pointer"
                    title="Przekaż zgłoszenie do Axon Connect"
                  >
                    <span>Przekaż do AC</span>
                    <svg class="w-2.5 h-2.5 shrink-0 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  </button>
                </div>
              </div>

              <!-- STACJA -->
              <div v-else-if="col.id === 'station'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                <div @click.stop="$emit('open-analytics', t.qp_id || t.station_id)" class="font-black text-[13px] text-slate-800 cursor-pointer hover:text-[#58b347] transition-colors mb-1.5" :title="`Otwórz analitykę stacji: ${t.qp_id_full || t.station_id || t.qp_id || '-'}`">
                  {{ getShortQp(t.qp_id || t.station_id) }}
                </div>
                <div @click.stop="$emit('copy', t.product || t.manufacturer)" class="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1 cursor-pointer hover:text-blue-600 transition-colors w-fit">{{ t.product || t.manufacturer || 'Brak produktu' }}</div>
                <div @click.stop="$emit('copy', [t.city, t.postcode, t.address].filter(Boolean).join(', '))" class="text-[10px] text-slate-400 whitespace-normal leading-tight line-clamp-2 cursor-pointer hover:text-blue-600 transition-colors w-fit">{{ [t.city, t.postcode, t.address].filter(Boolean).join(', ') || 'Brak adresu' }}</div>

                <!-- LINK EOS -->
                <a 
                  v-if="getEosUrl(t)" 
                  :href="getEosUrl(t)" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  @click.stop
                  class="mt-auto mb-1 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-[#f0f7f1] text-slate-600 hover:text-[#2c6623] px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#58b347]/50 transition-all active:scale-95 w-fit group"
                  title="Otwórz stację w systemie EOS"
                >
                  <span class="text-[10px] font-black tracking-wider leading-none">
                    E<span class="font-mono font-bold text-slate-400">{</span><span class="font-mono font-bold text-[#58b347]">}</span>S
                  </span>
                  <svg class="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                </a>
              </div>

              <!-- KLIENT -->
              <div v-else-if="col.id === 'client_contact'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                <div @click.stop="$emit('copy', t.client)" class="text-[10px] font-bold text-slate-700 uppercase tracking-wider block mb-1 cursor-pointer hover:text-blue-600 transition-colors w-fit">{{ t.client || 'Brak klienta' }}</div>
                <div class="text-[10px] text-slate-500 font-medium mt-1.5 leading-relaxed">
                  <span v-if="t.contact_person" @click.stop="$emit('copy', t.contact_person)" class="block cursor-pointer hover:text-blue-600 w-fit"><span class="font-bold">Osoba:</span> {{ t.contact_person }}</span>
                  <span v-if="t.contact_phone" @click.stop="$emit('copy', t.contact_phone)" class="block cursor-pointer hover:text-blue-600 w-fit"><span class="font-bold">Tel:</span> {{ t.contact_phone }}</span>
                  <span v-if="t.contact_email" @click.stop="$emit('copy', t.contact_email)" class="block cursor-pointer hover:text-blue-600 w-fit"><span class="font-bold">Email:</span> {{ t.contact_email }}</span>
                </div>
              </div>

              <!-- OPIS ZGŁOSZENIA -->
              <div v-else-if="col.id === 'description'" class="h-[148px] overflow-y-auto ticket-custom-scrollbar pr-1 flex flex-col pt-1">
                <div @click.stop="$emit('copy', (t.title || t.subject || '') + '\n' + (t.description || '-'))" class="cursor-pointer hover:text-blue-600 transition-colors">
                  <span v-if="t.title || t.subject" class="block font-black text-[11px] text-slate-800 mb-1.5 uppercase tracking-wider pointer-events-none">{{ t.title || t.subject }}</span>
                  <div class="text-[11px] text-slate-600 font-medium whitespace-pre-wrap break-words leading-relaxed pointer-events-none">{{ t.description || '-' }}</div>
                </div>
              </div>

              <!-- TECHNIK I STATUS WEW. -->
              <div v-else-if="col.id === 'tech_parts'" class="h-[148px] overflow-visible flex flex-col items-start gap-1 relative pt-1">
                <!-- PIGUŁKA TECHNIKA (CZARNY TEKST + WYBÓR Z LISTY) -->
                <div class="relative w-full">
                  <button
                    type="button"
                    @click.stop="toggleTechDrop(t.id)"
                    class="w-full px-2.5 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-center shadow-sm truncate border transition-all cursor-pointer block hover:brightness-95"
                    :style="getTechPillStyle(t.technician_id)"
                    :title="getTechDisplayName(t.technician_id) ? `Technik: ${getTechDisplayName(t.technician_id)} (kliknij, aby zmienić)` : 'Kliknij, aby przypisać technika'"
                  >
                    {{ getTechDisplayName(t.technician_id) || 'Brak technika' }}
                  </button>

                  <div
                    v-if="activeTechDropId === t.id"
                    @click.stop
                    class="absolute top-full left-0 mt-1 w-48 max-h-60 overflow-y-auto ticket-custom-scrollbar bg-white border border-slate-200 rounded-xl shadow-2xl z-[225] flex flex-col animate-fadeIn"
                  >
                    <div
                      @click="selectTechnician(t, '')"
                      class="px-3 py-2 text-[9px] font-black uppercase text-slate-400 hover:bg-slate-50 cursor-pointer border-b border-slate-100 text-center"
                    >
                      Wyczyść technika
                    </div>
                    <div
                      v-for="tech in availableScheduleTechs"
                      :key="tech.id || tech.name || tech"
                      @click="selectTechnician(t, tech.name || tech)"
                      class="px-3 py-2 text-[10px] font-extrabold uppercase text-slate-900 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-none flex items-center gap-2"
                    >
                      <span
                        class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                        :style="{ backgroundColor: tech.zone_color || tech.color || '#cbd5e1' }"
                      ></span>
                      <span class="truncate">{{ tech.name || tech }}</span>
                    </div>
                  </div>
                </div>
                
                <div class="relative w-full mt-1">
                  <button
                    type="button"
                    @click.stop="closeLocalPopovers(); $emit('toggle-drop', t.id)"
                    :class="getStatusColorClass(rowStatus(t).effectiveStatus)"
                    class="border rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-center shadow-sm cursor-pointer transition-colors w-full truncate block"
                    :title="rowStatus(t).reasons.length ? `Wstępnie rozliczone — ${rowStatus(t).reasons.join(' • ')}` : `Status roboczy: ${rowStatus(t).operationalStatus}`"
                  >
                    {{ rowStatus(t).effectiveStatus }}
                  </button>

                  <div v-if="activeDropId === t.id" @click.stop class="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-2xl z-[200] overflow-hidden flex flex-col animate-fadeIn">
                    <!-- Podpowiedź dlaczego zlecenie ma status Wstępnie rozliczone -->
                    <div v-if="rowStatus(t).reasons.length > 0" class="px-2.5 py-2 bg-orange-50/90 border-b border-orange-100 text-[8.5px] font-bold text-orange-800 leading-snug">
                      <div class="font-black uppercase tracking-wider text-orange-600 mb-0.5">Do zamknięcia brakuje:</div>
                      <div v-for="(rsn, rIdx) in rowStatus(t).reasons" :key="rIdx">• {{ rsn }}</div>
                    </div>

                    <div
                      @click="$emit('change-status', t, 'Oczekuje na części')"
                      class="px-2.5 py-2.5 text-[9px] font-black uppercase text-purple-600 hover:bg-purple-50 cursor-pointer text-center border-b border-slate-100 flex items-center justify-center gap-1"
                    >
                      <span v-if="rowStatus(t).operationalStatus === 'Oczekuje na części'">✓</span>
                      <span>Oczekuje na części</span>
                    </div>

                    <div
                      @click="$emit('change-status', t, 'Oczekuje na realizację')"
                      class="px-2.5 py-2.5 text-[9px] font-black uppercase text-blue-600 hover:bg-blue-50 cursor-pointer text-center border-b border-slate-100 flex items-center justify-center gap-1"
                    >
                      <span v-if="rowStatus(t).operationalStatus === 'Oczekuje na realizację'">✓</span>
                      <span>Oczekuje na realizację</span>
                    </div>

                    <div
                      @click="$emit('change-status', t, 'Wykonano')"
                      class="px-2.5 py-2.5 text-[9px] font-black uppercase text-[#58b347] hover:bg-[#eaf5e9] cursor-pointer text-center flex items-center justify-center gap-1"
                    >
                      <span v-if="rowStatus(t).operationalStatus === 'Wykonano'">✓</span>
                      <span>Wykonano</span>
                    </div>

                    <!-- Opcja awaryjnego cofnięcia do "Nowe" wyłącznie dla Koordynatora / Admina -->
                    <div
                      v-if="canManageAttention && rowStatus(t).operationalStatus !== 'Nowe'"
                      @click="$emit('change-status', t, 'Nowe')"
                      class="px-2 py-2 text-[8.5px] font-black uppercase text-slate-400 hover:bg-slate-50 cursor-pointer text-center border-t border-slate-100"
                    >
                      ↺ Cofnij do: Nowe
                    </div>
                  </div>
                </div>

                <!-- TERMIN W HARMONOGRAMIE + SZYBKIE PLANOWANIE -->
                <div class="relative w-full mt-0.5 flex flex-col items-center">
                  <button
                    type="button"
                    @click.stop="openQuickSchedule(t)"
                    class="w-full rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5 border transition-colors cursor-pointer truncate"
                    :class="getTicketScheduleEvent(t)
                      ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                      : 'bg-white text-slate-400 border-dashed border-slate-300 hover:border-[#58b347] hover:text-[#58b347]'"
                    :title="getTicketScheduleEvent(t) ? 'Kliknij, aby dodać kolejną wizytę lub zmienić termin' : 'Kliknij, aby zaplanować w harmonogramie'"
                  >
                    <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span class="truncate">{{ getTicketScheduleEvent(t) ? formatScheduleDate(getTicketScheduleEvent(t).start_time) : 'Zaplanuj' }}</span>
                  </button>

                  <!-- NAPIS "POPRZEDNIE WIZYTY" + TOOLTIP ZE WSZYSTKIMI WIZYTAMI -->
                  <div
                    v-if="getTicketScheduleEvents(t).length > 1"
                    class="relative group/visits w-full text-center mt-1"
                    @click.stop
                  >
                    <span class="inline-block text-[8.5px] leading-none font-extrabold uppercase tracking-wider text-slate-400 group-hover/visits:text-sky-600 border-b border-dashed border-slate-300 group-hover/visits:border-sky-400 pb-0.5 cursor-help transition-colors">
                      Poprzednie wizyty ({{ getTicketScheduleEvents(t).length - 1 }})
                    </span>

                    <!-- Dymek (Tooltip) ze wszystkimi wizytami -->
                    <div class="hidden group-hover/visits:flex flex-col gap-1.5 absolute left-1/2 -translate-x-1/2 top-full mt-1.5 w-60 bg-slate-900 text-white rounded-xl p-3 shadow-2xl z-[240] text-left pointer-events-none">
                      <div class="text-[8px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-700/80 pb-1 flex justify-between">
                        <span>Wszystkie wizyty</span>
                        <span>{{ getTicketScheduleEvents(t).length }}</span>
                      </div>
                      <div
                        v-for="(ev, evIdx) in getTicketScheduleEvents(t)"
                        :key="ev.id || evIdx"
                        class="flex items-center justify-between gap-2 text-[10px]"
                      >
                        <div class="flex items-center gap-1.5 shrink-0">
                          <span class="w-1.5 h-1.5 rounded-full" :class="evIdx === 0 ? 'bg-emerald-400' : 'bg-slate-500'"></span>
                          <span class="font-bold font-mono" :class="evIdx === 0 ? 'text-emerald-300' : 'text-slate-200'">
                            {{ formatScheduleDateFull(ev.start_time) }}
                          </span>
                        </div>
                        <span class="text-[9px] font-semibold text-slate-300 truncate">
                          {{ getEventTechName(ev) }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- POPOVER KALENDARZA -->
                  <div
                    v-if="activeScheduleTicketId === t.id"
                    @click.stop
                    class="absolute top-full left-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[235] p-3 flex flex-col gap-2.5 animate-fadeIn text-left"
                  >
                    <div class="text-[9px] font-black uppercase tracking-widest text-slate-400">Termin w harmonogramie</div>

                    <!-- Przełącznik: Nowa wizyta vs Edycja obecnej (dla technika tylko gdy ostatnia wizyta należy do niego) -->
                    <div v-if="getTicketScheduleEvent(t) && canEditLatestScheduleEvent(t)" class="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        @click="switchScheduleMode(t, 'NEW')"
                        class="py-1 px-1.5 rounded-lg text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                        :class="scheduleForm.mode === 'NEW' ? 'bg-white text-[#58b347] shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                      >
                        + Nowa wizyta
                      </button>
                      <button
                        type="button"
                        @click="switchScheduleMode(t, 'EDIT')"
                        class="py-1 px-1.5 rounded-lg text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                        :class="scheduleForm.mode === 'EDIT' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                      >
                        Zmień ({{ formatScheduleDate(getTicketScheduleEvent(t).start_time) }})
                      </button>
                    </div>

                    <input
                      type="date"
                      v-model="scheduleForm.date"
                      class="w-full text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 outline-none focus:border-[#58b347]"
                    />

                    <select
                      v-model="scheduleForm.tech"
                      :disabled="isTechnician"
                      class="w-full text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 outline-none focus:border-[#58b347] disabled:opacity-75 disabled:cursor-not-allowed"
                    >
                      <option v-if="!isTechnician" value="">-- Wybierz technika --</option>
                      <option v-for="tech in quickPopoverTechOptions" :key="tech.id || tech.name || tech" :value="tech.id || tech.name || tech">
                        {{ tech.name || tech }}
                      </option>
                    </select>

                    <div class="flex gap-1.5 pt-1">
                      <button
                        type="button"
                        @click="activeScheduleTicketId = null"
                        class="flex-1 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        Anuluj
                      </button>
                      <button
                        type="button"
                        @click="saveQuickSchedule(t)"
                        class="flex-1 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider text-white bg-[#58b347] hover:bg-[#499b3a] transition-colors shadow-sm cursor-pointer"
                      >
                        {{ (scheduleForm.mode === 'EDIT' && getTicketScheduleEvent(t)) ? 'Zmień' : 'Dodaj' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- ZAPOTRZEBOWANIE I ZUŻYTE CZĘŚCI (NASZE ZUŻYCIE ZAWSZE NA GÓRZE + KOMPLETACJE PONIŻEJ) -->
              <div
                v-else-if="col.id === 'used_parts'"
                class="h-[148px] overflow-y-auto ticket-custom-scrollbar px-1.5 pt-1 pb-1 rounded-xl flex flex-col gap-2 cursor-pointer hover:bg-[#f0f7f1]/70 transition-colors group/parts"
                @click.stop="$emit('open-storage-op', t)"
                title="Kliknij, aby zarejestrować zużycie części z magazynu dla tego zlecenia"
              >
                <template v-if="getCombinedPartsText(t) || getParsedPartsBlocks(t.raw_info, t.req_status).length > 0">
                  <!-- 1. NASZE ZUŻYCIE Z MAGAZYNU (ZAWSZE NA SAMEJ GÓRZE) -->
                  <div v-if="getCombinedPartsText(t)" class="bg-[#f0f7f1] border border-[#58b347]/30 p-2.5 rounded-xl shadow-2xs pointer-events-none">
                    <div class="flex items-center justify-between gap-1 mb-1.5">
                      <span class="inline-block px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-widest bg-[#58b347] text-white">Zużyte z magazynu</span>
                      <span class="text-[8.5px] font-black uppercase tracking-wider text-[#58b347] opacity-0 group-hover/parts:opacity-100 transition-opacity">+ Dodaj</span>
                    </div>
                    <div class="text-[10px] font-bold text-slate-700 whitespace-pre-wrap leading-relaxed">{{ getCombinedPartsText(t) }}</div>
                  </div>

                  <!-- 2. WPISY Z KOMPLETACJI (PONIŻEJ NASZEGO ZUŻYCIA, Z KOPIOWANIEM LISTU PRZEWOZOWEGO) -->
                  <div v-if="getParsedPartsBlocks(t.raw_info, t.req_status).length > 0" class="flex flex-col gap-2">
                    <div
                      v-for="(blk, bIdx) in getParsedPartsBlocks(t.raw_info, t.req_status)"
                      :key="bIdx"
                      class="bg-white border border-slate-200 p-2.5 rounded-xl shadow-2xs flex flex-col w-full"
                    >
                      <div class="flex items-center justify-between gap-1 mb-2 pointer-events-none">
                        <span v-if="blk.status" class="inline-block px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-widest border shadow-2xs" :class="blk.statusColor">
                          {{ blk.status }}
                        </span>
                        <span
                          v-if="!getCombinedPartsText(t) && bIdx === 0"
                          class="text-[8.5px] font-black uppercase tracking-wider text-[#58b347] opacity-0 group-hover/parts:opacity-100 transition-opacity ml-auto"
                        >
                          + Wydaj z mag.
                        </span>
                      </div>

                      <div class="flex flex-col pointer-events-none">
                        <div
                          v-for="(ln, lIdx) in blk.lines"
                          :key="lIdx"
                          :class="ln.isIndex ? 'text-[11px] leading-tight text-slate-800 font-bold mb-1' : 'text-[10px] leading-relaxed text-slate-500 font-medium'"
                        >
                          {{ ln.text }}
                        </div>
                      </div>

                      <!-- Klikalny List Przewozowy (copy on click) -->
                      <button
                        v-if="blk.trackingCopyVal"
                        type="button"
                        @click.stop="copyTrackingNumber(blk.trackingCopyVal)"
                        class="mt-1.5 pt-1.5 border-t border-slate-100 text-left flex items-center justify-between gap-1.5 text-[10px] leading-tight font-mono font-extrabold text-sky-700 hover:text-sky-900 hover:bg-sky-50/70 px-1.5 py-1 -mx-1 rounded-lg transition-colors cursor-pointer group/trk"
                        title="Kliknij, aby skopiować numer listu przewozowego"
                      >
                        <span class="truncate">{{ blk.trackingLabel }}</span>
                        <svg class="w-3 h-3 shrink-0 opacity-50 group-hover/trk:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                      </button>
                    </div>
                  </div>
                </template>

                <div v-else class="flex-1 flex items-center justify-start py-1 pointer-events-none">
                  <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 group-hover/parts:border-[#58b347] group-hover/parts:bg-white text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 group-hover/parts:text-[#58b347] transition-all">
                    + Dodaj części
                  </span>
                </div>
              </div>

              <!-- DIAGNOZA -->
              <div
                v-else-if="col.id === 'diagnoza'"
                class="h-[148px] overflow-y-auto ticket-custom-scrollbar px-1.5 pt-1 pb-1 rounded-xl flex flex-col cursor-pointer hover:bg-[#f0f7f1]/70 transition-colors group/diag"
                @click.stop="$emit('open-diagnose', t.id || t.ticket_code || t.ticket_number)"
                title="Kliknij, aby wpisać diagnozę, dodać wizytę lub pobrać części"
              >
                <template v-if="t.raw_diagnoza || t.notes">
                  <div class="text-[10px] text-slate-600 font-medium whitespace-pre-wrap leading-relaxed mb-2 pointer-events-none">
                    <div class="flex items-center justify-between gap-1 mb-0.5">
                      <span class="font-bold text-slate-800 uppercase tracking-widest text-[9px]">Diagnoza:</span>
                      <span class="text-[8.5px] font-black uppercase tracking-wider text-[#58b347] opacity-0 group-hover/diag:opacity-100 transition-opacity">
                        Edytuj / + Wizyta
                      </span>
                    </div>
                    {{ t.raw_diagnoza || '-' }}
                  </div>
                  <div class="text-[10px] text-slate-500 font-medium whitespace-pre-wrap leading-relaxed border-t border-slate-100 pt-1.5 mt-auto shrink-0 pointer-events-none">
                    <span class="font-bold text-slate-800 uppercase tracking-widest text-[9px]">Notatki:</span><br>{{ t.notes || '-' }}
                  </div>
                </template>

                <div v-else class="flex-1 flex items-center justify-start py-1 pointer-events-none">
                  <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 group-hover/diag:border-[#58b347] group-hover/diag:bg-white text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 group-hover/diag:text-[#58b347] transition-all">
                    + Dodaj diagnozę
                  </span>
                </div>
              </div>

              <!-- RAPORT / ROZLICZENIE / WYMAGA UWAGI -->
              <div v-else-if="col.id === 'audit'" class="h-[148px] overflow-visible flex flex-col justify-between py-0.5 relative">
                
                <!-- 1. RAPORT (BEZPOŚREDNI LINK PO UTWORZENIU + ZINTEGROWANY '+' + TECZKA) -->
                <div class="relative flex items-center gap-1 w-full">
                  <!-- Gdy raport(y) dla tego zlecenia istnieją w naszym systemie -->
                  <div
                    v-if="rowReport(t, idx).hasExistingReport"
                    class="flex-1 min-w-0 flex items-center rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 overflow-hidden shadow-2xs"
                  >
                    <a
                      v-if="rowReport(t, idx).count === 1"
                      :href="rowReport(t, idx).url"
                      target="_blank"
                      rel="noopener noreferrer"
                      @click.stop
                      class="flex-1 min-w-0 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider hover:bg-emerald-100 transition-colors flex items-center justify-between gap-1"
                      :title="rowReport(t, idx).title"
                    >
                      <span class="truncate">{{ rowReport(t, idx).label }}</span>
                      <svg class="w-2.5 h-2.5 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </a>

                    <button
                      v-else
                      type="button"
                      @click.stop="toggleReportsPopover(t.id)"
                      class="flex-1 min-w-0 px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider hover:bg-emerald-100 transition-colors flex items-center justify-between gap-1 cursor-pointer"
                      title="Pokaż wszystkie wygenerowane raporty i protokoły dla tego zlecenia"
                    >
                      <span class="truncate">{{ rowReport(t, idx).label }}</span>
                      <svg class="w-2.5 h-2.5 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m6 9 6 6 6-6"/></svg>
                    </button>

                    <button
                      type="button"
                      @click.stop="openReportGenerator(t, idx)"
                      class="px-1.5 py-1 border-l border-emerald-200/90 hover:bg-emerald-200/70 text-emerald-700 text-[10px] font-black transition-colors shrink-0 cursor-pointer leading-none"
                      title="Dodaj kolejny raport lub protokół pomiarowy (5.1–5.5)"
                    >+</button>
                  </div>

                  <button
                    v-else
                    type="button"
                    @click.stop="openReportGenerator(t, idx)"
                    class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border flex items-center justify-between gap-1 transition-all cursor-pointer"
                    :class="rowReport(t, idx).badgeClass"
                    :title="rowReport(t, idx).title"
                  >
                    <span class="truncate">{{ rowReport(t, idx).label }}</span>
                    <svg class="w-2.5 h-2.5 shrink-0 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                  </button>

                  <button
                    type="button"
                    @click.stop="$emit('open-attachments', t)"
                    class="w-7 h-[26px] rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    :class="(rowReport(t, idx).hasExistingReport || t.attachments_url || (t.attachments && t.attachments.length > 0))
                      ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700'"
                    title="Otwórz Teczkę Sprawy (raporty, zdjęcia, oferty)"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  </button>

                  <div
                    v-if="activeReportsTicketId === t.id"
                    @click.stop
                    class="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[245] p-2.5 flex flex-col gap-1.5 animate-fadeIn text-left"
                  >
                    <div class="px-1.5 pb-1 border-b border-slate-100 flex items-center justify-between">
                      <span class="text-[9px] font-black uppercase tracking-widest text-emerald-700">Raporty zlecenia ({{ rowReport(t, idx).reports.length }})</span>
                      <button type="button" @click="activeReportsTicketId = null" class="text-slate-400 hover:text-slate-700 text-xs font-black cursor-pointer">✕</button>
                    </div>

                    <a
                      v-for="(rep, rIdx) in rowReport(t, idx).reports"
                      :key="rep.pdfUrl + rIdx"
                      :href="rep.pdfUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-2 transition-colors group"
                    >
                      <div class="min-w-0">
                        <div class="text-[10px] font-black text-slate-800 group-hover:text-emerald-800 truncate">{{ rep.fileName || rep.docType }}</div>
                        <div class="text-[8.5px] font-bold text-slate-400 uppercase">{{ rep.docType }}{{ rep.date ? ` • ${rep.date}` : '' }}</div>
                      </div>
                      <svg class="w-3 h-3 text-slate-400 group-hover:text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </a>

                    <a
                      v-if="rowReport(t, idx).folderUrl"
                      :href="rowReport(t, idx).folderUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="mt-0.5 px-2.5 py-1.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Otwórz folder raportów (Drive) ↗</span>
                    </a>
                  </div>
                </div>

                <!-- 2. OFERTA (SPIĘTA Z sys_offers) -->
                <TicketOfferAction
                  :ticket="t"
                  :module="resolveRowModule(t)"
                  :displayCode="getTicketIdDisplay(t, idx)"
                  fullWidth
                  @open-offer-editor="$emit('open-offer-editor', $event)"
                  @jump-to-offer="$emit('jump-to-offer', $event)"
                />

                <!-- 3. ROZLICZENIE (KALKULATOR NA MIEJSCU + SKOK DO MODUŁU ROZLICZENIA) -->
                <div class="flex items-center gap-1 w-full">
                  <button
                    type="button"
                    @click.stop="openRowSettlement(t, idx)"
                    class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border flex items-center justify-between gap-1 transition-all cursor-pointer"
                    :class="rowSettlement(t).badgeClass"
                    :title="rowSettlement(t).title"
                  >
                    <span class="truncate">{{ rowSettlement(t).label }}</span>
                    <svg
                      v-if="rowSettlement(t).hasSettlement"
                      class="w-2.5 h-2.5 shrink-0 opacity-75"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.4"
                    >
                      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    <svg
                      v-else
                      class="w-2.5 h-2.5 shrink-0 opacity-70"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                    >
                      <path d="M12 5v14"/><path d="M5 12h14"/>
                    </svg>
                  </button>

                  <button
                    type="button"
                    @click.stop="jumpToRowBilling(t, idx)"
                    class="w-7 h-[26px] rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    :class="rowSettlement(t).jumpBtnClass"
                    title="Otwórz to zlecenie w module Rozliczenia i Biling"
                  >
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  </button>
                </div>

                <!-- 3. WYMAGA UWAGI (zależne od roli) -->
                <div class="relative w-full">
                  <!-- Gdy jest AKTYWNA lub ODŁOŻONA uwaga (widzą wszyscy) -->
                  <button
                    v-if="getAttentionState(t) === 'ACTIVE' || getAttentionState(t) === 'LATER'"
                    type="button"
                    @click.stop="openAttentionPopover(t)"
                    class="w-full rounded-xl px-2.5 py-1.5 text-left border transition-all cursor-pointer flex flex-col"
                    :class="getAttentionState(t) === 'ACTIVE'
                      ? 'bg-red-50 text-red-700 border-red-300 hover:bg-red-100 shadow-sm'
                      : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'"
                  >
                    <div class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider">
                      <span v-if="getAttentionState(t) === 'ACTIVE'" class="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping shrink-0"></span>
                      <span class="truncate">{{ getAttentionState(t) === 'ACTIVE' ? 'Wymaga uwagi!' : 'Na później' }}</span>
                    </div>
                    <span v-if="t.attention_note" class="text-[9px] font-semibold opacity-85 truncate w-full mt-0.5">
                      {{ t.attention_note }}
                    </span>
                  </button>

                  <!-- Gdy uwaga została WYKONANA przez rolę niższą -->
                  <button
                    v-else-if="getAttentionState(t) === 'DONE'"
                    type="button"
                    @click.stop="canManageAttention ? openAttentionPopover(t) : null"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border bg-emerald-50 text-emerald-700 border-emerald-200 text-center truncate"
                    :class="canManageAttention ? 'cursor-pointer hover:bg-emerald-100' : 'cursor-default'"
                  >
                    ✓ Uwaga wykonana
                  </button>

                  <!-- Gdy BRAK uwagi: przycisk dodawania tylko dla kont powyżej Dispatchera -->
                  <button
                    v-else-if="canManageAttention"
                    type="button"
                    @click.stop="openAttentionPopover(t)"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed border-slate-300 text-slate-400 hover:border-red-400 hover:text-red-600 hover:bg-red-50/40 transition-colors cursor-pointer text-center truncate"
                  >
                    + Wymaga uwagi
                  </button>

                  <!-- Gdy BRAK uwagi: widok dla ról niższych -->
                  <div
                    v-else
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-slate-300 border border-slate-100 text-center truncate"
                  >
                    Brak uwag
                  </div>

                  <!-- POPOVER: WYMAGA UWAGI -->
                  <div
                    v-if="activeAttentionTicketId === t.id"
                    @click.stop
                    class="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[230] p-3.5 flex flex-col gap-2.5 animate-fadeIn"
                  >
                    <!-- WIDOK 1: ROLA POWYŻEJ DISPATCHERA (Dodawanie / Edycja / Usuwanie) -->
                    <template v-if="canManageAttention">
                      <div class="flex items-center justify-between">
                        <span class="text-[9px] font-black uppercase tracking-widest text-red-600">Flaga: Wymaga uwagi</span>
                        <span v-if="getAttentionState(t) === 'LATER'" class="text-[8px] font-black uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Odłożone</span>
                        <span v-else-if="getAttentionState(t) === 'DONE'" class="text-[8px] font-black uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Wykonane</span>
                      </div>

                      <!-- Szybkie powody -->
                      <div class="flex flex-wrap gap-1">
                        <button
                          v-for="reason in quickAttentionReasons"
                          :key="reason"
                          type="button"
                          @click="attentionForm.note = reason"
                          class="text-[9px] font-bold px-2 py-0.5 rounded-md bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 transition-colors"
                        >
                          {{ reason }}
                        </button>
                      </div>

                      <textarea
                        v-model="attentionForm.note"
                        rows="2"
                        placeholder="Wpisz dlaczego wymaga uwagi..."
                        class="w-full text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:border-red-400 resize-none"
                      ></textarea>

                      <div class="flex gap-1.5 pt-0.5">
                        <button
                          v-if="getAttentionState(t)"
                          type="button"
                          @click="clearAttentionFlag(t)"
                          class="px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                        >
                          Usuń
                        </button>
                        <button
                          type="button"
                          @click="activeAttentionTicketId = null"
                          class="px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors ml-auto"
                        >
                          Anuluj
                        </button>
                        <button
                          type="button"
                          @click="saveAttentionFlag(t)"
                          class="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-white bg-red-600 hover:bg-red-700 transition-colors shadow-sm"
                        >
                          Zapisz
                        </button>
                      </div>
                    </template>

                    <!-- WIDOK 2: KONTA PONIŻEJ (Odczyt notatki + Wykonaj / Wykonaj później) -->
                    <template v-else>
                      <div class="flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span class="text-[9px] font-black uppercase tracking-widest text-red-600">Zadanie / Wymaga uwagi</span>
                        <button type="button" @click="activeAttentionTicketId = null" class="text-slate-400 hover:text-slate-600 text-xs font-black">✕</button>
                      </div>

                      <div class="bg-red-50/70 border border-red-100 rounded-xl p-2.5 text-[11px] font-semibold text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {{ t.attention_note || 'Prośba o weryfikację zgłoszenia.' }}
                        <div v-if="t.attention_by" class="text-[9px] font-bold text-slate-400 mt-1">Dodał: {{ t.attention_by }}</div>
                      </div>

                      <div class="flex gap-1.5 pt-0.5">
                        <button
                          type="button"
                          @click="handleUserAttentionAction(t, 'LATER')"
                          class="flex-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 hover:bg-amber-200 transition-colors"
                        >
                          Wykonaj później
                        </button>
                        <button
                          type="button"
                          @click="handleUserAttentionAction(t, 'DONE')"
                          class="flex-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-white bg-[#58b347] hover:bg-[#499b3a] transition-colors shadow-sm"
                        >
                          Wykonaj
                        </button>
                      </div>
                    </template>
                  </div>
                </div>

              </div>

            </td>
          </tr>
        </tbody>
      </table>

    </div>

    <!-- NATYWNY GENERATOR RAPORTÓW I PROTOKOŁÓW PDF -->
    <ReportGeneratorModal
   :show="showReportModal"
   :ticket="reportModalTicket"
   :module="reportModalModule"
   :displayCode="reportModalCode"
   @close="showReportModal = false"
   @saved="onReportGenerated"
   @open-settlement="(payload) => $emit('open-settlement', payload)"
 />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useReportsStore } from '../../stores/useReportsStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useTheme } from '../../composables/useTheme'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'
import SkeletonCard from '../../common/SkeletonCard.vue'
import TicketOfferAction from '../../common/TicketOfferAction.vue'
import ReportGeneratorModal from '../../modals/ReportGeneratorModal.vue'

const props = defineProps({
  tickets: { type: Array, default: () => [] },
  isLoading: Boolean,
  visibleColumns: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  currentSort: { type: Object, default: () => ({}) },
  activeDropId: [String, Number],
  reportsIndex: { type: Object, default: () => ({}) }
})

const emit = defineEmits([
  'sort', 'toggle-select-all', 'toggle-select', 'copy',
  'open-attachments', 'open-diagnose', 'open-storage-op', 'open-analytics', 'open-schedule-modal',
  'toggle-drop', 'change-status', 'drag-start', 'drop-col',
  'update-attention', 'change-tech', 'update-axon-transfer', 'update-offer',
  'report-created', 'open-settlement', 'jump-to-billing',
  'open-offer-editor', 'jump-to-offer'
])

const store = useTicketsStore()
const scheduleStore = useScheduleStore()
const billingsStore = useBillingsStore()
const storageStore = useStorageStore()
const reportsStore = useReportsStore()
const authStore = useAuthStore()
const { isDark } = useTheme()
const { isTechnician, myTechId, myTechName, isMyTechRecord } = useModalIntelligence()

const { getAutoTicketStatusInfo } = useTicketAutoStatus(computed(() => props.reportsIndex))

const statusInfoByRowMap = computed(() => {
  const map = new Map()
  ;(props.tickets || []).forEach((t, idx) => {
    if (t) map.set(t.id ?? idx, getAutoTicketStatusInfo(t))
  })
  return map
})

const rowStatus = (t) => statusInfoByRowMap.value.get(t?.id) || getAutoTicketStatusInfo(t)

const ELEVATED_ROLES = ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER', 'KOORDYNATOR', '*']
const canManageAttention = computed(() => {
  const role = String(authStore.user?.role || '').toUpperCase().trim()
  return ELEVATED_ROLES.includes(role)
})

const resolveRowModule = (t) => {
  if (store.activeModule === 'ekoen') return 'ekoen'
  if (store.activeModule === 'axon') return 'axon'
  const isEko = Boolean(t.ekoen_code) ||
    /^(EKO-|EE_|EKOEN)/i.test(String(t.ticket_number || '').trim()) ||
    !t.ticket_code
  return isEko ? 'ekoen' : 'axon'
}

const showReportModal = ref(false)
const reportModalTicket = ref(null)
const reportModalModule = ref('axon')
const reportModalCode = ref('')
const activeReportsTicketId = ref(null)

const toggleReportsPopover = (ticketId) => {
  const next = activeReportsTicketId.value === ticketId ? null : ticketId
  closeLocalPopovers()
  emit('toggle-drop', null)
  activeReportsTicketId.value = next
}

const openReportGenerator = (t, idx) => {
  closeLocalPopovers()
  emit('toggle-drop', null)
  reportModalTicket.value = t
  reportModalModule.value = resolveRowModule(t)
  reportModalCode.value = getTicketIdDisplay(t, idx)
  showReportModal.value = true
}

const openReportGeneratorByCode = (codeOrId) => {
  const needle = String(codeOrId || '').trim().toLowerCase()
  const idx = (store.tickets || []).findIndex(x =>
    String(x.id || '').toLowerCase() === needle ||
    String(x.ticket_code || '').toLowerCase() === needle ||
    String(x.ticket_number || '').toLowerCase() === needle ||
    String(x.ekoen_code || '').toLowerCase() === needle
  )
  const found = idx > -1 ? store.tickets[idx] : null
  openReportGenerator(found, idx > -1 ? idx : 0)
}

const onReportGenerated = (res) => {
  if (!reportModalTicket.value || !res) return
  if (res.pdfUrl) {
    reportModalTicket.value.report_url = res.pdfUrl
    emit('report-created', {
      ticketCode: reportModalCode.value,
      ticketId: reportModalTicket.value.id || reportModalTicket.value.ticket_code,
      reportEntry: {
        id: res.reportId || ('rep_' + Date.now()),
        docType: res.docType || 'RAPORT',
        date: new Date().toISOString().slice(0, 10),
        fileName: res.fileName || 'Raport.pdf',
        pdfUrl: res.pdfUrl,
        folderUrl: res.folderUrl || ''
      }
    })
  }
  if (res.settlementSaved) {
    reportModalTicket.value.settlement_status = res.billing_state === 'SETTLED' && res.amountLabel
      ? `Rozliczone (${res.amountLabel})`
      : 'Wstępnie rozliczone'

    // Nie nadpisujemy statusu roboczego (np. Oczekuje na części), dopóki automat nie potwierdzi pełnego Rozliczone
    const autoAfter = getAutoTicketStatusInfo(reportModalTicket.value)
    if (autoAfter.effectiveStatus === 'Rozliczone') {
      reportModalTicket.value.ticket_status = 'Rozliczone'
      store.saveTicketToBase(JSON.parse(JSON.stringify(reportModalTicket.value)))
    } else if (reportModalTicket.value.ticket_status && !['Wstępnie rozliczone', 'Rozliczone'].includes(reportModalTicket.value.ticket_status)) {
      store.saveTicketToBase(JSON.parse(JSON.stringify(reportModalTicket.value)))
    }
  }
}

// Zbiera wszystkie realne raporty PDF utworzone / wgrane dla danego zlecenia (bez fałszywego RAPORT W AC)
const getReportInfo = (t, idx = 0) => {
  const dispCode = getTicketIdDisplay(t, idx)
  const candidateKeys = [
    dispCode,
    t.ticket_code,
    t.ticket_number,
    t.ekoen_code,
    t.axon_ticket_id,
    t.linked_ekoen_id,
    t.id
  ]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  const collected = []
  const seenUrls = new Set()

  candidateKeys.forEach(k => {
    const arrA = props.reportsIndex?.[k]
    const arrB = reportsStore.reportsByTicket?.[k]
    ;[arrA, arrB].forEach(arr => {
      if (Array.isArray(arr)) {
        arr.forEach(item => {
          if (item?.pdfUrl && !seenUrls.has(item.pdfUrl)) {
            seenUrls.add(item.pdfUrl)
            collected.push(item)
          }
        })
      }
    })
  })

  const directUrl = t.report_url || t.raport_url || ''
  if (directUrl && !seenUrls.has(directUrl)) {
    seenUrls.add(directUrl)
    collected.unshift({
      id: 'direct_' + t.id,
      docType: 'RAPORT PDF',
      date: '',
      fileName: `Raport_${dispCode}.pdf`,
      pdfUrl: directUrl,
      folderUrl: t.attachments_url || ''
    })
  }

  if (collected.length > 0) {
    const folderUrl = collected.find(x => x.folderUrl)?.folderUrl || t.attachments_url || ''
    return {
      hasExistingReport: true,
      count: collected.length,
      reports: collected,
      folderUrl,
      label: collected.length > 1 ? `Raporty (${collected.length})` : 'Raport PDF',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
      url: collected[0].pdfUrl,
      title: collected.length > 1
        ? 'Kliknij, aby wybrać z listy raportów dla tego zlecenia'
        : `Otwórz raport: ${collected[0].fileName}`
    }
  }

  const workStatus = String(t.ticket_status || '').toLowerCase()
  const isWorkDone = workStatus.includes('wykonano') || workStatus.includes('rozlicz')

  if (isWorkDone) {
    return {
      hasExistingReport: false,
      count: 0,
      reports: [],
      folderUrl: '',
      label: 'Brak raportu!',
      badgeClass: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
      url: '',
      title: 'Zlecenie wykonane bez raportu w systemie — kliknij, aby wygenerować PDF'
    }
  }

  return {
    hasExistingReport: false,
    count: 0,
    reports: [],
    folderUrl: '',
    label: 'Generuj raport',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700',
    url: '',
    title: 'Otwórz generator raportów i protokołów PDF'
  }
}

// Bufor O(1) informacji o raportach dla widocznych wierszy (1 obliczenie zamiast 5x na wiersz)
const reportInfoByRowMap = computed(() => {
  const map = new Map()
  ;(props.tickets || []).forEach((t, idx) => {
    if (t) map.set(t.id || idx, getReportInfo(t, idx))
  })
  return map
})

const rowReport = (t, idx = 0) =>
  reportInfoByRowMap.value.get(t?.id ?? idx) || getReportInfo(t, idx)

// Żywy indeks części zameldowanych w Magazynie (ZUŻYCIE) po ID zlecenia (0 ms opóźnienia!)
const warehousePartsByTicketMap = computed(() => {
  const partNamesBySku = new Map()
  ;(storageStore.parts || []).forEach(p => {
    const sku = String(p.id_sku || p.sku || '').trim().toLowerCase()
    if (sku && p.name) partNamesBySku.set(sku, p.name)
  })

  const map = new Map()
  ;(storageStore.logs || []).forEach(lg => {
    if (String(lg.operation_type || '').toUpperCase() !== 'ZUŻYCIE') return
    const rawTid = String(lg.ticket_id || '').trim()
    if (!rawTid) return
    const cleanCode = rawTid.split(/\s+/)[0].replace(/^#/, '').trim().toLowerCase()
    if (!cleanCode) return

    const sku = String(lg.part_sku || '').trim()
    const resolvedName = partNamesBySku.get(sku.toLowerCase()) || sku
    const qty = parseInt(lg.quantity, 10) || 1
    const line = sku && resolvedName !== sku ? `[${sku}] ${resolvedName} x${qty}` : `${resolvedName} x${qty}`

    if (!map.has(cleanCode)) map.set(cleanCode, [])
    if (!map.get(cleanCode).includes(line)) map.get(cleanCode).push(line)
  })
  return map
})

const getCombinedPartsText = (t) => {
  const direct = String(t?.parts_str || '').trim()
  const keys = [t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  const extraLines = []
  keys.forEach(k => {
    const fromLogs = warehousePartsByTicketMap.value.get(k)
    if (fromLogs) {
      fromLogs.forEach(line => {
        const skuToken = (line.match(/^\[([^\]]+)\]/) || [])[1] || line.split(' x')[0]
        if (!direct.toLowerCase().includes(skuToken.toLowerCase()) && !extraLines.includes(line)) {
          extraLines.push(line)
        }
      })
    }
  })

  if (direct && extraLines.length > 0) return `${direct}\n${extraLines.join('\n')}`
  return direct || extraLines.join('\n')
}

// Słownik O(1) żywych rozliczeń z useBillingsStore (natychmiastowa reakcja w 0 ms)
const liveBillingsMap = computed(() => {
  const map = new Map()
  ;(billingsStore.billings || []).forEach(b => {
    const bState = String(b.billing_state || '').toUpperCase().trim()
    if (bState === 'NEW' || bState === 'UNSETTLED') return

    let sd = b.saved_data
    if (typeof sd === 'string') {
      try { sd = JSON.parse(sd) } catch (_) { sd = null }
    }
    const sdState = String(sd?.billing_state || '').toUpperCase().trim()
    const combined = [
      bState,
      sdState,
      b.billing_status,
      sd?.status_rozliczenia,
      sd?.ticket_status,
      b.status,
      b.ticket_status
    ].filter(Boolean).join(' | ').toUpperCase()

    if (!combined || combined === 'NOWE') return

    const isPrelim =
      bState === 'PRE_SETTLED' ||
      sdState === 'PRE_SETTLED' ||
      combined.includes('WSTĘPN') ||
      combined.includes('WSTEPN')

    const rawMode = String(sd?.settlement_mode || b.settlement_mode || '').toUpperCase()
    const dispRef = String(b.ticket_id || b.id || '').toUpperCase().trim()
    const mode = rawMode === 'EKOEN' || (!rawMode && /^(EKO-|EE_|OES\/)/.test(dispRef)) ? 'EKOEN' : 'EEP'

    const amountNum = mode === 'EKOEN'
      ? (parseFloat(sd?.total_pln ?? b.total_pln) || parseFloat(sd?.internal_cost_pln) || 0)
      : (parseFloat(sd?.total_eur ?? b.total_eur) || 0)

    const amountTxt = amountNum > 0
      ? (mode === 'EKOEN' ? `${amountNum.toFixed(0)} zł` : `${amountNum.toFixed(0)} €`)
      : ''

    const hasExplicitSettled =
      bState === 'SETTLED' ||
      bState === 'CORRECTED' ||
      sdState === 'SETTLED' ||
      sdState === 'CORRECTED' ||
      combined.includes('POPRAWION') ||
      (combined.includes('ROZLICZON') && !combined.includes('NIEROZLICZON') && !combined.includes('DO ROZLICZENIA') && !isPrelim)

    const isSettled = Boolean((hasExplicitSettled || amountNum > 0) && !isPrelim)
    if (!isPrelim && !isSettled) return

    const visitsCount = Array.isArray(sd?.visits_array) ? sd.visits_array.length : 0
    const entry = { isPrelim, isSettled, amountTxt, mode, visitsCount }

    ;[b.id, b.ticket_id, b.ticket_code, sd?.ticket_id, sd?.eko_id].forEach(k => {
      const clean = String(k || '').replace(/^#/, '').trim().toLowerCase()
      if (clean) map.set(clean, entry)
    })
  })
  return map
})

const getSettlementInfo = (t) => {
  const keys = [t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  for (const k of keys) {
    const liveHit = liveBillingsMap.value.get(k)
    if (liveHit) {
      const visitsNote = liveHit.visitsCount > 0 ? ` • wizyt: ${liveHit.visitsCount}` : ''
      if (liveHit.isPrelim) {
        return {
          hasSettlement: true,
          label: liveHit.amountTxt ? `Wstępnie (${liveHit.amountTxt})` : 'Wstępnie rozlicz.',
          badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 shadow-2xs',
          jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
          title: `Wstępnie rozliczone (${liveHit.mode}${visitsNote}) — kliknij, aby poprawić lub zatwierdzić kalkulację`
        }
      }
      return {
        hasSettlement: true,
        label: liveHit.amountTxt ? `Rozlicz. (${liveHit.amountTxt})` : 'Rozliczone',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs',
        jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
        title: `Rozliczone (${liveHit.mode}${visitsNote}) — kliknij, aby edytować rozliczenie lub dodać wizytę`
      }
    }
  }

  const sett = String(t?.settlement_status || '').trim()
  const settLow = sett.toLowerCase()
  const workStatus = String(t?.ticket_status || '').toLowerCase()

  if (sett && !settLow.includes('nierozlicz') && !settLow.includes('do rozliczenia')) {
    if (settLow.includes('wstępn') || settLow.includes('wstepn')) {
      return {
        hasSettlement: true,
        label: sett,
        badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 shadow-2xs',
        jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
        title: 'Kliknij, aby poprawić lub zatwierdzić wstępne rozliczenie'
      }
    }
    return {
      hasSettlement: true,
      label: sett,
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs',
      jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      title: 'Kliknij, aby otworzyć i edytować rozliczenie tego zlecenia'
    }
  }

  if (workStatus.includes('rozliczone') && !workStatus.includes('wstępnie') && !workStatus.includes('wstepnie') && !workStatus.includes('nierozliczone')) {
    return {
      hasSettlement: true,
      label: 'Rozliczone',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs',
      jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      title: 'Kliknij, aby otworzyć i edytować rozliczenie tego zlecenia'
    }
  }

  if (workStatus.includes('wstępnie rozlicz') || workStatus.includes('wstepnie rozlicz')) {
    return {
      hasSettlement: true,
      label: 'Wstępnie rozlicz.',
      badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 shadow-2xs',
      jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
      title: 'Kliknij, aby uzupełnić lub poprawić wstępne rozliczenie'
    }
  }

  if (workStatus.includes('wykonano')) {
    return {
      hasSettlement: false,
      label: 'Brak rozliczenia!',
      badgeClass: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
      jumpBtnClass: 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700',
      title: 'Zlecenie wykonane bez rozliczenia w systemie — kliknij, aby dodać kalkulację'
    }
  }

  return {
    hasSettlement: false,
    label: 'Rozlicz zlecenie',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700',
    jumpBtnClass: 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700',
    title: 'Otwórz kalkulator rozliczenia (EEP EUR / EKOEN PLN) dla tego zlecenia'
  }
}

const settlementInfoByRowMap = computed(() => {
  const map = new Map()
  ;(props.tickets || []).forEach(t => {
    if (t) map.set(t.id, getSettlementInfo(t))
  })
  return map
})

const rowSettlement = (t) =>
  settlementInfoByRowMap.value.get(t?.id) || getSettlementInfo(t)

const openRowSettlement = (t, idx = 0) => {
  closeLocalPopovers()
  emit('toggle-drop', null)
  emit('open-settlement', {
    ...t,
    __displayCode: getTicketIdDisplay(t, idx),
    __rowModule: resolveRowModule(t)
  })
}

const jumpToRowBilling = (t, idx = 0) => {
  closeLocalPopovers()
  emit('toggle-drop', null)
  emit('jump-to-billing', {
    ticket: t,
    displayCode: getTicketIdDisplay(t, idx),
    module: resolveRowModule(t)
  })
}

// --- LOGIKA: WYMAGA UWAGI ---
const activeAttentionTicketId = ref(null)
const attentionForm = ref({ note: '' })
const quickAttentionReasons = ['Brak raportu!', 'Brak rozliczenia!', 'Brak zdjęć / logów', 'Pilny kontakt!']

const getAttentionState = (t) => {
  const st = String(t.attention_status || '').toUpperCase().trim()
  if (st === 'ACTIVE' || st === 'LATER' || st === 'DONE') return st
  if (t.requires_attention === true || t.requires_attention === 'TAK') return 'ACTIVE'
  return ''
}

const openAttentionPopover = (t) => {
  activeTechDropId.value = null
  activeScheduleTicketId.value = null
  if (activeAttentionTicketId.value === t.id) {
    activeAttentionTicketId.value = null
    return
  }
  attentionForm.value = { note: t.attention_note || '' }
  activeAttentionTicketId.value = t.id
}

const persistAttention = (t, status, note) => {
  t.attention_status = status
  t.attention_note = note
  if (status === 'ACTIVE') {
    t.attention_by = formatAccountName(authStore.user?.username || authStore.user?.email)
  }

  const payload = {
    ticketId: t.id || t.ticket_code || t.ticket_number,
    attention_status: status,
    attention_note: note,
    attention_by: t.attention_by || ''
  }

  if (typeof store.updateTicketAttention === 'function') {
    store.updateTicketAttention(payload)
  }
  emit('update-attention', payload)
  activeAttentionTicketId.value = null
}

const saveAttentionFlag = (t) => {
  const cleanNote = attentionForm.value.note.trim() || 'Wymaga weryfikacji'
  persistAttention(t, 'ACTIVE', cleanNote)
}

const clearAttentionFlag = (t) => {
  persistAttention(t, '', '')
}

const handleUserAttentionAction = (t, newStatus) => {
  persistAttention(t, newStatus, t.attention_note || '')
}

const activeScheduleTicketId = ref(null)
const scheduleForm = ref({ date: '', tech: '', mode: 'NEW' })

const availableScheduleTechs = computed(() => {
  return scheduleStore.techList.length > 0 ? scheduleStore.techList : (store.techList || [])
})

const parseScheduleTimestamp = (raw) => {
  if (!raw) return 0
  const str = String(raw).trim()
  const direct = new Date(str).getTime()
  if (!isNaN(direct)) return direct

  const plMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)
  if (plMatch) {
    return new Date(Number(plMatch[3]), Number(plMatch[2]) - 1, Number(plMatch[1])).getTime()
  }
  return 0
}

// Zbuforowany indeks O(1) wszystkich wizyt w harmonogramie wg ID zlecenia (zamiast 7x filtrowania w każdym wierszu)
const scheduleEventsByTicketMap = computed(() => {
  const map = new Map()
  ;(scheduleStore.events || []).forEach(ev => {
    const evTid = String(ev.ticket_id || '').replace(/^#/, '').toLowerCase().trim()
    if (!evTid || evTid === 'null' || evTid === 'undefined') return
    if (!map.has(evTid)) map.set(evTid, [])
    map.get(evTid).push(ev)
  })
  map.forEach((arr) => {
    arr.sort((a, b) => {
      const diff = parseScheduleTimestamp(b.start_time) - parseScheduleTimestamp(a.start_time)
      return diff !== 0 ? diff : (parseScheduleTimestamp(b.created_at) - parseScheduleTimestamp(a.created_at))
    })
  })
  return map
})

const getTicketScheduleEvents = (t) => {
  const ids = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
    .filter(Boolean)
    .map(v => String(v).replace(/^#/, '').toLowerCase().trim())

  const seen = new Set()
  const out = []
  ids.forEach(k => {
    const arr = scheduleEventsByTicketMap.value.get(k)
    if (arr) {
      arr.forEach(ev => {
        if (!seen.has(ev.id)) {
          seen.add(ev.id)
          out.push(ev)
        }
      })
    }
  })
  return out
}

// Najnowsza wizyta wyświetlana na głównej pigułce
const getTicketScheduleEvent = (t) => {
  const all = getTicketScheduleEvents(t)
  return all.length > 0 ? all[0] : null
}

const formatScheduleDate = (startTime) => {
  const ts = parseScheduleTimestamp(startTime)
  if (!ts) return String(startTime || '').split('T')[0]
  return new Date(ts).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })
}

const formatScheduleDateFull = (startTime) => {
  const ts = parseScheduleTimestamp(startTime)
  if (!ts) return String(startTime || '').split('T')[0] || '-'
  return new Date(ts).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const getEventTechName = (ev) => {
  if (ev?.extendedProps?.technicianName && ev.extendedProps.technicianName !== 'BRAK') {
    return ev.extendedProps.technicianName
  }
  return getTechDisplayName(ev?.technician_id) || 'Brak technika'
}

const toInputDateStr = (rawDate) => {
  const ts = parseScheduleTimestamp(rawDate)
  const d = ts ? new Date(ts) : new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const resolveTechValue = (techRaw) => {
  if (!techRaw) return ''
  const matched = availableScheduleTechs.value.find(
    x => String(x.id || '') === String(techRaw) || String(x.name || x).toLowerCase().trim() === String(techRaw).toLowerCase().trim()
  )
  return matched ? (matched.id || matched.name || matched) : techRaw
}

const quickPopoverTechOptions = computed(() => {
  if (!isTechnician.value) return availableScheduleTechs.value
  const own = availableScheduleTechs.value.filter(t => isMyTechRecord(t))
  if (own.length > 0) return own
  const fallbackVal = myTechId.value || myTechName.value
  return fallbackVal ? [{ id: fallbackVal, name: myTechName.value || fallbackVal }] : []
})

const canEditLatestScheduleEvent = (t) => {
  const latest = getTicketScheduleEvent(t)
  if (!latest) return false
  if (!isTechnician.value) return true
  return isMyTechRecord(latest.technician_id || latest.extendedProps?.technicianName || '')
}

const switchScheduleMode = (t, mode) => {
  const latest = getTicketScheduleEvent(t)
  const ownTechVal = resolveTechValue(myTechId.value || myTechName.value)
  if (mode === 'EDIT' && latest && canEditLatestScheduleEvent(t)) {
    scheduleForm.value = {
      mode: 'EDIT',
      date: toInputDateStr(latest.start_time),
      tech: isTechnician.value ? ownTechVal : resolveTechValue(latest.technician_id || t.technician_id || '')
    }
  } else {
    scheduleForm.value = {
      mode: 'NEW',
      date: toInputDateStr(new Date()),
      tech: isTechnician.value ? ownTechVal : resolveTechValue(t.technician_id || latest?.technician_id || '')
    }
  }
}

const openQuickSchedule = (t) => {
  activeAttentionTicketId.value = null
  activeTechDropId.value = null
  emit('toggle-drop', null)

  if (activeScheduleTicketId.value === t.id) {
    activeScheduleTicketId.value = null
    return
  }

  const latest = getTicketScheduleEvent(t)
  if (!latest || !canEditLatestScheduleEvent(t)) {
    switchScheduleMode(t, 'NEW')
  } else {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const isPastVisit = parseScheduleTimestamp(latest.start_time) < todayStart.getTime()
    switchScheduleMode(t, isPastVisit ? 'NEW' : 'EDIT')
  }

  activeScheduleTicketId.value = t.id
}

const saveQuickSchedule = (t) => {
  if (!scheduleForm.value.date) return

  const latest = getTicketScheduleEvent(t)
  const isEdit = scheduleForm.value.mode === 'EDIT' && latest && canEditLatestScheduleEvent(t)
  const finalTech = isTechnician.value
    ? resolveTechValue(myTechId.value || myTechName.value)
    : scheduleForm.value.tech
  if (isTechnician.value && !finalTech) return

  const shortQp = getShortQp(t.qp_id || t.station_id)
  const titleParts = [shortQp !== '-' ? shortQp : '', t.city || '', t.title || t.subject || ''].filter(Boolean)

  scheduleStore.saveEventToCloud({
    id: isEdit ? latest.id : 'temp_' + Date.now(),
    ticket_id: String(t.id || t.ticket_code || t.ticket_number || ''),
    technician_id: finalTech,
    title: isEdit ? latest.title : (titleParts.join(' • ') || 'Wizyta serwisowa'),
    description: isEdit ? latest.description : (t.description || ''),
    start_time: `${scheduleForm.value.date}T08:00:00`,
    end_time: `${scheduleForm.value.date}T16:00:00`,
    event_type: isEdit ? latest.event_type : 'service',
    event_subtype: isEdit ? latest.event_subtype : (t.category || 'Awaria'),
    all_day: 'NIE'
  })

  activeScheduleTicketId.value = null
}

const activeTechDropId = ref(null)

const closeLocalPopovers = () => {
  activeScheduleTicketId.value = null
  activeAttentionTicketId.value = null
  activeTechDropId.value = null
  activeReportsTicketId.value = null
}

defineExpose({ openReportGeneratorByCode })

onMounted(() => {
  if (scheduleStore.events.length === 0) {
    scheduleStore.fetchScheduleData()
  }
  window.addEventListener('click', closeLocalPopovers)
})

onUnmounted(() => {
  window.removeEventListener('click', closeLocalPopovers)
})

const isAllSelected = computed(() => props.tickets.length > 0 && props.selectedIds.length === props.tickets.length)

const getShortQp = (rawQp) => {
  if (!rawQp) return '-'
  const str = String(rawQp).trim()
  const firstDash = str.indexOf('-')
  if (firstDash === -1) return str
  const secondDash = str.indexOf('-', firstDash + 1)
  if (secondDash !== -1) return str.substring(0, secondDash)
  return str
}

const isUuidString = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || '').trim())

const getTicketIdDisplay = (t, idx) => {
  if (!t) return '-'
  const mYr = String(t.created_at || '').match(/^(\d{4})[-./]/)
  const yr = mYr ? parseInt(mYr[1], 10) : new Date().getFullYear()

  if (t.ekoen_code && !/^EE_\d+$/i.test(t.ekoen_code)) return t.ekoen_code
  const tNum = String(t.ticket_number || '').trim()
  if (/^EKO-\d{4}-\d+/i.test(tNum)) return tNum

  const isEkoenTicket = (store.activeModule === 'ekoen') || (store.activeModule === 'historia' && (tNum.includes('EKOEN') || !t.ticket_code))
  if (isEkoenTicket) {
    const mEe = String(t.ekoen_code || tNum).match(/^EE_(\d+)$/i)
    if (mEe) return `EKO-${yr}-${String(parseInt(mEe[1], 10)).padStart(3, '0')}`
    if (tNum && !isUuidString(tNum)) return tNum
    return `EKO-${yr}-${String(idx + 1).padStart(3, '0')}`
  }

  const fallbackId = !isUuidString(t.id) ? String(t.id || '').trim() : ''
  return t.ticket_code || tNum || fallbackId || `AC-${yr}-${String(idx + 1).padStart(3, '0')}`
}

const getAxonUrl = (t) => {
  if (store.activeModule === 'ekoen') return null
  const num = String(t.ticket_code || t.ticket_number || t.id || '').trim()
  const up = num.toUpperCase()
  if (!num || up.includes('EKOEN') || up.startsWith('EE_') || up.startsWith('EKO-')) return null
  return `https://axon-connect.ekoenergetyka.com.pl/admin/service-jobs/${encodeURIComponent(num)}`
}

const getEosUrl = (t) => {
  const shortQp = getShortQp(t.qp_id || t.station_id)
  if (!shortQp || shortQp === '-') return null
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(shortQp)}`
}

// --- TECHNIK: CZARNE LITERY + ZMIANA INLINE ---
const hexToRgba = (hex, alpha) => {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return `rgba(148, 163, 184, ${alpha})`
  let c = hex.substring(1).trim()
  if (c.length === 3) c = c.split('').map(x => x + x).join('')
  if (c.length !== 6) return `rgba(148, 163, 184, ${alpha})`
  const num = parseInt(c, 16)
  if (isNaN(num)) return `rgba(148, 163, 184, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const techLookupMap = computed(() => {
  const map = new Map()
  availableScheduleTechs.value.forEach(t => {
    const nm = String(t.name || t || '').toLowerCase().trim()
    const tid = String(t.id || '').toLowerCase().trim()
    if (nm) map.set(nm, t)
    if (tid) map.set(tid, t)
  })
  return map
})

const findTechObj = (techId) => {
  if (!techId || !String(techId).trim()) return null
  return techLookupMap.value.get(String(techId).toLowerCase().trim()) || null
}

const getTechDisplayName = (techId) => {
  if (!techId || !String(techId).trim()) return ''
  const obj = findTechObj(techId)
  return formatAccountName(obj ? (obj.name || obj) : String(techId).trim())
}

const getTechPillStyle = (techId) => {
  if (!techId || !String(techId).trim()) {
    return isDark.value
      ? { backgroundColor: '#0f172a', color: '#94a3b8', borderColor: '#334155' }
      : { backgroundColor: '#ffffff', color: '#64748b', borderColor: '#e2e8f0' }
  }
  const obj = findTechObj(techId)
  const techColor = obj?.zone_color || obj?.color || '#94a3b8'
  return {
    backgroundColor: hexToRgba(techColor, isDark.value ? 0.28 : 0.25),
    color: isDark.value ? '#f8fafc' : '#0f172a',
    borderColor: hexToRgba(techColor, 0.6)
  }
}

const toggleTechDrop = (ticketId) => {
  activeScheduleTicketId.value = null
  activeAttentionTicketId.value = null
  emit('toggle-drop', null)
  activeTechDropId.value = activeTechDropId.value === ticketId ? null : ticketId
}

const selectTechnician = (t, techName) => {
  activeTechDropId.value = null
  emit('change-tech', t, techName)
}

// --- PRZEKAZANIE DO AXON CONNECT (ZAKŁADKA EKOEN) ---
const editingAxonLinkId = ref(null)
const axonIdDrafts = ref({})

const isForwardedToAxon = (t) => {
  return t.forwarded_to_axon === true || String(t.forwarded_to_axon || '').toUpperCase() === 'TAK' || Boolean(t.axon_ticket_id)
}

const getDraftAxonId = (t) => {
  if (axonIdDrafts.value[t.id] !== undefined) return axonIdDrafts.value[t.id]
  return t.axon_ticket_id || ''
}

const setDraftAxonId = (ticketId, val) => {
  axonIdDrafts.value[ticketId] = val
}

const extractCleanAxonId = (raw) => {
  const str = String(raw || '').trim()
  if (!str) return ''
  const urlMatch = str.match(/service-jobs\/([A-Za-z0-9_-]+)/i)
  if (urlMatch && urlMatch[1]) return urlMatch[1]
  return str.replace(/^#/, '').trim()
}

const initiateAxonForward = (t, idx) => {
  t.forwarded_to_axon = 'TAK'
  axonIdDrafts.value[t.id] = t.axon_ticket_id || ''
  editingAxonLinkId.value = t.id

  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketIdDisplay(t, idx),
    forwarded_to_axon: 'TAK',
    axon_ticket_id: t.axon_ticket_id || ''
  }
  store.updateEkoenAxonTransfer(payload)
  emit('update-axon-transfer', payload)
}

const startEditAxonId = (t) => {
  axonIdDrafts.value[t.id] = t.axon_ticket_id || ''
  editingAxonLinkId.value = t.id
}

const saveAxonIdForEkoen = (t, idx) => {
  const cleanId = extractCleanAxonId(getDraftAxonId(t))
  t.forwarded_to_axon = 'TAK'
  t.axon_ticket_id = cleanId
  if (cleanId) editingAxonLinkId.value = null

  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketIdDisplay(t, idx),
    forwarded_to_axon: 'TAK',
    axon_ticket_id: cleanId
  }
  store.updateEkoenAxonTransfer(payload)
  emit('update-axon-transfer', payload)
}

const cancelAxonForward = (t, idx) => {
  t.forwarded_to_axon = ''
  t.axon_ticket_id = ''
  delete axonIdDrafts.value[t.id]
  editingAxonLinkId.value = null

  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketIdDisplay(t, idx),
    forwarded_to_axon: '',
    axon_ticket_id: ''
  }
  store.updateEkoenAxonTransfer(payload)
  emit('update-axon-transfer', payload)
}

const getStatusColorClass = (statusVal) => {
  let sValLow = String(statusVal || '').toLowerCase()
  if (sValLow === 'nowe' || sValLow === 'nowy') return 'bg-pink-50 text-pink-600 border-pink-200 hover:bg-pink-100'
  if (sValLow.includes('części') || sValLow.includes('czesci')) return 'bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100'
  if (sValLow.includes('realizacj')) return 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'
  if (sValLow.includes('wykonano')) return 'bg-[#f0f7f1] text-[#58b347] border-[#58b347]/30 hover:bg-[#eaf5e9]'
  if (sValLow.includes('wstępnie rozlicz') || sValLow.includes('wstepnie rozlicz')) return 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'
  if (sValLow.includes('rozliczone')) return 'bg-green-50 text-green-700 border-green-300 hover:bg-green-100'
  return 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 hover:text-slate-600'
}

const copyTrackingNumber = (trackingVal) => {
  if (!trackingVal) return
  emit('copy', trackingVal)
}

const getParsedPartsBlocks = (rawInfo, reqStatus) => {
  if (!rawInfo && !reqStatus) return []
  let infoBlocks = rawInfo ? String(rawInfo).split(/(?=Indeks:)/i) : []
  if (infoBlocks.length === 0 && rawInfo) infoBlocks = [String(rawInfo)]
  infoBlocks = infoBlocks.map(b => b.trim()).filter(Boolean)
  const statusBlocks = reqStatus ? String(reqStatus).split(/\n/).map(s => s.trim()).filter(Boolean) : []

  const blocks = []
  const maxLen = Math.max(infoBlocks.length, statusBlocks.length)

  for (let i = 0; i < maxLen; i++) {
    const rawStat = statusBlocks[i] || ''
    const cleanStat = rawStat.toUpperCase()
    let statusColor = 'bg-slate-100 text-slate-600 border-slate-200'
    if (cleanStat) {
      if (cleanStat.includes('WYDA') || cleanStat.includes('WYSŁA')) statusColor = 'bg-blue-50 text-blue-700 border-blue-200'
      else if (cleanStat.includes('ODBIORU') || cleanStat.includes('ZIELONA')) statusColor = 'bg-green-50 text-green-700 border-green-200'
      else if (cleanStat.includes('KOMPLETACJA') || cleanStat.includes('WSTRZYMANE')) statusColor = 'bg-purple-50 text-purple-700 border-purple-200'
      else if (cleanStat.includes('BRAK')) statusColor = 'bg-red-50 text-red-700 border-red-200'
    }

    const lines = []
    let trackingLabel = ''
    let trackingCopyVal = ''

    ;(infoBlocks[i] || '').split('\n').forEach(rawLine => {
      const line = rawLine.trim()
      if (!line) return
      if (line.toLowerCase().startsWith('list przewozowy:')) {
        trackingLabel = line
        const afterColon = line.replace(/^list przewozowy:\s*/i, '').trim()
        // Wyciąga sam numer listu przewozowego do wygodnego wklejenia na stronie kuriera (np. 190621184)
        const parts = afterColon.split(/\s+/)
        trackingCopyVal = parts.length > 1 ? parts[parts.length - 1] : afterColon
      } else {
        lines.push({
          text: line,
          isIndex: line.toLowerCase().startsWith('indeks:')
        })
      }
    })

    blocks.push({
      status: rawStat,
      statusColor,
      lines,
      trackingLabel,
      trackingCopyVal
    })
  }

  return blocks
}
</script>