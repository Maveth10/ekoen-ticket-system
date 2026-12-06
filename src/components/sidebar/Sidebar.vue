<template>
  <div
    class="absolute top-0 left-0 h-full w-[72px] hover:w-64 backdrop-blur-xl border-r z-[100] transition-all duration-300 ease-in-out flex flex-col group overflow-hidden font-sans"
    :class="[
      isDark
        ? 'bg-slate-900/95 border-slate-800 shadow-[10px_0_30px_rgba(0,0,0,0.45)]'
        : 'bg-white/95 border-slate-200 shadow-[10px_0_30px_rgba(0,0,0,0.05)]',
      effectClass
    ]"
    :style="accentVars"
  >
    <!-- LOGO Z CZAPKĄ MIKOŁAJA -->
    <div
      @click="handleLogoClick"
      class="h-20 flex items-center pl-4 border-b min-w-max shrink-0 cursor-pointer transition-colors"
      :class="isDark ? 'border-slate-800 hover:bg-slate-800/60' : 'border-slate-100 hover:bg-slate-50'"
      :title="uiMode === 'modern' ? 'Wróć do Pulpitu Bento' : (isSubmenuCapable ? 'Kliknij, aby przełączyć między Menu Modułu a Menu Głównym' : '')"
    >
      <div class="relative w-10 h-10 shrink-0">
        <ChristmasAccents variant="hat" size="sm" />
        <div class="w-full h-full hover:animate-[spin_2s_linear_infinite] rounded-full">
          <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M100 10C149.706 10 190 50.2944 190 100C190 149.706 149.706 190 100 190C50.2944 190 10 149.706 10 100C10 50.2944 50.2944 10 100 10Z" :stroke="activeAccentHex" stroke-width="12" />
            <line x1="100" y1="10" x2="100" y2="35" :stroke="isDark ? '#0f172a' : '#ffffff'" stroke-width="8" />
            <line x1="100" y1="165" x2="100" y2="190" :stroke="isDark ? '#0f172a' : '#ffffff'" stroke-width="8" />
            <g>
              <circle cx="100" cy="100" r="70" :fill="activeAccentHex" />
              <path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="white" />
            </g>
          </svg>
        </div>
      </div>
      <div class="ml-3 flex flex-col opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-100">
        <span class="font-black tracking-tighter text-2xl leading-none" :class="isDark ? 'text-white' : 'text-slate-800'">
          EKO<span :style="{ color: activeAccentHex }">EN</span>
        </span>
        <span v-if="isOffersMenuMode" class="text-[9px] font-black uppercase tracking-widest mt-0.5" :style="{ color: activeAccentHex }">
          Nawigacja Ofert
        </span>
        <span v-else-if="isAnalyticsMenuMode" class="text-[9px] font-black uppercase tracking-widest mt-0.5" :style="{ color: activeAccentHex }">
          Nawigacja BI
        </span>
      </div>
    </div>

    <!-- ================================================================ -->
    <!-- WARIANT A: DEDYKOWANE BOCZNE MENU OFERT (GDY WIDOK === 'offers') -->
    <!-- ================================================================ -->
    <div v-if="isOffersMenuMode" class="flex-1 py-4 flex flex-col gap-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
      <button
        type="button"
        @click="handleContextBackClick"
        class="nav-item relative flex items-center pl-5 py-2.5 mx-2 rounded-xl transition-all duration-200 border font-bold cursor-pointer"
        :class="isDark
          ? 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-white hover:text-slate-900 hover:border-white'
          : 'border-slate-200/80 bg-slate-50/80 text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900'"
      >
        <div class="w-8 flex justify-center shrink-0">
          <svg v-if="uiMode === 'modern'" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
          <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </div>
        <span class="ml-3 text-xs uppercase tracking-wider whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
          Menu główne
        </span>
      </button>

      <div class="my-1.5 border-t mx-4 w-10 group-hover:w-[224px] transition-all duration-300" :class="isDark ? 'border-slate-800' : 'border-slate-100'"></div>

      <template v-for="tab in offerSidebarTabs" :key="tab.id">
        <div v-if="tab.dividerBefore" class="my-1.5 border-t mx-4 w-10 group-hover:w-[224px] transition-all duration-300" :class="isDark ? 'border-slate-800' : 'border-slate-100'"></div>

        <button
          type="button"
          @click="selectOfferTab(tab.id)"
          :class="getSubTabBtnClass(settingsStore.offersActiveTab === tab.id)"
          :title="`${tab.label} (${tab.count})`"
        >
          <div :class="getIndicatorClass(settingsStore.offersActiveTab === tab.id, true)"></div>

          <div class="w-8 flex justify-center shrink-0 relative">
            <span v-html="tab.icon" class="w-5 h-5"></span>
            <span
              v-if="tab.count > 0 && settingsStore.offersActiveTab !== tab.id"
              class="absolute -top-1 -right-0.5 min-w-[14px] h-[14px] px-1 rounded-full text-[8px] font-black flex items-center justify-center group-hover:opacity-0 transition-opacity"
              :class="tab.alertDot ? 'bg-rose-500 text-white' : (isDark ? 'bg-slate-700 text-slate-200' : 'bg-slate-200 text-slate-700')"
            >
              {{ tab.count > 99 ? '99' : tab.count }}
            </span>
          </div>

          <span class="ml-2.5 text-[12.5px] truncate flex-1 text-left opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
            {{ tab.label }}
          </span>

          <span
            class="mr-3 px-2 py-0.5 rounded-full text-[10px] font-black font-mono shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75"
            :class="settingsStore.offersActiveTab === tab.id ? 'bg-white/25 text-white' : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')"
          >
            {{ tab.count }}
          </span>
        </button>
      </template>
    </div>

    <!-- ================================================================ -->
    <!-- WARIANT A2: DEDYKOWANE BOCZNE MENU ANALITYKI I RAPORTÓW (BI)     -->
    <!-- ================================================================ -->
    <div v-else-if="isAnalyticsMenuMode" class="flex-1 py-4 flex flex-col gap-1 overflow-y-auto overflow-x-hidden custom-scrollbar">
      <button
        type="button"
        @click="handleContextBackClick"
        class="nav-item relative flex items-center pl-5 py-2.5 mx-2 rounded-xl transition-all duration-200 border font-bold cursor-pointer"
        :class="isDark
          ? 'border-slate-700/80 bg-slate-800/70 text-slate-300 hover:bg-white hover:text-slate-900 hover:border-white'
          : 'border-slate-200/80 bg-slate-50/80 text-slate-600 hover:bg-slate-900 hover:text-white hover:border-slate-900'"
      >
        <div class="w-8 flex justify-center shrink-0">
          <svg v-if="uiMode === 'modern'" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
          <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
        </div>
        <span class="ml-3 text-xs uppercase tracking-wider whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
          Menu główne
        </span>
      </button>

      <div class="my-1.5 border-t mx-4 w-10 group-hover:w-[224px] transition-all duration-300" :class="isDark ? 'border-slate-800' : 'border-slate-100'"></div>

      <template v-for="cat in analyticsSidebarCategories" :key="cat.id">
        <div v-if="cat.dividerBefore" class="my-1.5 border-t mx-4 w-10 group-hover:w-[224px] transition-all duration-300" :class="isDark ? 'border-slate-800' : 'border-slate-100'"></div>

        <button
          type="button"
          @click="selectAnalyticsCategory(cat.id)"
          :class="getSubTabBtnClass(analyticsStore.activeCategory === cat.id)"
          :title="`${cat.label} (${cat.count} modeli)`"
        >
          <div :class="getIndicatorClass(analyticsStore.activeCategory === cat.id, true)"></div>

          <div class="w-8 flex justify-center shrink-0 relative">
            <span v-html="cat.icon" class="w-5 h-5"></span>
          </div>

          <span class="ml-2.5 text-[12.5px] truncate flex-1 text-left opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
            {{ cat.label }}
          </span>

          <span
            class="mr-3 px-2 py-0.5 rounded-full text-[10px] font-black font-mono shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75"
            :class="analyticsStore.activeCategory === cat.id ? 'bg-white/25 text-white' : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600')"
          >
            {{ cat.count }}
          </span>
        </button>
      </template>
    </div>

    <!-- ================================================================ -->
    <!-- WARIANT B: GŁÓWNE MENU SYSTEMU EKOEN                             -->
    <!-- ================================================================ -->
    <div v-else class="flex-1 py-6 flex flex-col gap-1.5 overflow-y-auto overflow-x-hidden custom-scrollbar">
      <button v-if="canShowPanel('map')" @click="switchMainModule('map')" :class="getBtnClass(currentView === 'map')">
        <div :class="getIndicatorClass(currentView === 'map')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Mapa systemu</span>
      </button>

      <button v-if="canShowPanel('stations')" @click="switchMainModule('stations')" :class="getBtnClass(currentView === 'stations')">
        <div :class="getIndicatorClass(currentView === 'stations')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Baza stacji</span>
      </button>

      <button v-if="canShowPanel('technicians')" @click="switchMainModule('technicians')" :class="getBtnClass(currentView === 'technicians')">
        <div :class="getIndicatorClass(currentView === 'technicians')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Zasoby techniczne</span>
      </button>

      <button v-if="canShowPanel('storage')" @click="switchMainModule('storage')" :class="getBtnClass(currentView === 'storage')">
        <div :class="getIndicatorClass(currentView === 'storage')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Sprzęt i magazyn</span>
      </button>

      <div class="my-2 border-t mx-4 w-12 group-hover:w-full transition-all duration-300" :class="isDark ? 'border-slate-800' : 'border-slate-100'"></div>

      <button v-if="canShowPanel('hotline')" @click="switchMainModule('hotline')" :class="getBtnClass(currentView === 'hotline')">
        <div :class="getIndicatorClass(currentView === 'hotline')"></div>
        <div class="w-8 flex justify-center shrink-0 relative">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            <path d="M8 9h8"/>
            <path d="M8 13h5"/>
          </svg>
          <span
            v-if="hotlineStore.deptBadgeCount > 0"
            class="absolute -top-1.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black font-mono flex items-center justify-center shadow-sm ring-2 animate-pulse"
            :class="isDark ? 'ring-slate-900' : 'ring-white'"
            :title="auth.can('hotline', 'dispatch')
              ? `Nowe wątki z Call Center do rozdzielenia: ${hotlineStore.deptBadgeCount}`
              : `Wątki przekazane na Twój dział (${auth.userDepartment}): ${hotlineStore.deptBadgeCount}`"
          >
            {{ hotlineStore.deptBadgeCount > 99 ? '99' : hotlineStore.deptBadgeCount }}
          </span>
        </div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Infolinia • Wątki</span>
      </button>

      <button v-if="canShowPanel('tickets')" @click="openTicketsModule" :class="getBtnClass(currentView === 'tickets')">
        <div :class="getIndicatorClass(currentView === 'tickets')"></div>
        <div class="w-8 flex justify-center shrink-0 relative">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8l8 8v10a2 2 0 0 1-2 2z"/><polyline points="14 2 14 10 22 10"/><line x1="9" x2="15" y1="15" y2="15"/><line x1="9" x2="11" y1="11" y2="11"/></svg>
          <span
            v-if="ticketsSidebarBadge.count > 0"
            class="absolute -top-1.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full text-white text-[9px] font-black font-mono flex items-center justify-center shadow-sm ring-2 animate-pulse"
            :class="[ticketsSidebarBadge.bgClass, isDark ? 'ring-slate-900' : 'ring-white']"
            :title="ticketsSidebarBadge.title"
          >
            {{ ticketsSidebarBadge.count > 99 ? '99' : ticketsSidebarBadge.count }}
          </span>
        </div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Aktualne zgłoszenia</span>
      </button>

      <button v-if="canShowPanel('clients')" @click="switchMainModule('clients')" :class="getBtnClass(currentView === 'clients')">
        <div :class="getIndicatorClass(currentView === 'clients')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 8v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M3 8h18"/><path d="M16 12v-2"/><path d="M8 12v-2"/><path d="M12 16v-6"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Baza klientów</span>
      </button>

      <button v-if="canShowPanel('schedule')" @click="switchMainModule('schedule')" :class="getBtnClass(currentView === 'schedule')">
        <div :class="getIndicatorClass(currentView === 'schedule')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Harmonogram</span>
      </button>

      <button v-if="canShowPanel('analytics')" @click="openAnalyticsModule" :class="getBtnClass(currentView === 'analytics')">
        <div :class="getIndicatorClass(currentView === 'analytics')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
          {{ currentView === 'analytics' ? 'Analityka (Menu →)' : 'Analityka i Raporty' }}
        </span>
      </button>

      <button v-if="canShowPanel('billings')" @click="switchMainModule('billings')" :class="getBtnClass(currentView === 'billings')">
        <div :class="getIndicatorClass(currentView === 'billings')"></div>
        <div class="w-8 flex justify-center shrink-0"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg></div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Rozliczenia</span>
      </button>

      <button v-if="auth.offerPermissions.canViewPanel" @click="openOffersModule" :class="getBtnClass(currentView === 'offers')">
        <div :class="getIndicatorClass(currentView === 'offers')"></div>
        <div class="w-8 flex justify-center shrink-0 relative">
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
            <polyline points="14 2 14 8 20 8"/>
            <line x1="16" y1="13" x2="8" y2="13"/>
            <line x1="16" y1="17" x2="8" y2="17"/>
            <polyline points="10 9 9 9 8 9"/>
          </svg>
          <span
            v-if="adminOfferRequestsCount > 0"
            class="absolute -top-1.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black font-mono flex items-center justify-center shadow-sm ring-2 animate-pulse"
            :class="isDark ? 'ring-slate-900' : 'ring-white'"
            :title="`Prośby o wycenę / oferty robocze: ${adminOfferRequestsCount}`"
          >
            {{ adminOfferRequestsCount > 99 ? '99' : adminOfferRequestsCount }}
          </span>
        </div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">
          {{ currentView === 'offers' ? 'Oferty (Menu →)' : 'Oferty i Wyceny' }}
        </span>
      </button>
    </div>

    <!-- DOLNA SEKCJA -->
    <div class="mt-auto pb-4 pt-3 border-t flex flex-col gap-1 shrink-0 w-full" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
      <button @click="switchMainModule('settings')" :class="getBtnClass(currentView === 'settings')">
        <div :class="getIndicatorClass(currentView === 'settings')"></div>
        <div class="w-8 flex justify-center shrink-0 relative">
          <svg class="w-5 h-5 transition-all duration-300 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
          <span
            v-if="settingsStore.totalFeedbackUnread > 0"
            class="absolute -top-1.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9px] font-black font-mono flex items-center justify-center shadow-sm ring-2 animate-pulse"
            :class="isDark ? 'ring-slate-900' : 'ring-white'"
            :title="`Nieprzeczytane wiadomości w czacie: ${settingsStore.totalFeedbackUnread}`"
          >
            {{ settingsStore.totalFeedbackUnread > 99 ? '99' : settingsStore.totalFeedbackUnread }}
          </span>
        </div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Ustawienia</span>
      </button>

      <button
        @click="handleLogout"
        class="nav-item relative flex items-center pl-5 py-3 mx-2 rounded-xl transition-all duration-200 min-w-max border border-transparent font-medium cursor-pointer"
        :class="isDark
          ? 'text-slate-400 hover:bg-rose-950/60 hover:text-rose-400 hover:border-rose-800/70'
          : 'text-slate-500 hover:bg-red-50 hover:text-red-500 hover:border-red-200'"
      >
        <div class="w-8 flex justify-center shrink-0">
          <svg class="w-5 h-5 shrink-0 scale-x-[-1] transition-all duration-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
        </div>
        <span class="ml-3 text-sm opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75">Wyloguj</span>
      </button>

      <SystemCredits variant="sidebar" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../../stores/useAuthStore'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useTicketsStore, isTicketInVerification, isHotlineTriageStage, getSubmissionTargetDept, isSubmissionCode } from '../../stores/useTicketsStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useAnalyticsStore } from '../../stores/useAnalyticsStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTheme } from '../../composables/useTheme'
