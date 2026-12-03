<template>
  <div
    class="fixed inset-0 overflow-y-auto flex justify-center font-sans text-slate-800 antialiased relative z-0"
    style="background-color: #eef2f6; color: #1e293b;"
    @paste="handlePortalPaste"
  >
    <!-- Subtelna poświata w tle dla głębi kart -->
    <div
      class="fixed inset-x-0 top-0 h-72 pointer-events-none z-0"
      style="background: radial-gradient(ellipse 70% 100% at 25% 0%, rgba(88, 179, 71, 0.10), transparent 70%);"
    ></div>

    <div class="w-full max-w-[1220px] px-4 md:px-8 py-6 md:py-9 relative z-10 flex flex-col min-h-screen">

      <!-- NAGŁÓWEK W KONTRASTOWEJ BELCE -->
      <header class="bg-white border border-slate-200/95 shadow-[0_6px_24px_-6px_rgba(15,23,42,0.06)] rounded-3xl px-5 md:px-7 py-4 flex items-center justify-between gap-4 mb-6 md:mb-8 animate-fadeIn shrink-0 flex-wrap">
        <div class="flex items-center gap-4">
          <div class="w-12 h-12 bg-[#eaf5e9] rounded-2xl flex items-center justify-center border border-[#58b347]/30 shrink-0">
            <svg viewBox="0 0 200 200" class="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg">
              <circle cx="100" cy="100" r="90" stroke="#58b347" stroke-width="12" />
              <circle cx="100" cy="100" r="70" fill="#58b347" />
              <path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="#ffffff" />
            </svg>
          </div>
          <div>
            <div class="flex items-center gap-2.5 flex-wrap">
              <h1 class="font-black text-slate-900 text-xl md:text-2xl tracking-tight">
                Witaj w EKO<span class="text-[#58b347]">EN</span>
              </h1>
              <span
                v-if="clientCompanyName"
                class="px-2.5 py-0.5 rounded-lg bg-[#eaf5e9] text-[#2c6623] border border-[#58b347]/30 text-[10.5px] font-black uppercase tracking-wider"
              >
                {{ clientCompanyName }}
              </span>
            </div>
            <p class="text-xs font-bold text-slate-500 mt-0.5">
              Centrum Zleceń Serwisowych i Śledzenia Realizacji
              <span v-if="clientStations.length > 0" class="text-slate-400">• Stacji w opiece: {{ clientStations.length }}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="emit('logout')"
          class="h-11 px-4 bg-slate-100 hover:bg-red-50 rounded-2xl flex items-center gap-2 text-xs font-extrabold text-slate-600 hover:text-red-600 border border-slate-200 hover:border-red-200 transition-all group cursor-pointer shrink-0"
          title="Wyloguj się"
        >
          <span class="hidden sm:inline">Wyloguj</span>
          <svg class="w-4 h-4 group-hover:translate-x-0.5 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/></svg>
        </button>
      </header>

      <!-- SIATKA BENTO -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6 flex-1 content-start animate-slideUp">

        <!-- HERO: ZAKŁADANIE ZLECENIA EKOEN -->
        <div class="md:col-span-8 lg:col-span-8 bg-gradient-to-br from-[#58b347] via-[#4ca33c] to-[#3a822c] rounded-[2rem] p-6 md:p-9 shadow-[0_18px_45px_-12px_rgba(64,143,49,0.42)] border border-[#3f8c30] text-white flex flex-col justify-between relative overflow-hidden group">
          <svg class="absolute -bottom-16 -right-16 w-72 h-72 text-white opacity-10 group-hover:scale-105 transition-transform duration-700 pointer-events-none" viewBox="0 0 200 200" fill="none">
            <circle cx="100" cy="100" r="90" stroke="currentColor" stroke-width="12" />
            <path fill-rule="evenodd" clip-rule="evenodd" d="M100 30A70 70 0 1 1 100 170A70 70 0 1 1 100 30ZM85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="currentColor" />
          </svg>

          <div class="relative z-10 mb-7 md:mb-9">
            <div class="inline-flex items-center gap-2 bg-black/15 backdrop-blur-md px-3.5 py-1.5 rounded-xl text-[10.5px] font-black uppercase tracking-widest mb-4 border border-white/20">
              <span class="w-2.5 h-2.5 bg-emerald-300 rounded-full animate-pulse shadow-[0_0_10px_rgba(110,231,183,0.9)]"></span>
              {{ detectedQp ? `Stacja ${detectedQp}` : 'Bezpośrednie Zlecenie Serwisowe EKOEN' }}
            </div>
            <h2 class="text-3xl md:text-4xl font-black tracking-tight mb-2.5 drop-shadow-xs">
              {{ detectedQp || 'Utwórz nowe zlecenie serwisowe' }}
            </h2>
            <p class="text-emerald-50/95 text-sm md:text-[15px] font-medium max-w-xl leading-relaxed">
              Wybierz typ zlecenia poniżej — zgłoszenie otrzyma numer <strong class="font-mono text-white">EKO-{{ new Date().getFullYear() }}-XXX</strong> i trafi bezpośrednio na pulpit dyspozytora EKOEN.
            </p>
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 relative z-10">
            <button
              v-for="cat in categories"
              :key="cat.id"
              type="button"
              @click="openModal('FORM', cat.id)"
              class="bg-white/15 hover:bg-white text-white hover:text-slate-900 backdrop-blur-md border border-white/30 hover:border-white rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-1 active:scale-98 flex flex-col h-full shadow-sm cursor-pointer group/tile"
            >
              <div
                class="mb-3.5 bg-white/20 group-hover/tile:bg-[#eaf5e9] group-hover/tile:text-[#58b347] w-11 h-11 rounded-xl flex items-center justify-center p-2.5 transition-colors"
                v-html="cat.icon"
              ></div>
              <div class="mt-auto">
                <div class="text-[10px] font-extrabold text-emerald-100 group-hover/tile:text-slate-400 uppercase tracking-wider mb-0.5 transition-colors">
                  {{ cat.sub }}
                </div>
                <div class="text-sm font-black tracking-wide">{{ cat.label }}</div>
              </div>
            </button>
          </div>
        </div>

        <!-- SZYBKI CZAT (WYRAŹNA BIAŁA KARTA Z CIEMNYM PRZYCISKIEM AKCJI) -->
        <button
          type="button"
          @click="openModal('CHAT')"
          class="md:col-span-4 lg:col-span-4 bg-white rounded-[2rem] p-6 md:p-8 shadow-[0_12px_32px_-10px_rgba(15,23,42,0.08)] border border-slate-300/80 flex flex-col items-center justify-between text-center hover:shadow-xl hover:border-[#58b347] transition-all group active:scale-[0.99] relative overflow-hidden cursor-pointer"
        >
          <div class="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-widest text-slate-400 pb-3 border-b border-slate-100">
            <span>Kontakt bezpośredni</span>
            <span class="inline-flex items-center gap-1.5 text-[#58b347]">
              <span class="w-2 h-2 rounded-full bg-[#58b347] animate-pulse"></span> Online
            </span>
          </div>

          <div class="my-5 flex flex-col items-center">
            <div class="w-16 h-16 bg-[#eaf5e9] text-[#58b347] border border-[#58b347]/25 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-105 transition-transform">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            </div>
            <h3 class="text-xl font-black text-slate-900 tracking-tight mb-1.5">Wsparcie Online</h3>
            <p class="text-xs font-semibold text-slate-500 leading-relaxed max-w-[240px]">
              Szybkie pytanie o dostępność stacji, części lub termin wizyty inżyniera EKOEN.
            </p>
          </div>

          <div class="w-full py-3 px-4 rounded-xl bg-slate-900 group-hover:bg-[#58b347] text-white text-[11px] font-black uppercase tracking-widest transition-colors flex items-center justify-center gap-2">
            <span>Napisz do dyspozytora</span>
            <span>→</span>
          </div>
        </button>

        <!-- AKTYWNA INTERWENCJA Z 5-ETAPOWYM PASKIEM POSTĘPU -->
        <div
          v-if="activeTicket"
          @click="openModal('TICKET_DETAILS', activeTicket)"
          class="md:col-span-5 lg:col-span-5 bg-slate-900 text-white rounded-[2rem] p-6 md:p-8 shadow-[0_16px_38px_-10px_rgba(15,23,42,0.35)] border border-slate-800 hover:border-[#58b347]/60 cursor-pointer transition-all active:scale-[0.99] flex flex-col justify-between relative overflow-hidden group"
        >
          <div class="absolute right-0 top-0 w-48 h-full bg-gradient-to-l from-emerald-500/20 to-transparent pointer-events-none group-hover:from-emerald-500/30 transition-colors"></div>

          <div class="relative z-10">
            <div class="flex items-center justify-between gap-2 mb-3">
              <div class="flex items-center gap-2.5">
                <div class="relative flex items-center justify-center">
                  <span class="w-3 h-3 bg-emerald-400 rounded-full animate-ping absolute"></span>
                  <span class="w-3 h-3 bg-emerald-400 rounded-full relative z-10"></span>
                </div>
                <span class="text-[10.5px] font-black uppercase tracking-widest text-emerald-400">
                  {{ activeTicket.stageLabel || 'Zlecenie w realizacji' }}
                </span>
              </div>
              <span class="px-2.5 py-0.5 rounded-lg bg-white/10 text-[11px] font-mono font-black text-white">
                #{{ activeTicket.id }}
              </span>
            </div>

            <h3 class="text-xl font-black truncate mb-1.5">{{ activeTicket.title }}</h3>
            <p class="text-xs font-medium text-slate-400 line-clamp-2 mb-5">{{ activeTicket.description }}</p>

            <div class="grid grid-cols-5 gap-1.5 mb-5">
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

          <div class="mt-auto pt-3 border-t border-white/10 flex items-center justify-between gap-2 relative z-10 flex-wrap">
            <div class="flex items-center gap-2">
              <span class="bg-white/10 text-white text-[10.5px] font-mono font-black px-3 py-1.5 rounded-lg uppercase">
                {{ activeTicket.qp }}
              </span>
              <span
                v-if="activeTicket.plannedVisitDate"
                class="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-black px-2.5 py-1 rounded-lg"
              >
                📅 {{ formatDateOnlyPl(activeTicket.plannedVisitDate) }}
              </span>
            </div>
            <span class="text-xs font-black text-emerald-400 uppercase tracking-widest flex items-center gap-1 group-hover:translate-x-1 transition-transform">
              Oś czasu <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/></svg>
            </span>
          </div>
        </div>

        <!-- LISTA WSZYSTKICH ZLECEŃ EKOEN KLIENTA (WYRAŹNA KARTA Z BELKĄ NAGŁÓWKA) -->
        <div
          class="bg-white rounded-[2rem] shadow-[0_12px_32px_-10px_rgba(15,23,42,0.08)] border border-slate-300/80 flex flex-col min-h-[320px] max-h-[450px] overflow-hidden"
          :class="activeTicket ? 'md:col-span-7 lg:col-span-7' : 'md:col-span-12 lg:col-span-12'"
        >
          <div class="px-6 md:px-8 py-4 bg-slate-100/85 border-b border-slate-200 flex justify-between items-center gap-3 shrink-0 flex-wrap">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 bg-white border border-slate-200 rounded-xl flex items-center justify-center text-[#58b347] shadow-2xs">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <h3 class="text-xs md:text-sm font-black uppercase tracking-widest text-slate-800">
                Twoje Zlecenia Serwisowe ({{ historyList.length }})
              </h3>
            </div>
            <span class="text-[11px] font-bold text-slate-500">Kliknij pozycję, aby otworzyć oś czasu realizacji</span>
          </div>

          <div class="p-5 md:p-6 flex-1 overflow-y-auto custom-scrollbar flex flex-col">
            <div v-if="isLoadingPortal && historyList.length === 0" class="flex-1 flex items-center justify-center text-xs font-bold text-slate-400 animate-pulse">
              Pobieranie historii zleceń serwisowych...
            </div>

            <div
              v-else-if="historyList.length === 0"
              class="flex-1 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center p-8 space-y-3"
            >
              <div class="text-sm font-black text-slate-700">Brak zarejestrowanych zleceń serwisowych</div>
              <p class="text-xs font-semibold text-slate-500 max-w-md">
                Utworzone zgłoszenia otrzymują numer <span class="font-mono font-bold text-slate-700">EKO-{{ new Date().getFullYear() }}-XXX</span> i pojawiają się na tej liście wraz z pełną historią postępu prac.
              </p>
              <button
                type="button"
                @click="openModal('FORM', 'AWARIA')"
                class="mt-1 px-4 py-2.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[11px] font-black uppercase tracking-wider shadow-sm cursor-pointer transition-colors"
              >
                + Utwórz pierwsze zlecenie EKOEN
              </button>
            </div>

            <div v-else class="flex flex-col gap-3">
              <div
                v-for="ticket in historyList"
                :key="ticket.id"
                @click="openModal('TICKET_DETAILS', ticket)"
                class="flex items-center justify-between gap-3 p-4 bg-[#f8fafc] rounded-2xl border border-slate-200/95 border-l-4 hover:bg-[#f0f7f1]/60 hover:border-[#58b347] hover:shadow-sm transition-all cursor-pointer group"
                :class="ticket.status === 'RESOLVED' ? 'border-l-emerald-500' : (ticket.status === 'NEW' ? 'border-l-blue-500' : 'border-l-amber-500')"
              >
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1 flex-wrap">
                    <span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10.5px] font-mono font-black text-slate-800 uppercase">
                      #{{ ticket.id }}
                    </span>
                    <span class="px-2 py-0.5 rounded-md bg-[#eaf5e9] border border-[#58b347]/25 text-[10.5px] font-mono font-black text-[#2c6623]">
                      {{ ticket.qp }}
                    </span>
                    <span
                      v-if="ticket.plannedVisitDate && ticket.status !== 'RESOLVED'"
                      class="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-mono font-black"
                    >
                      📅 Wizyta: {{ formatDateOnlyPl(ticket.plannedVisitDate) }}
                    </span>
                  </div>
                  <div class="text-sm font-extrabold text-slate-800 truncate group-hover:text-[#58b347] transition-colors">
                    {{ ticket.title }}
                  </div>
                  <div class="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                    Aktualny etap: <strong class="text-slate-700">{{ ticket.stageLabel || 'Zgłoszenie przyjęte' }}</strong>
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
                    class="text-[10px] font-black text-blue-700 uppercase tracking-wider bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-200"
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
    </div>

    <!-- ========================================== -->
    <!-- MODALE PORTALU KLIENTA                     -->
    <!-- ========================================== -->
    <Transition name="modal">
      <div v-if="activeModal" class="fixed inset-0 z-[100] flex items-end md:items-center justify-center p-0 md:p-5">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-xs modal-bg" @click="closeModal"></div>

        <div
          class="bg-white w-full rounded-t-[2rem] md:rounded-3xl shadow-2xl border border-slate-200 relative z-10 flex flex-col overflow-hidden modal-content"
          :class="activeModal === 'FORM'
            ? 'max-w-[1060px] h-[95vh] md:max-h-[92vh]'
            : (activeModal === 'TICKET_DETAILS' ? 'max-w-[760px] h-[90vh] md:h-[84vh]' : 'max-w-[600px] h-[85vh] md:h-[75vh]')"
        >
          <!-- PASEK GÓRNY MODALA -->
          <div class="px-6 md:px-8 py-4 border-b border-slate-200 flex justify-between items-center bg-white shrink-0">
            <div>
              <div class="flex items-center gap-2.5 flex-wrap">
                <div v-if="activeModal === 'FORM'" class="w-8 h-8 rounded-xl bg-[#eaf5e9] border border-[#58b347]/25 p-1.5 text-[#58b347]" v-html="selectedCategoryData?.icon"></div>
                <div v-if="activeModal === 'CHAT'" class="w-9 h-9 bg-[#eaf5e9] rounded-xl flex items-center justify-center text-[#58b347] border border-[#58b347]/25">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                </div>
                <div v-if="activeModal === 'TICKET_DETAILS'" class="w-9 h-9 bg-[#eaf5e9] rounded-xl flex items-center justify-center text-[#2c6623] font-mono text-xs font-black border border-[#58b347]/25">
                  EKO
                </div>
                <h3 class="text-base md:text-lg font-black uppercase tracking-wider text-slate-900">
                  {{ modalTitle }}
                </h3>
                <span
                  v-if="activeModal === 'FORM'"
                  class="px-2.5 py-0.5 rounded-lg bg-[#eaf5e9] text-[#2c6623] border border-[#58b347]/30 text-[10px] font-mono font-black uppercase"
                >
                  Zlecenie EKOEN
                </span>
              </div>
              <p v-if="activeModal === 'TICKET_DETAILS' && selectedTicket" class="text-[11px] font-mono font-bold text-slate-500 mt-0.5">
                Nr zlecenia: #{{ selectedTicket.id }} • Stacja: {{ selectedTicket.qp }}
              </p>
              <p v-if="activeModal === 'CHAT'" class="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5 flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Dyspozytornia Serwisu EKOEN
              </p>
            </div>
            <button type="button" @click="closeModal" class="w-10 h-10 bg-slate-100 rounded-xl flex items-center justify-center text-slate-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors border border-slate-200 cursor-pointer">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <!-- ========================================================== -->
          <!-- ZAWARTOŚĆ: ROZBUDOWANY KREATOR ZLECENIA SERWISOWEGO EKOEN  -->
          <!-- ========================================================== -->
          <div v-if="activeModal === 'FORM'" class="p-5 md:p-7 overflow-y-auto custom-scrollbar flex-1" style="background-color: #eef2f6;">
            <datalist id="portalClientStationsList">
              <option v-for="st in clientStations" :key="st.qp" :value="st.qp">
                {{ [st.city, st.street, st.model].filter(Boolean).join(' • ') }}
              </option>
            </datalist>

            <form @submit.prevent="submitTicket" class="space-y-5">

              <!-- Pasek przełączania typu zlecenia EKOEN bezpośrednio w oknie -->
              <div class="bg-white border border-slate-300/85 rounded-2xl p-2 shadow-2xs grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  v-for="cat in categories"
                  :key="cat.id"
                  type="button"
                  @click="selectFormCategory(cat.id)"
                  class="py-2.5 px-3 rounded-xl border text-left flex items-center gap-2.5 transition-all cursor-pointer"
                  :class="form.category === cat.id
                    ? 'bg-[#eaf5e9] border-[#58b347] text-[#2c6623] shadow-2xs'
                    : 'bg-slate-50/70 border-transparent text-slate-600 hover:bg-slate-100'"
                >
                  <span class="w-5 h-5 shrink-0 text-[#58b347]" v-html="cat.icon"></span>
                  <div class="min-w-0">
                    <div class="text-xs font-black leading-tight truncate">{{ cat.label }}</div>
                    <div class="text-[9.5px] font-bold opacity-75 truncate">{{ cat.sub }}</div>
                  </div>
                </button>
              </div>

              <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

                <!-- LEWA KOLUMNA (SEKCJA 1: STACJA + SEKCJA 3: DOSTĘP I KONTAKT) -->
                <div class="lg:col-span-5 space-y-5">

                  <!-- 1. IDENTYFIKACJA STACJI I LOKALIZACJI -->
                  <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs space-y-4">
                    <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <h4 class="text-[11px] font-black uppercase tracking-widest text-slate-700">1. Stacja i lokalizacja</h4>
                      <span v-if="matchedStationFromList" class="px-2 py-0.5 rounded-md bg-[#eaf5e9] text-[#2c6623] text-[9.5px] font-black uppercase">
                        ✓ Rozpoznano w bazie
                      </span>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div class="sm:col-span-6">
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Numer Stacji (QP) *</label>
                        <input
                          type="text"
                          list="portalClientStationsList"
                          v-model="form.qp"
                          @input="onQpInput"
                          placeholder="np. QP-20536"
                          class="portal-input font-mono font-black uppercase text-[#2c6623]"
                          required
                        />
                      </div>

                      <div class="sm:col-span-6">
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Złącze / Obwód</label>
                        <select v-model="form.evse" class="portal-input">
                          <option value="ALL">Cała stacja ładowania</option>
                          <option value="CCS 1">Złącze 1 (CCS Combo 2)</option>
                          <option value="CCS 2">Złącze 2 (CCS Combo 2)</option>
                          <option value="AC / Type 2">Złącze AC / Gniazdo Type 2</option>
                          <option value="CHAdeMO">Złącze CHAdeMO</option>
                          <option value="Terminal płatniczy / RFID">Terminal płatniczy / Czytnik RFID</option>
                          <option value="Modem / Komunikacja OCPP">Modem / Komunikacja OCPP</option>
                        </select>
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div class="sm:col-span-5">
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Miasto</label>
                        <input type="text" v-model="form.city" placeholder="np. Wrocław" class="portal-input" />
                      </div>
                      <div class="sm:col-span-7">
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Ulica / Punkt (MOP / Hub)</label>
                        <input type="text" v-model="form.street" placeholder="np. ul. Legnicka 58" class="portal-input" />
                      </div>
                    </div>

                    <div>
                      <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Model ładowarki (opcjonalnie)</label>
                      <input type="text" v-model="form.station_model" placeholder="np. Ekoenergetyka Axon Easy 180" class="portal-input" />
                    </div>
                  </div>

                  <!-- 3. DOSTĘP DO OBIEKTU ORAZ DANE ZGŁASZAJĄCEGO -->
                  <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs space-y-4">
                    <h4 class="text-[11px] font-black uppercase tracking-widest text-slate-700 border-b border-slate-200 pb-2.5">
                      2. Kontakt i dostęp na obiekt
                    </h4>

                    <div>
                      <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Dostępność stacji dla inżyniera</label>
                      <select v-model="form.access_type" class="portal-input">
                        <option value="Dostęp swobodny 24/7 (ogólnodostępna)">Dostęp swobodny 24/7 (stacja ogólnodostępna)</option>
                        <option value="Teren zamknięty — wymagana awizacja / przepustka">Teren zamknięty — wymagana awizacja / ochrona</option>
                        <option value="Dostęp wyłącznie w godzinach pracy obiektu">Dostęp wyłącznie w godzinach pracy obiektu</option>
                      </select>
                    </div>

                    <div v-if="form.access_type !== 'Dostęp swobodny 24/7 (ogólnodostępna)'">
                      <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Wskazówki wejścia / Godziny / Kontakt do ochrony</label>
                      <input
                        type="text"
                        v-model="form.access_notes"
                        placeholder="np. Brama nr 2, czynne 07:00–18:00, awizacja dzień wcześniej"
                        class="portal-input"
                      />
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Firma / Organizacja</label>
                        <input type="text" v-model="form.company_name" placeholder="Nazwa firmy" class="portal-input" />
                      </div>
                      <div>
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Imię i Nazwisko *</label>
                        <input type="text" v-model="form.contact_name" placeholder="Osoba kontaktowa" class="portal-input" required />
                      </div>
                    </div>

                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Telefon kontaktowy *</label>
                        <input type="tel" v-model="form.contact_phone" placeholder="+48 000 000 000" class="portal-input font-mono" required />
                      </div>
                      <div>
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">E-mail do powiadomień *</label>
                        <input type="email" v-model="form.contact_email" placeholder="serwis@twojafirma.pl" class="portal-input" required />
                      </div>
                    </div>
                  </div>
                </div>

                <!-- PRAWA KOLUMNA (SEKCJA 2: PARAMETRY TECHNICZNE + SEKCJA 4: OPIS I ZDJĘCIA) -->
                <div class="lg:col-span-7 space-y-5">

                  <!-- PARAMETRY TECHNICZNE DOPASOWANE DO KATEGORII -->
                  <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs space-y-4">
                    <div class="flex items-center justify-between border-b border-slate-200 pb-2.5 flex-wrap gap-2">
                      <h4 class="text-[11px] font-black uppercase tracking-widest text-slate-700">
                        3. {{ form.category === 'AWARIA' ? 'Priorytet SLA i diagnostyka wstępna' : 'Zakres i termin realizacji zlecenia' }}
                      </h4>
                      <input
                        type="text"
                        v-model="form.client_ref"
                        placeholder="Twój nr ref. / PO (opcjonalnie)"
                        class="h-8 px-3 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono font-bold text-slate-700 focus:outline-none focus:bg-white focus:border-[#58b347] w-52"
                      />
                    </div>

                    <!-- Wariant A: AWARIA SERWISOWA -->
                    <template v-if="form.category === 'AWARIA'">
                      <div>
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1.5">Wpływ usterki na pracę stacji *</label>
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <button
                            v-for="urg in urgencyOptions"
                            :key="urg.id"
                            type="button"
                            @click="form.urgency = urg.id"
                            class="p-3 rounded-xl border-2 text-left transition-all cursor-pointer"
                            :class="form.urgency === urg.id ? urg.activeClass : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-slate-300'"
                          >
                            <div class="text-xs font-black">{{ urg.title }}</div>
                            <div class="text-[10px] font-semibold opacity-80 mt-0.5 leading-snug">{{ urg.desc }}</div>
                          </button>
                        </div>
                      </div>

                      <div>
                        <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1.5">
                          Szybki wybór objawów (kliknij pasujące):
                        </label>
                        <div class="flex flex-wrap gap-1.5">
                          <button
                            v-for="sym in symptomChips"
                            :key="sym"
                            type="button"
                            @click="toggleSymptomChip(sym)"
                            class="px-3 py-1.5 rounded-xl border text-[11px] font-extrabold transition-all cursor-pointer"
                            :class="form.symptom_tags.includes(sym)
                              ? 'bg-[#58b347] text-white border-[#58b347] shadow-2xs'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-white'"
                          >
                            {{ form.symptom_tags.includes(sym) ? '✓ ' : '+ ' }}{{ sym }}
                          </button>
                        </div>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Kod błędu na ekranie / OCPP</label>
                          <input type="text" v-model="form.error_code" placeholder="np. Isolation Fault / Err 402" class="portal-input font-mono" />
                        </div>
                        <div>
                          <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Czy wykonano restart stacji?</label>
                          <select v-model="form.restart_attempted" class="portal-input">
                            <option value="Nie wykonywano restartu">Nie wykonywano restartu</option>
                            <option value="Tak — restart nie usunął błędu">Tak — restart nie usunął błędu</option>
                            <option value="Brak dostępu do zabezpieczeń / wyłącznika">Brak dostępu do wyłącznika</option>
                          </select>
                        </div>
                      </div>
                    </template>

                    <!-- Wariant B: URUCHOMIENIE / PRZEGLĄD / OFERTA -->
                    <template v-else>
                      <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div class="sm:col-span-7">
                          <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Zakres zamawianych prac *</label>
                          <select v-model="form.service_scope" class="portal-input">
                            <option v-for="sc in scopeOptionsForCategory" :key="sc" :value="sc">{{ sc }}</option>
                          </select>
                        </div>
                        <div class="sm:col-span-5">
                          <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Preferowany termin realizacji</label>
                          <input type="date" v-model="form.preferred_date" class="portal-input font-mono" />
                        </div>
                      </div>
                    </template>
                  </div>

                  <!-- OPIS SZCZEGÓŁOWY I DOKUMENTACJA ZDJĘCIOWA -->
                  <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs space-y-4">
                    <div class="flex items-center justify-between border-b border-slate-200 pb-2.5">
                      <h4 class="text-[11px] font-black uppercase tracking-widest text-slate-700">4. Opis zgłoszenia i zdjęcia</h4>
                      <span class="text-[10px] font-bold text-slate-400">Wspiera wklejanie zrzutów przez Ctrl+V</span>
                    </div>

                    <div>
                      <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Krótki temat zlecenia *</label>
                      <input
                        type="text"
                        v-model="form.title"
                        :placeholder="form.category === 'AWARIA' ? 'np. Błąd izolacji na złączu CCS 1 — brak możliwości ładowania' : 'np. Przegląd okresowy roczny + pomiary stacji'"
                        class="portal-input"
                        required
                      />
                    </div>

                    <div>
                      <label class="block text-[10.5px] font-black uppercase tracking-wider text-slate-600 mb-1">Szczegółowy opis sytuacji / wymagań *</label>
                      <textarea
                        v-model="form.description"
                        rows="4"
                        class="portal-input resize-y min-h-[104px] py-2.5"
                        placeholder="Opisz okoliczności wystąpienia usterki, komunikaty na wyświetlaczu lub zakres oczekiwanych prac..."
                        required
                      ></textarea>
                    </div>

                    <div>
                      <label class="flex justify-center w-full py-3.5 px-4 transition bg-slate-50 border-2 border-slate-300 border-dashed rounded-xl cursor-pointer hover:border-[#58b347] hover:bg-[#eaf5e9]/60 items-center gap-3">
                        <svg class="w-5 h-5 text-[#58b347]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                        <span class="text-[11px] font-black text-slate-700 uppercase tracking-wider">
                          Dodaj zdjęcia ze stacji lub wklej ze schowka (Ctrl+V) • {{ form.files.length }}/5
                        </span>
                        <input type="file" @change="handleFileUpload" class="hidden" accept="image/*" multiple />
                      </label>

                      <div v-if="form.files.length > 0" class="flex gap-2.5 mt-3 overflow-x-auto custom-scrollbar pb-1">
                        <div v-for="(file, idx) in form.files" :key="idx" class="relative w-18 h-18 shrink-0 rounded-xl overflow-hidden border border-slate-300 shadow-xs group">
                          <img :src="file.preview" class="w-16 h-16 object-cover" />
                          <button type="button" @click.prevent="removeFile(idx)" class="absolute inset-0 bg-red-600/85 text-white text-xs font-black flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer">
                            Usuń
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    :disabled="isSubmittingTicket"
                    class="w-full flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-[#58b347] hover:bg-[#499b3a] disabled:opacity-55 text-white text-[13px] font-black uppercase tracking-widest shadow-[0_12px_28px_-6px_rgba(88,179,71,0.5)] transition-all active:scale-[0.99] cursor-pointer"
                  >
                    <span>{{ isSubmittingTicket ? 'REJESTROWANIE ZLECENIA W BAZIE EKOEN...' : 'ZAREJESTRUJ ZLECENIE SERWISOWE EKOEN' }}</span>
                    <svg v-if="!isSubmittingTicket" class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                  </button>
                </div>

              </div>
            </form>
          </div>

          <!-- ZAWARTOŚĆ: SZYBKI CZAT Z CENTRALĄ -->
          <div v-if="activeModal === 'CHAT'" class="flex-1 flex flex-col overflow-hidden" style="background-color: #eef2f6;">
            <div ref="chatContainer" class="flex-1 overflow-y-auto p-5 md:p-8 flex flex-col gap-4 custom-scrollbar">
              <template v-for="msg in generalChatMessages" :key="msg.id">
                <div v-if="msg.sender === 'TECH'" class="flex gap-3 max-w-[85%] self-start">
                  <div class="w-8 h-8 rounded-full bg-white border border-slate-300 shadow-xs flex items-center justify-center text-[#58b347] font-black text-[11px] shrink-0">E</div>
                  <div class="bg-white border border-slate-300/80 rounded-2xl rounded-tl-sm p-4 shadow-xs">
                    <div class="text-[10px] font-black text-[#58b347] mb-1 uppercase tracking-wider">Centrum Wsparcia EKOEN</div>
                    <p class="text-[13px] font-medium text-slate-700 leading-relaxed whitespace-pre-wrap">{{ msg.text }}</p>
                    <div class="text-[10px] font-mono font-bold text-slate-400 mt-1.5">{{ msg.time }}</div>
                  </div>
                </div>
                <div v-else class="max-w-[85%] self-end">
                  <div class="bg-slate-900 text-white rounded-2xl rounded-tr-sm p-4 shadow-md">
                    <p class="text-[13px] font-medium leading-relaxed whitespace-pre-wrap">{{ msg.text }}</p>
                    <div class="text-[10px] font-mono font-bold text-slate-400 mt-1.5 text-right">{{ msg.time }}</div>
                  </div>
                </div>
              </template>
            </div>

            <div class="p-4 bg-white border-t border-slate-200 shrink-0 pb-safe">
              <div class="flex gap-2 items-end bg-slate-50 border border-slate-300 p-1.5 rounded-2xl focus-within:bg-white focus-within:border-[#58b347] transition-colors">
                <textarea v-model="newGeneralMessage" @keydown.enter.exact.prevent="sendGeneralMessage" rows="1" class="flex-1 bg-transparent px-3 py-2.5 text-[13px] font-medium text-slate-800 focus:outline-none resize-none max-h-24 custom-scrollbar" placeholder="Wpisz wiadomość do dyspozytora..."></textarea>
                <button type="button" @click="sendGeneralMessage" :disabled="!newGeneralMessage.trim()" class="w-10 h-10 shrink-0 bg-[#58b347] text-white rounded-xl flex items-center justify-center hover:bg-[#499b3a] shadow-sm disabled:opacity-50 transition-all cursor-pointer">
                  <svg class="w-4 h-4 ml-0.5" fill="currentColor" viewBox="0 0 24 24"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/></svg>
                </button>
              </div>
            </div>
          </div>

          <!-- ========================================================== -->
          <!-- ZAWARTOŚĆ: SZCZEGÓŁY ZGŁOSZENIA + OŚ CZASU REALIZACJI       -->
          <!-- ========================================================== -->
          <div v-if="activeModal === 'TICKET_DETAILS' && selectedTicket" class="flex-1 flex flex-col overflow-hidden" style="background-color: #eef2f6;">
            <div class="p-5 md:p-7 flex-1 overflow-y-auto custom-scrollbar space-y-5">

              <!-- 1. Pasek 5 głównych kroków realizacji -->
              <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs space-y-4">
                <div class="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Aktualny etap obsługi</div>
                    <div class="text-sm font-black text-slate-900 mt-0.5 flex items-center gap-2 flex-wrap">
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
                            ? 'bg-amber-50 text-amber-700 border-amber-400 ring-2 ring-amber-200'
                            : 'bg-slate-100 text-slate-400 border-slate-300')"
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
              <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs">
                <div class="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-3">
                  <h4 class="text-[10.5px] font-black uppercase tracking-widest text-slate-500">Szczegóły Zlecenia</h4>
                  <span class="text-[11px] font-mono font-bold text-slate-500">{{ formatStampPl(selectedTicket.createdAt) }}</span>
                </div>
                <div class="text-base font-black text-slate-900 mb-2">{{ selectedTicket.title }}</div>
                <div class="text-[13px] font-medium text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-xl border border-slate-200 whitespace-pre-wrap">{{ selectedTicket.description || '-' }}</div>
              </div>

              <!-- 3. Chronologiczna oś czasu wszystkich zarejestrowanych zdarzeń i statusów -->
              <div class="bg-white border border-slate-300/85 rounded-2xl p-5 shadow-xs">
                <h4 class="text-[10.5px] font-black uppercase tracking-widest text-slate-500 border-b border-slate-200 pb-2.5 mb-5">
                  Oś Czasu Realizacji Zgłoszenia ({{ (selectedTicket.timeline || []).length }})
                </h4>

                <div class="relative pl-6 space-y-4 before:content-[''] before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  <div
                    v-for="(item, tIdx) in (selectedTicket.timeline || [])"
                    :key="tIdx"
                    class="relative"
                  >
                    <div
                      class="absolute -left-6 top-1 w-6 h-6 rounded-full border-4 border-white shadow-xs flex items-center justify-center"
                      :class="getTimelineDotClass(item.stage, tIdx === (selectedTicket.timeline.length - 1))"
                    ></div>

                    <div
                      class="p-3.5 rounded-2xl border transition-colors"
                      :class="tIdx === (selectedTicket.timeline.length - 1)
                        ? 'bg-[#eaf5e9]/65 border-[#58b347]/40'
                        : 'bg-slate-50 border-slate-200'"
                    >
                      <div class="flex items-center justify-between gap-2 flex-wrap mb-1">
                        <span class="text-xs font-black uppercase tracking-wider" :class="getTimelineTitleClass(item.stage)">
                          {{ item.title }}
                        </span>
                        <span v-if="item.at" class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10.5px] font-mono font-bold text-slate-600">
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
                          class="inline-flex items-center gap-1 text-[11px] font-black text-[#2c6623] hover:underline"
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
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useTheme } from '../composables/useTheme'

