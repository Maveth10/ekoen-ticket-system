<template>
  <div
    :style="accentCssVars"
    class="flex-1 flex flex-col lg:flex-row w-full relative px-3 sm:px-6 lg:px-8 py-3 sm:py-5 gap-3.5 lg:gap-6 z-20 lg:min-h-[980px]"
  >

    <!-- ========================================================= -->
    <!-- BACKLOG ZGŁOSZEŃ (ZWIJANY NA MOBILE/TABLET + ZEBRA)       -->
    <!-- ========================================================= -->
    <div
      class="schedule-card w-full lg:w-[320px] xl:w-[340px] border rounded-2xl shadow-sm flex flex-col shrink-0 overflow-hidden transition-all"
      :class="[
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200/80',
        isMobileBacklogOpen ? 'max-h-[340px] lg:max-h-none lg:h-full' : 'h-auto lg:h-full'
      ]"
    >
      <div
        @click="toggleMobileBacklog"
        class="p-3.5 sm:p-4 border-b flex justify-between items-center gap-2 z-10 shrink-0 cursor-pointer lg:cursor-default select-none"
        :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-200 bg-white'"
      >
        <h3 class="text-[11px] font-black uppercase tracking-widest flex items-center gap-2 truncate" :class="isDark ? 'text-slate-300' : 'text-slate-500'">
          <svg class="w-4 h-4 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          <span class="truncate">Backlog Zgłoszeń</span>
        </h3>

        <div class="flex items-center gap-1.5 shrink-0" @click.stop>
          <button
            v-if="repeatBacklogCount > 0"
            type="button"
            @click="showOnlyRepeatVisits = !showOnlyRepeatVisits"
            class="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border transition-all cursor-pointer"
            :class="showOnlyRepeatVisits
              ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
              : (isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35 hover:bg-violet-500/25' : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100')"
            title="Pokaż tylko zlecenia wymagające kolejnej wizyty (Wizyta II+)"
          >
            Wizyta II+: {{ repeatBacklogCount }}
          </button>

          <span
            class="text-[10px] font-black px-2 py-0.5 rounded-full border"
            :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'"
          >
            {{ displayedBacklogTickets.length !== totalBacklogCount ? `${displayedBacklogTickets.length} / ${totalBacklogCount}` : totalBacklogCount }}
          </span>

          <button
            type="button"
            @click="isMobileBacklogOpen = !isMobileBacklogOpen"
            class="lg:hidden w-6 h-6 rounded-lg border flex items-center justify-center transition-transform"
            :class="[
              isDark ? 'border-slate-700 text-slate-300 bg-slate-800' : 'border-slate-200 text-slate-500 bg-slate-50',
              isMobileBacklogOpen ? 'rotate-180' : ''
            ]"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
          </button>
        </div>
      </div>

      <div
        v-show="isMobileBacklogOpen || !isBelowLg"
        class="flex-1 overflow-y-auto schedule-custom-scrollbar p-3.5 flex flex-col gap-3"
        :class="isDark ? 'bg-[#0b1120]/40' : 'bg-slate-100/40'"
      >
        <div v-if="store.isLoading && displayedBacklogTickets.length === 0" class="text-center text-xs font-bold text-slate-400 py-10 animate-pulse">
          Ładowanie...
        </div>
        <div v-else-if="displayedBacklogTickets.length === 0" class="text-center text-xs font-bold text-slate-400 py-10">
          Brak zgłoszeń.
        </div>

        <div
          v-for="(ticket, bIdx) in displayedBacklogTickets"
          :key="ticket.t_id"
          draggable="true"
          @dragstart="onDragStartBacklog($event, ticket)"
          @dragend="onGlobalDragEnd"
          class="p-3.5 rounded-xl border shadow-2xs hover:shadow-md transition-all cursor-grab flex flex-col group shrink-0"
          :class="[
            getBacklogCardZebraClass(ticket, bIdx),
            { 'opacity-40': isDragging && dragPayload?.data?.t_id === ticket.t_id }
          ]"
          :style="`border-left: 6px solid ${ticket.techColor && ticket.techColor !== '#cbd5e1' ? ticket.techColor : '#fcd34d'}`"
        >
          <div class="flex justify-between items-start mb-2 pointer-events-none gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <button
                v-if="ticket.t_code"
                type="button"
                @click.stop="jumpToBacklogTicket(ticket)"
                class="pointer-events-auto cursor-pointer text-[10px] font-mono font-black px-2 py-0.5 rounded border transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] text-slate-300 border-slate-700' : 'bg-white text-slate-600 border-slate-200'"
                title="Otwórz to zgłoszenie w Centrum Zgłoszeń"
              >
                {{ ticket.t_code }} ↗
              </button>
              <span v-if="ticket.t_qp" class="text-[10px] font-mono font-black text-[var(--acc)] bg-[var(--acc-soft)] px-2 py-0.5 rounded border border-[var(--acc-border)]">
                {{ ticket.t_qp }}
              </span>
              <span
                v-if="ticket.is_repeat_visit"
                class="text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded border"
                :class="isDark ? 'text-violet-300 bg-violet-500/20 border-violet-500/35' : 'text-violet-700 bg-violet-50 border-violet-200'"
              >
                Wizyta {{ ticket.next_visit_roman }}
              </span>
            </div>
            <span
              class="text-[9px] font-black px-2 py-0.5 rounded border uppercase tracking-widest shrink-0"
              :class="ticket.slaLeft < 24
                ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/35' : 'bg-red-50 text-red-500 border-red-200')
                : (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200')"
            >
              SLA: {{ ticket.slaLeft }}H
            </span>
          </div>

          <h4 class="font-bold text-[12px] leading-tight mb-2 pointer-events-none" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
            {{ ticket.t_title }}
          </h4>

          <div class="mb-2 pointer-events-none">
            <span
              class="text-[9px] font-black uppercase tracking-widest border px-2 py-0.5 rounded inline-block"
              :class="isDark ? 'text-sky-300 bg-sky-500/15 border-sky-500/30' : 'text-blue-600 bg-blue-50 border-blue-200'"
            >
              {{ ticket.t_category || ticket.t_type || 'Zgłoszenie' }}
            </span>
          </div>

          <p class="text-[10px] pointer-events-none flex items-start gap-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-500'">
            <svg class="w-3.5 h-3.5 shrink-0 text-slate-400 mt-[1px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            <span class="truncate leading-tight">{{ ticket.t_address }}</span>
          </p>

          <p v-if="ticket.t_desc" class="text-[10px] italic mt-2 leading-relaxed line-clamp-2 pointer-events-none" :class="isDark ? 'text-slate-400' : 'text-slate-500'">
            {{ ticket.t_desc }}
          </p>

          <!-- PASEK HISTORII POPRZEDNICH WIZYT -->
          <div
            v-if="ticket.is_repeat_visit && ticket.past_visits && ticket.past_visits.length > 0"
            @click.stop="jumpToDate(ticket.past_visits[0].start_time, 'day')"
            class="mt-2.5 px-2.5 py-1.5 rounded-lg border flex items-center justify-between gap-2 cursor-pointer transition-colors"
            :class="isDark ? 'bg-violet-500/15 hover:bg-violet-500/25 border-violet-500/35 text-violet-200' : 'bg-violet-50/80 hover:bg-violet-100 border-violet-200 text-violet-800'"
            :title="formatAllPastVisitsTooltip(ticket.past_visits)"
          >
            <div class="flex items-center gap-1.5 min-w-0 text-[9.5px] font-bold truncate">
              <span class="uppercase font-black text-[8.5px] tracking-wider opacity-80 shrink-0">Poprz.:</span>
              <span class="font-mono font-black shrink-0">{{ formatPastVisitShort(ticket.past_visits[0].start_time) }}</span>
              <span class="truncate">• {{ getPastVisitTechName(ticket.past_visits[0]) }}</span>
              <span v-if="ticket.past_visits.length > 1" class="px-1 py-0.2 rounded bg-violet-500/20 text-[8px] font-black shrink-0">
                +{{ ticket.past_visits.length - 1 }}
              </span>
            </div>
            <svg class="w-3 h-3 opacity-75 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
          </div>

          <div
            class="flex justify-between items-center gap-2 mt-3 pt-2.5 border-t"
            :class="isDark ? 'border-slate-700/70' : 'border-slate-200/80'"
          >
            <div class="min-w-0 flex flex-col pointer-events-none">
              <span class="text-[10.5px] font-black uppercase tracking-widest truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                {{ ticket.techName || 'BRAK PRZYPISANIA' }}
              </span>
              <span class="text-[9px] font-bold uppercase tracking-wider text-slate-400 truncate">
                {{ ticket.t_status || 'NOWE' }}
              </span>
            </div>

            <button
              type="button"
              @click.stop="openScheduleModalFromBacklog(ticket)"
              class="h-7 px-2.5 rounded-lg bg-[var(--acc)] hover:brightness-95 text-white text-[9.5px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer shadow-2xs"
              title="Zaplanuj wizytę dla tego zgłoszenia w kalendarzu"
            >
              + Zaplanuj
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================================= -->
    <!-- KALENDARZ / MATRYCA                                       -->
    <!-- ========================================================= -->
    <div
      class="schedule-card schedule-calendar-shell w-full lg:flex-1 shrink-0 lg:shrink border rounded-2xl shadow-sm flex flex-col relative min-w-0 overflow-hidden"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
    >

      <!-- Nagłówek Kalendarza -->
      <div
        class="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b shrink-0 z-30 relative gap-2"
        :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-200 bg-white'"
        @wheel.prevent="onHeaderScroll"
      >
        <div class="flex items-center gap-1.5 sm:gap-2 relative z-10">
          <button
            @click="cal.navigateCalendar(-1)"
            class="p-1.5 rounded-lg border transition-colors cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'border-slate-700 text-slate-300 bg-slate-900' : 'border-slate-200 text-slate-500 hover:bg-slate-50'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <button
            @click="cal.navigateCalendar(1)"
            class="p-1.5 rounded-lg border transition-colors cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'border-slate-700 text-slate-300 bg-slate-900' : 'border-slate-200 text-slate-500 hover:bg-slate-50'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
          <button
            @click="cal.navigateToday(); focusToday()"
            class="px-3.5 sm:px-4 py-1.5 rounded-lg border text-[11px] font-black transition-colors uppercase tracking-widest cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'border-slate-700 text-slate-200 bg-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50'"
          >
            Dzisiaj
          </button>
        </div>

        <div class="sm:absolute sm:inset-0 flex items-center justify-end sm:justify-center pointer-events-none min-w-0">
          <span class="text-[11px] sm:text-[12px] font-black tracking-widest uppercase truncate" :class="isDark ? 'text-slate-100' : 'text-slate-700'">
            {{ cal.calendarTitleDisplay.value }}
          </span>
        </div>

        <div class="hidden sm:flex items-center gap-2 relative z-10">
          <button
            v-if="focusedTechObj"
            type="button"
            @click="resetToFleet"
            class="h-8 px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors hover:border-rose-400 hover:text-rose-500"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            title="Wyłącz fokus wybranego technika i pokaż całą flotę"
          >
            <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: focusedTechObj.zone_color || focusedTechObj.color || '#58b347' }"></span>
            <span class="truncate max-w-[130px]">{{ focusedTechObj.name }}</span>
            <span class="text-slate-400">✕</span>
          </button>
        </div>
      </div>

      <!-- Nagłówek dni dla widoków podstawowych (na mobile widoczny tylko dla osi Dnia) -->
      <div
        v-if="!isMatrixLayout && (!isBelowMd || store.currentView === 'day')"
        class="flex border-b shrink-0"
        :class="[
          isDark ? 'border-slate-800 bg-[#0b1120]/50' : 'border-slate-200 bg-slate-50',
          { 'pr-[6px]': store.currentView !== 'month' }
        ]"
      >
        <div class="w-16 shrink-0 border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200'" v-if="store.currentView === 'day'"></div>
        <div class="flex-1 grid" :class="store.currentView === 'day' ? 'grid-cols-1' : 'grid-cols-7'">
          <div
            v-for="day in (store.currentView === 'month' ? ['Pon', 'Wt', 'Śr', 'Czw', 'Pt', 'Sob', 'Niedz'] : cal.activeDaysArray.value)"
            :key="day.YYYY_MM_DD || day"
            @click="store.currentView === 'week' ? goToDay(day.date) : null"
            class="text-center py-3 border-r last:border-r-0 font-black text-[10px] uppercase tracking-widest text-slate-400 transition-colors"
            :class="[
              isDark ? 'border-slate-800' : 'border-slate-200',
              { 'cursor-pointer hover:bg-[var(--acc-soft)] hover:text-[var(--acc)]': store.currentView === 'week' }
            ]"
          >
            <template v-if="store.currentView !== 'month'">
              {{ day.dayName }}
              <span class="text-base sm:text-lg ml-1 transition-colors" :class="day.isToday ? 'text-[var(--acc)]' : (isDark ? 'text-slate-100' : 'text-slate-800')">
                {{ day.DD }}
              </span>
            </template>
            <template v-else>
              {{ day }}
            </template>
          </div>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- WIDOK 1A (MOBILE): KOMPAKTOWY MIESIĄC + LISTA WYBRANEGO DNIA -->
      <!-- ========================================================= -->
      <div
        v-if="!isMatrixLayout && store.currentView === 'month' && isBelowMd"
        class="flex-1 flex flex-col overflow-y-auto schedule-custom-scrollbar"
        :class="isDark ? 'bg-slate-900' : 'bg-white'"
      >
        <div
          class="grid grid-cols-7 border-b text-center py-2 text-[9.5px] font-black uppercase tracking-wider text-slate-400 shrink-0"
          :class="isDark ? 'border-slate-800 bg-[#0b1120]/60' : 'border-slate-200 bg-slate-50'"
        >
          <span v-for="dn in ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd']" :key="dn">{{ dn }}</span>
        </div>

        <div class="grid grid-cols-7 border-b shrink-0" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
          <button
            v-for="day in cal.activeMonthArray.value"
            :key="'mm_' + day.YYYY_MM_DD"
            type="button"
            @click="mobileSelectedMonthDay = day.YYYY_MM_DD"
            class="min-h-[52px] p-1 border-r border-b last:border-r-0 flex flex-col items-center justify-between transition-colors cursor-pointer relative"
            :class="[
              isDark ? 'border-slate-800/80' : 'border-slate-100',
              !day.isCurrentMonth ? 'opacity-40' : '',
              mobileSelectedMonthDay === day.YYYY_MM_DD ? 'bg-[var(--acc-soft)] ring-1 ring-inset ring-[var(--acc)]' : ''
            ]"
          >
            <span
              class="w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center"
              :class="day.isToday
                ? 'bg-[var(--acc)] text-white'
                : (isDark ? 'text-slate-200' : 'text-slate-700')"
            >
              {{ day.DD }}
            </span>

            <div class="flex items-center justify-center gap-0.5 flex-wrap max-w-full pb-0.5">
              <span
                v-if="(cal.absencesByDate.value[day.YYYY_MM_DD] || []).length > 0"
                class="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0"
              ></span>
              <span
                v-for="(ev, dotIdx) in getRegularDayEvents(day.YYYY_MM_DD).slice(0, 3)"
                :key="'mdot_' + ev.id + '_' + dotIdx"
                class="w-1.5 h-1.5 rounded-full shrink-0"
                :style="{ backgroundColor: ev.extendedProps?.techColor || activeDotFallback }"
              ></span>
              <span
                v-if="getRegularDayEvents(day.YYYY_MM_DD).length > 3"
                class="text-[8px] font-mono font-black text-slate-400 leading-none"
              >
                +{{ getRegularDayEvents(day.YYYY_MM_DD).length - 3 }}
              </span>
            </div>
          </button>
        </div>

        <!-- Agenda wybranego dnia miesiąca pod siatką -->
        <div class="p-3.5 space-y-2.5 flex-1" :class="isDark ? 'bg-[#0b1120]/45' : 'bg-slate-50/70'">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-xs font-black uppercase tracking-wider" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ formatMobileDayHeading(mobileSelectedMonthDay) }}
              </span>
              <button
                type="button"
                @click="goToDay(mobileSelectedMonthDay)"
                class="text-[10px] font-black uppercase text-[var(--acc)] underline cursor-pointer shrink-0"
              >
                Oś godzin ↗
              </button>
            </div>

            <button
              type="button"
              @click="onEmptySlotClick(mobileSelectedMonthDay, 8)"
              class="h-8 px-3 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              + Dodaj
            </button>
          </div>

          <!-- Nieobecności w wybranym dniu -->
          <div
            v-for="abs in (cal.absencesByDate.value[mobileSelectedMonthDay] || [])"
            :key="'mmabs_' + abs.id"
            @click="openEditEventModal(abs)"
            class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
            :class="isDark ? 'bg-rose-950/50 border-rose-800/70 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'"
          >
            <div class="min-w-0 truncate font-bold">
              <span class="font-black uppercase mr-1.5">{{ abs.extendedProps?.event_subtype || 'Nieobecność' }}:</span>
              <span>{{ abs.extendedProps?.technicianName }}</span>
            </div>
            <button
              v-if="!abs.extendedProps?.isAbsenceMasked && isOwnScheduleEvent(abs)"
              type="button"
              @click.stop="$emit('confirm-delete-event', abs.id)"
              class="text-rose-400 hover:text-rose-600 font-black px-1 cursor-pointer"
            >✕</button>
          </div>

          <div
            v-if="getRegularDayEvents(mobileSelectedMonthDay).length === 0 && (cal.absencesByDate.value[mobileSelectedMonthDay] || []).length === 0"
            class="py-6 text-center text-xs font-bold text-slate-400 rounded-xl border border-dashed"
            :class="isDark ? 'border-slate-800' : 'border-slate-200'"
          >
            Brak zaplanowanych wizyt w tym dniu.
          </div>

          <!-- Wizyty wybranego dnia -->
          <div
            v-for="ev in getRegularDayEvents(mobileSelectedMonthDay)"
            :key="'mmev_' + ev.id"
            @click="openEditEventModal(ev)"
            class="p-3 rounded-xl border shadow-2xs space-y-1.5 active:scale-[0.99] transition-all cursor-pointer"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            :style="{ borderLeft: `5px solid ${ev.extendedProps?.techColor || '#58b347'}` }"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase tracking-wider truncate" :style="{ color: ev.extendedProps?.techColor }">
                {{ ev.extendedProps?.technicianName }}
              </span>
              <div class="flex items-center gap-1.5 shrink-0">
                <span v-if="!ev.extendedProps?.all_day" class="text-[10px] font-mono font-black px-1.5 py-0.5 rounded border" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                  {{ formatEventTimeRange(ev) }}
                </span>
                <button
                  v-if="isOwnScheduleEvent(ev)"
                  type="button"
                  @click.stop="duplicateEventToNextDay(ev)"
                  class="w-6 h-6 rounded-md border flex items-center justify-center text-[10px] font-black"
                  :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'"
                  title="Duplikuj na kolejny dzień"
                >⧉</button>
                <button
                  v-if="isOwnScheduleEvent(ev)"
                  type="button"
                  @click.stop="$emit('confirm-delete-event', ev.id)"
                  class="w-6 h-6 rounded-md border flex items-center justify-center text-[10px] font-black text-rose-500"
                  :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
                  title="Usuń wizytę"
                >✕</button>
              </div>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-if="ev.extendedProps?.ticketCode"
                type="button"
                @click.stop="jumpToTicketFromMatrix(ev)"
                class="px-2 py-0.5 rounded border text-[9.5px] font-mono font-black hover:border-[var(--acc)] hover:text-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                #{{ ev.extendedProps.ticketCode }} ↗
              </button>
              <span v-if="ev.extendedProps?.qpCode" class="px-2 py-0.5 rounded border text-[9.5px] font-mono font-black bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]">
                {{ ev.extendedProps.qpCode }}
              </span>
              <span v-if="getEventVisitBadge(ev)" class="px-1.5 py-0.5 rounded border text-[9px] font-black text-violet-500 border-violet-400/40 bg-violet-500/10">
                {{ getEventVisitBadge(ev) }}
              </span>
            </div>

            <div class="text-xs font-bold leading-snug">{{ ev.title }}</div>
            <div v-if="ev.extendedProps?.description" class="text-[11px] text-slate-400 line-clamp-2">{{ ev.extendedProps.description }}</div>
          </div>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- WIDOK 1: MIESIĄC (TABLET / DESKTOP >= 768px)              -->
      <!-- ========================================================= -->
      <div
        v-else-if="!isMatrixLayout && store.currentView === 'month'"
        class="flex-1 min-h-0 flex flex-col overflow-auto schedule-custom-scrollbar"
        :class="isDark ? 'bg-slate-900' : 'bg-white'"
        @contextmenu.prevent="$emit('rotate-view')"
        @dblclick="resetToFleet"
      >
        <div class="grid grid-cols-7 flex-1 md:min-w-0 lg:min-w-[720px]" style="grid-auto-rows: minmax(110px, 1fr);">
          <div
            v-for="day in cal.activeMonthArray.value"
            :key="day.YYYY_MM_DD"
            @dragover.prevent="onDragOverColumn($event, day.YYYY_MM_DD)"
            @drop.stop="onDropDayColumn($event, day.YYYY_MM_DD)"
            @dragleave="onDragLeaveColumn"
            @click="goToDay(day.date)"
            class="border-r border-b last:border-r-0 relative transition-colors cursor-pointer"
            :class="[
              isDark ? 'border-slate-800 hover:bg-slate-800/60' : 'border-slate-200 hover:bg-slate-50',
              !day.isCurrentMonth ? (isDark ? 'bg-[#0b1120]/65 opacity-60' : 'bg-slate-100/70') : ''
            ]"
            :style="cal.absencesByDate.value[day.YYYY_MM_DD]?.length ? absenceStripeStyle : ''"
          >
            <div
              v-if="dragHoverSlot.active && dragHoverSlot.dateStr === day.YYYY_MM_DD"
              class="absolute inset-0 bg-[var(--acc-soft)] border-2 border-dashed border-[var(--acc)] z-[150] pointer-events-none transition-all duration-75"
            ></div>

            <div class="text-right p-2 shrink-0 flex justify-end items-start h-8 relative z-10">
              <span
                class="text-xs font-bold px-1.5 py-0.5 rounded-full shadow-2xs"
                :class="day.isToday
                  ? 'text-white bg-[var(--acc)]'
                  : (isDark ? 'text-slate-300 bg-slate-800' : 'text-slate-600 bg-slate-200/60')"
              >
                {{ day.DD }}
              </span>
            </div>

            <div class="absolute top-8 left-1 right-1 bottom-1 flex flex-col gap-1 overflow-y-auto schedule-custom-scrollbar pr-0.5">
              <div
                v-for="ev in cal.eventsByDate.value[day.YYYY_MM_DD] || []"
                :key="ev.id"
                :draggable="!ev.extendedProps.isAbsenceMasked && isOwnScheduleEvent(ev)"
                @dragstart="onDragStartEvent($event, ev)"
                @dragend="onGlobalDragEnd"
                class="border rounded px-1.5 py-1.5 text-[9px] font-bold transition-all shrink-0 flex flex-col group/monthcard relative z-10"
                :class="[
                  ev.extendedProps.isAbsenceMasked ? 'cursor-default' : 'cursor-pointer',
                  ev.extendedProps.event_type === 'absence'
                    ? (isDark ? 'bg-red-950/80 border-red-800 text-red-200' : 'bg-red-50/90 border-red-200 text-red-700')
                    : ev.extendedProps.event_type === 'task'
                      ? 'bg-[var(--acc-soft)] border-[var(--acc-border)]'
                      : (isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'),
                  isDragging && dragPayload?.data?.id === ev.id ? 'opacity-40' : 'hover:shadow-md'
                ]"
                :style="ev.computedStyle"
                @contextmenu.stop
                @click.stop="openEditEventModal(ev)"
                :title="ev.extendedProps.isAbsenceMasked ? 'Nieobecność' : (isOwnScheduleEvent(ev) ? 'Kliknij, aby edytować zdarzenie' : 'Kliknij, aby podejrzeć zdarzenie')"
              >
                <div class="flex justify-between items-start gap-1 w-full">
                  <span class="text-[8px] uppercase tracking-widest truncate mt-0.5 font-black" :style="{ color: ev.extendedProps.techColor }">
                    {{ ev.extendedProps.technicianName }}
                  </span>

                  <div class="flex items-center gap-0.5 shrink-0 z-50">
                    <svg v-if="hasAbsenceConflict(ev, day.YYYY_MM_DD)" class="w-3.5 h-3.5 text-red-500 animate-pulse" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" title="Uwaga: Technik ma w tym dniu wpisaną nieobecność!"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>

                    <button
                      v-if="ev.extendedProps.event_type !== 'absence' && isOwnScheduleEvent(ev)"
                      type="button"
                      @click.stop="duplicateEventToNextDay(ev)"
                      class="opacity-0 group-hover/monthcard:opacity-100 text-slate-400 hover:text-sky-500 transition-all p-0.5 -mt-1 rounded cursor-pointer"
                      title="Duplikuj wizytę na następny dzień"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    </button>

                    <button
                      v-if="!ev.extendedProps.isAbsenceMasked && isOwnScheduleEvent(ev)"
                      type="button"
                      @click.stop="$emit('confirm-delete-event', ev.id)"
                      class="opacity-0 group-hover/monthcard:opacity-100 text-slate-400 hover:text-red-500 transition-all p-0.5 -mt-1 -mr-1 rounded cursor-pointer"
                      title="Usuń wpis"
                    >
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                    </button>
                  </div>
                </div>

                <div class="flex flex-wrap items-center gap-1 mb-0.5 w-full mt-0.5 pointer-events-none">
                  <template v-if="ev.extendedProps.event_type === 'service'">
                    <button
                      v-if="ev.extendedProps.ticketCode"
                      type="button"
                      @click.stop="jumpToTicketFromMatrix(ev)"
                      class="pointer-events-auto cursor-pointer rounded px-1 text-[8px] border truncate font-mono transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                      :class="isDark ? 'bg-[#0b1120] text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'"
                      :title="`Przejdź do zlecenia #${ev.extendedProps.ticketCode} w Centrum Zgłoszeń`"
                    >
                      {{ ev.extendedProps.ticketCode }} ↗
                    </button>
                    <span v-if="ev.extendedProps.qpCode" class="text-[var(--acc)] bg-[var(--acc-soft)] rounded px-1 text-[8px] border border-[var(--acc-border)] truncate font-mono">
                      {{ ev.extendedProps.qpCode }}
                    </span>
                    <span v-if="getEventVisitBadge(ev)" class="text-violet-600 bg-violet-500/15 rounded px-1 text-[8px] border border-violet-400/40 font-black truncate">
                      {{ getEventVisitBadge(ev) }}
                    </span>
                  </template>
                  <template v-else>
                    <span
                      class="rounded px-1 text-[8px] border font-black uppercase tracking-widest truncate"
                      :class="ev.extendedProps.event_type === 'absence'
                        ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-red-100 text-red-600 border-red-200')
                        : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'"
                    >
                      {{ ev.extendedProps.event_subtype }}
                    </span>
                  </template>
                </div>
                <span class="truncate w-full block pointer-events-none">{{ ev.title }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- WIDOK 2A (MOBILE): MATRYCA POD KCIUK (DZIEŃ LUB 1 TECHNIK)-->
      <!-- ========================================================= -->
      <div
        v-else-if="isMatrixLayout && isBelowMd"
        class="flex-1 overflow-y-auto schedule-custom-scrollbar flex flex-col"
        :class="isDark ? 'bg-[#0b1120]/50' : 'bg-slate-100/60'"
      >
        <!-- Wariant 1: Sfokusowany pojedynczy technik — cały tydzień dzień pod dniem -->
        <template v-if="focusedTechObj && matrixTechRows.length === 1">
          <div
            class="sticky top-0 z-20 px-3.5 py-2.5 border-b flex items-center justify-between gap-2 backdrop-blur-md"
            :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200'"
          >
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: matrixTechRows[0].color }"></span>
              <span class="text-xs font-black uppercase tracking-wider truncate">{{ matrixTechRows[0].name }}</span>
              <span class="text-[10px] font-mono font-black text-[var(--acc)] shrink-0">
                ({{ getMatrixTechWeekCount(matrixTechRows[0]) }} wiz.)
              </span>
            </div>
            <button
              type="button"
              @click="resetToFleet"
              class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
            >
              ✕ Cała flota
            </button>
          </div>

          <div class="p-3 space-y-3">
            <div
              v-for="day in matrixDaysArray"
              :key="'mmat_tday_' + day.YYYY_MM_DD"
              class="rounded-2xl border overflow-hidden shadow-2xs"
              :class="[
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
                day.isToday ? 'ring-2 ring-[var(--acc)]' : ''
              ]"
            >
              <div
                class="px-3.5 py-2 border-b flex items-center justify-between gap-2"
                :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'"
              >
                <div class="flex items-center gap-2">
                  <span class="text-[11px] font-black uppercase tracking-wider" :class="day.isToday ? 'text-[var(--acc)]' : ''">
                    {{ day.dayNameFull }}
                  </span>
                  <span class="text-[11px] font-mono font-bold text-slate-400">{{ day.DD }}.{{ day.MM }}</span>
                </div>
                <button
                  v-if="canAssignToTechRow(matrixTechRows[0])"
                  type="button"
                  @click="openMatrixSlotModal(matrixTechRows[0], day.YYYY_MM_DD)"
                  class="h-7 px-2.5 rounded-lg bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase cursor-pointer"
                >
                  + Dodaj
                </button>
              </div>

              <div class="p-2.5 space-y-2">
                <div
                  v-if="getMatrixCellEvents(matrixTechRows[0], day.YYYY_MM_DD).length === 0"
                  class="py-2 text-center text-[11px] font-semibold text-slate-400"
                >
                  Wolny dzień — brak wpisów
                </div>

                <div
                  v-for="ev in getMatrixCellEvents(matrixTechRows[0], day.YYYY_MM_DD)"
                  :key="'mmat_f_' + ev.id + '_' + day.YYYY_MM_DD"
                  @click="openEditEventModal(ev)"
                  class="rounded-xl border-2 p-2.5 space-y-1.5 cursor-pointer"
                  :class="getMatrixCardMeta(ev).cardClass"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[9.5px] font-black uppercase tracking-wider" :class="getMatrixCardMeta(ev).headerTextClass">
                        {{ getMatrixCardMeta(ev).badge }}
                      </span>
                      <span v-if="getMatrixCardMeta(ev).timeLabel" class="text-[9.5px] font-mono font-bold opacity-80">
                        {{ getMatrixCardMeta(ev).timeLabel }}
                      </span>
                      <span v-if="getEventVisitBadge(ev)" class="text-[8.5px] font-black uppercase px-1.5 py-0.2 rounded border border-violet-400/40 bg-violet-500/15 text-violet-500">
                        {{ getEventVisitBadge(ev) }}
                      </span>
                    </div>

                    <div v-if="!ev.extendedProps?.isAbsenceMasked && isOwnScheduleEvent(ev)" @click.stop class="flex items-center gap-1 bg-slate-900/90 text-white rounded-lg px-1.5 py-0.5 text-[10px] font-black shrink-0">
                      <template v-if="ev.extendedProps?.event_type !== 'absence'">
                        <button type="button" @click.stop="moveMatrixEventDay(ev, -1)" class="px-1">←</button>
                        <button type="button" @click.stop="moveMatrixEventDay(ev, 1)" class="px-1">→</button>
                        <button type="button" @click.stop="duplicateMatrixEventNextDay(ev)" class="px-1">⧉</button>
                      </template>
                      <button type="button" @click.stop="$emit('confirm-delete-event', ev.id)" class="px-1 text-rose-300">✕</button>
                    </div>
                  </div>

                  <div v-if="getMatrixCardMeta(ev).subHeader" class="text-[11px] font-black" :class="getMatrixCardMeta(ev).headerTextClass">
                    {{ getMatrixCardMeta(ev).subHeader }}
                  </div>
                  <div class="text-xs font-bold leading-snug">{{ getMatrixCardMeta(ev).cleanTitle }}</div>

                  <button
                    v-if="getMatrixCardMeta(ev).jumpLabel"
                    type="button"
                    @click.stop="jumpToTicketFromMatrix(ev)"
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-950 text-white text-[9.5px] font-mono font-black cursor-pointer"
                  >
                    <span>{{ getMatrixCardMeta(ev).jumpLabel }} ↗</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>

        <!-- Wariant 2: Cała flota — pasek wyboru dnia tygodnia + karty techników -->
        <template v-else>
          <div
            class="sticky top-0 z-20 px-2.5 py-2 border-b grid gap-1 backdrop-blur-md shrink-0"
            :class="[
              isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-slate-200',
              matrixShowWeekend ? 'grid-cols-7' : 'grid-cols-5'
            ]"
          >
            <button
              v-for="day in matrixDaysArray"
              :key="'mmat_tab_' + day.YYYY_MM_DD"
              type="button"
              @click="mobileMatrixDayIso = day.YYYY_MM_DD"
              class="py-1.5 px-1 rounded-xl border text-center transition-all cursor-pointer"
              :class="mobileMatrixDayIso === day.YYYY_MM_DD
                ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
                : (day.isToday
                  ? 'border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
                  : (isDark ? 'bg-[#0b1120] border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'))"
            >
              <div class="text-[9.5px] font-black uppercase leading-none">{{ day.dayName }}</div>
              <div class="text-[11px] font-mono font-black mt-0.5 leading-none">{{ day.DD }}.{{ day.MM }}</div>
            </button>
          </div>

          <div class="p-3 space-y-2.5">
            <div
              v-for="(tech, techIdx) in matrixTechRows"
              :key="'mmat_tcard_' + tech.id"
              class="rounded-2xl border overflow-hidden shadow-2xs"
              :class="isDark
                ? (techIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800/85 border-slate-700')
                : (techIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-100/90 border-slate-300/80')"
              :style="{ borderLeft: `5px solid ${tech.color}` }"
            >
              <div class="px-3.5 py-2.5 border-b flex items-center justify-between gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                <button
                  type="button"
                  @click="!tech.isUnassigned ? toggleMatrixTechFocus(tech) : null"
                  class="flex items-center gap-2 min-w-0 text-left cursor-pointer"
                  title="Dotknij, aby pokazać cały tydzień tylko dla tego technika"
                >
                  <span class="text-xs font-black truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ tech.name }}</span>
                  <span class="text-[9.5px] font-mono font-black px-1.5 py-0.5 rounded-full border shrink-0" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'">
                    {{ getMatrixTechWeekCount(tech) }} / tydz.
                  </span>
                </button>

                <button
                  v-if="canAssignToTechRow(tech)"
                  type="button"
                  @click="openMatrixSlotModal(tech, mobileMatrixDayIso)"
                  class="h-7 px-2.5 rounded-lg bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase shrink-0 cursor-pointer"
                >
                  + Dodaj
                </button>
              </div>

              <div class="p-2.5 space-y-2">
                <div
                  v-if="getMatrixCellEvents(tech, mobileMatrixDayIso).length === 0"
                  class="py-1.5 text-center text-[11px] font-semibold text-slate-400"
                >
                  Brak wizyt w tym dniu
                </div>

                <div
                  v-for="ev in getMatrixCellEvents(tech, mobileMatrixDayIso)"
                  :key="'mmat_ev_' + ev.id + '_' + mobileMatrixDayIso"
                  @click="openEditEventModal(ev)"
                  class="rounded-xl border-2 p-2.5 space-y-1.5 cursor-pointer"
                  :class="getMatrixCardMeta(ev).cardClass"
                >
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-[9.5px] font-black uppercase tracking-wider" :class="getMatrixCardMeta(ev).headerTextClass">
                        {{ getMatrixCardMeta(ev).badge }}
                      </span>
                      <span v-if="getMatrixCardMeta(ev).timeLabel" class="text-[9.5px] font-mono font-bold opacity-80">
                        {{ getMatrixCardMeta(ev).timeLabel }}
                      </span>
                    </div>

                    <div v-if="!ev.extendedProps?.isAbsenceMasked && isOwnScheduleEvent(ev)" @click.stop class="flex items-center gap-1 bg-slate-900/90 text-white rounded-lg px-1.5 py-0.5 text-[10px] font-black shrink-0">
                      <template v-if="ev.extendedProps?.event_type !== 'absence'">
                        <button type="button" @click.stop="moveMatrixEventDay(ev, -1)" class="px-1">←</button>
                        <button type="button" @click.stop="moveMatrixEventDay(ev, 1)" class="px-1">→</button>
                        <button type="button" @click.stop="duplicateMatrixEventNextDay(ev)" class="px-1">⧉</button>
                      </template>
                      <button type="button" @click.stop="$emit('confirm-delete-event', ev.id)" class="px-1 text-rose-300">✕</button>
                    </div>
                  </div>

                  <div v-if="getMatrixCardMeta(ev).subHeader" class="text-[11px] font-black" :class="getMatrixCardMeta(ev).headerTextClass">
                    {{ getMatrixCardMeta(ev).subHeader }}
                  </div>
                  <div class="text-xs font-bold leading-snug">{{ getMatrixCardMeta(ev).cleanTitle }}</div>

                  <button
                    v-if="getMatrixCardMeta(ev).jumpLabel"
                    type="button"
                    @click.stop="jumpToTicketFromMatrix(ev)"
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-950 text-white text-[9.5px] font-mono font-black cursor-pointer"
                  >
                    <span>{{ getMatrixCardMeta(ev).jumpLabel }} ↗</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </template>
      </div>

      <!-- ========================================================= -->
      <!-- WIDOK 2: MATRYCA DESKTOP (Technicy w wierszach × Dni)     -->
      <!-- ========================================================= -->
      <div
        v-else-if="isMatrixLayout"
        class="flex-1 min-h-0 overflow-auto schedule-custom-scrollbar flex flex-col relative"
        :class="isDark ? 'bg-[#0b1120]/50' : 'bg-slate-100/60'"
      >
        <div :class="matrixShowWeekend ? 'min-w-[980px] lg:min-w-[1120px]' : 'min-w-[740px] lg:min-w-[880px]'" class="flex flex-col flex-1">

          <!-- Ciemny przyklejony nagłówek Matrycy -->
          <div class="sticky top-0 z-30 flex bg-[#0f172a] text-white border-b border-slate-800 shadow-sm shrink-0">
            <div
              @click="focusedTechObj ? resetToFleet() : null"
              @dblclick="resetToFleet"
              class="w-[152px] shrink-0 px-3 py-3 border-r border-slate-700/80 flex flex-col items-center justify-center text-[10px] font-black uppercase tracking-widest text-slate-300 select-none"
              :class="focusedTechObj ? 'cursor-pointer hover:text-white' : ''"
              title="Kliknij nazwisko technika poniżej, aby wyfiltrować tylko jego wiersz • Kliknij tutaj, aby wrócić"
            >
              <span>TECHNIK</span>
              <span v-if="focusedTechObj" class="mt-0.5 text-[8.5px] text-[var(--acc)] font-extrabold">
                ✕ Pokaż wszystkich
              </span>
            </div>
            <div class="flex-1 grid" :class="matrixShowWeekend ? 'grid-cols-7' : 'grid-cols-5'">
              <div
                v-for="day in matrixDaysArray"
                :key="'mh_' + day.YYYY_MM_DD"
                class="px-2 py-2.5 text-center border-r border-slate-700/80 last:border-r-0 transition-colors relative select-none"
                :class="day.isToday ? 'bg-[var(--acc-soft)]' : ''"
              >
                <div class="text-[10px] font-bold font-mono" :class="day.isToday ? 'text-[var(--acc)]' : 'text-slate-300'">
                  {{ day.DD }}.{{ day.MM }}.{{ day.YYYY }}
                </div>
                <div class="text-[10px] font-black uppercase tracking-widest mt-0.5 text-white">
                  {{ day.dayNameFull }}
                </div>
                <div v-if="day.isToday" class="absolute bottom-0 inset-x-0 h-[3px] bg-[var(--acc)]"></div>
              </div>
            </div>
          </div>

          <!-- Wiersze Techników ze wzmocnioną zebrą -->
          <div
            v-for="(tech, techIdx) in matrixTechRows"
            :key="'mrow_' + tech.id"
            class="border-b-2 flex flex-col transition-colors"
            :class="isDark
              ? (techIdx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800/85 border-slate-700')
              : (techIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/55 border-slate-300/80')"
          >
            <div class="flex flex-1">
              <!-- Kolumna Technika (1 klik przełącza fokus na tego technika / wyłączenie wraca) -->
              <div
                @click="!tech.isUnassigned ? toggleMatrixTechFocus(tech) : null"
                @dblclick="resetToFleet"
                class="w-[152px] shrink-0 border-r px-3 py-4 flex flex-col items-center justify-center text-center relative select-none transition-colors"
                :class="[
                  isDark ? 'border-slate-800' : 'border-slate-200',
                  !tech.isUnassigned ? 'cursor-pointer hover:bg-[var(--acc-soft)]' : ''
                ]"
                :title="focusedTechObj ? 'Kliknij, aby wrócić do widoku całej floty' : `Kliknij, aby wyświetlić tylko: ${tech.name}`"
              >
                <div class="absolute left-0 top-0 bottom-0 w-1.5" :style="{ backgroundColor: tech.color }"></div>
                <span class="text-[12px] font-extrabold leading-snug break-words" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ tech.name }}
                </span>
                <span
                  class="mt-1.5 text-[9px] font-black px-2 py-0.5 rounded-full border"
                  :class="getMatrixTechWeekCount(tech) > 0
                    ? 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'
                    : (isDark ? 'bg-slate-950 text-slate-400 border-slate-700' : 'bg-white text-slate-400 border-slate-200')"
                >
                  {{ getMatrixTechWeekCount(tech) }} wiz.
                </span>
                <span
                  v-if="focusedTechObj && !tech.isUnassigned"
                  class="mt-1 text-[8.5px] font-black uppercase tracking-wider text-[var(--acc)]"
                >
                  ✕ Wróć do floty
                </span>
              </div>

              <!-- Komórki Dni dla Technika -->
              <div class="flex-1 grid" :class="matrixShowWeekend ? 'grid-cols-7' : 'grid-cols-5'">
                <div
                  v-for="day in matrixDaysArray"
                  :key="tech.id + '_' + day.YYYY_MM_DD"
                  @dragover.prevent="onDragOverMatrixCell($event, tech, day.YYYY_MM_DD)"
                  @dragleave="onDragLeaveMatrixCell($event, tech.id, day.YYYY_MM_DD)"
                  @drop.stop="onDropMatrixCell($event, tech, day.YYYY_MM_DD)"
                  class="border-r last:border-r-0 p-2 flex flex-col gap-2 relative transition-colors min-w-0"
                  :class="[
                    isDark ? 'border-slate-800/90' : 'border-slate-200/80',
                    day.isToday ? 'bg-[var(--acc-soft)]' : ''
                  ]"
                >
                  <!-- Podświetlenie Drag & Drop na komórce matrycy -->
                  <div
                    v-if="matrixDragHover.active && matrixDragHover.techId === tech.id && matrixDragHover.dateStr === day.YYYY_MM_DD"
                    class="absolute inset-1 rounded-xl border-2 border-dashed z-40 pointer-events-none flex items-center justify-center"
                    :class="matrixDragHover.blocked
                      ? (isDark ? 'border-red-500 bg-red-950/80' : 'border-red-400 bg-red-50/80')
                      : 'border-[var(--acc)] bg-[var(--acc-soft)]'"
                  >
                    <span
                      class="text-[9.5px] font-black uppercase tracking-wider px-2.5 py-1 rounded-lg shadow-sm"
                      :class="[
                        isDark ? 'bg-slate-900' : 'bg-white/95',
                        matrixDragHover.blocked ? 'text-red-500' : 'text-[var(--acc)]'
                      ]"
                    >
                      {{ matrixDragHover.blocked ? (matrixDragHover.reason || 'Nieobecność — zablokowane') : `Przypisz: ${tech.name}` }}
                    </span>
                  </div>

                  <!-- Karty zdarzeń w danej komórce -->
                  <div
                    v-for="ev in getMatrixCellEvents(tech, day.YYYY_MM_DD)"
                    :key="'mev_' + ev.id + '_' + day.YYYY_MM_DD"
                    :draggable="ev.extendedProps.event_type !== 'absence' && isOwnScheduleEvent(ev)"
                    @dragstart="onDragStartEvent($event, ev)"
                    @dragend="onGlobalDragEnd"
                    @click.stop="openEditEventModal(ev)"
                    class="rounded-xl border-2 p-2.5 flex flex-col items-center text-center relative group/mcard shadow-sm hover:shadow-md transition-all min-h-[78px]"
                    :class="[
                      ev.extendedProps.isAbsenceMasked ? 'cursor-default' : 'cursor-pointer',
                      getMatrixCardMeta(ev).cardClass,
                      isDragging && dragPayload?.data?.id === ev.id ? 'opacity-40' : ''
                    ]"
                    :title="ev.extendedProps.isAbsenceMasked ? 'Nieobecność' : (isOwnScheduleEvent(ev) ? 'Kliknij, aby edytować zdarzenie' : 'Kliknij, aby podejrzeć zdarzenie')"
                  >
                    <div class="w-full flex items-center justify-between gap-1 mb-1">
                      <div class="flex items-center gap-1 flex-wrap min-w-0">
                        <span class="text-[9.5px] font-black uppercase tracking-wider" :class="getMatrixCardMeta(ev).headerTextClass">
                          {{ getMatrixCardMeta(ev).badge }}
                        </span>
                        <span
                          v-if="getEventVisitBadge(ev)"
                          class="text-[8px] font-black uppercase px-1.5 py-0.2 rounded border"
                          :class="isDark ? 'bg-violet-950 text-violet-200 border-violet-700' : 'bg-white/85 text-violet-700 border-violet-300'"
                        >
                          {{ getEventVisitBadge(ev) }}
                        </span>
                      </div>

                      <div
                        v-if="!ev.extendedProps.isAbsenceMasked && isOwnScheduleEvent(ev)"
                        @click.stop
                        class="bg-slate-900/95 text-white rounded-md px-1.5 py-0.5 flex items-center gap-1 text-[10px] font-black shadow-sm shrink-0 opacity-85 group-hover/mcard:opacity-100 transition-opacity"
                      >
                        <template v-if="ev.extendedProps.event_type !== 'absence'">
                          <button type="button" @click.stop="moveMatrixEventDay(ev, -1)" class="hover:text-[var(--acc)] px-0.5 cursor-pointer" title="Przesuń na poprzedni dzień">←</button>
                          <button
                            v-if="!isTechnician"
                            type="button"
                            :disabled="techIdx === 0 || tech.isUnassigned"
                            @click.stop="moveMatrixEventTech(ev, techIdx, -1, day.YYYY_MM_DD)"
                            class="hover:text-[var(--acc)] disabled:opacity-30 px-0.5 cursor-pointer disabled:cursor-default"
                            title="Przenieś do technika wyżej"
                          >↑</button>
                          <button
                            v-if="!isTechnician"
                            type="button"
                            :disabled="techIdx >= matrixRealTechCount - 1 || tech.isUnassigned"
                            @click.stop="moveMatrixEventTech(ev, techIdx, 1, day.YYYY_MM_DD)"
                            class="hover:text-[var(--acc)] disabled:opacity-30 px-0.5 cursor-pointer disabled:cursor-default"
                            title="Przenieś do technika niżej"
                          >↓</button>
                          <button type="button" @click.stop="moveMatrixEventDay(ev, 1)" class="hover:text-[var(--acc)] px-0.5 cursor-pointer" title="Przesuń na następny dzień">→</button>
                          <button type="button" @click.stop="duplicateMatrixEventNextDay(ev)" class="hover:text-sky-300 px-0.5 cursor-pointer" title="Duplikuj na kolejny dzień">⧉</button>
                        </template>
                        <button type="button" @click.stop="$emit('confirm-delete-event', ev.id)" class="hover:text-red-400 px-0.5 cursor-pointer" title="Usuń wpis">✕</button>
                      </div>
                    </div>

                    <div v-if="getMatrixCardMeta(ev).subHeader" class="text-[10.5px] font-black leading-tight mb-0.5" :class="getMatrixCardMeta(ev).headerTextClass">
                      {{ getMatrixCardMeta(ev).subHeader }}
                    </div>

                    <div class="text-[11px] font-bold leading-snug break-words w-full line-clamp-3">
                      {{ getMatrixCardMeta(ev).cleanTitle }}
                    </div>

                    <div v-if="getMatrixCardMeta(ev).timeLabel" class="mt-1 text-[9px] font-extrabold opacity-75 font-mono">
                      {{ getMatrixCardMeta(ev).timeLabel }}
                    </div>

                    <button
                      v-if="getMatrixCardMeta(ev).jumpLabel"
                      type="button"
                      @click.stop="jumpToTicketFromMatrix(ev)"
                      class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-950 hover:bg-[var(--acc)] text-white text-[9.5px] font-black font-mono transition-colors shadow-sm cursor-pointer"
                      :title="getMatrixCardMeta(ev).jumpTitle"
                    >
                      <svg class="w-2.5 h-2.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                      <span>{{ getMatrixCardMeta(ev).jumpLabel }}</span>
                      <span class="opacity-75">↗</span>
                    </button>
                  </div>

                  <!-- Puste sloty "+ Dodaj" (aktywne tylko dla uprawnionego wiersza, pasywne na cudzych) -->
                  <template v-if="canAssignToTechRow(tech)">
                    <button
                      v-for="slotIdx in getEmptyMatrixSlotCount(tech, day.YYYY_MM_DD)"
                      :key="'mslot_' + tech.id + '_' + day.YYYY_MM_DD + '_' + slotIdx"
                      type="button"
                      @click.stop="openMatrixSlotModal(tech, day.YYYY_MM_DD)"
                      class="min-h-[54px] w-full rounded-xl border border-dashed hover:border-[var(--acc)] hover:bg-[var(--acc-soft)] hover:text-[var(--acc)] text-[10px] font-bold flex items-center justify-center transition-all cursor-pointer select-none"
                      :class="isDark ? 'border-slate-700/80 bg-[#0b1120]/35 text-slate-500' : 'border-slate-300/80 bg-white/40 text-slate-400'"
                    >
                      + Dodaj
                    </button>
                  </template>
                  <template v-else>
                    <div
                      v-for="slotIdx in getEmptyMatrixSlotCount(tech, day.YYYY_MM_DD)"
                      :key="'mslot_ro_' + tech.id + '_' + day.YYYY_MM_DD + '_' + slotIdx"
                      class="min-h-[54px] w-full rounded-xl border border-dashed opacity-35 pointer-events-none select-none"
                      :class="isDark ? 'border-slate-800 bg-[#0b1120]/20' : 'border-slate-200 bg-white/25'"
                    ></div>
                  </template>
                </div>
              </div>
            </div>

            <!-- Pasek dodawania kolejnego wiersza dla danego technika -->
            <div
              v-if="!tech.isUnassigned && canAssignToTechRow(tech)"
              class="border-t py-1.5 px-4 flex items-center justify-center gap-2"
              :class="isDark ? 'bg-[#0b1120]/50 border-slate-800' : 'bg-slate-50/90 border-slate-200/70'"
            >
              <button
                type="button"
                @click.stop="addExtraRowForTech(tech.id)"
                class="px-3 py-0.5 rounded-md border hover:border-[var(--acc)] hover:text-[var(--acc)] text-[10px] font-bold transition-colors shadow-2xs cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-300 bg-white text-slate-600'"
              >
                + Dodaj wiersz dla: {{ tech.name }}
              </button>
              <button
                v-if="(extraRowsByTech[tech.id] || 0) > 0"
                type="button"
                @click.stop="removeExtraRowForTech(tech.id)"
                class="px-2 py-0.5 rounded-md border hover:border-red-400 hover:text-red-500 text-[10px] font-bold transition-colors cursor-pointer"
                :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-400'"
                title="Ukryj dodatkowy pusty wiersz"
              >
                −
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- WIDOK 3A (MOBILE): AGENDA TYGODNIA DZIEŃ PO DNIU          -->
      <!-- ========================================================= -->
      <div
        v-else-if="store.currentView === 'week' && isBelowMd"
        class="flex-1 overflow-y-auto schedule-custom-scrollbar p-3 space-y-3"
        :class="isDark ? 'bg-[#0b1120]/50' : 'bg-slate-100/60'"
      >
        <div
          v-for="day in cal.activeDaysArray.value"
          :key="'mwk_' + day.YYYY_MM_DD"
          class="rounded-2xl border overflow-hidden shadow-2xs"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
            day.isToday ? 'ring-2 ring-[var(--acc)]' : ''
          ]"
        >
          <div
            class="px-3.5 py-2.5 border-b flex items-center justify-between gap-2"
            :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200/80'"
          >
            <button
              type="button"
              @click="goToDay(day.date)"
              class="flex items-center gap-2 text-left cursor-pointer"
              title="Przełącz na oś godzinową tego dnia"
            >
              <span
                class="w-7 h-7 rounded-xl text-xs font-mono font-black flex items-center justify-center"
                :class="day.isToday
                  ? 'bg-[var(--acc)] text-white'
                  : (isDark ? 'bg-slate-800 text-slate-200' : 'bg-white border border-slate-200 text-slate-800')"
              >
                {{ day.DD }}
              </span>
              <div>
                <div class="text-[11px] font-black uppercase tracking-wider leading-none" :class="day.isToday ? 'text-[var(--acc)]' : ''">
                  {{ day.dayNameFull }}
                </div>
                <div class="text-[10px] font-mono font-semibold text-slate-400 mt-0.5">
                  {{ day.DD }}.{{ day.MM }}.{{ day.YYYY }} • Oś ↗
                </div>
              </div>
            </button>

            <button
              type="button"
              @click="onEmptySlotClick(day.YYYY_MM_DD, 8)"
              class="h-8 px-3 rounded-xl bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider active:scale-95 transition-transform cursor-pointer shrink-0"
            >
              + Dodaj
            </button>
          </div>

          <div class="p-2.5 space-y-2">
            <!-- Nieobecności -->
            <div
              v-for="abs in (cal.absencesByDate.value[day.YYYY_MM_DD] || [])"
              :key="'mwabs_' + abs.id + '_' + day.YYYY_MM_DD"
              @click="openEditEventModal(abs)"
              class="px-3 py-2 rounded-xl border flex items-center justify-between gap-2 text-xs"
              :class="isDark ? 'bg-rose-950/50 border-rose-800/70 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-800'"
            >
              <div class="min-w-0 truncate font-bold">
                <span class="font-black uppercase mr-1.5">{{ abs.extendedProps?.event_subtype || 'Nieobecność' }}:</span>
                <span>{{ abs.extendedProps?.technicianName }}</span>
              </div>
              <button
                v-if="!abs.extendedProps?.isAbsenceMasked && isOwnScheduleEvent(abs)"
                type="button"
                @click.stop="$emit('confirm-delete-event', abs.id)"
                class="text-rose-400 hover:text-rose-600 font-black px-1 cursor-pointer"
              >✕</button>
            </div>

            <div
              v-if="getRegularDayEvents(day.YYYY_MM_DD).length === 0 && (cal.absencesByDate.value[day.YYYY_MM_DD] || []).length === 0"
              class="py-2 text-center text-[11px] font-semibold text-slate-400"
            >
              Brak zaplanowanych wizyt
            </div>

            <!-- Wizyty i zadania -->
            <div
              v-for="ev in getRegularDayEvents(day.YYYY_MM_DD)"
              :key="'mwev_' + ev.id"
              @click="openEditEventModal(ev)"
              class="p-3 rounded-xl border shadow-2xs space-y-1.5 active:scale-[0.99] transition-all cursor-pointer"
              :class="isDark ? 'bg-slate-800/90 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              :style="{ borderLeft: `5px solid ${ev.extendedProps?.techColor || '#58b347'}` }"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[10px] font-black uppercase tracking-wider truncate" :style="{ color: ev.extendedProps?.techColor }">
                  {{ ev.extendedProps?.technicianName }}
                </span>

                <div class="flex items-center gap-1.5 shrink-0">
                  <span v-if="!ev.extendedProps?.all_day" class="text-[10px] font-mono font-black px-1.5 py-0.5 rounded border" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'">
                    {{ formatEventTimeRange(ev) }}
                  </span>
                  <button
                    v-if="isOwnScheduleEvent(ev)"
                    type="button"
                    @click.stop="duplicateEventToNextDay(ev)"
                    class="w-6 h-6 rounded-md border flex items-center justify-center text-[10px] font-black"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'"
                    title="Duplikuj na kolejny dzień"
                  >⧉</button>
                  <button
                    v-if="isOwnScheduleEvent(ev)"
                    type="button"
                    @click.stop="$emit('confirm-delete-event', ev.id)"
                    class="w-6 h-6 rounded-md border flex items-center justify-center text-[10px] font-black text-rose-500"
                    :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'"
                    title="Usuń wizytę"
                  >✕</button>
                </div>
              </div>

              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  v-if="ev.extendedProps?.ticketCode"
                  type="button"
                  @click.stop="jumpToTicketFromMatrix(ev)"
                  class="px-2 py-0.5 rounded border text-[9.5px] font-mono font-black hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                >
                  #{{ ev.extendedProps.ticketCode }} ↗
                </button>
                <span v-if="ev.extendedProps?.qpCode" class="px-2 py-0.5 rounded border text-[9.5px] font-mono font-black bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]">
                  {{ ev.extendedProps.qpCode }}
                </span>
                <span v-if="getEventVisitBadge(ev)" class="px-1.5 py-0.5 rounded border text-[9px] font-black text-violet-500 border-violet-400/40 bg-violet-500/10">
                  {{ getEventVisitBadge(ev) }}
                </span>
              </div>

              <div class="text-xs font-bold leading-snug">{{ ev.title }}</div>
              <div v-if="ev.extendedProps?.description" class="text-[11px] text-slate-400 line-clamp-2">{{ ev.extendedProps.description }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- ========================================================= -->
      <!-- WIDOK 3: TYDZIEŃ (>=768px) ORAZ DZIEŃ (Oś czasu od 06:00) -->
      <!-- ========================================================= -->
      <div
        v-else
        class="flex-1 min-h-0 overflow-auto schedule-custom-scrollbar flex relative pb-12"
        :class="isDark ? 'bg-slate-900' : 'bg-white'"
        ref="dayViewScrollContainer"
        @contextmenu.prevent="$emit('rotate-view')"
        @dragleave="onDragLeaveColumn"
      >
        <div v-if="store.currentView === 'day'" class="absolute left-16 right-0 border-t-2 border-red-500 z-50 pointer-events-none" :style="cal.currentTimeLineStyle.value">
          <div class="absolute -left-2 -top-1.5 w-3 h-3 bg-red-500 rounded-full shadow-sm"></div>
        </div>

        <div
          v-if="store.currentView === 'day'"
          class="w-16 shrink-0 border-r z-10 relative"
          :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'"
        >
          <div
            v-for="hour in cal.calendarHours"
            :key="hour"
            class="h-[120px] border-b flex justify-center items-start pt-1.5 text-[10px] font-black text-slate-400 relative"
            :class="isDark ? 'border-slate-800/80' : 'border-slate-100'"
          >
            {{ hour }}:00
            <div class="absolute top-[60px] w-2 border-t right-0" :class="isDark ? 'border-slate-700' : 'border-slate-300'"></div>
          </div>
        </div>

        <div
          class="flex-1 grid relative h-max"
          :class="[
            store.currentView === 'week' ? 'grid-cols-7 md:min-w-0 lg:min-w-[780px]' : 'grid-cols-1',
            isDark ? 'bg-slate-900' : 'bg-white'
          ]"
        >
          <div
            v-for="day in cal.activeDaysArray.value"
            :key="day.YYYY_MM_DD"
            class="border-r last:border-r-0 relative group/day transition-colors"
            :class="isDark ? 'border-slate-800 hover:bg-slate-800/35' : 'border-slate-200 hover:bg-slate-50/40'"
            @dragover.prevent="onDragOverColumn($event, day.YYYY_MM_DD)"
            @drop.stop="onDropDayColumn($event, day.YYYY_MM_DD)"
          >
            <div
              class="absolute inset-0 z-0 pointer-events-auto"
              @contextmenu.prevent.stop="$emit('rotate-view')"
              @click.self="(e) => onEmptySlotClick(day.YYYY_MM_DD, cal.GRID_START_HOUR + (e.offsetY / 120))"
              @dragover.prevent="onDragOverColumn($event, day.YYYY_MM_DD)"
              @drop.stop="onDropDayColumn($event, day.YYYY_MM_DD)"
              @dragleave="onDragLeaveColumn"
            ></div>

            <!-- TŁO DLA NIEOBECNOŚCI -->
            <div
              v-if="cal.absencesByDate.value[day.YYYY_MM_DD] && cal.absencesByDate.value[day.YYYY_MM_DD].length"
              class="absence-background"
              :style="absenceStripeStyle"
            >
              <div class="absence-sticky-container">
                <div
                  v-for="abs in cal.absencesByDate.value[day.YYYY_MM_DD]"
                  :key="'abs_' + abs.id"
                  class="absence-label shadow-sm"
                  :class="[
                    isDark ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-slate-300',
                    abs.extendedProps.isAbsenceMasked ? 'cursor-default' : 'cursor-pointer'
                  ]"
                  @click.stop="openEditEventModal(abs)"
                  :title="abs.extendedProps.isAbsenceMasked ? 'Nieobecność' : 'Kliknij, aby edytować nieobecność'"
                >
                  <div class="flex flex-col min-w-0">
                    <span class="text-[9px] font-black uppercase tracking-widest text-slate-400 leading-none mb-0.5">
                      {{ abs.extendedProps.event_subtype || 'Nieobecność' }}
                    </span>
                    <span class="text-[10px] font-bold leading-none truncate" :style="{ color: abs.extendedProps.techColor }">
                      {{ abs.extendedProps.technicianName }}
                    </span>
                  </div>
                  <button
                    v-if="!abs.extendedProps.isAbsenceMasked && isOwnScheduleEvent(abs)"
                    @click.stop="$emit('confirm-delete-event', abs.id)"
                    class="text-slate-400 hover:text-red-500 p-1 rounded transition-colors ml-1 border border-transparent hover:border-red-400/40 cursor-pointer"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  </button>
                </div>
              </div>
            </div>

            <div
              v-for="hour in cal.calendarHours"
              :key="'bg' + hour"
              class="h-[120px] border-b w-full relative pointer-events-none z-0"
              :class="isDark ? 'border-slate-800/75' : 'border-slate-100/80'"
            >
              <div class="absolute inset-x-0 top-[60px] border-t border-dashed" :class="isDark ? 'border-slate-800/60' : 'border-slate-100'"></div>
            </div>

            <div
              v-if="dragHoverSlot.active && dragHoverSlot.dateStr === day.YYYY_MM_DD"
              class="absolute left-1 right-1 rounded-lg border-2 border-dashed border-[var(--acc)] bg-[var(--acc-soft)] z-[200] pointer-events-none transition-all duration-75 flex items-center justify-center shadow-inner"
              :style="`top: ${dragHoverSlot.top}px; height: ${dragHoverSlot.height}px;`"
            >
              <span
                class="text-[var(--acc)] font-black text-[10px] uppercase tracking-widest px-3 py-1 rounded shadow-sm"
                :class="isDark ? 'bg-slate-900/95' : 'bg-white/95'"
              >
                {{ dragHoverSlot.text }}
              </span>
            </div>

            <div
              v-for="ev in cal.eventsByDate.value[day.YYYY_MM_DD] || []"
              :key="ev.id"
              :draggable="!ev.extendedProps.isAbsenceMasked && isOwnScheduleEvent(ev)"
              @dragstart="onDragStartEvent($event, ev)"
              @dragend="onGlobalDragEnd"
              class="absolute rounded-lg pt-1.5 px-2 pb-2 border text-xs cursor-pointer transition-all duration-200 flex flex-col group/card origin-top-left"
              :class="[
                ev.extendedProps.event_type === 'absence'
                  ? (isDark ? 'bg-red-950/90 border-red-800 text-red-200 opacity-95' : 'bg-red-50 border-red-200 text-red-800 opacity-90')
                  : ev.extendedProps.event_type === 'task'
                    ? (isDark ? 'bg-slate-800 border-[var(--acc-border)] text-slate-100 shadow-md' : 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-slate-800 shadow-sm')
                    : (isDark ? 'bg-slate-800 border-slate-700 text-slate-100 shadow-md' : 'bg-white border-slate-200 text-slate-800 shadow-sm'),
                isDragging && dragPayload?.data?.id === ev.id ? 'opacity-40' : 'hover:!z-[1000] hover:scale-[1.02] hover:shadow-2xl'
              ]"
              :style="ev.computedStyle"
              @contextmenu.stop
              @click.stop="openEditEventModal(ev)"
              :title="isOwnScheduleEvent(ev) ? 'Kliknij, aby edytować wizytę' : 'Kliknij, aby podejrzeć wizytę'"
            >
              <div
                class="flex justify-between items-start mb-1 border-b pb-1 shrink-0 gap-1"
                :class="isDark ? 'border-slate-700/70' : 'border-slate-900/5'"
              >
                <span class="font-black text-[9px] uppercase tracking-wider truncate" :style="{ color: ev.extendedProps.techColor }">
                  {{ ev.extendedProps.technicianName }}
                </span>
                <div v-if="isOwnScheduleEvent(ev)" class="flex items-center gap-0.5 shrink-0 z-50 -mt-0.5 -mr-0.5">
                  <button
                    v-if="ev.extendedProps.event_type !== 'absence'"
                    type="button"
                    @click.stop="duplicateEventToNextDay(ev)"
                    class="opacity-0 group-hover/card:opacity-100 text-slate-400 hover:text-sky-500 p-0.5 rounded pointer-events-auto transition-all cursor-pointer"
                    title="Duplikuj wizytę na następny dzień (+1d)"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>
                  <button
                    type="button"
                    @click.stop="$emit('confirm-delete-event', ev.id)"
                    class="text-slate-400 hover:text-red-500 p-0.5 rounded pointer-events-auto transition-colors cursor-pointer"
                    title="Usuń wizytę"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                  </button>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-1 mb-1 shrink-0 pointer-events-none">
                <template v-if="ev.extendedProps.event_type === 'service'">
                  <button
                    v-if="ev.extendedProps.ticketCode"
                    type="button"
                    @click.stop="jumpToTicketFromMatrix(ev)"
                    class="pointer-events-auto cursor-pointer font-black font-mono text-[9px] truncate px-1.5 py-0.5 rounded border shadow-2xs transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] text-slate-200 border-slate-700' : 'bg-white text-slate-600 border-slate-200'"
                    :title="`Przejdź do zlecenia #${ev.extendedProps.ticketCode} w Centrum Zgłoszeń`"
                  >
                    {{ ev.extendedProps.ticketCode }} ↗
                  </button>
                  <span v-if="ev.extendedProps.qpCode" class="font-black font-mono text-[9px] truncate bg-[var(--acc-soft)] px-1.5 py-0.5 rounded text-[var(--acc)] border border-[var(--acc-border)]">
                    {{ ev.extendedProps.qpCode }}
                  </span>
                  <span
                    v-if="getEventVisitBadge(ev)"
                    class="font-black text-[9px] truncate px-1.5 py-0.5 rounded border"
                    :class="isDark ? 'bg-violet-500/20 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'"
                  >
                    {{ getEventVisitBadge(ev) }}
                  </span>
                </template>
                <template v-else>
                  <span
                    class="font-black text-[9px] uppercase tracking-widest truncate px-1.5 py-0.5 rounded border"
                    :class="ev.extendedProps.event_type === 'absence'
                      ? (isDark ? 'bg-red-500/20 text-red-300 border-red-500/40' : 'bg-white text-red-600 border-red-200')
                      : 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'"
                  >
                    {{ ev.extendedProps.event_subtype }}
                  </span>
                  <span
                    v-if="ev.extendedProps.all_day"
                    class="font-black text-[8px] uppercase tracking-widest truncate px-1.5 py-0.5 rounded border"
                    :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-700' : 'bg-white/60 text-slate-500 border-slate-200'"
                  >
                    CAŁY DZIEŃ
                  </span>
                </template>
              </div>

              <!-- WIDOK TYGODNIA -->
              <template v-if="store.currentView === 'week'">
                <div class="font-bold text-[11px] break-words leading-tight w-full shrink-0 pointer-events-none" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ ev.title }}
                </div>

                <div
                  v-if="hasAbsenceConflict(ev, day.YYYY_MM_DD)"
                  class="mt-1.5 flex-1 relative flex items-center justify-center rounded border overflow-hidden pointer-events-auto"
                  :class="isDark ? 'bg-red-950/80 border-red-800' : 'bg-red-50/90 border-red-200/60'"
                >
                  <svg class="w-7 h-7 text-red-500 animate-pulse group-hover/card:opacity-0 transition-opacity duration-300 absolute" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  <p class="text-[10px] leading-snug line-clamp-3 opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 relative z-10 p-1.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ ev.extendedProps.description }}
                  </p>
                </div>
                <p v-else class="text-[10px] leading-snug line-clamp-3 overflow-hidden pointer-events-none mt-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  {{ ev.extendedProps.description }}
                </p>
              </template>

              <!-- WIDOK DNIA -->
              <template v-else>
                <div class="flex items-start justify-between w-full gap-2 shrink-0 pointer-events-none mb-1.5">
                  <div class="font-bold text-[11px] break-words leading-tight flex-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ ev.title }}
                  </div>
                  <span
                    class="text-[9px] font-black uppercase tracking-widest border px-1.5 py-0.5 rounded shrink-0"
                    :class="isDark ? 'text-sky-300 bg-sky-500/15 border-sky-500/30' : 'text-blue-600 bg-blue-50 border-blue-100'"
                  >
                    {{ ev.extendedProps.category || 'Zgłoszenie' }}
                  </span>
                </div>

                <div
                  v-if="hasAbsenceConflict(ev, day.YYYY_MM_DD)"
                  class="mt-1 flex-1 relative flex items-center justify-center rounded border overflow-hidden pointer-events-auto"
                  :class="isDark ? 'bg-red-950/80 border-red-800' : 'bg-red-50/90 border-red-200/60'"
                >
                  <svg class="w-8 h-8 text-red-500 animate-pulse group-hover/card:opacity-0 transition-opacity duration-300 absolute" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                  <p class="text-[10px] leading-relaxed opacity-0 group-hover/card:opacity-100 transition-opacity duration-300 relative z-10 p-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ ev.extendedProps.description }}
                  </p>
                </div>
                <p v-else class="text-[10px] leading-relaxed flex-1 overflow-hidden pointer-events-none mt-1" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  {{ ev.extendedProps.description }}
                </p>
              </template>

              <div
                v-if="!ev.extendedProps.all_day && ev.extendedProps.event_type !== 'absence'"
                class="mt-auto pt-1.5 flex justify-between items-center shrink-0 pointer-events-none w-full gap-2 border-t"
                :class="isDark ? 'border-slate-700/70' : 'border-slate-100/80'"
              >
                <span
                  class="text-[9px] font-black font-mono border px-1.5 py-0.5 rounded shadow-2xs"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                >
                  {{ formatEventTimeRange(ev) }}
                </span>
                <span v-if="ev.extendedProps.t_status" class="text-[8px] font-black uppercase tracking-widest text-slate-400 truncate text-right">
                  {{ ev.extendedProps.t_status }}
                </span>
              </div>

              <div
                v-if="ev.extendedProps.event_type !== 'absence' && !ev.extendedProps.all_day && isOwnScheduleEvent(ev)"
                class="absolute bottom-0 left-0 right-0 h-3 bg-gradient-to-t from-slate-400/30 to-transparent cursor-ns-resize opacity-0 group-hover/card:opacity-100 transition-opacity z-[100]"
                @mousedown.stop="cal.startResize($event, ev)"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- MODAL DO TWORZENIA / EDYCJI EVENTÓW -->
      <Teleport to="body">
        <ScheduleFormModal
          :show="showEventModal" :initialData="editingEventData"
          @close="showEventModal = false" @save="saveManualEvent"
        />
      </Teleport>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch, onMounted, onUnmounted } from 'vue'
