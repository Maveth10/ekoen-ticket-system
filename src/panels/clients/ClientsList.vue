<template>
  <div :style="accentCssVars" class="px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-8 flex-1 flex flex-col relative shrink-0">
    <div class="flex flex-col gap-3 w-full pb-4">

      <div
        v-if="clients.length === 0"
        class="p-10 sm:p-12 text-center text-slate-400 font-bold rounded-2xl border shadow-sm w-full"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        Brak klientów spełniających zadane kryteria.
      </div>

      <div
        v-for="(c, cIdx) in paginatedClients"
        :key="c.id"
        class="client-card group w-full flex flex-col border rounded-2xl overflow-hidden transition-colors duration-200 shadow-sm"
        :class="getClientCardZebraClass(c, cIdx)"
        :style="getClientBorderStyle(c)"
      >
        <!-- =============================================================== -->
        <!-- NAGŁÓWEK AKORDEONU KLIENTA (WYEKSPONOWANY NIP + WIDOK MOBILNY)  -->
        <!-- =============================================================== -->
        <div
          @click="$emit('toggle', c.id)"
          class="client-header flex flex-wrap lg:flex-nowrap items-center p-3.5 sm:p-4 cursor-pointer select-none transition-colors gap-3 lg:gap-0"
          :class="expandedIds.includes(c.id)
            ? (isDark ? 'border-b border-slate-800 bg-[var(--eff-soft)]' : 'border-b border-slate-200/80 bg-[var(--eff-soft)]')
            : 'hover:bg-[var(--acc-soft)]'"
        >
          <!-- Lewa kolumna: Awatar + Nazwa firmy + Pigułka NIP i Adres -->
          <div class="flex items-start sm:items-center gap-3 sm:gap-4 flex-1 lg:flex-initial lg:w-[40%] min-w-[215px] lg:pr-6">
            <div
              class="w-11 h-11 sm:w-14 sm:h-14 rounded-[14px] flex items-center justify-center text-white font-black text-base sm:text-xl shrink-0 shadow-sm border-2"
              :class="isDark ? 'border-slate-800 ring-1 ring-slate-700' : 'border-white ring-1 ring-slate-200/60'"
              :style="{ backgroundColor: c.color_hex || c.color || activeAccentHex }"
            >
              {{ getInitials(c.name) }}
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <h3
                  class="text-sm sm:text-[15.5px] leading-snug font-black tracking-tight uppercase line-clamp-2 transition-colors"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                >
                  {{ c.name }}
                </h3>
                <span
                  v-if="hasDistinctCustomName(c)"
                  class="px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border shrink-0 bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]"
                  title="Nazwa własna / handlowa klienta"
                >
                  {{ c.custom_name }}
                </span>
                <span
                  v-if="isPrivateClient(c)"
                  class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border shrink-0"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                >
                  Prywatny
                </span>
              </div>

              <!-- Wyeksponowany NIP oraz adres bezpośrednio pod nazwą firmy (na PC i telefonie) -->
              <div class="flex items-center gap-1.5 flex-wrap mt-1">
                <button
                  v-if="c.nip"
                  type="button"
                  @click.stop="copyNip(c.nip)"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-mono font-black transition-colors cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-emerald-300' : 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[#1c4516]'"
                  title="Kliknij, aby skopiować NIP"
                >
                  <span>NIP: {{ formatNipDisplay(c.nip) }}</span>
                </button>
                <button
                  v-else-if="!isPrivateClient(c) && canManage"
                  type="button"
                  @click.stop="$emit('edit-client', c)"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-dashed text-[9.5px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'border-slate-700 text-slate-400' : 'border-slate-300 text-slate-400'"
                  title="Kliknij, aby uzupełnić brakujący NIP"
                >
                  <span>+ Uzupełnij NIP</span>
                </button>
                <span
                  v-else-if="!isPrivateClient(c)"
                  class="text-[10px] font-bold italic text-slate-400 opacity-75"
                >
                  Brak NIP
                </span>

                <span v-if="c.address || c.city" class="text-[11px] font-semibold text-slate-400 truncate max-w-[260px]">
                  • {{ [c.city, c.address].filter(Boolean).join(', ') }}
                </span>
              </div>
            </div>
          </div>

          <!-- Środkowa kolumna (Desktop >= lg): Osoba decyzyjna, SLA, MRR, Oferty, Telefon i E-mail -->
          <div
            class="hidden lg:flex flex-col justify-center gap-1.5 w-[40%] shrink-0 border-l-2 pl-6 py-0.5"
            :class="isDark ? 'border-slate-800' : 'border-slate-200/80'"
            @click.stop
          >
            <div class="flex items-center gap-2 flex-wrap mb-0.5">
              <div
                v-if="c.contact_person"
                @click="copyToClipboard(c.contact_person, 'Osoba kontaktowa')"
                class="flex items-center gap-1.5 px-2.5 py-1 border rounded-md text-[10px] font-bold shadow-2xs cursor-pointer hover:text-[var(--acc)] hover:border-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                <svg class="w-3 h-3 text-[var(--acc)] pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                {{ c.contact_person }}
              </div>
              <div
                v-else
                class="flex items-center gap-1.5 px-2.5 py-1 border rounded-md text-[10px] font-extrabold italic text-slate-400 shadow-2xs"
                :class="isDark ? 'bg-[#0b1120]/60 border-slate-800' : 'bg-white/80 border-slate-200'"
              >
                BRAK OS. DECYZYJNEJ
              </div>

              <div
                v-if="c.sla_hours || c.sla"
                class="flex items-center gap-1 px-2 py-1 border rounded-md text-[10px] font-bold shadow-2xs pointer-events-none"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
              >
                <span>SLA:</span>
                <span class="text-[var(--acc)] font-black">{{ String(c.sla_hours || c.sla).replace(/h$/i, '') }}h</span>
              </div>

              <div
                v-if="Number(c.mrr) > 0"
                class="px-2 py-1 border rounded-md text-[10px] font-mono font-black shadow-2xs pointer-events-none"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'"
              >
                MRR: {{ formatMoney(c.mrr) }} zł
              </div>

              <div
                v-if="getClientOffersSummary(c).count > 0"
                class="px-2 py-1 rounded-md text-[10px] font-black border shadow-2xs pointer-events-none bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]"
              >
                Oferty: {{ getClientOffersSummary(c).count }} ({{ formatMoney(getClientOffersSummary(c).totalNetto) }} zł)
              </div>
            </div>

            <!-- Pasek warunków umowy i okresu jej obowiązywania (Desktop) -->
            <div
              v-if="getContractTermBadges(c).length > 0 || getContractPeriodInfo(c).hasPeriod"
              class="flex items-center gap-1.5 flex-wrap"
            >
              <span
                v-for="tb in getContractTermBadges(c)"
                :key="'dtb_' + c.id + '_' + tb.id"
                class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                :class="tb.badgeClass"
              >
                {{ tb.label }}
              </span>

              <span
                v-if="getContractPeriodInfo(c).hasPeriod"
                class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-black"
                :class="getContractPeriodBadgeClass(getContractPeriodInfo(c))"
                :title="getContractPeriodInfo(c).fullLabel"
              >
                {{ getContractPeriodInfo(c).shortLabel }}
              </span>
            </div>

            <div class="flex items-center gap-4">
              <span
                v-if="c.phone"
                @click="copyToClipboard(c.phone, 'Telefon')"
                class="flex items-center gap-1.5 text-[11px] font-bold truncate max-w-[200px] cursor-pointer hover:text-[var(--acc)] transition-colors"
                :class="isDark ? 'text-slate-300' : 'text-slate-600'"
              >
                <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                {{ c.phone }}
              </span>
              <span v-else class="text-[11px] font-medium italic text-slate-400 opacity-70">Brak telefonu</span>

              <span
                v-if="c.email"
                @click="copyToClipboard(c.email, 'E-mail')"
                class="flex items-center gap-1.5 text-[11px] font-bold truncate max-w-[220px] cursor-pointer hover:text-[var(--acc)] transition-colors"
                :class="isDark ? 'text-slate-300' : 'text-slate-600'"
              >
                <svg class="w-3.5 h-3.5 text-slate-400 shrink-0 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>
                {{ c.email }}
              </span>
              <span v-else class="text-[11px] font-medium italic text-slate-400 opacity-70">Brak e-maila</span>
            </div>
          </div>

          <!-- Prawa kolumna: Licznik stacji + Pierścień Sprawności Sieci -->
          <div
            class="flex items-center justify-end gap-2.5 sm:gap-4 w-auto lg:w-[20%] shrink-0 lg:border-l-2 lg:pl-5 ml-auto pointer-events-none"
            :class="isDark ? 'lg:border-slate-800' : 'lg:border-slate-200/70'"
          >
            <div class="hidden sm:flex flex-col items-end text-right">
              <span class="text-[9px] font-black uppercase tracking-widest text-slate-400">Stacje</span>
              <span class="text-xs font-mono font-black mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                {{ getMetrics(c).total }}
              </span>
            </div>

            <div class="flex flex-col items-center justify-center text-center">
              <span class="text-[8.5px] sm:text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">Sprawność</span>
              <div
                class="relative w-[40px] h-[40px] sm:w-[46px] sm:h-[46px] flex items-center justify-center rounded-full shadow-sm border-4"
                :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-100'"
              >
                <div
                  class="absolute inset-[-4px] rounded-full border-4 border-transparent transition-all duration-300"
                  :style="{
                    background: `conic-gradient(${getMetrics(c).color} ${getMetrics(c).efficiency}%, transparent 0) border-box`,
                    WebkitMask: 'linear-gradient(#fff 0 0) padding-box, linear-gradient(#fff 0 0)',
                    WebkitMaskComposite: 'xor',
                    maskComposite: 'exclude'
                  }"
                ></div>
                <span class="text-[10px] sm:text-[11px] font-black z-10" :style="{ color: getMetrics(c).color }">
                  {{ getMetrics(c).total > 0 ? `${getMetrics(c).efficiency}%` : '-' }}
                </span>
              </div>
            </div>

            <div
              class="flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full border transition-transform duration-200 shadow-2xs shrink-0"
              :class="[
                isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-slate-200 text-slate-400',
                expandedIds.includes(c.id) ? 'rotate-180 !border-[var(--acc)] !text-[var(--acc)]' : ''
              ]"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>

          <!-- Pasek mobilny i tabletowy (< lg): Szybki telefon, e-mail, kontakt, SLA, Oferty -->
          <div
            class="w-full flex lg:hidden items-center justify-between gap-2 flex-wrap pt-2.5 border-t"
            :class="isDark ? 'border-slate-800' : 'border-slate-200/70'"
            @click.stop
          >
            <div class="flex items-center gap-1.5 flex-wrap min-w-0">
              <a
                v-if="getCleanTelHref(c.phone)"
                :href="getCleanTelHref(c.phone)"
                class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--acc)] text-white text-[10px] font-black shadow-2xs active:scale-95 transition-transform"
              >
                <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                <span>{{ c.phone }}</span>
              </a>

              <a
                v-if="c.email"
                :href="`mailto:${c.email}`"
                class="inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[10px] font-bold truncate max-w-[180px]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
              >
                <span>✉ {{ c.email }}</span>
              </a>

              <span
                v-if="c.contact_person"
                @click="copyToClipboard(c.contact_person, 'Osoba kontaktowa')"
                class="inline-flex items-center px-2 py-1 rounded-lg border text-[10px] font-bold cursor-pointer truncate max-w-[160px]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                {{ c.contact_person }}
              </span>

              <span
                v-if="c.sla_hours || c.sla"
                class="inline-flex items-center px-2 py-1 rounded-lg border text-[10px] font-black text-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-white border-slate-200'"
              >
                SLA {{ String(c.sla_hours || c.sla).replace(/h$/i, '') }}h
              </span>

              <span
                v-if="getClientOffersSummary(c).count > 0"
                class="inline-flex items-center px-2 py-1 rounded-lg border text-[10px] font-black bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]"
              >
                Oferty: {{ getClientOffersSummary(c).count }}
              </span>

              <span
                v-for="tb in getContractTermBadges(c)"
                :key="'mtb_' + c.id + '_' + tb.id"
                class="inline-flex items-center px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase"
                :class="tb.badgeClass"
              >
                {{ tb.label }}
              </span>

              <span
                v-if="getContractPeriodInfo(c).hasPeriod"
                class="inline-flex items-center px-2 py-1 rounded-lg border text-[9.5px] font-mono font-black"
                :class="getContractPeriodBadgeClass(getContractPeriodInfo(c))"
              >
                {{ getContractPeriodInfo(c).shortLabel }}
              </span>
            </div>

            <span class="sm:hidden text-[10px] font-mono font-black text-slate-400 ml-auto shrink-0">
              Stacje: {{ getMetrics(c).total }}
            </span>
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- ROZWIJANA TREŚĆ AKORDEONU (v-if — ZERO UKRYTYCH TABEL W DOM)    -->
        <!-- =============================================================== -->
        <div
          v-if="expandedIds.includes(c.id)"
          class="overflow-hidden"
          :class="isDark ? 'bg-[#0b1120]/85' : 'bg-slate-50/85'"
        >
          <!-- Górny pasek sprawności + przyciski akcji pod kciuk -->
          <div
            class="flex items-center justify-between flex-wrap gap-3 p-3.5 sm:p-4 border-b"
            :class="isDark ? 'border-slate-800 bg-slate-900/60' : 'border-slate-200/70 bg-white'"
          >
            <div class="flex flex-col gap-1.5 w-full sm:w-72">
              <div class="flex items-center gap-1.5 text-[9px] font-black uppercase text-slate-400 tracking-widest">
                <svg class="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="4" y1="9" x2="20" y2="9"/><line x1="4" y1="15" x2="20" y2="15"/><line x1="10" y1="3" x2="8" y2="21"/><line x1="16" y1="3" x2="14" y2="21"/></svg>
                Sprawność sieci klienta
              </div>
              <div class="flex items-center gap-3">
                <div class="flex-1 h-2.5 rounded-full overflow-hidden shadow-inner" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'">
                  <div class="h-full rounded-full transition-all duration-300" :style="{ width: getMetrics(c).efficiency + '%', backgroundColor: getMetrics(c).color }"></div>
                </div>
                <span class="text-[11px] font-black shrink-0" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                  {{ getMetrics(c).working }} / {{ getMetrics(c).total }} Działa
                </span>
              </div>
            </div>

            <!-- PRZYCISKI AKCJI -->
            <div class="flex items-center gap-2 flex-wrap justify-end w-full sm:w-auto">
              <button
                @click.stop="$emit('create-offer', c)"
                class="h-9 sm:h-8 px-3.5 flex items-center gap-1.5 bg-[var(--acc-soft)] border border-[var(--acc-border)] rounded-xl sm:rounded-lg text-[10.5px] sm:text-[10px] font-black uppercase tracking-wider text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white shadow-2xs active:scale-95 transition-all cursor-pointer"
                title="Utwórz nową ofertę PDF dla tego klienta"
              >
                <span>+ Oferta PDF</span>
              </button>

              <button
                v-if="canManage"
                @click.stop="$emit('merge-client', c)"
                class="h-9 sm:h-8 px-3 flex items-center gap-1.5 border rounded-xl sm:rounded-lg text-[10.5px] sm:text-[10px] font-black uppercase tracking-wider hover:bg-amber-500 hover:text-white hover:border-amber-500 shadow-2xs active:scale-95 transition-all cursor-pointer"
                :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'"
                title="Scal duplikat klienta z inną firmą"
              >
                <span>Scal</span>
              </button>

              <button
                v-if="canManage"
                @click.stop="$emit('edit-client', c)"
                class="h-9 sm:h-8 px-3 flex items-center gap-1.5 border rounded-xl sm:rounded-lg hover:text-[var(--acc)] hover:border-[var(--acc)] text-[10.5px] sm:text-[10px] font-black uppercase tracking-wider shadow-2xs active:scale-95 transition-all cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
                title="Edytuj dane klienta i NIP"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                <span>Edytuj</span>
              </button>

              <button
                v-if="canManage"
                @click.stop="$emit('delete-client', c)"
                class="w-9 h-9 sm:w-8 sm:h-8 flex items-center justify-center border rounded-xl sm:rounded-lg hover:text-red-500 hover:border-red-400 shadow-2xs active:scale-95 transition-all cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-slate-200 text-slate-500'"
                title="Usuń klienta"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          </div>

          <!-- KARTA DANYCH REJESTROWYCH, UMOWY I KONTAKTU CRM -->
          <div
            class="p-3 sm:p-4 border-b grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 text-xs"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/50' : 'border-slate-200/70 bg-slate-50/90'"
          >
            <!-- 1. NIP i Nazwa własna -->
            <div
              class="lg:col-span-3 p-3 rounded-xl border flex flex-col justify-between gap-1.5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">NIP i Nazwa własna</span>
                <span class="text-[9.5px] font-extrabold uppercase text-[var(--acc)]">
                  {{ isPrivateClient(c) ? 'Osoba prywatna' : 'Firma B2B' }}
                </span>
              </div>

              <div v-if="c.custom_name" class="text-xs font-extrabold truncate" :class="isDark ? 'text-emerald-300' : 'text-[#1c4516]'">
                Nazwa własna: {{ c.custom_name }}
              </div>

              <div v-if="c.nip" class="flex items-center justify-between gap-2">
                <span class="font-mono font-black text-sm" :class="isDark ? 'text-white' : 'text-slate-900'">
                  {{ formatNipDisplay(c.nip) }}
                </span>
                <button
                  type="button"
                  @click.stop="copyNip(c.nip)"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                >
                  Kopiuj
                </button>
              </div>
              <button
                v-else-if="canManage && !isPrivateClient(c)"
                type="button"
                @click.stop="$emit('edit-client', c)"
                class="text-left text-[11px] font-black text-[var(--acc)] hover:underline cursor-pointer"
              >
                + Uzupełnij NIP / nazwę własną
              </button>
              <span v-else class="text-[11px] italic text-slate-400">Nie podano numeru NIP</span>
            </div>

            <!-- 2. Warunki umowy i okres obowiązywania -->
            <div
              class="lg:col-span-3 p-3 rounded-xl border flex flex-col justify-between gap-1.5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Warunki i okres umowy</span>
                <span v-if="c.sla_hours || c.sla" class="text-[9.5px] font-mono font-black text-[var(--acc)]">
                  SLA {{ String(c.sla_hours || c.sla).replace(/h$/i, '') }}h
                </span>
              </div>

              <div v-if="getContractTermBadges(c).length > 0" class="flex items-center gap-1 flex-wrap">
                <span
                  v-for="tb in getContractTermBadges(c)"
                  :key="'etb_' + c.id + '_' + tb.id"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                  :class="tb.badgeClass"
                >
                  {{ tb.label }}
                </span>
              </div>
              <button
                v-else-if="canManage"
                type="button"
                @click.stop="$emit('edit-client', c)"
                class="text-left text-[11px] font-black text-[var(--acc)] hover:underline cursor-pointer"
              >
                + Określ warunki umowy
              </button>
              <span v-else class="text-[11px] italic text-slate-400">Brak przypisanych warunków</span>

              <div v-if="getContractPeriodInfo(c).hasPeriod" class="flex items-center justify-between gap-1.5 flex-wrap pt-0.5">
                <span
                  class="px-2 py-0.5 rounded-md border text-[10px] font-mono font-black"
                  :class="getContractPeriodBadgeClass(getContractPeriodInfo(c))"
                >
                  {{ getContractPeriodInfo(c).fullLabel }}
                </span>
                <span
                  v-if="getContractPeriodInfo(c).daysLeft !== null"
                  class="text-[10px] font-extrabold"
                  :class="getContractPeriodInfo(c).daysLeft < 0
                    ? 'text-rose-500'
                    : (getContractPeriodInfo(c).daysLeft <= 60 ? 'text-amber-500' : 'text-slate-400')"
                >
                  {{ getContractPeriodInfo(c).daysLeft < 0
                    ? `Po terminie (${Math.abs(getContractPeriodInfo(c).daysLeft)} dni)`
                    : `Pozostało: ${getContractPeriodInfo(c).daysLeft} dni`
                  }}
                </span>
              </div>
              <span v-else class="text-[10.5px] italic text-slate-400">Brak zdefiniowanego okresu</span>
            </div>

            <!-- 3. Adres rozliczeniowy -->
            <div
              class="lg:col-span-2 p-3 rounded-xl border flex flex-col justify-between gap-1"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Adres rozliczeniowy</span>
              <span
                v-if="c.city || c.address"
                @click.stop="copyToClipboard([c.city, c.address].filter(Boolean).join(', '), 'Adres klienta')"
                class="font-bold leading-snug cursor-pointer hover:text-[var(--acc)]"
                :class="isDark ? 'text-slate-200' : 'text-slate-800'"
              >
                {{ [c.city, c.address].filter(Boolean).join(', ') }}
              </span>
              <span v-else class="text-[11px] italic text-slate-400">Brak wpisanego adresu</span>
            </div>

            <!-- 4. Kontakt decyzyjny -->
            <div
              class="lg:col-span-2 p-3 rounded-xl border flex flex-col justify-between gap-1"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Kontakt decyzyjny</span>
              <div class="space-y-0.5">
                <div class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ c.contact_person || 'Brak przypisanej osoby' }}
                </div>
                <div class="flex items-center gap-2 flex-wrap text-[11px] font-mono font-bold text-slate-400">
                  <span v-if="c.phone" @click.stop="copyToClipboard(c.phone, 'Telefon')" class="cursor-pointer hover:text-[var(--acc)]">{{ c.phone }}</span>
                  <span v-if="c.email" @click.stop="copyToClipboard(c.email, 'E-mail')" class="cursor-pointer hover:text-[var(--acc)] truncate max-w-[165px]">{{ c.email }}</span>
                </div>
              </div>
            </div>

            <!-- 5. Notatki i MRR -->
            <div
              class="lg:col-span-2 p-3 rounded-xl border flex flex-col justify-between gap-1"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Notatki</span>
                <span v-if="Number(c.mrr) > 0" class="text-[9.5px] font-mono font-black text-sky-500">
                  MRR: {{ formatMoney(c.mrr) }} zł
                </span>
              </div>
              <div
                v-if="c.notes"
                class="text-[11px] font-medium leading-snug whitespace-pre-line break-words max-h-20 overflow-y-auto custom-scrollbar"
                :class="isDark ? 'text-slate-300' : 'text-slate-600'"
              >
                {{ c.notes }}
              </div>
              <span v-else class="text-[11px] italic text-slate-400">Brak dodatkowych notatek</span>
            </div>
          </div>

          <!-- Pasek nagłówkowy sekcji stacji -->
          <div
            class="px-4 py-2.5 text-[10px] font-black uppercase tracking-widest flex items-center justify-between gap-2 border-b flex-wrap"
            :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100/90 border-slate-200/70 text-slate-500'"
          >
            <div class="flex items-center gap-2">
              <svg class="w-4 h-4 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              <span>Infrastruktura stacji ładowania ({{ getFilteredStations(c).length }})</span>
            </div>
            <span v-if="getClientOffersSummary(c).count > 0" class="text-[10px] font-mono font-black text-[var(--acc)]">
              Łączna wartość ofert: {{ formatMoney(getClientOffersSummary(c).totalNetto) }} zł netto
            </span>
          </div>

          <!-- A. KARTY STACJI NA TELEFONIE (< md) -->
          <div class="md:hidden divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <div v-if="getFilteredStations(c).length === 0" class="py-6 px-4 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
              Brak przypisanych stacji pasujących do wyszukiwania
            </div>
            <div
              v-for="(st, sIdx) in getFilteredStations(c)"
              :key="'mst_' + (st.id || sIdx)"
              class="p-3.5 space-y-2.5"
              :class="getStationZebraRowClass(sIdx)"
            >
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    @click="$emit('open-analytics', st)"
                    class="font-mono font-black text-sm text-[var(--acc)] hover:underline truncate cursor-pointer"
                  >
                    {{ getShortName(st) }}
                  </button>
                  <span class="text-[10.5px] font-bold text-slate-400 truncate">{{ st.model || '' }}</span>
                </div>

                <span
                  v-if="!st.active_ticket_id"
                  class="px-2 py-0.5 rounded text-[9px] font-black uppercase border shrink-0"
                  :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'"
                >
                  SPRAWNA
                </span>
                <span v-else class="px-2 py-0.5 rounded border text-[9.5px] font-mono font-black shrink-0" :class="getBadgeClass(st.ticket_status)">
                  #{{ String(st.active_ticket_id).replace(/^#/, '') }}
                </span>
              </div>

              <div class="text-[11.5px] font-semibold leading-snug" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ [st.city, st.street, st.street_number].filter(Boolean).join(', ') || st.location || 'Brak lokalizacji' }}
              </div>

              <div class="flex items-center justify-between gap-2 pt-0.5">
                <span
                  v-if="st.technician_id || st.tech"
                  class="border px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase truncate max-w-[160px]"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  :style="getTechPillStyle(st.technician_id || st.tech)"
                >
                  {{ String(st.technician_id || st.tech).split(',')[0].trim() }}
                </span>
                <span v-else class="text-[10px] italic text-slate-400">Brak technika</span>

                <div class="flex items-center gap-1.5 ml-auto">
                  <a
                    v-if="getStationGpsUrl(st)"
                    :href="getStationGpsUrl(st)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="h-7 px-2.5 rounded-lg border text-[9.5px] font-black uppercase flex items-center gap-1 active:scale-95 transition-transform"
                    :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
                  >
                    <span>GPS</span>
                  </a>
                  <button
                    v-if="st.gps_lat && st.gps_lng"
                    type="button"
                    @click.stop="jumpToMap(st)"
                    class="h-7 px-2.5 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer active:scale-95 transition-transform"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
                  >
                    Mapa
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- B. TABELA STACJI NA DESKTOPIE (>= md — ZE WZMOCNIONĄ ZEBRĄ) -->
          <div class="hidden md:block p-2.5 overflow-x-auto custom-scrollbar">
            <div class="rounded-xl border overflow-hidden" :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'">
              <table class="w-full min-w-[680px] text-left border-collapse table-fixed select-none">
                <thead :class="isDark ? 'bg-[#0b1120] border-b border-slate-800 text-slate-400' : 'bg-slate-100 border-b border-slate-200 text-slate-500'">
                  <tr>
                    <th class="w-[22%] py-2.5 px-4 text-[10px] font-black uppercase tracking-widest">Nazwa Stacji</th>
                    <th class="w-[34%] py-2.5 px-4 text-[10px] font-black uppercase tracking-widest">Lokalizacja / Model</th>
                    <th class="w-[22%] py-2.5 px-4 text-[10px] font-black uppercase tracking-widest">Technik (Rejon)</th>
                    <th class="w-[22%] py-2.5 px-4 text-[10px] font-black uppercase tracking-widest text-right">Zgłoszenie</th>
                  </tr>
                </thead>
                <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                  <tr v-if="getFilteredStations(c).length === 0">
                    <td colspan="4" class="py-6 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Brak przypisanych stacji pasujących do wyszukiwania
                    </td>
                  </tr>
                  <tr
                    v-for="(st, idx) in getFilteredStations(c)"
                    :key="st.id || idx"
                    class="transition-colors hover:bg-[var(--acc-soft)]"
                    :class="getStationZebraRowClass(idx)"
                  >
                    <td class="py-3 px-4 text-[13px] font-bold">
                      <div class="flex items-center gap-2 min-w-0">
                        <button
                          v-if="st.gps_lat && st.gps_lng"
                          type="button"
                          @click.stop="jumpToMap(st)"
                          class="text-slate-400 hover:text-[var(--acc)] transition-colors shrink-0 cursor-pointer"
                          title="Skocz do tej stacji na Mapie"
                        >
                          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                        </button>
                        <span
                          @click="$emit('open-analytics', st)"
                          class="truncate font-mono font-black cursor-pointer hover:text-[var(--acc)] transition-colors"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          title="Otwórz analitykę stacji"
                        >
                          {{ getShortName(st) }}
                        </span>
                      </div>
                    </td>

                    <td class="py-3 px-4 text-xs">
                      <div class="font-bold truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                        {{ [st.city, st.street, st.street_number].filter(Boolean).join(', ') || st.location || 'Brak lokalizacji' }}
                      </div>
                      <div v-if="st.model" class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">{{ st.model }}</div>
                    </td>

                    <td class="py-3 px-4">
                      <span
                        v-if="st.technician_id || st.tech"
                        class="border px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase truncate max-w-full block w-fit shadow-2xs"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                        :style="getTechPillStyle(st.technician_id || st.tech)"
                      >
                        {{ String(st.technician_id || st.tech).split(',')[0].trim() }}
                      </span>
                      <span v-else class="text-[10px] font-bold text-slate-400 opacity-60 uppercase">Nieprzypisany</span>
                    </td>

                    <td class="py-3 px-4 text-right">
                      <span
                        v-if="!st.active_ticket_id"
                        class="inline-flex items-center justify-center px-2.5 py-1 border rounded-md text-[9px] font-black uppercase tracking-wider"
                        :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'"
                      >
                        SPRAWNA
                      </span>
                      <div v-else class="flex flex-col items-end gap-0.5">
                        <span class="inline-flex items-center justify-center px-2.5 py-1 border rounded-md text-[10px] font-mono font-black tracking-wider" :class="getBadgeClass(st.ticket_status)">
                          #{{ String(st.active_ticket_id).replace(/^#/, '') }}
                        </span>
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
    </div>

    <div
      v-if="hasMore"
      class="p-6 text-center border-t rounded-b-2xl mt-4"
      :class="isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'"
    >
      <button
        @click="$emit('load-more')"
        class="border font-bold px-6 py-2.5 rounded-xl hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors shadow-sm text-xs uppercase tracking-widest cursor-pointer"
        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
      >
        Załaduj więcej wyników ({{ paginatedClients.length }} z {{ clients.length }})
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import {
  CLIENT_CONTRACT_TERMS_OPTIONS,
  parseClientContractTerms,
  evaluateClientContractStatus
} from '../../stores/useClientsStore'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useMapStore } from '../../stores/useMapStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

