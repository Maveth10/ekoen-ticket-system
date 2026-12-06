<template>
  <div
    id="app-root"
    :style="[accentCssVars, appRootViewportStyle]"
    class="font-sans relative w-full overflow-hidden flex flex-col transition-colors duration-300"
    :class="isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800'"
  >
    <!-- Niewidoczna sonda pełnej ramki do pomiaru realnie widocznej części ekranu telefonu (także wewnątrz iframe GAS) -->
    <Teleport to="body">
      <div
        ref="viewportProbeRef"
        class="fixed inset-0 pointer-events-none -z-50 opacity-0"
        aria-hidden="true"
      ></div>
    </Teleport>

    <!-- ========================================== -->
    <!-- EKRAN WYBORU DOSTĘPU                       -->
    <!-- ========================================== -->
    <div
      v-if="!isAuthenticated"
      class="absolute inset-0 z-[999999] flex flex-col items-center justify-center font-sans p-4 transition-colors"
      :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50'"
    >
      <div class="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          class="absolute -top-[20%] -left-[10%] w-[70%] h-[70%] rounded-full blur-3xl opacity-50"
          :style="{ background: `radial-gradient(circle, ${hexWithAlpha(activeAccentHex, 0.25)} 0%, transparent 70%)` }"
        ></div>
        <div class="absolute -bottom-[20%] -right-[10%] w-[60%] h-[60%] rounded-full bg-gradient-to-tl from-blue-500/10 to-transparent blur-3xl opacity-50"></div>
      </div>

      <!-- Padający śnieg i zimowa zaspa na ekranie logowania -->
      <ChristmasAccents variant="login-backdrop" :isDark="isDark" />

      <div
        class="w-full max-w-md p-8 md:p-10 rounded-[2rem] shadow-[0_20px_60px_-15px_rgba(0,0,0,0.18)] border relative z-10 animate-fadeIn"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
      >
        <!-- Girlanda lampek + interaktywna Choinka i machający Bałwanek -->
        <ChristmasAccents variant="login-card-decor" :isDark="isDark" />

        <div class="flex justify-center mb-8">
          <div class="flex items-center gap-3 group">
            <div class="relative w-12 h-12 shrink-0 rounded-full flex items-center justify-center bg-[var(--acc-soft)]">
              <ChristmasAccents variant="hat" size="md" />
              <svg viewBox="0 0 200 200" class="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M100 10C149.706 10 190 50.2944 190 100C190 149.706 149.706 190 100 190C50.2944 190 10 149.706 10 100C10 50.2944 50.2944 10 100 10Z" :stroke="activeAccentHex" stroke-width="12" />
                <g><circle cx="100" cy="100" r="70" :fill="activeAccentHex" /><path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="white" /></g>
              </svg>
            </div>
            <div class="flex flex-col">
              <span class="font-black tracking-tighter text-2xl leading-none" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                EKO<span class="text-[var(--acc)]">EN</span>
              </span>
              <span class="text-[9px] font-black uppercase tracking-widest text-slate-400">Field Service</span>
            </div>
          </div>
        </div>

        <!-- KROK A: STANDARDOWE LOGOWANIE -->
        <template v-if="!requirePasswordSetup">
          <div class="text-center mb-8">
            <h2 class="text-xl font-black tracking-tight" :class="isDark ? 'text-slate-100' : 'text-slate-800'">Witaj w systemie</h2>
            <p class="text-xs text-slate-400 font-medium mt-1.5">Zaloguj się, aby uzyskać dostęp do panelu</p>
          </div>

          <form @submit.prevent="handleFormLogin" class="flex flex-col gap-5">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 ml-1">Adres E-mail / Login</label>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                </div>
                <input
                  type="text"
                  v-model="formEmail"
                  class="w-full border rounded-xl pl-11 pr-4 py-3.5 text-sm font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                  placeholder="nazwa@firma.pl"
                  required
                />
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between mb-2 ml-1">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Hasło</label>
                <span class="text-[9.5px] font-semibold text-slate-400">1. logowanie? Wpisz sam login</span>
              </div>
              <div class="relative">
                <div class="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/></svg>
                </div>
                <input
                  :type="showPassword ? 'text' : 'password'"
                  v-model="formPassword"
                  class="w-full border rounded-xl pl-11 pr-12 py-3.5 text-sm font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                  placeholder="••••••••"
                />
                <button type="button" @click="showPassword = !showPassword" class="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer">
                  <svg v-if="!showPassword" class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
                  <svg v-else class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>
                </button>
              </div>
            </div>

            <div
              v-if="authError"
              class="text-[11px] font-bold p-3 rounded-lg border flex items-center gap-2"
              :class="isDark ? 'bg-red-500/15 text-red-300 border-red-500/35' : 'bg-red-50 text-red-500 border-red-100'"
            >
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {{ authError }}
            </div>

            <button
              type="submit"
              :disabled="isLoading"
              class="mt-2 w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[13px] font-black uppercase tracking-widest shadow-lg transition-all active:scale-[0.98] disabled:opacity-70 cursor-pointer"
              :style="{ boxShadow: `0 10px 24px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
            >
              <span v-if="!isLoading">Zaloguj się</span>
              <span v-else class="flex items-center gap-2">Weryfikacja...</span>
            </button>
          </form>
        </template>

        <!-- KROK B: WYMUSZENIE USTAWIENIA NOWEGO HASŁA (GDY PUSTE W sys_users) -->
        <template v-else>
          <div class="text-center mb-6">
            <span class="inline-flex px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] mb-3">
              Konfiguracja konta
            </span>
            <h2 class="text-xl font-black tracking-tight" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              Ustaw swoje hasło
            </h2>
            <p class="text-xs text-slate-400 font-medium mt-1.5">
              Konto <strong class="font-mono text-[var(--acc)]">{{ setupUsername }}</strong> nie ma jeszcze hasła. Utwórz je poniżej, aby się zalogować.
            </p>
          </div>

          <form @submit.prevent="handleSetupNewPassword" class="flex flex-col gap-4">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">Nowe hasło (min. 4 znaki)</label>
              <input
                :type="showPassword ? 'text' : 'password'"
                v-model="setupNewPassword"
                minlength="4"
                class="w-full border rounded-xl px-4 py-3.5 text-sm font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                placeholder="Wpisz nowe hasło..."
                required
              />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5 ml-1">Powtórz nowe hasło</label>
              <input
                :type="showPassword ? 'text' : 'password'"
                v-model="setupConfirmPassword"
                minlength="4"
                class="w-full border rounded-xl px-4 py-3.5 text-sm font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                placeholder="Powtórz hasło..."
                required
              />
            </div>

            <label class="flex items-center gap-2 text-xs font-bold text-slate-400 cursor-pointer select-none ml-1">
              <input type="checkbox" v-model="showPassword" class="rounded accent-[var(--acc)]" />
              <span>Pokaż wpisywane hasło</span>
            </label>

            <div
              v-if="authError"
              class="text-[11px] font-bold p-3 rounded-lg border flex items-center gap-2"
              :class="isDark ? 'bg-red-500/15 text-red-300 border-red-500/35' : 'bg-red-50 text-red-500 border-red-100'"
            >
              <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
              {{ authError }}
            </div>

            <button
              type="submit"
              :disabled="isLoading"
              class="mt-1 w-full flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[12.5px] font-black uppercase tracking-widest shadow-lg transition-all active:scale-[0.98] disabled:opacity-70 cursor-pointer"
              :style="{ boxShadow: `0 10px 24px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
            >
              <span v-if="!isLoading">Zapisz hasło i zaloguj się</span>
              <span v-else>Zapisywanie hasła...</span>
            </button>

            <button
              type="button"
              @click="cancelPasswordSetup"
              class="text-xs font-extrabold text-slate-400 hover:text-[var(--acc)] transition-colors cursor-pointer py-1"
            >
              ← Wróć do ekranu logowania
            </button>
          </form>
        </template>
      </div>

      <SystemCredits variant="login" class="mt-4 sm:mt-6 mb-5 sm:mb-0 relative z-10" />
    </div>

    <!-- ========================================== -->
    <!-- GŁÓWNA APLIKACJA                           -->
    <!-- ========================================== -->
    <template v-if="isAuthenticated">

      <!-- PASEK PODGLĄDU APLIKACJI JAKO INNA ROLA / UŻYTKOWNIK (AKCENT GŁÓWNY EKOEN) -->
      <div
        v-if="authStore.isSimulatingRole"
        class="shrink-0 w-full bg-[var(--acc)] text-white px-3 sm:px-5 py-1.5 z-[250] shadow-md border-b border-black/10 flex items-center justify-between gap-2 flex-wrap text-xs select-none"
      >
        <div class="flex items-center gap-2 min-w-0 flex-wrap">
          <span class="px-2 py-0.5 rounded-md bg-black/20 font-black text-[9.5px] uppercase tracking-widest shrink-0">
            Podgląd widoku
          </span>

          <select
            :value="authStore.userRole"
            @change="onChangeSimulatedRole($event.target.value)"
            class="h-7 pl-2.5 pr-7 rounded-lg bg-black/25 hover:bg-black/35 border border-white/25 text-white text-[11px] font-black uppercase tracking-wider outline-none cursor-pointer max-w-[270px] sm:max-w-none"
          >
            <optgroup
              v-for="dept in authStore.departmentsList.filter(d => d.dept_key !== 'SYSTEM')"
              :key="dept.dept_key"
              :label="dept.name"
              class="bg-slate-900 text-slate-300"
            >
              <option
                v-for="rOpt in authStore.rolesList.filter(r => r.role_key !== 'DEV' && (r.department_key || 'SERWIS') === dept.dept_key)"
                :key="rOpt.role_key"
                :value="rOpt.role_key"
                class="bg-slate-900 text-white"
              >
                {{ rOpt.label }} ({{ rOpt.role_key }})
              </option>
            </optgroup>
          </select>

          <span class="px-2 py-0.5 rounded-lg bg-black/20 border border-white/20 text-[10px] font-black uppercase tracking-wider shrink-0">
            Dział: {{ authStore.activeDepartmentDef?.name || authStore.userDepartment }}
          </span>

          <span
            v-if="authStore.previewState?.targetEmail"
            class="px-2 py-0.5 rounded-lg bg-black/20 border border-white/20 font-mono text-[10.5px] font-bold truncate max-w-[200px]"
          >
            Konto: {{ authStore.previewState.targetEmail }}
          </span>

          <span class="hidden lg:inline text-[11px] font-semibold text-white/90 truncate">
            • {{ authStore.isClientPortalRole ? 'Widok Portalu Klienta B2B' : 'Widzisz dokładnie te panele i przyciski, do których ma dostęp ta rola' }}
          </span>
        </div>

        <div class="flex items-center gap-1.5 ml-auto shrink-0">
          <button
            type="button"
            @click="exitRolePreviewToIam"
            class="h-7 px-2.5 rounded-lg bg-black/20 hover:bg-black/35 border border-white/25 text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors hidden sm:inline-flex items-center"
          >
            Edytuj tę rolę
          </button>
          <button
            type="button"
            @click="exitRolePreview"
            class="h-7 px-3 rounded-lg bg-white text-[var(--acc)] hover:brightness-95 text-[10.5px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all"
          >
            ✕ Wróć do DEV
          </button>
        </div>
      </div>

      <div class="flex-1 min-h-0 w-full relative overflow-hidden flex flex-row">

      <!-- WIDOK A: PANEL WEWNĘTRZNY (OBSŁUGUJE WSZYSTKIE ROLE WEWNĘTRZNE I WŁASNE ROLE DEV) -->
      <template v-if="!authStore.isClientPortalRole">
        <div class="flex h-full w-full relative">

          <!-- 1. PASEK BOCZNY DESKTOP (>= 1024px: zawsze w Klasycznym ORAZ dla Ofert/Analityki w Bento Desktop) -->
          <template v-if="showDesktopSidebar">
            <div
              class="h-full shrink-0 border-r z-30 transition-all duration-300 ease-in-out"
              :class="[
                isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white',
                isSidebarExpanded ? 'w-64' : 'w-[72px]'
              ]"
            ></div>
            <div
              class="fixed top-0 left-0 h-full z-40"
              @mouseenter="onSidebarMouseEnter"
              @mouseleave="onSidebarMouseLeave"
            >
              <Sidebar
                :currentView="currentActiveView"
                :uiMode="uiMode"
                @switch-view="changeView"
                @toggle-ui="setUiMode"
                @logout="handleLogout"
              />
            </div>
          </template>

          <!-- 2. BENTO BOX: Wyciągane języczkiem (z krawędzi ekranu lub z krawędzi Sidebara!) oraz gestem na mobile -->
          <template v-if="isMobileViewport || uiMode === 'modern'">
            <!-- Przyciemnienie tła podczas wyciągania szuflady Bento -->
            <div
              v-if="isActivelyPullingBento"
              class="fixed inset-0 z-[115] bg-slate-950/45 pointer-events-none"
              :style="{ opacity: Math.min(1, tabDragX / 260) }"
            ></div>

            <!-- Czuła strefa dotyku przy lewej krawędzi wyłącznie na tabletach (768px–1023px) -->
            <div
              v-if="isMobileViewport && !isPhoneViewport && currentActiveView !== 'dashboard'"
              id="bento-left-edge-zone"
              class="fixed left-0 top-0 bottom-16 w-3.5 z-[94] touch-pan-y"
            ></div>

            <div
              class="absolute inset-0 z-[120] shadow-2xl will-change-transform"
              :class="[
                isActivelyPullingBento ? '' : 'transition-transform duration-300 cubic-bezier(0.16, 1, 0.3, 1)',
                currentActiveView !== 'dashboard' && !isActivelyPullingBento ? 'pointer-events-none' : ''
              ]"
              :style="{
                transform: currentActiveView === 'dashboard'
                  ? 'translate3d(0, 0, 0)'
                  : `translate3d(calc(-100% + ${isActivelyPullingBento ? (bentoTabRestOffsetPx + tabDragX) : 0}px), 0, 0)`
              }"
            >
              <CompactView
                :userRole="authStore.userRole"
                :userEmail="authStore.user?.email || userEmail"
                @switch-view="changeView"
                @toggle-ui="setUiMode('classic')"
                @logout="handleLogout"
              />

              <!-- Języczek wysuwania Bento (ukryty na telefonach z dolną belką oraz w Bento Desktop z bocznym Sidebarem) -->
              <div
                v-if="!isPhoneViewport && currentActiveView !== 'dashboard' && !showDesktopSidebar"
                @pointerdown="onTabPointerDown"
                @mouseenter="onBentoTabMouseEnter"
                @mouseleave="onBentoTabMouseLeave"
                class="absolute left-full top-1/2 flex items-center cursor-grab active:cursor-grabbing select-none group touch-none pointer-events-auto"
                :class="isActivelyPullingBento ? '' : 'transition-transform duration-300 ease-in-out'"
                :style="{
                  transform: `translate3d(${isActivelyPullingBento ? 0 : bentoTabRestOffsetPx}px, -50%, 0)`
                }"
                title="Kliknij lub przeciągnij do środka ekranu, aby wysunąć Pulpit Bento"
              >
                <div
                  class="relative hover:bg-[var(--acc)] hover:text-white border border-l-0 hover:border-[var(--acc)] shadow-lg rounded-r-2xl py-3.5 sm:py-4 pl-1.5 sm:pl-2 pr-2 sm:pr-2.5 flex flex-col items-center gap-2 transition-all duration-200 group-hover:pl-3.5 backdrop-blur-md"
                  :class="isDark ? 'bg-slate-900/95 text-slate-300 border-slate-700' : 'bg-white/95 text-slate-500 border-slate-200'"
                >
                  <span
                    v-if="settingsStore.totalFeedbackUnread > 0"
                    class="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 animate-pulse"
                    :class="isDark ? 'ring-slate-900' : 'ring-white'"
                  ></span>
                  <svg class="w-4 h-4 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <rect x="3" y="3" width="7" height="7" rx="1.5"/>
                    <rect x="14" y="3" width="7" height="7" rx="1.5"/>
                    <rect x="14" y="14" width="7" height="7" rx="1.5"/>
                    <rect x="3" y="14" width="7" height="7" rx="1.5"/>
                  </svg>
                  <div class="w-1 h-6 rounded-full bg-slate-400/50 group-hover:bg-white/70 transition-colors"></div>
                </div>
              </div>
            </div>
          </template>

          <main
            class="flex-1 min-h-0 relative h-full overflow-hidden z-10 flex flex-col transition-colors"
            :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
            id="main-content-area"
          >
            <div class="flex-1 min-h-0 w-full relative overflow-hidden">
              <div class="ekoen-panel-slot absolute inset-0 overflow-hidden flex flex-col">
                <TicketsView v-if="currentActiveView === 'tickets' && authStore.hasPanelAccess('tickets')" @switch-view="changeView" />
                <HotlineView v-else-if="currentActiveView === 'hotline' && authStore.hasPanelAccess('hotline')" @switch-view="changeView" />
                <ClientsView v-else-if="currentActiveView === 'clients' && authStore.hasPanelAccess('clients')" @switch-view="changeView" />
                <ScheduleView
                  v-else-if="currentActiveView === 'schedule' && authStore.hasPanelAccess('schedule')"
                  @switch-view="changeView"
                  @open-logistics="handleOpenLogisticsJump"
                />
                <AnalyticsView v-else-if="currentActiveView === 'analytics' && authStore.hasPanelAccess('analytics')" />
                <BillingsView v-else-if="currentActiveView === 'billings' && authStore.hasPanelAccess('billings')" />
                <StorageView v-else-if="currentActiveView === 'storage' && authStore.hasPanelAccess('storage')" />
                <TechniciansView v-else-if="currentActiveView === 'technicians' && authStore.hasPanelAccess('technicians')" />
                <StationsView v-else-if="currentActiveView === 'stations' && authStore.hasPanelAccess('stations')" />
                <MapView
                  v-else-if="currentActiveView === 'map' && authStore.hasPanelAccess('map')"
                  :isSidebarExpanded="!isMobileViewport && uiMode === 'classic' && isSidebarHovered"
                  @switch-view="changeView"
                />
                <OffersView v-else-if="currentActiveView === 'offers' && authStore.hasPanelAccess('offers') && authStore.offerPermissions.canViewPanel" />
                <SettingsView v-else-if="currentActiveView === 'settings'" @toggle-ui="setUiMode" />
                <div v-else-if="currentActiveView === 'dashboard'" class="h-full w-full"></div>

                <div v-else class="flex flex-col items-center justify-center h-full text-slate-400 p-6 text-center">
                  <svg class="w-14 h-14 mb-3 opacity-45" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                  <h2 class="text-sm sm:text-base font-black uppercase tracking-widest opacity-80">Brak dostępu do wybranego panelu</h2>
                  <p class="text-xs font-semibold text-slate-400 mt-1 max-w-sm">
                    Widoczność tego modułu jest wyłączona dla roli <strong>{{ authStore.activeRoleDef?.label || authStore.userRole }}</strong>.
                  </p>
                </div>
              </div>
            </div>

            <!-- STAŁA DOLNA BELKA NAWIGACJI NA TELEFONACH (WSZYSTKIE DOSTĘPNE PANELE WG KOLEJNOŚCI Z BENTO) -->
            <nav
              v-if="isPhoneViewport && currentActiveView !== 'dashboard' && currentActiveView !== 'offers' && currentActiveView !== 'analytics'"
              class="shrink-0 border-t backdrop-blur-xl z-[85] select-none"
              :class="isDark ? 'bg-slate-900/96 border-slate-800 text-slate-200' : 'bg-white/96 border-slate-200 text-slate-700 shadow-[0_-8px_24px_rgba(15,23,42,0.06)]'"
              style="padding-bottom: env(safe-area-inset-bottom, 0px);"
            >
              <div class="flex items-center h-[58px]">
                <!-- Przypięty po lewej przycisk Menu (Pulpit Bento) -->
                <div
                  class="pl-2 pr-1.5 py-1 border-r shrink-0 h-full flex items-center"
                  :class="isDark ? 'border-slate-800' : 'border-slate-200'"
                >
                  <button
                    type="button"
                    @click="changeView('dashboard')"
                    class="relative flex flex-col items-center justify-center min-w-[56px] py-1 px-2 rounded-xl text-[var(--acc)] font-black active:scale-95 transition-all cursor-pointer"
                  >
                    <div class="w-7 h-6 rounded-lg bg-[var(--acc)] text-white flex items-center justify-center shadow-2xs relative">
                      <svg class="w-4 h-4" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/></svg>
                    </div>
                    <span class="text-[9px] uppercase tracking-wider mt-0.5 leading-none">Menu</span>
                  </button>
                </div>

                <!-- Przewijalna lista wszystkich dostępnych paneli w kolejności z Bento -->
                <div
                  ref="mobileDockScrollRef"
                  class="flex-1 min-w-0 flex items-center gap-1 overflow-x-auto no-scrollbar px-1.5 h-full"
                >
                  <button
                    v-for="item in mobileDockItems"
                    :key="item.id"
                    :data-dock-active="currentActiveView === item.id ? 'true' : 'false'"
                    type="button"
                    @click="changeView(item.id)"
                    class="relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 px-2 min-w-[64px] flex-1 shrink-0 transition-all active:scale-95 cursor-pointer"
                    :class="currentActiveView === item.id
                      ? 'bg-[var(--acc-soft)] text-[var(--acc)] font-black'
                      : (isDark ? 'text-slate-400 hover:text-slate-200 font-bold' : 'text-slate-500 hover:text-slate-800 font-bold')"
                  >
                    <div class="w-7 h-6 rounded-lg flex items-center justify-center relative">
                      <span class="w-4 h-4" v-html="item.icon"></span>
                      <span
                        v-if="item.badge > 0"
                        class="absolute -top-1 -right-1.5 min-w-[14px] h-[14px] px-1 rounded-full bg-rose-500 text-white text-[8px] font-mono font-black flex items-center justify-center"
                      >
                        {{ item.badge > 99 ? '99' : item.badge }}
                      </span>
                    </div>
                    <span class="text-[9px] uppercase tracking-wider leading-none whitespace-nowrap">
                      {{ item.label }}
                    </span>
                  </button>
                </div>
              </div>
            </nav>
          </main>
        </div>
      </template>

      <!-- WIDOK B: PORTAL KLIENTA -->
      <template v-else>
        <ClientPortal class="w-full h-full" :userEmail="authStore.user?.email || userEmail" :isGuest="isGuest" @logout="handleLogout" />
      </template>

      </div>

      <!-- GLOBALNY POPUP NOWEJ WIADOMOŚCI W CZACIE FEEDBACKOWYM -->
      <Teleport to="body">
        <div
          v-if="settingsStore.feedbackPopup"
          :style="accentCssVars"
          class="fixed bottom-6 right-6 z-[2147483000] w-[350px] max-w-[calc(100vw-2rem)] rounded-2xl border p-4 shadow-2xl animate-fadeIn backdrop-blur-xl font-sans"
          :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-800'"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div
                class="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                :style="{ backgroundColor: activeAccentHex }"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0"></span>
                  <span class="text-[10px] font-black uppercase tracking-widest text-[var(--acc)]">Nowa wiadomość</span>
                </div>
                <div class="text-xs font-black truncate mt-0.5">{{ settingsStore.feedbackPopup.senderName }}</div>
              </div>
            </div>

            <button
              type="button"
              @click="settingsStore.dismissFeedbackPopup()"
              class="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
            >✕</button>
          </div>

          <div
            class="mt-2.5 p-2.5 rounded-xl border text-xs font-medium line-clamp-3 whitespace-pre-line"
            :class="isDark ? 'bg-[#0b1120]/80 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200/80 text-slate-700'"
          >
            {{ settingsStore.feedbackPopup.text }}
          </div>

          <div class="mt-3 flex items-center justify-between gap-2">
            <span class="text-[10px] font-mono text-slate-400">{{ settingsStore.feedbackPopup.createdAt }}</span>
            <button
              type="button"
              @click="openFeedbackFromGlobalPopup"
              class="px-3.5 py-1.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer shadow-xs transition-all"
            >
              Otwórz czat →
            </button>
          </div>
        </div>

        <!-- PŁYWAJĄCA PIGUŁKA AKTYWNEGO FILTRA TECHNIKA (Alt+1..9 / Alt+0) -->
        <div
          v-if="activeShortcutTech && currentActiveView !== 'dashboard'"
          :style="accentCssVars"
          class="fixed bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-[2100] font-sans flex flex-col items-center transition-all"
        >
          <!-- Rozwijana ściągawka wszystkich zbindowanych slotów Alt+1..9 -->
          <div
            v-if="showSlotsPopover"
            class="mb-2 w-72 rounded-2xl border p-2 shadow-2xl animate-fadeIn backdrop-blur-xl"
            :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-800'"
          >
            <div class="px-2.5 py-1.5 flex items-center justify-between border-b text-[9.5px] font-black uppercase tracking-widest text-slate-400" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span>Szybki filtr technika</span>
              <span class="font-mono">Alt+0 = Reset</span>
            </div>
            <div class="mt-1 max-h-64 overflow-y-auto divide-y" :class="isDark ? 'divide-slate-800/80' : 'divide-slate-100'">
              <button
                v-for="item in techSlots"
                :key="item.slot"
                type="button"
                @click="selectShortcutSlot(item.slot)"
                class="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold rounded-xl transition-colors cursor-pointer"
                :class="item.slot === activeSlot
                  ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                  : (isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700')"
              >
                <div class="flex items-center gap-2 min-w-0">
                  <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: item.color }"></span>
                  <span class="truncate">{{ item.name }}</span>
                </div>
                <span
                  class="px-1.5 py-0.5 rounded-md font-mono text-[10px] font-black border shrink-0"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                >
                  Alt+{{ item.slot }}
                </span>
              </button>
            </div>
          </div>

          <!-- Główna pigułka statusu -->
          <div
            class="h-10 pl-3 pr-2 rounded-full border shadow-xl backdrop-blur-xl flex items-center gap-2.5 animate-fadeIn"
            :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-800'"
          >
            <button
              type="button"
              @click="showSlotsPopover = !showSlotsPopover"
              class="flex items-center gap-2 cursor-pointer hover:opacity-85 transition-opacity"
              title="Kliknij, aby zobaczyć listę wszystkich skrótów Alt+1..9"
            >
              <span
                class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black text-white shadow-2xs"
                :style="{ backgroundColor: activeShortcutTech.color || activeAccentHex }"
              >
                Alt+{{ activeShortcutTech.slot }}
              </span>
              <span class="text-xs font-extrabold whitespace-nowrap">
                {{ activeShortcutTech.name }}
              </span>
            </button>

            <button
              type="button"
              @click="clearShortcutFilter"
              class="h-6 px-2.5 rounded-full border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 cursor-pointer transition-colors hover:border-rose-500 hover:text-rose-500"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
              title="Wyczyść filtr technika (Alt+0)"
            >
              <span>Alt+0</span>
              <span>✕</span>
            </button>
          </div>
        </div>
      </Teleport>

      <!-- SZYBKI WYZWALACZ DEV SPOTLIGHT 360° (1-KLIK W ROGU EKRANU — TYLKO DEV) -->
      <Teleport to="body">
        <button
          v-if="(authStore.isDev || userRole === 'DEV') && !showDevSpotlight && !settingsStore.feedbackPopup && !(isMobileViewport && currentActiveView === 'dashboard')"
          type="button"
          :style="accentCssVars"
          @click="showDevSpotlight = true"
          class="fixed z-[2050] h-9 px-3.5 rounded-full border shadow-lg backdrop-blur-xl flex items-center gap-2 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all hover:scale-[1.03] hover:border-[var(--acc)]"
          :class="[
            isDark ? 'bg-slate-900/90 border-slate-700 text-slate-200' : 'bg-white/95 border-slate-200 text-slate-700',
            isPhoneViewport && currentActiveView !== 'dashboard' ? 'bottom-[68px] right-3' : 'bottom-3.5 right-3.5 sm:bottom-4 sm:right-4'
          ]"
          title="Otwórz Globalny Rentgen DEV 360° (dwukrotny Shift lub Ctrl+/)"
        >
          <span class="w-2 h-2 rounded-full bg-[var(--acc)]"></span>
          <span>DEV 360°</span>
          <span
            class="px-1.5 py-0.5 rounded-md font-mono text-[9px] border"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
          >
            Shift×2
          </span>
        </button>
      </Teleport>

      <!-- GLOBALNY RENTGEN DEV SPOTLIGHT 360° (TYLKO ROLA DEV) -->
      <DevSpotlightModal
        v-if="authStore.isDev || userRole === 'DEV'"
        :show="showDevSpotlight"
        @close="showDevSpotlight = false"
        @navigate="handleSpotlightNavigate"
      />
    </template>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useAuthStore } from './stores/useAuthStore'