import { useScheduleStore, SCHEDULE_UI_KEY, canViewTechAbsenceDetails } from '../../stores/useScheduleStore'
import { useCalendar } from '../../composables/useCalendar'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import ScheduleFormModal from '../../modals/ScheduleFormModal.vue'

const props = defineProps({
  filteredTickets: Array,
  totalBacklogCount: Number,
  isMatrixLayout: { type: Boolean, default: false },
  matrixShowWeekend: { type: Boolean, default: false }
})

const emit = defineEmits(['confirm-delete-event', 'rotate-view', 'quick-search-qp', 'jump-to-ticket', 'notify'])

const store = useScheduleStore()
const cal = useCalendar()
const {
  isDark,
  isTechnician,
  myTechId,
  myTechName,
  isMyTechRecord,
  accentCssVars
} = useModalIntelligence()

const isOwnScheduleEvent = (ev) => {
  if (!ev) return false
  if (!isTechnician.value) return true
  return (
    isMyTechRecord(ev.technician_id) ||
    isMyTechRecord(ev.extendedProps?.technicianId) ||
    isMyTechRecord(ev.extendedProps?.technicianName)
  )
}

const canAssignToTechRow = (tech) => {
  if (!tech || tech.isUnassigned) return false
  if (!isTechnician.value) return true
  return isMyTechRecord(tech)
}