import { formatAccountName } from '../../composables/userFormat'
import SystemCredits from '../../common/SystemCredits.vue'
import ChristmasAccents from '../../common/ChristmasAccents.vue'

const auth = useAuthStore()
const hotlineStore = useHotlineStore()
const offersStore = useOffersStore()
const ticketsStore = useTicketsStore()
const techniciansStore = useTechniciansStore()
const analyticsStore = useAnalyticsStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const normalizePersonKey = (val) =>
  String(val || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const normalizedUserRole = computed(() => String(auth.user?.role || '').trim().toUpperCase())
const isAdminOrHigher = computed(() => auth.isDev || normalizedUserRole.value === 'ADMIN')
const isTechnicianRole = computed(() =>
  normalizedUserRole.value === 'TECHNICIAN' || normalizedUserRole.value === 'SUBCONTRACTOR'
)

// Plakietka na Ofertach dla ADMIN i DEV: liczba próśb o ofertę / szkiców do wyceny
const adminOfferRequestsCount = computed(() => {
  if (!isAdminOrHigher.value) return 0
  if (offersStore.kpiStats && typeof offersStore.kpiStats.draftsCount === 'number') {
    return offersStore.kpiStats.draftsCount
  }
  return (offersStore.offers || []).filter(o => {
    const st = String(o.status_offer || '').trim().toUpperCase()
    if (['ANULOWANE', 'ODRZUCONA', 'ZAAKCEPTOWANA', 'WYSŁANA', 'ARCHIWUM'].includes(st)) return false
    return st === 'PRZYGOTOWANIE' || !o.offer_number || o.offer_number === '-'
  }).length
})

// Identyfikacja zalogowanego technika po e-mailu / loginie (odporna na polskie znaki)
const currentTechIdentity = computed(() => {
  const rawLogin = String(auth.user?.email || auth.user?.username || '').trim()
  if (!rawLogin) return { ids: new Set(), names: new Set() }

  const loginLow = rawLogin.toLowerCase()
  const localPartKey = normalizePersonKey(loginLow.split('@')[0])
  const formattedKey = normalizePersonKey(formatAccountName(rawLogin))

  const ids = new Set()
  const names = new Set()
  if (localPartKey) names.add(localPartKey)
  if (formattedKey) names.add(formattedKey)

  const localTokens = localPartKey.split(' ').filter(Boolean)

  ;(techniciansStore.technicians || []).forEach(t => {
    if (!t) return
    const tMail = String(t.email || '').trim().toLowerCase()
    const tNameNorm = normalizePersonKey(t.name)
    const tTokens = tNameNorm.split(' ').filter(Boolean)

    const exactEmail = Boolean(tMail && tMail === loginLow)
    const exactName = Boolean(tNameNorm && (tNameNorm === localPartKey || tNameNorm === formattedKey))
    const initialAndSurname = Boolean(
      localTokens.length === 2 &&
      localTokens[0].length === 1 &&
      tTokens.length >= 2 &&
      tTokens[0].startsWith(localTokens[0]) &&
      tTokens[tTokens.length - 1] === localTokens[1]
    )

    if (exactEmail || exactName || initialAndSurname) {
      if (t.id) ids.add(String(t.id).trim().toLowerCase())
      if (tNameNorm) names.add(tNameNorm)
    }
  })

  return { ids, names }
})

// Plakietka na Aktualnych zgłoszeniach dla TECHNICIAN: przypisane zlecenia z dopisanymi uwagami
const techAttentionTicketsCount = computed(() => {
  if (!isTechnicianRole.value) return 0
  const { ids, names } = currentTechIdentity.value
  if (ids.size === 0 && names.size === 0) return 0

  const seenCodes = new Set()
  let count = 0

  ;(ticketsStore.tickets || []).forEach(t => {
    if (!t) return
    const code = String(t.ticket_code || t.ekoen_code || t.ticket_number || t.id || '').trim().toLowerCase()
    if (!code || seenCodes.has(code)) return
    seenCodes.add(code)

    const stCombined = `${t.status || ''} ${t.ticket_status || ''} ${t.settlement_status || ''}`.toLowerCase()
    if (stCombined.includes('anulow') || stCombined.includes('cancel')) return
    const isClosedAndSettled =
      (stCombined.includes('zakończ') || stCombined.includes('zamknięt') || stCombined.includes('closed')) &&
      (stCombined.includes('rozliczone') || stCombined.includes('poprawione')) &&
      !stCombined.includes('nierozliczone') &&
      !stCombined.includes('wstępn')
    if (isClosedAndSettled) return

    const attStatus = String(t.attention_status || '').trim()
    const attNote = String(t.attention_note || '').trim()
    const hasAttention =
      (attNote !== '' && attNote !== '-') ||
      (attStatus !== '' && !['BRAK', 'NONE', 'FALSE', '0', 'OK'].includes(attStatus.toUpperCase()))
    if (!hasAttention) return

    const rawAssigned = String(t.technician_id || t.technician || t.tech || '').trim()
    if (!rawAssigned) return

    const assignedParts = rawAssigned.split(/[,;/]+/).map(s => s.trim()).filter(Boolean)
    const isMine = assignedParts.some(part => {
      if (ids.has(part.toLowerCase())) return true
      const normPart = normalizePersonKey(part)
      return Boolean(normPart && names.has(normPart))
    })

    if (isMine) count++
  })

  return count
})

const canVerifyTicketsInSidebar = computed(() =>
  auth.isDev || auth.can('tickets', 'verify') || auth.can('tickets', 'hotlineTriage')
)

const pendingSubmissionsBadge = computed(() => {
  if (isTechnicianRole.value) return { count: 0, title: '', bgClass: 'bg-rose-500' }
  const pool = ticketsStore.moduleMemory?.zgloszenia || ticketsStore.moduleMemory?.ekoen || ticketsStore.tickets || []
  const myDept = auth.userDepartment || 'SERWIS'

  if (auth.isDev) {
    const cnt = pool.filter(t => {
      const vs = String(t?.verification_status || '').toUpperCase()
      return vs === 'HOTLINE_TRIAGE' || vs === 'PENDING'
    }).length
    return { count: cnt, title: `Zgłoszenia do rozdzielenia / weryfikacji: ${cnt}`, bgClass: 'bg-rose-500' }
  }

  if (auth.can('tickets', 'hotlineTriage')) {
    const cnt = pool.filter(t => String(t?.verification_status || '').toUpperCase() === 'HOTLINE_TRIAGE').length
    return { count: cnt, title: `Zgłoszenia z Call Center do rozdzielenia: ${cnt}`, bgClass: 'bg-amber-500' }
  }

  if (myDept === 'INFOLINIA') {
    const cnt = pool.filter(t => {
      const vs = String(t?.verification_status || '').toUpperCase()
      return vs === 'HOTLINE_INFO_REQ' || vs === 'INFO_REQUESTED'
    }).length
    return { count: cnt, title: `Zgłoszenia do uzupełnienia przez Call Center: ${cnt}`, bgClass: 'bg-amber-500' }
  }

  if (auth.can('tickets', 'verify')) {
    const cnt = pool.filter(t => {
      if (!isTicketInVerification(t) || isHotlineTriageStage(t)) return false
      if (getSubmissionTargetDept(t) !== myDept) return false
      const vs = String(t?.verification_status || '').toUpperCase()
      return vs === 'PENDING' || (!vs && isSubmissionCode(t.ticket_number || t.ekoen_code))
    }).length
    return { count: cnt, title: `Zgłoszenia przekazane na Twój dział (${myDept}): ${cnt}`, bgClass: 'bg-rose-500' }
  }

  return { count: 0, title: '', bgClass: 'bg-rose-500' }
})

const ticketsSidebarBadge = computed(() => {
  if (isTechnicianRole.value && techAttentionTicketsCount.value > 0) {
    return {
      count: techAttentionTicketsCount.value,
      title: `Zlecenia z dopisanymi uwagami: ${techAttentionTicketsCount.value}`,
      bgClass: 'bg-rose-500'
    }
  }
  return pendingSubmissionsBadge.value
})

const openTicketsModule = () => {
  showContextSubmenu.value = false
  if (auth.userDepartment === 'INFOLINIA' || (pendingSubmissionsBadge.value.count > 0 && canVerifyTicketsInSidebar.value)) {
    ticketsStore.activeModule = 'zgloszenia'
    ticketsStore.activeTabs = []
  }
  emit('switch-view', 'tickets')
}

let sidebarBadgePollTimer = null

const refreshSidebarBadgeSources = () => {
  if (typeof document !== 'undefined' && document.hidden) return
  if (!auth.isClientPortalRole && (auth.hasPanelAccess ? auth.hasPanelAccess('hotline') : true)) {
    hotlineStore.fetchForumData?.(true)
  }
  if (isAdminOrHigher.value && auth.offerPermissions?.canViewPanel) {
    offersStore.fetchOffersData?.(true)
  }
  if (canVerifyTicketsInSidebar.value || !isTechnicianRole.value) {
    ticketsStore.ensureAllTicketPoolsLoaded?.()
  }
  if (isTechnicianRole.value) {
    ticketsStore.fetchTicketsData?.(true)
    if (!techniciansStore.technicians?.length) {
      techniciansStore.fetchTechniciansData?.(true)
    }
  }
}

onMounted(() => {
  refreshSidebarBadgeSources()
  sidebarBadgePollTimer = setInterval(refreshSidebarBadgeSources, 60000)
})

onUnmounted(() => {
  if (sidebarBadgePollTimer) {
    clearInterval(sidebarBadgePollTimer)
    sidebarBadgePollTimer = null
  }
})

const props = defineProps({
  currentView: String,
  uiMode: { type: String, default: 'classic' }
})

const emit = defineEmits(['switch-view', 'open-settings', 'toggle-ui', 'logout'])

// Dynamiczny kolor tylko dla Poziomu 0 (DEV)
const activeAccentHex = computed(() => {
  if (!auth.isDev) return '#58b347'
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
  '--sb-accent': activeAccentHex.value,
  '--sb-accent-soft': hexToRgba(activeAccentHex.value, isDark.value ? 0.16 : 0.10),
  '--sb-accent-border': hexToRgba(activeAccentHex.value, 0.35),
  '--sb-accent-glow': hexToRgba(activeAccentHex.value, 0.35)
}))

