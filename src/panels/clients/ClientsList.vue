<template>
  <div class="px-8 pt-6 pb-8 flex-1 flex flex-col relative shrink-0">
    <div class="flex flex-col gap-3 w-full pb-4">
      
      <div v-if="clients.length === 0" class="p-12 text-center text-slate-400 font-bold bg-white rounded-2xl border border-slate-200 shadow-sm w-full">
        Brak klientów spełniających zadane kryteria.
      </div>

      <div
        v-for="c in paginatedClients"
        :key="c.id"
        class="group w-full flex flex-col bg-white border rounded-2xl overflow-hidden transition-all duration-300"
        :class="expandedIds.includes(c.id) ? 'shadow-md' : 'hover:shadow-md'"
        :style="getContainerStyle(c)"
      >
        <!-- NAGŁÓWEK AKORDEONU -->
        <div
          @click="$emit('toggle', c.id)"
          @mouseenter="hoveredClientId = c.id"
          @mouseleave="hoveredClientId = null"
          class="flex items-center p-4 cursor-pointer select-none transition-colors border-b-2"
          :class="expandedIds.includes(c.id) ? 'border-b-slate-100' : 'border-transparent'"
          :style="{ backgroundColor: getDynBg(c, hoveredClientId === c.id) }"
        >
          <!-- Lewa kolumna: Awatar + Nazwa i adres -->
          <div class="flex items-center gap-5 w-full lg:w-[38%] shrink-0 pr-6 pointer-events-none">
            <div
              class="w-14 h-14 rounded-[14px] flex items-center justify-center text-white font-black text-xl shrink-0 shadow-sm border-2 border-white ring-1 ring-slate-200/60"
              :style="{ backgroundColor: c.color_hex || c.color || 'var(--ekoen-primary)' }"
            >
              {{ getInitials(c.name) }}
            </div>
            <div class="min-w-0">
              <h3 class="text-[15.5px] leading-snug font-black tracking-tight uppercase line-clamp-2 text-slate-800 group-hover:text-slate-900 transition-colors">
                {{ c.name }}
              </h3>
              <div v-if="c.address || c.city" class="text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                {{ [c.city, c.address].filter(Boolean).join(', ') }}
              </div>
            </div>
          </div>

          <!-- Środkowa kolumna: Osoba decyzyjna, NIP, SLA, Oferty, Telefon i E-mail -->
          <div class="hidden lg:flex flex-col justify-center gap-1.5 w-[42%] shrink-0 border-l-2 border-slate-200 pl-7 py-0.5" @click.stop>
            <div class="flex items-center gap-2 flex-wrap mb-0.5">
              <div
                v-if="c.contact_person"
                @click="copyToClipboard(c.contact_person, 'Osoba kontaktowa')"
                class="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-600 shadow-2xs cursor-pointer hover:text-[#58b347] hover:border-[#58b347] transition-colors"
              >
                <svg class="w-3 h-3 text-[#58b347] pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg> 
                {{ c.contact_person }}
              </div>
              <div v-else class="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-extrabold italic text-slate-400 shadow-2xs">
                BRAK OS. DECYZYJNEJ
              </div>

              <div
                v-if="c.nip"
                @click="copyToClipboard(c.nip, 'NIP')"
                class="px-2 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-mono font-bold text-slate-600 shadow-2xs cursor-pointer hover:border-[#58b347] hover:text-[#58b347] transition-colors"
                title="Kliknij, aby skopiować NIP"
              >
                NIP: {{ c.nip }}
              </div>

              <div v-if="c.sla_hours || c.sla" class="flex items-center gap-1 px-2 py-1 bg-white border border-slate-200 rounded-md text-[10px] font-bold text-slate-600 shadow-2xs pointer-events-none">
                <span>SLA:</span>
                <span class="text-[#58b347] font-black">{{ c.sla_hours || c.sla }}h</span>
              </div>

              <div
                v-if="getClientOffersSummary(c).count > 0"
                class="px-2 py-1 bg-emerald-50 border border-emerald-200 rounded-md text-[10px] font-black text-emerald-700 shadow-2xs pointer-events-none"
              >
                Oferty: {{ getClientOffersSummary(c).count }} ({{ formatMoney(getClientOffersSummary(c).totalNetto) }} zł)
              </div>
            </div>

            <div class="flex items-center gap-4">
              <span v-if="c.phone" @click="copyToClipboard(c.phone, 'Telefon')" class="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 truncate max-w-[200px] cursor-pointer hover:text-[#58b347] transition-colors">
                <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg> 
                {{ c.phone }}
              </span>
              <span v-else class="text-[11px] font-medium italic text-slate-400">Brak telefonu</span>

              <span v-if="c.email" @click="copyToClipboard(c.email, 'E-mail')" class="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 truncate max-w-[220px] cursor-pointer hover:text-[#58b347] transition-colors">
                <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg> 
                {{ c.email }}
              </span>
              <span v-else class="text-[11px] font-medium italic text-slate-400">Brak e-maila</span>
            </div>
          </div>

          <!-- Prawa kolumna: Licznik stacji + Pierścień Sprawności Sieci -->
          <div class="flex items-center justify-end gap-4 w-auto lg:w-[20%] shrink-0 lg:border-l-2 border-slate-100 lg:pl-5 ml-auto pointer-events-none">
            <div class="hidden sm:flex flex-col items-end text-right">
              <span class="text-[9px] font-black uppercase tracking-widest text-slate-400">Stacje</span>
              <span class="text-xs font-mono font-black text-slate-700 mt-0.5">{{ getStations(c).length }}</span>
            </div>

            <div class="flex flex-col items-center justify-center text-center">
              <span class="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Sprawność</span>
              <div class="relative w-[46px] h-[46px] flex items-center justify-center rounded-full bg-white shadow-sm border-4 border-slate-100">
                <div class="absolute inset-[-4px] rounded-full border-4 border-transparent transition-all duration-500" :style="{ background: `conic-gradient(${getEffColor(c)} ${getEfficiency(c)}%, transparent 0) border-box`, WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)', WebkitMaskComposite: 'xor', maskComposite: 'exclude' }"></div>
                <span class="text-[11px] font-black z-10 transition-colors duration-500" :style="{ color: getEffColor(c) }">
                  {{ getStations(c).length > 0 ? `${getEfficiency(c)}%` : '-' }}
                </span>
              </div>
            </div>

            <div class="flex items-center justify-center w-9 h-9 rounded-full border transition-all duration-300 bg-white shadow-sm shrink-0" :style="expandedIds.includes(c.id) ? `transform: rotate(180deg); color: ${getEffColor(c)}; border-color:${getEffColor(c)};` : 'color: #94a3b8; border-color: #e2e8f0;'">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>
        </div>

        <!-- ROZWIJANA TREŚĆ -->
        <div v-if="expandedIds.includes(c.id)" class="overflow-hidden bg-[#f8fafc]">
          <div class="flex items-center justify-between flex-wrap gap-3 p-4 border-b border-slate-200/60 bg-gradient-to-r from-[#f9fbf8] to-[#ffffff]">
            <div class="flex flex-col gap-1.5 w-72">
              <div class="flex items-center gap-1.5 text-[9px] font-black uppercase text-slate-500 tracking-widest">
                 <svg class="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>
                 Sprawność sieci klienta
              </div>
              <div class="flex items-center gap-3">
                <div class="flex-1 h-2.5 bg-slate-200 rounded-full overflow-hidden shadow-inner">
                  <div class="h-full rounded-full transition-all duration-500" :style="{ width: getEfficiency(c) + '%', backgroundColor: getEffColor(c) }"></div>
                </div>
                <span class="text-[11px] font-black text-slate-800">{{ getWorkingCount(c) }} / {{ getStations(c).length }} Działa</span>
              </div>
            </div>
            
            <!-- PRZYCISKI AKCJI -->
            <div class="flex items-center gap-2 flex-wrap justify-end">
              <button
                @click.stop="$emit('create-offer', c)"
                class="h-8 px-3 flex items-center gap-1.5 bg-[#eaf5e9] border border-[#58b347]/30 rounded-lg text-[10px] font-black uppercase tracking-wider text-[#499b3a] hover:bg-[#58b347] hover:text-white shadow-2xs transition-all cursor-pointer"
                title="Utwórz nową ofertę PDF dla tego klienta"
              >
                <span>+ Oferta PDF</span>
              </button>

              <button
                @click.stop="$emit('merge-client', c)"
                class="h-8 px-3 flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg text-[10px] font-black uppercase tracking-wider text-amber-800 hover:bg-amber-500 hover:text-white shadow-2xs transition-all cursor-pointer"
                title="Scal duplikat klienta z inną firmą"
              >
                <span>Scal</span>
              </button>

              <button @click.stop="$emit('edit-client', c)" class="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-blue-500 hover:border-blue-200 shadow-sm transition-all cursor-pointer" title="Edytuj klienta">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              </button>
              
              <button @click.stop="$emit('delete-client', c)" class="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 rounded-lg text-slate-400 hover:text-red-500 hover:border-red-200 shadow-sm transition-all cursor-pointer" title="Usuń klienta">
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          </div>

          <div class="px-4 py-3 bg-gradient-to-r from-slate-50 to-slate-100 text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center justify-between border-b border-slate-200/50">
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              <span>Infrastruktura stacji ładowania ({{ getFilteredStations(c).length }})</span>
            </div>
            <span v-if="c.notes" class="text-[10px] font-semibold text-slate-400 normal-case truncate max-w-md">{{ c.notes }}</span>
          </div>
          
          <div class="px-2 pb-2 overflow-x-auto">
            <table class="w-full min-w-[700px] text-left border-collapse table-fixed select-none">
              <thead>
                <tr>
                  <th class="w-[22%] py-3 px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200/60">Nazwa Stacji</th>
                  <th class="w-[32%] py-3 px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200/60">Lokalizacja / Model</th>
                  <th class="w-[24%] py-3 px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200/60">Technik (Rejon)</th>
                  <th class="w-[22%] py-3 px-4 text-[10px] font-black text-slate-500 uppercase tracking-widest border-b border-slate-200/60 text-right">Zgłoszenie</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                <tr v-if="getFilteredStations(c).length === 0">
                  <td colspan="4" class="py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest bg-white">Brak przypisanych stacji pasujących do wyszukiwania</td>
                </tr>
                <tr v-for="(st, idx) in getFilteredStations(c)" :key="st.id || idx" class="hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-none" :class="idx % 2 === 0 ? 'bg-white' : 'bg-[#fafbfc]'">
                  <!-- Nazwa Stacji + Skok do mapy -->
                  <td class="py-3 px-4 text-[13px] font-bold text-slate-700">
                    <div class="flex items-center gap-2 min-w-0">
                      <button
                        v-if="st.gps_lat && st.gps_lng"
                        type="button"
                        @click.stop="jumpToMap(st)"
                        class="text-slate-400 hover:text-[#58b347] transition-colors shrink-0 cursor-pointer"
                        title="Skocz do tej stacji na Mapie"
                      >
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                      </button>
                      <span
                        @click="$emit('open-analytics', st)"
                        class="truncate font-mono font-black text-slate-800 cursor-pointer hover:text-[#58b347] transition-colors"
                        title="Otwórz analitykę stacji"
                      >
                        {{ getShortName(st) }}
                      </span>
                    </div>
                  </td>

                  <!-- Lokalizacja i model -->
                  <td class="py-3 px-4 text-xs">
                    <div class="font-bold text-slate-700 truncate">
                      {{ [st.city, st.street, st.street_number].filter(Boolean).join(', ') || st.location || 'Brak lokalizacji' }}
                    </div>
                    <div v-if="st.model" class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">{{ st.model }}</div>
                  </td>

                  <!-- Technik (Pigułka w kolorze strefy + czytelny napis jak w Bazie Stacji) -->
                  <td class="py-3 px-4">
                    <span
                      v-if="st.technician_id || st.tech"
                      class="border px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase truncate max-w-full block w-fit shadow-2xs text-slate-700"
                      :style="getTechPillStyle(st.technician_id || st.tech)"
                    >
                      {{ String(st.technician_id || st.tech).split(',')[0].trim() }}
                    </span>
                    <span v-else class="text-[10px] font-bold text-slate-300 uppercase">Nieprzypisany</span>
                  </td>

                  <!-- Aktywne zgłoszenie -->
                  <td class="py-3 px-4 text-right">
                    <span v-if="!st.active_ticket_id" class="inline-flex items-center justify-center px-2.5 py-1 bg-emerald-50 border border-emerald-200 rounded-md text-[9px] font-black uppercase text-emerald-700 tracking-wider">SPRAWNA</span>
                    <div v-else class="flex flex-col items-end gap-0.5">
                      <span class="inline-flex items-center justify-center px-2.5 py-1 border rounded-md text-[10px] font-mono font-black tracking-wider" :class="getBadgeClass(st.ticket_status)">{{ st.active_ticket_id }}</span>
                      <span v-if="st.ticket_status" class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{{ st.ticket_status }}</span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>

      </div>
    </div>

    <div v-if="hasMore" class="p-6 text-center border-t border-slate-100 bg-slate-50/50 rounded-b-2xl mt-4">
      <button @click="$emit('load-more')" class="bg-white border border-slate-200 text-slate-600 font-bold px-6 py-2.5 rounded-xl hover:bg-slate-50 transition-colors shadow-sm text-xs uppercase tracking-widest cursor-pointer">
        Załaduj więcej wyników ({{ paginatedClients.length }} z {{ clients.length }})
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useMapStore } from '../../stores/useMapStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTheme } from '../../composables/useTheme'