const resolveOwnCalendarTechId = () => {
  const own = (store.techList || []).find(t => isMyTechRecord(t))
  return own?.id || myTechId.value || myTechName.value || ''
}

// Responsywne zwijanie Backlogu (< 1024px) oraz mobilne karty Kalendarza (< 768px)
const isBelowLg = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)
const isBelowMd = ref(typeof window !== 'undefined' ? window.innerWidth < 768 : false)
const isMobileBacklogOpen = ref(typeof window !== 'undefined' ? window.innerWidth >= 1024 : true)
const activeDotFallback = '#58b347'

const toLocalIsoDay = (d) => {
  const dt = d instanceof Date && !isNaN(d.getTime()) ? d : new Date()
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

const mobileSelectedMonthDay = ref(toLocalIsoDay(new Date()))
const mobileMatrixDayIso = ref(toLocalIsoDay(new Date()))

const handleResize = () => {
  const w = window.innerWidth
  const below = w < 1024
  if (below && !isBelowLg.value) {
    isMobileBacklogOpen.value = false
  } else if (!below) {
    isMobileBacklogOpen.value = true
  }
  isBelowLg.value = below
  isBelowMd.value = w < 768
}

const toggleMobileBacklog = () => {
  if (isBelowLg.value) isMobileBacklogOpen.value = !isMobileBacklogOpen.value
}

const handleListMobileBack = (e) => {
  if (showEventModal.value) return
  if (isBelowLg.value && isMobileBacklogOpen.value) {
    e.preventDefault()
    isMobileBacklogOpen.value = false
  }
}

onMounted(() => {
  window.addEventListener('resize', handleResize)
  window.addEventListener('ekoen:mobile-back', handleListMobileBack)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('ekoen:mobile-back', handleListMobileBack)
})

const absenceStripeStyle = computed(() =>
  isDark.value
    ? 'background-image: repeating-linear-gradient(45deg, rgba(15,23,42,0.55), rgba(15,23,42,0.55) 12px, rgba(30,41,59,0.75) 12px, rgba(30,41,59,0.75) 24px);'
    : 'background-image: repeating-linear-gradient(45deg, #f8fafc, #f8fafc 12px, #f1f5f9 12px, #f1f5f9 24px);'
)

const getBacklogCardZebraClass = (ticket, bIdx) => {
  if (ticket.is_repeat_visit) {
    return isDark.value
      ? 'bg-slate-900 border-violet-500/45 ring-1 ring-violet-500/20'
      : 'bg-white border-violet-200 ring-1 ring-violet-100'
  }
  if (isDark.value) {
    return bIdx % 2 === 0
      ? 'bg-slate-900 border-slate-800 hover:border-slate-700'
      : 'bg-slate-800 border-slate-700 hover:border-slate-500'
  }
  return bIdx % 2 === 0
    ? 'bg-white border-slate-200 hover:border-slate-300'
    : 'bg-slate-200/65 border-slate-300/90 hover:border-slate-400'
}

// --- FILTR PONOWNYCH WIZYT W BACKLOGU ---
const showOnlyRepeatVisits = ref(false)
const repeatBacklogCount = computed(() => (props.filteredTickets || []).filter(t => t.is_repeat_visit).length)
const displayedBacklogTickets = computed(() => {
  const list = props.filteredTickets || []
  return showOnlyRepeatVisits.value ? list.filter(t => t.is_repeat_visit) : list
})

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']
const toRomanVisit = (num) => ROMAN_NUMERALS[num - 1] || String(num)

const parseSafeDate = (raw) => {
  if (!raw) return null
  const str = String(raw).trim()
  const d = new Date(str.replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T'))
  if (!isNaN(d.getTime())) return d
  const pl = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/)
  if (pl) return new Date(Number(pl[3]), Number(pl[2]) - 1, Number(pl[1]))
  return null
}

const formatEventTimeRange = (ev) => {
  const s = parseSafeDate(ev?.start_time)
  if (!s) return ''
  const pad = n => String(n).padStart(2, '0')
  const startTxt = `${s.getHours()}:${pad(s.getMinutes())}`
  const e = parseSafeDate(ev?.end_time)
  if (!e) return startTxt
  return `${startTxt} - ${e.getHours()}:${pad(e.getMinutes())}`
}

const eventVisitBadgeMap = computed(() => {
  const aliasMap = new Map()
  ;(store.tickets || []).forEach(t => {
    const canonical = String(t.t_id || t.t_code || '').toLowerCase().trim()
    if (!canonical) return
    if (t.t_id) aliasMap.set(String(t.t_id).toLowerCase().trim(), canonical)
    if (t.t_code) aliasMap.set(String(t.t_code).toLowerCase().trim(), canonical)
  })

  const groups = new Map()
  ;(store.events || []).forEach(ev => {
    const evType = ev.event_type || ev.extendedProps?.event_type
    if (evType === 'absence') return
    const rawTid = String(ev.ticket_id || '').toLowerCase().trim()
    if (!rawTid || rawTid === 'null' || rawTid === 'undefined') return
    const canonical = aliasMap.get(rawTid) || rawTid
    if (!groups.has(canonical)) groups.set(canonical, [])
    groups.get(canonical).push(ev)
  })

  const badgeById = new Map()
  groups.forEach(list => {
    if (list.length < 2) return
    const sorted = [...list].sort((a, b) => (parseSafeDate(a.start_time)?.getTime() || 0) - (parseSafeDate(b.start_time)?.getTime() || 0))
    sorted.forEach((ev, idx) => {
      badgeById.set(String(ev.id), `WIZYTA ${toRomanVisit(idx + 1)}`)
    })
  })
  return badgeById
})

const getEventVisitBadge = (ev) => {
  if (!ev || !ev.id) return ''
  return eventVisitBadgeMap.value.get(String(ev.id)) || ''
}

const formatPastVisitShort = (rawDate) => {
  const d = parseSafeDate(rawDate)
  if (!d) return '-'
  return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })
}