const effectClass = computed(() => {
  if (!auth.isDev) return ''
  if (settingsStore.colorEffect === 'pulse') return 'sb-fx-pulse'
  if (settingsStore.colorEffect === 'breathe') return 'sb-fx-breathe'
  return ''
})

const canShowPanel = (panelKey) => {
  return auth.hasPanelAccess ? auth.hasPanelAccess(panelKey) : true
}

const showContextSubmenu = ref(props.currentView === 'offers' || props.currentView === 'analytics')

watch(
  () => [props.currentView, props.uiMode],
  ([nextView]) => {
    showContextSubmenu.value = (nextView === 'offers' || nextView === 'analytics')
  },
  { immediate: true }
)

const isSubmenuCapable = computed(() =>
  props.currentView === 'analytics' || (props.currentView === 'offers' && auth.offerPermissions.canViewPanel)
)

const isOffersMenuMode = computed(() =>
  props.currentView === 'offers' && (props.uiMode === 'modern' || showContextSubmenu.value) && auth.offerPermissions.canViewPanel
)

const isAnalyticsMenuMode = computed(() =>
  props.currentView === 'analytics' && (props.uiMode === 'modern' || showContextSubmenu.value)
)

const handleContextBackClick = () => {
  if (props.uiMode === 'modern') {
    emit('switch-view', 'dashboard')
  } else {
    showContextSubmenu.value = false
  }
}

