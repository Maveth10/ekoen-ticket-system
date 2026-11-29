<template>
  <div class="w-full flex flex-col gap-3 relative z-10">
    <div v-if="technicians.length === 0" class="py-20 text-center text-slate-400 font-bold bg-white border border-slate-200 rounded-2xl shadow-sm w-full">
      Brak pracowników spełniających kryteria.
    </div>

    <div
      v-for="tech in technicians"
      :key="tech.id"
      class="group w-full flex flex-col bg-white border rounded-2xl shadow-sm transition-all duration-300"
      :class="expandedIds.includes(tech.id) ? 'border-[#58b347] ring-1 ring-[#58b347]/20 shadow-md' : 'border-slate-200 hover:border-slate-300'"
    >
      <!-- NAGŁÓWEK KARTY PRACOWNIKA -->
      <div
        @click="$emit('toggle', tech.id)"
        class="flex items-center justify-between p-3.5 cursor-pointer select-none transition-colors rounded-2xl gap-4 flex-wrap lg:flex-nowrap"
        :class="expandedIds.includes(tech.id) ? 'bg-[#58b347]/5 rounded-b-none' : 'bg-transparent hover:bg-slate-50'"
      >
        <!-- Lewa sekcja: Zaznaczenie + Awatar + Imię i Status obecności -->
        <div class="flex items-center gap-4 min-w-[230px] flex-1">
          <div class="flex items-center pl-1" @click.stop>
            <div
              @click.stop="$emit('toggle-select', tech.id)"
              class="w-1.5 h-6 rounded-full cursor-pointer transition-all shrink-0"
              :class="selectedIds.includes(tech.id) ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-200 group-hover:bg-slate-300'"
            ></div>
          </div>

          <div class="relative shrink-0">
            <div
              class="w-12 h-12 rounded-xl flex items-center justify-center text-white font-black text-lg shadow-sm"
              :style="`background-color: ${tech.zone_color || tech.color || '#58b347'}`"
            >
              {{ getInitials(tech.name) }}
            </div>
            <span
              class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2 border-white"
              :class="getTechStats(tech).isAbsentToday ? 'bg-red-500' : 'bg-emerald-500'"
              :title="getTechStats(tech).isAbsentToday ? 'Dzisiaj nieobecny / Urlop' : 'Dostępny'"
            ></span>
          </div>

          <div class="flex flex-col min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-[15px] font-black tracking-tight text-slate-800 uppercase truncate">{{ tech.name }}</h3>
              <kbd v-if="tech.shortcut_key" class="text-[9px] font-mono font-bold bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded border border-slate-200 flex items-center gap-1 shrink-0">
                {{ tech.shortcut_key }}
              </kbd>
              <span
                v-if="getTechStats(tech).isAbsentToday"
                class="px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-[9px] font-black uppercase tracking-wider shrink-0"
              >
                Urlop dziś
              </span>
            </div>
            <div v-if="tech.email" @click.stop="copyValue(tech.email, 'E-mail')" class="text-[11px] font-semibold text-slate-400 hover:text-[#58b347] truncate mt-0.5 cursor-pointer w-fit">
              {{ tech.email }}
            </div>
          </div>
        </div>

        <!-- Środkowa sekcja: Pojazd, Uprawnienia SEP / Umowa, Telefon -->
        <div class="hidden md:flex flex-col items-start justify-center flex-1 gap-1.5 min-w-[240px]" @click.stop>
          <div class="flex items-center gap-2 flex-wrap">
            <span
              @click="tech.car_plate ? copyValue(tech.car_plate, 'Nr rejestracyjny') : null"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider border border-blue-200 text-blue-700 bg-blue-50"
              :class="tech.car_plate ? 'cursor-pointer hover:bg-blue-100' : 'opacity-60'"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/><path d="M14 9h4l4 4v5h-3"/><circle cx="7.5" cy="18" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/></svg>
              {{ tech.car_plate || 'BRAK POJAZDU' }}
            </span>

            <span class="inline-flex items-center px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider border" :class="getExpiryStatus(tech.sep_expiry, 'SEP').badge">
              {{ getExpiryStatus(tech.sep_expiry, 'SEP').text }}
            </span>

            <span
              v-if="getExpiryStatus(tech.contract_expiry).isExpired || getExpiryStatus(tech.contract_expiry).isExpiring"
              class="inline-flex items-center px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border"
              :class="getExpiryStatus(tech.contract_expiry, 'UMOWA').badge"
            >
              {{ getExpiryStatus(tech.contract_expiry, 'UMOWA').text }}
            </span>
          </div>

          <div
            @click="tech.phone ? copyValue(tech.phone, 'Telefon') : null"
            class="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-[#58b347] transition-colors"
            :class="tech.phone ? 'cursor-pointer' : 'text-slate-400 font-medium'"
          >
            <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <span>{{ tech.phone || 'Brak numeru telefonu' }}</span>
          </div>
        </div>

        <!-- Prawa sekcja: 4 żywe liczniki operacyjne (Zgłoszenia, Grafik tygodnia, Auto, Stacje) -->
        <div class="flex items-center gap-2.5 shrink-0 ml-auto">
          <div class="hidden sm:flex items-center gap-2">
            <div class="flex flex-col items-center min-w-[58px] px-2 py-1 rounded-xl border" :class="getTechStats(tech).openTickets.length > 0 ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200/80'">
              <span class="text-[8.5px] font-black uppercase tracking-wider" :class="getTechStats(tech).openTickets.length > 0 ? 'text-amber-700' : 'text-slate-400'">Zgłosz.</span>
              <span class="font-mono font-black text-xs" :class="getTechStats(tech).openTickets.length > 0 ? 'text-amber-800' : 'text-slate-700'">{{ getTechStats(tech).openTickets.length }}</span>
            </div>

            <div class="flex flex-col items-center min-w-[66px] px-2 py-1 rounded-xl border bg-slate-50 border-slate-200/80">
              <span class="text-[8.5px] font-black text-slate-400 uppercase tracking-wider">Tydzień</span>
              <span class="font-mono font-black text-xs text-slate-700">{{ getTechStats(tech).weekVisits }}w • {{ getTechStats(tech).weekHours }}h</span>
            </div>

            <div class="flex flex-col items-center min-w-[56px] px-2 py-1 rounded-xl border bg-slate-50 border-slate-200/80">
              <span class="text-[8.5px] font-black text-slate-400 uppercase tracking-wider">W aucie</span>
              <span class="font-mono font-black text-xs text-slate-700">{{ getTechStats(tech).totalVanStock }}</span>
            </div>

            <div class="flex flex-col items-center min-w-[54px] px-2 py-1 rounded-xl border bg-white border-slate-200 shadow-2xs">
              <span class="text-[8.5px] font-black text-slate-400 uppercase tracking-wider">Stacje</span>
              <span class="font-mono font-black text-xs text-slate-800">{{ getTechStats(tech).stations.length }}</span>
            </div>
          </div>

          <div
            class="flex items-center justify-center w-8 h-8 rounded-full border transition-all duration-300 group-hover:bg-white group-hover:shadow-sm ml-1"
            :class="expandedIds.includes(tech.id) ? 'rotate-180 border-[#58b347] text-[#58b347] bg-white shadow-sm' : 'text-slate-400 border-slate-200'"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>
      </div>

      <!-- ROZWINIĘTY KOKPIT PRACOWNIKA -->
      <div v-if="expandedIds.includes(tech.id)" class="border-t border-slate-100/80 bg-slate-50/40 rounded-b-2xl cursor-default">
        <div class="p-6 space-y-5">

          <!-- Pasek szczegółów kadrowych + przyciski akcji -->
          <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-slate-200/60">
            <div class="flex items-center gap-6 flex-wrap">
              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Umowa ważna do</span>
                <span class="text-xs font-bold text-slate-700">{{ getExpiryStatus(tech.contract_expiry).formatted || 'Czas nieokreślony' }}</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Uprawnienia SEP do</span>
                <span class="text-xs font-bold text-slate-700">{{ getExpiryStatus(tech.sep_expiry).formatted || 'Brak daty' }}</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Kategoria pojazdu</span>
                <span class="text-xs font-bold text-slate-700">{{ tech.car_category || 'Osobowy / Serwisowy' }}</span>
              </div>
              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Kolor strefy</span>
                <div class="flex items-center gap-1.5">
                  <span class="w-3 h-3 rounded-full border border-black/10" :style="{ backgroundColor: tech.zone_color || '#58b347' }"></span>
                  <span class="text-xs font-mono font-bold text-slate-600 uppercase">{{ tech.zone_color || '#58b347' }}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="$emit('edit-tech', tech)"
                class="bg-white border border-slate-200 text-slate-700 hover:border-[#58b347] hover:text-[#58b347] px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-2 shadow-2xs cursor-pointer"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                <span>Edytuj</span>
              </button>
              <button
                type="button"
                @click="$emit('delete-tech', tech)"
                class="bg-white border border-slate-200 text-slate-500 hover:text-red-600 hover:border-red-200 hover:bg-red-50 px-4 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-2 shadow-2xs cursor-pointer"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                <span>Usuń</span>
              </button>
            </div>
          </div>

          <!-- Przełącznik 3 zakładek operacyjnych wewnątrz karty -->
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <div class="flex bg-slate-200/70 p-1 rounded-xl border border-slate-200 gap-1 flex-wrap">
              <button
                type="button"
                @click="setCardTab(tech.id, 'STATIONS')"
                class="px-3.5 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="getCardTab(tech.id) === 'STATIONS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-800'"
              >
                1. Przypisane stacje ({{ getTechStats(tech).stations.length }})
              </button>
              <button
                type="button"
                @click="setCardTab(tech.id, 'TICKETS')"
                class="px-3.5 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="getCardTab(tech.id) === 'TICKETS' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-800'"
              >
                2. Aktywne zgłoszenia ({{ getTechStats(tech).openTickets.length }})
              </button>
              <button
                type="button"
                @click="setCardTab(tech.id, 'VAN')"
                class="px-3.5 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="getCardTab(tech.id) === 'VAN' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-800'"
              >
                3. Wyposażenie auta ({{ getTechStats(tech).vanItems.length }} poz. / {{ getTechStats(tech).totalVanStock }} szt.)
              </button>
            </div>

            <input
              v-if="getCardTab(tech.id) === 'STATIONS' && getTechStats(tech).stations.length > 5"
              v-model="stationFilterByTech[tech.id]"
              type="text"
              placeholder="Filtruj stacje technika..."
              class="h-8 w-56 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347]"
            />
          </div>

          <!-- ZAKŁADKA 1: PRZYPISANE STACJE ŁADOWANIA + SKOK DO MAPY -->
          <div v-if="getCardTab(tech.id) === 'STATIONS'" class="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div v-if="getFilteredTechStations(tech).length > 0" class="max-h-72 overflow-y-auto inner-scrollbar">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="sticky top-0 bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                  <tr>
                    <th class="py-2.5 px-4 w-40">ID Stacji</th>
                    <th class="py-2.5 px-4">Lokalizacja</th>
                    <th class="py-2.5 px-4 w-44">Model</th>
                    <th class="py-2.5 px-4 w-40 text-right">Stan / Akcje</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="s in getFilteredTechStations(tech)" :key="s.id" class="hover:bg-slate-50/80 transition-colors">
                    <td class="py-2.5 px-4 font-mono font-black text-slate-800">
                      <span
                        @click="$emit('open-analytics', getShortQp(s.public_id || s.name))"
                        class="cursor-pointer hover:text-[#58b347] transition-colors"
                        title="Otwórz analitykę stacji"
                      >
                        {{ getShortQp(s.public_id || s.name) }}
                      </span>
                    </td>
                    <td class="py-2.5 px-4 text-slate-600 font-medium">
                      {{ [s.city, s.street, s.street_number].filter(Boolean).join(', ') || '-' }}
                    </td>
                    <td class="py-2.5 px-4 text-slate-500 font-semibold truncate max-w-[170px]">
                      {{ s.model || '-' }}
                    </td>
                    <td class="py-2.5 px-4 text-right">
                      <div class="inline-flex items-center justify-end gap-2">
                        <span
                          class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border"
                          :class="hasOpenFaultOnStation(s) ? 'bg-red-50 text-red-600 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                        >
                          {{ hasOpenFaultOnStation(s) ? 'Zgłoszenie' : 'Sprawna' }}
                        </span>
                        <button
                          v-if="s.gps_lat && s.gps_lng"
                          type="button"
                          @click="jumpToStationOnMap(s)"
                          class="p-1 rounded-lg text-slate-400 hover:text-[#58b347] hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Skocz do tej stacji na Mapie"
                        >
                          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8">
              Brak przypisanych stacji ładowania spełniających kryteria.
            </p>
          </div>

          <!-- ZAKŁADKA 2: AKTYWNE ZGŁOSZENIA PRZYPISANE DO TECHNIKA -->
          <div v-else-if="getCardTab(tech.id) === 'TICKETS'" class="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div v-if="getTechStats(tech).openTickets.length > 0" class="max-h-72 overflow-y-auto inner-scrollbar">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="sticky top-0 bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                  <tr>
                    <th class="py-2.5 px-4 w-36">Zgłoszenie</th>
                    <th class="py-2.5 px-4 w-36">Stacja QP</th>
                    <th class="py-2.5 px-4">Klient / Lokalizacja</th>
                    <th class="py-2.5 px-4 w-44 text-right">Status roboczy</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="tk in getTechStats(tech).openTickets" :key="tk.code" class="hover:bg-slate-50/80">
                    <td class="py-2.5 px-4 font-mono font-black text-[#58b347]">#{{ tk.code }}</td>
                    <td class="py-2.5 px-4 font-mono font-bold text-slate-800">
                      <span @click="$emit('open-analytics', tk.qp)" class="cursor-pointer hover:text-[#58b347]">{{ tk.qp || '-' }}</span>
                    </td>
                    <td class="py-2.5 px-4 text-slate-600 font-semibold truncate max-w-xs">{{ tk.clientAndCity }}</td>
                    <td class="py-2.5 px-4 text-right">
                      <span class="px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[9.5px] font-black uppercase">
                        {{ tk.status }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8">
              Brak otwartych zgłoszeń przypisanych aktualnie do tego serwisanta.
            </p>
          </div>

          <!-- ZAKŁADKA 3: WYPOSAŻENIE AUTA (STAN MAGAZYNU MOBILNEGO) -->
          <div v-else-if="getCardTab(tech.id) === 'VAN'" class="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
            <div v-if="getTechStats(tech).vanItems.length > 0" class="max-h-72 overflow-y-auto inner-scrollbar">
              <table class="w-full text-left text-xs border-collapse">
                <thead class="sticky top-0 bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-200">
                  <tr>
                    <th class="py-2.5 px-4 w-44">Indeks SKU</th>
                    <th class="py-2.5 px-4">Nazwa części</th>
                    <th class="py-2.5 px-4 w-40">Kategoria</th>
                    <th class="py-2.5 px-4 w-28 text-right">Na aucie</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="pt in getTechStats(tech).vanItems" :key="pt.sku" class="hover:bg-slate-50/80">
                    <td class="py-2 px-4 font-mono font-bold text-slate-600">{{ pt.sku }}</td>
                    <td class="py-2 px-4 font-bold text-slate-800">{{ pt.name }}</td>
                    <td class="py-2 px-4 text-slate-500 font-semibold">{{ pt.category }}</td>
                    <td class="py-2 px-4 text-right font-mono font-black text-[#58b347]">{{ pt.qty }} {{ pt.unit }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8">
              Brak części zamiennych przypisanych na stan mobilny tego serwisanta.
            </p>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useSettingsStore } from '../../stores/useSettingsStore'

const props = defineProps({
  technicians: { type: Array, default: () => [] },
  allStations: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  expandedIds: { type: Array, default: () => [] }
})

const emit = defineEmits(['toggle', 'toggle-select', 'edit-tech', 'delete-tech', 'open-analytics', 'copy'])

const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const storageStore = useStorageStore()
const settingsStore = useSettingsStore()

const activeCardTabs = ref({})
const stationFilterByTech = ref({})

const getCardTab = (techId) => activeCardTabs.value[techId] || 'STATIONS'
const setCardTab = (techId, tab) => { activeCardTabs.value[techId] = tab }

const getShortQp = (raw) => {
  const s = String(raw || '').trim()
  if (!s || s === '-') return '-'
  return s.includes('-') ? s.split('-').slice(0, 2).join('-') : s
}

const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length > 1) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  if (parts[0].length > 1) return parts[0].substring(0, 2).toUpperCase()
  return '?'
}