const { setForceLightMode } = useTheme()
setForceLightMode(true)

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
  setTimeout(() => { portalToast.value = '' }, 3400)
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
    label: 'Przegląd', sub: 'Okresowy / UDT'
  },
  {
    id: 'OFERTA',
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-full h-full"><rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path></svg>`,
    label: 'Oferta', sub: 'Wycena prac'
  }
]

const urgencyOptions = [
  {
    id: 'CRITICAL',
    title: 'Krytyczny',
    desc: 'Stacja całkowicie nieczynna (brak ładowania)',
    activeClass: 'border-red-500 bg-red-50 text-red-900 shadow-2xs'
  },
  {
    id: 'HIGH',
    title: 'Wysoki',
    desc: '1 złącze nieczynne lub ograniczona moc',
    activeClass: 'border-amber-500 bg-amber-50 text-amber-900 shadow-2xs'
  },
  {
    id: 'NORMAL',
    title: 'Standardowy',
    desc: 'Usterka częściowa — stacja ładuje pojazdy',
    activeClass: 'border-[#58b347] bg-[#eaf5e9] text-[#2c6623] shadow-2xs'
  }
]

const symptomChips = [
  'Błąd izolacji DC',
  'Uszkodzony kabel / wtyczka',
  'Przerywa sesję ładowania',
  'Brak komunikacji OCPP / Offline',
  'Błąd czytnika RFID / Terminala',
  'Czarny lub uszkodzony ekran',
  'Zablokowany przycisk STOP',
  'Wyzwolone zabezpieczenie'
]