const handleLogoClick = () => {
  if (props.uiMode === 'modern') {
    emit('switch-view', 'dashboard')
  } else if (isSubmenuCapable.value) {
    showContextSubmenu.value = !showContextSubmenu.value
  }
}

const switchMainModule = (viewName) => {
  showContextSubmenu.value = false
  emit('switch-view', viewName)
}

const openOffersModule = () => {
  if (props.currentView === 'offers') showContextSubmenu.value = true
  else emit('switch-view', 'offers')
}

const openAnalyticsModule = () => {
  if (props.currentView === 'analytics') showContextSubmenu.value = true
  else emit('switch-view', 'analytics')
}

const selectAnalyticsCategory = (catId) => {
  analyticsStore.setCategory(catId)
}

const selectOfferTab = (tabId) => {
  settingsStore.setOffersTab(tabId)
}

const analyticsSidebarCategories = computed(() => {
  const all = analyticsStore.allModels || []
  const countIn = (cid) => cid === 'MOJE RAPORTY'
    ? (analyticsStore.customModels || []).length
    : all.filter(m => m.category === cid).length

  return [
    {
      id: 'KSIĘGOWOŚĆ',
      label: 'Księgowość i FV',
      count: countIn('KSIĘGOWOŚĆ'),
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>'
    },
    {
      id: 'FINANSE',
      label: 'Finanse i Marża',
      count: countIn('FINANSE'),
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>'
    },
    {
      id: 'SERWIS',
      label: 'Serwis i Zgłoszenia',
      count: countIn('SERWIS'),
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>'
    },
    {
      id: 'ZESPÓŁ',
      label: 'Zespół i Grafik',
      count: countIn('ZESPÓŁ'),
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
    },
    {
      id: 'OFERTY',
      label: 'Oferty CPQ',
      count: countIn('OFERTY'),
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
    },
    {
      id: 'MAGAZYN_STACJE',
      label: 'Stacje i Magazyn',
      count: countIn('MAGAZYN_STACJE'),
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>'
    },
    {
      id: 'MOJE RAPORTY',
      label: '★ Moje Modele',
      count: countIn('MOJE RAPORTY'),
      dividerBefore: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
    }
  ]
})