const getPastVisitTechName = (ev) => {
  if (ev?.extendedProps?.technicianName && ev.extendedProps.technicianName !== 'BRAK') {
    return ev.extendedProps.technicianName
  }
  const tech = (store.techList || []).find(t => t.id === ev?.technician_id || t.name === ev?.technician_id)
  return tech ? tech.name : (ev?.technician_id || 'Brak technika')
}

const formatAllPastVisitsTooltip = (pastVisits) => {
  if (!Array.isArray(pastVisits) || pastVisits.length === 0) return ''
  const lines = pastVisits.map((ev, idx) => {
    const visitNo = pastVisits.length - idx
    const d = parseSafeDate(ev.start_time)
    const dStr = d ? d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '-'
    return `Wizyta ${toRomanVisit(visitNo)}: ${dStr} — ${getPastVisitTechName(ev)}`
  })
  return `Historia odbytych wizyt (kliknij, aby przejść do ostatniej):\n${lines.join('\n')}`
}

const hasAbsenceConflict = (ev, dateStr) => {
  if (ev.extendedProps.event_type === 'absence') return false
  const absences = cal.absencesByDate.value[dateStr] || []
  return absences.some(a => a.extendedProps.technicianName === ev.extendedProps.technicianName)
}

const dayViewScrollContainer = ref(null)