const SCOPES_BY_CATEGORY = {
  URUCHOMIENIE: [
    'Pierwsze uruchomienie fabryczne stacji (Commissioning)',
    'Uruchomienie + odbiór z inspektorem UDT',
    'Konfiguracja komunikacji OCPP i test sesji EV'
  ],
  PRZEGLAD: [
    'Przegląd okresowy roczny z wymianą filtrów',
    'Pomiary elektryczne ochronne pod UDT',
    'Przegląd okresowy + pełny protokół pomiarowy'
  ],
  OFERTA: [
    'Wycena naprawy pogwarancyjnej / wymiany podzespołu',
    'Wycena modernizacji stacji ładowania',
    'Zapytanie o stałą umowę serwisową SLA',
    'Wycena relokacji lub rozbudowy punktu ładowania'
  ]
}

const initialValidEmail = String(props.userEmail || '').includes('@') ? props.userEmail : ''

const form = ref({
  category: 'AWARIA',
  urgency: 'HIGH',
  qp: '',
  city: '',
  street: '',
  station_model: '',
  evse: 'ALL',
  symptom_tags: [],
  error_code: '',
  restart_attempted: 'Nie wykonywano restartu',
  service_scope: '',
  preferred_date: '',
  access_type: 'Dostęp swobodny 24/7 (ogólnodostępna)',
  access_notes: '',
  client_ref: '',
  company_name: '',
  contact_name: '',
  contact_phone: '',
  contact_email: initialValidEmail,
  title: '',
  description: '',
  files: []
})