import { useHotlineStore } from './stores/useHotlineStore'
import { installActiveTechsGuard } from './composables/techStatus'
import { useOffersStore } from './stores/useOffersStore'
import { useTicketsStore } from './stores/useTicketsStore'
import { useScheduleStore } from './stores/useScheduleStore'
import { useSettingsStore } from './stores/useSettingsStore'
import { useModalIntelligence } from './composables/useModalIntelligence'
import { useTechShortcuts } from './composables/useTechShortcuts'
import { useDevNotesStore } from './stores/useDevNotesStore'
import DevSpotlightModal from './modals/DevSpotlightModal.vue'

import Sidebar from './components/sidebar/Sidebar.vue'
import SystemCredits from './common/SystemCredits.vue'
import ChristmasAccents from './common/ChristmasAccents.vue'
import CompactView from './components/sidebar/CompactView.vue'
import StorageView from './panels/storage/StorageView.vue'
import TechniciansView from './panels/technicians/TechniciansView.vue'
import ClientsView from './panels/clients/ClientsView.vue'
import ScheduleView from './panels/schedule/ScheduleView.vue'
import AnalyticsView from './panels/analytics/AnalyticsView.vue'
import TicketsView from './panels/tickets/TicketsView.vue'
import HotlineView from './panels/hotline/HotlineView.vue'
import BillingsView from './panels/billings/BillingsView.vue'
import StationsView from './panels/stations/StationsView.vue'
import MapView from './panels/map/MapView.vue'
import OffersView from './panels/offers/OffersView.vue'
import SettingsView from './panels/settings/SettingsView.vue'
import ClientPortal from './clientportal/ClientPortal.vue'

