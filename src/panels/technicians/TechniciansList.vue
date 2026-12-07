<template>
  <div class="w-full flex flex-col gap-3 pb-16 relative z-10">
    <div
      v-if="technicians.length === 0"
      class="py-16 sm:py-20 px-4 text-center font-bold border rounded-2xl shadow-sm w-full"
      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'"
    >
      Brak pracowników spełniających kryteria.
    </div>

    <div
      v-for="(tech, idx) in technicians"
      :key="tech.id"
      :style="getTechCssVars(tech)"
      class="tech-card group w-full flex flex-col border rounded-2xl transition-all duration-200"
      :class="getCardContainerClass(tech, idx)"
    >
      <!-- =============================================================== -->
      <!-- NAGŁÓWEK KARTY PRACOWNIKA (1:1 STRUKTURA + RESPONSYWNOŚĆ)       -->
      <!-- =============================================================== -->
      <div
        @click="$emit('toggle', tech.id)"
        class="flex items-center justify-between p-3.5 cursor-pointer select-none transition-colors rounded-2xl gap-3 sm:gap-4 flex-wrap lg:flex-nowrap"
        :class="expandedIds.includes(tech.id) ? 'bg-[var(--tech-soft)] rounded-b-none' : 'hover:bg-[var(--acc-soft)]'"
      >
        <!-- Lewa sekcja: Zaznaczenie + Awatar + Imię i Status obecności -->
        <div class="flex items-center gap-3 sm:gap-4 min-w-[210px] flex-1">
          <div v-if="canManage" class="flex items-center pl-1" @click.stop>
            <div
              @click.stop="$emit('toggle-select', tech.id)"
              class="w-1.5 h-6 rounded-full cursor-pointer transition-all shrink-0"
              :class="selectedIds.includes(tech.id)
                ? 'bg-[var(--tech-col)] shadow-[0_0_10px_var(--tech-glow)] scale-y-110'
                : (isDark ? 'bg-slate-700 group-hover:bg-slate-500' : 'bg-slate-300 group-hover:bg-slate-400')"
            ></div>
          </div>

          <div class="relative shrink-0">
            <div
              class="w-11 h-11 sm:w-12 sm:h-12 rounded-xl flex items-center justify-center text-white font-black text-base sm:text-lg shadow-sm transition-all"
              :class="!isTechActive(tech) ? 'opacity-55 grayscale-[45%]' : ''"
              :style="{ backgroundColor: getTechColor(tech) }"
            >
              {{ getInitials(tech.name) }}
            </div>
            <span
              class="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full border-2"
              :class="[
                isDark ? 'border-slate-900' : 'border-white',
                !isTechActive(tech)
                  ? 'bg-slate-400'
                  : (getTechStats(tech).isAbsentToday ? 'bg-red-500' : 'bg-emerald-500')
              ]"
              :title="!isTechActive(tech) ? 'Archiwalny / Nieaktywny' : (getTechStats(tech).isAbsentToday ? 'Dzisiaj nieobecny / Urlop' : 'Dostępny')"
            ></span>
          </div>

          <div class="flex flex-col min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3
                class="text-sm sm:text-[15px] font-black tracking-tight uppercase truncate"
                :class="!isTechActive(tech)
                  ? 'text-slate-400'
                  : (isDark ? 'text-slate-100' : 'text-slate-800')"
              >
                {{ tech.name }}
              </h3>
              <span
                v-if="isTechnician && isMyTechRecord(tech)"
                class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0 bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]"
              >
                Moja karta
              </span>
              <span
                v-if="!isTechActive(tech)"
                class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0"
                :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-800 border-amber-300'"
              >
                Archiwalny
              </span>
              <button
                v-if="canManage && !isTechActive(tech)"
                type="button"
                @click.stop="$emit('toggle-active', tech)"
                class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border cursor-pointer transition-colors shrink-0 bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)] hover:brightness-95"
                title="Przywróć pracownika na aktywne listy systemowe"
              >
                ↺ Przywróć
              </button>
              <kbd
                v-if="tech.shortcut_key"
                class="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border flex items-center gap-1 shrink-0"
                :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-white/90 text-slate-500 border-slate-200'"
              >
                {{ tech.shortcut_key }}
              </kbd>
              <span
                v-if="tech.base_city"
                class="inline-flex items-center gap-1 text-[9.5px] font-extrabold px-2 py-0.5 rounded-md border shrink-0"
                :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-white/90 text-slate-600 border-slate-200'"
              >
                <svg class="w-3 h-3 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span>{{ tech.base_city }}</span>
              </span>
              <span
                v-if="isTechActive(tech) && getTechStats(tech).isAbsentToday"
                class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0"
                :class="isDark ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-red-50 text-red-600 border-red-200'"
              >
                Urlop dziś
              </span>
            </div>
            <div
              v-if="tech.email"
              @click.stop="copyValue(tech.email, 'E-mail')"
              class="text-[11px] font-semibold text-slate-400 truncate mt-0.5 cursor-pointer w-fit hover:text-[var(--acc)] transition-colors"
            >
              {{ tech.email }}
            </div>
          </div>
        </div>

        <!-- Środkowa sekcja: Pojazd, Uprawnienia / Umowa, Telefon -->
        <div class="hidden md:flex flex-col items-start justify-center flex-1 gap-1.5 min-w-[240px]" @click.stop>
          <div class="flex items-center gap-2 flex-wrap">
            <span
              @click="tech.car_plate ? copyValue(tech.car_plate, 'Nr rejestracyjny') : null"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider border"
              :class="[
                getTechStats(tech).fleetAlert
                  ? (isDark ? 'border-amber-500/40 bg-amber-500/20 text-amber-300' : 'border-amber-300 bg-amber-50 text-amber-800')
                  : (isDark ? 'border-sky-500/30 bg-sky-500/15 text-sky-300' : 'border-blue-200 text-blue-700 bg-blue-50'),
                tech.car_plate ? 'cursor-pointer hover:brightness-95' : 'opacity-60'
              ]"
              :title="getTechStats(tech).fleetTooltip"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/><path d="M14 9h4l4 4v5h-3"/><circle cx="7.5" cy="18" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/></svg>
              {{ tech.car_plate || 'BRAK POJAZDU' }}
            </span>

            <template v-if="getCredSummary(tech).urgentBadges.length > 0">
              <span
                v-for="ub in getCredSummary(tech).urgentBadges"
                :key="ub.key"
                class="inline-flex items-center px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider border"
                :class="ub.badge"
              >
                {{ ub.text }}
              </span>
            </template>
            <span
              v-else-if="getCredSummary(tech).totalCerts > 0"
              class="inline-flex items-center px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider border"
              :class="isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
            >
              ✓ Uprawnienia: {{ getCredSummary(tech).totalCerts }} OK
            </span>
            <span
              v-else
              class="inline-flex items-center px-2.5 py-1 rounded-md text-[9.5px] font-black uppercase tracking-wider border"
              :class="isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-white/80 text-slate-400 border-slate-200'"
            >
              Brak uprawnień
            </span>

            <span
              v-if="evalDate(tech.contract_expiry).isExpired || evalDate(tech.contract_expiry).isExpiring"
              class="inline-flex items-center px-2 py-1 rounded-md text-[9px] font-black uppercase tracking-wider border"
              :class="evalDate(tech.contract_expiry, 'UMOWA').badge"
            >
              {{ evalDate(tech.contract_expiry, 'UMOWA').text }}
            </span>
          </div>

          <div
            @click="tech.phone ? copyValue(tech.phone, 'Telefon') : null"
            class="flex items-center gap-1.5 text-xs font-bold hover:text-[var(--acc)] transition-colors"
            :class="[
              tech.phone ? 'cursor-pointer' : 'font-medium opacity-60',
              isDark ? 'text-slate-300' : 'text-slate-600'
            ]"
          >
            <svg class="w-3.5 h-3.5 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
            <span>{{ tech.phone || 'Brak numeru telefonu' }}</span>
          </div>
        </div>

        <!-- Prawa sekcja: żywe liczniki operacyjne (kliknięcie otwiera od razu daną zakładkę) + strzałka -->
        <div class="flex items-center gap-2.5 shrink-0 ml-auto">
          <div class="hidden sm:flex items-center gap-2" @click.stop>
            <button
              type="button"
              @click="openTechOnTab(tech.id, 'STATIONS')"
              class="flex flex-col items-center min-w-[54px] px-2 py-1 rounded-xl border shadow-2xs hover:border-[var(--acc)] transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-800'"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-65">Stacje</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).stations.length }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'TICKETS')"
              class="flex flex-col items-center min-w-[58px] px-2 py-1 rounded-xl border hover:border-[var(--acc)] transition-colors cursor-pointer"
              :class="getTechStats(tech).openTickets.length > 0
                ? (isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800')
                : (isDark ? 'bg-slate-900/90 border-slate-700 text-slate-300' : 'bg-white border-slate-200/90 text-slate-700')"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-75">Zgłosz.</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).openTickets.length }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'VAN')"
              class="flex flex-col items-center min-w-[56px] px-2 py-1 rounded-xl border hover:border-[var(--acc)] transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-900/90 border-slate-700 text-slate-200' : 'bg-white border-slate-200/90 text-slate-700'"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-65">W aucie</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).totalVanStock }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'CERTS')"
              class="flex flex-col items-center min-w-[56px] px-2 py-1 rounded-xl border hover:border-[var(--acc)] transition-colors cursor-pointer"
              :class="getCredSummary(tech).hasAlerts
                ? (isDark ? 'bg-red-500/15 border-red-500/35 text-red-300' : 'bg-red-50 border-red-200 text-red-700')
                : (isDark ? 'bg-slate-900/90 border-slate-700 text-slate-200' : 'bg-white border-slate-200/90 text-slate-700')"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-75">Uprawn.</span>
              <span class="font-mono font-black text-xs">{{ getCredSummary(tech).totalCerts }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'SCHEDULE')"
              class="flex flex-col items-center min-w-[66px] px-2 py-1 rounded-xl border hover:border-[var(--acc)] transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-900/90 border-slate-700 text-slate-200' : 'bg-white border-slate-200/90 text-slate-700'"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-65">Tydzień</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).weekVisits }}w • {{ getTechStats(tech).weekHours }}h</span>
            </button>
          </div>

          <div
            class="flex items-center justify-center w-8 h-8 rounded-full border transition-all duration-300 ml-1"
            :class="expandedIds.includes(tech.id)
              ? 'rotate-180 border-[var(--tech-col)] text-[var(--tech-col)] bg-[var(--tech-soft)] shadow-sm'
              : (isDark ? 'text-slate-400 border-slate-700 group-hover:bg-slate-800' : 'text-slate-400 border-slate-200 bg-white group-hover:shadow-sm')"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </div>
        </div>

        <!-- Rozbudowany pasek mobilny pod kciuk (< md) -->
        <div
          class="w-full flex md:hidden flex-col gap-2 pt-2.5 border-t"
          :class="isDark ? 'border-slate-700/70' : 'border-slate-300/60'"
          @click.stop
        >
          <!-- Wiersz A: Szybki telefon, Awizacja, Pojazd oraz alerty uprawnień / umowy -->
          <div class="flex items-center gap-1.5 flex-wrap">
            <a
              v-if="tech.phone"
              :href="`tel:${String(tech.phone).replace(/\s+/g, '')}`"
              class="h-8 px-2.5 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black flex items-center gap-1.5 shadow-2xs active:scale-95 transition-transform"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              <span>{{ tech.phone }}</span>
            </a>

            <button
              type="button"
              @click="copyClearanceCard(tech)"
              class="h-8 px-2.5 rounded-xl bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-transform cursor-pointer"
              title="Kopiuj wizytówkę awizacyjną (dane, auto i uprawnienia)"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/></svg>
              <span>Awizacja</span>
            </button>

            <button
              v-if="tech.car_plate"
              type="button"
              @click="copyValue(tech.car_plate, 'Nr rejestracyjny')"
              class="h-8 px-2.5 rounded-xl border text-[10.5px] font-mono font-black flex items-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
              :class="getTechStats(tech).fleetAlert
                ? (isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800')
                : (isDark ? 'bg-sky-500/15 border-sky-500/30 text-sky-300' : 'bg-blue-50 border-blue-200 text-blue-700')"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 18H3c-.6 0-1-.4-1-1V7c0-.6.4-1 1-1h10c.6 0 1 .4 1 1v11"/><path d="M14 9h4l4 4v5h-3"/><circle cx="7.5" cy="18" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/></svg>
              <span>{{ tech.car_plate }}</span>
            </button>

            <span
              v-for="ub in getCredSummary(tech).urgentBadges"
              :key="'mob_ub_' + ub.key"
              class="inline-flex items-center px-2 py-1 rounded-lg text-[9.5px] font-black uppercase border"
              :class="ub.badge"
            >
              {{ ub.text }}
            </span>

            <span
              v-if="evalDate(tech.contract_expiry).isExpired || evalDate(tech.contract_expiry).isExpiring"
              class="inline-flex items-center px-2 py-1 rounded-lg text-[9.5px] font-black uppercase border"
              :class="evalDate(tech.contract_expiry, 'UMOWA').badge"
            >
              {{ evalDate(tech.contract_expiry, 'UMOWA').text }}
            </span>
          </div>

          <!-- Wiersz B (< sm): 4 dotykowe mini-kafelki otwierające od razu wybraną zakładkę -->
          <div class="grid sm:hidden grid-cols-4 gap-1.5 w-full">
            <button
              type="button"
              @click="openTechOnTab(tech.id, 'STATIONS')"
              class="py-1.5 px-1.5 rounded-xl border flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer"
              :class="expandedIds.includes(tech.id) && getCardTab(tech.id) === 'STATIONS'
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white border-slate-200/90 text-slate-800')"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-65">Stacje</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).stations.length }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'TICKETS')"
              class="py-1.5 px-1.5 rounded-xl border flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer"
              :class="expandedIds.includes(tech.id) && getCardTab(tech.id) === 'TICKETS'
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (getTechStats(tech).openTickets.length > 0
                  ? (isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800')
                  : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-300' : 'bg-white border-slate-200/90 text-slate-700'))"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-75">Zgłosz.</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).openTickets.length }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'VAN')"
              class="py-1.5 px-1.5 rounded-xl border flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer"
              :class="expandedIds.includes(tech.id) && getCardTab(tech.id) === 'VAN'
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white border-slate-200/90 text-slate-700')"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-65">W aucie</span>
              <span class="font-mono font-black text-xs">{{ getTechStats(tech).totalVanStock }}</span>
            </button>

            <button
              type="button"
              @click="openTechOnTab(tech.id, 'CERTS')"
              class="py-1.5 px-1.5 rounded-xl border flex flex-col items-center justify-center active:scale-95 transition-all cursor-pointer"
              :class="expandedIds.includes(tech.id) && getCardTab(tech.id) === 'CERTS'
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (getCredSummary(tech).hasAlerts
                  ? (isDark ? 'bg-red-500/15 border-red-500/35 text-red-300' : 'bg-red-50 border-red-200 text-red-700')
                  : (isDark ? 'bg-slate-900/90 border-slate-800 text-slate-200' : 'bg-white border-slate-200/90 text-slate-700'))"
            >
              <span class="text-[8.5px] font-black uppercase tracking-wider opacity-75">Uprawn.</span>
              <span class="font-mono font-black text-xs">{{ getCredSummary(tech).totalCerts }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- =============================================================== -->
      <!-- ROZWINIĘTY KOKPIT PRACOWNIKA                                    -->
      <!-- =============================================================== -->
      <div
        v-if="expandedIds.includes(tech.id)"
        class="border-t rounded-b-2xl cursor-default"
        :class="isDark ? 'border-slate-800 bg-[#0b1120]/85' : 'border-slate-200/80 bg-slate-50/80'"
      >
        <div class="p-3.5 sm:p-6 space-y-4 sm:space-y-5">

          <!-- Pasek szczegółów kadrowych i floty + przyciski akcji -->
          <div
            class="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 pb-4 border-b"
            :class="isDark ? 'border-slate-800' : 'border-slate-200/70'"
          >
            <div class="grid grid-cols-2 sm:flex sm:items-center gap-3 sm:gap-6 flex-wrap w-full xl:w-auto">
              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Umowa ważna do</span>
                <span class="text-xs font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  {{ evalDate(tech.contract_expiry).formatted || 'Czas nieokreślony' }}
                </span>
              </div>

              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Pojazd / Flota</span>
                <span class="text-xs font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  {{ tech.car_plate ? `${tech.car_plate} (${tech.car_category || 'Serwisowy'})` : (tech.car_category || 'Brak przypisanego auta') }}
                </span>
              </div>

              <div v-if="getTechStats(tech).fleetVehicle" class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Przegląd / OC z Floty</span>
                <div class="flex items-center gap-1.5 flex-wrap text-[11px] font-bold">
                  <span :class="evalDate(getTechStats(tech).fleetVehicle.inspection_date).isExpired ? 'text-red-500' : (isDark ? 'text-slate-200' : 'text-slate-700')">
                    Badanie: {{ evalDate(getTechStats(tech).fleetVehicle.inspection_date).formatted || '-' }}
                  </span>
                  <span class="text-slate-400">•</span>
                  <span :class="evalDate(getTechStats(tech).fleetVehicle.insurance_date).isExpired ? 'text-red-500' : (isDark ? 'text-slate-200' : 'text-slate-700')">
                    OC: {{ evalDate(getTechStats(tech).fleetVehicle.insurance_date).formatted || '-' }}
                  </span>
                </div>
              </div>

              <div class="flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Kolor strefy</span>
                <div class="flex items-center gap-1.5">
                  <span class="w-3 h-3 rounded-full border border-black/15" :style="{ backgroundColor: getTechColor(tech) }"></span>
                  <span class="text-xs font-mono font-bold uppercase" :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ getTechColor(tech) }}</span>
                </div>
              </div>

              <div v-if="tech.notes" class="col-span-2 sm:col-span-1 flex flex-col gap-0.5">
                <span class="text-[9.5px] font-black text-slate-400 uppercase tracking-widest">Notatka</span>
                <span class="text-xs font-semibold" :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ tech.notes }}</span>
              </div>
            </div>

            <div class="grid grid-cols-2 sm:flex items-center gap-2 flex-wrap w-full xl:w-auto">
              <button
                type="button"
                @click="copyClearanceCard(tech)"
                class="col-span-2 sm:col-span-1 justify-center bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] hover:brightness-95 px-3.5 py-2 rounded-xl text-[10.5px] font-black uppercase tracking-wider transition-all flex items-center gap-1.5 cursor-pointer"
                title="Skopiuj dane serwisanta, nr auta i ważne numery uprawnień do awizacji wejścia u klienta"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="9" y="2" width="6" height="4" rx="1"/><path d="M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/></svg>
                <span>Wizytówka awizacyjna</span>
              </button>

              <button
                v-if="canEditTechRecord(tech)"
                type="button"
                @click="$emit('edit-tech', tech)"
                class="justify-center border px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                <span>Edytuj</span>
              </button>

              <button
                v-if="canManage"
                type="button"
                @click="$emit('toggle-active', tech)"
                class="justify-center border px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer"
                :class="isTechActive(tech)
                  ? (isDark ? 'bg-slate-900 border-slate-700 text-amber-300 hover:border-amber-500/60 hover:bg-amber-500/10' : 'bg-white border-slate-200 text-amber-700 hover:border-amber-300 hover:bg-amber-50')
                  : 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)] hover:brightness-95'"
                :title="isTechActive(tech) ? 'Ukryj na listach bieżących z zachowaniem historii' : 'Przywróć do aktywnych serwisantów'"
              >
                <span>{{ isTechActive(tech) ? 'Dezaktywuj' : '↺ Przywróć' }}</span>
              </button>

              <button
                v-if="canManage"
                type="button"
                @click="$emit('delete-tech', tech)"
                class="col-span-2 sm:col-span-1 justify-center border px-3.5 py-2 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer hover:text-red-500 hover:border-red-400"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-400 hover:bg-red-500/10' : 'bg-white border-slate-200 text-slate-500 hover:bg-red-50'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                <span>Usuń</span>
              </button>
            </div>
          </div>

          <!-- Pasek 5 zakładek: kompaktowe etykiety na telefonie + pełne na desktopie -->
          <div class="flex items-center justify-between gap-2.5 flex-wrap">
            <div
              class="flex p-1 rounded-xl border gap-1 overflow-x-auto w-full sm:w-auto max-w-full inner-scrollbar"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/80 border-slate-200'"
            >
              <button
                v-for="tb in [
                  { id: 'STATIONS', shortLabel: `Stacje (${getTechStats(tech).stations.length})`, label: `1. Stacje (${getTechStats(tech).stations.length})` },
                  { id: 'TICKETS', shortLabel: `Zgłosz. (${getTechStats(tech).openTickets.length})`, label: `2. Zgłoszenia (${getTechStats(tech).openTickets.length})` },
                  { id: 'VAN', shortLabel: `Auto (${getTechStats(tech).totalVanStock})`, label: `3. Auto (${getTechStats(tech).vanItems.length} poz. / ${getTechStats(tech).totalVanStock} szt.)` },
                  { id: 'CERTS', shortLabel: `Uprawn. (${getCredSummary(tech).totalCerts + getCredSummary(tech).totalMeters})`, label: `4. Uprawnienia (${getCredSummary(tech).totalCerts + getCredSummary(tech).totalMeters})` },
                  { id: 'SCHEDULE', shortLabel: `Urlopy (${getTechStats(tech).upcomingEvents.length})`, label: `5. Urlopy (${getTechStats(tech).upcomingEvents.length})` }
                ]"
                :key="tb.id"
                type="button"
                @click="setCardTab(tech.id, tb.id)"
                class="flex-1 sm:flex-initial px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap text-center"
                :class="getCardTab(tech.id) === tb.id
                  ? (isDark ? 'bg-slate-800 text-white shadow-sm border border-[var(--acc-border)]' : 'bg-white text-slate-900 shadow-2xs')
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                <span class="sm:hidden">{{ tb.shortLabel }}</span>
                <span class="hidden sm:inline">{{ tb.label }}</span>
              </button>
            </div>

            <input
              v-if="getCardTab(tech.id) === 'STATIONS' && getTechStats(tech).stations.length > 5"
              v-model="stationFilterByTech[tech.id]"
              type="search"
              placeholder="Filtruj stacje technika..."
              class="h-9 sm:h-8 w-full sm:w-56 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
            />

            <input
              v-else-if="getCardTab(tech.id) === 'VAN' && getTechStats(tech).vanItems.length > 5"
              v-model="vanFilterByTech[tech.id]"
              type="search"
              placeholder="Szukaj części na aucie..."
              class="h-9 sm:h-8 w-full sm:w-56 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
            />

            <button
              v-else-if="getCardTab(tech.id) === 'CERTS' && canEditTechRecord(tech)"
              type="button"
              @click="toggleInlineCertAdder(tech.id)"
              class="h-9 sm:h-8 w-full sm:w-auto px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
            >
              {{ inlineAdderTechId === tech.id ? '✕ Zamknij formularz' : '+ Dodaj uprawnienie' }}
            </button>
          </div>

          <!-- ============================================================= -->
          <!-- ZAKŁADKA 1: PRZYPISANE STACJE ŁADOWANIA                       -->
          <!-- ============================================================= -->
          <div
            v-if="getCardTab(tech.id) === 'STATIONS'"
            class="rounded-2xl border overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <template v-if="getFilteredTechStations(tech).length > 0">
              <!-- Karty mobilne stacji (< 768px) -->
              <div class="md:hidden max-h-80 overflow-y-auto inner-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <div
                  v-for="(s, sIdx) in getFilteredTechStations(tech)"
                  :key="'ms_' + s.id"
                  class="p-3 space-y-1.5"
                  :class="getZebraTableRowClass(sIdx)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        @click="$emit('open-analytics', getShortQp(s.public_id || s.name))"
                        class="font-mono font-black text-xs text-[var(--acc)] hover:underline cursor-pointer shrink-0"
                      >
                        {{ getShortQp(s.public_id || s.name) }}
                      </button>
                      <span v-if="s.model && s.model !== '-'" class="text-[10px] font-bold text-slate-400 truncate">
                        {{ s.model }}
                      </span>
                    </div>

                    <span
                      class="px-2 py-0.5 rounded text-[9px] font-black uppercase border shrink-0"
                      :class="hasOpenFaultOnStation(s)
                        ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200')
                        : (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200')"
                    >
                      {{ hasOpenFaultOnStation(s) ? 'Zgłoszenie' : 'Sprawna' }}
                    </span>
                  </div>

                  <div class="flex items-center justify-between gap-2 text-[11px]">
                    <span class="font-medium truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                      {{ [s.city, s.street, s.street_number].filter(Boolean).join(', ') || '-' }}
                    </span>

                    <div class="flex items-center gap-1.5 shrink-0">
                      <a
                        v-if="getExternalStationGpsUrl(s)"
                        :href="getExternalStationGpsUrl(s)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase flex items-center gap-1"
                        :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
                      >
                        <span>GPS</span>
                      </a>
                      <button
                        v-if="s.gps_lat && s.gps_lng"
                        type="button"
                        @click="jumpToStationOnMap(s)"
                        class="px-2 py-1 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer"
                        :class="isDark ? 'bg-slate-800 border-slate-700 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'"
                      >
                        Mapa
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Tabela desktopowa stacji (>= 768px) -->
              <div class="hidden md:block max-h-72 overflow-x-auto overflow-y-auto inner-scrollbar">
                <table class="w-full text-left text-xs border-collapse">
                  <thead
                    class="sticky top-0 z-10 text-[10px] font-black uppercase tracking-widest border-b"
                    :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
                  >
                    <tr>
                      <th class="py-2.5 px-4 w-36">ID Stacji</th>
                      <th class="py-2.5 px-4">Lokalizacja</th>
                      <th class="py-2.5 px-4 w-44">Model</th>
                      <th class="py-2.5 px-4 w-40 text-right">Stan / Akcje</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                    <tr
                      v-for="(s, sIdx) in getFilteredTechStations(tech)"
                      :key="s.id"
                      :class="getZebraTableRowClass(sIdx)"
                    >
                      <td class="py-2.5 px-4 font-mono font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        <span
                          @click="$emit('open-analytics', getShortQp(s.public_id || s.name))"
                          class="cursor-pointer hover:text-[var(--acc)] transition-colors"
                        >
                          {{ getShortQp(s.public_id || s.name) }}
                        </span>
                      </td>
                      <td class="py-2.5 px-4 font-medium" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        {{ [s.city, s.street, s.street_number].filter(Boolean).join(', ') || '-' }}
                      </td>
                      <td class="py-2.5 px-4 font-semibold truncate max-w-[170px]" :class="isDark ? 'text-slate-400' : 'text-slate-500'">
                        {{ s.model || '-' }}
                      </td>
                      <td class="py-2.5 px-4 text-right">
                        <div class="inline-flex items-center justify-end gap-2">
                          <span
                            class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border"
                            :class="hasOpenFaultOnStation(s)
                              ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200')
                              : (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200')"
                          >
                            {{ hasOpenFaultOnStation(s) ? 'Zgłoszenie' : 'Sprawna' }}
                          </span>
                          <button
                            v-if="s.gps_lat && s.gps_lng"
                            type="button"
                            @click="jumpToStationOnMap(s)"
                            class="p-1 rounded-lg text-slate-400 hover:text-[var(--acc)] transition-colors cursor-pointer"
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
            </template>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8 px-4">
              Brak przypisanych stacji ładowania spełniających kryteria.
            </p>
          </div>

          <!-- ============================================================= -->
          <!-- ZAKŁADKA 2: AKTYWNE ZGŁOSZENIA                                -->
          <!-- ============================================================= -->
          <div
            v-else-if="getCardTab(tech.id) === 'TICKETS'"
            class="rounded-2xl border overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <template v-if="getTechStats(tech).openTickets.length > 0">
              <!-- Karty mobilne zgłoszeń (< 768px) -->
              <div class="md:hidden max-h-80 overflow-y-auto inner-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <div
                  v-for="(tk, tIdx) in getTechStats(tech).openTickets"
                  :key="'mtk_' + tk.code"
                  class="p-3 space-y-1.5"
                  :class="getZebraTableRowClass(tIdx)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        @click="$emit('jump-ticket', tk)"
                        class="font-mono font-black text-xs text-[var(--acc)] hover:underline cursor-pointer"
                      >
                        #{{ tk.code }} ↗
                      </button>
                      <button
                        v-if="tk.qp && tk.qp !== '-'"
                        type="button"
                        @click="$emit('open-analytics', tk.qp)"
                        class="px-2 py-0.5 rounded-md border font-mono font-bold text-[10.5px] cursor-pointer"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-800'"
                      >
                        {{ tk.qp }}
                      </button>
                    </div>

                    <span
                      class="px-2 py-0.5 rounded text-[9px] font-black uppercase border shrink-0"
                      :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'"
                    >
                      {{ tk.status }}
                    </span>
                  </div>

                  <div class="text-[11px] font-semibold truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ tk.clientAndCity }}
                  </div>
                </div>
              </div>

              <!-- Tabela desktopowa zgłoszeń (>= 768px) -->
              <div class="hidden md:block max-h-72 overflow-x-auto overflow-y-auto inner-scrollbar">
                <table class="w-full text-left text-xs border-collapse">
                  <thead
                    class="sticky top-0 z-10 text-[10px] font-black uppercase tracking-widest border-b"
                    :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
                  >
                    <tr>
                      <th class="py-2.5 px-4 w-36">Zgłoszenie</th>
                      <th class="py-2.5 px-4 w-36">Stacja QP</th>
                      <th class="py-2.5 px-4">Klient / Lokalizacja</th>
                      <th class="py-2.5 px-4 w-44 text-right">Status roboczy</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                    <tr
                      v-for="(tk, tIdx) in getTechStats(tech).openTickets"
                      :key="tk.code"
                      :class="getZebraTableRowClass(tIdx)"
                    >
                      <td class="py-2.5 px-4 font-mono font-black text-[var(--acc)]">
                        <button type="button" @click="$emit('jump-ticket', tk)" class="hover:underline cursor-pointer">
                          #{{ tk.code }}
                        </button>
                      </td>
                      <td class="py-2.5 px-4 font-mono font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                        <span @click="$emit('open-analytics', tk.qp)" class="cursor-pointer hover:text-[var(--acc)]">{{ tk.qp || '-' }}</span>
                      </td>
                      <td class="py-2.5 px-4 font-semibold truncate max-w-xs" :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ tk.clientAndCity }}</td>
                      <td class="py-2.5 px-4 text-right">
                        <span
                          class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border"
                          :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'"
                        >
                          {{ tk.status }}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8 px-4">
              Brak otwartych zgłoszeń przypisanych aktualnie do tego serwisanta.
            </p>
          </div>

          <!-- ============================================================= -->
          <!-- ZAKŁADKA 3: WYPOSAŻENIE AUTA                                  -->
          <!-- ============================================================= -->
          <div
            v-else-if="getCardTab(tech.id) === 'VAN'"
            class="rounded-2xl border overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <template v-if="getFilteredVanItems(tech).length > 0">
              <!-- Karty mobilne części na aucie (< 768px) -->
              <div class="md:hidden max-h-80 overflow-y-auto inner-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <div
                  v-for="(pt, pIdx) in getFilteredVanItems(tech)"
                  :key="'mpt_' + pt.sku + '_' + pIdx"
                  class="p-3 flex items-center justify-between gap-3"
                  :class="getZebraTableRowClass(pIdx)"
                >
                  <div class="min-w-0 flex-1">
                    <div class="text-xs font-extrabold leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ pt.name }}
                    </div>
                    <div class="flex items-center gap-2 mt-0.5 text-[10.5px]">
                      <button
                        type="button"
                        @click="copyValue(pt.sku, 'Indeks SKU')"
                        class="font-mono font-bold text-slate-400 hover:text-[var(--acc)] cursor-pointer"
                      >
                        [{{ pt.sku }}]
                      </button>
                      <span class="text-slate-400 truncate">• {{ pt.category }}</span>
                    </div>
                  </div>

                  <span
                    class="px-2.5 py-1 rounded-xl border font-mono font-black text-xs text-[var(--acc)] border-[var(--acc-border)] bg-[var(--acc-soft)] shrink-0"
                  >
                    {{ pt.qty }} {{ pt.unit }}
                  </span>
                </div>
              </div>

              <!-- Tabela desktopowa wyposażenia auta (>= 768px) -->
              <div class="hidden md:block max-h-72 overflow-x-auto overflow-y-auto inner-scrollbar">
                <table class="w-full text-left text-xs border-collapse">
                  <thead
                    class="sticky top-0 z-10 text-[10px] font-black uppercase tracking-widest border-b"
                    :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
                  >
                    <tr>
                      <th class="py-2.5 px-4 w-44">Indeks SKU</th>
                      <th class="py-2.5 px-4">Nazwa części</th>
                      <th class="py-2.5 px-4 w-40">Kategoria</th>
                      <th class="py-2.5 px-4 w-28 text-right">Na aucie</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                    <tr
                      v-for="(pt, pIdx) in getFilteredVanItems(tech)"
                      :key="pt.sku"
                      :class="getZebraTableRowClass(pIdx)"
                    >
                      <td class="py-2 px-4 font-mono font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        <span @click="copyValue(pt.sku, 'Indeks SKU')" class="cursor-pointer hover:text-[var(--acc)]">{{ pt.sku }}</span>
                      </td>
                      <td class="py-2 px-4 font-bold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ pt.name }}</td>
                      <td class="py-2 px-4 font-semibold" :class="isDark ? 'text-slate-400' : 'text-slate-500'">{{ pt.category }}</td>
                      <td class="py-2 px-4 text-right font-mono font-black text-[var(--acc)]">{{ pt.qty }} {{ pt.unit }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8 px-4">
              Brak części zamiennych przypisanych na stan mobilny tego serwisanta.
            </p>
          </div>

          <!-- ============================================================= -->
          <!-- ZAKŁADKA 4: NIELIMITOWANE UPRAWNIENIA, BADANIA I MIERNIKI     -->
          <!-- ============================================================= -->
          <div v-else-if="getCardTab(tech.id) === 'CERTS'" class="space-y-4">

            <!-- Szybkie dodawanie uprawnienia inline w 0 ms -->
            <div
              v-if="inlineAdderTechId === tech.id"
              class="border border-[var(--acc-border)] rounded-2xl p-4 shadow-sm space-y-3"
              :class="isDark ? 'bg-slate-900' : 'bg-white'"
            >
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)] mr-1">Szablon:</span>
                <button
                  v-for="p in CERT_PRESETS.filter(x => x.category !== 'INNE')"
                  :key="p.category"
                  type="button"
                  @click="applyInlinePreset(p)"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold cursor-pointer"
                  :class="getCategoryMeta(p.category, isDark).badgeClass"
                >
                  {{ p.shortLabel }}
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div class="sm:col-span-4">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Nazwa uprawnienia / badania *</label>
                  <input
                    v-model="inlineCertDraft.name"
                    type="text"
                    placeholder="np. SEP E Grupa 1 / Badania lekarskie..."
                    class="w-full h-9 px-3 rounded-xl border text-xs font-bold outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Numer dokumentu</label>
                  <input
                    v-model="inlineCertDraft.number"
                    type="text"
                    placeholder="np. E1/4821/2025"
                    class="w-full h-9 px-3 rounded-xl border text-xs font-mono font-extrabold outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-900'"
                  />
                </div>
                <div class="sm:col-span-3">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Data wygaśnięcia</label>
                  <input
                    v-model="inlineCertDraft.expiry"
                    type="date"
                    :disabled="inlineCertDraft.indefinite"
                    class="w-full h-9 px-2.5 rounded-xl border disabled:opacity-50 text-xs font-bold outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>
                <div class="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                  <label class="inline-flex items-center gap-1 text-[10px] font-extrabold cursor-pointer" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    <input v-model="inlineCertDraft.indefinite" type="checkbox" class="accent-[var(--acc)]" />
                    <span>Bezterm.</span>
                  </label>
                  <button
                    type="button"
                    @click="saveInlineCert(tech)"
                    class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase cursor-pointer"
                  >
                    Dodaj
                  </button>
                </div>
              </div>

              <input
                v-model="inlineCertDraft.scope"
                type="text"
                placeholder="Opcjonalny zakres / opis (np. urządzenia i instalacje powyżej 1 kV + pomiary ochronne)..."
                class="w-full h-8 px-3 rounded-lg border text-[11px] outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-600'"
              />
            </div>

            <!-- Kafelki uprawnień ze wzmocnioną zebrą -->
            <div v-if="getCredSummary(tech).certs.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div
                v-for="(cert, cIdx) in getCredSummary(tech).certs"
                :key="cert.uid"
                class="border rounded-2xl p-3.5 flex flex-col justify-between gap-2 shadow-2xs transition-colors"
                :class="getZebraRowClass(cIdx)"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap mb-1">
                      <span class="px-2 py-0.5 rounded text-[9px] font-black uppercase border" :class="getCategoryMeta(cert.category, isDark).badgeClass">
                        {{ getCategoryMeta(cert.category, isDark).shortLabel }}
                      </span>
                      <span class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border" :class="evalDate(cert.expiry, '', cert.indefinite).badge">
                        {{ cert.indefinite ? 'Bezterminowe' : (evalDate(cert.expiry).text || 'Brak daty') }}
                      </span>
                    </div>
                    <div class="text-xs font-black leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ cert.name }}
                    </div>
                    <div v-if="cert.scope" class="text-[10.5px] font-medium mt-0.5" :class="isDark ? 'text-slate-400' : 'text-slate-500'">
                      {{ cert.scope }}
                    </div>
                  </div>

                  <button
                    v-if="canEditTechRecord(tech)"
                    type="button"
                    @click="removeCertInline(tech, cert.uid)"
                    class="text-slate-400 hover:text-red-500 text-xs font-black px-1.5 py-0.5 rounded cursor-pointer"
                    title="Usuń to uprawnienie"
                  >✕</button>
                </div>

                <div
                  class="flex items-center justify-between gap-2 pt-2 border-t text-[11px]"
                  :class="isDark ? 'border-slate-700/70' : 'border-slate-300/60'"
                >
                  <button
                    v-if="cert.number"
                    type="button"
                    @click="copyValue(cert.number, `Nr uprawnień (${cert.name})`)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono font-extrabold cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)] truncate max-w-full"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'"
                    title="Kliknij, aby skopiować numer uprawnień"
                  >
                    <span class="truncate">Nr: {{ cert.number }}</span>
                    <span class="text-[9px] uppercase opacity-60">Kopiuj</span>
                  </button>
                  <span v-else class="text-[10.5px] italic text-slate-400">Brak wpisanego numeru</span>

                  <span v-if="!cert.indefinite && evalDate(cert.expiry).formatted" class="text-[10.5px] font-mono font-bold text-slate-400 shrink-0">
                    do {{ evalDate(cert.expiry).formatted }}
                  </span>
                </div>
              </div>
            </div>

            <div
              v-else
              class="border rounded-2xl py-8 px-4 text-center text-xs font-semibold text-slate-400"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
            >
              Brak zarejestrowanych uprawnień i badań. Kliknij <strong>+ Dodaj uprawnienie</strong> powyżej lub edytuj kartę pracownika.
            </div>

            <!-- Przypisane mierniki i świadectwa wzorcowania -->
            <div
              v-if="getCredSummary(tech).meters.length > 0"
              class="border rounded-2xl overflow-hidden"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div
                class="px-4 py-2.5 border-b text-[10px] font-black uppercase tracking-widest"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
              >
                Sprzęt pomiarowy i wzorcowanie ({{ getCredSummary(tech).meters.length }})
              </div>

              <!-- Karty mobilne mierników (< 768px) -->
              <div class="md:hidden divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <div
                  v-for="(mtr, mIdx) in getCredSummary(tech).meters"
                  :key="'mmtr_' + mtr.uid"
                  class="p-3 space-y-1.5"
                  :class="getZebraTableRowClass(mIdx)"
                >
                  <div class="flex items-start justify-between gap-2">
                    <span class="text-xs font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ mtr.name }}
                    </span>
                    <span class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase border shrink-0" :class="evalDate(mtr.calibration_expiry, 'Wzorc.').badge">
                      {{ evalDate(mtr.calibration_expiry, 'Wzorc.').text }}
                    </span>
                  </div>
                  <div class="flex items-center justify-between gap-2 text-[10.5px] font-mono">
                    <button
                      v-if="mtr.serial"
                      type="button"
                      @click="copyValue(mtr.serial, 'S/N miernika')"
                      class="font-bold text-slate-400 hover:text-[var(--acc)] cursor-pointer"
                    >
                      S/N: {{ mtr.serial }}
                    </button>
                    <span v-else class="text-slate-400">Brak S/N</span>
                    <span v-if="mtr.cert_number" class="text-slate-400 truncate">Świad.: {{ mtr.cert_number }}</span>
                  </div>
                </div>
              </div>

              <!-- Tabela desktopowa mierników (>= 768px) -->
              <table class="hidden md:table w-full text-left text-xs border-collapse">
                <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                  <tr
                    v-for="(mtr, mIdx) in getCredSummary(tech).meters"
                    :key="mtr.uid"
                    :class="getZebraTableRowClass(mIdx)"
                  >
                    <td class="py-2.5 px-4 font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ mtr.name }}</td>
                    <td class="py-2.5 px-4 font-mono font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                      <span v-if="mtr.serial" @click="copyValue(mtr.serial, 'S/N miernika')" class="cursor-pointer hover:text-[var(--acc)]">S/N: {{ mtr.serial }}</span>
                      <span v-else class="text-slate-400">-</span>
                    </td>
                    <td class="py-2.5 px-4 font-mono text-slate-400">{{ mtr.cert_number || '-' }}</td>
                    <td class="py-2.5 px-4 text-right">
                      <span class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase border" :class="evalDate(mtr.calibration_expiry, 'Wzorcowanie').badge">
                        {{ evalDate(mtr.calibration_expiry, 'Wzorcowanie').text }}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- ============================================================= -->
          <!-- ZAKŁADKA 5: URLOPY I NADCHODZĄCY GRAFIK                       -->
          <!-- ============================================================= -->
          <div
            v-else-if="getCardTab(tech.id) === 'SCHEDULE'"
            class="rounded-2xl border overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <template v-if="getTechStats(tech).upcomingEvents.length > 0">
              <!-- Karty mobilne urlopów i wyjazdów (< 768px) -->
              <div class="md:hidden max-h-80 overflow-y-auto inner-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <div
                  v-for="(ev, eIdx) in getTechStats(tech).upcomingEvents"
                  :key="'mev_' + ev.id"
                  class="p-3 space-y-1.5"
                  :class="getZebraTableRowClass(eIdx)"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono font-black text-xs" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ ev.dateLabel }}
                    </span>
                    <span
                      class="px-2 py-0.5 rounded text-[9px] font-black uppercase border shrink-0"
                      :class="ev.isAbsence
                        ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200')
                        : (isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/30' : 'bg-sky-50 text-sky-700 border-sky-200')"
                    >
                      {{ ev.typeLabel }}
                    </span>
                  </div>
                  <div class="text-xs font-semibold leading-snug" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    {{ ev.title }}
                  </div>
                </div>
              </div>

              <!-- Tabela desktopowa urlopów i grafiku (>= 768px) -->
              <div class="hidden md:block max-h-72 overflow-x-auto overflow-y-auto inner-scrollbar">
                <table class="w-full text-left text-xs border-collapse">
                  <thead
                    class="sticky top-0 z-10 text-[10px] font-black uppercase tracking-widest border-b"
                    :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
                  >
                    <tr>
                      <th class="py-2.5 px-4 w-44">Termin</th>
                      <th class="py-2.5 px-4 w-36">Typ</th>
                      <th class="py-2.5 px-4">Opis / Lokalizacja</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                    <tr
                      v-for="(ev, eIdx) in getTechStats(tech).upcomingEvents"
                      :key="ev.id"
                      :class="getZebraTableRowClass(eIdx)"
                    >
                      <td class="py-2.5 px-4 font-mono font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ ev.dateLabel }}</td>
                      <td class="py-2.5 px-4">
                        <span
                          class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border"
                          :class="ev.isAbsence
                            ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-600 border-red-200')
                            : (isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/30' : 'bg-sky-50 text-sky-700 border-sky-200')"
                        >
                          {{ ev.typeLabel }}
                        </span>
                      </td>
                      <td class="py-2.5 px-4 font-semibold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">{{ ev.title }}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </template>
            <p v-else class="text-center text-slate-400 font-semibold text-xs py-8 px-4">
              Brak zaplanowanych urlopów i wyjazdów w najbliższym czasie.
            </p>
          </div>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { isTechActive } from '../../stores/useTechniciansStore'
import { useTicketsStore, isTicketInVerification } from '../../stores/useTicketsStore'
import { useGroupTicketsStore, isGroupActionClosed, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useModalIntelligence, normalizeTechIdentityKey } from '../../composables/useModalIntelligence'
import {
  CERT_PRESETS,
  getCategoryMeta,
  evaluateExpiry,
  getTechCertifications,
  getTechMeters,
  summarizeTechCredentials,
  buildEnrichedTechPayload,
  formatClearanceCardText,
  hexToRgba
} from '../../composables/techCredentials'

const props = defineProps({
  technicians: { type: Array, default: () => [] },
  allStations: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  expandedIds: { type: Array, default: () => [] },
  accentHex: { type: String, default: '#58b347' }
})

const emit = defineEmits([
  'toggle',
  'toggle-select',
  'edit-tech',
  'toggle-active',
  'delete-tech',
  'open-analytics',
  'jump-ticket',
  'copy',
  'quick-save-tech'
])

const ticketsStore = useTicketsStore()
const gtStore = useGroupTicketsStore()
const scheduleStore = useScheduleStore()
const storageStore = useStorageStore()
const settingsStore = useSettingsStore()
const { isDark, canManage, isTechnician, isMyTechRecord, canEditTechRecord } = useModalIntelligence()

const isTicketClosedOrFinishedForTech = (tk) => {
  if (!tk || tk.t_is_closed === true) return true
  if (isTicketInVerification(tk)) return true

  const workLow = String(tk.ticket_status || tk.work_status || '').toLowerCase().trim()
  const sysLow = String(tk.status || tk.axon_status || tk.t_status || '').toLowerCase().trim()
  const settLow = String(tk.settlement_status || '').toLowerCase().trim()

  const isReopened = tk.is_reopened === 'TAK' || tk.is_reopened === true
  if (isReopened) {
    return (
      workLow.includes('wykonano') ||
      workLow.includes('zrealizowano') ||
      workLow.includes('zakończ') ||
      workLow.includes('zakoncz') ||
      (workLow.includes('rozliczone') && !workLow.includes('nierozliczone'))
    )
  }

  const closeDates = [
    tk.closed_at, tk.date_closed, tk.date_canceled,
    tk.completed_at, tk.cancelled_at, tk.zamknieto, tk.zakonczono
  ]
  if (closeDates.some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')) {
    return true
  }

  const combined = `${sysLow} | ${workLow} | ${settLow}`
  if (
    combined.includes('zakończ') ||
    combined.includes('zakoncz') ||
    combined.includes('zamknięt') ||
    combined.includes('zamkniet') ||
    combined.includes('zrealizowan') ||
    combined.includes('wykonano') ||
    combined.includes('zrobione') ||
    combined.includes('anulow') ||
    combined.includes('odrzucon') ||
    combined.includes('podpiet') ||
    combined.includes('dubel') ||
    combined.includes('closed') ||
    combined.includes('cancel') ||
    combined.includes('complete') ||
    combined.includes('done') ||
    combined.includes('finish') ||
    combined.includes('archiv') ||
    combined.includes('resolv') ||
    combined.includes('reject') ||
    combined.includes('fakturowan') ||
    combined.includes('invoicing')
  ) {
    return true
  }

  if (
    (workLow.includes('rozliczone') && !workLow.includes('nierozliczone')) ||
    (settLow.includes('rozliczone') && !settLow.includes('nierozliczone'))
  ) {
    return true
  }

  return false
}

const matchesTechAssignment = (rawField, techIdLow, techNameNorm) => {
  const s = String(rawField || '').trim()
  if (!s) return false
  return s.split(/[,;/]+/).some((part) => {
    const clean = part.trim()
    if (!clean) return false
    if (techIdLow && clean.toLowerCase() === techIdLow) return true
    if (!techNameNorm) return false
    const partNorm = normalizeTechIdentityKey(clean)
    if (!partNorm) return false
    if (partNorm === techNameNorm) return true
    const toks = partNorm.split(' ').filter(Boolean)
    return toks.length === 2 && `${toks[1]} ${toks[0]}` === techNameNorm
  })
}

const getTechColor = (tech) => tech?.zone_color || tech?.color || props.accentHex

const getTechCssVars = (tech) => {
  const col = getTechColor(tech)
  return {
    '--tech-col': col,
    '--tech-soft': hexToRgba(col, isDark.value ? 0.18 : 0.09),
    '--tech-border': hexToRgba(col, isDark.value ? 0.55 : 0.45),
    '--tech-glow': hexToRgba(col, 0.55)
  }
}

// Wzmocniona zebra kart (wyraźny kontrast zarówno na #0b1120 jak i na #f4f6f8)
const getCardContainerClass = (tech, idx) => {
  const isExpanded = props.expandedIds.includes(tech.id)
  const isSelected = props.selectedIds.includes(tech.id)
  const inactiveDim = !isTechActive(tech) && !isExpanded ? ' opacity-75' : ''

  if (isExpanded) {
    return isDark.value
      ? 'bg-slate-900 border-[var(--tech-col)] ring-1 ring-[var(--tech-border)] shadow-lg'
      : 'bg-white border-[var(--tech-col)] ring-1 ring-[var(--tech-border)] shadow-md'
  }
  if (isSelected) {
    return 'bg-[var(--tech-soft)] border-[var(--tech-border)] shadow-sm' + inactiveDim
  }
  if (isDark.value) {
    return (idx % 2 === 0
      ? 'bg-slate-900 border-slate-800 hover:border-slate-700 shadow-sm'
      : 'bg-slate-800 border-slate-700 hover:border-slate-500 shadow-sm') + inactiveDim
  }
  return (idx % 2 === 0
    ? 'bg-white border-slate-200 hover:border-slate-300 shadow-sm'
    : 'bg-slate-200/75 border-slate-300/90 hover:border-slate-400 shadow-sm') + inactiveDim
}

const getZebraRowClass = (rIdx) => {
  if (isDark.value) {
    return rIdx % 2 === 0
      ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
      : 'bg-slate-800 border-slate-700 hover:border-slate-500'
  }
  return rIdx % 2 === 0
    ? 'bg-white border-slate-200 hover:border-slate-300'
    : 'bg-slate-200/70 border-slate-300/90 hover:border-slate-400'
}

const getZebraTableRowClass = (rIdx) => {
  if (isDark.value) {
    return [
      'transition-colors hover:bg-[var(--acc-soft)]',
      rIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
    ]
  }
  return [
    'transition-colors hover:bg-[var(--acc-soft)]',
    rIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
  ]
}

const evalDate = (dateStr, prefix = '', indefinite = false) =>
  evaluateExpiry(dateStr, prefix, indefinite, isDark.value)

const activeCardTabs = ref({})
const stationFilterByTech = ref({})
const vanFilterByTech = ref({})

// Domyślnie pierwsza zakładka: 1. Stacje
const getCardTab = (techId) => activeCardTabs.value[techId] || 'STATIONS'
const setCardTab = (techId, tab) => { activeCardTabs.value[techId] = tab }

const openTechOnTab = (techId, tab) => {
  activeCardTabs.value[techId] = tab
  if (!props.expandedIds.includes(techId)) {
    emit('toggle', techId)
  }
}

const inlineAdderTechId = ref(null)
const inlineCertDraft = ref({
  category: 'SEP_E',
  name: 'SEP E — Eksploatacja (Gr. 1)',
  number: '',
  scope: '',
  expiry: '',
  indefinite: false
})

const toggleInlineCertAdder = (techId) => {
  if (inlineAdderTechId.value === techId) {
    inlineAdderTechId.value = null
    return
  }
  inlineCertDraft.value = {
    category: 'SEP_E',
    name: 'SEP E — Eksploatacja (Gr. 1)',
    number: '',
    scope: 'Urządzenia i instalacje do i powyżej 1 kV + pomiary',
    expiry: '',
    indefinite: false
  }
  inlineAdderTechId.value = techId
}

const applyInlinePreset = (preset) => {
  inlineCertDraft.value.category = preset.category
  inlineCertDraft.value.name = preset.defaultName || ''
  inlineCertDraft.value.scope = preset.defaultScope || ''
}

const saveInlineCert = (tech) => {
  if (!inlineCertDraft.value.name.trim() && !inlineCertDraft.value.number.trim()) return
  const existingCerts = getTechCertifications(tech)
  const existingMeters = getTechMeters(tech)

  const nextCerts = [
    ...existingCerts,
    {
      uid: `cert_${Date.now()}`,
      category: inlineCertDraft.value.category,
      name: inlineCertDraft.value.name.trim() || 'Uprawnienie',
      number: inlineCertDraft.value.number.trim(),
      scope: inlineCertDraft.value.scope.trim(),
      expiry: inlineCertDraft.value.indefinite ? '' : inlineCertDraft.value.expiry,
      indefinite: Boolean(inlineCertDraft.value.indefinite)
    }
  ]

  const payload = buildEnrichedTechPayload(JSON.parse(JSON.stringify(tech)), nextCerts, existingMeters)
  inlineAdderTechId.value = null
  emit('quick-save-tech', payload)
}

const removeCertInline = (tech, certUid) => {
  const nextCerts = getTechCertifications(tech).filter(c => c.uid !== certUid)
  const existingMeters = getTechMeters(tech)
  const payload = buildEnrichedTechPayload(JSON.parse(JSON.stringify(tech)), nextCerts, existingMeters)
  emit('quick-save-tech', payload)
}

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

const credSummaryByTechMap = computed(() => {
  const map = new Map()
  ;(props.technicians || []).forEach(t => {
    map.set(t.id, summarizeTechCredentials(t, isDark.value))
  })
  return map
})

const getCredSummary = (tech) =>
  credSummaryByTechMap.value.get(tech.id) || summarizeTechCredentials(tech, isDark.value)

// Czysty indeks O(1) bez efektów ubocznych i z jednorazową normalizacją stacji/części
const techStatsBundle = computed(() => {
  const statsByTech = new Map()
  const faultQps = new Set()

  const now = new Date()
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const todayStartMs = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime()
  const next14DaysMs = todayStartMs + 15 * 86400000

  const day = now.getDay()
  const diffToMon = day === 0 ? -6 : 1 - day
  const monMs = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diffToMon, 0, 0, 0, 0).getTime()
  const sunMs = monMs + 7 * 86400000 - 1

  const stationClientByQp = new Map()
  const normalizedStations = (props.allStations || []).map(s => {
    const sq = getShortQp(s.public_id || s.name).toUpperCase()
    const sClient = String(s.client_name || s.client_id || '').trim()
    if (sq && sq !== '-' && sClient && sClient !== '-' && !/^[0-9a-f-]{24,}$/i.test(sClient)) {
      stationClientByQp.set(sq, sClient)
    }
    return {
      station: s,
      techRaw: String(s.technician_id || s.technician || '').trim()
    }
  })

  const uniqueOpenTickets = []
  const seenCodes = new Set()

  const combinedTicketSources = [
    ...(ticketsStore.tickets || []),
    ...(ticketsStore.moduleMemory?.ekoen || []),
    ...(ticketsStore.moduleMemory?.axon || []),
    ...(scheduleStore.tickets || [])
  ]

  combinedTicketSources.forEach(tk => {
    if (!tk) return
    const code = String(tk.ekoen_code || tk.ticket_code || tk.ticket_number || tk.t_code || tk.id || '').replace(/^#/, '').trim()
    if (!code || seenCodes.has(code.toLowerCase())) return
    seenCodes.add(code.toLowerCase())

    if (isTicketClosedOrFinishedForTech(tk)) return

    const shortQp = getShortQp(tk.qp_id || tk.station_id || tk.t_qp)
    if (shortQp && shortQp !== '-') faultQps.add(shortQp.toUpperCase())

    const rawClient = String(tk.client_name || tk.client || tk.t_client || '').trim()
    const cleanClient = (rawClient && rawClient.toLowerCase() !== 'brak danych' && rawClient !== '-')
      ? rawClient
      : (stationClientByQp.get(shortQp.toUpperCase()) || '')

    uniqueOpenTickets.push({
      code,
      qp: shortQp,
      techRaw: String(tk.technician_id || tk.techName || tk.tech || '').trim(),
      status: tk.ticket_status || tk.status || tk.t_status || 'Nowe',
      clientAndCity: [cleanClient, tk.city || tk.t_address].filter(Boolean).join(' • ') || '-'
    })
  })

  // Aktywne stacje z otwartych Akcji Grupowych (GT-XXX/001) przypisane do technika
  ;(gtStore.groups || []).forEach(grp => {
    if (!grp || isGroupActionClosed(grp)) return
    ;(grp.items || []).forEach(it => {
      if (!it || isMaluchDone(it) || !String(it.technician_id || '').trim()) return
      const itemCode = String(it.item_code || `${grp.gt_number}/${it.station_qp}`).trim()
      if (!itemCode || seenCodes.has(itemCode.toLowerCase())) return
      seenCodes.add(itemCode.toLowerCase())

      const shortQp = getShortQp(it.station_qp)
      if (shortQp && shortQp !== '-') faultQps.add(shortQp.toUpperCase())

      uniqueOpenTickets.push({
        code: itemCode,
        qp: shortQp,
        techRaw: String(it.technician_id || '').trim(),
        status: it.ticket_status || 'Oczekuje na realizację',
        clientAndCity: [it.client_name || grp.client_name, it.city].filter(Boolean).join(' • ') || '-'
      })
    })
  })

  const fleetByPlate = new Map()
  ;(storageStore.parts || []).forEach(p => {
    if (p.vehicle_plate) {
      const normPlate = String(p.vehicle_plate).replace(/[\s-]+/g, '').toUpperCase()
      if (normPlate) fleetByPlate.set(normPlate, p)
    }
  })

  ;(props.technicians || []).forEach(tech => {
    const tIdLow = String(tech.id || '').trim().toLowerCase()
    const tName = String(tech.name || '').trim()
    const tNameLow = tName.toLowerCase()
    const tNameNorm = normalizeTechIdentityKey(tName)
    const tNameSnake = tNameLow.replace(/\s+/g, '_')

    const stations = normalizedStations
      .filter(ns => matchesTechAssignment(ns.techRaw, tIdLow, tNameNorm))
      .map(ns => ns.station)

    const openTickets = uniqueOpenTickets.filter(tk =>
      matchesTechAssignment(tk.techRaw, tIdLow, tNameNorm)
    )

    let weekVisits = 0
    let weekHours = 0
    let isAbsentToday = false
    const upcomingEvents = []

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

      const sd = sRaw ? new Date(sRaw.replace(' ', 'T')) : null
      const ed = eRaw ? new Date(eRaw.replace(' ', 'T')) : null

      if (sd && !isNaN(sd.getTime())) {
        if (!isAbsence && sd.getTime() >= monMs && sd.getTime() <= sunMs) {
          weekVisits++
          if (ev.all_day === 'TAK' || ev.extendedProps?.all_day) weekHours += 8
          else if (ed && !isNaN(ed.getTime()) && ed > sd) weekHours += Math.min(12, (ed - sd) / 3600000)
          else weekHours += 2
        }

        const endCheckMs = ed && !isNaN(ed.getTime()) ? ed.getTime() : sd.getTime()
        // Wszystkie zaplanowane urlopy bez ograniczenia do 14 dni + najbliższe 14 dni wyjazdów
        if (endCheckMs >= todayStartMs && (isAbsence || sd.getTime() <= next14DaysMs)) {
          upcomingEvents.push({
            id: ev.id || `${sIso}_${ev.title}`,
            sortMs: sd.getTime(),
            isAbsence,
            dateLabel: isAbsence && eIso !== sIso ? `${sIso} → ${eIso}` : sIso,
            typeLabel: isAbsence ? 'Urlop / Nieob.' : (ev.event_subtype || 'Serwis'),
            title: ev.title || ev.description || 'Wizyta serwisowa'
          })
        }
      }
    })

    upcomingEvents.sort((a, b) => a.sortMs - b.sortMs)

    const vanItems = []
    let totalVanStock = 0
    if (tName) {
      ;(storageStore.parts || []).forEach(p => {
        let rawQty = p[tName]
        if (rawQty === undefined) rawQty = p[tNameLow]
        if (rawQty === undefined) rawQty = p[tNameSnake]
        if (rawQty === undefined && p.stanyTechnikow) rawQty = p.stanyTechnikow[tName]
        if (rawQty === undefined) {
          const foundKey = Object.keys(p).find(k => k.trim().toLowerCase() === tNameLow)
          if (foundKey) rawQty = p[foundKey]
        }

        const qty = parseInt(rawQty, 10) || 0
        if (qty > 0) {
          totalVanStock += qty
          vanItems.push({
            sku: p.id_sku || p.sku || '-',
            name: p.name || '-',
            category: p.category || 'Części',
            qty,
            unit: p.unit || 'szt.'
          })
        }
      })
    }

    const normTechPlate = String(tech.car_plate || '').replace(/[\s-]+/g, '').toUpperCase()
    const fleetVehicle = normTechPlate ? (fleetByPlate.get(normTechPlate) || null) : null
    const inspEv = fleetVehicle ? evaluateExpiry(fleetVehicle.inspection_date) : null
    const insEv = fleetVehicle ? evaluateExpiry(fleetVehicle.insurance_date) : null
    const fleetAlert = Boolean(inspEv?.isExpired || inspEv?.isExpiring || insEv?.isExpired || insEv?.isExpiring)
    const fleetTooltip = fleetVehicle
      ? `Przegląd: ${inspEv?.formatted || '-'} | OC: ${insEv?.formatted || '-'}`
      : 'Kliknij, aby skopiować nr rejestracyjny'

    statsByTech.set(tech.id, {
      stations,
      openTickets,
      weekVisits,
      weekHours: Math.round(weekHours),
      isAbsentToday,
      upcomingEvents,
      vanItems,
      totalVanStock,
      fleetVehicle,
      fleetAlert,
      fleetTooltip
    })
  })

  return { statsByTech, faultQps }
})