const scopeOptionsForCategory = computed(() => SCOPES_BY_CATEGORY[form.value.category] || SCOPES_BY_CATEGORY.OFERTA)
const selectedCategoryData = computed(() => categories.find(c => c.id === form.value.category))
const activeTicket = computed(() => historyList.value.find(t => t.status !== 'RESOLVED') || null)

const matchedStationFromList = computed(() => {
  const clean = String(form.value.qp || '').trim().toUpperCase()
  if (!clean) return null
  return clientStations.value.find(s => String(s.qp || '').toUpperCase() === clean) || null
})

const onQpInput = () => {
  const hit = matchedStationFromList.value
  if (hit) {
    if (hit.city) form.value.city = hit.city
    if (hit.street) form.value.street = hit.street
    if (hit.model && hit.model !== '-') form.value.station_model = hit.model
  }
}

const selectFormCategory = (catId) => {
  form.value.category = catId
  if (catId !== 'AWARIA') {
    const scopes = SCOPES_BY_CATEGORY[catId] || []
    if (scopes.length && !scopes.includes(form.value.service_scope)) {
      form.value.service_scope = scopes[0]
    }
  }
}

const toggleSymptomChip = (sym) => {
  const idx = form.value.symptom_tags.indexOf(sym)
  if (idx > -1) form.value.symptom_tags.splice(idx, 1)
  else form.value.symptom_tags.push(sym)

  if (!form.value.title.trim() && form.value.symptom_tags.length > 0) {
    form.value.title = form.value.symptom_tags.slice(0, 2).join(' — ')
  }
}

