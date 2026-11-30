<template>
  <div class="px-8 pt-4 pb-8 flex-1 flex flex-col relative shrink-0">
    
    <div v-if="isLoading && (!groupedBillings || groupedBillings.length === 0)" class="p-12 text-center text-slate-400 font-bold bg-white rounded-2xl border border-slate-200 shadow-sm w-full animate-pulse">
      Ładowanie bilingów...
    </div>
    
    <div v-else-if="groupedBillings.length === 0" class="p-12 text-center text-slate-400 font-bold bg-white rounded-2xl border border-slate-200 shadow-sm w-full">
      Brak zgłoszeń oczekujących na rozliczenie.
    </div>
    
    <div v-else class="w-full flex flex-col gap-4 relative z-10 pb-32">
      
      <div v-for="group in groupedBillings" :key="group.key" 
           class="group w-full flex flex-col bg-white border rounded-2xl shadow-sm transition-all duration-300"
           :class="getGroupContainerClass(group)">
        
        <!-- Nagłówek Akordeonu -->
        <div @click="handleToggleAccordion(group.key)" 
             class="flex items-center justify-between p-4 cursor-pointer select-none transition-colors rounded-t-2xl acc-header"
             :class="getGroupHeaderClass(group)">
          
          <!-- Lewa Strona -->
          <div class="flex items-center gap-4 flex-1 min-w-0 pr-4 pointer-events-none">
            <div class="w-10 h-10 rounded-xl flex items-center justify-center font-black shadow-sm border shrink-0" :class="getGroupIconClass(group)">
              <svg v-if="group.key === '9999-99'" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <svg v-else-if="group.key === '9999-98'" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4Z"/></svg>
              <svg v-else class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <div class="flex flex-col min-w-0">
              <h3 class="text-sm font-black tracking-tight uppercase truncate" :class="getGroupTextClass(group)">{{ group.label }}</h3>
              <span class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5 whitespace-nowrap">{{ group.items.length }} ZGŁOSZEŃ W GRUPIE</span>
            </div>
          </div>

          <!-- Środek (Średnia) -->
          <div class="hidden md:flex flex-col justify-center shrink-0 w-[240px] xl:w-[280px] px-6 border-l border-slate-200/50 pointer-events-none whitespace-nowrap">
              <span class="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-0.5 truncate w-full">Średnia wartość na zgłoszenie</span>
              <div class="flex items-center gap-2">
                  <svg class="w-4 h-4 text-slate-300 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
                  <span class="text-[13px] font-black text-slate-600 tracking-tight">{{ getGroupAvg(group) }}</span>
              </div>
          </div>

          <!-- Prawa Strona -->
          <div class="flex items-center justify-end gap-4 shrink-0 w-[220px] xl:w-[260px] pointer-events-none border-l border-slate-200/50 pl-6 whitespace-nowrap">
            <div class="flex flex-col items-end">
               <div class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">ROZLICZONO: <span class="text-slate-700 font-black">{{ group.settledCount }} / {{ group.items.length }}</span></div>
               <div class="flex items-center gap-2 mt-1 z-10 relative pointer-events-auto">
                   <span class="text-[14px] font-black pointer-events-none tracking-tight" :class="group.key === '9999-99' ? 'text-orange-500' : 'text-[#58b347]'">{{ getGroupTotal(group) }}</span>
                   <button @click.stop="$emit('toggle-currency', group.key)" class="text-[9px] font-black uppercase tracking-widest border rounded-md px-1.5 py-0.5 shadow-sm transition-colors shrink-0" :class="getCurrencyBtnClass(group.key)">
                      {{ getCurrencyCode(group.key) === 'EUR' ? '€ ➔ PLN' : 'PLN ➔ €' }}
                   </button>
               </div>
            </div>
            <div class="flex items-center justify-center w-8 h-8 rounded-full border transition-all duration-300 group-hover:bg-white group-hover:shadow-sm ml-1 shrink-0" :class="getGroupChevronClass(group)">
              <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>
        </div>

        <!-- Tabela Wewnątrz: LAZY-LOADING DOM -->
        <div class="transition-all duration-300 ease-in-out grid" :style="openAccordions.includes(group.key) ? 'grid-template-rows: 1fr;' : 'grid-template-rows: 0fr;'">
          <div class="overflow-hidden min-w-0 rounded-b-2xl bg-[#f8fafc]">
            <!-- Renderujemy strukturę tabeli dopiero, kiedy dany miesiąc zostanie rozwinięty by nie dławić Vue -->
            <div v-if="renderedGroups.has(group.key) || openAccordions.includes(group.key) || groupedBillings.length === 1" class="w-full overflow-x-auto billings-custom-scrollbar border-t border-slate-100/80">
              <table class="w-full min-w-[1140px] text-left border-collapse table-fixed select-none">
                <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <tr>
                    <th v-for="(col, idx) in visibleColumns" :key="col.id" 
                        :draggable="!col.locked"
                        @dragstart="$emit('drag-start', idx)"
                        @dragover.prevent
                        @drop="$emit('drop-col', idx)"
                        :style="col.width === 'auto' ? '' : `width: ${col.width};`" 
                        class="py-3.5 px-3 border-r border-slate-100 last:border-none cursor-pointer hover:bg-slate-100 transition-colors" 
                        @click="col.sortable ? $emit('sort', col.id) : null">
                      
                      <div class="flex items-center justify-between w-full pointer-events-none">
                        <div v-if="col.id === 'selection'" class="flex items-center justify-center w-full pointer-events-auto">
                          <div @click.stop="$emit('toggle-select-all-in-group', group)" class="w-1.5 h-5 rounded-full cursor-pointer transition-all" :class="isAllSelected(group) ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-300 hover:bg-slate-400'"></div>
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
                <tbody class="text-xs divide-y divide-slate-100 bg-white">
                  <template v-for="(item, idx) in group.items" :key="item.id">
                  <tr
                    @click="getItemVisits(item).length > 1 ? toggleRowVisits(item.id) : null"
                    class="hover:bg-slate-50/80 transition-colors group/row"
                    :class="[
                      getRowHighlightClass(item, idx),
                      getItemVisits(item).length > 1 ? 'cursor-pointer' : '',
                      expandedRowIds.has(item.id) ? '!bg-[#f0f7f1]/50' : ''
                    ]"
                  >
                    <td v-for="col in visibleColumns" :key="col.id" class="py-3.5 px-3 border-r border-slate-50 last:border-r-0 align-middle overflow-hidden">
                      
                      <!-- Checkbox -->
                      <div v-if="col.id === 'selection'" class="flex items-center justify-center">
                        <div @click.stop="$emit('toggle-select', item.id)" class="w-1.5 h-6 rounded-full cursor-pointer transition-all" :class="selectedIds.includes(item.id) ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-200 group-hover/row:bg-slate-300'"></div>
                      </div>

                      <!-- Akcje / Weryfikuj -->
                      <div v-else-if="col.id === 'actions'" class="flex items-center justify-center w-full">
                        <button @click.stop="$emit('open-settlement', item.id)" class="border font-extrabold px-3 py-1.5 rounded-xl text-[10px] uppercase tracking-widest transition-all shadow-2xs w-full flex items-center justify-center gap-1.5 cursor-pointer" :class="getActionBtnClass(item)">
                          {{ getActionBtnText(item) }}
                          <svg v-if="isSettledItem(item) && item.billing_state !== 'CORRECTED'" class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
                          <svg v-else-if="item.billing_state === 'CORRECTED'" class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 22h6a2 2 0 0 0 2-2V7l-5-5H6a2 2 0 0 0-2 2v10"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10.4 12.6a2 2 0 1 1 3 3L8 21l-4 1 1-4Z"/></svg>
                          <svg v-else class="w-3.5 h-3.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="9 18 15 12 9 6"/></svg>
                        </button>
                      </div>

                      <!-- Status + Ponowna wizyta -->
                      <div v-else-if="col.id === 'status'" class="flex flex-col items-start gap-1">
                        <span class="px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 border shadow-2xs whitespace-nowrap" :class="getStatusBadgeMeta(item).boxClass">
                          <span class="w-1.5 h-1.5 rounded-full shrink-0" :class="getStatusBadgeMeta(item).dotClass"></span>
                          {{ getStatusBadgeMeta(item).label }}
                        </span>
                        <span
                          v-if="getBillingSummary(item).revisit"
                          class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200 text-[8.5px] font-black uppercase tracking-wider whitespace-nowrap"
                        >
                          Ponowna wizyta!
                        </span>
                      </div>

                      <!-- ID Zgłoszenia + Przełącznik pod-akordeonu wizyt -->
                      <div v-else-if="col.id === 'ticket_id'" class="flex flex-col items-start gap-1 min-w-0">
                        <span @click.stop="$emit('copy', item.ticket_id)" class="font-black text-slate-800 text-sm cursor-pointer hover:text-[#58b347] block truncate max-w-full" title="Kopiuj ID">{{ item.ticket_id || '-' }}</span>
                        <button
                          v-if="getItemVisits(item).length > 1"
                          type="button"
                          @click.stop="toggleRowVisits(item.id)"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
                          :class="expandedRowIds.has(item.id)
                            ? 'bg-[#58b347] text-white border-[#58b347] shadow-2xs'
                            : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'"
                          title="Rozwiń szczegóły poszczególnych wizyt"
                        >
                          <span>Wizyty: {{ getItemVisits(item).length }}</span>
                          <svg class="w-2.5 h-2.5 transition-transform duration-200" :class="expandedRowIds.has(item.id) ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="6 9 12 15 18 9"/></svg>
                        </button>
                      </div>

                      <!-- Stacja i Klient -->
                      <div v-else-if="col.id === 'station'" class="min-w-0">
                         <div @click.stop="$emit('copy', item.qp)" class="font-black text-slate-800 mb-0.5 cursor-pointer hover:text-[#58b347] block truncate max-w-full" title="Kopiuj Stację">{{ item.qp || '-' }}</div>
                         <div @click.stop="$emit('copy', item.client)" class="text-[10px] font-bold text-slate-500 uppercase tracking-wider cursor-pointer hover:text-[#58b347] block truncate max-w-full" :title="item.client ? `${item.client} (kliknij, aby skopiować)` : ''">{{ item.client || '-' }}</div>
                      </div>

                      <!-- Data realizacji / rozliczenia (bez zależności od zamknięcia w AC) -->
                      <div v-else-if="col.id === 'closed_date'">
                        <div class="font-bold text-xs text-slate-700">{{ getEffectiveDateText(item) }}</div>
                        <div v-if="item.created_at || item.created_date || item.start_datetime" class="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest">
                          Utw: {{ formatDate(item.created_at || item.created_date || item.start_datetime) }}
                        </div>
                      </div>

                      <!-- TECHNIK: Spójna pigułka (ciemny tekst + kolor tła technika) -->
                      <div v-else-if="col.id === 'technician'">
                        <span
                          class="inline-block px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-wider uppercase border truncate w-full shadow-2xs text-center pointer-events-none"
                          :class="item.technician ? 'text-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'"
                          :style="item.technician ? getTechPillStyle(item.technician) : ''"
                          :title="item.technician"
                        >
                          {{ item.technician || 'Brak technika' }}
                        </span>
                      </div>

                      <!-- ZAKRES / LOGISTYKA (pozycje cennika, oferta OES, trasa, km, nocleg) -->
                      <div v-else-if="col.id === 'details'" class="flex flex-col gap-0.5 min-w-0">
                        <div class="text-[11px] font-bold text-slate-700 truncate" :title="getBillingSummary(item).detailsPrimary">
                          {{ getBillingSummary(item).detailsPrimary || '-' }}
                        </div>
                        <div v-if="getBillingSummary(item).detailsSecondary" class="text-[10px] font-semibold text-slate-400 truncate" :title="getBillingSummary(item).detailsSecondary">
                          {{ getBillingSummary(item).detailsSecondary }}
                        </div>
                      </div>

                      <!-- KWOTA / TRYB (EEP EUR lub EKOEN PLN + kontrola FV + skrót do Raportu PDF) -->
                      <div v-else-if="col.id === 'amount'" class="flex items-center justify-between gap-1.5">
                        <div class="flex flex-col min-w-0">
                          <div class="flex items-center gap-1.5">
                            <span
                              class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider border shrink-0"
                              :class="getBillingSummary(item).mode === 'EKOEN'
                                ? 'bg-sky-50 text-sky-700 border-sky-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                            >
                              {{ getBillingSummary(item).mode }}
                            </span>
                            <span class="font-black font-mono text-xs text-slate-800 truncate">
                              {{ getBillingSummary(item).amountText }}
                            </span>
                          </div>
                          <div class="flex items-center gap-1.5 mt-0.5">
                            <span
                              v-if="getBillingSummary(item).fvBadge"
                              class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border shrink-0"
                              :class="getBillingSummary(item).fvIssued
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-100 text-amber-800 border-amber-300'"
                            >
                              {{ getBillingSummary(item).fvBadge }}
                            </span>
                            <span v-if="getBillingSummary(item).subText" class="text-[9.5px] font-bold text-slate-400 truncate">
                              {{ getBillingSummary(item).subText }}
                            </span>
                          </div>
                        </div>

                        <a
                          v-if="getBillingSummary(item).reportUrl"
                          :href="getBillingSummary(item).reportUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          @click.stop
                          class="px-1.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-black uppercase shrink-0 transition-colors"
                          title="Otwórz podpisany Raport PDF"
                        >
                          PDF
                        </a>
                      </div>

                    </td>
                  </tr>

                  <!-- ZAGNIEŻDŻONY AKORDEON: ROZBICIE NA POSZCZEGÓLNE WIZYTY (WIZYTA I, II, III...) -->
                  <tr v-if="expandedRowIds.has(item.id) && getItemVisits(item).length > 1" class="bg-slate-50/80">
                    <td :colspan="visibleColumns.length" class="p-0 border-b border-slate-200/80">
                      <div class="px-6 py-3.5 ml-6 border-l-2 border-[#58b347]/40 flex flex-col gap-2">
                        <div class="flex items-center justify-between gap-3 pb-1">
                          <span class="text-[10px] font-black uppercase tracking-widest text-slate-500">
                            Rozbicie na wizyty ({{ getItemVisits(item).length }}) — Zgłoszenie #{{ item.ticket_id }} • {{ item.qp || '-' }}
                          </span>
                          <button
                            type="button"
                            @click.stop="$emit('open-settlement', item.id)"
                            class="text-[10px] font-black uppercase tracking-wider text-[#58b347] hover:underline cursor-pointer"
                          >
                            Edytuj wizyty w kalkulatorze →
                          </button>
                        </div>

                        <div
                          v-for="v in getItemVisits(item)"
                          :key="v.key"
                          class="bg-white border border-slate-200/90 rounded-xl px-4 py-2.5 shadow-2xs grid grid-cols-1 md:grid-cols-12 items-center gap-3"
                        >
                          <!-- Numer wizyty i data -->
                          <div class="md:col-span-3 flex items-center gap-2.5 min-w-0">
                            <span class="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 border border-violet-200 text-[9.5px] font-black uppercase tracking-wider shrink-0">
                              Wizyta {{ v.label }}
                            </span>
                            <span class="font-bold text-xs text-slate-700 whitespace-nowrap">{{ v.date }}</span>
                            <span v-if="v.type" class="text-[9.5px] font-bold text-slate-400 uppercase truncate">{{ v.type }}</span>
                          </div>

                          <!-- Serwisant -->
                          <div class="md:col-span-2 min-w-0">
                            <span
                              class="inline-block px-2.5 py-1 rounded-lg text-[9.5px] font-black tracking-wider uppercase border truncate max-w-full text-center"
                              :class="v.tech ? 'text-slate-700' : 'text-slate-400 bg-slate-50 border-slate-200'"
                              :style="v.tech ? getTechPillStyle(v.tech) : ''"
                            >
                              {{ v.tech || 'Brak technika' }}
                            </span>
                          </div>

                          <!-- Zakres czynności / Trasa / Notatka z wizyty -->
                          <div class="md:col-span-5 min-w-0 flex flex-col">
                            <span class="text-[11px] font-bold text-slate-700 truncate" :title="v.scopeText">{{ v.scopeText }}</span>
                            <span v-if="v.notes" class="text-[10px] font-medium text-slate-400 truncate mt-0.5" :title="v.notes">{{ v.notes }}</span>
                          </div>

                          <!-- Kwota cząstkowa za wizytę + status + PDF -->
                          <div class="md:col-span-2 flex items-center justify-end gap-2 shrink-0">
                            <span
                              v-if="v.revisit"
                              class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[8.5px] font-black uppercase"
                            >
                              Ponowna
                            </span>
                            <span class="font-mono font-black text-xs" :class="v.isPreviewOnly ? 'text-slate-400' : 'text-slate-800'">
                              {{ v.amountText }}
                            </span>
                            <a
                              v-if="v.reportUrl"
                              :href="v.reportUrl"
                              target="_blank"
                              rel="noopener noreferrer"
                              @click.stop
                              class="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[9px] font-black uppercase transition-colors"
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
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useMapStore } from '../../stores/useMapStore'
import { useScheduleStore } from '../../stores/useScheduleStore'

