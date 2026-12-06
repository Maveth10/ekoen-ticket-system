<template>
  <div
    class="absolute inset-x-0 bottom-0 top-auto lg:top-0 lg:right-0 lg:bottom-0 lg:left-auto z-[520] w-full sm:max-w-lg sm:mx-auto lg:mx-0 lg:max-w-md rounded-t-3xl lg:rounded-none border-t lg:border-t-0 lg:border-l backdrop-blur-2xl shadow-[0_-16px_40px_rgba(0,0,0,0.35)] lg:shadow-2xl transition-all duration-300 ease-out flex flex-col overflow-hidden font-sans select-none"
    :class="[
      isOpen
        ? 'translate-y-0 translate-x-0 pointer-events-auto'
        : 'translate-y-full lg:translate-y-0 lg:translate-x-full pointer-events-none',
      isMobileSheetExpanded ? 'h-[86dvh] max-h-[86dvh] lg:h-auto lg:max-h-none' : 'h-[60dvh] max-h-[60dvh] lg:h-auto lg:max-h-none',
      isDark ? 'bg-slate-900/98 border-slate-800 text-slate-100' : 'bg-white/98 border-slate-200 text-slate-800',
      effectClass
    ]"
    :style="accentVars"
  >
    <!-- Uchwyt mobilnego arkusza (dotknij = powiększ/zmniejsz, przeciągnij w dół = zamknij) -->
    <div
      class="lg:hidden pt-2.5 pb-1 flex flex-col items-center justify-center shrink-0 cursor-pointer touch-none"
      @click="isMobileSheetExpanded = !isMobileSheetExpanded"
      @touchstart.passive="onSheetTouchStart"
      @touchend.passive="onSheetTouchEnd"
    >
      <div class="w-11 h-1.5 rounded-full transition-colors" :class="isDark ? 'bg-slate-700' : 'bg-slate-300'"></div>
    </div>

    <!-- ================================================================ -->
    <!-- TRYB A: LISTA STACJI WEWNĄTRZ KLIKNIĘTEGO KLASTRA                -->
    <!-- ================================================================ -->
    <template v-if="panelMode === 'cluster'">
      <div
        class="px-4 py-3 lg:p-5 border-b shrink-0 space-y-2.5 lg:space-y-3"
        :class="isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-100 bg-slate-50/80'"
        @touchstart.passive="onSheetTouchStart"
        @touchend.passive="onSheetTouchEnd"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <span class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
              Zawartość klastra na mapie
            </span>
            <h3 class="text-base lg:text-lg font-black tracking-tight mt-0.5" :class="isDark ? 'text-white' : 'text-slate-800'">
              Stacje w grupie ({{ clusterStations.length }})
            </h3>
          </div>
          <button
            type="button"
            @click="close"
            class="p-2 rounded-xl font-bold transition-colors cursor-pointer"
            :class="isDark ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-400 hover:text-red-500 hover:bg-slate-100'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
        </div>

        <button
          type="button"
          @click="$emit('expandCluster', clusterStations)"
          class="sip-accent-btn w-full py-2 lg:py-2.5 px-4 rounded-xl text-white text-[11px] font-black uppercase tracking-wider shadow-sm flex items-center justify-center gap-2 transition-all cursor-pointer hover:brightness-95"
          :style="{ backgroundColor: activeAccentHex }"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
          <span>Rozbij i pokaż wszystkie na mapie</span>
        </button>

        <div class="flex items-center gap-2">
          <div class="relative flex-1">
            <input
              v-model="clusterSearch"
              type="search"
              inputmode="search"
              placeholder="Szukaj QP, miasta, ulicy..."
              class="sip-focus-input w-full h-9 pl-3 pr-7 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
              :class="isDark
                ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500'
                : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400'"
            />
            <button
              v-if="clusterSearch"
              type="button"
              @click="clusterSearch = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
            >✕</button>
          </div>

          <button
            type="button"
            @click="clusterOnlyIssues = !clusterOnlyIssues"
            class="h-9 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
            :class="clusterOnlyIssues
              ? 'bg-red-600 text-white border-red-600'
              : (isDark ? 'bg-slate-900 text-slate-300 border-slate-700 hover:border-rose-500/60' : 'bg-white text-slate-600 border-slate-200 hover:border-red-300')"
          >
            Zgłoszenia ({{ clusterIssuesCount }})
          </button>
        </div>
      </div>

      <div
        class="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5 custom-scrollbar"
        :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
      >
        <div v-if="filteredClusterStations.length === 0" class="py-12 text-center text-xs font-bold text-slate-400">
          Brak stacji spełniających kryteria w tej grupie.
        </div>

        <div
          v-for="item in filteredClusterStations"
          :key="item.id"
          @click="selectFromCluster(item)"
          class="sip-cluster-item p-3.5 rounded-2xl border shadow-2xs hover:shadow-md transition-all cursor-pointer flex items-start justify-between gap-3 group"
          :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/90'"
        >
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: item.pinColor }"></span>
              <span class="sip-hover-text text-sm font-black font-mono transition-colors" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ item.shortQp }}
              </span>
              <span
                v-if="item.hasOpenTicket"
                class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase text-white"
                :style="{ backgroundColor: item.pinColor }"
              >
                {{ item.stateBadgeLabel }}
              </span>
              <span
                v-if="item.isScheduled"
                class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase"
                :class="isDark
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-emerald-100 text-emerald-800 border-emerald-300'"
              >
                Grafik {{ item.visitDateShort }}
              </span>
            </div>

            <div class="text-xs font-bold mt-1 truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
              {{ item.city }}{{ item.address && item.address !== 'Brak adresu' ? `, ${item.address}` : '' }}
            </div>

            <div v-if="resolveClusterItemSub(item)" class="text-[10.5px] font-semibold text-slate-400 mt-0.5 truncate">
              {{ resolveClusterItemSub(item) }}
            </div>
          </div>

          <svg class="sip-hover-text w-4 h-4 text-slate-400 shrink-0 mt-1 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        </div>
      </div>
    </template>

    <!-- ================================================================ -->
    <!-- TRYB B: SZCZEGÓŁY POJEDYNCZEJ STACJI                             -->
    <!-- ================================================================ -->
    <template v-else>
      <div
        v-if="clusterStations.length > 0"
        class="px-4 lg:px-6 py-2 lg:py-2.5 border-b shrink-0"
        :class="isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100/90 border-slate-200'"
      >
        <button
          type="button"
          @click="backToCluster"
          class="text-[11px] font-black uppercase tracking-wider hover:underline flex items-center gap-1.5 cursor-pointer"
          :style="{ color: activeAccentHex }"
        >
          <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><polyline points="15 18 9 12 15 6"/></svg>
          <span>Wróć do listy klastra ({{ clusterStations.length }} stacji)</span>
        </button>
      </div>

      <!-- Nagłówek Stacji -->
      <div
        class="px-4 py-3 lg:p-6 border-b flex justify-between items-center shrink-0"
        :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/80'"
        @touchstart.passive="onSheetTouchStart"
        @touchend.passive="onSheetTouchEnd"
      >
        <div class="flex items-center gap-2 min-w-0">
          <button
            type="button"
            @click="$emit('openAnalytics', shortId)"
            class="flex items-center gap-2 cursor-pointer group min-w-0 text-left"
            title="Kliknij, aby otworzyć analitykę i historię tej stacji"
          >
            <h3 class="sip-hover-text text-lg lg:text-xl font-black uppercase tracking-tight font-mono truncate transition-colors" :class="isDark ? 'text-white' : 'text-slate-800'">
              {{ shortId }}
            </h3>
            <span
              class="p-1.5 rounded-lg transition-colors shrink-0"
              :class="isDark ? 'text-slate-400 group-hover:text-white group-hover:bg-slate-800' : 'text-slate-400 group-hover:text-slate-800 group-hover:bg-slate-200/60'"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
            </span>
          </button>

          <button
            type="button"
            @click.stop="copyToClipboard(shortId, 'qp')"
            class="p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'text-slate-500 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-300 hover:text-slate-700 hover:bg-slate-200/60'"
            title="Skopiuj numer QP do schowka"
          >
            <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          </button>

          <span
            v-if="copiedField === 'qp'"
            class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider text-white animate-fadeIn shrink-0"
            :style="{ backgroundColor: activeAccentHex }"
          >
            Skopiowano
          </span>
        </div>

        <button
          type="button"
          @click="close"
          class="p-2 rounded-xl font-bold transition-colors cursor-pointer shrink-0"
          :class="isDark ? 'text-slate-400 hover:text-rose-400 hover:bg-slate-800' : 'text-slate-400 hover:text-red-500 hover:bg-slate-100'"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <!-- Główne akcje operacyjne -->
      <div
        class="px-4 py-2.5 lg:px-6 lg:py-3.5 border-b grid grid-cols-2 gap-2.5 lg:gap-3 shrink-0"
        :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
      >
        <button
          type="button"
          @click="openNav"
          class="sip-outline-btn h-10 lg:h-11 px-3 flex items-center justify-center gap-2 rounded-xl border-2 transition-all group shadow-2xs active:scale-95 cursor-pointer"
          :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
        >
          <svg class="w-4 h-4 lg:w-5 lg:h-5 shrink-0 group-hover:-translate-y-0.5 transition-transform" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
          <span class="text-[11px] font-black uppercase tracking-widest">Nawiguj</span>
        </button>

        <button
          type="button"
          @click="$emit('openTicket', station?.id)"
          class="sip-accent-btn h-10 lg:h-11 px-3 flex items-center justify-center gap-2 rounded-xl text-white transition-all group active:scale-95 cursor-pointer hover:brightness-95"
          :style="{
            backgroundColor: activeAccentHex,
            boxShadow: `0 6px 18px -4px ${hexToRgba(activeAccentHex, 0.4)}`
          }"
        >
          <svg class="w-4 h-4 lg:w-5 lg:h-5 shrink-0 group-hover:scale-110 transition-transform" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          <span class="text-[11px] font-black uppercase tracking-widest whitespace-nowrap">Zgłoszenie</span>
        </button>
      </div>

      <!-- Zawartość szczegółowa -->
      <div
        class="p-4 lg:p-6 overflow-y-auto flex-1 min-h-0 space-y-4 lg:space-y-5 custom-scrollbar"
        :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
      >
        <!-- Zaplanowana wizyta z Harmonogramu (jeśli istnieje) -->
        <div
          v-if="upcomingVisit"
          class="rounded-2xl p-3 lg:p-3.5 border flex items-center justify-between gap-3"
          :style="{
            backgroundColor: hexToRgba(activeAccentHex, isDark ? 0.14 : 0.08),
            borderColor: hexToRgba(activeAccentHex, 0.38)
          }"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-8 h-8 lg:w-9 lg:h-9 rounded-xl flex items-center justify-center shrink-0 text-white"
              :style="{ backgroundColor: activeAccentHex }"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>
            <div class="min-w-0">
              <div class="text-[9.5px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                Zaplanowana wizyta w grafiku
              </div>
              <div class="text-xs font-black truncate mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ upcomingVisit.dateLabel }}{{ upcomingVisit.techName ? ` • ${upcomingVisit.techName}` : '' }}
              </div>
            </div>
          </div>
        </div>

        <!-- Karta Aktywnego Zgłoszenia -->
        <div
          v-if="hasActiveTicket"
          class="border-2 rounded-2xl p-4 lg:p-5 shadow-lg relative overflow-hidden"
          :class="isDark
            ? 'bg-slate-900/95 border-amber-500/45 shadow-amber-950/20'
            : 'bg-white border-amber-300 shadow-amber-500/10'"
        >
          <div class="absolute -top-4 -right-4 p-3 opacity-5 pointer-events-none">
            <svg class="w-32 h-32 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          </div>

          <div class="relative z-10 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.8)]"></span>
                <span class="text-[10px] font-black uppercase tracking-widest" :class="isDark ? 'text-amber-400' : 'text-amber-600'">
                  Aktywne Zgłoszenie
                </span>
              </div>

              <div v-if="ticketsStore.isLoading" class="h-6 w-24 rounded-md animate-pulse" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>
              <span v-else class="text-[9px] font-black uppercase tracking-widest border px-2 py-1 rounded-md" :class="ticketStatusColor">
                {{ displayTicketStatus }}
              </span>
            </div>

            <div class="mt-1">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <h4 class="text-sm font-black font-mono tracking-wider" :class="isDark ? 'text-white' : 'text-slate-800'">
                  #{{ activeTicketCode }}
                </h4>
                <button
                  v-if="activeTicketCode && activeTicketCode !== 'ZLECENIE'"
                  type="button"
                  @click.stop="jumpToActiveTicketInPanel"
                  class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95 transition-all"
                  :style="{ backgroundColor: hexToRgba(activeAccentHex, 0.14), borderColor: hexToRgba(activeAccentHex, 0.4), color: activeAccentHex }"
                >
                  Otwórz zlecenie ↗
                </button>
              </div>

              <div v-if="ticketsStore.isLoading" class="h-4 w-3/4 rounded animate-pulse mt-1.5 mb-2" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>
              <div v-else class="text-[11.5px] font-bold leading-snug mt-1 mb-1.5" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                {{ displayTicketTitle }}
              </div>
            </div>

            <div
              class="text-[11px] font-medium leading-relaxed p-3 rounded-xl border max-h-32 overflow-y-auto custom-scrollbar mt-0.5"
              :class="isDark
                ? 'bg-amber-500/10 border-amber-500/25 text-slate-300'
                : 'bg-amber-50/80 border-amber-200/80 text-slate-600 shadow-inner'"
            >
              <div v-if="ticketsStore.isLoading" class="space-y-1.5">
                <div class="h-3 w-full rounded animate-pulse" :class="isDark ? 'bg-slate-800' : 'bg-amber-100'"></div>
                <div class="h-3 w-5/6 rounded animate-pulse" :class="isDark ? 'bg-slate-800' : 'bg-amber-100'"></div>
                <div class="h-3 w-4/6 rounded animate-pulse" :class="isDark ? 'bg-slate-800' : 'bg-amber-100'"></div>
              </div>
              <span v-else class="whitespace-pre-line">{{ displayTicketDesc }}</span>
            </div>
          </div>
        </div>

        <!-- Parametry Techniczne -->
        <div>
          <h4 class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Parametry Techniczne</h4>
          <div
            class="border rounded-2xl p-4 shadow-2xs space-y-3"
            :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <div class="flex justify-between items-center gap-3 text-xs">
              <span class="font-bold text-slate-400 uppercase tracking-wider shrink-0">Klient / Partner:</span>
              <span class="font-black text-right truncate" :class="isDark ? 'text-slate-100' : 'text-slate-700'">{{ displayClientName }}</span>
            </div>
            <div class="flex justify-between items-center gap-3 text-xs border-t pt-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span class="font-bold text-slate-400 uppercase tracking-wider shrink-0">Model Ładowarki:</span>
              <span class="font-black text-right truncate" :class="isDark ? 'text-slate-100' : 'text-slate-700'">{{ displayModel }}</span>
            </div>
            <div class="flex justify-between items-center gap-3 text-xs border-t pt-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span class="font-bold text-slate-400 uppercase tracking-wider shrink-0">Przegląd UDT:</span>
              <span class="font-black font-mono text-right" :class="isDark ? 'text-slate-100' : 'text-slate-700'">{{ station?.inspection_date || '-' }}</span>
            </div>
          </div>
        </div>

        <!-- Podgląd złączy (EVSE) -->
        <div>
          <h4 class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 flex items-center justify-between">
            <span>Złącza (EVSE)</span>
            <span :style="{ color: hasActiveTicket ? '#f59e0b' : activeAccentHex }">
              {{ hasActiveTicket ? 'Serwis' : (station?.status || 'Online') }}
            </span>
          </h4>
          <div class="grid grid-cols-3 gap-2">
            <div
              v-for="(conn, cIdx) in parsedConnectors"
              :key="cIdx"
              class="border rounded-xl p-2.5 flex flex-col items-center justify-center gap-1.5 shadow-2xs"
              :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div
                v-if="conn.active"
                class="w-6 h-6 rounded-full border flex items-center justify-center"
                :style="{
                  backgroundColor: hexToRgba(activeAccentHex, isDark ? 0.18 : 0.10),
                  borderColor: hexToRgba(activeAccentHex, 0.38)
                }"
              >
                <svg class="w-3.5 h-3.5" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
              </div>
              <div
                v-else
                class="w-6 h-6 rounded-full border flex items-center justify-center"
                :class="isDark ? 'bg-slate-800 border-slate-700' : 'bg-slate-100 border-slate-200'"
              >
                <span class="block w-1.5 h-1.5 bg-slate-400 rounded-full"></span>
              </div>
              <span class="text-[10px] font-black tracking-wider truncate max-w-full" :class="conn.active ? (isDark ? 'text-slate-200' : 'text-slate-700') : 'text-slate-400'">
                {{ conn.label }}
              </span>
            </div>
          </div>
        </div>

        <!-- Lokalizacja & Dojazd -->
        <div>
          <h4 class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Lokalizacja &amp; Dojazd</h4>
          <div
            class="border rounded-2xl p-4 shadow-2xs space-y-3"
            :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <div class="text-xs">
              <div class="font-black text-sm" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ displayPostcode ? `${displayPostcode} ${displayCity}` : displayCity }}, {{ displayCountry }}
              </div>
              <div class="font-semibold mt-0.5" :class="isDark ? 'text-slate-400' : 'text-slate-500'">{{ displayAddress }}</div>
            </div>

            <div
              class="flex items-center justify-between gap-2 border-t pt-2.5 cursor-pointer group"
              :class="isDark ? 'border-slate-800' : 'border-slate-100'"
              @click="hasValidCoords ? copyToClipboard(displayGps, 'gps') : null"
              :title="hasValidCoords ? 'Kliknij, aby skopiować współrzędne GPS' : ''"
            >
              <div class="flex items-center gap-2 min-w-0">
                <svg class="w-4 h-4 shrink-0" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                <span class="text-[10.5px] font-bold font-mono tracking-wider truncate" :class="isDark ? 'text-slate-400 group-hover:text-slate-200' : 'text-slate-500 group-hover:text-slate-800'">
                  GPS: {{ displayGps }}
                </span>
              </div>
              <span
                v-if="copiedField === 'gps'"
                class="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded text-white shrink-0"
                :style="{ backgroundColor: activeAccentHex }"
              >
                Skopiowano
              </span>
            </div>

            <div
              v-if="station?.additional_info || station?.logistics_info || station?.notes"
              class="mt-2 p-3 border rounded-xl"
              :class="isDark ? 'bg-amber-500/10 border-amber-500/25' : 'bg-amber-50/60 border-amber-200/70'"
            >
              <div class="text-[9px] font-black uppercase tracking-widest text-amber-500 mb-1 flex items-center gap-1.5">
                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                <span>Info Logistyczne</span>
              </div>
              <div class="text-[11px] font-medium leading-relaxed" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                {{ station.logistics_info || station.additional_info || station.notes }}
              </div>
            </div>
          </div>
        </div>

        <!-- Opieka Serwisowa -->
        <div>
          <h4 class="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5">Opieka Serwisowa</h4>
          <div
            class="border rounded-2xl p-4 shadow-2xs space-y-3 text-xs"
            :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <div class="flex justify-between items-center gap-3">
              <span class="font-bold text-slate-400 uppercase tracking-wider shrink-0">Technicy:</span>
              <span class="font-black text-right truncate" :class="isDark ? 'text-slate-100' : 'text-slate-700'">{{ displayTechnicians }}</span>
            </div>
            <div class="flex justify-between items-center gap-3 border-t pt-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span class="font-bold text-slate-400 uppercase tracking-wider shrink-0">Region:</span>
              <span class="font-black text-right truncate" :class="isDark ? 'text-slate-100' : 'text-slate-700'">{{ station?.geo_region || station?.region || '-' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Stopka z akcjami (Kartoteka Dysku + Szybka Edycja) -->
      <div
        class="p-3.5 lg:p-5 border-t flex gap-2.5 shrink-0"
        :class="isDark ? 'border-slate-800 bg-slate-950/60' : 'border-slate-100 bg-white'"
        style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
      >
        <button
          v-if="isGasEnv"
          type="button"
          :disabled="isOpeningDrive"
          @click="openStationDriveFolder"
          class="sip-secondary-btn px-4 border font-extrabold py-2.5 lg:py-3.5 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
          :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-600'"
          title="Otwórz folder tej stacji na Dysku Google"
        >
          <svg class="w-4 h-4 shrink-0" :class="isOpeningDrive ? 'animate-spin' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
          <span>Dysk</span>
        </button>

        <button
          type="button"
          @click="$emit('editStation', station)"
          class="sip-secondary-btn flex-1 border font-extrabold py-2.5 lg:py-3.5 rounded-xl text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2 shadow-2xs active:scale-95 cursor-pointer"
          :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-600'"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
          <span>Szybka Edycja</span>
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useMapStore } from '../stores/useMapStore'
import { useTicketsStore, parseStationTicketCode } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const emit = defineEmits(['openAnalytics', 'openTicket', 'editStation', 'focusStation', 'expandCluster'])

const store = useMapStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const isOpen = ref(false)
const isMobileSheetExpanded = ref(false)
const panelMode = ref('station') // 'station' | 'cluster'
const station = ref(null)

let sheetTouchStartY = 0
const onSheetTouchStart = (e) => {
  sheetTouchStartY = e.touches?.[0]?.clientY || 0
}
const onSheetTouchEnd = (e) => {
  const endY = e.changedTouches?.[0]?.clientY || 0
  if (!sheetTouchStartY || !endY) return
  const dy = endY - sheetTouchStartY
  sheetTouchStartY = 0
  if (dy > 48) {
    if (isMobileSheetExpanded.value) isMobileSheetExpanded.value = false
    else close()
  } else if (dy < -36) {
    isMobileSheetExpanded.value = true
  }
}

const clusterStations = ref([])
const clusterSearch = ref('')
const clusterOnlyIssues = ref(false)
const copiedField = ref('')
const isOpeningDrive = ref(false)

const isGasEnv = typeof google !== 'undefined' && Boolean(google.script?.run)

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const hexToRgba = (hex, alpha) => {
  const clean = String(hex || '#58b347').replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map(x => x + x).join('') : clean, 16)
  if (isNaN(num)) return `rgba(88, 179, 71, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const accentVars = computed(() => ({
  '--sip-accent': activeAccentHex.value,
  '--sip-accent-soft': hexToRgba(activeAccentHex.value, isDark.value ? 0.16 : 0.08)
}))

const effectClass = computed(() => {
  if (!authStore.isDev) return ''
  if (settingsStore.colorEffect === 'pulse') return 'sip-fx-pulse'
  if (settingsStore.colorEffect === 'breathe') return 'sip-fx-breathe'
  return ''
})

// Zabezpieczenie przed zawieszeniem stanu ładowania zgłoszeń
let loadingGuardTimer = null
watch(() => ticketsStore.isLoading, (loading) => {
  clearTimeout(loadingGuardTimer)
  if (loading) {
    loadingGuardTimer = setTimeout(() => {
      if (ticketsStore.isLoading) ticketsStore.isLoading = false
    }, 10000)
  }
})

const shortId = computed(() => {
  if (!station.value) return 'QP-0000'
  const rawId = String(station.value.public_id || station.value.name || station.value.id || '').trim()
  return rawId.includes('-') ? rawId.split('-').slice(0, 2).join('-').toUpperCase() : rawId.toUpperCase()
})

// Pula zgłoszeń (Axon Connect + wewnętrzne Ekoen z Harmonogramu)
const allAvailableTickets = computed(() => {
  const primary = ticketsStore.tickets || []
  const secondary = scheduleStore.tickets || []
  return secondary.length ? [...primary, ...secondary] : primary
})

const isClosedStatusStr = (stRaw) => {
  const s = String(stRaw || '').toLowerCase()
  return (
    s.includes('zakończ') ||
    s.includes('close') ||
    s.includes('zamknięt') ||
    s.includes('anulowan') ||
    s.includes('wykonano') ||
    (s.includes('rozliczone') && !s.includes('nierozliczone') && !s.includes('wstępn'))
  )
}

const activeTicketDetails = computed(() => {
  if (!station.value) return null
  const tickets = allAvailableTickets.value

  if (station.value.active_ticket_id) {
    const exactId = String(station.value.active_ticket_id).replace(/^#/, '').toLowerCase().trim()
    const matchById = tickets.find(t =>
      [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
        .filter(Boolean)
        .some(code => String(code).replace(/^#/, '').toLowerCase().trim() === exactId)
    )
    if (matchById) return matchById
  }

  const sId = shortId.value.toUpperCase().trim()
  if (!sId || sId === 'QP-0000') return null

  return tickets.find(t => {
    const tQp = String(t.qp_id || t.qp_id_full || t.station_id || '').toUpperCase().trim()
    const combinedStatus = `${t.status || ''} ${t.ticket_status || ''}`
    return tQp && (tQp.includes(sId) || sId.includes(tQp)) && !isClosedStatusStr(combinedStatus)
  }) || null
})

const hasActiveTicket = computed(() =>
  Boolean(activeTicketDetails.value || (station.value?.active_ticket_id && !isClosedStatusStr(station.value?.ticket_status)))
)

const activeTicketCode = computed(() => {
  const t = activeTicketDetails.value
  if (t) return t.ekoen_code || t.ticket_code || t.ticket_number || t.id || 'ZLECENIE'
  return station.value?.active_ticket_id || 'ZLECENIE'
})

const displayTicketStatus = computed(() => {
  if (activeTicketDetails.value) {
    return activeTicketDetails.value.ticket_status || activeTicketDetails.value.status || station.value?.ticket_status || 'Nowe'
  }
  return station.value?.ticket_status || 'W toku'
})

const displayTicketTitle = computed(() => {
  if (activeTicketDetails.value) {
    return activeTicketDetails.value.title || activeTicketDetails.value.subject || station.value?.ticket_category || 'Zgłoszenie serwisowe'
  }
  return station.value?.ticket_category || 'Aktywne zgłoszenie serwisowe'
})

const displayTicketDesc = computed(() => {
  if (activeTicketDetails.value) {
    return activeTicketDetails.value.description || 'Zgłoszenie nie posiada dodatkowego opisu.'
  }
  return 'Szczegóły zgłoszenia są synchronizowane z bazą.'
})

const ticketStatusColor = computed(() => {
  const status = displayTicketStatus.value.toLowerCase()
  const dark = isDark.value
  if (status.includes('części') || status.includes('czesci')) {
    return dark ? 'bg-purple-500/15 border-purple-500/40 text-purple-300' : 'bg-purple-50 border-purple-200 text-purple-700'
  }
  if (status.includes('realizację') || status.includes('realizacje')) {
    return dark ? 'bg-sky-500/15 border-sky-500/40 text-sky-300' : 'bg-blue-50 border-blue-200 text-blue-700'
  }
  if (status.includes('wykonano')) {
    return dark ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
  }
  if (status.includes('rozliczone')) {
    return dark ? 'bg-amber-500/15 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-700'
  }
  return dark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-sky-50 border-sky-200 text-sky-700'
})

// Tłumaczenie UUID klienta oraz techników na czytelne nazwy
const resolveClientLabel = (rawVal) => {
  const raw = String(rawVal || '').trim()
  if (!raw) return '-'
  const found = (store.clients || []).find(c => String(c.id).toLowerCase() === raw.toLowerCase())
  return found?.name || raw
}

const resolveTechLabel = (rawVal) => {
  const raw = String(rawVal || '').trim()
  if (!raw) return '-'
  return raw
    .split(',')
    .map(part => {
      const token = part.trim()
      const found = (store.techs || []).find(t => String(t.id).toLowerCase() === token.toLowerCase())
      return found?.name || token
    })
    .filter(Boolean)
    .join(', ')
}

const pickFirstValid = (...candidates) => {
  for (const val of candidates) {
    const str = String(val ?? '').trim()
    const low = str.toLowerCase()
    if (
      str &&
      str !== '-' &&
      low !== 'brak' &&
      low !== 'brak danych' &&
      low !== 'brak adresu' &&
      low !== 'brak klienta' &&
      low !== 'brak produktu' &&
      low !== 'nieznane miasto' &&
      low !== 'nieprzypisany' &&
      low !== 'null' &&
      low !== 'undefined'
    ) {
      return str
    }
  }
  return ''
}

const formatDbStreet = (st) => {
  const str = String(st?.street || '').trim()
  const num = String(st?.street_number || '').trim()
  if (str && num) {
    if (str.toLowerCase().includes(num.toLowerCase())) return str
    if (num.toLowerCase().includes(str.toLowerCase())) return num
    return `${str} ${num}`
  }
  return num || str || ''
}

// Dowolne powiązane zgłoszenie dla tego QP (aktywne na pierwszym miejscu, w razie braku — ostatnie z historii)
const referenceTicketForData = computed(() => {
  if (activeTicketDetails.value) return activeTicketDetails.value
  if (!station.value) return null
  const sId = shortId.value.toUpperCase().trim()
  if (!sId || sId === 'QP-0000') return null

  return allAvailableTickets.value.find(t => {
    const tQp = String(t.qp_id || t.qp_id_full || t.station_id || '').toUpperCase().trim()
    return tQp && (tQp.includes(sId) || sId.includes(tQp))
  }) || null
})

const displayClientName = computed(() => {
  const rawClient = pickFirstValid(
    activeTicketDetails.value?.client,
    activeTicketDetails.value?.client_name,
    referenceTicketForData.value?.client,
    referenceTicketForData.value?.client_name,
    station.value?.client_name,
    station.value?.client,
    station.value?.client_id
  )
  return resolveClientLabel(rawClient)
})

const displayModel = computed(() =>
  pickFirstValid(
    activeTicketDetails.value?.model,
    activeTicketDetails.value?.product,
    referenceTicketForData.value?.model,
    referenceTicketForData.value?.product,
    station.value?.model,
    activeTicketDetails.value?.manufacturer
  ) || '-'
)

const displayTechnicians = computed(() => {
  const rawTech = pickFirstValid(
    activeTicketDetails.value?.technician_id,
    activeTicketDetails.value?.technician,
    station.value?.technician_id,
    station.value?.technician,
    referenceTicketForData.value?.technician_id
  )
  return resolveTechLabel(rawTech)
})

const resolveClusterItemSub = (item) => {
  const q = String(item.shortQp || '').toUpperCase().trim()
  const tk = q ? allAvailableTickets.value.find(t => String(t.qp_id || t.station_id || '').toUpperCase().includes(q)) : null
  const clientTxt = resolveClientLabel(pickFirstValid(tk?.client, tk?.client_name, item.raw?.client_name, item.raw?.client_id))
  const modelTxt = pickFirstValid(tk?.model, tk?.product, item.raw?.model)
  return [clientTxt !== '-' ? clientTxt : '', modelTxt].filter(Boolean).join(' • ')
}

// Najbliższa zaplanowana wizyta z Harmonogramu dla tej stacji / zgłoszenia
const upcomingVisit = computed(() => {
  if (!station.value) return null
  const todayIso = new Date().toISOString().slice(0, 10)
  const qpKey = shortId.value.toLowerCase()
  const tCodeKey = String(activeTicketCode.value || '').replace(/^#/, '').toLowerCase()

  const candidates = (scheduleStore.events || []).filter(ev => {
    if (String(ev.event_type || '').toLowerCase() === 'absence') return false
    const dIso = String(ev.start_time || '').slice(0, 10)
    if (!dIso || dIso < todayIso) return false
    const evTid = String(ev.ticket_id || '').replace(/^#/, '').toLowerCase()
    const evTitle = String(ev.title || '').toLowerCase()
    return (tCodeKey && evTid === tCodeKey) || (qpKey && qpKey !== 'qp-0000' && evTitle.includes(qpKey))
  }).sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)))

  if (!candidates.length) return null
  const nextEv = candidates[0]
  const dIso = String(nextEv.start_time).slice(0, 10)
  const dateLabel = new Date(`${dIso}T12:00:00`).toLocaleDateString('pl-PL', {
    weekday: 'short',
    day: 'numeric',
    month: 'short'
  })
  const techName = resolveTechLabel(nextEv.technician_id)
  return {
    dateLabel,
    techName: techName !== '-' ? techName : ''
  }
})

const parsedConnectors = computed(() => {
  const rawConn = String(station.value?.connectors || station.value?.connector_types || '').trim()
  if (rawConn) {
    const tokens = rawConn.split(/[,;/+]+/).map(s => s.trim()).filter(Boolean).slice(0, 3)
    if (tokens.length > 0) {
      return tokens.map(lbl => ({ label: lbl.toUpperCase(), active: true }))
    }
  }
  return [
    { label: 'CCS 1', active: true },
    { label: 'CCS 2', active: true },
    { label: 'AC', active: false }
  ]
})

const displayCity = computed(() =>
  pickFirstValid(
    activeTicketDetails.value?.city,
    referenceTicketForData.value?.city,
    station.value?.city
  ) || 'Nieznane miasto'
)

const displayPostcode = computed(() =>
  pickFirstValid(
    activeTicketDetails.value?.postcode,
    activeTicketDetails.value?.postal_code,
    referenceTicketForData.value?.postcode,
    referenceTicketForData.value?.postal_code,
    station.value?.postcode,
    station.value?.postal_code,
    station.value?.zip_code
  )
)

const displayCountry = computed(() =>
  pickFirstValid(
    activeTicketDetails.value?.country,
    referenceTicketForData.value?.country,
    station.value?.country
  ) || 'Polska'
)

const displayAddress = computed(() =>
  pickFirstValid(
    activeTicketDetails.value?.address,
    activeTicketDetails.value?.street,
    referenceTicketForData.value?.address,
    referenceTicketForData.value?.street,
    formatDbStreet(station.value)
  ) || 'Brak adresu'
)

const resolvedCoords = computed(() => {
  const latStr = pickFirstValid(
    activeTicketDetails.value?.gps_lat,
    activeTicketDetails.value?.lat,
    referenceTicketForData.value?.gps_lat,
    referenceTicketForData.value?.lat,
    station.value?.gps_lat
  )
  const lngStr = pickFirstValid(
    activeTicketDetails.value?.gps_lng,
    activeTicketDetails.value?.lng,
    referenceTicketForData.value?.gps_lng,
    referenceTicketForData.value?.lng,
    station.value?.gps_lng
  )
  const lat = parseFloat(String(latStr).replace(',', '.'))
  const lng = parseFloat(String(lngStr).replace(',', '.'))
  if (!isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) {
    return { lat, lng, text: `${latStr}, ${lngStr}` }
  }
  return null
})

const hasValidCoords = computed(() => Boolean(resolvedCoords.value))
const displayGps = computed(() => resolvedCoords.value?.text || 'Brak koordynatów')

const clusterIssuesCount = computed(() =>
  clusterStations.value.filter(s => s.hasOpenTicket).length
)

const filteredClusterStations = computed(() => {
  const q = clusterSearch.value.toLowerCase().trim()
  return clusterStations.value
    .filter(item => {
      if (clusterOnlyIssues.value && !item.hasOpenTicket) return false
      if (!q) return true
      return item.searchBlob
        ? item.searchBlob.includes(q)
        : `${item.shortQp} ${item.city} ${item.address}`.toLowerCase().includes(q)
    })
    .sort((a, b) => {
      if (Number(b.hasOpenTicket) !== Number(a.hasOpenTicket)) {
        return Number(b.hasOpenTicket) - Number(a.hasOpenTicket)
      }
      if (Number(b.isScheduled) !== Number(a.isScheduled)) {
        return Number(b.isScheduled) - Number(a.isScheduled)
      }
      return String(a.shortQp).localeCompare(String(b.shortQp), 'pl')
    })
})

function copyToClipboard(text, fieldKey) {
  if (!text) return
  navigator.clipboard?.writeText(String(text)).then(() => {
    copiedField.value = fieldKey
    setTimeout(() => {
      if (copiedField.value === fieldKey) copiedField.value = ''
    }, 1800)
  })
}

function openStationDriveFolder() {
  if (!isGasEnv || !shortId.value || isOpeningDrive.value) return
  isOpeningDrive.value = true
  google.script.run
    .withSuccessHandler((url) => {
      isOpeningDrive.value = false
      if (url) window.open(url, '_blank')
    })
    .withFailureHandler(() => {
      isOpeningDrive.value = false
    })
    .getStationDriveFolderUrl(shortId.value)
}

function open(stationId, keepClusterHistory = false) {
  const needle = String(stationId || '').trim().toLowerCase()
  if (!needle) return
  const found = store.stations.find(s => {
    const sid = String(s.id || '').trim().toLowerCase()
    const pub = String(s.public_id || s.name || '').trim().toLowerCase()
    const shortPub = pub.includes('-') ? pub.split('-').slice(0, 2).join('-') : pub
    return sid === needle || pub === needle || shortPub === needle
  })
  if (found) {
    if (!keepClusterHistory) clusterStations.value = []
    station.value = found
    panelMode.value = 'station'
    isMobileSheetExpanded.value = false
    isOpen.value = true

    if (ticketsStore.tickets.length === 0 && !ticketsStore.isLoading) {
      ticketsStore.fetchTicketsData()
    }
  }
}

function openCluster(itemsList = []) {
  clusterStations.value = itemsList
  clusterSearch.value = ''
  clusterOnlyIssues.value = false
  panelMode.value = 'cluster'
  isMobileSheetExpanded.value = false
  isOpen.value = true
}

function selectFromCluster(item) {
  if (!item) return
  open(item.id, true)
  emit('focusStation', item)
}

function backToCluster() {
  panelMode.value = 'cluster'
}

function close() {
  isOpen.value = false
  isMobileSheetExpanded.value = false
}

function jumpToActiveTicketInPanel() {
  const cleanCode = String(activeTicketCode.value || '').replace(/^#/, '').trim()
  if (!cleanCode || cleanCode === 'ZLECENIE') return
  const isEkoen = Boolean(parseStationTicketCode(cleanCode)) || /^(EKO-|EE_|BEZ-QP-|GT-)/i.test(cleanCode)
  if (typeof ticketsStore.requestTicketJump === 'function') {
    ticketsStore.requestTicketJump({
      ticketCode: cleanCode,
      qp: shortId.value !== 'QP-0000' ? shortId.value : '',
      targetModule: isEkoen ? 'ekoen' : 'axon',
      fromView: 'map'
    })
  }
  close()
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

function handleMobileBackStep() {
  if (!isOpen.value) return false
  if (panelMode.value === 'station' && clusterStations.value.length > 0) {
    backToCluster()
    return true
  }
  close()
  return true
}

function openNav() {
  if (resolvedCoords.value) {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${resolvedCoords.value.lat},${resolvedCoords.value.lng}`, '_blank')
    return
  }
  const fallbackParts = [
    displayAddress.value !== 'Brak adresu' ? displayAddress.value : '',
    displayPostcode.value,
    displayCity.value !== 'Nieznane miasto' ? displayCity.value : '',
    displayCountry.value
  ].filter(Boolean)
  if (fallbackParts.length > 0) {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fallbackParts.join(', '))}`, '_blank')
  }
}

const handleKeydown = (e) => {
  if (!isOpen.value || e.key !== 'Escape') return
  if (panelMode.value === 'cluster' && clusterSearch.value) {
    clusterSearch.value = ''
    return
  }
  close()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  clearTimeout(loadingGuardTimer)
})

defineExpose({ open, openCluster, close, isOpen, handleMobileBackStep })
</script>

<style scoped>
.sip-focus-input:focus {
  border-color: var(--sip-accent);
}
.sip-cluster-item:hover {
  border-color: var(--sip-accent);
}
.sip-cluster-item:hover .sip-hover-text,
.group:hover > .sip-hover-text {
  color: var(--sip-accent);
}
.sip-outline-btn:hover {
  background-color: var(--sip-accent-soft);
}
.sip-secondary-btn:hover {
  border-color: var(--sip-accent);
  background-color: var(--sip-accent-soft);
  color: var(--sip-accent);
}

.custom-scrollbar::-webkit-scrollbar { width: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }

@keyframes sipPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.18) brightness(1.04); }
}
@keyframes sipBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.06); }
}
.sip-fx-pulse .sip-accent-btn { animation: sipPulse 3s ease-in-out infinite; }
.sip-fx-breathe .sip-accent-btn { animation: sipBreathe 4.8s ease-in-out infinite; }
</style>