const uiMode = ref(localStorage.getItem('ekoen_ui_mode') || 'classic')
const isMobileMenuOpen = ref(false)

const authStore = useAuthStore()
const hotlineStore = useHotlineStore()
installActiveTechsGuard()
const offersStore = useOffersStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()
settingsStore.loadSettings()

const { isDark, activeAccentHex, accentCssVars, hexWithAlpha } = useModalIntelligence()

const detectPhoneViewport = () => {
  if (typeof window === 'undefined') return false
  const w = window.innerWidth
  const h = window.innerHeight
  // Telefon w pionie (< 768px) oraz telefon obrócony poziomo (< 1024px przy niskim ekranie <= 560px)
  return w < 768 || (w < 1024 && h <= 560)
}

const isMobileViewport = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)
const isPhoneViewport = ref(detectPhoneViewport())

// Dynamiczne dopasowanie wysokości i offsetu #app-root do realnie widocznej części ekranu telefonu (omija ucinanie przez pasek Chrome/Safari i zewnętrzny iframe GAS)
const viewportProbeRef = ref(null)
const visibleViewportTop = ref(0)
const visibleViewportHeight = ref(0)
let viewportProbeObserver = null
let viewportReprobeTimer = null

const isVirtualKeyboardLikelyOpen = (visH, fullH) => {
  if (typeof document === 'undefined') return false
  const el = document.activeElement
  const tag = el?.tagName?.toUpperCase?.() || ''
  const isEditable = tag === 'INPUT' || tag === 'TEXTAREA' || Boolean(el?.isContentEditable)
  return Boolean(isEditable && fullH > 0 && visH < fullH * 0.68)
}