const offerSidebarTabs = computed(() => {
  const stats = offersStore.kpiStats || {}
  const unscheduledCount = typeof stats.unscheduledCount === 'number' ? stats.unscheduledCount : 0

  return [
    {
      id: 'ACTIVE',
      label: 'Wszystkie aktywne',
      count: stats.activeCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>'
    },
    {
      id: 'DRAFTS',
      label: 'Robocze / Do wyceny',
      count: stats.draftsCount || 0,
      alertDot: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>'
    },
    {
      id: 'UNSCHEDULED',
      label: 'Bez wizyty w grafiku',
      count: unscheduledCount,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><line x1="10" y1="14" x2="14" y2="18"/><line x1="14" y1="14" x2="10" y2="18"/></svg>'
    },
    {
      id: 'READY_TO_BILL',
      label: 'Gotowe do FV',
      count: stats.readyToBillCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>'
    },
    {
      id: 'MISSING_REPORT',
      label: 'Bez raportu!',
      count: stats.missingReportCount || 0,
      alertDot: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'
    },
    {
      id: 'COLLECTIVE',
      label: 'Faktury zbiorcze',
      count: stats.collectiveCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
    },
    {
      id: 'FLAGGED',
      label: 'Wymagają uwagi',
      count: stats.flaggedCount || 0,
      alertDot: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>'
    },
    {
      id: 'ARCHIVE',
      label: 'Zamknięte / Archiwum',
      count: stats.archiveCount || 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>'
    },
    {
      id: 'CATALOG',
      label: 'Cennik i Części',
      count: (offersStore.catalog || []).length,
      dividerBefore: true,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>'
    }
  ]
})