const modalTitle = computed(() => {
  if (activeModal.value === 'FORM') return 'Nowe Zlecenie Serwisowe'
  if (activeModal.value === 'CHAT') return 'Centrum Wsparcia'
  if (activeModal.value === 'TICKET_DETAILS') return 'Śledzenie Zlecenia'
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
    title: 'Błąd izolacji DC — brak możliwości ładowania na CCS 1',
    description: 'Po podłączeniu pojazdu stacja przerywa inicjalizację sesji ładowania na złączu nr 1.',
    status: 'IN_PROGRESS',
    stageLabel: 'Zaplanowano wizytę serwisową',
    plannedVisitDate: '2026-12-07',
    reportUrl: '',
    createdAt: '2026-12-01 09:20',
    timeline: [
      { stage: 'CREATED', title: 'Zgłoszenie przyjęte', desc: 'Zarejestrowano zlecenie #EKO-2026-042 w dziale serwisu EKOEN.', at: '2026-12-01 09:20' },
      { stage: 'TECH_ASSIGNED', title: 'Przypisano inżyniera serwisu', desc: 'Sprawa została przekazana do realizacji przez inżyniera serwisu.', at: '2026-12-01 10:05' },
      { stage: 'DIAGNOSIS', title: 'Diagnoza techniczna', desc: 'Zdalna weryfikacja logów wykazała konieczność wymiany rygla złącza CCS.', at: '2026-12-01 13:40' },
      { stage: 'PARTS_ORDERED', title: 'Zamówiono części zamienne', desc: 'Złożono zamówienie na moduł blokady złącza CCS Combo 2.', at: '2026-12-02 08:50' },
      { stage: 'VISIT_SCHEDULED', title: 'Zaplanowano wizytę serwisową', desc: 'Wyznaczono termin wizyty inżyniera na stacji: 2026-12-07.', at: '2026-12-03 11:10', extraDate: '2026-12-07' }
    ]
  }
]