const applyMeasuredVisibleViewport = (topPx, heightPx, fullFrameH = 0) => {
  if (!heightPx || heightPx < 200) return
  if (isVirtualKeyboardLikelyOpen(heightPx, fullFrameH || window.innerHeight)) return
  visibleViewportTop.value = Math.max(0, Math.floor(topPx))
  visibleViewportHeight.value = Math.floor(heightPx)
}

const syncFromVisualViewport = () => {
  if (typeof window === 'undefined') return
  const vv = window.visualViewport
  if (vv && vv.height > 200) {
    // Jeśli zewnętrzny iframe GAS przycina ekran jeszcze bardziej, IntersectionObserver skoryguje to w kolejnej klatce
    if (!visibleViewportHeight.value || Math.abs(vv.height - window.innerHeight) > 2) {
      applyMeasuredVisibleViewport(vv.offsetTop || 0, vv.height, window.innerHeight)
    }
  }
}

const scheduleViewportReprobe = (delayMs = 90) => {
  if (viewportReprobeTimer) clearTimeout(viewportReprobeTimer)
  viewportReprobeTimer = setTimeout(() => {
    syncFromVisualViewport()
    const probeEl = viewportProbeRef.value
    if (viewportProbeObserver && probeEl) {
      viewportProbeObserver.unobserve(probeEl)
      viewportProbeObserver.observe(probeEl)
    }
  }, delayMs)
}

const initViewportProbeObserver = () => {
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined' || !viewportProbeRef.value) {
    syncFromVisualViewport()
    return
  }
  const thresholds = []
  for (let i = 0; i <= 79; i++) thresholds.push(i / 100)
  for (let j = 800; j <= 1000; j += 2) thresholds.push(j / 1000)

  viewportProbeObserver = new IntersectionObserver((entries) => {
    const entry = entries?.[0]
    if (!entry) return
    const ir = entry.intersectionRect
    const br = entry.boundingClientRect
    if (ir && ir.height > 200) {
      let effTop = ir.top
      let effHeight = ir.height
      const vv = window.visualViewport
      if (vv && vv.height > 200 && ir.height >= br.height - 2) {
        effHeight = Math.min(effHeight, vv.height)
        effTop = Math.max(effTop, vv.offsetTop || 0)
      }
      applyMeasuredVisibleViewport(effTop, effHeight, br.height)
    }
  }, { root: null, threshold: thresholds })

  viewportProbeObserver.observe(viewportProbeRef.value)
}

const appRootViewportStyle = computed(() => {
  if (visibleViewportHeight.value > 200) {
    return {
      marginTop: `${visibleViewportTop.value}px`,
      height: `${visibleViewportHeight.value}px`
    }
  }
  return {
    marginTop: '0px',
    height: '100dvh'
  }
})

const handleAppViewportResize = () => {
  if (typeof window === 'undefined') return
  const w = window.innerWidth
  const nextMobile = w < 1024
  const wasMobile = isMobileViewport.value
  isMobileViewport.value = nextMobile
  isPhoneViewport.value = detectPhoneViewport()
  scheduleViewportReprobe(40)

  // Przy rozszerzeniu okna na PC w trybie klasycznym wyjdź z ekranu Bento na domyślny moduł
  if (wasMobile && !nextMobile && uiMode.value === 'classic' && currentActiveView.value === 'dashboard') {
    currentActiveView.value = resolveDesktopClassicHome()
  }
}

const DEFAULT_BENTO_PANEL_ORDER = [
  'tickets', 'map', 'schedule', 'hotline', 'analytics',
  'storage', 'clients', 'billings', 'technicians', 'stations',
  'offers', 'settings'
]

const readSavedBentoOrderIds = () => {
  try {
    const raw = localStorage.getItem('ekoen_bento_layout')
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length > 0) {
        const ids = parsed.map(x => x?.id).filter(Boolean)
        if (!ids.includes('hotline')) {
          const schIdx = ids.indexOf('schedule')
          if (schIdx > -1) ids.splice(schIdx + 1, 0, 'hotline')
          else ids.push('hotline')
        }
        DEFAULT_BENTO_PANEL_ORDER.forEach(defId => {
          if (!ids.includes(defId)) ids.push(defId)
        })
        return ids
      }
    }
  } catch (_) {}
  return [...DEFAULT_BENTO_PANEL_ORDER]
}

const bentoPanelOrder = ref(readSavedBentoOrderIds())
const mobileDockScrollRef = ref(null)

const onBentoLayoutUpdatedEvent = (ev) => {
  if (Array.isArray(ev?.detail) && ev.detail.length > 0) {
    const ids = ev.detail.map(x => x?.id).filter(Boolean)
    DEFAULT_BENTO_PANEL_ORDER.forEach(defId => {
      if (!ids.includes(defId)) ids.push(defId)
    })
    bentoPanelOrder.value = ids
  } else {
    bentoPanelOrder.value = readSavedBentoOrderIds()
  }
}

watch(() => settingsStore.cloudSyncVersion, () => {
  bentoPanelOrder.value = readSavedBentoOrderIds()
})

const DOCK_PANELS_META = {
  tickets: {
    label: 'Zgłoszenia',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 10 22 10"/><line x1="9" x2="15" y1="15" y2="15"/></svg>'
  },
  map: {
    label: 'Mapa',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>'
  },
  schedule: {
    label: 'Grafik',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
  },
  hotline: {
    label: 'Infolinia',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8"/><path d="M8 13h5"/></svg>'
  },
  analytics: {
    label: 'Analityka',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>'
  },
  storage: {
    label: 'Magazyn',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>'
  },
  clients: {
    label: 'Klienci',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 8v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8"/><path d="M3 8h18"/><path d="M16 12v-2"/><path d="M8 12v-2"/><path d="M12 16v-6"/></svg>'
  },
  billings: {
    label: 'Rozliczenia',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/><path d="M6 12h.01M18 12h.01"/></svg>'
  },
  technicians: {
    label: 'Technicy',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
  },
  stations: {
    label: 'Stacje',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>'
  },
  offers: {
    label: 'Oferty',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>'
  },
  settings: {
    label: 'Ustawienia',
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>'
  }
}

const canAccessMobilePanel = (id) => {
  if (id === 'settings') return true
  if (id === 'offers') return Boolean(authStore.offerPermissions?.canViewPanel)
  return authStore.hasPanelAccess ? authStore.hasPanelAccess(id) : true
}

