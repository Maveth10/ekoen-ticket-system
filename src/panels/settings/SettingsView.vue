<template>
  <div class="w-full h-full bg-[#f4f6f8] overflow-hidden flex flex-col">
    <!-- NAGŁÓWEK EKRANU -->
    <div class="px-8 py-6 shrink-0 border-b border-slate-200/60 bg-[#f4f6f8]">
      <h1 class="text-2xl font-black text-slate-800 tracking-tight">Ustawienia Systemu</h1>
      <p class="text-sm font-bold text-slate-500 mt-1">Personalizacja, powiadomienia i preferencje konta.</p>
    </div>

    <!-- GŁÓWNY KONTENER -->
    <div class="flex flex-1 overflow-hidden px-8 py-6 gap-8 max-w-7xl">
      
      <!-- LEWE MENU -->
      <div class="w-64 shrink-0 flex flex-col gap-2">
        <button 
          v-for="tab in tabs" :key="tab.id"
          @click="activeTab = tab.id"
          class="flex items-center gap-3 px-4 py-3.5 rounded-xl font-extrabold text-[12px] uppercase tracking-widest transition-all duration-200 cursor-pointer"
          :class="activeTab === tab.id ? 'bg-white text-[#58b347] shadow-sm border border-slate-200' : 'text-slate-500 hover:bg-slate-200/50 hover:text-slate-700 border border-transparent'"
        >
          <span v-html="tab.icon" class="w-5 h-5 shrink-0" :class="activeTab === tab.id ? 'text-[#58b347]' : 'text-slate-400'"></span>
          {{ tab.name }}
        </button>

        <SystemCredits variant="card" class="mt-auto" />
      </div>

      <!-- PRAWA STRONA -->
      <div class="flex-1 bg-white rounded-3xl shadow-sm border border-slate-200 overflow-y-auto custom-scrollbar relative">
        
        <!-- ============================================== -->
        <!-- ZAKŁADKA 1: WYGLĄD I UKŁAD -->
        <!-- ============================================== -->
        <div v-if="activeTab === 'appearance'" class="p-8 animate-fadeIn">
          <h2 class="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
            <svg class="w-5 h-5 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg>
            Motyw i Interfejs
          </h2>
          
          <div class="space-y-8 max-w-3xl">
            
            <!-- GŁÓWNY INTERFEJS (CLASSIC VS MODERN) -->
            <div class="bg-indigo-50/50 border border-indigo-100 p-6 rounded-2xl">
              <h3 class="text-[11px] font-black uppercase tracking-widest text-indigo-500 mb-4">Tryb Pulpitu Pracownika</h3>
              
              <div class="flex gap-4">
                <label class="cursor-pointer flex-1">
                  <input type="radio" v-model="currentUiMode" value="classic" class="peer sr-only" @change="switchGlobalUi('classic')" />
                  <div class="p-5 border-2 border-slate-200 rounded-xl peer-checked:border-indigo-500 peer-checked:bg-indigo-50 transition-all h-full">
                    <div class="flex items-center gap-3 mb-2">
                      <svg class="w-6 h-6" :class="currentUiMode === 'classic' ? 'text-indigo-500' : 'text-slate-400'" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
                      <div class="font-black text-sm" :class="currentUiMode === 'classic' ? 'text-indigo-700' : 'text-slate-700'">Klasyczny (Biuro)</div>
                    </div>
                    <div class="text-[11px] text-slate-500 font-medium leading-relaxed">Rozbudowany interfejs boczny. Idealny do pracy przy biurku i analizy dużej ilości danych.</div>
                  </div>
                </label>

                <label class="cursor-pointer flex-1">
                  <input type="radio" v-model="currentUiMode" value="modern" class="peer sr-only" @change="switchGlobalUi('modern')" />
                  <div class="p-5 border-2 border-slate-200 rounded-xl peer-checked:border-emerald-500 peer-checked:bg-emerald-50 transition-all h-full relative overflow-hidden">
                    <div class="flex items-center gap-3 mb-2 relative z-10">
                      <svg class="w-6 h-6" :class="currentUiMode === 'modern' ? 'text-emerald-500' : 'text-slate-400'" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="3"/><rect x="14" y="7" width="3" height="3"/><rect x="7" y="14" width="3" height="3"/><rect x="14" y="14" width="3" height="3"/></svg>
                      <div class="font-black text-sm" :class="currentUiMode === 'modern' ? 'text-emerald-700' : 'text-slate-700'">Nowoczesny (Teren)</div>
                    </div>
                    <div class="text-[11px] text-slate-500 font-medium leading-relaxed relative z-10">Szybki kokpit w stylu Bento, optymalny na tablety i telefony, z szybkim dostępem do map.</div>
                  </div>
                </label>
              </div>
            </div>

            <!-- SEKCJA: MOTYW (JASNY / CIEMNY / AUTO) — KOLOR I EFEKTY WIDOCZNE WYŁĄCZNIE DLA POZIOMU 0 (DEV) -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">

              <!-- LEWA KARTA: TRYB WYGLĄDU + REGUŁA AUTOMATYCZNA -->
              <div :class="authStore.isDev ? 'lg:col-span-6' : 'lg:col-span-12'" class="bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4">
                <div>
                  <div class="flex items-center justify-between gap-2 mb-3">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500">Tryb Wyglądu Aplikacji</label>
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#eaf5e9] text-[#58b347] border border-[#58b347]/30">
                      Aktywny: {{ isDark ? 'Ciemny' : 'Jasny' }}
                    </span>
                  </div>

                  <div class="flex flex-col gap-2">
                    <label class="cursor-pointer">
                      <input type="radio" v-model="store.theme" value="light" class="sr-only" @change="save" />
                      <div
                        class="px-4 py-3 border-2 rounded-xl text-sm font-bold transition-all flex items-center justify-between gap-3"
                        :class="store.theme === 'light' ? 'border-[#58b347] bg-[#58b347]/10 text-[#58b347]' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
                      >
                        <div class="flex items-center gap-3">
                          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>
                          <span>Jasny</span>
                        </div>
                        <span class="text-[10px] font-bold opacity-75">Klasyczna biel</span>
                      </div>
                    </label>

                    <label class="cursor-pointer">
                      <input type="radio" v-model="store.theme" value="dark" class="sr-only" @change="save" />
                      <div
                        class="px-4 py-3 border-2 rounded-xl text-sm font-bold transition-all flex items-center justify-between gap-3"
                        :class="store.theme === 'dark' ? 'border-[#58b347] bg-[#58b347]/10 text-[#58b347]' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
                      >
                        <div class="flex items-center gap-3">
                          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
                          <span>Ciemny</span>
                        </div>
                        <span class="text-[10px] font-bold opacity-75">Ciemny podkład i mapy</span>
                      </div>
                    </label>

                    <label class="cursor-pointer">
                      <input type="radio" v-model="store.theme" value="auto" class="sr-only" @change="save" />
                      <div
                        class="px-4 py-3 border-2 rounded-xl text-sm font-bold transition-all flex items-center justify-between gap-3"
                        :class="store.theme === 'auto' ? 'border-[#58b347] bg-[#58b347]/10 text-[#58b347]' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'"
                      >
                        <div class="flex items-center gap-3">
                          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>
                          <span>Automatyczny</span>
                        </div>
                        <span class="text-[10px] font-bold opacity-75">System lub pora dnia</span>
                      </div>
                    </label>
                  </div>
                </div>

                <!-- Podsekcja wyboru reguły dla trybu Automatycznego -->
                <div v-if="store.theme === 'auto'" class="pt-3 border-t border-slate-200 space-y-3">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500">Reguła trybu automatycznego</label>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      @click="store.autoThemeMode = 'system'; save()"
                      class="p-2.5 rounded-xl border text-left transition-all cursor-pointer"
                      :class="store.autoThemeMode !== 'time' ? 'border-[#58b347] bg-white font-black text-slate-800 shadow-2xs' : 'border-slate-200 bg-white/60 font-semibold text-slate-500'"
                    >
                      <div class="text-xs">Wg przeglądarki / OS</div>
                      <div class="text-[10px] text-slate-400 mt-0.5">Teraz: {{ systemPrefersDark ? 'Ciemny' : 'Jasny' }}</div>
                    </button>

                    <button
                      type="button"
                      @click="store.autoThemeMode = 'time'; save()"
                      class="p-2.5 rounded-xl border text-left transition-all cursor-pointer"
                      :class="store.autoThemeMode === 'time' ? 'border-[#58b347] bg-white font-black text-slate-800 shadow-2xs' : 'border-slate-200 bg-white/60 font-semibold text-slate-500'"
                    >
                      <div class="text-xs">Wg pory dnia</div>
                      <div class="text-[10px] text-slate-400 mt-0.5">Harmonogram nocny</div>
                    </button>
                  </div>

                  <div v-if="store.autoThemeMode === 'time'" class="grid grid-cols-2 gap-2.5 p-3 rounded-xl bg-white border border-slate-200">
                    <div>
                      <span class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Start trybu ciemnego</span>
                      <input type="time" v-model="store.nightStart" @change="save" class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono font-black text-slate-800" />
                    </div>
                    <div>
                      <span class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Powrót na jasny</span>
                      <input type="time" v-model="store.nightEnd" @change="save" class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-mono font-black text-slate-800" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- PRAWA KARTA: PALETA KOLORÓW AKCENTU + PRÓBNIK HEX + EFEKTY (WIDOCZNA WYŁĄCZNIE DLA DEV L0) -->
              <div v-if="authStore.isDev" class="lg:col-span-6 bg-slate-50 p-5 rounded-2xl border border-slate-200 flex flex-col justify-between gap-4">
                <div class="space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500">Kolor Główny Systemu (Akcent)</label>
                    <button
                      v-if="store.mainColor.toLowerCase() !== '#58b347'"
                      type="button"
                      @click="selectPresetColor('#58b347')"
                      class="text-[10px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      Przywróć domyślny
                    </button>
                  </div>

                  <!-- Siatka gotowych kolorów -->
                  <div class="grid grid-cols-4 gap-2">
                    <button
                      v-for="preset in colorPresets"
                      :key="preset.id"
                      type="button"
                      @click="selectPresetColor(preset.hex)"
                      class="p-2 rounded-xl border bg-white flex flex-col items-center gap-1.5 transition-all cursor-pointer"
                      :class="store.mainColor.toLowerCase() === preset.hex.toLowerCase() ? 'border-slate-800 ring-2 ring-slate-400/30 shadow-xs' : 'border-slate-200 hover:border-slate-300'"
                      :title="preset.name"
                    >
                      <span class="w-6 h-6 rounded-full shadow-inner border border-black/10" :style="{ backgroundColor: preset.hex }"></span>
                      <span class="text-[9.5px] font-extrabold text-slate-700 truncate w-full text-center">{{ preset.name.split(' ')[0] }}</span>
                    </button>
                  </div>

                  <!-- Własny próbnik koloru + pole HEX -->
                  <div class="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3">
                      <input
                        type="color"
                        v-model="store.mainColor"
                        @input="save"
                        class="w-10 h-10 rounded-lg cursor-pointer border-0 bg-transparent p-0 shrink-0"
                      />
                      <div>
                        <div class="text-[10px] font-black uppercase text-slate-400">Dowolny kolor HEX</div>
                        <input
                          type="text"
                          v-model="store.mainColor"
                          @change="onManualHexChange"
                          maxlength="7"
                          class="w-24 font-mono text-xs font-black uppercase text-slate-800 bg-transparent focus:outline-none"
                        />
                      </div>
                    </div>

                    <span class="px-3 py-1.5 rounded-xl bg-[#58b347] text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                      Podgląd przycisku
                    </span>
                  </div>
                </div>

                <div class="pt-3 border-t border-slate-200">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1.5">Animacja / Efekt Akcentu</label>
                  <select v-model="store.colorEffect" @change="save" class="w-full h-10 px-3 rounded-xl border border-slate-300 font-bold text-xs text-slate-700 bg-white outline-none focus:border-[#58b347] cursor-pointer">
                    <option value="none">Brak (Statyczny kolor firmowy)</option>
                    <option value="pulse">Subtelne pulsowanie poświaty</option>
                    <option value="breathe">Łagodne oddychanie (Smooth)</option>
                    <option value="rgb">Płynna zmiana barw (RGB)</option>
                  </select>
                </div>
              </div>
            </div>

            <hr class="border-slate-100">

            <!-- SEKCJA: UKŁADY WSZYSTKICH MODUŁÓW (PANELI) -->
            <div class="space-y-6">
              <div>
                <h3 class="text-[11px] font-black uppercase tracking-widest text-slate-400">Wersje widoków modułów</h3>
                <p class="text-xs text-slate-400 font-medium mt-0.5">Wybierz preferowany układ pracy osobno dla każdego panelu systemu.</p>
              </div>

              <!-- 1. Dashboard -->
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-2">Moduł: Dashboard (Statystyki)</label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label class="cursor-pointer">
                    <input type="radio" name="view_dashboard" :checked="panelViews.dashboard === 'v1'" @change="savePanelView('dashboard', 'v1')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="panelViews.dashboard === 'v1' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="panelViews.dashboard === 'v1' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 1 (Aktualna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Karty KPI, wykresy SLA i podsumowanie floty</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" name="view_dashboard" :checked="panelViews.dashboard === 'v2'" @change="savePanelView('dashboard', 'v2')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="panelViews.dashboard === 'v2' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="panelViews.dashboard === 'v2' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 2 (Alternatywna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Kompaktowy przekrój zarządczy i alerty na żywo</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 2. Harmonogram Serwisowy (SPIĘTY NA ŻYWO Z MATRYCĄ) -->
              <div>
                <div class="flex items-center justify-between mb-2">
                  <label class="block text-sm font-bold text-slate-700">Moduł: Harmonogram Serwisowy</label>
                  <span class="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    Aktywne przełączanie
                  </span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label class="cursor-pointer">
                    <input type="radio" name="view_schedule" :checked="scheduleLayoutMode === 'standard'" @change="switchScheduleLayout('standard')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="scheduleLayoutMode === 'standard' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="scheduleLayoutMode === 'standard' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 1 (Oś czasu)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Kalendarz Miesiąc / Tydzień / Dzień (od 06:00)</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" name="view_schedule" :checked="scheduleLayoutMode === 'matrix'" @change="switchScheduleLayout('matrix')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="scheduleLayoutMode === 'matrix' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="scheduleLayoutMode === 'matrix' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 2 (Matryca)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Tabela: Technicy w wierszach × Dni w kolumnach</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 3. Centrum Zgłoszeń (Axon Connect) -->
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-2">Moduł: Centrum Zgłoszeń (Axon Connect)</label>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.ticketsViewMode" value="v1" class="sr-only" @change="save" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="store.ticketsViewMode === 'v1' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="store.ticketsViewMode === 'v1' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 1 (Aktualna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Kompaktowa lista i KPI</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.ticketsViewMode" value="v2" class="sr-only" @change="save" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="store.ticketsViewMode === 'v2' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="store.ticketsViewMode === 'v2' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 2 (Detale)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Zwarta lista + osobny ekran szczegółów</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.ticketsViewMode" value="v3" class="sr-only" @change="save" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="store.ticketsViewMode === 'v3' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="store.ticketsViewMode === 'v3' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 3 (Arkusz)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Gęsta tabela z akcjami w wierszach (1 ekran)</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 4. Zgłoszenia Ekoen -->
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-2">Moduł: Zgłoszenia Serwisowe (Ekoen)</label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label class="cursor-pointer">
                    <input type="radio" name="view_ekoen" :checked="panelViews.ekoen === 'v1'" @change="savePanelView('ekoen', 'v1')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="panelViews.ekoen === 'v1' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="panelViews.ekoen === 'v1' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 1 (Aktualna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Tabela operacyjna z Teczką Sprawy i filtrami KPI</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" name="view_ekoen" :checked="panelViews.ekoen === 'v2'" @change="savePanelView('ekoen', 'v2')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="panelViews.ekoen === 'v2' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="panelViews.ekoen === 'v2' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 2 (Alternatywna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Widok tablicowy (Kanban wg statusów realizacji)</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 5. Baza Stacji -->
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-2">Moduł: Baza Stacji (Infrastruktura QP)</label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label class="cursor-pointer">
                    <input type="radio" name="view_stations" :checked="panelViews.stations === 'v1'" @change="savePanelView('stations', 'v1')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="panelViews.stations === 'v1' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="panelViews.stations === 'v1' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 1 (Aktualna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Tabela stacji z historią awarii i analityką</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" name="view_stations" :checked="panelViews.stations === 'v2'" @change="savePanelView('stations', 'v2')" class="sr-only" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="panelViews.stations === 'v2' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="panelViews.stations === 'v2' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 2 (Alternatywna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Kafelki lokalizacji ze statusem zdrowia stacji</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 6. Magazyn i Flota -->
              <div>
                <label class="block text-sm font-bold text-slate-700 mb-2">Moduł: Magazyn i Flota</label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.warehouseViewMode" value="v1" class="sr-only" @change="save" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="store.warehouseViewMode === 'v1' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="store.warehouseViewMode === 'v1' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 1 (Aktualna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Klasyczna tabela i logi operacji</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.warehouseViewMode" value="v2" class="sr-only" @change="save" />
                    <div class="p-4 border-2 rounded-xl transition-all text-center h-full" :class="store.warehouseViewMode === 'v2' ? 'border-[#58b347] bg-[#58b347]/5' : 'border-slate-200 hover:border-slate-300'">
                      <div class="font-black text-sm" :class="store.warehouseViewMode === 'v2' ? 'text-[#499b3a]' : 'text-slate-700'">Wersja 2 (Alternatywna)</div>
                      <div class="text-xs text-slate-500 mt-1 font-medium">Widok kafelkowy i zaawansowane analizy</div>
                    </div>
                  </label>
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- ============================================== -->
        <!-- ZAKŁADKA 2: NAWIGACJA (Sidebar) -->
        <!-- ============================================== -->
        <div v-else-if="activeTab === 'navigation'" class="p-8 animate-fadeIn">
          <h2 class="text-lg font-black text-slate-800 mb-6">Nawigacja i Menu główne</h2>
          <div class="p-5 bg-slate-50 border border-slate-200 rounded-2xl max-w-lg">
            <p class="text-sm font-bold text-slate-700 mb-3">Domyślny moduł otwierany po uruchomieniu systemu:</p>
            <select v-model="store.defaultPage" @change="save" class="w-full h-[42px] px-4 rounded-xl border border-slate-300 bg-white font-bold text-sm text-slate-800 focus:outline-none focus:border-[#58b347] cursor-pointer">
              <option value="map">Mapa systemu i terytoria</option>
              <option value="analytics">Analityka i Raporty (BI)</option>
              <option value="tickets">Aktualne zgłoszenia</option>
              <option value="schedule">Harmonogram serwisowy</option>
              <option value="billings">Rozliczenia i Biling</option>
              <option value="offers">Oferty i Wyceny (CPQ)</option>
              <option value="stations">Baza stacji ładowania</option>
              <option value="clients">Baza klientów</option>
              <option value="storage">Sprzęt i magazyn</option>
              <option value="dashboard">Pulpit Bento (w trybie Nowoczesnym)</option>
            </select>
          </div>
        </div>

        <!-- ============================================== -->
        <!-- ZAKŁADKA 3: POWIADOMIENIA -->
        <!-- ============================================== -->
        <div v-else-if="activeTab === 'notifications'" class="p-8 animate-fadeIn">
          <h2 class="text-lg font-black text-slate-800 mb-6">Powiadomienia i Dźwięki</h2>
          <div class="space-y-4">
            <label class="flex items-center justify-between p-4 border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors">
              <div>
                <div class="font-bold text-slate-800">Dźwięk nowego zgłoszenia</div>
                <div class="text-xs text-slate-500 mt-1">Odtwarzaj krótki sygnał dźwiękowy (Ping), gdy wpadnie nowe zgłoszenie z Axon Connect.</div>
              </div>
              <div class="relative inline-flex items-center">
                <input type="checkbox" v-model="store.soundEnabled" @change="save" class="sr-only peer">
                <div class="w-11 h-6 bg-slate-200 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#58b347]"></div>
              </div>
            </label>
          </div>
        </div>

        <!-- ============================================== -->
        <!-- ZAKŁADKA 4: KONTO I BEZPIECZEŃSTWO -->
        <!-- ============================================== -->
        <div v-else-if="activeTab === 'account'" class="p-8 animate-fadeIn">
          <h2 class="text-lg font-black text-slate-800 mb-6">Konto i Bezpieczeństwo</h2>
          <div class="bg-slate-50 p-6 rounded-2xl border border-slate-200 max-w-md">
            <h3 class="font-extrabold text-slate-700 mb-4 uppercase tracking-widest text-[11px]">Zmiana hasła</h3>
            <div class="space-y-3">
              <input type="password" placeholder="Obecne hasło" class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 outline-none" />
              <input type="password" placeholder="Nowe hasło" class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 outline-none" />
              <input type="password" placeholder="Powtórz nowe hasło" class="w-full px-4 py-2.5 rounded-lg border border-slate-300 focus:border-blue-500 outline-none" />
              <button class="w-full bg-blue-500 text-white font-bold py-2.5 rounded-lg mt-2 hover:bg-blue-600 transition-colors cursor-pointer">Zmień hasło</button>
            </div>
          </div>
        </div>

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useAuthStore } from '../../stores/useAuthStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useScheduleLayout } from '../../composables/useCalendar'
import { useTheme } from '../../composables/useTheme'
import SystemCredits from '../../common/SystemCredits.vue'

const PANEL_VIEWS_STORAGE_KEY = 'ekoen_panel_views'

const emit = defineEmits(['toggle-ui'])

const authStore = useAuthStore()
const store = useSettingsStore()
const { scheduleLayoutMode, setScheduleLayoutMode } = useScheduleLayout()
const { isDark, systemPrefersDark, presets: colorPresets } = useTheme()

const selectPresetColor = (hex) => {
  if (!authStore.isDev) return
  store.mainColor = hex
  store.saveSettings()
}

const onManualHexChange = () => {
  if (!authStore.isDev) return
  let val = String(store.mainColor || '').trim()
  if (val && !val.startsWith('#')) val = '#' + val
  if (/^#[0-9A-Fa-f]{6}$/.test(val)) {
    store.mainColor = val.toLowerCase()
  } else {
    store.mainColor = '#58b347'
  }
  store.saveSettings()
}

const currentUiMode = ref('classic')

// Przełączniki wersji widoków dla pozostałych paneli
const panelViews = ref({
  dashboard: 'v1',
  ekoen: 'v1',
  stations: 'v1'
})

const save = () => {
  store.saveSettings()
}

const switchGlobalUi = (mode) => {
  currentUiMode.value = mode
  emit('toggle-ui', mode)
}

const switchScheduleLayout = (mode) => {
  setScheduleLayoutMode(mode)
  store.scheduleViewMode = mode
  save()
}

const savePanelView = (panelKey, mode) => {
  panelViews.value[panelKey] = mode
  try {
    localStorage.setItem(PANEL_VIEWS_STORAGE_KEY, JSON.stringify(panelViews.value))
  } catch (_) {}
  store[`${panelKey}ViewMode`] = mode
  save()
}

onMounted(() => {
  store.loadSettings()
  if (!authStore.isDev) {
    store.mainColor = '#58b347'
    store.colorEffect = 'none'
  }

  const savedMode = localStorage.getItem('ekoen_ui_mode')
  if (savedMode) {
    currentUiMode.value = savedMode
  }

  try {
    const savedPanels = localStorage.getItem(PANEL_VIEWS_STORAGE_KEY)
    if (savedPanels) {
      panelViews.value = { ...panelViews.value, ...JSON.parse(savedPanels) }
    }
  } catch (_) {}
})

const activeTab = ref('appearance')

const tabs = [
  { 
    id: 'appearance', 
    name: 'Wygląd i Układ', 
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg>' 
  },
  { 
    id: 'navigation', 
    name: 'Nawigacja', 
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>' 
  },
  { 
    id: 'notifications', 
    name: 'Powiadomienia', 
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>' 
  },
  { 
    id: 'account', 
    name: 'Bezpieczeństwo', 
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>' 
  }
]
</script>

<style scoped>
.animate-fadeIn { animation: fadeIn 0.2s ease-out; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } }

.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.3); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(148, 163, 184, 0.6); }
</style>