const getCacheKey = () => `CACHE_CLIENT_PORTAL_${String(props.userEmail || 'guest').toLowerCase()}`
const getContactProfileKey = () => `EKOEN_CLIENT_CONTACT_${String(props.userEmail || 'guest').toLowerCase()}`

const fetchPortalData = async (silent = false) => {
  if (!silent) isLoadingPortal.value = true
  try {
    if (isGasEnv()) {
      const res = await runPortalGas('getClientPortalData', detectedQp.value)
      if (res && res.success) {
        clientCompanyName.value = res.clientName || ''
        if (clientCompanyName.value && !form.value.company_name) {
          form.value.company_name = clientCompanyName.value
        }
        clientStations.value = Array.isArray(res.stations) ? res.stations : []
        historyList.value = Array.isArray(res.tickets) ? res.tickets : []
        if (!form.value.qp && clientStations.value.length === 1) {
          form.value.qp = clientStations.value[0].qp
          onQpInput()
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
  if (st === 'RESOLVED' || st === 'WORK_DONE') return 'text-[#2c6623]'
  if (st === 'CANCELLED') return 'text-rose-600'
  if (st === 'VISIT_SCHEDULED') return 'text-sky-700'
  if (st.startsWith('PARTS_')) return 'text-amber-700'
  return 'text-slate-800'
}

let lastSilentFocusFetchTs = 0
const handleWindowFocusRefresh = () => {
  const now = Date.now()
  if (now - lastSilentFocusFetchTs > 30000) {
    lastSilentFocusFetchTs = now
    fetchPortalData(true)
  }
}

onMounted(() => {
  setForceLightMode(true)
  window.addEventListener('focus', handleWindowFocusRefresh)

  const urlParams = new URLSearchParams(window.location.search)
  const qpParam = urlParams.get('qp')
  if (qpParam) {
    detectedQp.value = qpParam.toUpperCase()
    form.value.qp = detectedQp.value
  }

  // Wczytanie zapamiętanych danych kontaktowych klienta (bez nadpisywania e-maila zwykłym loginem bez "@")
  try {
    const savedContact = JSON.parse(localStorage.getItem(getContactProfileKey()) || 'null')
    if (savedContact) {
      if (savedContact.company_name) form.value.company_name = savedContact.company_name
      if (savedContact.contact_name) form.value.contact_name = savedContact.contact_name
      if (savedContact.contact_phone) form.value.contact_phone = savedContact.contact_phone
      if (savedContact.contact_email && String(savedContact.contact_email).includes('@')) {
        form.value.contact_email = savedContact.contact_email
      }
    }
  } catch (_) {}

  if (String(props.userEmail || '').includes('@') && !form.value.contact_email) {
    form.value.contact_email = props.userEmail
  }

  try {
    const cached = JSON.parse(localStorage.getItem(getCacheKey()) || 'null')
    if (cached) {
      if (cached.clientName) {
        clientCompanyName.value = cached.clientName
        if (!form.value.company_name) form.value.company_name = cached.clientName
      }
      if (Array.isArray(cached.stations)) clientStations.value = cached.stations
      if (Array.isArray(cached.tickets)) historyList.value = cached.tickets
    }
  } catch (_) {}

  lastSilentFocusFetchTs = Date.now()
  fetchPortalData(historyList.value.length > 0)
})

onUnmounted(() => {
  window.removeEventListener('focus', handleWindowFocusRefresh)
  setForceLightMode(false)
})

const openModal = (type, data = null) => {
  if (type === 'FORM' && data) {
    selectFormCategory(data)
    if (detectedQp.value && !form.value.qp) {
      form.value.qp = detectedQp.value
      onQpInput()
    }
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

const appendImageFiles = async (rawFiles) => {
  const remaining = Math.max(0, 5 - form.value.files.length)
  const files = Array.from(rawFiles || []).filter(f => String(f.type || '').startsWith('image/')).slice(0, remaining)
  for (const f of files) {
    const compressed = await compressClientPhoto(f)
    form.value.files.push(compressed)
  }
}

const handleFileUpload = async (event) => {
  await appendImageFiles(event.target.files)
  event.target.value = ''
}

const handlePortalPaste = (e) => {
  if (activeModal.value !== 'FORM') return
  const items = e.clipboardData?.items
  if (!items) return
  const imgs = []
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file' && items[i].type.startsWith('image/')) {
      const f = items[i].getAsFile()
      if (f) imgs.push(f)
    }
  }
  if (imgs.length > 0) appendImageFiles(imgs)
}

const removeFile = (idx) => form.value.files.splice(idx, 1)

const submitTicket = async () => {
  if (isSubmittingTicket.value) return
  isSubmittingTicket.value = true

  // Zapamiętanie danych kontaktowych zgłaszającego na kolejne wizyty
  try {
    localStorage.setItem(getContactProfileKey(), JSON.stringify({
      company_name: form.value.company_name,
      contact_name: form.value.contact_name,
      contact_phone: form.value.contact_phone,
      contact_email: form.value.contact_email
    }))
  } catch (_) {}

  const payload = {
    category: form.value.category,
    urgency: form.value.urgency,
    qp: form.value.qp.trim().toUpperCase(),
    city: form.value.city.trim(),
    street: form.value.street.trim(),
    station_model: form.value.station_model.trim(),
    evse: form.value.evse,
    symptom_tags: [...form.value.symptom_tags],
    error_code: form.value.error_code.trim(),
    restart_attempted: form.value.restart_attempted,
    service_scope: form.value.service_scope,
    preferred_date: form.value.preferred_date,
    access_type: form.value.access_type,
    access_notes: form.value.access_notes.trim(),
    client_ref: form.value.client_ref.trim(),
    company_name: form.value.company_name.trim(),
    contact_name: form.value.contact_name.trim(),
    contact_phone: form.value.contact_phone.trim(),
    contact_email: form.value.contact_email.trim(),
    title: form.value.title.trim(),
    description: form.value.description.trim(),
    attachments: form.value.files.map(f => ({ name: f.name, mimeType: f.mimeType, data: f.data }))
  }

  try {
    if (isGasEnv()) {
      const res = await runPortalGas('submitClientPortalTicket', payload)
      if (!res || !res.success) {
        showPortalToast(res?.error || 'Nie udało się zarejestrować zlecenia.')
        return
      }

      if (res.ticket) {
        historyList.value = [res.ticket, ...historyList.value]
        selectedTicket.value = res.ticket
        activeModal.value = 'TICKET_DETAILS'
      } else {
        closeModal()
      }
      showPortalToast(`Zarejestrowano zlecenie #${res.ticket?.id || ''}!`)
    } else {
      const now = new Date()
      const pad = n => String(n).padStart(2, '0')
      const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
      const createdLocal = {
        id: `EKO-${now.getFullYear()}-${Math.floor(Math.random() * 899 + 100)}`,
        qp: payload.qp,
        title: payload.title,
        description: payload.description,
        status: 'NEW',
        stageLabel: 'Zlecenie EKOEN przyjęte',
        plannedVisitDate: '',
        reportUrl: '',
        createdAt: stamp,
        timeline: [{ stage: 'CREATED', title: 'Zgłoszenie przyjęte', desc: 'Zarejestrowano oficjalne zlecenie serwisowe w dziale serwisu EKOEN.', at: stamp }]
      }
      historyList.value = [createdLocal, ...historyList.value]
      selectedTicket.value = createdLocal
      activeModal.value = 'TICKET_DETAILS'
      showPortalToast(`Zarejestrowano zlecenie #${createdLocal.id}!`)
    }

    // Czyszczenie pól przedmiotowych po wysyłce (dane kontaktowe zostają na kolejne zgłoszenia)
    form.value.title = ''
    form.value.description = ''
    form.value.symptom_tags = []
    form.value.error_code = ''
    form.value.client_ref = ''
    form.value.files = []
  } catch (err) {
    showPortalToast(err?.message || 'Błąd komunikacji z serwerem.')
  } finally {
    isSubmittingTicket.value = false
  }
}

// --- SZYBKI CZAT Z DYSPOZYTOREM ---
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
.portal-input {
  width: 100%;
  background-color: #f8fafc;
  border: 1px solid #cbd5e1;
  border-radius: 0.75rem;
  padding: 0.65rem 0.9rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #0f172a;
  transition: border-color 0.16s ease, background-color 0.16s ease, box-shadow 0.16s ease;
}
.portal-input:focus {
  outline: none;
  background-color: #ffffff;
  border-color: #58b347;
  box-shadow: 0 0 0 3px rgba(88, 179, 71, 0.14);
}
.portal-input::placeholder {
  color: #94a3b8;
  font-weight: 600;
}

.pb-safe { padding-bottom: env(safe-area-inset-bottom, 16px); }

.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.65); }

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