const props = defineProps({
  clients: { type: Array, default: () => [] },
  allStations: { type: Array, default: () => [] },
  stationsByClientMap: { type: Object, default: null },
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

const { isDark, canManage, activeAccentHex, accentCssVars, hexWithAlpha } = useModalIntelligence()

const paginatedClients = computed(() =>
  props.clients.slice(0, props.currentPage * props.itemsPerPage)
)

const hasMore = computed(() =>
  props.clients.length > props.currentPage * props.itemsPerPage
)

// Zbuforowany indeks O(1) stacji, sprawności i kolorów dla widocznych klientów (zero wielokrotnego filtrowania na wiersz)
const fallbackStationsIndex = computed(() => {
  if (props.stationsByClientMap instanceof Map) return props.stationsByClientMap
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

const getStations = (c) => fallbackStationsIndex.value.get(c.id) || []

const clientMetricsMap = computed(() => {
  const dark = isDark.value
  const map = new Map()

  paginatedClients.value.forEach(c => {
    const list = getStations(c)
    const total = list.length
    let working = 0

    for (let i = 0; i < total; i++) {
      const s = list[i]
      if (!s.active_ticket_id || String(s.active_ticket_id).trim() === '') {
        working++
      }
    }

    const efficiency = total > 0 ? Math.round((working / total) * 100) : 0
    const hue = Math.round(efficiency * 1.2)
    const color = total > 0 ? `hsl(${hue}, 85%, ${dark ? '56%' : '42%'})` : '#94a3b8'
    const effSoft = total > 0
      ? `hsla(${hue}, 85%, 45%, ${dark ? 0.16 : 0.10})`
      : (dark ? 'rgba(30, 41, 59, 0.8)' : 'rgba(241, 245, 249, 0.9)')

    map.set(c.id, { total, working, efficiency, hue, color, effSoft })
  })

  return map
})

const getMetrics = (c) =>
  clientMetricsMap.value.get(c.id) || { total: 0, working: 0, efficiency: 0, hue: 120, color: '#94a3b8', effSoft: 'transparent' }

// Wzmocniona zebra kart klientów (spójna z Technicians, Storage i Stations)
const getClientCardZebraClass = (c, cIdx) => {
  const isExp = props.expandedIds.includes(c.id)
  if (isExp) {
    return isDark.value ? 'bg-slate-900 shadow-lg' : 'bg-white shadow-md'
  }
  if (isDark.value) {
    return cIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  }
  return cIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/75'
}

const getClientBorderStyle = (c) => {
  const m = getMetrics(c)
  const isExpanded = props.expandedIds.includes(c.id)
  const vars = { '--eff-soft': m.effSoft }

  if (m.total === 0) {
    const borderCol = isDark.value
      ? (isExpanded ? '#475569' : '#1e293b')
      : (isExpanded ? '#94a3b8' : '#cbd5e1')
    return { ...vars, borderColor: borderCol }
  }

  return {
    ...vars,
    borderColor: `hsla(${m.hue}, 85%, 45%, ${isExpanded ? 0.65 : 0.36})`
  }
}

const getStationZebraRowClass = (sIdx) => {
  if (isDark.value) return sIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  return sIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
}

const getFilteredStations = (c) => {
  const allClientStations = getStations(c)
  const validSearch = props.searchQueries.filter(q => q.text.trim() !== '')
  if (validSearch.length === 0) return allClientStations

  const clientMatchedDirectly = validSearch.every(q =>
    `${c.name || ''} ${c.custom_name || ''} ${c.nip || ''} ${c.contract_terms || ''}`.toLowerCase().includes(q.text.trim().toLowerCase())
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

const techStyleLookup = computed(() => {
  const map = new Map()
  ;[...(techniciansStore.technicians || []), ...(mapStore.techs || [])].forEach(t => {
    const nm = t?.name
    const col = t?.zone_color || t?.color
    if (nm && col) {
      map.set(
        nm.trim().toLowerCase(),
        `background-color: ${hexWithAlpha(col, isDark.value ? 0.28 : 0.24)}; border-color: ${hexWithAlpha(col, 0.65)};`
      )
    }
  })
  return map
})

const getTechPillStyle = (techRaw) => {
  const first = String(techRaw || '').split(',')[0].trim().toLowerCase()
  return techStyleLookup.value.get(first) ||
    `background-color: ${hexWithAlpha(activeAccentHex.value, isDark.value ? 0.22 : 0.18)}; border-color: ${hexWithAlpha(activeAccentHex.value, 0.55)};`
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
  if (tStatus.includes('oczekuje') || tStatus.includes('części')) {
    return isDark.value ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-orange-50 border-orange-200 text-orange-600'
  }
  if (tStatus.includes('przegląd') || tStatus.includes('udt')) {
    return isDark.value ? 'bg-sky-500/20 border-sky-500/40 text-sky-300' : 'bg-blue-50 border-blue-200 text-blue-600'
  }
  return isDark.value ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-red-50 border-red-200 text-red-600'
}

const isPrivateClient = (c) => {
  const rawType = String(c?.client_type || c?.type || c?.category || '').toLowerCase()
  if (c?.is_private === true || String(c?.is_private || '').toUpperCase() === 'TAK') return true
  return rawType.includes('prywat') || rawType.includes('private') || rawType.includes('osoba') || rawType.includes('indywidual')
}

const formatNipDisplay = (rawNip) => {
  const clean = String(rawNip || '').replace(/^NIP\s*:?\s*/i, '').replace(/[\s-]+/g, '').toUpperCase()
  if (!clean) return ''
  const plMatch = clean.match(/^(PL)?(\d{3})(\d{3})(\d{2})(\d{2})$/)
  if (plMatch) {
    const pref = plMatch[1] ? 'PL ' : ''
    return `${pref}${plMatch[2]}-${plMatch[3]}-${plMatch[4]}-${plMatch[5]}`
  }
  return clean
}

const copyNip = (rawNip) => {
  const clean = String(rawNip || '').replace(/^NIP\s*:?\s*/i, '').replace(/[\s-]+/g, '').toUpperCase()
  if (!clean) return
  navigator.clipboard?.writeText(clean).then(() => {
    emit('copy', `Skopiowano NIP: ${clean}`)
  })
}

const getCleanTelHref = (rawPhone) => {
  const cleaned = String(rawPhone || '').replace(/[^\d+]/g, '')
  return cleaned.length >= 5 ? `tel:${cleaned}` : ''
}

const getStationGpsUrl = (st) => {
  if (!st) return ''
  const lat = parseFloat(String(st.gps_lat || '').replace(',', '.'))
  const lng = parseFloat(String(st.gps_lng || '').replace(',', '.'))
  if (!isNaN(lat) && !isNaN(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
  }
  const addr = [st.street, st.street_number, st.city].map(x => String(x || '').trim()).filter(Boolean).join(' ')
  return addr ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}` : ''
}

const jumpToMap = (st) => {
  settingsStore.requestMapJump(st)
}

const hasDistinctCustomName = (c) => {
  const cn = String(c?.custom_name || '').trim()
  if (!cn) return false
  return cn.toLowerCase() !== String(c?.name || '').trim().toLowerCase()
}

const getContractTermBadges = (c) => {
  const ids = parseClientContractTerms(c?.contract_terms)
  const dark = isDark.value
  const styleMap = {
    OPERATOR: dark
      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
      : 'bg-emerald-50 border-emerald-200 text-emerald-800',
    DZIERZAWA: dark
      ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
      : 'bg-violet-50 border-violet-200 text-violet-800',
    OFERTA: dark
      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
      : 'bg-amber-50 border-amber-200 text-amber-800',
    UMOWA_SLA: dark
      ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
      : 'bg-sky-50 border-sky-200 text-sky-800'
  }
  return ids.map(id => ({
    id,
    label: CLIENT_CONTRACT_TERMS_OPTIONS.find(o => o.id === id)?.label || id,
    badgeClass: styleMap[id] || (dark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700')
  }))
}

const getContractPeriodInfo = (c) => evaluateClientContractStatus(c)

const getContractPeriodBadgeClass = (info) => {
  const dark = isDark.value
  if (info.state === 'EXPIRED') {
    return dark
      ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
      : 'bg-rose-50 border-rose-300 text-rose-700'
  }
  if (info.state === 'EXPIRING_SOON') {
    return dark
      ? 'bg-amber-500/20 border-amber-500/45 text-amber-300'
      : 'bg-amber-50 border-amber-300 text-amber-800'
  }
  if (info.state === 'INDEFINITE') {
    return dark
      ? 'bg-teal-500/15 border-teal-500/35 text-teal-300'
      : 'bg-teal-50 border-teal-200 text-teal-800'
  }
  return dark
    ? 'bg-slate-800 border-slate-700 text-slate-300'
    : 'bg-slate-100 border-slate-200 text-slate-700'
}

const copyToClipboard = (val, label) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => {
    emit('copy', label)
  })
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>