const getTechStats = (tech) =>
  techStatsBundle.value.statsByTech.get(tech.id) || {
    stations: [], openTickets: [], weekVisits: 0, weekHours: 0,
    isAbsentToday: false, upcomingEvents: [], vanItems: [], totalVanStock: 0,
    fleetVehicle: null, fleetAlert: false, fleetTooltip: ''
  }

const getFilteredTechStations = (tech) => {
  const list = getTechStats(tech).stations
  const q = String(stationFilterByTech.value[tech.id] || '').toLowerCase().trim()
  if (!q) return list
  return list.filter(s =>
    `${s.public_id || ''} ${s.city || ''} ${s.street || ''} ${s.model || ''}`.toLowerCase().includes(q)
  )
}

const getFilteredVanItems = (tech) => {
  const list = getTechStats(tech).vanItems
  const q = String(vanFilterByTech.value[tech.id] || '').toLowerCase().trim()
  if (!q) return list
  return list.filter(pt => `${pt.sku} ${pt.name} ${pt.category}`.toLowerCase().includes(q))
}

const hasOpenFaultOnStation = (s) => {
  const shortQp = getShortQp(s.public_id || s.name).toUpperCase()
  if (shortQp && techStatsBundle.value.faultQps.has(shortQp)) return true
  if (!s.active_ticket_id) return false
  const tSt = String(s.ticket_status || '').toLowerCase()
  return (
    !tSt.includes('wykonano') &&
    !tSt.includes('zakończ') &&
    !tSt.includes('zakoncz') &&
    !tSt.includes('zamknięt') &&
    !tSt.includes('anulow') &&
    !tSt.includes('closed') &&
    !tSt.includes('rozliczone')
  )
}

const getExternalStationGpsUrl = (s) => {
  if (!s) return ''
  const lat = parseFloat(String(s.gps_lat || '').replace(',', '.'))
  const lng = parseFloat(String(s.gps_lng || '').replace(',', '.'))
  if (!isNaN(lat) && !isNaN(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
  }
  const addr = [s.street, s.street_number, s.city, s.country].map(x => String(x || '').trim()).filter(Boolean).join(', ')
  return addr ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}` : ''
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

const copyClearanceCard = (tech) => {
  const txt = formatClearanceCardText(tech)
  if (!txt) return
  navigator.clipboard?.writeText(txt).then(() => {
    emit('copy', `Wizytówka awizacyjna (${tech.name})`)
  })
}
</script>

<style scoped>
.inner-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.inner-scrollbar::-webkit-scrollbar-track { background: transparent; }
.inner-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.inner-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>