const props = defineProps({
  groupedBillings: Array,
  isLoading: Boolean,
  visibleColumns: Array,
  selectedIds: Array,
  currentSort: Object,
  openAccordions: Array
})

const emit = defineEmits([
  'toggle-accordion', 'toggle-currency', 'toggle-select-all-in-group',
  'toggle-select', 'copy', 'open-settlement', 'sort', 'drag-start', 'drop-col'
])

const ROMAN_LABELS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const store = useBillingsStore()
const techniciansStore = useTechniciansStore()
const mapStore = useMapStore()
const scheduleStore = useScheduleStore()

const renderedGroups = ref(new Set())
const expandedRowIds = ref(new Set())

const toggleRowVisits = (itemId) => {
  const next = new Set(expandedRowIds.value)
  if (next.has(itemId)) next.delete(itemId)
  else next.add(itemId)
  expandedRowIds.value = next
}

// Słownik O(1) wizyt z Harmonogramu (dla zleceń jeszcze nierozliczonych, które miały kilka wyjazdów)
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
  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase()
  const rootMode = String(sd?.settlement_mode || item?.settlement_mode || '').toUpperCase() === 'EKOEN' ||
    dispId.startsWith('EE_') || dispId.startsWith('OES/') ? 'EKOEN' : 'EEP'

  // 1. Zapisane wizyty z kalkulatora rozliczeń / generatora raportów
  if (Array.isArray(sd?.visits_array) && sd.visits_array.length > 0) {
    return sd.visits_array.map((v, idx) => {
      const vMode = String(v.settlement_mode || rootMode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
      const label = v.label || ROMAN_LABELS[idx] || String(idx + 1)

      if (vMode === 'EKOEN') {
        const pln = parseFloat(v.total_pln) || 0
        const intPln = parseFloat(v.internal_cost_pln) || 0
        const parts = []
        if (v.offer_number) parts.push(`Oferta: ${v.offer_number}`)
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
          notes: v.notes || '',
          amountText: pln > 0 ? `${pln.toFixed(2)} PLN` : (intPln > 0 ? `Wew: ${intPln.toFixed(2)} zł` : '0.00 PLN'),
          revisit: Boolean(v.status_revisit),
          reportUrl: v.report_url || '',
          isPreviewOnly: false
        }
      }

      let svcEur = 0
      const svcNames = []
      ;(v.selected_services || []).forEach(s => {
        svcEur += (parseFloat(s.price) || 0)
        svcNames.push(s.lp || s.name)
      })
      const rbhQty = parseFloat(v.rbg_qty) || 0
      const rbhEur = rbhQty * (parseFloat(v.rbg_rate) || 0)
      const trEur = v.travel_type === 'ryczalt'
        ? (parseFloat(v.travel_flat) || 0)
        : ((parseFloat(v.travel_km) || 0) * (parseFloat(v.travel_rate) || 0))
      const totalVisitEur = svcEur + rbhEur + trEur

      const scopeParts = []
      if (svcNames.length) scopeParts.push(svcNames.join(', '))
      if (rbhQty > 0) scopeParts.push(`${rbhQty} RBH`)
      if (trEur > 0) scopeParts.push(`Dojazd: €${trEur.toFixed(0)}`)

      return {
        key: v.id || `${item.id}_v_${idx}`,
        label,
        date: formatDate(v.date),
        type: v.type || '',
        tech: v.tech || item.technician || '',
        scopeText: scopeParts.join(' + ') || 'Wizyta serwisowa EEP',
        notes: v.notes || '',
        amountText: `€ ${totalVisitEur.toFixed(2)}`,
        revisit: Boolean(v.status_revisit),
        reportUrl: v.report_url || '',
        isPreviewOnly: false
      }
    })
  }

  // 2. Fallback dla zleceń DO ROZLICZENIA: wizyty przypisane w Harmonogramie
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

  // 3. Fallback z bloków tekstowych "--- WIZYTA I / II ---" w diagnozie
  const rawDiag = String(item?.raw_diagnoza || sd?.raw_diagnoza || '')
  const diagBlocks = rawDiag.split(/---\s*WIZYTA\s+([IVX0-9]+)[^-]*---/i)
  if (diagBlocks.length >= 5) {
    const parsed = []
    for (let i = 1; i < diagBlocks.length; i += 2) {
      const lbl = String(diagBlocks[i] || '').trim()
      const content = String(diagBlocks[i + 1] || '').trim()
      parsed.push({
        key: `${item.id}_diag_${i}`,
        label: lbl || ROMAN_LABELS[parsed.length] || String(parsed.length + 1),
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

// Zbuforowana mapa O(1) dla wszystkich widocznych grup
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

const handleToggleAccordion = (key) => {
  renderedGroups.value.add(key)
  emit('toggle-accordion', key)
}

const isAllSelected = (group) => {
  return group.items.length > 0 && group.items.every(i => props.selectedIds.includes(i.id))
}

const parseSavedJson = (item) => {
  const raw = item?.saved_data
  if (!raw) return null
  if (typeof raw === 'object') return raw
  try { return JSON.parse(raw) } catch (_) { return null }
}

const isPrelim = (item) => {
  const sd = parseSavedJson(item)
  return item.billing_state === 'PRE_SETTLED' ||
    sd?.billing_state === 'PRE_SETTLED' ||
    String(item.billing_status || '').toUpperCase().includes('WSTĘPN') ||
    String(item.status || '').toUpperCase().includes('WSTĘPN') ||
    String(item.ticket_status || '').toUpperCase().includes('WSTĘPN')
}

// Jednoznaczne rozpoznanie, że my już rozliczyliśmy zlecenie (niezależnie od statusu w Axon Connect)
const isSettledItem = (item) => {
  if (isPrelim(item)) return false
  const sd = parseSavedJson(item)
  const combined = [
    item?.billing_state,
    sd?.billing_state,
    item?.billing_status,
    sd?.status_rozliczenia,
    sd?.ticket_status,
    item?.ticket_status,
    item?.status
  ].filter(Boolean).join(' | ').toUpperCase()

  if (
    item?.billing_state === 'SETTLED' ||
    item?.billing_state === 'CORRECTED' ||
    sd?.billing_state === 'SETTLED' ||
    sd?.billing_state === 'CORRECTED' ||
    combined.includes('POPRAWION') ||
    (combined.includes('ROZLICZON') && !combined.includes('NIEROZLICZON'))
  ) {
    return true
  }

  const hasSavedMoney = (parseFloat(sd?.total_eur) > 0 || parseFloat(sd?.total_pln) > 0 || parseFloat(sd?.internal_cost_pln) > 0)
  return hasSavedMoney
}

const formatDate = (dStr) => {
  if (!dStr || dStr === '-' || dStr === 'Brak daty') return '-'
  const str = String(dStr).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-')
    return `${d}.${m}.${y}`
  }
  try {
    const d = new Date(str.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T'))
    if (isNaN(d.getTime())) return str
    return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch (e) {
    return '-'
  }
}

const getEffectiveDateText = (item) => {
  const sd = parseSavedJson(item)
  const visits = Array.isArray(sd?.visits_array) ? sd.visits_array : []
  const lastVisitDate = visits.length > 0 ? visits[visits.length - 1]?.date : ''
  const best = sd?.date || lastVisitDate || item?.date || item?.closed_date || item?.date_closed || item?.end_datetime || item?.updated_at
  const formatted = formatDate(best)
  return formatted !== '-' ? formatted : 'W trakcie / Bieżące'
}

const hexToRgba = (hex, alpha) => {
  if (!hex || !hex.startsWith('#')) return `rgba(var(--ekoen-primary-rgb), ${alpha})`
  let c = hex.substring(1)
  if (c.length === 3) c = c.split('').map(x => x + x).join('')
  const num = parseInt(c, 16)
  if (isNaN(num)) return `rgba(var(--ekoen-primary-rgb), ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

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
  const techColor = techColorLookup.value.get(first) || '#58b347'
  return {
    backgroundColor: hexToRgba(techColor, 0.25),
    borderColor: hexToRgba(techColor, 0.62)
  }
}

const getBillingSummary = (item) => {
  let sd = item?.saved_data
  if (typeof sd === 'string') {
    try { sd = JSON.parse(sd) } catch (e) { sd = null }
  }

  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase()
  const rawMode = String(sd?.settlement_mode || item?.settlement_mode || '').toUpperCase()
  const mode = rawMode === 'EKOEN' || (!rawMode && (dispId.startsWith('EE_') || dispId.startsWith('OES/'))) ? 'EKOEN' : 'EEP'
  const reportUrl = sd?.report_url || item?.report_url || item?.raport_url || ''
  const revisit = String(sd?.status_revisit || '').toUpperCase() === 'TAK' ||
    (Array.isArray(sd?.visits_array) && sd.visits_array.some(v => Boolean(v.status_revisit)))

  if (mode === 'EKOEN') {
    const pln = parseFloat(sd?.total_pln ?? item?.total_pln) || 0
    const intPln = parseFloat(sd?.internal_cost_pln) || 0
    const fvIssued = String(sd?.invoice_issued || '').toUpperCase() === 'TAK'
    const amountText = pln > 0 ? `${pln.toFixed(2)} PLN` : (intPln > 0 ? `Wew: ${intPln.toFixed(2)} zł` : '0.00 PLN')
    const fvBadge = pln > 0 ? (fvIssued ? 'FV: TAK' : 'FV: NIE') : ''

    const logParts = []
    if (sd?.route) logParts.push(sd.route)
    if (parseFloat(sd?.km) > 0) logParts.push(`${sd.km} km`)
    if (String(sd?.lodging || '').toUpperCase() === 'TAK') logParts.push('Nocleg')

    return {
      mode,
      amountText,
      fvBadge,
      fvIssued,
      revisit,
      subText: sd?.offer_number || '',
      detailsPrimary: sd?.offer_number ? `Oferta: ${sd.offer_number}` : (sd?.notes || 'Zlecenie własne EKOEN'),
      detailsSecondary: logParts.join(' • ') || (sd?.notes || ''),
      reportUrl
    }
  }

  const eur = parseFloat(sd?.total_eur ?? item?.total_eur) || 0
  const visitsCount = Array.isArray(sd?.visits_array) ? sd.visits_array.length : 0
  const cleanItems = String(sd?.items_str || '').replace(/---\s*WIZYTA[^-]+---\n?/gi, '').replace(/\n+/g, ' | ').trim()

  return {
    mode: 'EEP',
    amountText: eur > 0 ? `€ ${eur.toFixed(2)}` : '-',
    fvBadge: '',
    fvIssued: false,
    revisit,
    subText: visitsCount > 1 ? `Wizyty: ${visitsCount}` : '',
    detailsPrimary: cleanItems || 'Do weryfikacji cennikowej',
    detailsSecondary: String(sd?.notes || '').replace(/---\s*WIZYTA[^-]+---\n?/gi, '').replace(/\n+/g, ' ').trim(),
    reportUrl
  }
}

const getStatusBadgeMeta = (item) => {
  if (isPrelim(item)) {
    return { label: 'WSTĘPNE', boxClass: 'bg-blue-50 text-blue-600 border-blue-200', dotClass: 'bg-blue-500 animate-pulse' }
  }
  const stUp = String(item?.status || item?.ticket_status || '').toUpperCase()
  if (item?.billing_state === 'CORRECTED' || stUp.includes('POPRAWION')) {
    return { label: 'POPRAWIONE', boxClass: 'bg-indigo-50 text-indigo-700 border-indigo-200', dotClass: 'bg-indigo-500' }
  }
  if (isSettledItem(item)) {
    return { label: 'ROZLICZONE', boxClass: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotClass: 'bg-emerald-500' }
  }
  if (stUp.includes('ANULOW')) {
    return { label: 'ANULOWANE', boxClass: 'bg-red-50 text-red-600 border-red-200', dotClass: 'bg-red-500' }
  }
  return { label: 'DO ROZLICZENIA', boxClass: 'bg-amber-50 text-amber-700 border-amber-200', dotClass: 'bg-amber-500 animate-pulse' }
}

const getRowHighlightClass = (item, idx) => {
  const sum = getBillingSummary(item)
  if (sum.revisit) return 'bg-rose-50/35'
  if (sum.mode === 'EKOEN' && sum.fvBadge === 'FV: NIE') return 'bg-amber-50/30'
  return idx % 2 === 0 ? 'bg-white' : 'bg-[#fafbfc]'
}

const getActionBtnText = (item) => {
  if (item.billing_state === 'CORRECTED') return 'Poprawione'
  if (isSettledItem(item)) return 'Rozliczone'
  if (isPrelim(item)) return 'Weryfikuj'
  return 'Rozlicz'
}

const getActionBtnClass = (item) => {
  if (item.billing_state === 'CORRECTED') return 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100 border-indigo-200'
  if (isSettledItem(item)) return 'text-[#499b3a] bg-[#eaf5e9] hover:bg-[#dceddb] border-[#58b347]/30'
  if (isPrelim(item)) return 'text-blue-600 bg-white hover:bg-blue-50 border-blue-200 hover:border-blue-300'
  return 'text-slate-600 bg-white border-slate-200 hover:bg-[#58b347] hover:text-white hover:border-[#58b347]'
}

const getCurrencyCode = (key) => store.groupCurrency[key] || 'EUR'

const getCurrencyBtnClass = (key) => {
  return getCurrencyCode(key) === 'PLN' ? 'border-[#58b347] text-[#58b347] bg-[#eaf5e9]' : 'border-slate-200 text-slate-400 bg-white hover:text-[#58b347] hover:border-[#58b347]'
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

const getGroupContainerClass = (group) => {
  const isOpen = props.openAccordions.includes(group.key) || props.groupedBillings.length === 1
  if (!isOpen) return 'border-slate-200 hover:border-slate-300'
  if (group.key === '9999-99') return 'border-orange-500 ring-1 ring-orange-500/20 shadow-md'
  if (group.key === '9999-98') return 'border-blue-400 ring-1 ring-blue-400/20 shadow-md'
  return 'border-[#58b347] ring-1 ring-[#58b347]/20 shadow-md'
}

const getGroupHeaderClass = (group) => {
  const isOpen = props.openAccordions.includes(group.key) || props.groupedBillings.length === 1
  if (!isOpen) return 'bg-transparent hover:bg-slate-50'
  if (group.key === '9999-99') return 'bg-orange-500/5'
  if (group.key === '9999-98') return 'bg-blue-50/50'
  return 'bg-[#58b347]/5'
}

const getGroupIconClass = (group) => {
  if (group.key === '9999-99') return 'bg-orange-50 text-orange-500 border-orange-200'
  if (group.key === '9999-98') return 'bg-blue-50 text-blue-500 border-blue-200'
  return 'bg-[#58b347]/10 text-[#58b347] border-[#58b347]/20'
}

const getGroupTextClass = (group) => {
  if (group.key === '9999-99') return 'text-orange-600'
  if (group.key === '9999-98') return 'text-blue-700'
  return 'text-slate-800'
}

const getGroupChevronClass = (group) => {
  const isOpen = props.openAccordions.includes(group.key) || props.groupedBillings.length === 1
  if (!isOpen) return 'text-slate-400 border-slate-200'
  if (group.key === '9999-99') return 'rotate-180 text-orange-500 border-orange-500 bg-white shadow-sm'
  if (group.key === '9999-98') return 'rotate-180 text-blue-500 border-blue-400 bg-white shadow-sm'
  return 'rotate-180 text-[#58b347] border-[#58b347] bg-white shadow-sm'
}
</script>

<style scoped>
.billings-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.billings-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.billings-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.billings-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style><template>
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
        class="billing-card group w-full flex flex-col border rounded-2xl shadow-sm transition-colors duration-200 overflow-hidden"
        :class="getGroupContainerClass(group, gIdx)"
      >

        <!-- =============================================================== -->
        <!-- NAGŁÓWEK AKORDEONU MIESIĄCA / GRUPY (RESPONSYWNY)               -->
        <!-- =============================================================== -->
        <div
          @click="$emit('toggle-accordion', group.key)"
          class="flex flex-wrap lg:flex-nowrap items-center justify-between p-3.5 sm:p-4 cursor-pointer select-none transition-colors gap-3"
          :class="getGroupHeaderClass(group)"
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
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-2.5 min-w-0">
                  <div
                    @click.stop="$emit('toggle-select', item.id)"
                    class="w-1.5 h-6 mt-0.5 rounded-full cursor-pointer transition-all shrink-0"
                    :class="selectedIds.includes(item.id)
                      ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                      : (isDark ? 'bg-slate-700' : 'bg-slate-300')"
                  ></div>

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
                    </div>
                    <div class="text-[11px] font-extrabold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                      {{ item.client || '-' }} • {{ getEffectiveDateText(item) }}
                    </div>
                  </div>
                </div>

                <div class="text-right shrink-0">
                  <div class="font-mono font-black text-xs" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ getSummary(item).amountText }}
                  </div>
                  <span
                    class="inline-block px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border mt-0.5"
                    :class="getSummary(item).mode === 'EKOEN'
                      ? (isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200')
                      : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'"
                  >
                    {{ getSummary(item).mode }}
                  </span>
                </div>
              </div>

              <div v-if="getSummary(item).detailsPrimary" class="text-[11px] truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ getSummary(item).detailsPrimary }}
              </div>

              <div class="flex items-center justify-between gap-2 pt-1.5 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span
                    v-if="item.technician"
                    class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase border truncate max-w-[150px]"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    :style="getTechPillStyle(item.technician)"
                  >
                    {{ item.technician }}
                  </span>

                  <button
                    v-if="getItemVisits(item).length > 1"
                    type="button"
                    @click.stop="toggleRowVisits(item.id)"
                    class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase cursor-pointer"
                    :class="expandedRowIds.has(item.id)
                      ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
                      : (isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200')"
                  >
                    Wizyty ({{ getItemVisits(item).length }})
                  </button>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  <a
                    v-if="getSummary(item).reportUrl"
                    :href="getSummary(item).reportUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click.stop
                    class="px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase"
                    :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
                  >
                    PDF
                  </a>
                  <button
                    type="button"
                    @click.stop="$emit('open-settlement', item.id)"
                    class="border font-extrabold px-3 py-1 rounded-xl text-[10px] uppercase tracking-wider cursor-pointer"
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
                  class="p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2"
                  :class="isDark
                    ? (vIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700')
                    : (vIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-100 border-slate-200')"
                >
                  <div class="min-w-0">
                    <div class="font-black text-[10px] text-violet-500 uppercase">Wizyta {{ v.label }} • {{ v.date }}</div>
                    <div class="truncate font-semibold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">{{ v.scopeText }}</div>
                  </div>
                  <span class="font-mono font-black shrink-0">{{ v.amountText }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- B. WIDOK DESKTOPOWY TABELI (>= 1024px — WZMOCNIONA ZEBRA) -->
          <div class="hidden lg:block w-full overflow-x-auto billings-custom-scrollbar">
            <table class="w-full min-w-[1120px] text-left border-collapse table-fixed select-none">
              <thead
                class="border-b text-[10px] font-black uppercase tracking-widest"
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

                      <!-- Stacja i Klient -->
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
                          @click.stop="$emit('copy', item.client)"
                          class="text-[10px] font-bold text-slate-400 uppercase tracking-wider cursor-pointer hover:text-[var(--acc)] block truncate max-w-full transition-colors"
                          :title="item.client ? `${item.client} (kliknij, aby skopiować)` : ''"
                        >
                          {{ item.client || '-' }}
                        </div>
                      </div>

                      <!-- Data realizacji / rozliczenia -->
                      <div v-else-if="col.id === 'closed_date'">
                        <div class="font-bold font-mono text-xs" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          {{ getEffectiveDateText(item) }}
                        </div>
                        <div v-if="item.created_at || item.created_date || item.start_datetime" class="text-[9px] font-bold text-slate-400 mt-1 uppercase tracking-widest">
                          Utw: {{ formatDate(item.created_at || item.created_date || item.start_datetime) }}
                        </div>
                      </div>

                      <!-- TECHNIK -->
                      <div v-else-if="col.id === 'technician'">
                        <span
                          class="inline-block px-2.5 py-1.5 rounded-lg text-[10px] font-black tracking-wider uppercase border truncate w-full shadow-2xs text-center pointer-events-none"
                          :class="item.technician
                            ? (isDark ? 'text-slate-100' : 'text-slate-800')
                            : (isDark ? 'text-slate-500 bg-slate-900 border-slate-800' : 'text-slate-400 bg-slate-50 border-slate-200')"
                          :style="item.technician ? getTechPillStyle(item.technician) : ''"
                          :title="item.technician"
                        >
                          {{ item.technician || 'Brak technika' }}
                        </span>
                      </div>

                      <!-- ZAKRES / LOGISTYKA -->
                      <div v-else-if="col.id === 'details'" class="flex flex-col gap-0.5 min-w-0">
                        <div class="text-[11px] font-bold truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'" :title="getSummary(item).detailsPrimary">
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
import { useBillingsStore } from '../../stores/useBillingsStore'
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

const formatDate = (dStr) => {
  if (!dStr || dStr === '-' || dStr === 'Brak daty') return '-'
  const str = String(dStr).trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-')
    return `${d}.${m}.${y}`
  }
  try {
    const d = new Date(str.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T'))
    if (isNaN(d.getTime())) return str
    return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
  } catch (_) {
    return '-'
  }
}

const getEffectiveDateText = (item) => {
  const sd = parseSavedJson(item)
  const visits = Array.isArray(sd?.visits_array) ? sd.visits_array : []
  const lastVisitDate = visits.length > 0 ? visits[visits.length - 1]?.date : ''
  const best = sd?.date || lastVisitDate || item?.date || item?.closed_date || item?.date_closed || item?.end_datetime || item?.updated_at
  const formatted = formatDate(best)
  return formatted !== '-' ? formatted : 'W trakcie / Bieżące'
}

// ============================================================================
// ZBUFOROWANE SŁOWNIKI O(1) DLA PODSUMOWAŃ FINANSOWYCH ORAZ WIZYT (0ms RENDER)
// ============================================================================
const computeSummaryOnce = (item) => {
  const sd = parseSavedJson(item)
  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase().trim()
  const rawMode = String(sd?.settlement_mode || item?.settlement_mode || '').toUpperCase()
  const mode = rawMode === 'EKOEN' || (!rawMode && /^(EE_|EKO-|OES\/)/.test(dispId)) ? 'EKOEN' : 'EEP'
  const reportUrl = sd?.report_url || item?.report_url || item?.raport_url || ''
  const revisit = String(sd?.status_revisit || '').toUpperCase() === 'TAK' ||
    (Array.isArray(sd?.visits_array) && sd.visits_array.some(v => Boolean(v.status_revisit)))

  const combined = [
    item?.billing_state,
    sd?.billing_state,
    item?.billing_status,
    sd?.status_rozliczenia,
    sd?.ticket_status,
    item?.ticket_status,
    item?.status
  ].filter(Boolean).join(' | ').toUpperCase()

  const isPrelim =
    item?.billing_state === 'PRE_SETTLED' ||
    sd?.billing_state === 'PRE_SETTLED' ||
    combined.includes('WSTĘPN') ||
    combined.includes('WSTEPN')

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

  if (mode === 'EKOEN') {
    const pln = parseFloat(sd?.total_pln ?? item?.total_pln) || 0
    const intPln = parseFloat(sd?.internal_cost_pln) || 0
    const fvIssued = String(sd?.invoice_issued || '').toUpperCase() === 'TAK'
    const amountText = pln > 0 ? `${pln.toFixed(2)} PLN` : (intPln > 0 ? `Wew: ${intPln.toFixed(2)} zł` : '0.00 PLN')
    const fvBadge = pln > 0 ? (fvIssued ? 'FV: TAK' : 'FV: NIE') : ''

    const logParts = []
    if (sd?.route) logParts.push(sd.route)
    if (parseFloat(sd?.km) > 0) logParts.push(`${sd.km} km`)
    if (String(sd?.lodging || '').toUpperCase() === 'TAK') logParts.push('Nocleg')

    return {
      mode,
      isPrelim,
      isSettled,
      amountText,
      fvBadge,
      fvIssued,
      revisit,
      subText: sd?.offer_number || '',
      detailsPrimary: sd?.offer_number ? `Oferta: ${sd.offer_number}` : (sd?.notes || 'Zlecenie własne EKOEN'),
      detailsSecondary: logParts.join(' • ') || (sd?.notes || ''),
      reportUrl
    }
  }

  const eur = parseFloat(sd?.total_eur ?? item?.total_eur) || 0
  const visitsCount = Array.isArray(sd?.visits_array) ? sd.visits_array.length : 0
  const cleanItems = String(sd?.items_str || '').replace(/---\s*WIZYTA[^-]+---\n?/gi, '').replace(/\n+/g, ' | ').trim()

  return {
    mode: 'EEP',
    isPrelim,
    isSettled,
    amountText: eur > 0 ? `€ ${eur.toFixed(2)}` : '-',
    fvBadge: '',
    fvIssued: false,
    revisit,
    subText: visitsCount > 1 ? `Wizyty: ${visitsCount}` : '',
    detailsPrimary: cleanItems || 'Do weryfikacji cennikowej',
    detailsSecondary: String(sd?.notes || '').replace(/---\s*WIZYTA[^-]+---\n?/gi, '').replace(/\n+/g, ' ').trim(),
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
    /^(EE_|EKO-|OES\/)/.test(dispId) ? 'EKOEN' : 'EEP'

  if (Array.isArray(sd?.visits_array) && sd.visits_array.length > 0) {
    return sd.visits_array.map((v, idx) => {
      const vMode = String(v.settlement_mode || rootMode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
      const label = v.label || ROMAN_LABELS[idx] || String(idx + 1)

      if (vMode === 'EKOEN') {
        const pln = parseFloat(v.total_pln) || 0
        const intPln = parseFloat(v.internal_cost_pln) || 0
        const parts = []
        if (v.offer_number) parts.push(`Oferta: ${v.offer_number}`)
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
          notes: v.notes || '',
          amountText: pln > 0 ? `${pln.toFixed(2)} PLN` : (intPln > 0 ? `Wew: ${intPln.toFixed(2)} zł` : '0.00 PLN'),
          revisit: Boolean(v.status_revisit),
          reportUrl: v.report_url || '',
          isPreviewOnly: false
        }
      }

      let svcEur = 0
      const svcNames = []
      ;(v.selected_services || []).forEach(s => {
        svcEur += (parseFloat(s.price) || 0)
        svcNames.push(s.lp || s.name)
      })
      const rbhQty = parseFloat(v.rbg_qty) || 0
      const rbhEur = rbhQty * (parseFloat(v.rbg_rate) || 0)
      const trEur = v.travel_type === 'ryczalt'
        ? (parseFloat(v.travel_flat) || 0)
        : ((parseFloat(v.travel_km) || 0) * (parseFloat(v.travel_rate) || 0))
      const totalVisitEur = svcEur + rbhEur + trEur

      const scopeParts = []
      if (svcNames.length) scopeParts.push(svcNames.join(', '))
      if (rbhQty > 0) scopeParts.push(`${rbhQty} RBH`)
      if (trEur > 0) scopeParts.push(`Dojazd: €${trEur.toFixed(0)}`)

      return {
        key: v.id || `${item.id}_v_${idx}`,
        label,
        date: formatDate(v.date),
        type: v.type || '',
        tech: v.tech || item.technician || '',
        scopeText: scopeParts.join(' + ') || 'Wizyta serwisowa EEP',
        notes: v.notes || '',
        amountText: `€ ${totalVisitEur.toFixed(2)}`,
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
      const lbl = String(diagBlocks[i] || '').trim()
      const content = String(diagBlocks[i + 1] || '').trim()
      parsed.push({
        key: `${item.id}_diag_${i}`,
        label: lbl || ROMAN_LABELS[parsed.length] || String(parsed.length + 1),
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