const mobileDockItems = computed(() => {
  const subPool = ticketsStore.moduleMemory?.zgloszenia || ticketsStore.moduleMemory?.ekoen || ticketsStore.tickets || []
  const myDept = authStore.userDepartment || 'SERWIS'
  const ticketsBadge = authStore.isDev
    ? subPool.filter(t => ['HOTLINE_TRIAGE', 'PENDING'].includes(String(t?.verification_status || '').toUpperCase())).length
    : (authStore.can('tickets', 'hotlineTriage')
      ? subPool.filter(t => String(t?.verification_status || '').toUpperCase() === 'HOTLINE_TRIAGE').length
      : (myDept === 'INFOLINIA'
        ? subPool.filter(t => ['HOTLINE_INFO_REQ', 'INFO_REQUESTED'].includes(String(t?.verification_status || '').toUpperCase())).length
        : (authStore.can('tickets', 'verify')
          ? subPool.filter(t => String(t?.verification_status || '').toUpperCase() === 'PENDING' && String(t?.target_department || 'SERWIS').toUpperCase() === myDept).length
          : 0)))

  const offersBadge = (authStore.isDev || authStore.isAdmin) ? (offersStore.kpiStats?.draftsCount || 0) : 0

  const getBadgeForPanel = (id) => {
    if (id === 'hotline') return hotlineStore.deptBadgeCount || 0
    if (id === 'tickets') return ticketsBadge
    if (id === 'offers') return offersBadge
    if (id === 'settings') return settingsStore.totalFeedbackUnread || 0
    return 0
  }

  return bentoPanelOrder.value
    .filter(id => DOCK_PANELS_META[id] && canAccessMobilePanel(id))
    .map(id => ({
      id,
      label: DOCK_PANELS_META[id].label,
      icon: DOCK_PANELS_META[id].icon,
      badge: getBadgeForPanel(id)
    }))
})

const resolveDesktopClassicHome = () => {
  if (authStore.userDepartment === 'INFOLINIA' && authStore.hasPanelAccess('hotline')) {
    return 'hotline'
  }
  const def = settingsStore.defaultPage
  let candidate = (!def || def === 'dashboard') ? 'map' : (def === 'warehouse' ? 'storage' : (def === 'crm' ? 'clients' : def))
  if (authStore.user && !authStore.hasPanelAccess(candidate)) {
    const order = ['hotline', 'map', 'tickets', 'schedule', 'stations', 'storage', 'clients', 'technicians', 'billings', 'analytics']
    candidate = order.find(k => authStore.hasPanelAccess(k)) || 'settings'
  }
  return candidate
}

const setUiMode = (mode) => {
  const cleanMode = mode === 'modern' ? 'modern' : 'classic'
  uiMode.value = cleanMode
  settingsStore.syncModuleState('uiMode', cleanMode, 'ekoen_ui_mode')

  if (!isMobileViewport.value) {
    if (cleanMode === 'modern') {
      currentActiveView.value = 'dashboard'
    } else if (currentActiveView.value === 'dashboard') {
      currentActiveView.value = resolveDesktopClassicHome()
    }
  }
}

// --- LOGIKA JĘZYCZKA BENTO ORAZ GESTU PRZECIĄGNIĘCIA OD LEWEJ KRAWĘDZI EKRANU ---
const isDraggingTab = ref(false)
const tabDragX = ref(0)
let tabStartX = 0
let tabStartY = 0
let tabStartTime = 0
let tabMaxTravel = 0

const onTabPointerDown = (e) => {
  isDraggingTab.value = true
  tabStartX = e.clientX
  tabStartY = e.clientY
  tabStartTime = Date.now()
  tabMaxTravel = 0
  tabDragX.value = 0

  window.addEventListener('pointermove', onTabPointerMove)
  window.addEventListener('pointerup', onTabPointerUp)
  window.addEventListener('pointercancel', onTabPointerUp)
}

const onTabPointerMove = (e) => {
  if (!isDraggingTab.value) return
  const dx = e.clientX - tabStartX
  const dy = e.clientY - tabStartY
  tabMaxTravel = Math.max(tabMaxTravel, Math.hypot(dx, dy))
  tabDragX.value = Math.max(0, Math.min(window.innerWidth, dx))
}

const onTabPointerUp = (e) => {
  window.removeEventListener('pointermove', onTabPointerMove)
  window.removeEventListener('pointerup', onTabPointerUp)
  window.removeEventListener('pointercancel', onTabPointerUp)

  const dt = Math.max(1, Date.now() - tabStartTime)
  const vx = tabDragX.value / dt
  const threshold = Math.min(180, window.innerWidth * 0.24)
  const isTap = e?.type !== 'pointercancel' && tabMaxTravel < 10
  const isSwipeOpen = e?.type !== 'pointercancel' && (tabDragX.value > threshold || (vx > 0.45 && tabDragX.value > 35))

  if (isTap || isSwipeOpen) {
    changeView('dashboard')
  }

  isDraggingTab.value = false
  tabDragX.value = 0
}

// Gest wyciągnięcia Bento z dowolnego miejsca lewej krawędzi ekranu do środka (Mobile / Tablet)
let edgeSwipeState = { active: false, locked: false, startX: 0, startY: 0, startTime: 0 }

const onWindowEdgeTouchStart = (e) => {
  if (isPhoneViewport.value) return
  if (!isAuthenticated.value || currentActiveView.value === 'dashboard' || isDraggingTab.value) return
  if (!isMobileViewport.value && uiMode.value !== 'modern') return
  if (!e.touches || e.touches.length !== 1) return

  const t = e.touches[0]
  if (t.clientX > 28) return

  // Nie przechwytuj gestu, gdy otwarty jest pełnoekranowy modal w <body> poza #main-content-area
  const inAllowedSurface = e.target?.closest?.('#bento-left-edge-zone') || e.target?.closest?.('#main-content-area')
  if (!inAllowedSurface) return

  edgeSwipeState = {
    active: true,
    locked: false,
    startX: t.clientX,
    startY: t.clientY,
    startTime: Date.now()
  }
  window.addEventListener('touchmove', onWindowEdgeTouchMove, { passive: false })
  window.addEventListener('touchend', onWindowEdgeTouchEnd, { passive: true })
  window.addEventListener('touchcancel', onWindowEdgeTouchEnd, { passive: true })
}

const onWindowEdgeTouchMove = (e) => {
  if (!edgeSwipeState.active || !e.touches || e.touches.length !== 1) return
  const t = e.touches[0]
  const dx = t.clientX - edgeSwipeState.startX
  const dy = t.clientY - edgeSwipeState.startY

  if (!edgeSwipeState.locked) {
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx)) {
      edgeSwipeState.active = false
      return
    }
    if (dx > 10 && dx > Math.abs(dy) * 1.15) {
      edgeSwipeState.locked = true
      isDraggingTab.value = true
    }
  }

  if (edgeSwipeState.locked) {
    if (e.cancelable) e.preventDefault()
    tabDragX.value = Math.max(0, Math.min(window.innerWidth, dx))
  }
}

const onWindowEdgeTouchEnd = (e) => {
  if (!edgeSwipeState.active) return
  if (edgeSwipeState.locked) {
    const dt = Math.max(1, Date.now() - edgeSwipeState.startTime)
    const vx = tabDragX.value / dt
    const threshold = Math.min(180, window.innerWidth * 0.24)
    if (e?.type !== 'touchcancel' && (tabDragX.value > threshold || (vx > 0.42 && tabDragX.value > 35))) {
      changeView('dashboard')
    }
    isDraggingTab.value = false
    tabDragX.value = 0
  }
  edgeSwipeState.active = false
  edgeSwipeState.locked = false
  window.removeEventListener('touchmove', onWindowEdgeTouchMove)
  window.removeEventListener('touchend', onWindowEdgeTouchEnd)
  window.removeEventListener('touchcancel', onWindowEdgeTouchEnd)
}

// --- STANY NAWIGACJI I OFFSETU JĘZYCZKA BENTO WZGLĘDEM SIDEBARA ---
const isSidebarHovered = ref(false)
const isTabHoldingSidebar = ref(false)
let sidebarLeaveTimer = null

const currentActiveView = ref((isMobileViewport.value || uiMode.value === 'modern') ? 'dashboard' : 'map')

const hasContextualSidebarView = computed(() =>
  (currentActiveView.value === 'offers' && authStore.offerPermissions?.canViewPanel) ||
  currentActiveView.value === 'analytics'
)

const showDesktopSidebar = computed(() =>
  !isMobileViewport.value && (
    uiMode.value === 'classic' ||
    (uiMode.value === 'modern' && hasContextualSidebarView.value)
  )
)

const isSidebarExpanded = computed(() =>
  isSidebarHovered.value || isTabHoldingSidebar.value
)

const isActivelyPullingBento = computed(() =>
  isDraggingTab.value && tabDragX.value > 4
)

const bentoTabRestOffsetPx = computed(() => {
  if (!showDesktopSidebar.value) return 0
  return isSidebarExpanded.value ? 256 : 72
})

const onSidebarMouseEnter = () => {
  if (sidebarLeaveTimer) clearTimeout(sidebarLeaveTimer)
  isSidebarHovered.value = true
}

const onSidebarMouseLeave = () => {
  if (sidebarLeaveTimer) clearTimeout(sidebarLeaveTimer)
  sidebarLeaveTimer = setTimeout(() => {
    isSidebarHovered.value = false
  }, 70)
}

const onBentoTabMouseEnter = () => {
  if (isSidebarHovered.value) {
    if (sidebarLeaveTimer) clearTimeout(sidebarLeaveTimer)
    isTabHoldingSidebar.value = true
  }
}

