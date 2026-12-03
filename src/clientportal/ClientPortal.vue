<template>
  <div class="fixed inset-0 bg-[#f8fafc] overflow-y-auto flex justify-center font-sans text-slate-800 antialiased relative z-0">
    <!-- Ambient blur background -->
    <div class="absolute top-[-15%] left-[-10%] w-[50%] h-[50%] bg-[#58b347]/20 blur-[120px] rounded-full pointer-events-none"></div>
    <div class="absolute bottom-[-15%] right-[-10%] w-[40%] h-[50%] bg-blue-400/10 blur-[120px] rounded-full pointer-events-none"></div>

    <div class="w-full max-w-[1200px] px-4 md:px-8 py-6 md:py-10 relative z-10 flex flex-col min-h-screen">

      <!-- NAGŁÓWEK -->
      <header class="flex items-center justify-between gap-4 mb-8 md:mb-10 animate-fadeIn shrink-0 flex-wrap">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 md:w-14 md:h-14 bg-white rounded-2xl shadow-sm flex items-center justify-center text-[#58b347] border border-slate-100">
            <svg class="w-7 h-7 md:w-8 md:h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.4a1 1 0 0 0 1.4 0l3.7-3.7a1 1 0 0 0 0-1.4l-1.6-1.4a1 1 0 0 0-1.4 0z"/><path d="M11.6 11.6 14.7 6.3"/><path d="M15.8 4.2 11.6 11.6"/><path d="M11.6 11.6 5 21a2 2 0 0 1-2.8-2.8l9.4-6.6"/>
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2.5 flex-wrap">
              <h1 class="font-black text-slate-900 text-2xl md:text-3xl tracking-tight">Witaj w EKOEN</h1>
              <span
                v-if="clientCompanyName"
                class="px-3 py-1 rounded-xl bg-[#58b347]/10 text-[#58b347] border border-[#58b347]/25 text-[11px] font-black uppercase tracking-wider"
              >
                {{ clientCompanyName }}
              </span>
            </div>
            <p class="text-xs md:text-sm font-bold text-slate-500 mt-0.5">
              Centrum Wsparcia i Śledzenia Zgłoszeń Serwisowych
              <span v-if="clientStations.length > 0" class="text-slate-400">• Stacji w opiece: {{ clientStations.length }}</span>
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2.5">
          <button
            type="button"
            :disabled="isLoadingPortal"
            @click="fetchPortalData(false)"
            class="h-12 px-4 bg-white/75 backdrop-blur-md rounded-2xl flex items-center gap-2 text-xs font-extrabold text-slate-600 hover:text-[#58b347] hover:bg-white hover:shadow-md transition-all border border-slate-200/60 cursor-pointer disabled:opacity-50"
            title="Odśwież statusy zgłoszeń"
          >
            <span :class="isLoadingPortal ? 'animate-spin' : ''">↻</span>
            <span class="hidden sm:inline">Odśwież statusy</span>
          </button>

          <button
            type="button"
            @click="emit('logout')"
            class="w-12 h-12 bg-white/75 backdrop-blur-md rounded-2xl flex items-center justify-center text-slate-500 hover:text-red-500 hover:bg-white hover:shadow-md transition-all border border-slate-200/60 group cursor-pointer"
            title="Wyloguj się"
          >
            <svg class="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
          </button>
        </div>
      </header>

      <!-- SIATKA BENTO -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-8 flex-1 content-start animate-slideUp">

        <!-- HERO: SZYBKIE ZGŁASZANIE -->
        <div class="md:col-span-8 lg:col-span-8 bg-gradient-to-br from-[#58b347] to-[#408f31] rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-10 shadow-[0_20px_50px_-15px_rgba(88,179,71,0.4)] text-white flex flex-col justify-between relative overflow-hidden group">
          <svg class="absolute -bottom-16 -right-16 w-80 h-80 text-white opacity-10 rotate-12 group-hover:scale-110 group-hover:rotate-6 transition-transform duration-700 pointer-events-none" fill="currentColor" viewBox="0 0 24 24"><path d="M11.6 11.6 5 21a2 2 0 0 1-2.8-2.8l9.4-6.6"/></svg>

          <div class="relative z-10 mb-8 md:mb-10">
            <div class="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-4 py-2 rounded-xl text-[10px] md:text-xs font-black uppercase tracking-widest mb-4 border border-white/20 shadow-sm">
              <span class="w-2.5 h-2.5 bg-emerald-300 rounded-full animate-pulse shadow-[0_0_10px_rgba(110,231,183,0.8)]"></span>
              {{ detectedQp ? 'Stacja zlokalizowana' : 'Obsługa serwisowa 24/7' }}
            </div>
            <h2 class="text-3xl md:text-5xl font-black tracking-tight mb-3 drop-shadow-sm">
              {{ detectedQp || 'Gotowi do działania' }}
            </h2>
            <p class="text-emerald-50 text-sm md:text-base font-medium max-w-lg leading-relaxed">
              Wybierz rodzaj zgłoszenia poniżej — każde zlecenie możesz śledzić na żywo krok po kroku od diagnozy, przez zamówienie części, aż po wizytę inżyniera.
            </p>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 relative z-10">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              @click="openModal('FORM', cat.id)"
              class="bg-white/10 hover:bg-white/25 backdrop-blur-md border border-white/20 rounded-2xl p-4 text-left transition-all hover:scale-105 active:scale-95 flex flex-col h-full shadow-[0_4px_15px_rgba(0,0,0,0.05)] cursor-pointer"
            >
              <div class="mb-3 bg-white/20 w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shadow-inner p-2.5 md:p-3" v-html="cat.icon"></div>
              <div class="mt-auto">
                <div class="text-[11px] font-bold text-emerald-100 uppercase tracking-wider mb-0.5">{{ cat.sub }}</div>
                <div class="text-[13px] md:text-[14px] font-black tracking-wide">{{ cat.label }}</div>
              </div>
            </button>
          </div>
        </div>

        <!-- SZYBKI CZAT -->
        <button
          type="button"
          @click="openModal('CHAT')"
          class="md:col-span-4 lg:col-span-4 bg-white rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-10 shadow-sm border border-slate-100 flex flex-col items-center justify-center text-center hover:shadow-xl hover:border-emerald-200 transition-all group active:scale-[0.98] relative overflow-hidden cursor-pointer"
        >
          <div class="w-20 h-20 bg-[#f0f7f1] text-[#58b347] rounded-3xl flex items-center justify-center mb-6 group-hover:-translate-y-2 group-hover:shadow-lg group-hover:shadow-emerald-200/50 transition-all duration-300 relative z-10">
            <svg class="w-10 h-10" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          </div>
          <h3 class="text-xl md:text-2xl font-black text-slate-800 tracking-tight mb-2 relative z-10">Wsparcie Online</h3>
          <p class="text-sm font-medium text-slate-500 relative z-10">
            Krótkie pytanie o status stacji lub części? Skontaktuj się bezpośrednio z dyspozytorem EKOEN.
          </p>
        </button>

        <!-- AKTYWNA INTERWENCJA Z PODGLĄDEM ETAPU -->
        <div
          v-if="activeTicket"
          @click="openModal('TICKET_DETAILS', activeTicket)"
          class="md:col-span-5 lg:col-span-5 bg-slate-900 text-white rounded-[2rem] p-6 md:p-8 shadow-xl hover:shadow-2xl cursor-pointer transition-all active:scale-[0.98] flex flex-col justify-between relative overflow-hidden group"
        >
          <div class="absolute right-0 top-0 w-48 h-full bg-gradient-to-l from-emerald-500/20 to-transparent pointer-events-none group-hover:from-emerald-500/30 transition-colors"></div>

          <div class="relative z-10">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-2.5">
                <div class="relative flex items-center justify-center">
                  <span class="w-3 h-3 bg-emerald-400 rounded-full animate-ping absolute"></span>
                  <span class="w-3 h-3 bg-emerald-400 rounded-full relative z-10"></span>
                </div>
                <span class="text-[10px] md:text-xs font-black uppercase tracking-widest text-emerald-400">
                  {{ activeTicket.stageLabel || 'Interwencja w toku' }}
                </span>
              </div>
              <span class="text-[11px] font-mono font-bold text-slate-400">#{{ activeTicket.id }}</span>
            </div>

            <h3 class="text-xl md:text-2xl font-black truncate mb-1.5">{{ activeTicket.title }}</h3>
            <p class="text-xs font-medium text-slate-400 line-clamp-2 mb-4">{{ activeTicket.description }}</p>

            <!-- Mini pasek postępu 5 kroków na karcie -->
            <div class="grid grid-cols-5 gap-1.5 mb-4">
              <div
                v-for="(step, sIdx) in getProgressSteps(activeTicket)"
                :key="step.key"
                class="space-y-1"
              >
                <div
                  class="h-1.5 rounded-full transition-all"
                  :class="step.done ? 'bg-emerald-400' : (step.current ? 'bg-amber-400 animate-pulse' : 'bg-white/15')"
                ></div>
                <div class="text-[8.5px] font-extrabold uppercase tracking-wider truncate" :class="step.done || step.current ? 'text-slate-200' : 'text-slate-500'">
                  {{ sIdx + 1 }}. {{ step.shortLabel }}
                </div>
              </div>
            </div>
          </div>

          <div class="mt-auto pt-2 flex items-center justify-between gap-2 relative z-10 flex-wrap">
            <div class="flex items-center gap-2">
              <span class="bg-white/10 text-white text-[10.5px] font-mono font-black px-3 py-1.5 rounded-lg uppercase backdrop-blur-sm">
                {{ activeTicket.qp }}
              </span>
              <span
                v-if="activeTicket.plannedVisitDate"
                class="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-black px-2.5 py-1 rounded-lg"
              >
                📅 Wizyta: {{ formatDateOnlyPl(activeTicket.plannedVisitDate) }}
              </span>
            </div>
            <span class="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Oś czasu <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
            </span>
          </div>
        </div>

        <!-- LISTA WSZYSTKICH ZGŁOSZEŃ KLIENTA -->
        <div
          class="bg-white rounded-[2rem] p-6 md:p-8 shadow-sm border border-slate-100 flex flex-col min-h-[320px] max-h-[420px] overflow-hidden"
          :class="activeTicket ? 'md:col-span-7 lg:col-span-7' : 'md:col-span-12 lg:col-span-12'"
        >
          <div class="flex justify-between items-center gap-3 mb-5 shrink-0 flex-wrap">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <h3 class="text-sm md:text-base font-black uppercase tracking-widest text-slate-800">
                Twoje Zgłoszenia ({{ historyList.length }})
              </h3>
            </div>
            <span class="text-[11px] font-bold text-slate-400">Kliknij zgłoszenie, aby sprawdzić pełną oś czasu</span>
          </div>

          <div v-if="isLoadingPortal && historyList.length === 0" class="flex-1 flex items-center justify-center text-xs font-bold text-slate-400 animate-pulse">
            Pobieranie historii zgłoszeń i osi czasu...
          </div>

          <div v-else-if="historyList.length === 0" class="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-1">
            <div class="text-sm font-black text-slate-600">Brak zarejestrowanych zgłoszeń</div>
            <p class="text-xs font-medium text-slate-400">Gdy utworzysz zgłoszenie dla stacji ładowania, jego status i historia pojawią się w tym miejscu.</p>
          </div>

          <div v-else class="flex flex-col gap-3 overflow-y-auto custom-scrollbar pr-2 pb-2">
            <div
              v-for="ticket in historyList"
              :key="ticket.id"
              @click="openModal('TICKET_DETAILS', ticket)"
              class="flex items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100 hover:border-[#58b347]/40 hover:bg-white hover:shadow-sm transition-all cursor-pointer group"
            >
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  <span class="text-[10.5px] font-mono font-black text-slate-500 uppercase">#{{ ticket.id }}</span>
                  <span class="text-[10px] font-bold text-slate-300">•</span>
                  <span class="text-[10.5px] font-mono font-black text-[#58b347]">{{ ticket.qp }}</span>
                  <span
                    v-if="ticket.plannedVisitDate && ticket.status !== 'RESOLVED'"
                    class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[9.5px] font-mono font-black"
                  >
                    Wizyta: {{ formatDateOnlyPl(ticket.plannedVisitDate) }}
                  </span>
                </div>
                <div class="text-sm font-bold text-slate-800 truncate group-hover:text-[#58b347] transition-colors">
                  {{ ticket.title }}
                </div>
                <div class="text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                  Etap: <strong class="text-slate-600">{{ ticket.stageLabel || 'Zgłoszone' }}</strong>
                </div>
              </div>

              <div class="shrink-0 flex items-center gap-3">
                <span class="text-[10.5px] font-mono font-bold text-slate-400 hidden sm:block">
                  {{ formatStampPl(ticket.createdAt) }}
                </span>
                <span
                  v-if="ticket.status === 'RESOLVED'"
                  class="text-[10px] font-black text-emerald-700 uppercase tracking-wider bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-200"
                >
                  Zakończone
                </span>
                <span
                  v-else-if="ticket.status === 'NEW'"
                  class="text-[10px] font-black text-blue-600 uppercase tracking-wider bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200"
                >
                  Przyjęte
                </span>
                <span
                  v-else
                  class="text-[10px] font-black text-amber-700 uppercase tracking-wider bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200"
                >
                  W realizacji
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- ========================================== -->
    <!-- MODALE PORTALU KLIENTA                     -->
    <!-- ========================================== -->
    <Transition name="modal">
      <div v-if="activeModal" class="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-6">
        <div class="absolute inset-0 bg-slate-900/45 backdrop-blur-sm modal-bg" @click="closeModal"></div>

        <div
          class="bg-white w-full rounded-t-[2rem] md:rounded-[2.5rem] shadow-2xl relative z-10 flex flex-col overflow-hidden modal-content"
          :class="activeModal === 'FORM'
            ? 'max-w-[900px] h-[95vh] md:h-auto md:max-h-[92vh]'
            : (activeModal === 'TICKET_DETAILS' ? 'max-w-[740px] h-[90vh] md:h-[82vh]' : 'max-w-[600px] h-[85vh] md:h-[75vh]')"
        >
          <!-- PASEK GÓRNY MODALA -->
          <div class="px-6 md:px-8 py-5 border-b border-slate-100 flex justify-between items-center bg-white shrink-0">
            <div>
              <h3 class="text-base md:text-lg font-black uppercase tracking-widest text-slate-800 flex items-center gap-3">
                <div v-if="activeModal === 'FORM'" class="w-6 h-6 md:w-7 md:h-7 text-[#58b347]" v-html="selectedCategoryData?.icon"></div>
                <div v-if="activeModal === 'CHAT'" class="w-10 h-10 bg-[#f0f7f1] rounded-xl flex items-center justify-center text-[#58b347]">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                </div>
                <div v-if="activeModal === 'TICKET_DETAILS'" class="w-10 h-10 bg-[#f0f7f1] rounded-xl flex items-center justify-center text-[#58b347] font-mono text-xs font-black">
                  QP
                </div>
                <span>{{ modalTitle }}</span>
              </h3>
              <p v-if="activeModal === 'FORM'" class="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                Kategoria: <span class="text-[#58b347]">{{ selectedCategoryData?.label }}</span>
              </p>
              <p v-if="activeModal === 'TICKET_DETAILS' && selectedTicket" class="text-[11px] font-mono font-bold text-slate-400 mt-0.5">
                Zgłoszenie #{{ selectedTicket.id }} • Stacja {{ selectedTicket.qp }}
              </p>
              <p v-if="activeModal === 'CHAT'" class="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Dyspozytor EKOEN
              </p>
            </div>
            <button type="button" @click="closeModal" class="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors border border-slate-200 cursor-pointer">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <!-- ZAWARTOŚĆ: FORMULARZ NOWEGO ZGŁOSZENIA -->
          <div v-if="activeModal === 'FORM'" class="p-6 md:p-8 overflow-y-auto custom-scrollbar flex-1 bg-slate-50">
            <datalist id="portalClientStationsList">
              <option v-for="st in clientStations" :key="st.qp" :value="st.qp">
                {{ [st.city, st.street, st.model].filter(Boolean).join(' • ') }}
              </option>
            </datalist>

            <form @submit.prevent="submitTicket" class="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              <div class="space-y-6">
                <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2 mb-4">Stacja ładowania</h4>
                  <div class="space-y-4">
                    <div>
                      <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">Numer Stacji (QP) *</label>
                      <input
                        type="text"
                        list="portalClientStationsList"
                        v-model="form.qp"
                        placeholder="np. QP-20536"
                        class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold font-mono text-slate-800 focus:outline-none focus:border-[#58b347] transition-colors"
                        required
                      />
                    </div>
                    <div>
                      <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">Złącze / Element</label>
                      <select v-model="form.evse" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-700 focus:outline-none focus:border-[#58b347] transition-colors">
                        <option value="ALL">Cała Stacja / Nie dotyczy</option>
                        <option value="CCS1">Złącze 1 (CCS)</option>
                        <option value="CCS2">Złącze 2 (CCS)</option>
                        <option value="AC">Złącze AC / CHAdeMO</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                  <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2 mb-4">Osoba zgłaszająca</h4>
                  <div class="space-y-4">
                    <div>
                      <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">Imię i Nazwisko *</label>
                      <input type="text" v-model="form.contact_name" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold transition-colors focus:border-[#58b347] focus:outline-none" required />
                    </div>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">Telefon *</label>
                        <input type="tel" v-model="form.contact_phone" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold transition-colors focus:border-[#58b347] focus:outline-none" required />
                      </div>
                      <div>
                        <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">E-mail *</label>
                        <input type="email" v-model="form.contact_email" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold transition-colors focus:border-[#58b347] focus:outline-none" required />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div class="space-y-6 flex flex-col">
                <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex-1 flex flex-col">
                  <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2 mb-4">Szczegóły zgłoszenia</h4>
                  <div class="mb-4">
                    <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">Krótki Tytuł *</label>
                    <input type="text" v-model="form.title" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold text-slate-800 focus:outline-none focus:border-[#58b347] transition-colors" placeholder="np. Błąd izolacji złącza CCS 1" required />
                  </div>
                  <div class="flex-1 flex flex-col mb-4">
                    <label class="block text-[11px] font-black uppercase tracking-widest text-slate-600 mb-1.5">Opis sytuacji *</label>
                    <textarea v-model="form.description" class="w-full flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium resize-none custom-scrollbar focus:outline-none focus:border-[#58b347] min-h-[120px]" placeholder="Opisz objawy lub komunikaty na ekranie ładowarki..." required></textarea>
                  </div>
                  <div class="border-t border-slate-100 pt-4">
                    <label class="flex justify-center w-full h-16 px-4 transition bg-slate-50 border-2 border-slate-200 border-dashed rounded-xl cursor-pointer hover:border-[#58b347] hover:bg-[#f0f7f1] items-center gap-3">
                      <svg class="w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      <span class="text-[11px] font-bold text-slate-500 uppercase tracking-widest">Załącz zdjęcie ze stacji</span>
                      <input type="file" @change="handleFileUpload" class="hidden" accept="image/*" multiple />
                    </label>
                    <div v-if="form.files.length > 0" class="flex gap-2 mt-3 overflow-x-auto custom-scrollbar pb-2">
                      <div v-for="(file, idx) in form.files" :key="idx" class="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden border border-slate-200 shadow-sm group">
                        <img :src="file.preview" class="w-full h-full object-cover" />
                        <button type="button" @click.prevent="removeFile(idx)" class="absolute inset-0 bg-red-500/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity backdrop-blur-sm cursor-pointer">
                          ✕
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  :disabled="isSubmittingTicket"
                  class="w-full flex items-center justify-center gap-2 px-6 py-5 rounded-2xl bg-[#58b347] hover:bg-[#499b3a] disabled:opacity-55 text-white text-[13px] font-black uppercase tracking-widest shadow-xl shadow-[#58b347]/20 transition-all active:scale-[0.98] cursor-pointer"
                >
                  <span>{{ isSubmittingTicket ? 'REJESTROWANIE ZGŁOSZENIA...' : 'WYŚLIJ ZGŁOSZENIE DO SERWISU' }}</span>
                  <svg v-if="!isSubmittingTicket" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                </button>
              </div>
            </form>
          </div>

          <!-- ZAWARTOŚĆ: SZYBKI CZAT Z CENTRALĄ -->
          <div v-if="activeModal === 'CHAT'" class="flex-1 flex flex-col bg-[#f8fafc] overflow-hidden">
            <div ref="chatContainer" class="flex-1 overflow-y-auto p-5 md:p-8 flex flex-col gap-4 custom-scrollbar">
              <template v-for="msg in generalChatMessages" :key="msg.id">
                <div v-if="msg.sender === 'TECH'" class="flex gap-3 max-w-[85%] self-start">
                  <div class="w-8 h-8 rounded-full bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#58b347] font-black text-[11px] shrink-0">E</div>
                  <div class="bg-white border border-slate-200/60 rounded-2xl rounded-tl-sm p-4 shadow-sm">
                    <div class="text-[10px] font-black text-[#58b347] mb-1 uppercase tracking-wider">Centrum Wsparcia EKOEN</div>
                    <p class="text-[13px] font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">{{ msg.text }}</p>
                    <div class="text-[10px] font-mono font-bold text-slate-400 mt-1.5">{{ msg.time }}</div>
                  </div>
                </div>
                <div v-else class="max-w-[85%] self-end">
                  <div class="bg-slate-800 text-white rounded-2xl rounded-tr-sm p-4 shadow-md">
                    <p class="text-[13px] font-medium leading-relaxed whitespace-pre-wrap">{{ msg.text }}</p>
                    <div class="text-[10px] font-mono font-bold text-slate-400 mt-1.5 text-right">{{ msg.time }}</div>
                  </div>
                </div>
              </template>
            </div>

            <div class="p-4 bg-white border-t border-slate-100 shrink-0 pb-safe">
              <div class="flex gap-2 items-end bg-slate-50 border border-slate-200 p-1.5 rounded-2xl focus-within:border-[#58b347] transition-colors">
                <textarea v-model="newGeneralMessage" @keydown.enter.exact.prevent="sendGeneralMessage" rows="1" class="flex-1 bg-transparent px-3 py-2.5 text-[13px] font-medium text-slate-700 focus:outline-none resize-none max-h-24 custom-scrollbar" placeholder="Wpisz wiadomość do dyspozytora..."></textarea>
                <button type="button" @click="sendGeneralMessage" :disabled="!newGeneralMessage.trim()" class="w-10 h-10 shrink-0 bg-[#58b347] text-white rounded-xl flex items-center justify-center hover:bg-[#499b3a] shadow-sm disabled:opacity-50 transition-all cursor-pointer">
                  <svg class="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                </button>
              </div>
            </div>
          </div>

          <!-- ========================================================== -->
          <!-- ZAWARTOŚĆ: SZCZEGÓŁY ZGŁOSZENIA + OŚ CZASU REALIZACJI       -->
          <!-- ========================================================== -->
          <div v-if="activeModal === 'TICKET_DETAILS' && selectedTicket" class="flex-1 flex flex-col bg-slate-50 overflow-hidden">
            <div class="p-5 md:p-8 flex-1 overflow-y-auto custom-scrollbar space-y-6">

              <!-- 1. Pasek 5 głównych kroków realizacji (jak śledzenie przesyłki) -->
              <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4">
                <div class="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Aktualny etap obsługi</div>
                    <div class="text-sm font-black text-slate-800 mt-0.5 flex items-center gap-2 flex-wrap">
                      <span>{{ selectedTicket.stageLabel || 'Zgłoszenie przyjęte' }}</span>
                      <span
                        v-if="selectedTicket.plannedVisitDate && selectedTicket.status !== 'RESOLVED'"
                        class="px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[10.5px] font-mono font-black"
                      >
                        📅 Planowana wizyta: {{ formatDateOnlyPl(selectedTicket.plannedVisitDate) }}
                      </span>
                    </div>
                  </div>

                  <a
                    v-if="selectedTicket.reportUrl"
                    :href="selectedTicket.reportUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="px-3.5 py-2 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[11px] font-black uppercase tracking-wider shadow-xs transition-colors"
                  >
                    Pobierz Protokół PDF ↗
                  </a>
                </div>

                <!-- Wizualny stepper 5 kroków -->
                <div class="grid grid-cols-5 gap-2 pt-1">
                  <div
                    v-for="(st, idx) in getProgressSteps(selectedTicket)"
                    :key="st.key"
                    class="flex flex-col gap-1.5"
                  >
                    <div class="flex items-center gap-1.5">
                      <span
                        class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-black shrink-0 border transition-colors"
                        :class="st.done
                          ? 'bg-[#58b347] text-white border-[#58b347]'
                          : (st.current
                            ? 'bg-amber-50 text-amber-600 border-amber-400 ring-2 ring-amber-200'
                            : 'bg-slate-100 text-slate-400 border-slate-200')"
                      >
                        {{ st.done ? '✓' : idx + 1 }}
                      </span>
                      <div
                        v-if="idx < 4"
                        class="h-1 flex-1 rounded-full"
                        :class="st.done ? 'bg-[#58b347]' : 'bg-slate-200'"
                      ></div>
                    </div>
                    <div class="text-[10px] font-extrabold leading-tight" :class="st.done || st.current ? 'text-slate-800' : 'text-slate-400'">
                      {{ st.label }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- 2. Opis zgłoszonego problemu -->
              <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <div class="flex items-center justify-between border-b border-slate-100 pb-2 mb-3">
                  <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400">Zgłoszony Problem</h4>
                  <span class="text-[11px] font-mono font-bold text-slate-400">{{ formatStampPl(selectedTicket.createdAt) }}</span>
                </div>
                <div class="text-base font-black text-slate-800 mb-2">{{ selectedTicket.title }}</div>
                <div class="text-[13px] font-medium text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-100 whitespace-pre-wrap">{{ selectedTicket.description || '-' }}</div>
              </div>

              <!-- 3. Chronologiczna oś czasu wszystkich zarejestrowanych zdarzeń i statusów -->
              <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
                <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-100 pb-2.5 mb-5">
                  Oś Czasu Realizacji Zgłoszenia ({{ (selectedTicket.timeline || []).length }})
                </h4>

                <div class="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  <div
                    v-for="(item, tIdx) in (selectedTicket.timeline || [])"
                    :key="tIdx"
                    class="relative"
                  >
                    <!-- Punkt na osi -->
                    <div
                      class="absolute -left-6 top-1 w-6 h-6 rounded-full border-4 border-white shadow-xs flex items-center justify-center"
                      :class="getTimelineDotClass(item.stage, tIdx === (selectedTicket.timeline.length - 1))"
                    ></div>

                    <div
                      class="p-3.5 rounded-2xl border transition-colors"
                      :class="tIdx === (selectedTicket.timeline.length - 1)
                        ? 'bg-[#f0f7f1]/60 border-[#58b347]/35'
                        : 'bg-slate-50/80 border-slate-200/75'"
                    >
                      <div class="flex items-center justify-between gap-2 flex-wrap mb-1">
                        <span class="text-xs font-black uppercase tracking-wider" :class="getTimelineTitleClass(item.stage)">
                          {{ item.title }}
                        </span>
                        <span v-if="item.at" class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10.5px] font-mono font-bold text-slate-500">
                          {{ formatStampPl(item.at) }}
                        </span>
                      </div>

                      <p v-if="item.desc" class="text-xs font-medium text-slate-600 leading-relaxed">
                        {{ item.desc }}
                      </p>

                      <div v-if="item.pdfUrl" class="mt-2">
                        <a
                          :href="item.pdfUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="inline-flex items-center gap-1 text-[11px] font-black text-[#58b347] hover:underline"
                        >
                          <span>Otwórz dokument PDF ↗</span>
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>
    </Transition>

    <!-- TOAST POWIADOMIEŃ PORTALU -->
    <div
      v-if="portalToast"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] px-6 py-3.5 rounded-full bg-slate-900 text-white text-xs font-black uppercase tracking-widest shadow-2xl animate-fadeIn"
    >
      {{ portalToast }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue'

const props = defineProps({
  userEmail: { type: String, default: '' },
  isGuest: { type: Boolean, default: false }
})

const emit = defineEmits(['logout'])

const detectedQp = ref('')
const clientCompanyName = ref('')
const clientStations = ref([])
const historyList = ref([])
const isLoadingPortal = ref(false)
const isSubmittingTicket = ref(false)
const portalToast = ref('')
const activeModal = ref(null)
const selectedTicket = ref(null)

const showPortalToast = (msg) => {
  portalToast.value = msg
  setTimeout(() => { portalToast.value = '' }, 3200)
}

const categories = [
  {
    id: 'AWARIA',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>`,
    label: 'Awaria', sub: 'Zgłoś usterkę'
  },
  {
    id: 'URUCHOMIENIE',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"></path><line x1="12" y1="2" x2="12" y2="12"></line></svg>`,
    label: 'Start', sub: 'Uruchomienie'
  },
  {
    id: 'PRZEGLAD',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect><path d="M9 14l2 2 4-4"></path></svg>`,
    label: 'Przegląd', sub: 'Okresowy'
  },
  {
    id: 'JAKOSC',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="M9 12l2 2 4-4"></path></svg>`,
    label: 'Jakość', sub: 'Uwagi'
  },
  {
    id: 'OFERTA',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>`,
    label: 'Oferta', sub: 'Zapytanie'
  }
]

const form = ref({
  category: 'AWARIA',
  qp: '',
  evse: 'ALL',
  contact_name: '',
  contact_phone: '',
  contact_email: props.userEmail || '',
  title: '',
  description: '',
  files: []
})

const selectedCategoryData = computed(() => categories.find(c => c.id === form.value.category))
const activeTicket = computed(() => historyList.value.find(t => t.status !== 'RESOLVED') || null)

const modalTitle = computed(() => {
  if (activeModal.value === 'FORM') return 'Utwórz Zgłoszenie'
  if (activeModal.value === 'CHAT') return 'Centrum Wsparcia'
  if (activeModal.value === 'TICKET_DETAILS') return 'Śledzenie Zgłoszenia'
  return ''
})

const isGasEnv = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runPortalGas = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler((raw) => {
        try {
          resolve(typeof raw === 'string' ? JSON.parse(raw) : raw)
        } catch (e) {
          reject(e)
        }
      })
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

const DEMO_FALLBACK_TICKETS = [
  {
    id: 'EKO-2026-042',
    qp: 'QP-10288',
    title: 'Uszkodzone złącze CCS 1 — błąd blokady wtyczki',
    description: 'Po podłączeniu pojazdu stacja przerywa inicjalizację sesji ładowania na złączu nr 1.',
    status: 'IN_PROGRESS',
    stageLabel: 'Zaplanowano wizytę serwisową',
    plannedVisitDate: '2026-12-07',
    reportUrl: '',
    createdAt: '2026-12-01 09:20',
    timeline: [
      { stage: 'CREATED', title: 'Zgłoszenie przyjęte', desc: 'Zarejestrowano zgłoszenie w Centrum Wsparcia EKOEN.', at: '2026-12-01 09:20' },
      { stage: 'TECH_ASSIGNED', title: 'Przypisano inżyniera serwisu', desc: 'Sprawa została przekazana do realizacji przez inżyniera serwisu.', at: '2026-12-01 10:05' },
      { stage: 'DIAGNOSIS', title: 'Diagnoza techniczna', desc: 'Zdalna weryfikacja logów wykazała konieczność wymiany rygla złącza CCS.', at: '2026-12-01 13:40' },
      { stage: 'PARTS_ORDERED', title: 'Zamówiono części zamienne', desc: 'Złożono zamówienie na moduł blokady złącza CCS Combo 2.', at: '2026-12-02 08:50' },
      { stage: 'VISIT_SCHEDULED', title: 'Zaplanowano wizytę serwisową', desc: 'Wyznaczono termin wizyty inżyniera na stacji: 2026-12-07.', at: '2026-12-03 11:10', extraDate: '2026-12-07' }
    ]
  },
  {
    id: 'EKO-2026-019',
    qp: 'QP-10294',
    title: 'Brak autoryzacji kart RFID',
    description: 'Stacja wyświetla komunikat błędu odczytu kart flotowych.',
    status: 'RESOLVED',
    stageLabel: 'Zgłoszenie zamknięte',
    plannedVisitDate: '2026-11-19',
    reportUrl: '',
    createdAt: '2026-11-17 11:15',
    timeline: [
      { stage: 'CREATED', title: 'Zgłoszenie przyjęte', desc: 'Zarejestrowano zgłoszenie w Centrum Wsparcia EKOEN.', at: '2026-11-17 11:15' },
      { stage: 'DIAGNOSIS', title: 'Diagnoza techniczna', desc: 'Zweryfikowano układ czytnika RFID oraz konfigurację modemu.', at: '2026-11-18 09:30' },
      { stage: 'VISIT_SCHEDULED', title: 'Zaplanowano wizytę serwisową', desc: 'Wyznaczono termin wizyty inżyniera na stacji: 2026-11-19.', at: '2026-11-18 14:00' },
      { stage: 'PARTS_REPLACED', title: 'Wymiana podzespołów serwisowych', desc: 'Zamontowano nowy moduł czytnika RFID i wykonano aktualizację firmware.', at: '2026-11-19 12:45' },
      { stage: 'RESOLVED', title: 'Zgłoszenie zamknięte', desc: 'Interwencja serwisowa zakończona, stacja przywrócona do pracy.', at: '2026-11-19 15:20' }
    ]
  }
]

const getCacheKey = () => `CACHE_CLIENT_PORTAL_${String(props.userEmail || 'guest').toLowerCase()}`

const fetchPortalData = async (silent = false) => {
  if (!silent) isLoadingPortal.value = true
  try {
    if (isGasEnv()) {
      const res = await runPortalGas('getClientPortalData', detectedQp.value)
      if (res && res.success) {
        clientCompanyName.value = res.clientName || ''
        clientStations.value = Array.isArray(res.stations) ? res.stations : []
        historyList.value = Array.isArray(res.tickets) ? res.tickets : []
        if (!form.value.qp && clientStations.value.length === 1) {
          form.value.qp = clientStations.value[0].qp
        }
        if (selectedTicket.value) {
          const refreshed = historyList.value.find(t => t.id === selectedTicket.value.id)
          if (refreshed) selectedTicket.value = refreshed
        }
        try {
          localStorage.setItem(getCacheKey(), JSON.stringify({
            clientName: clientCompanyName.value,
            stations: clientStations.value,
            tickets: historyList.value
          }))
        } catch (_) {}
      }
    } else if (historyList.value.length === 0) {
      historyList.value = DEMO_FALLBACK_TICKETS
    }
  } catch (_) {
    if (historyList.value.length === 0 && !isGasEnv()) {
      historyList.value = DEMO_FALLBACK_TICKETS
    }
  } finally {
    isLoadingPortal.value = false
  }
}

// Wyliczanie 5 kroków paska postępu dla dowolnego zgłoszenia
const getProgressSteps = (ticket) => {
  const stages = new Set((ticket?.timeline || []).map(x => String(x.stage || '')))
  const isResolved = ticket?.status === 'RESOLVED' || stages.has('RESOLVED') || stages.has('WORK_DONE')
  const hasVisitOrWork = isResolved || stages.has('VISIT_SCHEDULED') || stages.has('IN_PROGRESS') || stages.has('PARTS_REPLACED') || stages.has('REPORT_READY')
  const hasPartsOrPlan = hasVisitOrWork || Array.from(stages).some(s => s.startsWith('PARTS_') || s.startsWith('OFFER_') || s === 'QUEUED_FOR_EXEC')
  const hasDiag = hasPartsOrPlan || stages.has('DIAGNOSIS') || stages.has('TECH_ASSIGNED')
  const hasPartsStage = Array.from(stages).some(s => s.startsWith('PARTS_'))

  const rawSteps = [
    { key: 'NEW', shortLabel: 'Przyjęte', label: 'Zgłoszenie przyjęte', reached: true },
    { key: 'DIAG', shortLabel: 'Diagnoza', label: 'Weryfikacja i diagnoza', reached: hasDiag },
    { key: 'PARTS', shortLabel: hasPartsStage ? 'Części' : 'Planowanie', label: hasPartsStage ? 'Zamówienie części' : 'Skierowano do planu', reached: hasPartsOrPlan },
    { key: 'VISIT', shortLabel: 'Wizyta', label: ticket?.plannedVisitDate ? `Wizyta (${formatDateOnlyPl(ticket.plannedVisitDate)})` : 'Wizyta serwisowa', reached: hasVisitOrWork },
    { key: 'DONE', shortLabel: 'Gotowe', label: 'Zakończono naprawę', reached: isResolved }
  ]

  let lastReachedIdx = 0
  rawSteps.forEach((s, i) => { if (s.reached) lastReachedIdx = i })

  return rawSteps.map((s, i) => ({
    ...s,
    done: isResolved ? true : i < lastReachedIdx,
    current: !isResolved && i === lastReachedIdx
  }))
}

const formatStampPl = (raw) => {
  const s = String(raw || '').trim()
  if (!s) return ''
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:\s+(\d{2}:\d{2}))?/)
  if (m) return `${m[3]}.${m[2]}.${m[1]}${m[4] ? `, ${m[4]}` : ''}`
  return s
}

const formatDateOnlyPl = (raw) => {
  const s = String(raw || '').trim().slice(0, 10)
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : s
}

const getTimelineDotClass = (stage, isLatest) => {
  const st = String(stage || '')
  if (st === 'RESOLVED' || st === 'WORK_DONE' || st === 'REPORT_READY') return 'bg-[#58b347]'
  if (st === 'CANCELLED') return 'bg-rose-500'
  if (st === 'VISIT_SCHEDULED' || st === 'IN_PROGRESS') return 'bg-sky-500'
  if (st.startsWith('PARTS_') || st.startsWith('OFFER_')) return 'bg-amber-500'
  return isLatest ? 'bg-[#58b347]' : 'bg-slate-400'
}

const getTimelineTitleClass = (stage) => {
  const st = String(stage || '')
  if (st === 'RESOLVED' || st === 'WORK_DONE') return 'text-[#58b347]'
  if (st === 'CANCELLED') return 'text-rose-600'
  if (st === 'VISIT_SCHEDULED') return 'text-sky-700'
  if (st.startsWith('PARTS_')) return 'text-amber-700'
  return 'text-slate-800'
}

onMounted(() => {
  const urlParams = new URLSearchParams(window.location.search)
  const qpParam = urlParams.get('qp')
  if (qpParam) {
    detectedQp.value = qpParam.toUpperCase()
    form.value.qp = detectedQp.value
  }
  if (props.userEmail && !form.value.contact_email) {
    form.value.contact_email = props.userEmail
  }

  try {
    const cached = JSON.parse(localStorage.getItem(getCacheKey()) || 'null')
    if (cached) {
      if (cached.clientName) clientCompanyName.value = cached.clientName
      if (Array.isArray(cached.stations)) clientStations.value = cached.stations
      if (Array.isArray(cached.tickets)) historyList.value = cached.tickets
    }
  } catch (_) {}

  fetchPortalData(historyList.value.length > 0)
})

const openModal = (type, data = null) => {
  if (type === 'FORM' && data) {
    form.value.category = data
    if (detectedQp.value && !form.value.qp) form.value.qp = detectedQp.value
  }
  if (type === 'TICKET_DETAILS' && data) selectedTicket.value = data
  activeModal.value = type
  if (type === 'CHAT') setTimeout(scrollToBottomChat, 100)
}

const closeModal = () => {
  activeModal.value = null
  setTimeout(() => { selectedTicket.value = null }, 350)
}

const compressClientPhoto = (file, maxWidth = 1280) =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let w = img.width
        let h = img.height
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w)
          w = maxWidth
        }
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78)
        resolve({ name: file.name || `foto_${Date.now()}.jpg`, mimeType: 'image/jpeg', data: dataUrl, preview: dataUrl })
      }
      img.onerror = () => resolve({ name: file.name, mimeType: file.type, data: ev.target.result, preview: ev.target.result })
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })

const handleFileUpload = async (event) => {
  const files = Array.from(event.target.files || []).slice(0, 5)
  for (const f of files) {
    const compressed = await compressClientPhoto(f)
    form.value.files.push(compressed)
  }
  event.target.value = ''
}

const removeFile = (idx) => form.value.files.splice(idx, 1)

const submitTicket = async () => {
  if (isSubmittingTicket.value) return
  isSubmittingTicket.value = true

  try {
    if (isGasEnv()) {
      const res = await runPortalGas('submitClientPortalTicket', {
        category: form.value.category,
        qp: form.value.qp,
        evse: form.value.evse,
        contact_name: form.value.contact_name,
        contact_phone: form.value.contact_phone,
        contact_email: form.value.contact_email,
        title: form.value.title,
        description: form.value.description,
        attachments: form.value.files.map(f => ({ name: f.name, mimeType: f.mimeType, data: f.data }))
      })

      if (!res || !res.success) {
        showPortalToast(res?.error || 'Nie udało się wysłać zgłoszenia.')
        return
      }

      if (res.ticket) {
        historyList.value = [res.ticket, ...historyList.value]
        selectedTicket.value = res.ticket
        activeModal.value = 'TICKET_DETAILS'
      } else {
        closeModal()
      }
      showPortalToast(`Przyjęto zgłoszenie #${res.ticket?.id || ''}!`)
    } else {
      const now = new Date()
      const pad = n => String(n).padStart(2, '0')
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
      const createdLocal = {
        id: `EKO-${now.getFullYear()}-${Math.floor(Math.random() * 899 + 100)}`,
        qp: form.value.qp.toUpperCase(),
        title: form.value.title,
        description: form.value.description,
        status: 'NEW',
        stageLabel: 'Zgłoszenie przyjęte',
        plannedVisitDate: '',
        reportUrl: '',
        createdAt: stamp,
        timeline: [{ stage: 'CREATED', title: 'Zgłoszenie przyjęte', desc: 'Zarejestrowano zgłoszenie w Centrum Wsparcia EKOEN.', at: stamp }]
      }
      historyList.value = [createdLocal, ...historyList.value]
      selectedTicket.value = createdLocal
      activeModal.value = 'TICKET_DETAILS'
      showPortalToast(`Zarejestrowano zgłoszenie #${createdLocal.id}`)
    }

    form.value.title = ''
    form.value.description = ''
    form.value.files = []
  } catch (err) {
    showPortalToast(err?.message || 'Błąd komunikacji z serwerem.')
  } finally {
    isSubmittingTicket.value = false
  }
}

// --- SZYBKI CZAT Z DYSPOZYTOREM (ZAPISYWANY DO sys_feedback) ---
const generalChatMessages = ref([
  { id: 1, sender: 'TECH', text: 'Dzień dobry! W czym możemy dziś pomóc? Jeśli pytanie dotyczy konkretnej ładowarki, podaj proszę jej numer QP.', time: 'Online' }
])
const newGeneralMessage = ref('')
const chatContainer = ref(null)

const scrollToBottomChat = () => {
  if (chatContainer.value) {
    chatContainer.value.scrollTop = chatContainer.value.scrollHeight
  }
}

const sendGeneralMessage = async () => {
  const cleanText = newGeneralMessage.value.trim()
  if (!cleanText) return

  const now = new Date()
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  generalChatMessages.value.push({ id: Date.now(), sender: 'USER', text: cleanText, time: timeStr })
  newGeneralMessage.value = ''
  await nextTick()
  scrollToBottomChat()

  if (isGasEnv() && props.userEmail) {
    try {
      await runPortalGas('sendFeedbackMessage', {
        targetUserEmail: props.userEmail,
        userEmail: props.userEmail,
        authorEmail: props.userEmail,
        actorLabel: clientCompanyName.value ? `${clientCompanyName.value} (${props.userEmail})` : props.userEmail,
        senderRole: 'USER',
        text: `[PORTAL KLIENTA] ${cleanText}`
      })
    } catch (_) {}
  }

  setTimeout(async () => {
    generalChatMessages.value.push({
      id: Date.now() + 1,
      sender: 'TECH',
      text: 'Dziękujemy — wiadomość trafiła bezpośrednio na pulpit dyspozytora EKOEN.',
      time: timeStr
    })
    await nextTick()
    scrollToBottomChat()
  }, 700)
}
</script>

<style scoped>
.pb-safe { padding-bottom: env(safe-area-inset-bottom, 16px); }

.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.3); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.5); }

.animate-fadeIn { animation: fadeIn 0.35s ease-out forwards; }
.animate-slideUp { animation: slideUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) forwards; }

@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes slideUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }

.modal-enter-active,
.modal-leave-active { transition: opacity 0.28s ease; }
.modal-enter-active .modal-bg,
.modal-leave-active .modal-bg { transition: opacity 0.28s ease; }
.modal-enter-active .modal-content,
.modal-leave-active .modal-content { transition: transform 0.36s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.28s ease; }

.modal-enter-from,
.modal-leave-to { opacity: 0; }
.modal-enter-from .modal-bg,
.modal-leave-to .modal-bg { opacity: 0; }
.modal-enter-from .modal-content { transform: translateY(36px) scale(0.97); opacity: 0; }
.modal-leave-to .modal-content { transform: translateY(18px) scale(0.98); opacity: 0; }
</style>