const props = defineProps({
  clients: { type: Array, default: () => [] },
  allStations: { type: Array, default: () => [] },
  offersByClient: { type: Object, default: () => ({}) },
  expandedIds: { type: Array, default: () => [] },
  currentPage: { type: Number, default: 1 },
  itemsPerPage: { type: Number, default: 50 },
  searchQueries: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'toggle', 'load-more', 'open-analytics', 'edit-client',
  'delete-client', 'merge-client', 'create-offer', 'send-alert', 'copy'
])

const { checkClientSearch } = useSearchFilters()
const techniciansStore = useTechniciansStore()
const mapStore = useMapStore()
const settingsStore = useSettingsStore()
const { isDark } = useTheme()

const hoveredClientId = ref(null)

const paginatedClients = computed(() =>
  props.clients.slice(0, props.currentPage * props.itemsPerPage)
)

const hasMore = computed(() =>
  props.clients.length > props.currentPage * props.itemsPerPage
)

// Zbuforowany słownik O(1) stacji przypadających na każdego klienta z listy
const clientStationsIndex = computed(() => {
  const byKey = new Map()
  props.allStations.forEach(s => {
    const rawId = String(s.client_id || s.clientId || s.client_name || '').trim().toLowerCase()
    if (!rawId) return
    if (!byKey.has(rawId)) byKey.set(rawId, [])
    byKey.get(rawId).push(s)
  })

  const out = new Map()
  props.clients.forEach(c => {
    const cid = String(c.id || '').trim().toLowerCase()
    const cname = String(c.name || '').trim().toLowerCase()
    const fromId = cid ? (byKey.get(cid) || []) : []
    const fromName = (cname && cname !== cid) ? (byKey.get(cname) || []) : []
    out.set(c.id, fromName.length === 0 ? fromId : (fromId.length === 0 ? fromName : [...new Set([...fromId, ...fromName])]))
  })
  return out
})

