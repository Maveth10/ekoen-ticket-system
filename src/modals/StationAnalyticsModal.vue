<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      class="fixed inset-0 z-[2600] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
    >
      <div
        class="rounded-3xl shadow-2xl w-full max-w-[1160px] overflow-hidden border flex flex-col max-h-[94vh] relative transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK MODALA                                              -->
        <!-- ============================================================ -->
        <div
          class="px-6 sm:px-8 py-5 border-b flex flex-wrap justify-between items-center gap-4 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="flex items-center gap-4 min-w-0">
            <div
              class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border"
              :class="hasActiveTicket
                ? 'bg-rose-500/15 border-rose-500/35 text-rose-500'
                : ''"
              :style="!hasActiveTicket ? { backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex } : {}"
            >
              <svg v-if="hasActiveTicket" class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              <svg v-else class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>

            <div class="min-w-0">
              <div class="flex items-center gap-2.5 flex-wrap">
                <h2 class="text-xl font-black font-mono uppercase tracking-tight" :class="isDark ? 'text-white' : 'text-slate-800'">
                  {{ resolvedQpCode || 'QP-0000' }}
                </h2>
                <span
                  class="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-widest text-white shadow-2xs"
                  :class="hasActiveTicket ? 'bg-rose-500' : ''"
                  :style="!hasActiveTicket ? { backgroundColor: activeAccentHex } : {}"
                >
                  {{ hasActiveTicket ? 'AWARIA / W SERWISIE' : 'SPRAWNA' }}
                </span>
                <span
                  v-if="stationClientName !== '-'"
                  class="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold border truncate max-w-[200px]"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                >
                  {{ stationClientName }}
                </span>
              </div>
              <div class="flex items-center gap-2 text-xs font-semibold text-slate-400 mt-1 truncate">
                <svg class="w-3.5 h-3.5 shrink-0" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span class="truncate">{{ stationAddress }}</span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-3 ml-auto">
            <!-- Zakładki -->
            <div
              class="flex p-1 rounded-xl border gap-1"
              :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-100 border-slate-200/70'"
            >
              <button
                type="button"
                @click="activeTab = 'overview'"
                class="px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="activeTab === 'overview'
                  ? (isDark ? 'bg-slate-800 text-white shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                  : 'text-slate-400 hover:text-slate-600'"
              >
                Przegląd
              </button>
              <button
                type="button"
                @click="activeTab = 'history'"
                class="px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                :class="activeTab === 'history'
                  ? (isDark ? 'bg-slate-800 text-white shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                  : 'text-slate-400 hover:text-slate-600'"
              >
                <span>Historia</span>
                <span class="text-[10px] font-mono opacity-75">({{ stationTickets.length }})</span>
              </button>
              <button
                type="button"
                @click="activeTab = 'parts'"
                class="px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                :class="activeTab === 'parts'
                  ? (isDark ? 'bg-slate-800 text-white shadow-xs' : 'bg-white text-slate-800 shadow-xs')
                  : 'text-slate-400 hover:text-slate-600'"
              >
                <span>Części i Wyceny</span>
                <span v-if="usedPartsHistory.length > 0" class="text-[10px] font-mono opacity-75">({{ usedPartsHistory.length }})</span>
              </button>
            </div>

            <button
              type="button"
              @click="$emit('close')"
              class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-slate-100'"
            >✕</button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- ZAKŁADKA 1: PRZEGLĄD                                         -->
        <!-- ============================================================ -->
        <div v-show="activeTab === 'overview'" class="flex-1 overflow-y-auto p-6 sm:p-8 ticket-custom-scrollbar">
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">

            <!-- Lewa Kolumna (Karty KPI w czystym stylu Ekoen) -->
            <div class="space-y-4 flex flex-col">
              <!-- Ostatnia Usterka -->
              <div
                class="rounded-2xl p-5 shadow-2xs border flex items-center justify-between gap-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div>
                  <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Ostatnia usterka</h4>
                  <div class="text-2xl font-black tracking-tight mt-1" :class="hasActiveTicket ? 'text-rose-500' : (isDark ? 'text-white' : 'text-slate-800')">
                    {{ lastTicketDisplay }}
                  </div>
                  <p class="text-[10.5px] font-bold mt-1" :class="hasActiveTicket ? 'text-rose-500' : 'text-slate-400'">
                    {{ hasActiveTicket ? 'Zgłoszenie w trakcie realizacji' : 'Czas bezawaryjnej pracy' }}
                  </p>
                </div>
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0"
                  :class="hasActiveTicket ? 'bg-rose-500/15 border-rose-500/30 text-rose-500' : 'bg-sky-500/15 border-sky-500/30 text-sky-500'"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                </div>
              </div>

              <!-- Szacowane SLA -->
              <div
                class="rounded-2xl p-5 shadow-2xs border flex items-center justify-between gap-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div>
                  <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Szacowane SLA</h4>
                  <div
                    class="text-3xl font-black font-mono tracking-tight mt-1"
                    :style="Number(estimatedSla) >= 95 ? { color: activeAccentHex } : { color: '#f59e0b' }"
                  >
                    {{ estimatedSla }}%
                  </div>
                  <p class="text-[10.5px] font-bold text-slate-400 mt-1">
                    Zgłoszeń łącznie: {{ stationTickets.length }}
                  </p>
                </div>
                <div
                  class="w-11 h-11 rounded-xl flex items-center justify-center border shrink-0 text-white"
                  :style="{ backgroundColor: activeAccentHex, borderColor: activeAccentHex }"
                >
                  <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                </div>
              </div>

              <!-- Informacje Sprzętowe -->
              <div
                class="rounded-2xl p-5 shadow-2xs border flex-1 space-y-3.5"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Informacje Sprzętowe</h4>
                <div class="space-y-3 text-xs">
                  <div class="flex justify-between items-center gap-2 border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="font-bold uppercase tracking-wider text-slate-400 text-[10.5px]">Model</span>
                    <span class="font-black px-2.5 py-1 rounded-lg border truncate max-w-[190px]" :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'">
                      {{ stationModelName }}
                    </span>
                  </div>
                  <div class="flex justify-between items-center gap-2 border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="font-bold uppercase tracking-wider text-slate-400 text-[10.5px]">Przegląd UDT</span>
                    <span class="font-mono font-black px-2.5 py-1 rounded-lg border" :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'">
                      {{ stationRawObj?.inspection_date ? String(stationRawObj.inspection_date).slice(0, 10) : 'Brak danych' }}
                    </span>
                  </div>
                  <div class="flex justify-between items-center gap-2">
                    <span class="font-bold uppercase tracking-wider text-slate-400 text-[10.5px]">Opiekun Rejonu</span>
                    <span
                      class="font-black px-2.5 py-1 rounded-lg border truncate max-w-[180px]"
                      :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
                    >
                      {{ stationTechLabel }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Prawa Kolumna (Wykres 12 mies. + Dziennik Zdarzeń) -->
            <div class="lg:col-span-2 space-y-5 flex flex-col">
              <!-- Wykres awaryjności -->
              <div
                class="rounded-2xl p-6 shadow-2xs border h-64 flex flex-col"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex items-center justify-between mb-3">
                  <div>
                    <h3 class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">Awaryjność stacji (12 miesięcy)</h3>
                    <p class="text-[11px] font-semibold text-slate-400 mt-0.5">Rozkład zgłoszeń serwisowych w ujęciu miesięcznym</p>
                  </div>
                </div>

                <div class="flex-1 flex items-end justify-between gap-2 sm:gap-3 pt-6">
                  <div v-for="(item, i) in monthlyChartData" :key="i" class="flex flex-col items-center justify-end h-full w-full group relative">
                    <div
                      class="absolute -top-6 px-2 py-0.5 rounded-md text-[10px] font-mono font-black opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none bg-slate-950 text-white"
                    >
                      {{ item.count }} zgł.
                    </div>
                    <div
                      class="w-full max-w-[36px] rounded-t-lg transition-all duration-500 ease-out"
                      :class="item.count > 0 ? 'group-hover:brightness-110' : (isDark ? 'bg-slate-800' : 'bg-slate-100')"
                      :style="{
                        height: `${item.heightPct}%`,
                        backgroundColor: item.count > 0 ? activeAccentHex : undefined
                      }"
                    ></div>
                    <div class="text-[9.5px] font-bold text-slate-400 mt-2 uppercase tracking-wider truncate w-full text-center">
                      {{ item.monthName }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Dziennik Zdarzeń -->
              <div
                class="rounded-2xl p-6 shadow-2xs border flex-1 flex flex-col"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
              >
                <div class="flex justify-between items-center mb-4">
                  <div>
                    <h3 class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">Dziennik Zdarzeń</h3>
                    <p class="text-[11px] font-semibold text-slate-400 mt-0.5">Ostatnie interwencje z Axon Connect i serwisu EKOEN</p>
                  </div>
                  <button
                    type="button"
                    @click="activeTab = 'history'"
                    class="flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl border transition-colors cursor-pointer"
                    :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                  >
                    <span>Pełna Historia</span>
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  </button>
                </div>

                <div class="flex-1 flex flex-col gap-3.5 overflow-y-auto ticket-custom-scrollbar pr-1">
                  <div v-if="stationTickets.length === 0" class="text-xs font-bold text-slate-400 py-8 text-center">
                    Brak zarejestrowanych zgłoszeń dla tej stacji.
                  </div>
                  <div v-else v-for="(t, i) in stationTickets.slice(0, 4)" :key="t.code || i" class="flex items-start gap-3.5">
                    <div
                      class="w-7 h-7 rounded-full border flex items-center justify-center shrink-0 mt-0.5"
                      :class="isClosed(t)
                        ? (isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200')
                        : 'bg-rose-500/15 border-rose-500/35'"
                    >
                      <span class="w-2 h-2 rounded-full" :class="isClosed(t) ? 'bg-slate-400' : 'bg-rose-500 animate-pulse'"></span>
                    </div>
                    <div
                      class="flex flex-col pb-3.5 border-b w-full min-w-0"
                      :class="[
                        isDark ? 'border-slate-800' : 'border-slate-100',
                        i === Math.min(stationTickets.length, 4) - 1 ? '!border-0 !pb-0' : ''
                      ]"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <h5 class="text-xs font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                          {{ t.title }}
                        </h5>
                        <span class="text-[10px] font-mono font-bold text-slate-400 shrink-0">{{ formatDate(t.createdAt) }}</span>
                      </div>
                      <p class="text-[10.5px] text-slate-400 font-semibold mt-0.5">
                        Kod: <span class="font-mono font-black" :style="{ color: activeAccentHex }">#{{ t.code }}</span>
                        • Technik: <span :class="isDark ? 'text-slate-300' : 'text-slate-700'">{{ t.techLabel }}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- ============================================================ -->
        <!-- ZAKŁADKA 2: PEŁNA HISTORIA ZGŁOSZEŃ                          -->
        <!-- ============================================================ -->
        <div v-show="activeTab === 'history'" class="flex-1 overflow-y-auto p-6 sm:p-8 ticket-custom-scrollbar space-y-4">
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <input
              v-model="historySearch"
              type="text"
              placeholder="Szukaj w historii po kodzie, opisie, diagnozie lub serwisancie..."
              class="sam-input h-9 w-80 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>

          <div
            class="border rounded-2xl shadow-2xs overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <table class="w-full text-left border-collapse text-xs">
              <thead
                class="border-b text-[10px] font-black text-slate-400 uppercase tracking-widest"
                :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'"
              >
                <tr>
                  <th class="py-3.5 px-5">Data</th>
                  <th class="py-3.5 px-4">Numer</th>
                  <th class="py-3.5 px-4">Temat i Diagnoza</th>
                  <th class="py-3.5 px-4">Serwisant</th>
                  <th class="py-3.5 px-4">Status</th>
                  <th class="py-3.5 px-5 text-right">Raport</th>
                </tr>
              </thead>
              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                <tr v-if="filteredHistoryTickets.length === 0">
                  <td colspan="6" class="py-10 text-center text-slate-400 text-xs font-bold uppercase tracking-widest">
                    Brak zgłoszeń spełniających kryteria
                  </td>
                </tr>
                <tr
                  v-else
                  v-for="t in filteredHistoryTickets"
                  :key="t.code"
                  class="transition-colors"
                  :class="isDark ? 'hover:bg-slate-800/60' : 'hover:bg-slate-50'"
                >
                  <td class="py-3.5 px-5 text-[11px] font-mono font-bold text-slate-400 whitespace-nowrap">{{ formatDate(t.createdAt) }}</td>
                  <td class="py-3.5 px-4 font-mono text-xs font-black whitespace-nowrap" :style="{ color: activeAccentHex }">#{{ t.code }}</td>
                  <td class="py-3.5 px-4 max-w-md">
                    <div class="font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ t.title }}</div>
                    <div v-if="t.diagnosis" class="text-[10.5px] text-slate-400 truncate mt-0.5" :title="t.diagnosis">
                      Diagnoza: {{ t.diagnosis }}
                    </div>
                  </td>
                  <td class="py-3.5 px-4 text-[11px] font-bold whitespace-nowrap" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ t.techLabel }}
                  </td>
                  <td class="py-3.5 px-4 whitespace-nowrap">
                    <span
                      v-if="isClosed(t)"
                      class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase border"
                      :class="isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'"
                    >
                      Zakończone
                    </span>
                    <span
                      v-else
                      class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase border bg-rose-500/15 text-rose-500 border-rose-500/35"
                    >
                      {{ t.status || 'W toku' }}
                    </span>
                  </td>
                  <td class="py-3.5 px-5 text-right whitespace-nowrap">
                    <a
                      v-if="t.reportUrl"
                      :href="t.reportUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-500 border border-rose-500/30 text-[10px] font-black uppercase"
                    >
                      PDF ↗
                    </a>
                    <span v-else class="text-slate-400">-</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- ZAKŁADKA 3: ZUŻYTE CZĘŚCI Z DIAGNOZ I MAGAZYNU + OFERTY OES  -->
        <!-- ============================================================ -->
        <div v-show="activeTab === 'parts'" class="flex-1 overflow-y-auto p-6 sm:p-8 ticket-custom-scrollbar space-y-6">
          <!-- Części zamienne użyte na tej stacji -->
          <div
            class="border rounded-2xl shadow-2xs overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="px-5 py-3.5 border-b flex items-center justify-between" :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/70'">
              <span class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                Historia wymienionych części ({{ usedPartsHistory.length }})
              </span>
              <span class="text-[11px] font-mono font-bold text-slate-400">
                Łącznie sztuk: {{ usedPartsHistory.reduce((a, b) => a + b.qty, 0) }}
              </span>
            </div>

            <div v-if="usedPartsHistory.length === 0" class="py-12 text-center text-xs font-bold text-slate-400">
              Brak zarejestrowanego zużycia części zamiennych dla stacji {{ resolvedQpCode }}.
            </div>

            <table v-else class="w-full text-left border-collapse text-xs">
              <thead
                class="border-b text-[10px] font-black text-slate-400 uppercase tracking-widest"
                :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200'"
              >
                <tr>
                  <th class="py-3 px-5">Data</th>
                  <th class="py-3 px-4">Zlecenie</th>
                  <th class="py-3 px-4">Indeks / Nazwa części</th>
                  <th class="py-3 px-4 text-center">Ilość</th>
                  <th class="py-3 px-5">Źródło pobrania</th>
                </tr>
              </thead>
              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                <tr v-for="(pt, idx) in usedPartsHistory" :key="idx" :class="isDark ? 'hover:bg-slate-800/50' : 'hover:bg-slate-50'">
                  <td class="py-3 px-5 font-mono text-[11px] text-slate-400 whitespace-nowrap">{{ pt.date }}</td>
                  <td class="py-3 px-4 font-mono font-black whitespace-nowrap" :style="{ color: activeAccentHex }">#{{ pt.ticketCode }}</td>
                  <td class="py-3 px-4 font-bold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    <span v-if="pt.sku" class="font-mono text-[11px] text-slate-400 mr-1.5">[{{ pt.sku }}]</span>
                    <span>{{ pt.name }}</span>
                  </td>
                  <td class="py-3 px-4 text-center font-mono font-black">{{ pt.qty }} szt.</td>
                  <td class="py-3 px-5 text-[11px] font-semibold text-slate-400">{{ pt.source }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <!-- Powiązane Oferty Handlowe OES dla tej stacji -->
          <div
            v-if="stationOffers.length > 0"
            class="border rounded-2xl shadow-2xs overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="px-5 py-3.5 border-b flex items-center justify-between" :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/70'">
              <span class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                Oferty handlowe CPQ dla obiektu ({{ stationOffers.length }})
              </span>
            </div>
            <div class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
              <div v-for="off in stationOffers" :key="off.id" class="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                <div class="min-w-0">
                  <span class="font-mono font-black mr-2" :style="{ color: activeAccentHex }">{{ off.offer_number }}</span>
                  <span class="font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ off.project_name || off.description || 'Wycena serwisowa' }}</span>
                </div>
                <div class="flex items-center gap-3 shrink-0">
                  <span class="font-mono font-black">{{ off.amountStr }}</span>
                  <a v-if="off.pdf_url" :href="off.pdf_url" target="_blank" rel="noopener noreferrer" class="text-[10px] font-black text-rose-500 underline">PDF ↗</a>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useMapStore } from '../stores/useMapStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence, normalizeShortQp } from '../composables/useModalIntelligence'

const props = defineProps({
  show: Boolean,
  stationQp: [String, Number]
})

const emit = defineEmits(['close'])

const ticketsStore = useTicketsStore()
const mapStore = useMapStore()
const stationsStore = useStationsStore()
const storageStore = useStorageStore()
const offersStore = useOffersStore()
const techniciansStore = useTechniciansStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const {
  ensureReferenceData,
  stationsIndex,
  unifiedTickets,
  unifiedClients
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--sam-accent': activeAccentHex.value }))

const activeTab = ref('overview')
const historySearch = ref('')

watch(() => props.show, (isOpen) => {
  if (!isOpen) return
  ensureReferenceData()
  if (!storageStore.logs?.length && storageStore.fetchStorageData) {
    storageStore.fetchStorageData(true)
  }
  activeTab.value = 'overview'
  historySearch.value = ''
})

// Obsługa zarówno kodu QP (np. "QP-20536"), jak i wewnętrznego UUID stacji przekazanego z StationInfoPanel
const matchedStationEntry = computed(() => {
  const rawInput = String(props.stationQp || '').trim()
  if (!rawInput) return null

  const normQp = normalizeShortQp(rawInput)
  if (stationsIndex.value.byQp.has(normQp)) {
    return stationsIndex.value.byQp.get(normQp)
  }

  const allPools = [
    ...(stationsStore.stations || []),
    ...(mapStore.stations || []),
    ...(ticketsStore.stations || [])
  ]
  const byId = allPools.find(s => String(s.id) === rawInput || String(s.public_id || '').toUpperCase() === rawInput.toUpperCase())
  if (!byId) return null

  const q = normalizeShortQp(byId.public_id || byId.name || byId.id)
  return stationsIndex.value.byQp.get(q) || {
    id: byId.id,
    qp: q,
    clientName: byId.client_name || byId.client_id || '',
    city: byId.city || '',
    street: [byId.street, byId.street_number].filter(Boolean).join(' '),
    model: byId.model || '-',
    techName: byId.technician_id || '',
    raw: byId
  }
})

const stationRawObj = computed(() => matchedStationEntry.value?.raw || null)
const resolvedQpCode = computed(() => matchedStationEntry.value?.qp || normalizeShortQp(props.stationQp))

const resolveTechNames = (rawVal) => {
  const raw = String(rawVal || '').trim()
  if (!raw) return '-'
  const techPool = [...(mapStore.techs || []), ...(techniciansStore.technicians || []), ...(ticketsStore.techList || [])]
  return raw
    .split(',')
    .map(tok => {
      const clean = tok.trim()
      const hit = techPool.find(t => t?.id && String(t.id).toLowerCase() === clean.toLowerCase())
      return hit?.name || clean
    })
    .filter(Boolean)
    .join(', ')
}

const stationClientName = computed(() => {
  const rawC = matchedStationEntry.value?.clientName || stationRawObj.value?.client_id || ''
  if (!rawC) return '-'
  return unifiedClients.value.byId.get(String(rawC).toLowerCase())?.name || rawC
})

const stationModelName = computed(() => {
  const m = matchedStationEntry.value?.model || stationRawObj.value?.product || stationRawObj.value?.model
  return (m && m !== '-') ? m : 'Ekoenergetyka'
})

const stationTechLabel = computed(() =>
  resolveTechNames(stationRawObj.value?.technician_id || stationRawObj.value?.technician)
)

const stationAddress = computed(() => {
  const r = stationRawObj.value
  if (!r) return 'Brak danych adresowych'
  return [r.city, r.street_number || [r.street, r.street_number].filter(Boolean).join(' ')].filter(Boolean).join(', ') || 'Brak danych adresowych'
})

// Wszystkie zgłoszenia stacji (Axon Connect + EKOEN EE_XXX)
const stationTickets = computed(() => {
  const qp = resolvedQpCode.value
  if (!qp || qp.length < 4) return []

  return unifiedTickets.value.list
    .filter(ut => ut.qp === qp)
    .map(ut => {
      const r = ut.raw || {}
      return {
        ...ut,
        createdAt: r.created_at || r.date_created || '',
        techLabel: resolveTechNames(r.technician_id || r.technician),
        reportUrl: r.report_url || ''
      }
    })
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
})

const filteredHistoryTickets = computed(() => {
  const q = historySearch.value.toLowerCase().trim()
  if (!q) return stationTickets.value
  return stationTickets.value.filter(t =>
    `${t.code} ${t.title} ${t.diagnosis} ${t.description} ${t.techLabel} ${t.status}`.toLowerCase().includes(q)
  )
})

const isClosed = (t) => {
  const s = `${t?.status || ''} ${t?.raw?.status || ''} ${t?.raw?.ticket_status || ''}`.toLowerCase()
  return (
    s.includes('zakończ') || s.includes('close') || s.includes('done') ||
    s.includes('zamknięt') || s.includes('anulowan') || s.includes('cancel') ||
    (s.includes('rozliczone') && !s.includes('nierozliczone') && !s.includes('wstępn'))
  )
}

const hasActiveTicket = computed(() => stationTickets.value.some(t => !isClosed(t)))

const lastTicketDisplay = computed(() => {
  if (stationTickets.value.length === 0) return 'Brak zgłoszeń'
  if (hasActiveTicket.value) return 'W toku'

  const lastDate = new Date(stationTickets.value[0].createdAt)
  if (isNaN(lastDate.getTime())) return 'Brak daty'

  const daysAgo = Math.max(0, Math.floor((Date.now() - lastDate.getTime()) / 86400000))
  return daysAgo === 0 ? 'Dzisiaj' : `${daysAgo} dni temu`
})

const estimatedSla = computed(() => {
  if (stationTickets.value.length === 0) return '100.0'
  const slaCalc = Math.max(80, 100 - (stationTickets.value.length * 0.15))
  return slaCalc.toFixed(1)
})

const monthlyChartData = computed(() => {
  const monthCounts = new Array(12).fill(0)
  const now = new Date()

  stationTickets.value.forEach(t => {
    const d = new Date(t.createdAt)
    if (!isNaN(d.getTime())) {
      const diffMonths = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth())
      if (diffMonths >= 0 && diffMonths < 12) {
        monthCounts[11 - diffMonths]++
      }
    }
  })

  const maxTickets = Math.max(5, ...monthCounts)
  return monthCounts.map((count, i) => {
    const heightPct = Math.max(6, Math.round((count / maxTickets) * 100))
    const dDate = new Date(now.getFullYear(), now.getMonth() - (11 - i), 1)
    return {
      count,
      heightPct,
      monthName: dDate.toLocaleString('pl-PL', { month: 'short' })
    }
  })
})

// Agregacja wszystkich części użytych na tej stacji (z Diagnozy zgłoszeń + z sys_inventory_logs)
const usedPartsHistory = computed(() => {
  const out = []
  const seenKeys = new Set()
  const ticketCodesSet = new Set(stationTickets.value.map(t => String(t.code).toLowerCase()))

  // 1. Części zapisane na zgłoszeniach stacji (parts_str)
  stationTickets.value.forEach(t => {
    if (!t.partsStr) return
    const cleanDate = String(t.createdAt || '').slice(0, 10) || '-'
    const lines = t.partsStr
      .replace(/---\s*WIZYTA[^-]+---/gi, '')
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean)

    lines.forEach(line => {
      const m = line.match(/^(?:\[([^\]]+)\]\s*)?(.+?)\s+x(\d+)(?:\s*\(([^)]+)\))?$/i)
      if (m) {
        const sku = (m[1] || '').trim()
        const name = m[2].trim()
        const qty = parseInt(m[3], 10) || 1
        const src = (m[4] || 'Serwis').trim()
        const dedup = `${t.code.toLowerCase()}|${(sku || name).toLowerCase()}`
        seenKeys.add(dedup)
        out.push({
          date: cleanDate,
          ticketCode: t.code,
          sku,
          name,
          qty,
          source: src
        })
      }
    })
  })

  // 2. Dodatkowe wpisy zużycia z sys_inventory_logs powiązane ze zleceniami tej stacji
  ;(storageStore.logs || []).forEach(lg => {
    if (String(lg.operation_type || '').toUpperCase() !== 'ZUŻYCIE') return
    const rawTid = String(lg.ticket_id || '').split(/\s+/)[0].replace(/^#/, '').trim()
    const notesUp = String(lg.notes || '').toUpperCase()
    const matchesStation =
      (rawTid && ticketCodesSet.has(rawTid.toLowerCase())) ||
      (resolvedQpCode.value && notesUp.includes(resolvedQpCode.value))

    if (!matchesStation) return
    const sku = String(lg.part_sku || '').trim()
    const dedup = `${rawTid.toLowerCase()}|${sku.toLowerCase()}`
    if (seenKeys.has(dedup)) return
    seenKeys.add(dedup)

    const partObj = (storageStore.parts || []).find(p => String(p.id_sku || p.sku || '').toLowerCase() === sku.toLowerCase())
    out.push({
      date: String(lg.date || '').slice(0, 10) || '-',
      ticketCode: rawTid || resolvedQpCode.value,
      sku: partObj ? sku : '',
      name: partObj?.name || sku || 'Część serwisowa',
      qty: parseInt(lg.quantity, 10) || 1,
      source: resolveTechNames(lg.technician_id)
    })
  })

  return out
})

const stationOffers = computed(() => {
  const qp = resolvedQpCode.value
  if (!qp) return []
  return (offersStore.offers || []).filter(o =>
    o.status_offer !== 'ANULOWANE' &&
    String(o.station_qp || '').toUpperCase().includes(qp)
  )
})

const formatDate = (dStr) => {
  if (!dStr) return '-'
  const d = new Date(dStr)
  if (isNaN(d.getTime())) return String(dStr).slice(0, 10)
  return d.toLocaleDateString('pl-PL', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.sam-input:focus {
  border-color: var(--sam-accent);
}
.ticket-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.ticket-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>