const focusToday = () => {
  nextTick(() => {
    if (!dayViewScrollContainer.value) return
    if (store.currentView === 'day') {
      const now = new Date()
      const exactHour = now.getHours() + (now.getMinutes() / 60)
      const targetTop = Math.max(0, ((exactHour - cal.GRID_START_HOUR) * 120) - 120)
      dayViewScrollContainer.value.scrollTo({ top: targetTop, behavior: 'smooth' })
    } else if (store.currentView === 'week') {
      dayViewScrollContainer.value.scrollTo({ top: 0, behavior: 'smooth' })
    }
  })
}

let scrollTimeout = null
const onHeaderScroll = (e) => {
  if (Math.abs(e.deltaY) < 10) return
  if (scrollTimeout) return
  scrollTimeout = setTimeout(() => { scrollTimeout = null }, 150)
  if (e.deltaY > 0) cal.navigateCalendar(1)
  else cal.navigateCalendar(-1)
}

const parseDateForNav = (input) => {
  if (!input) return null
  if (input instanceof Date) return isNaN(input.getTime()) ? null : input
  const raw = input?.date || input?.YYYY_MM_DD || input
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw
  return parseSafeDate(raw)
}

const goToDay = (dateObj) => {
  const parsed = parseDateForNav(dateObj)
  if (!parsed) return
  cal.currentDate.value = new Date(parsed)
  store.currentView = 'day'
  focusToday()
}