const getStations = (c) => clientStationsIndex.value.get(c.id) || []

const getFilteredStations = (c) => {
  const allClientStations = getStations(c)
  const validSearch = props.searchQueries.filter(q => q.text.trim() !== '')
  if (validSearch.length === 0) return allClientStations

  const clientMatchedDirectly = validSearch.every(q =>
    `${c.name || ''} ${c.nip || ''}`.toLowerCase().includes(q.text.trim().toLowerCase())
  )
  if (clientMatchedDirectly) return allClientStations

  return allClientStations.filter(st => {
    let match = checkClientSearch(c, validSearch[0].text, [st])
    if (validSearch[0].logic === 'NOT') match = !match
    for (let i = 1; i < validSearch.length; i++) {
      const cMet = checkClientSearch(c, validSearch[i].text, [st])
      if (validSearch[i].logic === 'AND') match = match && cMet
      else if (validSearch[i].logic === 'OR') match = match || cMet
      else if (validSearch[i].logic === 'NOT') match = match && !cMet
    }
    return match
  })
}

const getWorkingCount = (c) => {
  const stations = getStations(c)
  return stations.filter(s => {
    if (!s.active_ticket_id || String(s.active_ticket_id).trim() === '') return true
    const tStatus = s.ticket_status ? String(s.ticket_status).trim().toLowerCase() : ''
    return tStatus.includes('zakończ') || tStatus.includes('zamknięt') || tStatus.includes('closed') || tStatus.includes('anulowan') || tStatus.includes('cancelled') || tStatus.includes('wykonano')
  }).length
}