const onBentoTabMouseLeave = () => {
  isTabHoldingSidebar.value = false
}

watch(currentActiveView, () => {
  isSidebarHovered.value = false
  isTabHoldingSidebar.value = false
})

const enforceDefaultGreenForNonDev = () => {
  if (!authStore.isDev) {
    if (String(settingsStore.mainColor || '').toLowerCase() !== '#58b347') {
      settingsStore.mainColor = '#58b347'
    }
    if (settingsStore.colorEffect && settingsStore.colorEffect !== 'none') {
      settingsStore.colorEffect = 'none'
    }
  }
}

const ensureAccessibleViewForSimulatedRole = () => {
  if (!isAuthenticated.value || authStore.isClientPortalRole) return
  const cur = currentActiveView.value
  if (cur === 'dashboard' || cur === 'settings') return
  if (cur === 'offers' && !authStore.offerPermissions.canViewPanel) {
    currentActiveView.value = resolveHomeView()
    return
  }
  if (!authStore.hasPanelAccess(cur)) {
    const fallbackOrder = authStore.userDepartment === 'INFOLINIA'
      ? ['hotline', 'tickets', 'stations', 'clients', 'map', 'schedule']
      : ['map', 'tickets', 'hotline', 'schedule', 'stations', 'storage', 'clients', 'technicians', 'billings', 'analytics']
    const firstAllowed = fallbackOrder.find(k => authStore.hasPanelAccess(k)) || 'settings'
    currentActiveView.value = (isMobileViewport.value || uiMode.value === 'modern') ? 'dashboard' : firstAllowed
  }
}

const onChangeSimulatedRole = (nextRoleKey) => {
  authStore.startRolePreview({ role: nextRoleKey, panels: '@ROLE', targetEmail: '' })
}

const exitRolePreview = () => {
  const ret = authStore.stopRolePreview()
  settingsStore.loadSettings()
  if (ret && VALID_INTERNAL_VIEWS.has(ret)) {
    changeView(ret)
  }
}

const exitRolePreviewToIam = () => {
  const inspectedRole = authStore.userRole
  authStore.stopRolePreview()
  settingsStore.loadSettings()
  try { sessionStorage.setItem('ekoen_iam_focus_role', inspectedRole) } catch (_) {}
  changeView('settings')
  window.dispatchEvent(new CustomEvent('ekoen:open-iam-role', { detail: inspectedRole }))
}

watch(
  () => [authStore.userRole, authStore.user?.panels, authStore.isSimulatingRole],
  () => {
    enforceDefaultGreenForNonDev()
    if (authStore.isSimulatingRole) {
      ensureAccessibleViewForSimulatedRole()
    } else if (authStore.isRealDev) {
      settingsStore.loadSettings()
    }
  }
)
enforceDefaultGreenForNonDev()

const ACTIVE_VIEW_STORAGE_KEY = 'ekoen_active_view'
const VALID_INTERNAL_VIEWS = new Set([
  'dashboard', 'hotline', 'tickets', 'clients', 'schedule', 'analytics',
  'billings', 'storage', 'technicians', 'stations', 'map', 'offers', 'settings'
])

const persistActiveView = (viewName) => {
  if (!viewName || !VALID_INTERNAL_VIEWS.has(viewName)) return
  try {
    sessionStorage.setItem(ACTIVE_VIEW_STORAGE_KEY, viewName)
    localStorage.setItem(ACTIVE_VIEW_STORAGE_KEY, viewName)
  } catch (_) {}
}

const clearPersistedActiveView = () => {
  try {
    sessionStorage.removeItem(ACTIVE_VIEW_STORAGE_KEY)
    localStorage.removeItem(ACTIVE_VIEW_STORAGE_KEY)
  } catch (_) {}
}

const resolveHomeView = () => {
  if (isMobileViewport.value || uiMode.value === 'modern') return 'dashboard'
  return resolveDesktopClassicHome()
}

const resolveRestoredOrHomeView = () => {
  try {
    const saved = sessionStorage.getItem(ACTIVE_VIEW_STORAGE_KEY) || localStorage.getItem(ACTIVE_VIEW_STORAGE_KEY) || ''
    if (saved && VALID_INTERNAL_VIEWS.has(saved)) {
      if (saved === 'dashboard' && !isMobileViewport.value && uiMode.value === 'classic') {
        return resolveDesktopClassicHome()
      }
      if (saved !== 'dashboard' && saved !== 'settings' && authStore.user && !authStore.hasPanelAccess(saved)) {
        return resolveHomeView()
      }
      return saved
    }
  } catch (_) {}
  return resolveHomeView()
}

currentActiveView.value = resolveRestoredOrHomeView()

// --- STRAŻNIK HISTORII SPA (OBSŁUGA GAS TOP-FRAME + GESTÓW MOBILNYCH) ---
let isHandlingPopState = false
let historyGuardArmed = false
let userGestureHistoryArmed = false
let currentHistoryTier = 'home' // 'home' | 'panel'

const hasGasHistoryApi = () =>
  typeof google !== 'undefined' &&
  Boolean(google.script?.history?.push && google.script?.history?.replace && google.script?.history?.setChangeHandler)