const jumpToDate = (dateInput, viewMode = 'day') => {
  const parsed = parseDateForNav(dateInput)
  if (!parsed) return
  cal.currentDate.value = new Date(parsed)
  if (viewMode && !props.isMatrixLayout) store.currentView = viewMode
  focusToday()
}

const focusedTechObj = computed(() => {
  if (!store.selectedTechId || store.selectedTechId === 'ALL') return null
  return (store.techList || []).find(t =>
    String(t.id) === String(store.selectedTechId) ||
    String(t.name || '').toLowerCase() === String(store.selectedTechId).toLowerCase()
  ) || null
})

const resetToFleet = () => {
  if (typeof store.clearTechShortcutFocus === 'function') {
    store.clearTechShortcutFocus()
  } else {
    store.selectedTechId = 'ALL'
  }
  window.dispatchEvent(new CustomEvent('ekoen:clear-tech-shortcut'))
}

const toggleMatrixTechFocus = (tech) => {
  if (!tech || tech.isUnassigned) return
  const res = store.toggleTechShortcutFocus(tech)
  if (!res.active) {
    window.dispatchEvent(new CustomEvent('ekoen:clear-tech-shortcut'))
  }
}

const getRegularDayEvents = (dateIso) =>
  (cal.eventsByDate.value[dateIso] || []).filter(ev => ev.extendedProps?.event_type !== 'absence')

const formatMobileDayHeading = (dateIso) => {
  const d = parseSafeDate(dateIso)
  if (!d) return dateIso
  return d.toLocaleDateString('pl-PL', { weekday: 'long', day: '2-digit', month: 'long' })
}