const getEfficiency = (c) => {
  const total = getStations(c).length
  if (total === 0) return 0
  return Math.round((getWorkingCount(c) / total) * 100)
}

const getEffColor = (c) => {
  const total = getStations(c).length
  if (total === 0) return '#94a3b8'
  const eff = getEfficiency(c)
  const hue = Math.round(eff * 1.2)
  return `hsl(${hue}, 85%, ${isDark.value ? '52%' : '42%'})`
}

// Dynamiczne tło akordeonu z obsługą Ciemnego Motywu
const getDynBg = (c, isHover) => {
  const total = getStations(c).length
  const expanded = props.expandedIds.includes(c.id)

  if (total === 0) {
    if (isDark.value) return expanded ? '#151f32' : (isHover ? '#243247' : '#1e293b')
    return expanded ? '#f8fafc' : (isHover ? '#f1f5f9' : '#ffffff')
  }

  const eff = getEfficiency(c)
  const hue = Math.round(eff * 1.2)
  const alpha = isDark.value
    ? (expanded ? 0.20 : (isHover ? 0.15 : 0.08))
    : (expanded ? 0.12 : (isHover ? 0.08 : 0.04))
  return `hsla(${hue}, 85%, 45%, ${alpha})`
}

const getContainerStyle = (c) => {
  const total = getStations(c).length
  const isExpanded = props.expandedIds.includes(c.id)

  if (total === 0) {
    const borderCol = isDark.value ? (isExpanded ? '#475569' : '#334155') : (isExpanded ? '#cbd5e1' : '#e2e8f0')
    return `border-color: ${borderCol}; box-shadow: 0 1px 2px 0 rgba(0,0,0,0.05);`
  }

  const eff = getEfficiency(c)
  const hue = Math.round(eff * 1.2)
  if (isExpanded) {
    return `border-color: hsla(${hue}, 85%, 45%, 0.45); box-shadow: 0 0 0 1px hsla(${hue}, 85%, 45%, 0.15), 0 4px 6px -1px rgba(0,0,0,0.1);`
  }
  return `border-color: hsla(${hue}, 85%, 45%, 0.28); box-shadow: 0 1px 2px 0 rgba(0,0,0,0.05);`
}