const writeSpaHistory = (mode, stateObj, hashTag) => {
  const cleanHash = String(hashTag || 'home').replace(/^#/, '')
  if (hasGasHistoryApi()) {
    try {
      google.script.history[mode](stateObj, {}, cleanHash)
      return
    } catch (_) {}
  }
  if (typeof window === 'undefined' || !window.history?.[mode === 'push' ? 'pushState' : 'replaceState']) return
  const fn = mode === 'push' ? 'pushState' : 'replaceState'
  try {
    window.history[fn](stateObj, '', `#${cleanHash}`)
  } catch (_) {
    try { window.history[fn](stateObj, '') } catch (_2) {}
  }
}

const armSpaHistoryGuard = () => {
  const home = resolveHomeView()
  if (!historyGuardArmed) {
    writeSpaHistory('replace', { ekoenSpa: 'home' }, home)
    currentHistoryTier = 'home'
    historyGuardArmed = true
  }
  if (currentActiveView.value !== home && currentHistoryTier !== 'panel') {
    writeSpaHistory('push', { ekoenSpa: 'panel', view: currentActiveView.value }, currentActiveView.value)
    currentHistoryTier = 'panel'
  }
}

// Uzbrojenie wpisu historii wewnątrz pierwszego prawdziwego dotyku/kliknięcia (wymagane przez Chrome/Safari Mobile po F5)
const armHistoryOnFirstUserGesture = () => {
  if (userGestureHistoryArmed || !isAuthenticated.value) return
  userGestureHistoryArmed = true
  const home = resolveHomeView()
  writeSpaHistory('replace', { ekoenSpa: 'home' }, home)
  if (currentActiveView.value !== home) {
    writeSpaHistory('push', { ekoenSpa: 'panel', view: currentActiveView.value }, currentActiveView.value)
    currentHistoryTier = 'panel'
  } else {
    writeSpaHistory('push', { ekoenSpa: 'home' }, home)
    currentHistoryTier = 'home'
  }
  historyGuardArmed = true
}

const syncHistoryForActiveView = (nextView) => {
  if (isHandlingPopState) return
  if (!historyGuardArmed) armSpaHistoryGuard()
  const home = resolveHomeView()

  if (nextView !== home) {
    if (currentHistoryTier === 'panel') {
      writeSpaHistory('replace', { ekoenSpa: 'panel', view: nextView }, nextView)
    } else {
      writeSpaHistory('push', { ekoenSpa: 'panel', view: nextView }, nextView)
      currentHistoryTier = 'panel'
    }
  } else if (currentHistoryTier === 'panel') {
    writeSpaHistory('replace', { ekoenSpa: 'home' }, home)
    currentHistoryTier = 'home'
  }
}

const showDevSpotlight = ref(false)
const devNotesStore = useDevNotesStore()

const handleSpaBackNavigation = (rawState = null) => {
  if (!isAuthenticated.value || isHandlingPopState) return

  if (showDevSpotlight.value) {
    showDevSpotlight.value = false
    writeSpaHistory('push', { ekoenSpa: currentHistoryTier, view: currentActiveView.value }, currentActiveView.value)
    return
  }

  // Pozwól otwartym szufladom mobilnym (np. podglądowi części w Magazynie) zamknąć się jako pierwszym
  if (typeof window !== 'undefined') {
    const subBackEv = new CustomEvent('ekoen:mobile-back', { cancelable: true })
    const notIntercepted = window.dispatchEvent(subBackEv)
    if (!notIntercepted) {
      writeSpaHistory('push', { ekoenSpa: 'panel', view: currentActiveView.value }, currentActiveView.value)
      currentHistoryTier = 'panel'
      return
    }
  }

  const home = resolveHomeView()
  if (currentActiveView.value !== home) {
    isHandlingPopState = true
    currentHistoryTier = 'home'
    currentActiveView.value = home
    persistActiveView(home)
    isMobileMenuOpen.value = false
    if (!rawState || rawState.ekoenSpa === 'anchor') {
      writeSpaHistory('replace', { ekoenSpa: 'home' }, home)
    }
    nextTick(() => { isHandlingPopState = false })
    return
  }

  // Jesteśmy już na Bento (mobile) lub karcie domyślnej (PC) — podtrzymujemy kotwicę przed wyjściem ze strony
  currentHistoryTier = 'home'
  writeSpaHistory('push', { ekoenSpa: 'home' }, home)
}

const handleBrowserPopState = (ev) => {
  if (hasGasHistoryApi()) return
  handleSpaBackNavigation(ev?.state || null)
}

const installGasHistoryHandler = () => {
  if (!hasGasHistoryApi()) return
  try {
    google.script.history.setChangeHandler((e) => {
      handleSpaBackNavigation(e?.state || null)
    })
  } catch (_) {}
}

const scrollActiveMobileDockItemIntoView = () => {
  nextTick(() => {
    const activeEl = mobileDockScrollRef.value?.querySelector?.('[data-dock-active="true"]')
    activeEl?.scrollIntoView?.({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  })
}

const changeView = (viewName) => {
  if (viewName !== 'dashboard' && viewName !== 'settings' && !authStore.hasPanelAccess(viewName)) return
  if (!userGestureHistoryArmed && isAuthenticated.value) {
    userGestureHistoryArmed = true
    const home = resolveHomeView()
    writeSpaHistory('replace', { ekoenSpa: 'home' }, home)
    currentHistoryTier = 'home'
    historyGuardArmed = true
  }
  currentActiveView.value = viewName
  isMobileMenuOpen.value = false
  if (isAuthenticated.value) {
    persistActiveView(viewName)
    syncHistoryForActiveView(viewName)
  }
  scrollActiveMobileDockItemIntoView()
}

watch(currentActiveView, (nextView) => {
  if (isAuthenticated.value) {
    persistActiveView(nextView)
    syncHistoryForActiveView(nextView)
  }
  scrollActiveMobileDockItemIntoView()
})

// Natychmiastowy przeskok z Harmonogramu (lub dowolnego miejsca w aplikacji) prosto do Planera Tras Logistycznych
const handleOpenLogisticsJump = (evOrPayload) => {
  const payload = evOrPayload?.detail || evOrPayload || null
  if (payload && typeof payload === 'object') {
    settingsStore.pendingLogisticsJump = payload
    try { localStorage.setItem('EKOEN_LOGISTICS_JUMP', JSON.stringify(payload)) } catch (_) {}
  }
  currentActiveView.value = 'map'
  isMobileMenuOpen.value = false
}

watch(
  () => [offersStore.pendingOpenOfferId, offersStore.pendingDraftFromTicket],
  ([openId, draftData]) => {
    if ((openId || draftData) && authStore.offerPermissions.canViewPanel) {
      currentActiveView.value = 'offers'
    }
  }
)

watch(
  () => settingsStore.pendingMapJump,
  (jumpTarget) => {
    if (jumpTarget) {
      currentActiveView.value = 'map'
    }
  }
)

watch(
  () => settingsStore.pendingLogisticsJump,
  (logTarget) => {
    if (logTarget) {
      currentActiveView.value = 'map'
    }
  }
)

watch(
  () => ticketsStore.pendingTicketJump,
  (ticketTarget) => {
    if (ticketTarget) {
      changeView('tickets')
    }
  }
)

const openFeedbackFromGlobalPopup = () => {
  settingsStore.requestOpenFeedbackFromPopup()
  changeView('settings')
}

const handleGlobalSwitchView = (ev) => {
  const target = ev?.detail
  if (typeof target === 'string' && target.trim()) {
    changeView(target.trim())
  }
}

watch(
  () => settingsStore.cloudSyncVersion,
  () => {
    enforceDefaultGreenForNonDev()
    const syncedMode = localStorage.getItem('ekoen_ui_mode')
    if (syncedMode && (syncedMode === 'classic' || syncedMode === 'modern')) {
      uiMode.value = syncedMode
    }
  }
)

// --- STANY AUTORYZACJI ---
const isAuthenticated = ref(false)
const userRole = ref('')
const userEmail = ref('')
const isGuest = ref(false)

const isLoading = ref(false)
const authError = ref('')

const formEmail = ref('')
const formPassword = ref('')
const showPassword = ref(false)
const requirePasswordSetup = ref(false)
const setupUsername = ref('')
const setupNewPassword = ref('')
const setupConfirmPassword = ref('')

// --- AUTOMATYCZNE DOPISYWANIE AUTORA USUNIĘCIA DLA ARCHIWUM (sys_trash) ---
const TRASH_TRACKED_DELETE_FNS = new Set([
  'deleteClientFromBase',
  'deleteTechnicianFromBase',
  'deleteTechniciansBulk',
  'deletePartFromBase',
  'deleteStationFromBase',
  'deleteStationsBulk',
  'deleteAreaFromBase',
  'deleteEkoenTicketFromBase',
  'deleteCalendarEvent',
  'deleteOfferCatalogItem',
  'deleteOfferRecord',
  'deleteAnalyticsModelFromCloud',
  'deleteDevNoteRecord',
  'deleteGroupTicketAction'
])

const getActiveTrashActor = () =>
  authStore.realUser?.email || authStore.user?.email || userEmail.value || ''

const wrapGasRunnerWithActor = (runner) => {
  if (!runner || typeof runner !== 'object' || runner.__trashActorWrapped) return runner
  return new Proxy(runner, {
    get(target, prop) {
      if (prop === '__trashActorWrapped') return true
      const orig = target[prop]
      if (typeof orig !== 'function') return orig

      if (prop === 'withSuccessHandler' || prop === 'withFailureHandler' || prop === 'withUserObject') {
        return (...args) => wrapGasRunnerWithActor(orig.apply(target, args))
      }

      if (TRASH_TRACKED_DELETE_FNS.has(prop)) {
        return (...args) => {
          const actor = getActiveTrashActor()
          const nextArgs = (args.length === 1 && actor) ? [args[0], actor] : args
          return orig.apply(target, nextArgs)
        }
      }

      if (prop === 'saveSettlementToSysBillings' || prop === 'saveUnifiedSettlement') {
        return (...args) => {
          const actor = getActiveTrashActor()
          if (actor && args[0] && typeof args[0] === 'object' && args[0].is_deleted && !args[0].deleted_by) {
            args[0] = { ...args[0], deleted_by: actor }
          }
          return orig.apply(target, args)
        }
      }

      return (...args) => orig.apply(target, args)
    }
  })
}

const installGasTrashActorProxy = () => {
  try {
    if (typeof window !== 'undefined' && window.google?.script?.run && !window.google.script.run.__trashActorWrapped) {
      window.google.script.run = wrapGasRunnerWithActor(window.google.script.run)
    }
  } catch (_) {}
}

const {
  techSlots,
  activeSlot,
  activeShortcutTech,
  showSlotsPopover,
  selectShortcutSlot,
  clearShortcutFilter,
  handleGlobalAltKeydown
} = useTechShortcuts({ currentActiveView, isAuthenticated })

// Synchronizacja skrótu Alt+1..9 / Alt+0 z siatką Kalendarza oraz widokiem Matrycowym (włączenie fokusuje, wyłączenie wraca)
let wasShortcutAppliedToSchedule = false

watch(
  [activeShortcutTech, () => scheduleStore.techList.length, currentActiveView],
  ([nextTech]) => {
    if (nextTech) {
      const res = scheduleStore.toggleTechShortcutFocus(nextTech, true)
      if (res.tech) {
        wasShortcutAppliedToSchedule = true
      }
    } else if (wasShortcutAppliedToSchedule) {
      wasShortcutAppliedToSchedule = false
      scheduleStore.clearTechShortcutFocus()
    }
  },
  { flush: 'post' }
)

const handleExternalClearTechShortcut = () => {
  wasShortcutAppliedToSchedule = false
  if (activeShortcutTech.value) {
    clearShortcutFilter()
  }
}

let lastShiftTapTs = 0
let nonShiftPressedWhileHolding = false

const isDevSessionActive = () => Boolean(authStore.isDev || userRole.value === 'DEV')

const handleDevSpotlightKeydown = (e) => {
  if (!isAuthenticated.value || !isDevSessionActive()) return

  if (e.key === 'Shift') {
    if (!e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey) {
      nonShiftPressedWhileHolding = false
    }
    return
  }
  nonShiftPressedWhileHolding = true

  const hasCmdOrCtrl = e.ctrlKey || e.metaKey
  const isCtrlSpace = hasCmdOrCtrl && !e.altKey && (e.code === 'Space' || e.key === ' ')
  const isCtrlSlash = hasCmdOrCtrl && !e.altKey && (e.code === 'Slash' || e.key === '/')
  const isCtrlK = hasCmdOrCtrl && !e.altKey && !e.shiftKey && (e.code === 'KeyK' || String(e.key || '').toLowerCase() === 'k')

  if (isCtrlSpace || isCtrlSlash || isCtrlK) {
    e.preventDefault()
    e.stopPropagation()
    showDevSpotlight.value = !showDevSpotlight.value
    return
  }

  if (e.key === 'Escape' && showDevSpotlight.value) {
    e.preventDefault()
    e.stopPropagation()
    showDevSpotlight.value = false
  }
}

const handleDevSpotlightKeyup = (e) => {
  if (!isAuthenticated.value || !isDevSessionActive()) return
  if (e.key !== 'Shift' || e.ctrlKey || e.altKey || e.metaKey) return

  if (nonShiftPressedWhileHolding) {
    lastShiftTapTs = 0
    return
  }

  const now = Date.now()
  if (now - lastShiftTapTs > 45 && now - lastShiftTapTs < 360) {
    lastShiftTapTs = 0
    showDevSpotlight.value = !showDevSpotlight.value
  } else {
    lastShiftTapTs = now
  }
}

const handleSpotlightNavigate = ({ view, query }) => {
  if (!view) return
  changeView(view)
  const cleanQ = String(query || '').trim()
  if (!cleanQ) return

  if (view === 'tickets') {
    ticketsStore.activeTabs = ['ALL']
    ticketsStore.searchQueriesMain = [{ id: `sp_tk_${Date.now()}`, logic: 'AND', text: cleanQ }]
    return
  }

  nextTick(() => {
    setTimeout(() => {
      const mainEl = document.getElementById('main-content-area')
      if (!mainEl) return
      const inputEl = Array.from(mainEl.querySelectorAll('input[type="text"], input[type="search"], input:not([type])'))
        .find(el => !el.disabled && !el.readOnly && el.getBoundingClientRect().width > 80)
      if (inputEl) {
        inputEl.value = cleanQ
        inputEl.dispatchEvent(new Event('input', { bubbles: true }))
      }
    }, 60)
  })
}

onMounted(() => {
  installGasTrashActorProxy()
  installGasHistoryHandler()
  nextTick(() => {
    syncFromVisualViewport()
    initViewportProbeObserver()
  })
  const onPassiveViewportTouchEnd = () => scheduleViewportReprobe(110)
  window.__ekoenVpTouchEnd = onPassiveViewportTouchEnd
  window.addEventListener('ekoen:bento-layout-updated', onBentoLayoutUpdatedEvent)
  window.addEventListener('resize', handleAppViewportResize)
  window.addEventListener('orientationchange', handleAppViewportResize)
  window.addEventListener('focusout', onPassiveViewportTouchEnd)
  window.addEventListener('touchend', onPassiveViewportTouchEnd, { passive: true })
  window.visualViewport?.addEventListener('resize', handleAppViewportResize)
  window.visualViewport?.addEventListener('scroll', handleAppViewportResize)
  window.addEventListener('pointerdown', armHistoryOnFirstUserGesture, true)
  window.addEventListener('touchstart', onWindowEdgeTouchStart, { passive: true })
  window.addEventListener('ekoen:open-logistics', handleOpenLogisticsJump)
  window.addEventListener('ekoen:switch-view', handleGlobalSwitchView)
  window.addEventListener('ekoen:clear-tech-shortcut', handleExternalClearTechShortcut)
  window.addEventListener('ekoen:auth-expired', handleLogout)
  window.addEventListener('popstate', handleBrowserPopState)
  window.addEventListener('keydown', handleDevSpotlightKeydown, true)
  window.addEventListener('keyup', handleDevSpotlightKeyup, true)
  window.addEventListener('keydown', handleGlobalAltKeydown, true)

  if (authStore.user) {
    grantAccess(authStore.user, true)
  }
})

onBeforeUnmount(() => {
  if (viewportReprobeTimer) clearTimeout(viewportReprobeTimer)
  if (viewportProbeObserver) {
    viewportProbeObserver.disconnect()
    viewportProbeObserver = null
  }
  window.removeEventListener('ekoen:bento-layout-updated', onBentoLayoutUpdatedEvent)
  window.removeEventListener('resize', handleAppViewportResize)
  window.removeEventListener('orientationchange', handleAppViewportResize)
  if (window.__ekoenVpTouchEnd) {
    window.removeEventListener('focusout', window.__ekoenVpTouchEnd)
    window.removeEventListener('touchend', window.__ekoenVpTouchEnd)
  }
  window.visualViewport?.removeEventListener('resize', handleAppViewportResize)
  window.visualViewport?.removeEventListener('scroll', handleAppViewportResize)
  window.removeEventListener('pointerdown', armHistoryOnFirstUserGesture, true)
  window.removeEventListener('touchstart', onWindowEdgeTouchStart)
  window.removeEventListener('touchmove', onWindowEdgeTouchMove)
  window.removeEventListener('touchend', onWindowEdgeTouchEnd)
  window.removeEventListener('touchcancel', onWindowEdgeTouchEnd)
  window.removeEventListener('ekoen:open-logistics', handleOpenLogisticsJump)
  window.removeEventListener('ekoen:switch-view', handleGlobalSwitchView)
  window.removeEventListener('ekoen:clear-tech-shortcut', handleExternalClearTechShortcut)
  window.removeEventListener('ekoen:auth-expired', handleLogout)
  window.removeEventListener('popstate', handleBrowserPopState)
  window.removeEventListener('keydown', handleDevSpotlightKeydown, true)
  window.removeEventListener('keyup', handleDevSpotlightKeyup, true)
  window.removeEventListener('keydown', handleGlobalAltKeydown, true)
})

function cancelPasswordSetup() {
  requirePasswordSetup.value = false
  setupUsername.value = ''
  setupNewPassword.value = ''
  setupConfirmPassword.value = ''
  authError.value = ''
}

function handleSetupNewPassword() {
  authError.value = ''
  const p1 = String(setupNewPassword.value || '').trim()
  const p2 = String(setupConfirmPassword.value || '').trim()

  if (p1.length < 4) {
    authError.value = 'Hasło musi mieć co najmniej 4 znaki.'
    return
  }
  if (p1 !== p2) {
    authError.value = 'Wpisane hasła nie są identyczne.'
    return
  }

  isLoading.value = true
  if (typeof google !== 'undefined' && google.script) {
    google.script.run
      .withSuccessHandler((res) => {
        isLoading.value = false
        if (res && res.success) {
          cancelPasswordSetup()
          grantAccess(res)
        } else {
          authError.value = res?.message || 'Nie udało się zapisać nowego hasła.'
        }
      })
      .withFailureHandler(() => {
        isLoading.value = false
        authError.value = 'Błąd połączenia podczas zapisywania hasła.'
      })
      .setNewUserPassword(setupUsername.value, p1)
  } else {
    isLoading.value = false
    localStorage.setItem('ekoen_auth_token', 'LOCAL_OFFLINE_MOCK')
    const mail = setupUsername.value
    cancelPasswordSetup()
    grantAccess({ email: mail, role: 'EMPLOYEE', panels: '*', success: true })
  }
}

function handleFormLogin() {
  isLoading.value = true
  authError.value = ''

  if (typeof google !== 'undefined' && google.script) {
    google.script.run
      .withSuccessHandler((res) => {
        isLoading.value = false
        if (res && res.requirePasswordSetup) {
          requirePasswordSetup.value = true
          setupUsername.value = res.username || formEmail.value.trim().toLowerCase()
          setupNewPassword.value = ''
          setupConfirmPassword.value = ''
          formPassword.value = ''
          return
        }
        if (res && res.success) {
          grantAccess(res)
        } else {
          authError.value = res?.message || 'Nieprawidłowy adres e-mail lub hasło.'
        }
      })
      .withFailureHandler(() => {
        isLoading.value = false
        authError.value = 'Błąd połączenia z bazą danych.'
      })
      .verifySystemLogin(formEmail.value, formPassword.value)
  } else {
    setTimeout(() => {
      isLoading.value = false
      if (formEmail.value === 'dev' && formPassword.value === 'dev') {
        localStorage.setItem('ekoen_auth_token', 'LOCAL_OFFLINE_MOCK')
        grantAccess({ email: 'dev@ekoen.pl', role: 'Dev', panels: '*', success: true })
      } else if (formEmail.value === 'test' && formPassword.value === 'test') {
        localStorage.setItem('ekoen_auth_token', 'LOCAL_OFFLINE_MOCK')
        grantAccess({ email: 'test@ekoen.pl', role: 'Admin', panels: '*', success: true })
      } else {
        authError.value = 'W trybie testowym użyj: dev / dev lub test / test'
      }
    }, 500)
  }
}

function grantAccess(userData, isSessionRestore = false) {
  const normalizedRole = String(userData.role || 'EMPLOYEE').trim().toUpperCase()
  const resolvedEmail = userData.email || userData.username || ''

  let parsedSettings = {}
  if (typeof userData.settings === 'string') {
    try { parsedSettings = JSON.parse(userData.settings) } catch (_) {}
  } else if (userData.settings && typeof userData.settings === 'object') {
    parsedSettings = userData.settings
  }

  userRole.value = normalizedRole
  userEmail.value = resolvedEmail
  isGuest.value = false

  if (userData.token) {
    localStorage.setItem('ekoen_auth_token', String(userData.token))
  }

  authStore.applyExternalLoginSession({
    username: resolvedEmail,
    email: resolvedEmail,
    role: normalizedRole,
    panels: userData.panels !== undefined ? userData.panels : '@ROLE',
    roleDef: userData.roleDef || null,
    settings: parsedSettings
  })

  if (parsedSettings && Object.keys(parsedSettings).length > 0) {
    settingsStore.hydrateAllFromCloud(parsedSettings)
  }
  enforceDefaultGreenForNonDev()
  settingsStore.pullCloudSettings(resolvedEmail)
  authStore.refreshMyPermissions()
  if (!authStore.isClientPortalRole) {
    settingsStore.initFeedbackSync()
    hotlineStore.fetchForumData(true)
  }

  isAuthenticated.value = true
  currentActiveView.value = isSessionRestore ? resolveRestoredOrHomeView() : resolveHomeView()
  persistActiveView(currentActiveView.value)
  armSpaHistoryGuard()
}

function handleLogout() {
  showDevSpotlight.value = false
  devNotesStore.resetMemory()
  clearShortcutFilter()
  clearPersistedActiveView()
  settingsStore.stopFeedbackSync()
  authStore.logout()
  localStorage.removeItem('ekoen_user_session')
  localStorage.removeItem('ekoen_auth_token')
  sessionStorage.removeItem('user_panels')

  userRole.value = ''
  userEmail.value = ''
  isGuest.value = false
  isAuthenticated.value = false
  formPassword.value = ''

  currentActiveView.value = resolveHomeView()
}
</script>

<style>
html, body {
  margin: 0;
  padding: 0;
  width: 100%;
  overflow-x: hidden;
  overscroll-behavior-y: auto;
}

.ekoen-panel-slot > * {
  max-height: 100% !important;
  min-height: 0 !important;
}
</style>

<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.animate-fadeIn {
  animation: fadeIn 0.3s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.animate-slideInLeft {
  animation: slideInLeft 0.25s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}
@keyframes slideInLeft {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}
</style>