const parseFlexibleDate = (raw) => {
  if (!raw) return null
  const s = String(raw).trim()
  if (!s || s === '-') return null
  const plMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/)
  if (plMatch) {
    const d = new Date(Number(plMatch[3]), Number(plMatch[2]) - 1, Number(plMatch[1]), 23, 59, 59)
    return isNaN(d.getTime()) ? null : d
  }
  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

const getExpiryStatus = (dateString, prefix = '') => {
  const d = parseFlexibleDate(dateString)
  if (!d) {
    return { text: prefix ? `${prefix}: BRAK` : 'BRAK DANYCH', badge: 'bg-slate-50 text-slate-400 border-slate-200', isExpired: false, isExpiring: false, formatted: '' }
  }

  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000)
  const formatted = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`
  const pfx = prefix ? `${prefix}: ` : ''

  if (diffDays < 0) {
    return { text: `${pfx}WYGASŁO (${Math.abs(diffDays)}D)`, badge: 'bg-red-50 text-red-600 border-red-200 animate-pulse', isExpired: true, isExpiring: false, formatted }
  }
  if (diffDays <= 30) {
    return { text: `${pfx}WKRÓTCE (${diffDays}D)`, badge: 'bg-amber-50 text-amber-700 border-amber-200', isExpired: false, isExpiring: true, formatted }
  }
  return { text: `${pfx}${formatted}`, badge: 'bg-white text-slate-600 border-slate-200', isExpired: false, isExpiring: false, formatted }
}

// Zbuforowany słownik O(1) wszystkich metryk operacyjnych dla każdego technika
const techStatsIndex = computed(() => {
  const map = new Map()
  const now = new Date()
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`

  const day = now.getDay()
  const diffToMon = day === 0 ? -6 : 1 - day
  const monMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon, 0, 0, 0, 0).getTime()
  const sunMs = monMs + 7 * 86400000 - 1

  // Zebranie unikalnych otwartych zgłoszeń z obu źródeł
  const uniqueOpenTickets = []
  const seenCodes = new Set()
  ;[...(ticketsStore.tickets || []), ...(scheduleStore.tickets || [])].forEach(tk => {
    const code = String(tk.ticket_code || tk.ekoen_code || tk.ticket_number || tk.t_code || tk.id || '').trim()
    if (!code || seenCodes.has(code.toLowerCase())) return
    seenCodes.add(code.toLowerCase())

    const st = String(tk.ticket_status || tk.status || tk.t_status || '').toLowerCase()
    if (st.includes('wykonano') || st.includes('zrealizowano') || st.includes('zamknięt') || st.includes('closed') || st.includes('anulow') || (st.includes('rozliczone') && !st.includes('nierozliczone'))) {
      return
    }
    uniqueOpenTickets.push({
      code,
      qp: getShortQp(tk.qp_id || tk.station_id || tk.t_qp),
      techRaw: String(tk.technician_id || tk.techName || tk.tech || '').trim().toLowerCase(),
      status: tk.ticket_status || tk.status || tk.t_status || 'W toku',
      clientAndCity: [tk.client || tk.t_client, tk.city || tk.t_address].filter(Boolean).join(' • ') || '-'
    })
  })

  ;(props.technicians || []).forEach(tech => {
    const tIdLow = String(tech.id || '').trim().toLowerCase()
    const tName = String(tech.name || '').trim()
    const tNameLow = tName.toLowerCase()

    // 1. Przypisane stacje
    const stations = (props.allStations || []).filter(s => {
      const raw = String(s.technician_id || s.technician || '').toLowerCase()
      return raw && ((tNameLow && raw.includes(tNameLow)) || (tIdLow && raw.includes(tIdLow)))
    })

    // 2. Otwarte zgłoszenia
    const openTickets = uniqueOpenTickets.filter(tk =>
      tk.techRaw && (tk.techRaw === tNameLow || tk.techRaw === tIdLow || (tNameLow && tk.techRaw.includes(tNameLow)))
    )

    // 3. Wizyty w tym tygodniu + obecność dzisiaj
    let weekVisits = 0
    let weekHours = 0
    let isAbsentToday = false

    ;(scheduleStore.events || []).forEach(ev => {
      const evTech = String(ev.technician_id || '').trim().toLowerCase()
      const evTechName = String(ev.extendedProps?.technicianName || '').trim().toLowerCase()
      const matchTech = (tIdLow && evTech === tIdLow) || (tNameLow && (evTech === tNameLow || evTechName === tNameLow))
      if (!matchTech) return

      const sRaw = String(ev.start_time || '')
      const eRaw = String(ev.end_time || '')
      const sIso = sRaw.slice(0, 10)
      const eIso = eRaw.slice(0, 10) || sIso
      const isAbsence = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase() === 'absence'

      if (isAbsence && sIso && sIso <= todayIso && eIso >= todayIso) {
        isAbsentToday = true
      }

      if (!isAbsence && sRaw) {
        const sd = new Date(sRaw.replace(' ', 'T'))
        const ed = eRaw ? new Date(eRaw.replace(' ', 'T')) : null
        if (!isNaN(sd.getTime()) && sd.getTime() >= monMs && sd.getTime() <= sunMs) {
          weekVisits++
          if (ev.all_day === 'TAK' || ev.extendedProps?.all_day) weekHours += 8
          else if (ed && !isNaN(ed.getTime()) && ed > sd) weekHours += Math.min(12, (ed - sd) / 3600000)
          else weekHours += 2
        }
      }
    })

    // 4. Części na aucie z Magazynu
    const vanItems = []
    let totalVanStock = 0
    if (tName) {
      ;(storageStore.parts || []).forEach(p => {
        const qty = parseInt(p[tName], 10) || 0
        if (qty > 0) {
          totalVanStock += qty
          vanItems.push({
            sku: p.id_sku || p.sku || '-',
            name: p.name || '-',
            category: p.category || 'Inne',
            qty,
            unit: p.unit || 'szt.'
          })
        }
      })
    }

    map.set(tech.id, {
      stations,
      openTickets,
      weekVisits,
      weekHours: Math.round(weekHours),
      isAbsentToday,
      vanItems,
      totalVanStock
    })
  })

  return map
})

const getTechStats = (tech) =>
  techStatsIndex.value.get(tech.id) || { stations: [], openTickets: [], weekVisits: 0, weekHours: 0, isAbsentToday: false, vanItems: [], totalVanStock: 0 }

const getFilteredTechStations = (tech) => {
  const list = getTechStats(tech).stations
  const q = String(stationFilterByTech.value[tech.id] || '').toLowerCase().trim()
  if (!q) return list
  return list.filter(s =>
    `${s.public_id || ''} ${s.city || ''} ${s.street || ''} ${s.model || ''}`.toLowerCase().includes(q)
  )
}

const hasOpenFaultOnStation = (s) => {
  if (!s.active_ticket_id) return false
  const tSt = String(s.ticket_status || '').toLowerCase()
  return !tSt.includes('wykonano') && !tSt.includes('zamknięt') && !tSt.includes('closed')
}

const jumpToStationOnMap = (s) => {
  settingsStore.requestMapJump(s)
}

const copyValue = (val, label) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => {
    emit('copy', label)
  })
}
</script>

<style scoped>
.inner-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.inner-scrollbar::-webkit-scrollbar-track { background: transparent; }
.inner-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>