const getBtnClass = (isActive) => {
  if (isActive) {
    return 'sb-nav-active nav-item relative flex items-center pl-5 py-3 mx-2 rounded-xl transition-all duration-200 min-w-max border text-white font-bold cursor-pointer'
  }
  const baseColor = isDark.value ? 'text-slate-400' : 'text-slate-500'
  return `sb-nav-idle nav-item relative flex items-center pl-5 py-3 mx-2 rounded-xl transition-all duration-200 min-w-max border font-medium border-transparent cursor-pointer ${baseColor}`
}

const getSubTabBtnClass = (isActive) => {
  if (isActive) {
    return 'sb-nav-active nav-item relative flex items-center pl-5 py-2.5 mx-2 rounded-xl transition-all duration-200 border text-white font-bold cursor-pointer overflow-hidden'
  }
  const baseColor = isDark.value ? 'text-slate-400' : 'text-slate-500'
  return `sb-nav-idle nav-item relative flex items-center pl-5 py-2.5 mx-2 rounded-xl transition-all duration-200 border font-semibold border-transparent cursor-pointer overflow-hidden ${baseColor}`
}

const getIndicatorClass = (isActive, compact = false) => {
  const hCls = compact ? 'h-7' : 'h-8'
  if (isActive) {
    return `active-indicator absolute left-0 top-1/2 -translate-y-1/2 w-1.5 ${hCls} bg-white rounded-r-md transition-all`
  }
  return `active-indicator hidden absolute left-0 top-1/2 -translate-y-1/2 w-1.5 ${hCls} bg-white rounded-r-md transition-all`
}

function handleLogout() {
  localStorage.removeItem('ekoen_user_session')
  sessionStorage.clear()
  emit('logout')
}
</script>

<style scoped>
.sb-nav-active {
  background-color: var(--sb-accent);
  border-color: var(--sb-accent);
  box-shadow: 0 4px 14px var(--sb-accent-glow);
}

.sb-nav-idle:hover {
  background-color: var(--sb-accent-soft);
  color: var(--sb-accent);
  border-color: var(--sb-accent-border);
}

@keyframes sbPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.22) brightness(1.06); }
}
@keyframes sbBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.07); }
}
.sb-fx-pulse .sb-nav-active { animation: sbPulse 3s ease-in-out infinite; }
.sb-fx-breathe .sb-nav-active { animation: sbBreathe 4.8s ease-in-out infinite; }
</style>