const jumpToBacklogTicket = (ticket) => {
  if (!ticket) return
  const code = String(ticket.t_code || ticket.ticket_code || ticket.t_id || '').trim()
  const qp = String(ticket.t_qp || '').trim()
  if (!code && !qp) return
  emit('jump-to-ticket', {
    ticketCode: code,
    qp,
    sourceBrand: /^(EKO-|EE_|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(code) ? 'EKOEN' : 'EEP',
    startDate: cal.currentDate.value ? cal.currentDate.value.toISOString() : ''
  })
}

const openScheduleModalFromBacklog = (ticket) => {
  if (!ticket) return
  const todayIso = toLocalIsoDay(new Date())
  const viewedIso = toLocalIsoDay(cal.currentDate.value)
  const targetDayIso = viewedIso >= todayIso ? viewedIso : todayIso

  let targetTechId = ''
  if (isTechnician.value) {
    targetTechId = resolveOwnCalendarTechId()
  } else if (store.selectedTechId && store.selectedTechId !== 'ALL') {
    targetTechId = store.selectedTechId
  } else {
    const candTech = ticket.actualTechId || ticket.technician_id || ticket.past_visits?.[0]?.technician_id || ''
    const matched = (store.techList || []).find(t =>
      String(t.id) === String(candTech) || String(t.name || '').toLowerCase() === String(candTech).toLowerCase()
    )
    targetTechId = matched ? matched.id : ''
  }

  const slot = targetTechId
    ? cal.findNextAvailableSlot(targetTechId, targetDayIso, null, 8, 2)
    : {
        start: cal.formatISO(new Date(`${targetDayIso}T08:00:00`)),
        end: cal.formatISO(new Date(`${targetDayIso}T10:00:00`))
      }

  const catLow = String(ticket.t_category || '').toLowerCase()
  let subtype = 'Awaria'
  if (catLow.includes('przegl')) subtype = 'Przegląd'
  else if (catLow.includes('modern') || catLow.includes('rework')) subtype = 'Modernizacja'
  else if (catLow.includes('uruchom')) subtype = 'Uruchomienie'
  else if (catLow.includes('diagn')) subtype = 'Diagnostyka'

  editingEventData.value = {
    id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ticket_id: ticket.ticket_code || ticket.t_code || ticket.t_id || '',
    technician_id: targetTechId,
    title: buildBacklogDropTitle(ticket),
    description: [
      ticket.t_address && ticket.t_address !== 'Brak lokalizacji' ? ticket.t_address : '',
      ticket.t_desc || ''
    ].filter(Boolean).join('\n'),
    start_time: slot.start,
    end_time: slot.end,
    event_type: 'service',
    event_subtype: subtype
  }
  showEventModal.value = true
}

watch(() => cal.currentDate.value, (nextDate) => {
  const iso = toLocalIsoDay(nextDate)
  mobileSelectedMonthDay.value = iso
})

const buildCleanCloudEvent = (ev, overrides = {}) => {
  const rawOrig = (store.events || []).find(x => String(x.id) === String(ev.id)) || ev
  const merged = { ...rawOrig, ...overrides }
  delete merged.extendedProps
  delete merged.computedStyle
  return merged
}

// =========================================================
// LOGIKA WIDOKU MATRYCOWEGO (Technicy × Dni)
// =========================================================
const loadInitialExtraRows = () => {
  try {
    const s = JSON.parse(localStorage.getItem(SCHEDULE_UI_KEY)) || {}
    return s.extra_rows_by_tech || {}
  } catch (_) { return {} }
}
const extraRowsByTech = ref(loadInitialExtraRows())
const matrixDragHover = ref({ active: false, techId: '', dateStr: '', blocked: false })

const showSavedBadge = ref(false)
let savedBadgeTimer = null

const matrixDaysArray = computed(() => {
  const all = cal.activeDaysArray.value || []
  return props.matrixShowWeekend ? all : all.slice(0, 5)
})

watch(matrixDaysArray, (days) => {
  if (!Array.isArray(days) || days.length === 0) return
  if (!days.some(d => d.YYYY_MM_DD === mobileMatrixDayIso.value)) {
    const todayHit = days.find(d => d.isToday)
    mobileMatrixDayIso.value = todayHit ? todayHit.YYYY_MM_DD : days[0].YYYY_MM_DD
  }
}, { immediate: true })

const doesEventBelongToTech = (ev, tech) => {
  if (!ev || !tech) return false
  const evTechId = String(ev.technician_id || ev.extendedProps?.technicianId || '').trim().toLowerCase()
  const evTechName = String(ev.extendedProps?.technicianName || '').trim().toLowerCase()
  const tId = String(tech.id || '').trim().toLowerCase()
  const tName = String(tech.name || '').trim().toLowerCase()
  return (tId && evTechId === tId) || (tName && (evTechId === tName || evTechName === tName))
}

const matrixRealTechList = computed(() => {
  const base = (store.techList || []).map(t => ({
    id: t.id,
    name: t.name,
    color: t.zone_color || t.color || '#cbd5e1',
    isUnassigned: false
  }))
  if (store.selectedTechId && store.selectedTechId !== 'ALL') {
    return base.filter(t => t.id === store.selectedTechId || t.name === store.selectedTechId)
  }
  return base
})

const matrixRealTechCount = computed(() => matrixRealTechList.value.length)

const matrixTechRows = computed(() => {
  const rows = [...matrixRealTechList.value]
  if (store.selectedTechId === 'ALL') {
    const hasUnassignedInWeek = (cal.activeDaysArray.value || []).some(d => {
      const dayEvs = cal.eventsByDate.value[d.YYYY_MM_DD] || []
      return dayEvs.some(ev => !rows.some(t => doesEventBelongToTech(ev, t)))
    })
    if (hasUnassignedInWeek) {
      rows.push({ id: '__UNASSIGNED__', name: 'Nieprzypisane', color: '#94a3b8', isUnassigned: true })
    }
  }
  return rows
})

const computeCardMetaOnce = (ev, dark = false) => {
  const propsExt = ev.extendedProps || {}
  const evType = propsExt.event_type || ev.event_type || 'service'
  const qp = propsExt.qpCode || ''
  const ticketCode = propsExt.ticketCode || ''
  const timeLabel = (!propsExt.all_day && evType !== 'absence') ? formatEventTimeRange(ev) : ''

  let cleanTitle = String(ev.title || '').trim()
  const axonMatch = cleanTitle.match(/^\d+_QP-\d+_[A-Z]{2}_(.+)$/i)
  if (axonMatch && axonMatch[1]) {
    cleanTitle = axonMatch[1].replace(/_+/g, ' • ').trim()
  }

  if (evType === 'absence') {
    const subTxt = propsExt.event_subtype || 'Nieobecność'
    return {
      badge: subTxt.toUpperCase(),
      subHeader: '',
      cleanTitle: propsExt.isAbsenceMasked ? 'Nieobecność' : (cleanTitle || subTxt),
      timeLabel: '',
      qp: '',
      cardClass: dark ? 'bg-rose-950/80 border-rose-700/80 text-rose-100' : 'bg-rose-50/95 border-rose-300 text-rose-900',
      headerTextClass: dark ? 'text-rose-300' : 'text-rose-700'
    }
  }

  const cleanTicketCode = String(ticketCode || '').replace(/^#/, '').trim()
  const isEkoenCodePattern = /^(EKO-|EE_|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(cleanTicketCode)
  const isEkoen = propsExt.sourceBrand === 'EKOEN' || isEkoenCodePattern
  const jumpLabel = cleanTicketCode
    ? (isEkoenCodePattern ? cleanTicketCode : `Zlec. #${cleanTicketCode}`)
    : qp
  const jumpTitle = cleanTicketCode
    ? `Przejdź do zlecenia #${cleanTicketCode} w Centrum Zgłoszeń`
    : (qp ? `Pokaż zgłoszenia stacji ${qp} w Centrum Zgłoszeń` : '')

  if (evType === 'task') {
    return {
      badge: (propsExt.event_subtype || 'ZADANIE').toUpperCase(),
      subHeader: '',
      cleanTitle: cleanTitle || propsExt.description || 'Zadanie operacyjne',
      timeLabel,
      qp,
      ticketCode: cleanTicketCode,
      sourceBrand: isEkoen ? 'EKOEN' : 'EEP',
      jumpLabel,
      jumpTitle,
      cardClass: dark ? 'bg-amber-950/75 border-amber-700/75 text-amber-100' : 'bg-amber-50/95 border-amber-300 text-amber-950',
      headerTextClass: dark ? 'text-amber-300' : 'text-amber-800'
    }
  }

  let subHeader = ''
  if (qp && cleanTicketCode) subHeader = `${qp} (Zlec. ${cleanTicketCode})`
  else if (qp) subHeader = qp
  else if (cleanTicketCode) subHeader = `Zlec. ${cleanTicketCode}`

  return {
    badge: isEkoen ? 'EKOEN' : 'EEP',
    subHeader,
    cleanTitle: cleanTitle || propsExt.t_address || 'Wizyta serwisowa',
    timeLabel,
    qp,
    ticketCode: cleanTicketCode,
    sourceBrand: isEkoen ? 'EKOEN' : 'EEP',
    jumpLabel,
    jumpTitle,
    cardClass: isEkoen
      ? (dark ? 'bg-cyan-950/75 border-cyan-700/75 text-cyan-100' : 'bg-cyan-50/95 border-cyan-300 text-cyan-950')
      : (dark ? 'bg-purple-950/70 border-purple-700/75 text-purple-100' : 'bg-[#f5f0ff] border-purple-300 text-purple-950'),
    headerTextClass: isEkoen
      ? (dark ? 'text-cyan-300' : 'text-cyan-800')
      : (dark ? 'text-purple-300' : 'text-purple-800')
  }
}

const jumpToTicketFromMatrix = (ev) => {
  const meta = getMatrixCardMeta(ev)
  if (!meta.ticketCode && !meta.qp) return
  emit('jump-to-ticket', {
    ticketCode: meta.ticketCode || '',
    qp: meta.qp || '',
    sourceBrand: meta.sourceBrand || '',
    eventId: ev.id,
    startDate: ev.start_time || ''
  })
}

const matrixPreparedCache = computed(() => {
  const dark = isDark.value
  const cellEvents = new Map()
  const emptySlots = new Map()
  const weekCounts = new Map()
  const cardMetas = new Map()
  const allWeekDays = cal.activeDaysArray.value || []
  const visDays = matrixDaysArray.value
  const realTechs = matrixRealTechList.value

  matrixTechRows.value.forEach(tech => {
    let wCount = 0
    allWeekDays.forEach(d => {
      const dateStr = d.YYYY_MM_DD
      let evList = []
      if (tech.isUnassigned) {
        evList = (cal.eventsByDate.value[dateStr] || []).filter(ev => !realTechs.some(t => doesEventBelongToTech(ev, t)))
      } else {
        const regular = (cal.eventsByDate.value[dateStr] || []).filter(ev => ev.extendedProps?.event_type !== 'absence' && doesEventBelongToTech(ev, tech))
        const absences = (cal.absencesByDate.value[dateStr] || []).filter(abs => doesEventBelongToTech(abs, tech))
        evList = [...absences, ...regular]
      }
      evList.forEach(e => {
        if (e.extendedProps?.event_type !== 'absence') wCount++
        if (!cardMetas.has(e.id)) cardMetas.set(e.id, computeCardMetaOnce(e, dark))
      })
      cellEvents.set(`${tech.id}_${dateStr}`, evList)
    })
    weekCounts.set(tech.id, wCount)

    if (!tech.isUnassigned) {
      const maxInVisDays = visDays.reduce((m, d) => Math.max(m, (cellEvents.get(`${tech.id}_${d.YYYY_MM_DD}`) || []).length), 0)
      const targetRows = Math.max(2, maxInVisDays) + (extraRowsByTech.value[tech.id] || 0)
      visDays.forEach(d => {
        const curLen = (cellEvents.get(`${tech.id}_${d.YYYY_MM_DD}`) || []).length
        emptySlots.set(`${tech.id}_${d.YYYY_MM_DD}`, Math.max(0, targetRows - curLen))
      })
    }
  })

  return { cellEvents, emptySlots, weekCounts, cardMetas }
})

const getMatrixCellEvents = (tech, dateStr) =>
  matrixPreparedCache.value.cellEvents.get(`${tech.id}_${dateStr}`) || []

const getMatrixTechWeekCount = (tech) =>
  matrixPreparedCache.value.weekCounts.get(tech.id) || 0

const getEmptyMatrixSlotCount = (tech, dateStr) =>
  tech.isUnassigned ? 0 : (matrixPreparedCache.value.emptySlots.get(`${tech.id}_${dateStr}`) || 0)

const getMatrixCardMeta = (ev) =>
  matrixPreparedCache.value.cardMetas.get(ev.id) || computeCardMetaOnce(ev, isDark.value)

const addExtraRowForTech = (techId) => {
  if (isTechnician.value && !isMyTechRecord(techId)) return
  extraRowsByTech.value = {
    ...extraRowsByTech.value,
    [techId]: (extraRowsByTech.value[techId] || 0) + 1
  }
  store.saveTabsConfiguration({ extra_rows_by_tech: extraRowsByTech.value })
}

const removeExtraRowForTech = (techId) => {
  if (isTechnician.value && !isMyTechRecord(techId)) return
  const cur = extraRowsByTech.value[techId] || 0
  if (cur <= 0) return
  extraRowsByTech.value = {
    ...extraRowsByTech.value,
    [techId]: cur - 1
  }
  store.saveTabsConfiguration({ extra_rows_by_tech: extraRowsByTech.value })
}

const checkTechHasAbsenceOnDate = (tech, dateStr) =>
  (cal.absencesByDate.value[dateStr] || []).some(abs => doesEventBelongToTech(abs, tech))

const moveMatrixEventDay = (ev, dir) => {
  if (!isOwnScheduleEvent(ev)) return
  const s = parseSafeDate(ev.start_time)
  if (!s) return
  let delta = dir
  if (!props.matrixShowWeekend) {
    if (dir === 1 && s.getDay() === 5) delta = 3
    if (dir === -1 && s.getDay() === 1) delta = -3
  }

  const nextStartObj = new Date(s)
  nextStartObj.setDate(nextStartObj.getDate() + delta)
  const pad = n => String(n).padStart(2, '0')
  const targetDateStr = `${nextStartObj.getFullYear()}-${pad(nextStartObj.getMonth() + 1)}-${pad(nextStartObj.getDate())}`

  const techObj = (store.techList || []).find(t => doesEventBelongToTech(ev, t))
  if (techObj && checkTechHasAbsenceOnDate(techObj, targetDateStr)) {
    emit('notify', `Pracownik ${techObj.name} ma w dniu ${targetDateStr} wpisaną nieobecność.`)
    return
  }

  const nextStart = shiftIsoDateTimeByDays(ev.start_time, delta)
  const nextEnd = ev.end_time ? shiftIsoDateTimeByDays(ev.end_time, delta) : nextStart

  store.saveEventToCloud(buildCleanCloudEvent(ev, { start_time: nextStart, end_time: nextEnd }))
}

const moveMatrixEventTech = (ev, currentIdx, dir, dateStr) => {
  if (isTechnician.value || !isOwnScheduleEvent(ev)) return
  const targetTech = matrixRealTechList.value[currentIdx + dir]
  if (!targetTech) return
  if (checkTechHasAbsenceOnDate(targetTech, dateStr)) {
    emit('notify', `Pracownik ${targetTech.name} ma w tym dniu wpisaną nieobecność.`)
    return
  }
  store.saveEventToCloud(buildCleanCloudEvent(ev, { technician_id: targetTech.id }))
}

const duplicateMatrixEventNextDay = (ev) => {
  if (!isOwnScheduleEvent(ev)) return
  const s = parseSafeDate(ev.start_time)
  let delta = 1
  if (s && !props.matrixShowWeekend && s.getDay() === 5) delta = 3
  duplicateEventByDays(ev, delta)
}

const openMatrixSlotModal = (tech, dateStr) => {
  if (!canAssignToTechRow(tech)) {
    emit('notify', 'Możesz dodawać wydarzenia wyłącznie we własnym wierszu grafiku.')
    return
  }
  if (checkTechHasAbsenceOnDate(tech, dateStr)) {
    emit('notify', `Pracownik ${tech.name} ma w tym dniu wpisaną nieobecność.`)
    return
  }
  const slot = cal.findNextAvailableSlot(tech.id, dateStr, null, 8, 2)
  editingEventData.value = {
    id: 'temp_' + Date.now(),
    ticket_id: null,
    technician_id: tech.id,
    title: '',
    description: '',
    start_time: slot.start,
    end_time: slot.end,
    event_type: 'service',
    event_subtype: 'Awaria'
  }
  showEventModal.value = true
}

const buildBacklogDropTitle = (ticketData) => {
  const rawTitle = String(ticketData.title || ticketData.subject || ticketData.t_title || '').trim()
  const qp = String(ticketData.t_qp || '').trim()
  const addr = String(ticketData.t_address || '').split(',')[0].trim()
  if (rawTitle && rawTitle !== 'Brak tytułu') {
    return (qp && !rawTitle.includes(qp)) ? `${qp} • ${rawTitle}` : rawTitle
  }
  return [qp, addr !== 'Brak lokalizacji' ? addr : '', 'Wizyta serwisowa'].filter(Boolean).join(' • ')
}

const onDragOverMatrixCell = (e, tech, dateStr) => {
  if (!dragPayload.value || tech.isUnassigned) return
  if (matrixDragHover.value.active && matrixDragHover.value.techId === tech.id && matrixDragHover.value.dateStr === dateStr) {
    return
  }
  const foreignRowBlocked = !canAssignToTechRow(tech)
  const absenceBlocked = !foreignRowBlocked && checkTechHasAbsenceOnDate(tech, dateStr)
  const blocked = foreignRowBlocked || absenceBlocked
  const reason = foreignRowBlocked ? 'Tylko własny wiersz' : (absenceBlocked ? 'Nieobecność — zablokowane' : '')
  matrixDragHover.value = { active: true, techId: tech.id, dateStr, blocked, reason }
}

const onDragLeaveMatrixCell = (e, techId, dateStr) => {
  if (e && e.currentTarget && e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return
  if (matrixDragHover.value.techId === techId && matrixDragHover.value.dateStr === dateStr) {
    matrixDragHover.value.active = false
  }
}

const onDropMatrixCell = (e, tech, dateStr) => {
  isDragging.value = false
  matrixDragHover.value = { active: false, techId: '', dateStr: '', blocked: false, reason: '' }
  if (!dragPayload.value || tech.isUnassigned) return

  if (!canAssignToTechRow(tech)) {
    emit('notify', 'Możesz planować wizyty wyłącznie we własnym wierszu grafiku.')
    dragPayload.value = null
    return
  }

  if (dragPayload.value.type === 'event' && !isOwnScheduleEvent(dragPayload.value.data)) {
    emit('notify', 'Możesz przesuwać wyłącznie własne wydarzenia w grafiku.')
    dragPayload.value = null
    return
  }

  if (checkTechHasAbsenceOnDate(tech, dateStr)) {
    emit('notify', `Pracownik ${tech.name} ma w tym dniu wpisaną nieobecność — zablokowano.`)
    dragPayload.value = null
    return
  }

  const p = dragPayload.value
  const durHours = (p.durationMs || 2 * 3600000) / 3600000
  const excludeId = p.type === 'event' ? p.data.id : null
  const slot = cal.findNextAvailableSlot(tech.id, dateStr, excludeId, 8, durHours)

  if (p.type === 'backlog') {
    store.saveEventToCloud({
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ticket_id: p.data.ticket_code || p.data.id || p.data.t_code || p.data.t_id || '',
      technician_id: tech.id,
      title: buildBacklogDropTitle(p.data),
      description: p.data.description || p.data.t_desc || '',
      start_time: slot.start,
      end_time: slot.end,
      event_type: 'service',
      event_subtype: p.data.t_category || 'Awaria',
      all_day: 'NIE'
    })
  } else {
    store.saveEventToCloud(buildCleanCloudEvent(p.data, {
      technician_id: tech.id,
      start_time: slot.start,
      end_time: slot.end
    }))
  }

  dragPayload.value = null
}

// =========================================================
// DRAG & DROP DLA WIDOKÓW: MIESIĄC / TYDZIEŃ / DZIEŃ
// =========================================================
const isDragging = ref(false)
const dragPayload = ref(null)
const dragHoverSlot = ref({ active: false, top: 0, height: 80, dateStr: '', text: '' })

const onDragStartBacklog = (e, ticket) => {
  isDragging.value = true
  const rect = e.target.getBoundingClientRect()
  dragPayload.value = { type: 'backlog', data: ticket, durationMs: 2 * 3600000, offsetY: e.clientY - rect.top }
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ticket.t_id) }
}

const onDragStartEvent = (e, ev) => {
  if (!isOwnScheduleEvent(ev)) {
    e.preventDefault()
    return
  }
  e.stopPropagation()
  isDragging.value = true
  const rect = e.target.getBoundingClientRect()
  const s = parseSafeDate(ev.start_time)?.getTime() || Date.now()
  const eT = parseSafeDate(ev.end_time)?.getTime() || (s + 2 * 3600000)
  dragPayload.value = { type: 'event', data: ev, durationMs: Math.max(1800000, eT - s), offsetY: e.clientY - rect.top }
  if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', ev.id) }
}

const resolveDragTargetTech = (p) => {
  if (!p || !p.data) return ''
  if (isTechnician.value) {
    if (store.selectedTechId && store.selectedTechId !== 'ALL' && !isMyTechRecord(store.selectedTechId)) {
      return ''
    }
    return resolveOwnCalendarTechId()
  }
  let tech = store.selectedTechId
  if (!tech || tech === 'ALL') {
    tech = p.data.technician_id || p.data.actualTechId || p.data.past_visits?.[0]?.technician_id || ''
  }
  return tech === 'ALL' ? '' : tech
}

const calculateDropPosition = (clientY, columnRect, dateStr) => {
  const p = dragPayload.value
  const targetTech = resolveDragTargetTech(p)
  if (!targetTech) return null

  const techObj = store.techList.find(t => t.id === targetTech || t.name === targetTech)
  const finalTechId = techObj ? techObj.id : targetTech
  const techName = techObj ? techObj.name : targetTech

  let y = clientY - columnRect.top - (p.offsetY || 0)
  if (y < 0) y = 0

  let hoursFloat = cal.GRID_START_HOUR + (Math.round((y / 120) * 2) / 2)
  if (hoursFloat > 23.5) hoursFloat = 23.5
  let startMs = new Date(`${dateStr}T00:00:00`).getTime() + hoursFloat * 3600000
  const durationMs = p.durationMs
  let endMs = startMs + durationMs

  const excludeId = p.type === 'event' ? p.data.id : null

  const techEventsDay = store.events.filter(x => {
    const isAbsence = x.event_type === 'absence' || (x.extendedProps && x.extendedProps.event_type === 'absence')
    if (isAbsence) return false

    const isSameTech = (x.technician_id === finalTechId || x.technician_id === techName || (x.extendedProps && x.extendedProps.technicianName === techName))
    const evDateStr = String(x.start_time).includes('T') ? String(x.start_time).split('T')[0] : String(x.start_time).split(' ')[0]
    return isSameTech && evDateStr === dateStr && x.id !== excludeId
  })

  const snapThreshold = 900000
  for (const ev of techEventsDay) {
    const evS = new Date(String(ev.start_time).replace(' ', 'T')).getTime()
    const evE = ev.end_time ? new Date(String(ev.end_time).replace(' ', 'T')).getTime() : evS + 2 * 3600000

    if (Math.abs(startMs - evE) <= snapThreshold) { startMs = evE; endMs = startMs + durationMs; break }
    if (Math.abs(endMs - evS) <= snapThreshold) { endMs = evS; startMs = endMs - durationMs; break }
  }

  const hasCollision = techEventsDay.some(ev => {
    const evS = new Date(String(ev.start_time).replace(' ', 'T')).getTime()
    const evE = ev.end_time ? new Date(String(ev.end_time).replace(' ', 'T')).getTime() : evS + 2 * 3600000
    return startMs < evE && endMs > evS
  })

  const minAllowedStartMs = new Date(`${dateStr}T00:00:00`).getTime() + cal.GRID_START_HOUR * 3600000

  if (hasCollision) {
    const candidates = [new Date(`${dateStr}T07:00:00`).getTime()]
    techEventsDay.forEach(ev => {
      const evS = new Date(String(ev.start_time).replace(' ', 'T')).getTime()
      const evE = ev.end_time ? new Date(String(ev.end_time).replace(' ', 'T')).getTime() : evS + 2 * 3600000
      candidates.push(evE)
      candidates.push(evS - durationMs)
    })

    let bestCandidate = null
    let minDiff = Infinity

    for (const cand of candidates) {
      if (cand < minAllowedStartMs) continue

      const candEnd = cand + durationMs
      const collides = techEventsDay.some(ev => {
        const evS = new Date(String(ev.start_time).replace(' ', 'T')).getTime()
        const evE = ev.end_time ? new Date(String(ev.end_time).replace(' ', 'T')).getTime() : evS + 2 * 3600000
        return cand < evE && candEnd > evS
      })

      if (!collides) {
        const diff = Math.abs(cand - startMs)
        if (diff < minDiff) {
          minDiff = diff
          bestCandidate = cand
        }
      }
    }

    if (bestCandidate !== null) {
      startMs = bestCandidate
      endMs = startMs + durationMs
    }
  }

  return { startMs, endMs, targetTech }
}

watch(() => store.lastSyncSavedAt, (ts) => {
  if (!ts) return
  showSavedBadge.value = true
  if (savedBadgeTimer) clearTimeout(savedBadgeTimer)
  savedBadgeTimer = setTimeout(() => { showSavedBadge.value = false }, 2200)
})

const onDragOverColumn = (e, dateStr) => {
  if (!dragPayload.value) return

  const p = dragPayload.value
  const targetTech = resolveDragTargetTech(p)
  if (!targetTech) return

  if (store.currentView === 'month' || store.currentView === 'week') {
    if (dragHoverSlot.value.active && dragHoverSlot.value.dateStr === dateStr) return
  }

  const techObj = store.techList.find(t => t.id === targetTech || t.name === targetTech)
  const techName = techObj ? techObj.name : targetTech
  const hasAbsence = (cal.absencesByDate.value[dateStr] || []).some(a =>
    a.extendedProps.technicianName === techName || a.technician_id === targetTech
  )
  if (hasAbsence) {
    if (dragHoverSlot.value.active) dragHoverSlot.value.active = false
    return
  }

  if (store.currentView === 'month') {
    dragHoverSlot.value = { active: true, dateStr }
    return
  }

  const durHours = p.durationMs / 3600000
  const gridStartMs = new Date(`${dateStr}T00:00:00`).getTime() + cal.GRID_START_HOUR * 3600000

  if (store.currentView === 'day') {
    const res = calculateDropPosition(e.clientY, e.currentTarget.getBoundingClientRect(), dateStr)
    if (res) {
      const nextTop = Math.max(0, ((res.startMs - gridStartMs) / 3600000) * 120)
      if (dragHoverSlot.value.active && dragHoverSlot.value.dateStr === dateStr && dragHoverSlot.value.top === nextTop) {
        return
      }
      dragHoverSlot.value = {
        active: true,
        dateStr,
        top: nextTop,
        height: durHours * 120,
        text: 'ZAPISZ TUTAJ'
      }
    }
  } else {
    const excludeId = p.type === 'event' ? p.data.id : null
    const slot = cal.findNextAvailableSlot(targetTech, dateStr, excludeId, 7, durHours)
    const startMs = new Date(slot.start).getTime()

    dragHoverSlot.value = {
      active: true,
      dateStr,
      top: Math.max(0, ((startMs - gridStartMs) / 3600000) * 120),
      height: durHours * 120,
      text: `${new Date(startMs).getHours()}:${String(new Date(startMs).getMinutes()).padStart(2, '0')} - AUTO`
    }
  }
}

const onDragLeaveColumn = (e) => {
  if (e && e.currentTarget && e.relatedTarget && e.currentTarget.contains(e.relatedTarget)) return
  dragHoverSlot.value.active = false
}

const onDropDayColumn = (e, dateStr) => {
  isDragging.value = false
  dragHoverSlot.value.active = false
  if (!dragPayload.value) return

  const p = dragPayload.value
  if (p.type === 'event' && !isOwnScheduleEvent(p.data)) {
    dragPayload.value = null
    return
  }
  const targetTech = resolveDragTargetTech(p)
  if (!targetTech) {
    emit(
      'notify',
      isTechnician.value
        ? 'Przełącz filtr widoku na własne konto lub Całą flotę, aby zaplanować swoją wizytę.'
        : 'Wybierz technika z listy powyżej (lub przełącz na widok Matryca).'
    )
    dragPayload.value = null
    return
  }

  const techObj = store.techList.find(t => t.id === targetTech || t.name === targetTech)
  const techName = techObj ? techObj.name : targetTech
  const hasAbsence = (cal.absencesByDate.value[dateStr] || []).some(a =>
    a.extendedProps.technicianName === techName || a.technician_id === targetTech
  )
  if (hasAbsence) {
    emit('notify', `Pracownik ${techName} ma w tym dniu wpisaną nieobecność — zablokowano.`)
    dragPayload.value = null
    return
  }

  let sTime, eTime

  if (store.currentView === 'day') {
    const res = calculateDropPosition(e.clientY, e.currentTarget.getBoundingClientRect(), dateStr)
    if (!res) { dragPayload.value = null; return }
    sTime = cal.formatISO(new Date(res.startMs))
    eTime = cal.formatISO(new Date(res.endMs))
  } else {
    const durHours = p.durationMs / 3600000
    const slot = cal.findNextAvailableSlot(targetTech, dateStr, p.type === 'event' ? p.data.id : null, 7, durHours)
    sTime = slot.start
    eTime = slot.end
  }

  if (p.type === 'backlog') {
    store.saveEventToCloud({
      id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ticket_id: p.data.ticket_code || p.data.id || p.data.t_code || p.data.t_id || '',
      technician_id: targetTech,
      title: buildBacklogDropTitle(p.data),
      description: p.data.description || p.data.t_desc || '',
      start_time: sTime,
      end_time: eTime,
      event_type: 'service',
      event_subtype: p.data.t_category || 'Awaria',
      all_day: 'NIE'
    })
  } else {
    store.saveEventToCloud(buildCleanCloudEvent(p.data, {
      start_time: sTime,
      end_time: eTime,
      technician_id: targetTech
    }))
  }
  dragPayload.value = null
}

const onGlobalDragEnd = () => {
  isDragging.value = false
  dragHoverSlot.value.active = false
  matrixDragHover.value = { active: false, techId: '', dateStr: '', blocked: false }
  dragPayload.value = null
}

// --- MODALE TWORZENIA I EDYCJI ---
const showEventModal = ref(false)
const editingEventData = ref({})

const openManualEventModal = () => {
  const d = new Date()
  const pad = n => String(n).padStart(2, '0')
  const todayStr = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const payload = cal.handleEmptySlotClick(todayStr)

  editingEventData.value = {
    id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ticket_id: null,
    technician_id: isTechnician.value ? resolveOwnCalendarTechId() : (payload.techId || ''),
    title: '',
    start_time: payload.startDate,
    end_time: '',
    event_type: 'task'
  }
  showEventModal.value = true
}

const onEmptySlotClick = (dateStr, hour) => {
  const payload = cal.handleEmptySlotClick(dateStr, hour)

  editingEventData.value = {
    id: `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ticket_id: null,
    technician_id: isTechnician.value ? resolveOwnCalendarTechId() : (payload.techId || ''),
    title: '',
    start_time: payload.startDate,
    end_time: '',
    event_type: 'task'
  }
  showEventModal.value = true
}

const openEditEventModal = (ev) => {
  if (!ev) return
  const isAbs = ev.event_type === 'absence' || ev.extendedProps?.event_type === 'absence'
  if (isAbs) {
    const techRef = ev.technician_id || ev.extendedProps?.technicianId || ''
    const techName = ev.extendedProps?.technicianName || ''
    if (ev.extendedProps?.isAbsenceMasked || !canViewTechAbsenceDetails(techRef, store.techList, techName)) {
      emit('notify', 'Szczegóły nieobecności są widoczne tylko dla jej właściciela oraz Administratora.')
      return
    }
  }

  // Odczytujemy surowy rekord ze store.events, aby zachować oryginalny kod kategorii (np. 'Urlop', 'Na zadanie', 'L4')
  const rawOrig = (store.events || []).find(x => String(x.id) === String(ev.id)) || ev
  editingEventData.value = {
    ...rawOrig,
    isEditing: true,
    id: rawOrig.id,
    ticket_id: rawOrig.ticket_id || '',
    technician_id: rawOrig.technician_id || ev.technician_id || '',
    title: rawOrig.title || '',
    description: rawOrig.description || (!isAbs ? (ev.extendedProps?.description || '') : ''),
    start_time: rawOrig.start_time || ev.start_time || '',
    end_time: rawOrig.end_time || ev.end_time || '',
    event_type: rawOrig.event_type || ev.extendedProps?.event_type || 'service',
    event_subtype: rawOrig.event_subtype || ev.extendedProps?.event_subtype || 'Awaria',
    all_day: rawOrig.all_day || (ev.extendedProps?.all_day ? 'TAK' : 'NIE'),
    is_all_day: rawOrig.all_day === 'TAK' || Boolean(ev.extendedProps?.all_day)
  }
  showEventModal.value = true
}

const shiftIsoDateTimeByDays = (rawIso, daysDelta) => {
  if (!rawIso) return ''
  const d = parseSafeDate(rawIso)
  if (!d) return String(rawIso)
  d.setDate(d.getDate() + daysDelta)
  return cal.formatISO(d)
}

const duplicateEventByDays = (ev, daysDelta = 1) => {
  if (!ev || !isOwnScheduleEvent(ev)) return
  const nextStart = shiftIsoDateTimeByDays(ev.start_time, daysDelta)
  const nextEnd = ev.end_time ? shiftIsoDateTimeByDays(ev.end_time, daysDelta) : nextStart
  if (!nextStart) return

  store.saveEventToCloud({
    id: `temp_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    ticket_id: ev.ticket_id || '',
    technician_id: ev.technician_id || '',
    title: ev.title || '',
    description: ev.description || ev.extendedProps?.description || '',
    start_time: nextStart,
    end_time: nextEnd,
    event_type: ev.event_type || ev.extendedProps?.event_type || 'service',
    event_subtype: ev.event_subtype || ev.extendedProps?.event_subtype || 'Awaria',
    all_day: ev.all_day || (ev.extendedProps?.all_day ? 'TAK' : 'NIE')
  })
}

const duplicateEventToNextDay = (ev) => duplicateEventByDays(ev, 1)

const saveManualEvent = (payload) => {
  if (isTechnician.value && !isMyTechRecord(payload?.technician_id)) {
    emit('notify', 'Możesz zapisywać wydarzenia wyłącznie na własnym koncie serwisanta.')
    return
  }
  store.saveEventToCloud(payload)
  showEventModal.value = false
}

const isBusyInteracting = () => Boolean(isDragging.value || showEventModal.value)

defineExpose({
  focusToday,
  onGlobalDragEnd,
  openManualEventModal,
  jumpToDate,
  isBusyInteracting,
  currentDate: cal.currentDate
})
</script>

<style scoped>
.schedule-calendar-shell {
  height: max(540px, calc(100dvh - 250px));
}
@media (min-width: 640px) {
  .schedule-calendar-shell {
    height: max(640px, calc(100dvh - 230px));
  }
}
@media (min-width: 1024px) {
  .schedule-calendar-shell {
    height: 100%;
    min-height: 920px;
  }
}

.schedule-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.schedule-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.schedule-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.schedule-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

.absence-background {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 5;
  padding: 0 4px;
  pointer-events: none;
}

.absence-sticky-container {
  position: sticky;
  top: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 8px;
}

.absence-label {
  backdrop-filter: blur(2px);
  border-width: 1px;
  border-left: 4px solid #94a3b8;
  border-radius: 6px;
  padding: 6px 8px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  z-index: 10;
  pointer-events: auto;
}
</style>