// Pigułki techników spójne z Bazą Stacji (kolor strefy w tle + ciemny napis)
const hexToRgba = (hex, alpha) => {
  if (!hex || !hex.startsWith('#')) return `rgba(var(--ekoen-primary-rgb), ${alpha})`
  const c = hex.substring(1)
  const num = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16)
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const techStyleLookup = computed(() => {
  const map = new Map()
  ;[...(techniciansStore.technicians || []), ...(mapStore.techs || [])].forEach(t => {
    const nm = t?.name
    const col = t?.zone_color || t?.color
    if (nm && col) {
      map.set(nm.trim().toLowerCase(), `background-color: ${hexToRgba(col, 0.26)}; border-color: ${hexToRgba(col, 0.65)};`)
    }
  })
  return map
})

const getTechPillStyle = (techRaw) => {
  const first = String(techRaw || '').split(',')[0].trim().toLowerCase()
  return techStyleLookup.value.get(first) || `background-color: rgba(var(--ekoen-primary-rgb), 0.22); border-color: rgba(var(--ekoen-primary-rgb), 0.6);`
}

const getClientOffersSummary = (c) => {
  const kName = String(c?.name || '').trim().toLowerCase()
  const kId = String(c?.id || '').trim().toLowerCase()
  return props.offersByClient[kName] || props.offersByClient[kId] || { count: 0, totalNetto: 0 }
}

const formatMoney = (val) =>
  Number(val || 0).toLocaleString('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 2 })

const getInitials = (name) => {
  if (!name) return '??'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const getShortName = (st) => {
  const name = st.public_id || st.name || 'Nieznana stacja'
  if (name.includes('-')) {
    const parts = name.split('-')
    if (parts.length >= 2) return parts.slice(0, 2).join('-')
  }
  return name
}

const getBadgeClass = (status) => {
  const tStatus = status ? String(status).trim().toLowerCase() : ''
  if (tStatus.includes('oczekuje') || tStatus.includes('części')) return 'bg-orange-50 border-orange-200 text-orange-600'
  if (tStatus.includes('wykonano') || tStatus.includes('zakończ')) return 'bg-green-50 border-green-200 text-green-600'
  if (tStatus.includes('przegląd') || tStatus.includes('udt')) return 'bg-blue-50 border-blue-200 text-blue-600'
  return 'bg-red-50 border-red-200 text-red-600'
}

const jumpToMap = (st) => {
  settingsStore.requestMapJump(st)
}

const copyToClipboard = (val, label) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => {
    emit('copy', label)
  })
}
</script>