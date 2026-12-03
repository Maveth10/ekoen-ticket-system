<template>
  <div
    :style="accentCssVars"
    class="w-full h-full overflow-hidden flex flex-col font-sans transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
  >
    <!-- NAGŁÓWEK EKRANU -->
    <div
      class="px-4 sm:px-8 py-4 sm:py-6 shrink-0 border-b flex items-center justify-between gap-4 flex-wrap"
      :class="isDark ? 'border-slate-800 bg-[#0b1120]' : 'border-slate-200/70 bg-[#f4f6f8]'"
    >
      <div>
        <h1 class="text-xl sm:text-2xl font-black tracking-tight" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
          Ustawienia Systemu
        </h1>
        <p class="text-xs sm:text-sm font-bold text-slate-400 mt-0.5">
          Personalizacja interfejsu, polityka mobilna, parametry modułów i bezpieczeństwo konta.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <span
          class="px-3 py-1.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
        >
          Rola: <strong class="text-[var(--acc)]">{{ authStore.user?.role || 'PRACOWNIK' }}</strong>
        </span>
      </div>
    </div>

    <!-- GŁÓWNY KONTENER (KOLUMNA NA MOBILE/TABLET, WIERSZ NA DESKTOPIE) -->
    <div class="flex flex-col lg:flex-row flex-1 overflow-hidden px-3.5 sm:px-6 lg:px-8 py-4 sm:py-6 gap-4 lg:gap-8 max-w-[1440px] w-full mx-auto min-h-0">

      <!-- MENU ZAKŁADEK (POZIOME PASKI NA MOBILE, LEWA KOLUMNA NA DESKTOPIE) -->
      <div class="lg:w-64 shrink-0 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          @click="activeTab = tab.id"
          class="settings-card flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-3 sm:py-3.5 rounded-xl font-extrabold text-[11px] sm:text-[12px] uppercase tracking-widest transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 border"
          :class="activeTab === tab.id
            ? (isDark ? 'bg-slate-900 text-[var(--acc)] border-[var(--acc)] shadow-sm' : 'bg-white text-[var(--acc)] border-[var(--acc)] shadow-sm')
            : (isDark ? 'text-slate-400 border-transparent hover:bg-slate-900/60 hover:text-slate-200' : 'text-slate-500 border-transparent hover:bg-slate-200/60 hover:text-slate-800')"
        >
          <span v-html="tab.icon" class="w-4 h-4 sm:w-5 sm:h-5 shrink-0" :class="activeTab === tab.id ? 'text-[var(--acc)]' : 'text-slate-400'"></span>
          <span>{{ tab.name }}</span>
          <span
            v-if="tab.badge"
            class="ml-auto px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border"
            :class="tab.alertBadge
              ? 'bg-rose-500 text-white border-rose-500 animate-pulse shadow-2xs'
              : 'bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]'"
          >
            {{ tab.badge }}
          </span>
        </button>

        <SystemCredits variant="card" class="hidden lg:block mt-auto pt-4" />
      </div>

      <!-- PRAWA STRONA (ZAWARTOŚĆ AKTYWNEJ ZAKŁADKI) -->
      <div
        class="settings-card flex-1 rounded-2xl sm:rounded-3xl shadow-sm border overflow-y-auto custom-scrollbar relative min-h-0"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 1: WYGLĄD I UKŁAD MODUŁÓW                               -->
        <!-- ================================================================ -->
        <div v-if="activeTab === 'appearance'" class="p-5 sm:p-8 animate-fadeIn">
          <h2 class="text-base sm:text-lg font-black mb-6 flex items-center gap-2.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
            <svg class="w-5 h-5 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg>
            Motyw i Interfejs Pracownika
          </h2>

          <div class="space-y-8 max-w-4xl">

            <!-- GŁÓWNY INTERFEJS (CLASSIC VS MODERN — Z BLOKADĄ NA TELEFONACH / TABLETACH) -->
            <div
              class="p-5 sm:p-6 rounded-2xl border"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50/90 border-slate-200/90'"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap mb-4">
                <h3 class="text-[11px] font-black uppercase tracking-widest text-[var(--acc)]">
                  Tryb Pulpitu Pracownika
                </h3>
                <span
                  v-if="isModernBlockedOnCurrentDevice"
                  class="px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider border"
                  :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-800 border-amber-200'"
                >
                  🔒 Widok Modern zablokowany dla ekranu mobilnego / tabletu
                </span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <!-- Klasyczny -->
                <label class="cursor-pointer">
                  <input type="radio" :checked="currentUiMode === 'classic'" @change="switchGlobalUi('classic')" class="sr-only" />
                  <div
                    class="p-4 sm:p-5 border-2 rounded-xl transition-all h-full"
                    :class="currentUiMode === 'classic'
                      ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                      : (isDark ? 'border-slate-800 bg-slate-900 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300')"
                  >
                    <div class="flex items-center gap-3 mb-2">
                      <svg class="w-6 h-6 shrink-0" :class="currentUiMode === 'classic' ? 'text-[var(--acc)]' : 'text-slate-400'" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="9" y1="3" x2="9" y2="21"/></svg>
                      <div class="font-black text-sm" :class="currentUiMode === 'classic' ? 'text-[var(--acc)]' : (isDark ? 'text-slate-100' : 'text-slate-800')">
                        Klasyczny (Pasek boczny)
                      </div>
                    </div>
                    <div class="text-[11px] text-slate-400 font-medium leading-relaxed">
                      Stała nawigacja boczna i pełna przestrzeń robocza. Domyślny tryb na komputerach oraz na urządzeniach z blokadą Bento.
                    </div>
                  </div>
                </label>

                <!-- Nowoczesny (Bento) -->
                <div
                  @click="handleClickModernCard"
                  :class="isModernBlockedOnCurrentDevice ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'"
                >
                  <div
                    class="p-4 sm:p-5 border-2 rounded-xl transition-all h-full relative overflow-hidden"
                    :class="currentUiMode === 'modern' && !isModernBlockedOnCurrentDevice
                      ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                      : (isDark ? 'border-slate-800 bg-slate-900 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300')"
                  >
                    <div class="flex items-center justify-between gap-2 mb-2">
                      <div class="flex items-center gap-3">
                        <svg class="w-6 h-6 shrink-0" :class="currentUiMode === 'modern' ? 'text-[var(--acc)]' : 'text-slate-400'" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="3" height="3"/><rect x="14" y="7" width="3" height="3"/><rect x="7" y="14" width="3" height="3"/><rect x="14" y="14" width="3" height="3"/></svg>
                        <div class="font-black text-sm" :class="currentUiMode === 'modern' ? 'text-[var(--acc)]' : (isDark ? 'text-slate-100' : 'text-slate-800')">
                          Nowoczesny (Wysuwane Bento)
                        </div>
                      </div>
                      <span v-if="isModernBlockedOnCurrentDevice" class="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                        Zablokowany
                      </span>
                    </div>
                    <div class="text-[11px] text-slate-400 font-medium leading-relaxed">
                      Pełnoekranowy kokpit kafelkowy wysuwany za pomocą bocznego uchwytu na dużych monitorach.
                    </div>
                  </div>
                </div>
              </div>

              <!-- Szybki skrót do polityki mobilnej -->
              <div
                class="mt-4 pt-3.5 border-t flex items-center justify-between gap-3 flex-wrap text-xs"
                :class="isDark ? 'border-slate-800' : 'border-slate-200/80'"
              >
                <label class="flex items-center gap-2.5 font-bold cursor-pointer select-none" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  <input
                    type="checkbox"
                    v-model="extPrefs.blockModernOnMobile"
                    @change="enforceMobilePolicyIfNeeded(); saveExtPrefs()"
                    class="rounded accent-[var(--acc)] w-4 h-4"
                  />
                  <span>Automatycznie blokuj widok Modern (Bento) na telefonach i tabletach (&lt; 1024px)</span>
                </label>

                <button
                  type="button"
                  @click="activeTab = 'mobile'"
                  class="text-[11px] font-black uppercase tracking-wider text-[var(--acc)] hover:underline cursor-pointer"
                >
                  Konfiguruj widoki mobilne / Mockup →
                </button>
              </div>
            </div>

            <!-- SEKCJA: MOTYW (JASNY / CIEMNY / AUTO) + STUDIO KOLORU PHOTOSHOP PRO (DEV L0) -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">

              <!-- KARTA 1: TRYB WYGLĄDU APLIKACJI (JASNY / CIEMNY / AUTO) -->
              <div
                class="lg:col-span-12 p-5 rounded-2xl border flex flex-col gap-4"
                :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
              >
                <div>
                  <div class="flex items-center justify-between gap-2 mb-3 flex-wrap">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Tryb Wyglądu Aplikacji</label>
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                      Aktywny: {{ isDark ? 'Ciemny (#0b1120)' : 'Jasny' }}
                    </span>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <label
                      v-for="thOpt in [
                        { val: 'light', label: 'Jasny', sub: 'Klasyczna biel i zebra' },
                        { val: 'dark', label: 'Ciemny', sub: 'Granat #0b1120 i nocne mapy' },
                        { val: 'auto', label: 'Automatyczny', sub: 'Wg systemu lub pory dnia' }
                      ]"
                      :key="thOpt.val"
                      class="cursor-pointer"
                    >
                      <input type="radio" v-model="store.theme" :value="thOpt.val" class="sr-only" @change="save" />
                      <div
                        class="px-4 py-3 border-2 rounded-xl transition-all h-full flex flex-col justify-center"
                        :class="store.theme === thOpt.val
                          ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                          : (isDark ? 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300')"
                      >
                        <span class="text-sm font-black">{{ thOpt.label }}</span>
                        <span class="text-[10.5px] font-semibold opacity-75 mt-0.5">{{ thOpt.sub }}</span>
                      </div>
                    </label>
                  </div>
                </div>

                <!-- Reguła trybu Automatycznego -->
                <div v-if="store.theme === 'auto'" class="pt-3 border-t space-y-3" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Reguła trybu automatycznego</label>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      @click="store.autoThemeMode = 'system'; save()"
                      class="p-2.5 rounded-xl border text-left transition-all cursor-pointer"
                      :class="store.autoThemeMode !== 'time'
                        ? 'border-[var(--acc)] bg-[var(--acc-soft)] font-black text-[var(--acc)] shadow-2xs'
                        : (isDark ? 'border-slate-800 bg-slate-900 font-semibold text-slate-400' : 'border-slate-200 bg-white font-semibold text-slate-500')"
                    >
                      <div class="text-xs">Wg przeglądarki / OS</div>
                      <div class="text-[10px] opacity-75 mt-0.5">Teraz: {{ systemPrefersDark ? 'Ciemny' : 'Jasny' }}</div>
                    </button>

                    <button
                      type="button"
                      @click="store.autoThemeMode = 'time'; save()"
                      class="p-2.5 rounded-xl border text-left transition-all cursor-pointer"
                      :class="store.autoThemeMode === 'time'
                        ? 'border-[var(--acc)] bg-[var(--acc-soft)] font-black text-[var(--acc)] shadow-2xs'
                        : (isDark ? 'border-slate-800 bg-slate-900 font-semibold text-slate-400' : 'border-slate-200 bg-white font-semibold text-slate-500')"
                    >
                      <div class="text-xs">Wg pory dnia</div>
                      <div class="text-[10px] opacity-75 mt-0.5">Harmonogram nocny</div>
                    </button>
                  </div>

                  <div
                    v-if="store.autoThemeMode === 'time'"
                    class="grid grid-cols-2 gap-2.5 p-3 rounded-xl border"
                    :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                  >
                    <div>
                      <span class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Start trybu ciemnego</span>
                      <input
                        type="time"
                        v-model="store.nightStart"
                        @change="save"
                        class="w-full h-8 px-2.5 rounded-lg border text-xs font-mono font-black"
                        :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-800'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Powrót na jasny</span>
                      <input
                        type="time"
                        v-model="store.nightEnd"
                        @change="save"
                        class="w-full h-8 px-2.5 rounded-lg border text-xs font-mono font-black"
                        :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-800'"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <!-- KARTA 2: STUDIO KOLORU PRO — UKŁAD PHOTOSHOP (HSB 2D + NASYCENIE + JASNOŚĆ + NATĘŻENIE UI) -->
              <div
                v-if="authStore.isDev"
                class="lg:col-span-12 p-5 sm:p-6 rounded-2xl border flex flex-col gap-5"
                :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
              >
                <!-- Nagłówek Studia z Pipetą, Kopiowaniem i Resetem -->
                <div class="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <div class="text-[11px] font-black uppercase tracking-widest text-[var(--acc)]">
                      Studio Koloru i Natężenia Akcentu (HSB / RGB Pro)
                    </div>
                    <p class="text-xs text-slate-400 font-medium mt-0.5">
                      Wybierz barwę, nasycenie i światło na płótnie 2D oraz dopasuj siłę poświaty akcentu w całym systemie.
                    </p>
                  </div>

                  <div class="flex items-center gap-2 flex-wrap">
                    <button
                      v-if="supportsEyeDropper"
                      type="button"
                      @click="pickColorWithEyeDropper"
                      class="h-8 px-3 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      title="Pobierz dowolny kolor z ekranu (Pipeta)"
                    >
                      <svg class="w-3.5 h-3.5 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/></svg>
                      <span>Pipeta</span>
                    </button>

                    <button
                      type="button"
                      @click="copyAccentHex"
                      class="h-8 px-3 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                      <span>Kopiuj HEX</span>
                    </button>

                    <button
                      v-if="String(store.mainColor || '').toLowerCase() !== '#58b347' || (store.accentIntensity ?? 100) !== 100"
                      type="button"
                      @click="resetToBrandGreen"
                      class="h-8 px-3 rounded-xl border text-[11px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                    >
                      ↺ Domyślny EKOEN
                    </button>
                  </div>
                </div>

                <!-- Główna siatka Photoshopa: Lewo (Płótno 2D + Pionowy słup Hue) | Prawo (Suwaki S/B/Intensywność + Macierz HSB/RGB/HEX) -->
                <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

                  <!-- LEWA STRONA: PŁÓTNO 2D (NASYCENIE × JASNOŚĆ) + PIONOWY PASEK SPEKTRUM BARWY -->
                  <div class="lg:col-span-6 flex gap-3.5 items-stretch">
                    <div
                      ref="svCanvasRef"
                      @pointerdown.prevent="onSvPointerDown"
                      class="relative flex-1 rounded-2xl overflow-hidden cursor-crosshair select-none touch-none border shadow-inner"
                      :class="isDark ? 'border-slate-700' : 'border-slate-300'"
                      :style="{
                        height: '236px',
                        minHeight: '236px',
                        backgroundColor: `hsl(${pickerHsv.h}, 100%, 50%)`
                      }"
                    >
                      <div class="absolute inset-0" style="background: linear-gradient(to right, #ffffff 0%, rgba(255,255,255,0) 100%);"></div>
                      <div class="absolute inset-0" style="background: linear-gradient(to top, #000000 0%, rgba(0,0,0,0) 100%);"></div>

                      <!-- Celownik 2D z podwójną obwódką (czytelny na bieli i na czerni) -->
                      <div
                        class="absolute w-5 h-5 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(15,23,42,0.65),0_3px_10px_rgba(0,0,0,0.5)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                        :style="{
                          left: `${pickerHsv.s}%`,
                          top: `${100 - pickerHsv.v}%`,
                          backgroundColor: store.mainColor
                        }"
                      ></div>
                    </div>

                    <!-- Pionowy słup barwy Hue (0° - 360°) jak w Photoshopie -->
                    <div
                      ref="hueTrackRef"
                      @pointerdown.prevent="onVerticalHuePointerDown"
                      class="relative rounded-2xl cursor-ns-resize select-none touch-none border border-black/15 shadow-inner shrink-0"
                      style="width: 30px; height: 236px; min-height: 236px; background: linear-gradient(to bottom, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%);"
                      title="Przeciągnij w pionie, aby zmienić barwę bazową (Hue 0°–360°)"
                    >
                      <div
                        class="absolute left-1/2 w-8 h-3.5 rounded-md border-2 border-white shadow-[0_1px_5px_rgba(0,0,0,0.6)] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                        :style="{
                          top: `${(pickerHsv.h / 360) * 100}%`,
                          backgroundColor: `hsl(${pickerHsv.h}, 100%, 50%)`
                        }"
                      ></div>
                    </div>
                  </div>

                  <!-- PRAWA STRONA: SUWAKI NASYCENIA / JASNOŚCI / NATĘŻENIA UI + PRÓBKA NOWY/POPRZEDNI + POLA LICZBOWE -->
                  <div class="lg:col-span-6 flex flex-col justify-between gap-3.5">

                    <!-- Suwaki parametrów barwy i siły akcentu -->
                    <div class="space-y-2.5">
                      <!-- 1. Nasycenie (Saturation) -->
                      <div>
                        <div class="flex items-center justify-between text-[10px] font-black uppercase tracking-wider mb-1">
                          <span class="text-slate-400">Nasycenie koloru (Saturation)</span>
                          <span class="font-mono text-[var(--acc)]">{{ Math.round(pickerHsv.s) }}%</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          step="1"
                          :value="pickerHsv.s"
                          @input="onHsvSliderInput('s', $event.target.value, false)"
                          @change="onHsvSliderInput('s', $event.target.value, true)"
                          :style="{ background: saturationSliderBg }"
                          class="ps-color-slider w-full cursor-pointer"
                        />
                      </div>

                      <!-- 2. Jasność / Światło (Brightness / Value) -->
                      <div>
                        <div class="flex items-center justify-between text-[10px] font-black uppercase tracking-wider mb-1">
                          <span class="text-slate-400">Jasność / Głębia (Brightness)</span>
                          <span class="font-mono text-[var(--acc)]">{{ Math.round(pickerHsv.v) }}%</span>
                        </div>
                        <input
                          type="range"
                          min="5"
                          max="100"
                          step="1"
                          :value="pickerHsv.v"
                          @input="onHsvSliderInput('v', $event.target.value, false)"
                          @change="onHsvSliderInput('v', $event.target.value, true)"
                          :style="{ background: brightnessSliderBg }"
                          class="ps-color-slider w-full cursor-pointer"
                        />
                      </div>

                      <!-- 3. Natężenie akcentu w UI (Poświata, obramowania i tła) -->
                      <div>
                        <div class="flex items-center justify-between text-[10px] font-black uppercase tracking-wider mb-1">
                          <span class="text-slate-400">Natężenie poświaty i teł w UI</span>
                          <span class="font-mono text-[var(--acc)]">{{ store.accentIntensity ?? 100 }}%</span>
                        </div>
                        <input
                          type="range"
                          min="40"
                          max="180"
                          step="5"
                          :value="store.accentIntensity ?? 100"
                          @input="onIntensitySliderInput($event.target.value, false)"
                          @change="onIntensitySliderInput($event.target.value, true)"
                          :style="{ background: intensitySliderBg }"
                          class="ps-color-slider w-full cursor-pointer"
                        />
                      </div>
                    </div>

                    <!-- Próbka Nowy / Poprzedni + Macierz HSB / RGB / HEX -->
                    <div
                      class="p-3 rounded-2xl border space-y-2.5"
                      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                    >
                      <div class="flex items-center gap-3">
                        <!-- Podwójna kostka Nowy / Poprzedni w stylu Photoshopa -->
                        <div
                          class="flex rounded-xl overflow-hidden border border-black/15 shadow-xs shrink-0"
                          style="width: 92px; height: 38px;"
                        >
                          <div
                            class="flex-1 flex items-center justify-center text-[8.5px] font-black uppercase tracking-wider text-white drop-shadow"
                            :style="{ backgroundColor: activeAccentHex }"
                            title="Aktualnie wybrany kolor"
                          >
                            Nowy
                          </div>
                          <button
                            type="button"
                            @click="restorePreviousColor"
                            class="flex-1 flex items-center justify-center text-[8.5px] font-black uppercase tracking-wider text-white/95 drop-shadow cursor-pointer hover:brightness-105 transition-all border-l border-black/15"
                            :style="{ backgroundColor: previousColorHex }"
                            :title="`Kliknij, aby wrócić do poprzedniego koloru (${previousColorHex.toUpperCase()})`"
                          >
                            Poprz.
                          </button>
                        </div>

                        <!-- Pole #HEX -->
                        <div
                          class="flex-1 h-[38px] px-3 rounded-xl border flex items-center justify-between gap-2"
                          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/90'"
                        >
                          <span class="text-[9px] font-black uppercase tracking-widest text-slate-400">HEX</span>
                          <input
                            type="text"
                            :value="String(store.mainColor || '#58b347').toUpperCase()"
                            @change="onManualHexInput($event.target.value)"
                            maxlength="7"
                            class="w-24 text-right font-mono text-xs font-black uppercase bg-transparent focus:outline-none"
                            :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          />
                        </div>
                      </div>

                      <!-- 6 pól numerycznych: H°, S%, B% oraz R, G, B -->
                      <div class="grid grid-cols-6 gap-1.5">
                        <div
                          v-for="hsbItem in [
                            { key: 'h', label: 'H°', max: 360, val: Math.round(pickerHsv.h) },
                            { key: 's', label: 'S%', max: 100, val: Math.round(pickerHsv.s) },
                            { key: 'v', label: 'B%', max: 100, val: Math.round(pickerHsv.v) }
                          ]"
                          :key="hsbItem.key"
                          class="px-1 py-1 rounded-xl border text-center"
                          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'"
                        >
                          <span class="block text-[8px] font-black uppercase text-slate-400 leading-none mb-0.5">{{ hsbItem.label }}</span>
                          <input
                            type="number"
                            min="0"
                            :max="hsbItem.max"
                            :value="hsbItem.val"
                            @change="onManualHsvChannel(hsbItem.key, $event.target.value)"
                            class="w-full text-center font-mono text-[11px] font-black bg-transparent focus:outline-none appearance-none"
                            :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          />
                        </div>

                        <div
                          v-for="rgbItem in [
                            { key: 'r', label: 'R' },
                            { key: 'g', label: 'G' },
                            { key: 'b', label: 'B' }
                          ]"
                          :key="rgbItem.key"
                          class="px-1 py-1 rounded-xl border text-center"
                          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'"
                        >
                          <span class="block text-[8px] font-black uppercase text-slate-400 leading-none mb-0.5">{{ rgbItem.label }}</span>
                          <input
                            type="number"
                            min="0"
                            max="255"
                            :value="pickerRgb[rgbItem.key]"
                            @change="onManualRgbChannel(rgbItem.key, $event.target.value)"
                            class="w-full text-center font-mono text-[11px] font-black bg-transparent focus:outline-none appearance-none"
                            :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                          />
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                <!-- Dolny pasek: Animacja akcentu + żywy podgląd elementów UI -->
                <div
                  class="pt-4 border-t grid grid-cols-1 sm:grid-cols-12 gap-4 items-center"
                  :class="isDark ? 'border-slate-800' : 'border-slate-200'"
                >
                  <div class="sm:col-span-6">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Animacja / Efekt Akcentu</label>
                    <select
                      v-model="store.colorEffect"
                      @change="save"
                      class="w-full h-10 px-3.5 rounded-xl border font-bold text-xs outline-none focus:border-[var(--acc)] cursor-pointer"
                      :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-700'"
                    >
                      <option value="none">Statyczny wybrany kolor</option>
                      <option value="pulse">Subtelne pulsowanie poświaty</option>
                      <option value="breathe">Łagodne oddychanie (Smooth)</option>
                      <option value="rgb">Płynna fala pełnego spektrum RGB</option>
                    </select>
                  </div>

                  <div class="sm:col-span-6 flex items-center sm:justify-end gap-2.5 flex-wrap pt-1 sm:pt-4">
                    <span class="px-3 py-2 rounded-xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] text-[10.5px] font-black uppercase tracking-wider">
                      Podświetlenie i ramka
                    </span>
                    <span
                      class="px-4 py-2 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider transition-all"
                      :style="{ boxShadow: `0 6px 18px var(--acc-glow)` }"
                    >
                      Przycisk główny
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <hr :class="isDark ? 'border-slate-800' : 'border-slate-200/80'" />

            <!-- ============================================================ -->
            <!-- SEKCJA: UKŁADY WSZYSTKICH MODUŁÓW (Z POPRAWIONYM V2 I V3)    -->
            <!-- ============================================================ -->
            <div class="space-y-6">
              <div>
                <h3 class="text-[11px] font-black uppercase tracking-widest text-slate-400">Wersje widoków modułów</h3>
                <p class="text-xs text-slate-400 font-medium mt-0.5">Wybierz preferowany układ pracy osobno dla każdego panelu systemu.</p>
              </div>

              <!-- 1. Centrum Zgłoszeń (Axon Connect — ZAMIENIONE OPISY 2 I 3 ZGODNIE Z FAKTYCZNYM DZIAŁANIEM!) -->
              <div>
                <label class="block text-sm font-bold mb-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  Moduł: Centrum Zgłoszeń (Axon Connect & EKOEN)
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.ticketsViewMode" value="v1" class="sr-only" @change="saveWithToast('Zapisano widok Centrum Zgłoszeń (Wersja 1)')" />
                    <div :class="getRadioCardClass(store.ticketsViewMode === 'v1')">
                      <div class="font-black text-sm" :class="store.ticketsViewMode === 'v1' ? 'text-[var(--acc)]' : ''">Wersja 1 (Aktualna)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Kompaktowa lista i kafelki KPI</div>
                    </div>
                  </label>

                  <!-- Wersja 2 = Arkusz (1 ekran) -->
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.ticketsViewMode" value="v2" class="sr-only" @change="saveWithToast('Zapisano widok Centrum Zgłoszeń (Wersja 2 — Arkusz)')" />
                    <div :class="getRadioCardClass(store.ticketsViewMode === 'v2')">
                      <div class="font-black text-sm" :class="store.ticketsViewMode === 'v2' ? 'text-[var(--acc)]' : ''">Wersja 2 (Arkusz)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Gęsta tabela z akcjami w wierszach (1 ekran)</div>
                    </div>
                  </label>

                  <!-- Wersja 3 = Detale (osobny ekran szczegółów) -->
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.ticketsViewMode" value="v3" class="sr-only" @change="saveWithToast('Zapisano widok Centrum Zgłoszeń (Wersja 3 — Detale)')" />
                    <div :class="getRadioCardClass(store.ticketsViewMode === 'v3')">
                      <div class="font-black text-sm" :class="store.ticketsViewMode === 'v3' ? 'text-[var(--acc)]' : ''">Wersja 3 (Detale)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Zwarta lista + osobny ekran szczegółów</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 2. Harmonogram Serwisowy -->
              <div>
                <label class="block text-sm font-bold mb-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  Moduł: Harmonogram Serwisowy
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label class="cursor-pointer">
                    <input type="radio" name="view_schedule" :checked="scheduleLayoutMode === 'standard'" @change="switchScheduleLayout('standard')" class="sr-only" />
                    <div :class="getRadioCardClass(scheduleLayoutMode === 'standard')">
                      <div class="font-black text-sm" :class="scheduleLayoutMode === 'standard' ? 'text-[var(--acc)]' : ''">Wersja 1 (Oś czasu)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Kalendarz Miesiąc / Tydzień / Dzień (od 06:00)</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" name="view_schedule" :checked="scheduleLayoutMode === 'matrix'" @change="switchScheduleLayout('matrix')" class="sr-only" />
                    <div :class="getRadioCardClass(scheduleLayoutMode === 'matrix')">
                      <div class="font-black text-sm" :class="scheduleLayoutMode === 'matrix' ? 'text-[var(--acc)]' : ''">Wersja 2 (Matryca)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Tabela: Technicy w wierszach × Dni w kolumnach</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 3. Magazyn i Flota -->
              <div>
                <label class="block text-sm font-bold mb-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  Moduł: Magazyn i Flota
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.warehouseViewMode" value="v1" class="sr-only" @change="saveWithToast('Zapisano widok Magazynu (Wersja 1)')" />
                    <div :class="getRadioCardClass(store.warehouseViewMode === 'v1' || !store.warehouseViewMode)">
                      <div class="font-black text-sm" :class="(store.warehouseViewMode === 'v1' || !store.warehouseViewMode) ? 'text-[var(--acc)]' : ''">Wersja 1 (Akordeony + Detale)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Kategorie ZG, auta serwisantów i boczny podgląd stanów</div>
                    </div>
                  </label>
                  <label class="cursor-pointer">
                    <input type="radio" v-model="store.warehouseViewMode" value="v2" class="sr-only" @change="saveWithToast('Zapisano widok Magazynu (Wersja 2)')" />
                    <div :class="getRadioCardClass(store.warehouseViewMode === 'v2')">
                      <div class="font-black text-sm" :class="store.warehouseViewMode === 'v2' ? 'text-[var(--acc)]' : ''">Wersja 2 (Tabela skonsolidowana)</div>
                      <div class="text-xs text-slate-400 mt-1 font-medium">Macierz ZG + wszystkie auta serwisantów jednocześnie</div>
                    </div>
                  </label>
                </div>
              </div>

              <!-- 4. Dashboard & Baza Stacji -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-sm font-bold mb-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">Domyślna zakładka Bazy Stacji</label>
                  <select
                    v-model="defaultStationsModule"
                    @change="saveDefaultStationsModule"
                    class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                  >
                    <option value="ekoenergetyka">Ekoenergetyka (Baza główna QP)</option>
                    <option value="ekoen">Ekoen (Huby + Satelity i umowy SLA)</option>
                  </select>
                </div>

                <div>
                  <label class="block text-sm font-bold mb-2" :class="isDark ? 'text-slate-200' : 'text-slate-700'">Pamięć otwartych akordeonów</label>
                  <select
                    v-model="extPrefs.rememberAccordions"
                    @change="saveExtPrefs"
                    class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                  >
                    <option :value="true">Zachowuj ostatnio otwarte sekcje i wersje</option>
                    <option :value="false">Zawsze zwijaj akordeony po odświeżeniu</option>
                  </select>
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 2: TRYB TERENOWY — MOBILE & TABLET (+ INTERAKTYWNY MOCKUP) -->
        <!-- ================================================================ -->
        <div v-else-if="activeTab === 'mobile'" class="p-5 sm:p-8 animate-fadeIn space-y-6">
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 class="text-base sm:text-lg font-black flex items-center gap-2.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                <svg class="w-5 h-5 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
                Polityka Mobile / Tablet & Dedykowany Tryb Terenowy
              </h2>
              <p class="text-xs text-slate-400 font-semibold mt-1 max-w-2xl">
                Blokada wysuwanego pulpitu Modern na ekranach dotykowych oraz konfiguracja i podgląd dedykowanych widoków terenowych dla serwisantów.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">

            <!-- LEWA KOLUMNA: REGUŁY BLOKADY I FUNKCJE TERENOWE (Z ZEBRĄ) -->
            <div class="xl:col-span-6 space-y-4">
              <div
                class="p-4 sm:p-5 rounded-2xl border space-y-3"
                :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
              >
                <div class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                  1. Zachowanie na telefonach i tabletach (&lt; 1024px)
                </div>

                <label
                  v-for="(pol, pIdx) in [
                    { id: 'BLOCK_MODERN', title: 'Zablokuj widok Modern (Bento) na mobile/tablecie', desc: 'Wyłącza boczny uchwyt Bento na ekranach dotykowych, chroniąc przed przypadkowym wysunięciem podczas przesuwania map i tabel.' },
                    { id: 'FIELD_DEDICATED', title: 'Zablokuj Modern + uruchamiaj Kokpit Terenowy (Wkrótce)', desc: 'Automatycznie przełącza telefony i tablety serwisantów w uproszczony interfejs zadaniowy widoczny na makiecie obok.' },
                    { id: 'UNLOCKED', title: 'Brak blokady (Swobodny wybór Klasyczny / Modern)', desc: 'Pozwala ręcznie testować oba tryby pulpitu niezależnie od rozdzielczości ekranu.' }
                  ]"
                  :key="pol.id"
                  class="block p-3.5 rounded-xl border cursor-pointer transition-all"
                  :class="extPrefs.mobilePolicy === pol.id
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                    : getZebraItemClass(pIdx)"
                >
                  <div class="flex items-start gap-3">
                    <input
                      type="radio"
                      :value="pol.id"
                      v-model="extPrefs.mobilePolicy"
                      @change="onMobilePolicyRadioChange"
                      class="mt-1 accent-[var(--acc)]"
                    />
                    <div>
                      <div class="text-xs font-black" :class="extPrefs.mobilePolicy === pol.id ? 'text-[var(--acc)]' : ''">{{ pol.title }}</div>
                      <div class="text-[11px] text-slate-400 font-medium mt-0.5 leading-relaxed">{{ pol.desc }}</div>
                    </div>
                  </div>
                </label>
              </div>

              <!-- Moduły dedykowanego widoku mobilnego -->
              <div
                class="rounded-2xl border overflow-hidden divide-y"
                :class="isDark ? 'border-slate-800 divide-slate-800' : 'border-slate-200 divide-slate-200'"
              >
                <div
                  class="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400"
                  :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-100'"
                >
                  2. Planowane moduły Kokpitu Terenowego (Konfiguracja funkcji)
                </div>

                <label
                  v-for="(feat, fIdx) in mobileFeatureToggles"
                  :key="feat.key"
                  class="px-4 py-3 flex items-center justify-between gap-3 cursor-pointer transition-colors hover:bg-[var(--acc-soft)]"
                  :class="getZebraRowBg(fIdx)"
                >
                  <div class="min-w-0">
                    <div class="text-xs font-extrabold flex items-center gap-2">
                      <span>{{ feat.title }}</span>
                      <span v-if="feat.tag" class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                        {{ feat.tag }}
                      </span>
                    </div>
                    <div class="text-[10.5px] text-slate-400 mt-0.5 leading-snug">{{ feat.desc }}</div>
                  </div>
                  <input
                    type="checkbox"
                    v-model="extPrefs.mobileFeatures[feat.key]"
                    @change="saveExtPrefs"
                    class="w-4 h-4 rounded accent-[var(--acc)] shrink-0"
                  />
                </label>
              </div>
            </div>

            <!-- PRAWA KOLUMNA: INTERAKTYWNY MOCKUP TELEFONU I TABLETU SERWISANTA -->
            <div class="xl:col-span-6 flex flex-col items-center">
              <div class="w-full flex items-center justify-between gap-2 mb-3 flex-wrap">
                <span class="text-[10.5px] font-black uppercase tracking-widest text-slate-400">
                  Interaktywna makieta widoku docelowego:
                </span>
                <div
                  class="flex p-1 rounded-xl border"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
                >
                  <button
                    type="button"
                    @click="mockupDevice = 'phone'"
                    class="px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
                    :class="mockupDevice === 'phone' ? 'bg-[var(--acc)] text-white' : 'text-slate-400 hover:text-slate-200'"
                  >
                    📱 Smartfon
                  </button>
                  <button
                    type="button"
                    @click="mockupDevice = 'tablet'"
                    class="px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
                    :class="mockupDevice === 'tablet' ? 'bg-[var(--acc)] text-white' : 'text-slate-400 hover:text-slate-200'"
                  >
                    📟 Tablet (Auto)
                  </button>
                </div>
              </div>

              <!-- OBUDOWA URZĄDZENIA (SYMULATOR UI) -->
              <div
                class="border-[6px] rounded-[34px] shadow-2xl overflow-hidden transition-all duration-300 flex flex-col"
                :class="[
                  isDark ? 'border-slate-800 bg-[#0b1120]' : 'border-slate-900 bg-slate-50',
                  mockupDevice === 'phone' ? 'w-full max-w-[360px] min-h-[540px]' : 'w-full min-h-[470px]'
                ]"
              >
                <!-- Górny pasek statusu telefonu/tabletu -->
                <div class="px-4 py-2.5 bg-slate-950 text-white flex items-center justify-between text-[10px] font-mono font-bold">
                  <span>09:42 • EKOEN FIELD</span>
                  <div class="flex items-center gap-2">
                    <span class="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-[8.5px] font-black">
                      {{ mockupTab === 'offline' ? 'OFFLINE BUFOR (3)' : 'GPS + LTE OK' }}
                    </span>
                  </div>
                </div>

                <!-- Wnętrze ekranu (Split-View na Tablecie lub pojedynczy ekran na Smartfonie) -->
                <div class="flex-1 p-3.5 flex flex-col gap-3" :class="mockupDevice === 'tablet' ? 'sm:grid sm:grid-cols-12 sm:gap-3.5' : ''">

                  <!-- Kolumna boczna widoczna od razu w trybie Tabletu -->
                  <div
                    v-if="mockupDevice === 'tablet'"
                    class="sm:col-span-5 rounded-2xl border p-3 flex flex-col justify-between gap-2"
                    :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                  >
                    <div class="space-y-2">
                      <div class="text-[9.5px] font-black uppercase tracking-widest text-[var(--acc)]">Trasa dnia (3 przystanki)</div>
                      <div
                        v-for="(st, sIdx) in [
                          { nr: 1, qp: 'QP-20536', city: 'Wrocław, Legnicka', time: '09:30–11:30', active: true },
                          { nr: 2, qp: 'QP-19827', city: 'Bielany Wr. • HUB', time: '12:15–14:15', active: false },
                          { nr: 3, qp: 'QP-24512', city: 'Opole, Oleska', time: '15:30–17:00', active: false }
                        ]"
                        :key="st.nr"
                        class="p-2 rounded-xl border text-[10.5px]"
                        :class="st.active
                          ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                          : (isDark ? (sIdx % 2 === 0 ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-800 border-slate-700') : 'bg-slate-50 border-slate-200')"
                      >
                        <div class="flex justify-between font-mono font-black">
                          <span :class="st.active ? 'text-[var(--acc)]' : ''">{{ st.nr }}. {{ st.qp }}</span>
                          <span class="text-[9.5px] text-slate-400">{{ st.time }}</span>
                        </div>
                        <div class="text-[10px] text-slate-400 truncate mt-0.5">{{ st.city }}</div>
                      </div>
                    </div>

                    <div class="p-2 rounded-xl bg-slate-950 text-white text-[10px] font-bold flex items-center justify-between">
                      <span>Pozostało dziś: 148 km</span>
                      <span class="text-[var(--acc)] font-black">Nawiguj ↗</span>
                    </div>
                  </div>

                  <!-- Główny ekran zadaniowy makiety -->
                  <div :class="mockupDevice === 'tablet' ? 'sm:col-span-7' : 'flex-1'" class="flex flex-col justify-between gap-2.5">

                    <!-- EKRAN A: MÓJ DZIEŃ / AKTYWNA WIZYTA -->
                    <div v-if="mockupTab === 'day'" class="space-y-2.5 animate-fadeIn">
                      <div class="p-3.5 rounded-2xl border border-[var(--acc)] bg-[var(--acc-soft)] space-y-2">
                        <div class="flex items-center justify-between">
                          <span class="px-2 py-0.5 rounded bg-[var(--acc)] text-white font-mono font-black text-[10px]">TERAZ • #6155</span>
                          <span class="px-2 py-0.5 rounded bg-red-500/15 text-red-500 border border-red-500/30 font-mono font-black text-[9.5px]">SLA: 6h</span>
                        </div>
                        <div class="font-mono font-black text-sm" :class="isDark ? 'text-white' : 'text-slate-900'">
                          QP-20536 • Axon Easy 180
                        </div>
                        <div class="text-[11px] font-semibold text-slate-400">
                          📍 Wrocław, ul. Legnicka 58 • Orlen Charge
                        </div>
                        <div class="grid grid-cols-2 gap-1.5 pt-1">
                          <button type="button" @click="mockCheckIn = !mockCheckIn" class="h-10 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer shadow-xs">
                            {{ mockCheckIn ? '⏹ Zakończ (01:14)' : '▶ Start pracy (GPS)' }}
                          </button>
                          <button type="button" @click="showToast('Symulacja: Otwieranie nawigacji Google Maps')" class="h-10 rounded-xl border font-black text-[10.5px] uppercase cursor-pointer" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-300 text-slate-800'">
                            📍 Nawiguj
                          </button>
                        </div>
                      </div>

                      <div
                        class="p-3 rounded-2xl border space-y-1.5 text-[11px]"
                        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                      >
                        <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Objaw ze zgłoszenia:</div>
                        <p class="font-semibold leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          Błąd izolacji złącza CCS2 #1 po starcie sesji powyżej 120 kW. Sprawdzić wtyczkę i stycznik DC.
                        </p>
                      </div>
                    </div>

                    <!-- EKRAN B: AUTO-MAGAZYN 1-TAP -->
                    <div v-else-if="mockupTab === 'parts'" class="space-y-2.5 animate-fadeIn">
                      <button
                        type="button"
                        @click="showToast('Symulacja: Uruchomiono kamerę skanera kodów SKU / QR')"
                        class="w-full h-10 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                      >
                        <span>📷 Skanuj kod QR / SKU części z auta</span>
                      </button>

                      <div class="rounded-2xl border divide-y overflow-hidden" :class="isDark ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-200'">
                        <div
                          v-for="(mp, idx) in mockVanParts"
                          :key="mp.sku"
                          class="p-2.5 flex items-center justify-between gap-2 text-[11px]"
                          :class="getZebraRowBg(idx)"
                        >
                          <div class="min-w-0">
                            <div class="font-mono font-black text-[10px] text-[var(--acc)]">{{ mp.sku }}</div>
                            <div class="font-bold truncate">{{ mp.name }}</div>
                          </div>
                          <div class="flex items-center gap-1.5 shrink-0">
                            <span class="px-2 py-0.5 rounded border font-mono font-black text-xs" :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'">
                              {{ mp.qty }} szt.
                            </span>
                            <button
                              type="button"
                              :disabled="mp.qty <= 0"
                              @click="mp.qty = Math.max(0, mp.qty - 1); showToast(`Przypisano ${mp.sku} do zlecenia #6155`)"
                              class="h-8 px-2.5 rounded-lg bg-[var(--acc)] disabled:opacity-40 text-white text-[9.5px] font-black uppercase cursor-pointer"
                            >
                              Zużyj -1
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>

                    <!-- EKRAN C: SZYBKI PROTOKÓŁ & PODPIS KLIENTA -->
                    <div v-else-if="mockupTab === 'report'" class="space-y-2.5 animate-fadeIn">
                      <div class="p-3 rounded-2xl border space-y-2" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">
                        <div class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)]">Checklista pomiarowa 5.1 (Dotykowa)</div>
                        <label v-for="chk in ['Oględziny przewodów CCS2 i blokady', 'Pomiar rezystancji izolacji Riso > 50 MΩ', 'Próbne ładowanie testowe EV']" :key="chk" class="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                          <input type="checkbox" checked class="accent-[var(--acc)] w-4 h-4 rounded" />
                          <span>{{ chk }}</span>
                        </label>
                      </div>

                      <div
                        @click="mockSigned = !mockSigned"
                        class="p-3 rounded-2xl border-2 border-dashed text-center cursor-pointer transition-colors"
                        :class="mockSigned
                          ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                          : (isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-white')"
                      >
                        <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400 mb-1">Podpis odbiorcy na ekranie</div>
                        <div v-if="mockSigned" class="font-serif italic text-lg text-[var(--acc)] py-1 select-none">Jan Kowalski ✓</div>
                        <div v-else class="text-[11px] font-bold text-slate-400 py-2">Kliknij, aby zasymulować podpis rysikiem / palcem</div>
                      </div>
                    </div>

                    <!-- EKRAN D: KOLEJKA OFFLINE -->
                    <div v-else class="space-y-2.5 animate-fadeIn">
                      <div class="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 space-y-1.5">
                        <div class="text-[10.5px] font-black uppercase text-amber-500">Brak zasięgu w garażu podziemnym</div>
                        <p class="text-[11px] font-semibold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          Wszystkie operacje zapisują się w pamięci telefonu (`0 ms`) i wyślą się automatycznie po odzyskaniu sieci LTE.
                        </p>
                      </div>
                      <div class="rounded-2xl border p-3 space-y-1.5 text-[10.5px] font-mono" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">
                        <div class="flex justify-between"><span>1. Zużycie SKU-CCS-250A x1</span><span class="text-amber-500 font-bold">W kolejce</span></div>
                        <div class="flex justify-between"><span>2. Zdjęcia tabliczki QP (3x)</span><span class="text-amber-500 font-bold">W kolejce</span></div>
                        <div class="flex justify-between"><span>3. Wstępne rozliczenie 2.5 RBH</span><span class="text-amber-500 font-bold">W kolejce</span></div>
                      </div>
                    </div>

                    <!-- Dolny pasek nawigacji mobilnej pod kciuk (Bottom Bar) -->
                    <div
                      class="grid grid-cols-4 gap-1 p-1.5 rounded-2xl border mt-auto"
                      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-xs'"
                    >
                      <button
                        v-for="mNav in [
                          { id: 'day', label: 'Wizyta', ico: '⚡' },
                          { id: 'parts', label: 'Auto SKU', ico: '📦' },
                          { id: 'report', label: 'Protokół', ico: '✍️' },
                          { id: 'offline', label: 'Offline', ico: '📡' }
                        ]"
                        :key="mNav.id"
                        type="button"
                        @click="mockupTab = mNav.id"
                        class="py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-black transition-all cursor-pointer"
                        :class="mockupTab === mNav.id ? 'bg-[var(--acc)] text-white' : 'text-slate-400 hover:text-slate-200'"
                      >
                        <span class="text-xs leading-none">{{ mNav.ico }}</span>
                        <span>{{ mNav.label }}</span>
                      </button>
                    </div>

                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 3: NAWIGACJA I DOMYŚLNE PARAMETRY OPERACYJNE            -->
        <!-- ================================================================ -->
        <div v-else-if="activeTab === 'navigation'" class="p-5 sm:p-8 animate-fadeIn space-y-6">
          <h2 class="text-base sm:text-lg font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
            Nawigacja i Domyślne Parametry Operacyjne
          </h2>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-5 max-w-4xl">
            <!-- Karta 1: Ekran startowy i Live Sync -->
            <div
              class="p-5 rounded-2xl border space-y-4"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                Start systemu i odświeżanie
              </div>

              <div>
                <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                  Domyślny moduł otwierany po zalogowaniu:
                </label>
                <select
                  v-model="store.defaultPage"
                  @change="saveWithToast('Zapisano domyślny moduł startowy')"
                  class="w-full h-10 px-3.5 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                  :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                >
                  <option value="map">Mapa systemu i terytoria</option>
                  <option value="tickets">Centrum Zgłoszeń (Axon + EKOEN)</option>
                  <option value="schedule">Harmonogram serwisowy</option>
                  <option value="stations">Baza stacji ładowania i Hubów</option>
                  <option value="storage">Magazyn części i flota</option>
                  <option value="offers">Oferty i Wyceny (CPQ)</option>
                  <option value="billings">Rozliczenia i Biling</option>
                  <option value="clients">Baza klientów</option>
                  <option value="technicians">Kadry i Serwisanci</option>
                  <option value="analytics">Analityka i Raporty (BI)</option>
                  <option value="dashboard">Pulpit Bento (tylko Desktop Modern)</option>
                </select>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    Cichy Live Sync w tle:
                  </label>
                  <select
                    v-model.number="extPrefs.syncIntervalSec"
                    @change="saveExtPrefs"
                    class="w-full h-10 px-3 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                  >
                    <option :value="30">Co 30 sekund</option>
                    <option :value="60">Co 60 sekund (Zalecane)</option>
                    <option :value="180">Co 3 minuty</option>
                    <option :value="0">Tylko ręcznie</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    Próg niskiego stanu ZG:
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    v-model.number="storageLowStockThreshold"
                    @change="saveStorageThreshold"
                    class="w-full h-10 px-3.5 rounded-xl border font-mono font-black text-xs focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                  />
                </div>
              </div>

              <label class="flex items-center justify-between pt-2 border-t text-xs font-bold cursor-pointer" :class="isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-700'">
                <span>Pokazuj weekendy (Sob–Nd) w Matrycy Harmonogramu</span>
                <input type="checkbox" v-model="scheduleShowWeekends" @change="saveScheduleWeekendPref" class="w-4 h-4 rounded accent-[var(--acc)]" />
              </label>
            </div>

            <!-- Karta 2: Domyślne parametry Planera Tras Google i Ofert CPQ -->
            <div
              class="p-5 rounded-2xl border space-y-4"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                Planer Tras Logistycznych & Oferty CPQ
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    Czas serwisu / stacja:
                  </label>
                  <select
                    v-model.number="logisticsPrefs.service_hours"
                    @change="saveLogisticsDefaults"
                    class="w-full h-10 px-3 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                  >
                    <option :value="1">1.0 h</option>
                    <option :value="1.5">1.5 h</option>
                    <option :value="2">2.0 h (Standard)</option>
                    <option :value="3">3.0 h</option>
                    <option :value="4">4.0 h</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    Limit godzin dnia w trasie:
                  </label>
                  <select
                    v-model.number="logisticsPrefs.max_daily_hours"
                    @change="saveLogisticsDefaults"
                    class="w-full h-10 px-3 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                  >
                    <option :value="8">8 h</option>
                    <option :value="9">9 h</option>
                    <option :value="10">10 h (Zalecane)</option>
                    <option :value="11">11 h</option>
                    <option :value="12">12 h</option>
                  </select>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    Polityka noclegowa AI:
                  </label>
                  <select
                    v-model="logisticsPrefs.accommodation_policy"
                    @change="saveLogisticsDefaults"
                    class="w-full h-10 px-3 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                  >
                    <option value="SMART_HOTEL">Smart Hotel w trasie</option>
                    <option value="HOME_ONLY">Codzienny powrót do bazy</option>
                  </select>
                </div>

                <div>
                  <label class="block text-xs font-bold mb-1.5" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                    Domyślna ważność ofert:
                  </label>
                  <select
                    v-model="extPrefs.defaultOfferValidity"
                    @change="saveExtPrefs"
                    class="w-full h-10 px-3 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                  >
                    <option value="7 dni">7 dni</option>
                    <option value="14 dni">14 dni (Standard)</option>
                    <option value="30 dni">30 dni</option>
                  </select>
                </div>
              </div>

              <label class="flex items-center justify-between pt-2 border-t text-xs font-bold cursor-pointer" :class="isDark ? 'border-slate-800 text-slate-200' : 'border-slate-200 text-slate-700'">
                <span>Wliczaj powrót do bazy na końcu trasy dnia</span>
                <input type="checkbox" v-model="logisticsPrefs.include_return" @change="saveLogisticsDefaults" class="w-4 h-4 rounded accent-[var(--acc)]" />
              </label>
            </div>

            <!-- Karta 3: Bindowanie skrótów klawiszowych Alt+1 .. Alt+9 -->
            <div
              class="lg:col-span-2 p-5 rounded-2xl border space-y-4"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                    Skróty klawiszowe szybkiego filtra technika (Alt+1 – Alt+9)
                  </div>
                  <p class="text-xs text-slate-400 font-medium mt-0.5">
                    Przypisz wybranych serwisantów pod lewy <strong>Alt + cyfra</strong>. Wciśnięcie <strong>Alt+0</strong> (lub ponowne użycie skrótu) resetuje filtr.
                  </p>
                </div>

                <button
                  v-if="Object.keys(store.techShortcutMap || {}).length > 0"
                  type="button"
                  @click="resetTechShortcutsToAuto"
                  class="h-8 px-3 rounded-xl border text-[11px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                >
                  ↺ Przywróć automatyczne
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div
                  v-for="slotNum in [1, 2, 3, 4, 5, 6, 7, 8, 9]"
                  :key="slotNum"
                  class="p-2.5 rounded-xl border flex items-center gap-2.5"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                >
                  <span
                    class="px-2 py-1 rounded-lg font-mono text-[10.5px] font-black border shrink-0"
                    :class="(store.techShortcutMap?.[String(slotNum)] && store.techShortcutMap?.[String(slotNum)] !== 'AUTO' && store.techShortcutMap?.[String(slotNum)] !== 'NONE')
                      ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
                      : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600')"
                  >
                    Alt+{{ slotNum }}
                  </span>

                  <select
                    :value="store.techShortcutMap?.[String(slotNum)] || 'AUTO'"
                    @change="onTechShortcutSlotChange(slotNum, $event.target.value)"
                    class="flex-1 min-w-0 h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                  >
                    <option value="AUTO">Automatycznie (wg Kadr / A–Z)</option>
                    <option value="NONE">— Pusty slot (Wyłączony) —</option>
                    <option v-for="tName in availableActiveTechNames" :key="tName" :value="tName">
                      {{ tName }}
                    </option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 4: POWIADOMIENIA I ALERTY (SPÓJNA LISTA ZEBRA)          -->
        <!-- ================================================================ -->
        <div v-else-if="activeTab === 'notifications'" class="p-5 sm:p-8 animate-fadeIn space-y-6">
          <div class="flex items-center justify-between gap-3 flex-wrap max-w-3xl">
            <h2 class="text-base sm:text-lg font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              Powiadomienia, Dźwięki i Alerty Operacyjne
            </h2>

            <button
              v-if="browserNotifPermission !== 'granted'"
              type="button"
              @click="requestBrowserNotifications"
              class="px-3.5 py-2 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer hover:brightness-95"
            >
              Włącz Push Przeglądarki
            </button>
          </div>

          <div
            class="max-w-3xl rounded-2xl border overflow-hidden divide-y"
            :class="isDark ? 'border-slate-800 divide-slate-800' : 'border-slate-200 divide-slate-200'"
          >
            <!-- 1. Główny przełącznik dźwięku -->
            <label
              class="flex items-center justify-between p-4 cursor-pointer transition-colors hover:bg-[var(--acc-soft)]"
              :class="getZebraRowBg(0)"
            >
              <div class="pr-4">
                <div class="font-extrabold text-sm">Sygnały dźwiękowe powiadomień i czatu</div>
                <div class="text-xs text-slate-400 mt-0.5">Odtwarzaj sygnał audio przy nowych wiadomościach czatu oraz zdarzeniach z Axon Connect i EKOEN.</div>
              </div>
              <input type="checkbox" v-model="store.soundEnabled" @change="saveWithToast('Zaktualizowano ustawienia dźwięku')" class="w-5 h-5 rounded accent-[var(--acc)] shrink-0" />
            </label>

            <!-- 2. Wybór brzmienia i głośności wkomponowany w tabelę -->
            <div
              class="p-4 space-y-3 transition-opacity"
              :class="[
                getZebraRowBg(1),
                store.soundEnabled === false ? 'opacity-50 pointer-events-none' : ''
              ]"
            >
              <div class="flex items-center justify-between gap-3 flex-wrap">
                <div class="min-w-0">
                  <div class="font-extrabold text-sm">Brzmienie i głośność sygnału</div>
                  <div class="text-xs text-slate-400 mt-0.5 truncate">{{ activeSoundPresetMeta.desc }}</div>
                </div>

                <button
                  type="button"
                  @click="testNotificationSound"
                  class="h-8 px-3 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer shrink-0"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  <svg class="w-3.5 h-3.5 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                  <span>Odsłuchaj</span>
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div class="sm:col-span-7">
                  <select
                    :value="store.soundPreset || 'ekoen_chime'"
                    @change="selectSoundPreset($event.target.value)"
                    class="w-full h-10 px-3.5 rounded-xl border font-bold text-xs focus:outline-none focus:border-[var(--acc)] cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-white text-slate-800'"
                  >
                    <option v-for="snd in NOTIFICATION_SOUND_PRESETS" :key="snd.id" :value="snd.id">
                      {{ snd.name }} — {{ snd.tag }}
                    </option>
                  </select>
                </div>

                <div
                  class="sm:col-span-5 h-10 px-3.5 rounded-xl border flex items-center gap-2.5"
                  :class="isDark ? 'border-slate-700 bg-[#0b1120]' : 'border-slate-200 bg-white'"
                >
                  <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    step="5"
                    v-model.number="store.soundVolume"
                    @change="save(); store.playNotificationSound()"
                    :style="{ background: volumeSliderTrackBg }"
                    class="settings-range flex-1 cursor-pointer"
                  />
                  <span class="text-xs font-mono font-black text-[var(--acc)] w-9 text-right shrink-0">
                    {{ store.soundVolume ?? 80 }}%
                  </span>
                </div>
              </div>
            </div>

            <!-- 3. Pozostałe reguły alertów operacyjnych -->
            <label
              v-for="(rule, rIdx) in notificationRulesList"
              :key="rule.key"
              class="flex items-center justify-between p-4 cursor-pointer transition-colors hover:bg-[var(--acc-soft)]"
              :class="getZebraRowBg(rIdx + 2)"
            >
              <div class="pr-4">
                <div class="font-extrabold text-sm">{{ rule.title }}</div>
                <div class="text-xs text-slate-400 mt-0.5">{{ rule.desc }}</div>
              </div>
              <input
                type="checkbox"
                v-model="extPrefs.alerts[rule.key]"
                @change="saveExtPrefs"
                class="w-5 h-5 rounded accent-[var(--acc)] shrink-0"
              />
            </label>
          </div>
        </div>

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 5: BEZPIECZEŃSTWO, SESJA I PAMIĘĆ CACHE 0 MS            -->
        <!-- ================================================================ -->
        <div v-else-if="activeTab === 'account'" class="p-5 sm:p-8 animate-fadeIn space-y-6">
          <h2 class="text-base sm:text-lg font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
            Konto, Bezpieczeństwo i Diagnostyka Cache (0 ms)
          </h2>

          <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl items-start">

            <!-- Zmiana hasła -->
            <form
              @submit.prevent="handlePasswordChange"
              class="p-6 rounded-2xl border space-y-4"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="flex items-center justify-between">
                <h3 class="font-black uppercase tracking-widest text-[11px] text-[var(--acc)]">Zmiana hasła dostępowego</h3>
                <span class="text-[10.5px] font-mono text-slate-400 truncate max-w-[180px]">{{ authStore.user?.email || '' }}</span>
              </div>

              <div class="space-y-3">
                <input
                  v-model="pwdForm.current"
                  :type="showPwd ? 'text' : 'password'"
                  required
                  placeholder="Obecne hasło"
                  class="w-full h-10 px-4 rounded-xl border text-xs font-bold focus:border-[var(--acc)] outline-none"
                  :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                />
                <input
                  v-model="pwdForm.next"
                  :type="showPwd ? 'text' : 'password'"
                  required
                  minlength="4"
                  placeholder="Nowe hasło"
                  class="w-full h-10 px-4 rounded-xl border text-xs font-bold focus:border-[var(--acc)] outline-none"
                  :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                />
                <input
                  v-model="pwdForm.confirm"
                  :type="showPwd ? 'text' : 'password'"
                  required
                  placeholder="Powtórz nowe hasło"
                  class="w-full h-10 px-4 rounded-xl border text-xs font-bold focus:border-[var(--acc)] outline-none"
                  :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-300 bg-white text-slate-800'"
                />

                <label class="flex items-center gap-2 text-[11px] font-bold text-slate-400 cursor-pointer select-none">
                  <input type="checkbox" v-model="showPwd" class="accent-[var(--acc)]" />
                  <span>Pokaż wpisywane znaki</span>
                </label>

                <button
                  type="submit"
                  :disabled="isChangingPwd"
                  class="w-full bg-[var(--acc)] hover:brightness-95 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl transition-all cursor-pointer disabled:opacity-50 shadow-sm"
                >
                  {{ isChangingPwd ? 'Weryfikacja i zapis...' : 'Zmień hasło' }}
                </button>
              </div>
            </form>

            <!-- Zarządzanie chmurą ustawień i lokalnym Cache 0 ms -->
            <div
              class="p-6 rounded-2xl border space-y-4"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <h3 class="font-black uppercase tracking-widest text-[11px] text-[var(--acc)] shrink-0">Pamięć podręczna i Chmura UI</h3>
                <span
                  class="font-mono text-[11px] font-black px-2.5 py-0.5 rounded-lg border whitespace-nowrap"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  {{ cacheSizeKb }}
                </span>
              </div>

              <p class="text-xs text-slate-400 leading-relaxed">
                Lokalne migawki (<code class="font-mono">CACHE_*</code>) pozwalają otwierać tabele i mapy w <strong>0 ms</strong> przed odpowiedzią z Google Sheets.
              </p>

              <div class="space-y-2 pt-1">
                <button
                  type="button"
                  @click="forceCloudPull"
                  class="w-full py-2.5 px-4 rounded-xl border text-xs font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer text-left flex items-center justify-between"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  <span>Pobierz zapisany profil ustawień z chmury</span>
                  <span>↻</span>
                </button>

                <button
                  type="button"
                  @click="clearDataSnapshotsOnly"
                  class="w-full py-2.5 px-4 rounded-xl border text-xs font-extrabold hover:border-amber-500 hover:text-amber-500 transition-colors cursor-pointer text-left flex items-center justify-between"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  <span>Wyczyść bufory danych (Zachowaj układ kolumn i sesję)</span>
                  <span>⚡</span>
                </button>

                <button
                  type="button"
                  @click="confirmResetUiLayouts"
                  class="w-full py-2.5 px-4 rounded-xl border text-xs font-extrabold hover:border-rose-500 hover:text-rose-500 transition-colors cursor-pointer text-left flex items-center justify-between"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                >
                  <span>Resetuj szerokości kolumn i zakładki KPI do domyślnych</span>
                  <span>✕</span>
                </button>
              </div>
            </div>

          </div>
        </div>

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 6: ARCHIWUM / KOSZ SYSTEMOWY (WYŁĄCZNIE DLA DEV L0)     -->
        <!-- ================================================================ -->
        <div v-else-if="activeTab === 'trash' && authStore.isDev" class="p-5 sm:p-8 animate-fadeIn space-y-5">
          <!-- Nagłówek i akcje globalne Kosza -->
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 class="text-base sm:text-lg font-black flex items-center gap-2.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                <svg class="w-5 h-5 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                Archiwum Usuniętych Elementów (sys_trash)
              </h2>
              <p class="text-xs text-slate-400 font-semibold mt-1">
                Każdy usunięty w aplikacji rekord trafia najpierw tutaj. Możesz kliknąć pozycję, aby podejrzeć komplet jej pól, przywrócić ją 1-klikiem lub usunąć bezpowrotnie.
              </p>
            </div>

            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                :disabled="isTrashLoading || isTrashMutating"
                @click="fetchTrashItems(false)"
                class="h-9 px-3.5 rounded-xl border text-xs font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                <span>↻ Odśwież</span>
              </button>

              <button
                v-if="trashItems.length > 0"
                type="button"
                :disabled="isTrashMutating"
                @click="confirmPurgeTrashSelection(['ALL'], `Opróżnić bezpowrotnie całe Archiwum / Kosz (${trashItems.length} poz.)? Tej operacji nie można cofnąć.`)"
                class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300 hover:bg-rose-500/25' : 'bg-rose-50 border-rose-200 text-rose-600 hover:bg-rose-100'"
              >
                Opróżnij kosz ({{ trashItems.length }})
              </button>
            </div>
          </div>

          <!-- Pasek wyszukiwania i filtrowania po module -->
          <div
            class="p-3.5 rounded-2xl border flex flex-wrap items-center gap-2.5"
            :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200/90'"
          >
            <div class="flex-1 min-w-[220px] relative">
              <input
                v-model="trashSearchQuery"
                type="text"
                placeholder="Szukaj po ID, nazwie, kliencie, QP, osobie usuwającej lub dacie..."
                class="w-full h-9 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              />
              <button
                v-if="trashSearchQuery"
                type="button"
                @click="trashSearchQuery = ''"
                class="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-400 hover:text-rose-500 cursor-pointer"
              >✕</button>
            </div>

            <select
              v-model="trashModuleFilter"
              class="h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
            >
              <option v-for="mOpt in trashModuleOptions" :key="mOpt.id" :value="mOpt.id">
                {{ mOpt.label }} ({{ mOpt.count }})
              </option>
            </select>

            <span
              class="h-9 px-3 rounded-xl border text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-500'"
            >
              Widoczne: <strong class="text-[var(--acc)] font-mono">{{ filteredTrashItems.length }}</strong>
            </span>
          </div>

          <!-- Pasek akcji masowych (po zaznaczeniu checkboxów) -->
          <div
            v-if="selectedTrashIds.length > 0"
            class="px-4 py-2.5 rounded-2xl border border-[var(--acc-border)] bg-[var(--acc-soft)] flex items-center justify-between gap-3 flex-wrap animate-fadeIn"
          >
            <div class="flex items-center gap-2.5 text-xs font-black">
              <span class="px-2 py-0.5 rounded-md bg-[var(--acc)] text-white font-mono">{{ selectedTrashIds.length }}</span>
              <span :class="isDark ? 'text-slate-100' : 'text-slate-800'">Zaznaczone pozycje w archiwum</span>
              <button
                type="button"
                @click="selectedTrashIds = []"
                class="text-[10.5px] font-extrabold uppercase text-slate-400 hover:text-slate-200 underline cursor-pointer ml-1"
              >
                Odznacz
              </button>
            </div>

            <div class="flex items-center gap-2 ml-auto">
              <button
                type="button"
                :disabled="isTrashMutating"
                @click="restoreTrashSelection(selectedTrashIds)"
                class="px-3.5 py-1.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 shadow-xs"
              >
                ↺ Przywróć zaznaczone ({{ selectedTrashIds.length }})
              </button>
              <button
                type="button"
                :disabled="isTrashMutating"
                @click="confirmPurgeTrashSelection(selectedTrashIds)"
                class="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 shadow-xs"
              >
                Usuń trwale ({{ selectedTrashIds.length }})
              </button>
            </div>
          </div>

          <!-- Tabela Archiwum / Kosza -->
          <div
            class="rounded-2xl border overflow-hidden"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/40' : 'border-slate-200 bg-white'"
          >
            <div v-if="isTrashLoading && trashItems.length === 0" class="py-16 text-center text-xs font-bold text-slate-400 animate-pulse">
              Pobieranie historii usuniętych rekordów z sys_trash...
            </div>

            <div v-else-if="filteredTrashItems.length === 0" class="py-16 text-center space-y-1">
              <div class="text-sm font-black" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                {{ trashItems.length === 0 ? 'Archiwum usuniętych wpisów jest puste' : 'Brak wpisów pasujących do filtra' }}
              </div>
              <div class="text-xs text-slate-400 font-medium">
                {{ trashItems.length === 0 ? 'Usunięte zlecenia, oferty, rozliczenia czy wizyty pojawią się w tym miejscu.' : 'Zmień frazę wyszukiwania lub wybierz „Wszystkie moduły”.' }}
              </div>
            </div>

            <div v-else class="overflow-x-auto custom-scrollbar">
              <table class="w-full text-left border-collapse text-xs">
                <thead
                  class="border-b text-[10px] font-black uppercase tracking-widest"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
                >
                  <tr>
                    <th class="py-3 px-3.5 w-10 text-center">
                      <input
                        type="checkbox"
                        :checked="isAllVisibleTrashSelected"
                        @change="toggleSelectAllVisibleTrash"
                        class="w-4 h-4 rounded accent-[var(--acc)] cursor-pointer"
                        title="Zaznacz / odznacz wszystkie widoczne"
                      />
                    </th>
                    <th class="py-3 px-3 w-40 whitespace-nowrap">Data usunięcia</th>
                    <th class="py-3 px-3 w-44">Usunął(ęła)</th>
                    <th class="py-3 px-3 w-36">Moduł</th>
                    <th class="py-3 px-3">Usunięty wpis (kliknij, aby podejrzeć pola)</th>
                    <th class="py-3 px-3.5 w-44 text-right">Akcje</th>
                  </tr>
                </thead>

                <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                  <template v-for="(item, tIdx) in filteredTrashItems" :key="item.id">
                    <tr
                      @click="toggleExpandTrashPreview(item.id)"
                      class="transition-colors cursor-pointer hover:bg-[var(--acc-soft)] align-middle"
                      :class="[
                        selectedTrashIds.includes(item.id) ? 'bg-[var(--acc-soft)]' : getZebraRowBg(tIdx)
                      ]"
                    >
                      <td class="py-3 px-3.5 text-center" @click.stop>
                        <input
                          type="checkbox"
                          :checked="selectedTrashIds.includes(item.id)"
                          @change="toggleSelectTrashOne(item.id)"
                          class="w-4 h-4 rounded accent-[var(--acc)] cursor-pointer"
                        />
                      </td>

                      <td class="py-3 px-3 font-mono font-bold whitespace-nowrap text-[11px]" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        {{ formatTrashDate(item.deleted_at) }}
                      </td>

                      <td class="py-3 px-3">
                        <div class="font-extrabold truncate max-w-[170px]" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                          {{ formatTrashActor(item.deleted_by) }}
                        </div>
                        <div
                          v-if="item.deleted_by && item.deleted_by.includes('@')"
                          class="text-[10px] font-mono text-slate-400 truncate max-w-[170px]"
                        >
                          {{ item.deleted_by }}
                        </div>
                      </td>

                      <td class="py-3 px-3 whitespace-nowrap">
                        <span
                          class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider inline-block"
                          :class="getTrashModuleBadgeClass(item.source_table)"
                        >
                          {{ item.module_label }}
                        </span>
                        <span
                          v-if="item.has_versions_backup"
                          class="ml-1 px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[9px] font-black"
                          title="Zawiera kopię zapasową historii wersji oferty"
                        >
                          +Wersje
                        </span>
                      </td>

                      <td class="py-3 px-3 min-w-[240px]">
                        <div class="flex items-center gap-2 flex-wrap">
                          <span class="font-mono font-black text-[11.5px] text-[var(--acc)]">
                            #{{ item.record_id }}
                          </span>
                          <span class="font-bold truncate max-w-[420px]" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                            {{ item.record_label }}
                          </span>
                          <span class="text-[10px] font-black text-slate-400 ml-auto shrink-0">
                            {{ expandedTrashId === item.id ? 'Zwiń ▲' : 'Szczegóły ▼' }}
                          </span>
                        </div>
                      </td>

                      <td class="py-3 px-3.5 text-right whitespace-nowrap" @click.stop>
                        <div class="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            :disabled="isTrashMutating"
                            @click="restoreTrashSelection([item.id])"
                            class="px-2.5 py-1.5 rounded-lg bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-all"
                            title="Przywróć rekord z powrotem do macierzystej tabeli"
                          >
                            ↺ Przywróć
                          </button>
                          <button
                            type="button"
                            :disabled="isTrashMutating"
                            @click="confirmPurgeTrashSelection([item.id], `Usunąć bezpowrotnie wpis #${item.record_id} (${item.module_label}) z archiwum?`)"
                            class="px-2.5 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
                            :class="isDark ? 'border-slate-700 bg-slate-900 text-rose-400 hover:bg-rose-600 hover:text-white hover:border-rose-600' : 'border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white'"
                            title="Usuń trwale z sys_trash"
                          >
                            ✕ Usuń
                          </button>
                        </div>
                      </td>
                    </tr>

                    <!-- Rozwinięty podgląd wszystkich niepustych pól usuniętego wiersza -->
                    <tr
                      v-if="expandedTrashId === item.id"
                      :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50/90'"
                    >
                      <td colspan="6" class="px-5 py-4 border-l-4 border-l-[var(--acc)]">
                        <div class="flex items-center justify-between mb-2.5">
                          <span class="text-[10px] font-black uppercase tracking-widest text-[var(--acc)]">
                            Zapisana zawartość wiersza (tabela docelowa: {{ item.source_table }})
                          </span>
                          <span class="text-[10px] font-mono text-slate-400">ID kosza: {{ item.id }}</span>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          <div
                            v-for="(val, key) in (item.preview || {})"
                            :key="key"
                            class="p-2.5 rounded-xl border text-[11px]"
                            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
                          >
                            <div class="text-[9.5px] font-mono font-black uppercase text-slate-400 truncate">{{ key }}</div>
                            <div class="font-semibold break-words mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                              {{ val }}
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <!-- ================================================================ -->
        <!-- ZAKŁADKA 7: CHANGELOG I FEEDBACK / CZAT Z OBRAZKAMI              -->
        <!-- ================================================================ -->
        <div v-else-if="activeTab === 'changelog'" class="p-5 sm:p-8 animate-fadeIn space-y-5">

          <!-- Nagłówek zakładki (auto-sync w tle — bez ręcznego odświeżania) -->
          <div class="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h2 class="text-base sm:text-lg font-black flex items-center gap-2.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                <svg class="w-5 h-5 text-[var(--acc)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                Changelog i Pomysły / Feedback
              </h2>
              <p class="text-xs text-slate-400 font-semibold mt-1">
                Lista najnowszych zmian w systemie oraz bezpośredni czat do zgłaszania pomysłów, poprawek i zrzutów ekranu.
              </p>
            </div>

            <div class="flex items-center gap-2 flex-wrap shrink-0">
              <!-- Dla zwykłego użytkownika: przycisk otwierający jego okno czatu z DEV -->
              <button
                v-if="!authStore.isDev"
                type="button"
                @click="openUserFeedbackModal"
                class="h-9 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer transition-all flex items-center gap-2"
              >
                <span>💬 Napisz pomysł / Czat z DEV</span>
                <span
                  v-if="store.myUnreadFeedbackCount > 0"
                  class="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono font-black animate-pulse"
                >
                  Nowe: {{ store.myUnreadFeedbackCount }}
                </span>
                <span
                  v-else-if="myFeedbackMessages.length > 0"
                  class="px-1.5 py-0.2 rounded-md bg-black/20 text-[10px] font-mono"
                >
                  {{ myFeedbackMessages.length }}
                </span>
              </button>

              <!-- Dla DEV: przełącznik Changelog <-> Skrzynka próśb użytkowników -->
              <div
                v-else
                class="flex items-center p-1 rounded-xl border h-9"
                :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
              >
                <button
                  type="button"
                  @click="switchDevChangelogSubTab('list')"
                  class="px-3 h-full rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                  :class="changelogSubTab === 'list' ? 'bg-[var(--acc)] text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'"
                >
                  Changelog ({{ changelogEntries.length }})
                </button>
                <button
                  type="button"
                  @click="switchDevChangelogSubTab('inbox')"
                  class="px-3 h-full rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5"
                  :class="changelogSubTab === 'inbox' ? 'bg-[var(--acc)] text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'"
                >
                  <span>Prośby i Czat ({{ sortedFeedbackThreads.length }})</span>
                  <span
                    v-if="store.totalFeedbackUnread > 0"
                    class="px-1.5 py-0.2 rounded-full text-[9px] font-mono font-black animate-pulse"
                    :class="changelogSubTab === 'inbox' ? 'bg-rose-500 text-white' : 'bg-rose-500 text-white'"
                  >
                    {{ store.totalFeedbackUnread }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <!-- ============================================================ -->
          <!-- WIDOK A: LISTA CHANGELOGU (+ FORMULARZ DODAWANIA DLA DEV)    -->
          <!-- ============================================================ -->
          <div v-if="!authStore.isDev || changelogSubTab === 'list'" class="space-y-4">

            <!-- Przycisk / Formularz dodawania wpisu do Changelogu (tylko DEV) -->
            <div v-if="authStore.isDev" class="space-y-3">
              <div class="flex justify-end">
                <button
                  type="button"
                  @click="showNewChangelogForm = !showNewChangelogForm"
                  class="px-4 py-2 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-all shadow-xs"
                >
                  {{ showNewChangelogForm ? '✕ Zamknij formularz' : '+ Dodaj wpis do Changelogu' }}
                </button>
              </div>

              <form
                v-if="showNewChangelogForm"
                @submit.prevent="submitChangelogEntry"
                class="p-5 rounded-2xl border border-[var(--acc-border)] space-y-3 animate-fadeIn"
                :class="isDark ? 'bg-[#0b1120]/80' : 'bg-[var(--acc-soft)]'"
              >
                <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Wersja / Data</label>
                    <input
                      v-model="newChangelogForm.version"
                      type="text"
                      placeholder="np. v2.4"
                      class="w-full h-9 px-3 rounded-xl border text-xs font-mono font-black focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kategoria</label>
                    <select
                      v-model="newChangelogForm.category"
                      class="w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="NOWOŚĆ">NOWOŚĆ</option>
                      <option value="ULEPSZENIE">ULEPSZENIE</option>
                      <option value="POPRAWKA">POPRAWKA</option>
                    </select>
                  </div>
                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Tytuł zmiany *</label>
                    <input
                      v-model="newChangelogForm.title"
                      type="text"
                      required
                      placeholder="np. Archiwum usuniętych elementów i skoki między ofertami"
                      class="w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Opis zmian (możesz użyć myślników w kolejnych liniach)</label>
                  <textarea
                    v-model="newChangelogForm.description"
                    rows="3"
                    placeholder="- Dodano szybki podgląd ofert ze zgłoszeń&#10;- Poprawiono infinite scroll w analityce..."
                    class="w-full p-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-y"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  ></textarea>
                </div>

                <div class="flex justify-end gap-2">
                  <button
                    type="button"
                    @click="showNewChangelogForm = false"
                    class="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
                    :class="isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'"
                  >
                    Anuluj
                  </button>
                  <button
                    type="submit"
                    :disabled="isSavingChangelog"
                    class="px-5 py-2 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
                  >
                    {{ isSavingChangelog ? 'Publikowanie...' : 'Opublikuj w Changelogu' }}
                  </button>
                </div>
              </form>
            </div>

            <!-- Karta podsumowania statusu czatu dla zwykłego pracownika -->
            <div
              v-if="!authStore.isDev && myFeedbackMessages.length > 0"
              @click="openUserFeedbackModal"
              class="p-4 rounded-2xl border flex items-center justify-between gap-3 cursor-pointer hover:brightness-98 transition-all"
              :class="store.myUnreadFeedbackCount > 0
                ? 'border-rose-500/60 bg-rose-500/10'
                : 'border-[var(--acc-border)] bg-[var(--acc-soft)]'"
            >
              <div class="min-w-0">
                <div class="text-[10px] font-black uppercase tracking-widest flex items-center gap-2" :class="store.myUnreadFeedbackCount > 0 ? 'text-rose-500' : 'text-[var(--acc)]'">
                  <span>Twój wątek feedbacku</span>
                  <span
                    v-if="store.myUnreadFeedbackCount > 0"
                    class="px-2 py-0.2 rounded-full bg-rose-500 text-white text-[9px] animate-pulse"
                  >
                    Nowa wiadomość ({{ store.myUnreadFeedbackCount }})!
                  </span>
                </div>
                <div class="text-xs font-bold truncate mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ myFeedbackMessages[myFeedbackMessages.length - 1]?.text || '📷 Wysłano zrzut ekranu' }}
                </div>
              </div>
              <span class="text-xs font-black shrink-0" :class="store.myUnreadFeedbackCount > 0 ? 'text-rose-500' : 'text-[var(--acc)]'">Otwórz czat →</span>
            </div>

            <!-- Lista wpisów Changelogu -->
            <div v-if="isFeedbackLoading && changelogEntries.length === 0" class="py-16 text-center text-xs font-bold text-slate-400 animate-pulse">
              Ładowanie listy aktualizacji...
            </div>

            <div
              v-else-if="changelogEntries.length === 0"
              class="py-14 text-center rounded-2xl border border-dashed space-y-1.5"
              :class="isDark ? 'border-slate-800 bg-[#0b1120]/40' : 'border-slate-200 bg-slate-50/70'"
            >
              <div class="text-sm font-black" :class="isDark ? 'text-slate-300' : 'text-slate-700'">Brak opublikowanych wpisów w Changelogu</div>
              <div class="text-xs text-slate-400 font-medium">
                {{ authStore.isDev ? 'Kliknij „+ Dodaj wpis do Changelogu”, aby opublikować pierwszą aktualizację dla zespołu.' : 'Gdy pojawią się nowe funkcje lub poprawki, ich lista będzie widoczna w tym miejscu.' }}
              </div>
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="(entry, cIdx) in changelogEntries"
                :key="entry.id || cIdx"
                class="p-4 sm:p-5 rounded-2xl border transition-colors"
                :class="getZebraItemClass(cIdx)"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2.5 py-0.5 rounded-lg bg-[var(--acc)] text-white font-mono font-black text-[10.5px]">
                      {{ entry.version || 'Aktualizacja' }}
                    </span>
                    <span
                      class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                      :class="getChangelogCategoryClass(entry.category)"
                    >
                      {{ entry.category || 'NOWOŚĆ' }}
                    </span>
                    <h3 class="text-sm font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ entry.title }}
                    </h3>
                  </div>

                  <span class="text-[10.5px] font-mono font-bold text-slate-400">
                    {{ entry.created_at }}
                  </span>
                </div>

                <div
                  v-if="entry.description"
                  class="text-xs font-medium whitespace-pre-line leading-relaxed"
                  :class="isDark ? 'text-slate-300' : 'text-slate-600'"
                >
                  {{ entry.description }}
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================================ -->
          <!-- WIDOK B: SKRZYNKA PROŚB I CZAT Z UŻYTKOWNIKAMI (TYLKO DEV)   -->
          <!-- ============================================================ -->
          <div
            v-else-if="authStore.isDev && changelogSubTab === 'inbox'"
            class="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[540px] lg:h-[64vh]"
          >
            <!-- LEWA KOLUMNA: LISTA WĄTKÓW PRACOWNIKÓW -->
            <div
              class="lg:col-span-4 rounded-2xl border flex flex-col overflow-hidden"
              :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="p-3 border-b flex items-center justify-between gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Rozmowy ({{ sortedFeedbackThreads.length }})
                </span>
                <span v-if="store.totalFeedbackUnread > 0" class="text-[10px] font-black text-rose-500">
                  Nieprzeczytane: {{ store.totalFeedbackUnread }}
                </span>
              </div>

              <div v-if="isFeedbackLoading && sortedFeedbackThreads.length === 0" class="p-8 text-center text-xs font-bold text-slate-400 animate-pulse">
                Ładowanie rozmów...
              </div>

              <div v-else-if="sortedFeedbackThreads.length === 0" class="p-8 text-center text-xs font-bold text-slate-400">
                Brak przesłanych próśb lub pomysłów.
              </div>

              <div v-else class="flex-1 overflow-y-auto custom-scrollbar divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <button
                  v-for="th in sortedFeedbackThreads"
                  :key="th.userEmail"
                  type="button"
                  @click="selectDevFeedbackThread(th.userEmail)"
                  class="w-full p-3.5 text-left transition-colors cursor-pointer flex flex-col gap-1"
                  :class="selectedDevThreadEmail.toLowerCase() === th.userEmail.toLowerCase()
                    ? 'bg-[var(--acc-soft)] border-l-4 border-l-[var(--acc)]'
                    : (getThreadUnreadInfo(th.userEmail).count > 0
                      ? (isDark ? 'bg-rose-500/10 hover:bg-rose-500/15 border-l-4 border-l-rose-500' : 'bg-rose-50/70 hover:bg-rose-50 border-l-4 border-l-rose-500')
                      : (isDark ? 'hover:bg-slate-900' : 'hover:bg-white'))"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-black truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ formatAccountName(th.userEmail) }}
                    </span>

                    <!-- Plakietka nowego czatu / nowych wiadomości w wątku -->
                    <span
                      v-if="getThreadUnreadInfo(th.userEmail).isNewThread"
                      class="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[8.5px] font-black uppercase shrink-0 animate-pulse"
                    >
                      NOWY CZAT ({{ getThreadUnreadInfo(th.userEmail).count }})
                    </span>
                    <span
                      v-else-if="getThreadUnreadInfo(th.userEmail).count > 0"
                      class="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[8.5px] font-black uppercase shrink-0 animate-pulse"
                    >
                      Nowe: {{ getThreadUnreadInfo(th.userEmail).count }}
                    </span>
                    <span
                      v-else-if="th.lastSenderRole === 'USER'"
                      class="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-500 border border-amber-500/35 text-[8.5px] font-black uppercase shrink-0"
                    >
                      Oczekuje
                    </span>
                    <span
                      v-else
                      class="px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[8.5px] font-black uppercase shrink-0"
                    >
                      Odpisano
                    </span>
                  </div>

                  <div class="text-[10px] font-mono text-slate-400 truncate">{{ th.userEmail }}</div>
                  <div
                    class="text-[11px] truncate mt-0.5"
                    :class="getThreadUnreadInfo(th.userEmail).count > 0
                      ? (isDark ? 'font-extrabold text-white' : 'font-extrabold text-slate-900')
                      : (isDark ? 'font-semibold text-slate-300' : 'font-semibold text-slate-600')"
                  >
                    <span v-if="th.lastSenderRole === 'DEV'" class="text-[var(--acc)] font-black">Ty: </span>
                    {{ th.lastPreview || 'Brak treści' }}
                  </div>
                  <div class="text-[9.5px] font-mono text-slate-400 mt-0.5 flex items-center justify-between">
                    <span>{{ th.lastMessageAt || '-' }}</span>
                    <span>{{ th.messageCount }} wiad.</span>
                  </div>
                </button>
              </div>
            </div>

            <!-- PRAWA KOLUMNA: KONWERSACJA Z WYBRANYM UŻYTKOWNIKIEM + WKLEJANIE SCREENÓW -->
            <div
              class="lg:col-span-8 rounded-2xl border flex flex-col overflow-hidden min-h-[420px]"
              :class="isDark ? 'bg-[#0b1120]/50 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div
                v-if="!activeDevThread"
                class="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 text-xs font-bold"
              >
                Wybierz rozmowę z listy po lewej, aby odczytać wiadomości i odpowiedzieć.
              </div>

              <template v-else>
                <!-- Górna belka aktywnego wątku (bez wzmianki o tabeli) -->
                <div
                  class="px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
                >
                  <div class="min-w-0">
                    <div class="text-xs font-black truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ formatAccountName(activeDevThread.userEmail) }}
                    </div>
                    <div class="text-[10px] font-mono text-slate-400 truncate">
                      {{ activeDevThread.userEmail }}
                    </div>
                  </div>
                  <span class="px-2.5 py-1 rounded-lg border text-[10px] font-mono font-black" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'">
                    Wiadomości: {{ activeDevThread.messages.length }}
                  </span>
                </div>

                <!-- Lista dymków czatu -->
                <div ref="devChatScrollRef" class="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-3">
                  <div
                    v-for="msg in activeDevThread.messages"
                    :key="msg.id"
                    class="flex flex-col max-w-[84%]"
                    :class="msg.senderRole === 'DEV' ? 'ml-auto items-end' : 'mr-auto items-start'"
                  >
                    <div class="text-[9.5px] font-bold text-slate-400 mb-1 px-1 flex items-center gap-1.5">
                      <span>{{ msg.senderRole === 'DEV' ? 'Ty (DEV)' : formatAccountName(activeDevThread.userEmail) }}</span>
                      <span v-if="msg.createdAt" class="font-mono opacity-75">• {{ msg.createdAt }}</span>
                      <span v-if="msg.isPending" class="text-[9px] italic opacity-75">• wysyłanie...</span>
                    </div>

                    <div
                      class="rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs space-y-2 border transition-opacity"
                      :class="[
                        msg.senderRole === 'DEV'
                          ? 'bg-[var(--acc)] text-white border-[var(--acc)] rounded-tr-sm'
                          : (isDark ? 'bg-slate-900 text-slate-100 border-slate-700 rounded-tl-sm' : 'bg-slate-100 text-slate-800 border-slate-200 rounded-tl-sm'),
                        msg.isPending ? 'opacity-80' : ''
                      ]"
                    >
                      <div v-if="msg.text" class="whitespace-pre-wrap break-words font-medium">{{ msg.text }}</div>
                      <img
                        v-if="msg.localPreviewUrl || msg.thumbUrl || msg.imageUrl"
                        :src="msg.localPreviewUrl || msg.thumbUrl || msg.imageUrl"
                        :alt="msg.imageName || 'Załączony zrzut ekranu'"
                        @click="openFeedbackLightbox(msg)"
                        class="max-h-56 max-w-full rounded-xl border border-black/15 cursor-zoom-in hover:brightness-95 transition-all object-contain bg-black/10"
                      />
                    </div>
                  </div>
                </div>

                <!-- Pole odpowiedzi DEV (0 ms wysyłka, Ctrl+V, Drag&Drop oraz przycisk 📷) -->
                <div
                  @dragover.prevent
                  @drop.prevent="handleFeedbackDrop"
                  class="p-3 border-t space-y-2 shrink-0"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
                >
                  <div
                    v-if="pendingFeedbackImage"
                    class="flex items-center gap-3 p-2 rounded-xl border animate-fadeIn"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-white border-slate-200'"
                  >
                    <img
                      :src="pendingFeedbackImage.dataUrl"
                      alt="Podgląd załącznika"
                      class="w-14 h-14 rounded-lg object-cover border border-black/10 shrink-0"
                    />
                    <div class="min-w-0 flex-1">
                      <div class="text-[11px] font-black truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        {{ pendingFeedbackImage.name }}
                      </div>
                      <div class="text-[10px] font-bold text-[var(--acc)]">Obrazek gotowy do wysłania</div>
                    </div>
                    <button
                      type="button"
                      @click="pendingFeedbackImage = null"
                      class="w-7 h-7 rounded-lg border text-xs font-black text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer shrink-0"
                      :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'"
                    >✕</button>
                  </div>

                  <div class="flex items-end gap-2">
                    <button
                      type="button"
                      @click="triggerFeedbackImagePicker"
                      class="h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
                      title="Dodaj obrazek z dysku (lub wklej Ctrl+V bezpośrednio w pole tekstu)"
                    >
                      <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                    </button>

                    <textarea
                      v-model="feedbackDraftText"
                      rows="2"
                      @paste="handleFeedbackPaste"
                      @keydown.enter.exact.prevent="submitFeedbackMessage('DEV', activeDevThread.userEmail)"
                      placeholder="Odpisz użytkownikowi... (Enter wysyła, Shift+Enter nowa linia, Ctrl+V wkleja zrzut ekranu)"
                      class="flex-1 px-3.5 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
                    ></textarea>

                    <button
                      type="button"
                      :disabled="!feedbackDraftText.trim() && !pendingFeedbackImage"
                      @click="submitFeedbackMessage('DEV', activeDevThread.userEmail)"
                      class="h-10 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-45 shrink-0 transition-all"
                    >
                      Wyślij
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>

        </div>

      </div>
    </div>

    <!-- POWIADOMIENIE TOAST -->
    <div
      v-show="toast.show"
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
      :style="{
        backgroundColor: activeAccentHex,
        boxShadow: `0 10px 30px ${hexWithAlpha(activeAccentHex, 0.45)}`
      }"
    >
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
    </div>

    <!-- Ukryty input wyboru obrazka dla czatu feedbackowego -->
    <input
      ref="feedbackFileInputRef"
      type="file"
      accept="image/*"
      class="hidden"
      @change="handleFeedbackFileSelect"
    />

    <!-- OKNO CZATU FEEDBACKU / POMYSŁÓW DLA UŻYTKOWNIKA -->
    <Teleport to="body">
      <div
        v-if="showUserFeedbackModal"
        :style="accentCssVars"
        @click.self="showUserFeedbackModal = false"
        class="fixed inset-0 z-[2140] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 font-sans animate-fadeIn"
      >
        <div
          class="rounded-3xl shadow-2xl border w-full max-w-2xl h-[80vh] max-h-[720px] overflow-hidden flex flex-col"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        >
          <!-- Nagłówek modala czatu -->
          <div
            class="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-100 bg-slate-50/80'"
          >
            <div>
              <h3 class="text-sm font-black uppercase tracking-wider flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-[var(--acc)]"></span>
                <span>Pomysły, Feedback i Kontakt z DEV</span>
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Opisz pomysł lub problem — możesz wkleić zrzut ekranu przez <strong>Ctrl+V</strong> prosto w pole wiadomości.
              </p>
            </div>
            <button
              type="button"
              @click="showUserFeedbackModal = false"
              class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
            >✕</button>
          </div>

          <!-- Historia rozmowy użytkownika -->
          <div
            ref="userChatScrollRef"
            class="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-5 space-y-3"
            :class="isDark ? 'bg-[#0b1120]/50' : 'bg-slate-50/60'"
          >
            <div v-if="isFeedbackLoading && myFeedbackMessages.length === 0" class="py-16 text-center text-xs font-bold text-slate-400 animate-pulse">
              Pobieranie historii wiadomości...
            </div>

            <div v-else-if="myFeedbackMessages.length === 0" class="py-14 text-center space-y-1.5">
              <div class="text-sm font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">Masz pomysł na usprawnienie lub zauważyłeś błąd?</div>
              <div class="text-xs text-slate-400 font-medium max-w-md mx-auto">
                Napisz wiadomość poniżej albo wklej screen ze schowka (Ctrl+V). Odpowiedź od DEV pojawi się bezpośrednio w tym oknie.
              </div>
            </div>

            <div
              v-for="msg in myFeedbackMessages"
              :key="msg.id"
              class="flex flex-col max-w-[85%]"
              :class="msg.senderRole === 'USER' ? 'ml-auto items-end' : 'mr-auto items-start'"
            >
              <div class="text-[9.5px] font-bold text-slate-400 mb-1 px-1 flex items-center gap-1.5">
                <span>{{ msg.senderRole === 'DEV' ? 'DEV / Administrator' : 'Ty' }}</span>
                <span v-if="msg.createdAt" class="font-mono opacity-75">• {{ msg.createdAt }}</span>
                <span v-if="msg.isPending" class="text-[9px] italic opacity-75">• wysyłanie...</span>
              </div>

              <div
                class="rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs space-y-2 border transition-opacity"
                :class="[
                  msg.senderRole === 'USER'
                    ? 'bg-[var(--acc)] text-white border-[var(--acc)] rounded-tr-sm'
                    : (isDark ? 'bg-slate-900 text-slate-100 border-slate-700 rounded-tl-sm' : 'bg-white text-slate-800 border-slate-200 rounded-tl-sm'),
                  msg.isPending ? 'opacity-80' : ''
                ]"
              >
                <div v-if="msg.text" class="whitespace-pre-wrap break-words font-medium">{{ msg.text }}</div>
                <img
                  v-if="msg.localPreviewUrl || msg.thumbUrl || msg.imageUrl"
                  :src="msg.localPreviewUrl || msg.thumbUrl || msg.imageUrl"
                  :alt="msg.imageName || 'Załączony zrzut ekranu'"
                  @click="openFeedbackLightbox(msg)"
                  class="max-h-56 max-w-full rounded-xl border border-black/15 cursor-zoom-in hover:brightness-95 transition-all object-contain bg-black/10"
                />
              </div>
            </div>
          </div>

          <!-- Composer wiadomości z obsługą Ctrl+V i Drag&Drop -->
          <div
            @dragover.prevent
            @drop.prevent="handleFeedbackDrop"
            class="p-3.5 border-t space-y-2 shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div
              v-if="pendingFeedbackImage"
              class="flex items-center gap-3 p-2 rounded-xl border animate-fadeIn"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
            >
              <img
                :src="pendingFeedbackImage.dataUrl"
                alt="Podgląd obrazka"
                class="w-14 h-14 rounded-lg object-cover border border-black/10 shrink-0"
              />
              <div class="min-w-0 flex-1">
                <div class="text-[11px] font-black truncate">{{ pendingFeedbackImage.name }}</div>
                <div class="text-[10px] font-bold text-[var(--acc)]">Zrzut gotowy do wysłania</div>
              </div>
              <button
                type="button"
                @click="pendingFeedbackImage = null"
                class="w-7 h-7 rounded-lg border text-xs font-black text-rose-500 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer shrink-0"
                :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
              >✕</button>
            </div>

            <div class="flex items-end gap-2">
              <button
                type="button"
                @click="triggerFeedbackImagePicker"
                class="h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-500'"
                title="Dodaj obrazek z dysku (lub wklej Ctrl+V)"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              </button>

              <textarea
                v-model="feedbackDraftText"
                rows="2"
                @paste="handleFeedbackPaste"
                @keydown.enter.exact.prevent="submitFeedbackMessage('USER', currentUserEmail)"
                placeholder="Wpisz wiadomość lub wklej screen (Ctrl+V)..."
                class="flex-1 px-3.5 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
              ></textarea>

              <button
                type="button"
                :disabled="!feedbackDraftText.trim() && !pendingFeedbackImage"
                @click="submitFeedbackMessage('USER', currentUserEmail)"
                class="h-10 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-45 shrink-0 transition-all"
              >
                Wyślij
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- LIGHTBOX PEŁNOEKRANOWY DLA OBRAZKÓW Z CZATU -->
      <div
        v-if="feedbackLightbox.show"
        @click.self="feedbackLightbox.show = false"
        class="fixed inset-0 z-[2200] bg-slate-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8 animate-fadeIn"
      >
        <div class="w-full max-w-5xl flex items-center justify-between gap-3 mb-3 text-white">
          <span class="text-xs font-mono font-bold truncate opacity-85">{{ feedbackLightbox.name || 'Podgląd zrzutu ekranu' }}</span>
          <div class="flex items-center gap-2 shrink-0">
            <a
              v-if="feedbackLightbox.origUrl"
              :href="feedbackLightbox.origUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-black uppercase tracking-wider transition-colors"
            >
              Otwórz na Drive ↗
            </a>
            <button
              type="button"
              @click="feedbackLightbox.show = false"
              class="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-600 text-white text-sm font-black cursor-pointer transition-colors"
            >✕</button>
          </div>
        </div>

        <img
          :src="feedbackLightbox.src"
          :alt="feedbackLightbox.name"
          class="max-w-full max-h-[82vh] object-contain rounded-2xl shadow-2xl border border-white/10"
        />
      </div>
    </Teleport>

    <ConfirmModal
      :show="confirmModal.show"
      :message="confirmModal.message"
      @cancel="confirmModal.show = false"
      @confirm="executeConfirm"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../../stores/useAuthStore'
import { useSettingsStore, NOTIFICATION_SOUND_PRESETS } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useAnalyticsStore } from '../../stores/useAnalyticsStore'
import { useScheduleLayout } from '../../composables/useCalendar'
import { useTheme, hexToRgbObj, rgbToHexStr, rgbToHsvObj, hsvToRgbObj } from '../../composables/useTheme'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'
import { idbClearAllCache, idbEstimateSizeKb } from '../../composables/storageShield'
import SystemCredits from '../../common/SystemCredits.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'

const PANEL_VIEWS_STORAGE_KEY = 'ekoen_panel_views'
const EXTENDED_SETTINGS_KEY = 'EKOEN_EXTENDED_SETTINGS'

const emit = defineEmits(['toggle-ui'])

const authStore = useAuthStore()
const store = useSettingsStore()
const { scheduleLayoutMode, setScheduleLayoutMode } = useScheduleLayout()
const { systemPrefersDark, setPrimaryColor, setAccentIntensity } = useTheme()

const {
  isDark,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const toast = ref({ show: false, msg: '' })
const showToast = (msg, ms = 2400) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, ms)
}

const confirmModal = ref({ show: false, message: '', onConfirm: null })
const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

// Wykrywanie telefonu / tabletu na żywo (< 1024px lub ekran dotykowy coarse)
const isMobileOrTabletViewport = ref(false)
const updateViewportCheck = () => {
  if (typeof window === 'undefined') return
  const smallScreen = window.innerWidth < 1024
  const coarsePointer = window.matchMedia?.('(pointer: coarse)')?.matches || false
  isMobileOrTabletViewport.value = smallScreen || coarsePointer
}

// Rozszerzone preferencje systemowe synchronizowane z localStorage i chmurą sys_users
const getDefaultExtPrefs = () => ({
  blockModernOnMobile: true,
  mobilePolicy: 'BLOCK_MODERN', // 'BLOCK_MODERN' | 'FIELD_DEDICATED' | 'UNLOCKED'
  rememberAccordions: true,
  syncIntervalSec: 60,
  defaultOfferValidity: '14 dni',
  mobileFeatures: {
    gpsCheckIn: true,
    qrPartScanner: true,
    touchSignature: true,
    offlineGarageQueue: true,
    gloveLargeButtons: true
  },
  alerts: {
    slaCritical24h: true,
    udtExpiring30d: true,
    lowStockZg: true,
    missingReportPdf: true
  }
})

const extPrefs = ref(getDefaultExtPrefs())

const mobileFeatureToggles = [
  { key: 'gpsCheckIn', title: '1-Tap Start / Stop Wizyty z GPS', tag: 'Trasa', desc: 'Automatyczne liczenie RBH do bilingu po kliknięciu „Start pracy” pod stacją.' },
  { key: 'qrPartScanner', title: 'Skaner kodów SKU / QR aparatem telefonu', tag: 'Magazyn', desc: 'Szybkie zdejmowanie części ze stanu auta bez ręcznego szukania na liście.' },
  { key: 'touchSignature', title: 'Podpis klienta palcem lub rysikiem na ekranie', tag: 'Tablet', desc: 'Podpisywanie protokołu odbioru 5.1–5.5 bezpośrednio na tablecie serwisanta.' },
  { key: 'offlineGarageQueue', title: 'Kolejka Offline (Garaże podziemne / Brak LTE)', tag: '0 ms FIFO', desc: 'Buforuje zdjęcia, części i raporty lokalnie i wysyła je automatycznie po odzyskaniu zasięgu.' },
  { key: 'gloveLargeButtons', title: 'Tryb terenowy (Wysoki kontrast + przyciski 52px)', tag: 'Ergonomia', desc: 'Powiększone strefy dotyku wygodne do obsługi jedną ręką przy otwartej szafie ładowarki.' }
]

const notificationRulesList = [
  { key: 'slaCritical24h', title: 'Alerty krytycznego SLA (< 24h)', desc: 'Wyróżniaj na czerwono zgłoszenia zbliżające się do przekroczenia czasu reakcji kontraktowej.' },
  { key: 'udtExpiring30d', title: 'Przypomnienia o badaniach UDT stacji (≤ 30 dni)', desc: 'Informuj o zbliżających się terminach przeglądów Urzędu Dozoru Technicznego w Bazie Stacji.' },
  { key: 'lowStockZg', title: 'Alerty niskiego stanu w Magazynie Centralnym ZG', desc: 'Podświetlaj części zamienne poniżej ustalonego progu minimalnego.' },
  { key: 'missingReportPdf', title: 'Audyt brakujących raportów PDF', desc: 'Oznaczaj zlecenia ze statusem Wykonano / Zrealizowano, które nie mają jeszcze podpiętego protokołu.' }
]

// Stan interaktywnego Mockupu Mobile/Tablet
const mockupDevice = ref('phone')
const mockupTab = ref('day')
const mockCheckIn = ref(false)
const mockSigned = ref(false)
const mockVanParts = ref([
  { sku: 'EEP-CCS2-250A', name: 'Wtyczka CCS2 250A z przewodem 5m', qty: 2 },
  { sku: 'EEP-CONT-DC400', name: 'Stycznik mocy DC 400A / 1000V', qty: 3 },
  { sku: 'EEP-RFID-MOD', name: 'Czytnik kart RFID Mifare Axon', qty: 1 }
])

// Powiązane ustawienia między-modułowe (Logistyka, Magazyn, Stacje, Harmonogram)
const logisticsPrefs = ref({
  service_hours: 2,
  max_daily_hours: 10,
  accommodation_policy: 'SMART_HOTEL',
  include_return: true
})
const storageLowStockThreshold = ref(3)
const defaultStationsModule = ref('ekoenergetyka')
const scheduleShowWeekends = ref(false)

// Bezpieczeństwo i Cache
const pwdForm = ref({ current: '', next: '', confirm: '' })
const showPwd = ref(false)
const isChangingPwd = ref(false)
const cacheSizeKb = ref('0.0')
const browserNotifPermission = ref(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')

const currentUiMode = ref('classic')
const panelViews = ref({ dashboard: 'v1', ekoen: 'v1', stations: 'v1' })

const isModernBlockedOnCurrentDevice = computed(() =>
  Boolean(extPrefs.value.blockModernOnMobile && isMobileOrTabletViewport.value)
)

const getRadioCardClass = (isActive) => [
  'p-4 border-2 rounded-xl transition-all text-center h-full',
  isActive
    ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
    : (isDark.value ? 'border-slate-800 bg-[#0b1120]/60 hover:border-slate-700' : 'border-slate-200 bg-white hover:border-slate-300')
]

const getZebraRowBg = (idx) => {
  if (isDark.value) return idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  return idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/60'
}

const getZebraItemClass = (idx) => {
  if (isDark.value) return idx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700'
  return idx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/65 border-slate-300/80'
}

const save = () => {
  store.saveSettings()
}

const saveWithToast = (msg) => {
  store.saveSettings()
  showToast(msg)
}

const saveExtPrefs = () => {
  extPrefs.value.blockModernOnMobile = extPrefs.value.mobilePolicy !== 'UNLOCKED'
  try {
    localStorage.setItem(EXTENDED_SETTINGS_KEY, JSON.stringify(extPrefs.value))
    store.syncModuleState('extendedSettings', extPrefs.value, EXTENDED_SETTINGS_KEY)
  } catch (_) {}
  showToast('Zapisano ustawienia systemowe')
}

const enforceMobilePolicyIfNeeded = () => {
  extPrefs.value.mobilePolicy = extPrefs.value.blockModernOnMobile ? 'BLOCK_MODERN' : 'UNLOCKED'
  if (extPrefs.value.blockModernOnMobile && isMobileOrTabletViewport.value && currentUiMode.value === 'modern') {
    switchGlobalUi('classic')
  }
}

const onMobilePolicyRadioChange = () => {
  extPrefs.value.blockModernOnMobile = extPrefs.value.mobilePolicy !== 'UNLOCKED'
  if (extPrefs.value.blockModernOnMobile && isMobileOrTabletViewport.value && currentUiMode.value === 'modern') {
    switchGlobalUi('classic')
  }
  saveExtPrefs()
}

const handleClickModernCard = () => {
  if (isModernBlockedOnCurrentDevice.value) {
    showToast('Widok Modern jest zablokowany dla ekranów mobilnych/tabletów.', 3000)
    return
  }
  switchGlobalUi('modern')
}

// --- STUDIO KOLORU PRO (PHOTOSHOP 2D HSB + PIONOWY HUE + SUWAKI S/B/INTENSYWNOŚCI + PIPETA) ---
const svCanvasRef = ref(null)
const hueTrackRef = ref(null)
const initRgb = hexToRgbObj(store.mainColor || '#58b347')
const pickerHsv = ref(rgbToHsvObj(initRgb.r, initRgb.g, initRgb.b, 110))
const previousColorHex = ref(store.mainColor || '#58b347')
const supportsEyeDropper = typeof window !== 'undefined' && 'EyeDropper' in window
let isDraggingColorUi = false

const pickerRgb = computed(() => hexToRgbObj(store.mainColor || '#58b347'))

const saturationSliderBg = computed(() => {
  const low = hsvToRgbObj(pickerHsv.value.h, 0, pickerHsv.value.v)
  const high = hsvToRgbObj(pickerHsv.value.h, 100, pickerHsv.value.v)
  return `linear-gradient(to right, ${rgbToHexStr(low.r, low.g, low.b)} 0%, ${rgbToHexStr(high.r, high.g, high.b)} 100%)`
})

const brightnessSliderBg = computed(() => {
  const high = hsvToRgbObj(pickerHsv.value.h, pickerHsv.value.s, 100)
  return `linear-gradient(to right, #090d16 0%, ${rgbToHexStr(high.r, high.g, high.b)} 100%)`
})

const intensitySliderBg = computed(() => {
  const { r, g, b } = pickerRgb.value
  const baseBg = isDark.value ? 'rgba(30, 41, 59, 0.9)' : 'rgba(226, 232, 240, 0.9)'
  return `linear-gradient(to right, ${baseBg} 0%, rgba(${r}, ${g}, ${b}, 0.45) 45%, rgb(${r}, ${g}, ${b}) 100%)`
})

watch(() => store.mainColor, (nextHex) => {
  if (isDraggingColorUi || !nextHex || !/^#[0-9A-Fa-f]{6}$/.test(nextHex)) return
  const { r, g, b } = hexToRgbObj(nextHex)
  pickerHsv.value = rgbToHsvObj(r, g, b, pickerHsv.value.h)
})

const rememberPreviousColorBeforeEdit = () => {
  const cur = String(store.mainColor || '#58b347').toLowerCase()
  if (/^#[0-9a-f]{6}$/.test(cur)) {
    previousColorHex.value = cur
  }
}

const applyLivePickerHsv = (commitToCloud = false) => {
  if (!authStore.isDev) return
  const { r, g, b } = hsvToRgbObj(pickerHsv.value.h, pickerHsv.value.s, pickerHsv.value.v)
  const hex = rgbToHexStr(r, g, b)
  store.mainColor = hex
  setPrimaryColor(hex)
  if (commitToCloud) {
    store.saveSettings()
  }
}

const bindPointerDrag = (el, updateFromEvent) => {
  if (!el || !authStore.isDev) return
  rememberPreviousColorBeforeEdit()
  isDraggingColorUi = true
  const onMove = (ev) => updateFromEvent(ev, false)
  const onUp = (ev) => {
    updateFromEvent(ev, true)
    isDraggingColorUi = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onUp)
  }
  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onUp)
}

const onSvPointerDown = (e) => {
  const el = svCanvasRef.value
  if (!el) return
  const update = (ev, commit) => {
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const xPct = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / rect.width) * 100))
    const yPct = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / rect.height) * 100))
    pickerHsv.value.s = Math.round(xPct * 10) / 10
    pickerHsv.value.v = Math.round((100 - yPct) * 10) / 10
    applyLivePickerHsv(commit)
  }
  update(e, false)
  bindPointerDrag(el, update)
}

const onVerticalHuePointerDown = (e) => {
  const el = hueTrackRef.value
  if (!el) return
  const update = (ev, commit) => {
    const rect = el.getBoundingClientRect()
    if (!rect.height) return
    const yRatio = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height))
    pickerHsv.value.h = Math.round(yRatio * 360 * 10) / 10
    applyLivePickerHsv(commit)
  }
  update(e, false)
  bindPointerDrag(el, update)
}

const onHsvSliderInput = (key, rawVal, commit) => {
  if (!authStore.isDev) return
  if (!isDraggingColorUi && !commit) isDraggingColorUi = true
  const max = key === 'h' ? 360 : 100
  const min = key === 'v' ? 5 : 0
  pickerHsv.value[key] = Math.max(min, Math.min(max, Number(rawVal) || 0))
  applyLivePickerHsv(commit)
  if (commit) isDraggingColorUi = false
}

const onIntensitySliderInput = (rawVal, commit) => {
  if (!authStore.isDev) return
  const clamped = Math.max(40, Math.min(180, parseInt(rawVal, 10) || 100))
  store.accentIntensity = clamped
  setAccentIntensity(clamped)
  if (commit) store.saveSettings()
}

const onManualHsvChannel = (key, rawVal) => {
  if (!authStore.isDev) return
  rememberPreviousColorBeforeEdit()
  const max = key === 'h' ? 360 : 100
  pickerHsv.value[key] = Math.max(0, Math.min(max, Number(rawVal) || 0))
  applyLivePickerHsv(true)
}

const onManualHexInput = (rawVal) => {
  if (!authStore.isDev) return
  let clean = String(rawVal || '').trim()
  if (clean && !clean.startsWith('#')) clean = `#${clean}`
  if (/^#[0-9A-Fa-f]{3}$/.test(clean)) {
    clean = `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`
  }
  if (/^#[0-9A-Fa-f]{6}$/.test(clean)) {
    rememberPreviousColorBeforeEdit()
    const lower = clean.toLowerCase()
    store.mainColor = lower
    const { r, g, b } = hexToRgbObj(lower)
    pickerHsv.value = rgbToHsvObj(r, g, b, pickerHsv.value.h)
    setPrimaryColor(lower)
    store.saveSettings()
    showToast(`Ustawiono kolor akcentu: ${lower.toUpperCase()}`)
  }
}

const onManualRgbChannel = (channelKey, rawVal) => {
  if (!authStore.isDev) return
  rememberPreviousColorBeforeEdit()
  const cur = { ...pickerRgb.value }
  cur[channelKey] = Math.max(0, Math.min(255, parseInt(rawVal, 10) || 0))
  const hex = rgbToHexStr(cur.r, cur.g, cur.b)
  store.mainColor = hex
  pickerHsv.value = rgbToHsvObj(cur.r, cur.g, cur.b, pickerHsv.value.h)
  setPrimaryColor(hex)
  store.saveSettings()
}

const restorePreviousColor = () => {
  if (!authStore.isDev || !previousColorHex.value) return
  const target = previousColorHex.value
  previousColorHex.value = store.mainColor || '#58b347'
  store.mainColor = target
  const { r, g, b } = hexToRgbObj(target)
  pickerHsv.value = rgbToHsvObj(r, g, b, pickerHsv.value.h)
  setPrimaryColor(target)
  store.saveSettings()
  showToast(`Przywrócono poprzedni kolor: ${target.toUpperCase()}`)
}

const pickColorWithEyeDropper = async () => {
  if (!supportsEyeDropper || !authStore.isDev) return
  try {
    const dropper = new window.EyeDropper()
    const res = await dropper.open()
    if (res?.sRGBHex) {
      onManualHexInput(res.sRGBHex)
    }
  } catch (_) {}
}

const resetToBrandGreen = () => {
  if (!authStore.isDev) return
  rememberPreviousColorBeforeEdit()
  store.mainColor = '#58b347'
  store.accentIntensity = 100
  const { r, g, b } = hexToRgbObj('#58b347')
  pickerHsv.value = rgbToHsvObj(r, g, b, 110)
  setAccentIntensity(100)
  setPrimaryColor('#58b347')
  store.saveSettings()
  showToast('Przywrócono zielony akcent EKOEN (#58B347 • 100%)')
}

const copyAccentHex = () => {
  const hex = String(store.mainColor || '#58b347').toUpperCase()
  navigator.clipboard?.writeText(hex).then(() => {
    showToast(`Skopiowano kolor: ${hex}`)
  })
}

const switchGlobalUi = (mode) => {
  if (mode === 'modern' && isModernBlockedOnCurrentDevice.value) {
    showToast('Widok Modern jest zablokowany na telefonach i tabletach.')
    return
  }
  currentUiMode.value = mode
  emit('toggle-ui', mode)
  showToast(mode === 'classic' ? 'Przełączono na pulpit Klasyczny' : 'Przełączono na pulpit Nowoczesny')
}

const switchScheduleLayout = (mode) => {
  setScheduleLayoutMode(mode)
  store.scheduleViewMode = mode
  saveWithToast(mode === 'matrix' ? 'Włączono widok Matrycy w Harmonogramie' : 'Włączono widok Osi czasu w Harmonogramie')
}

const saveLogisticsDefaults = () => {
  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_LOGISTICS_UI') || '{}') || {}
    const updated = { ...existing, ...logisticsPrefs.value }
    localStorage.setItem('EKOEN_LOGISTICS_UI', JSON.stringify(updated))
    store.syncModuleState('logisticsUi', updated, 'EKOEN_LOGISTICS_UI')
    showToast('Zapisano domyślne parametry Planera Tras')
  } catch (_) {}
}

const saveStorageThreshold = () => {
  const val = Math.max(0, parseInt(storageLowStockThreshold.value, 10) || 0)
  storageLowStockThreshold.value = val
  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_STORAGE_UI') || '{}') || {}
    const updated = { ...existing, lowStockThreshold: val }
    localStorage.setItem('EKOEN_STORAGE_UI', JSON.stringify(updated))
    store.syncModuleState('storageUi', updated, 'EKOEN_STORAGE_UI')
    showToast(`Ustawiono próg niskiego stanu ZG na ≤ ${val} szt.`)
  } catch (_) {}
}

const saveDefaultStationsModule = () => {
  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_STATIONS_UI') || '{}') || {}
    const updated = { ...existing, active_module: defaultStationsModule.value }
    localStorage.setItem('EKOEN_STATIONS_UI', JSON.stringify(updated))
    store.syncModuleState('stationsUi', updated, 'EKOEN_STATIONS_UI')
    showToast('Zapisano domyślną zakładkę Bazy Stacji')
  } catch (_) {}
}

const saveScheduleWeekendPref = () => {
  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_SCHEDULE_UI') || '{}') || {}
    const updated = { ...existing, matrix_show_weekend: scheduleShowWeekends.value }
    localStorage.setItem('EKOEN_SCHEDULE_UI', JSON.stringify(updated))
    store.syncModuleState('scheduleUi', updated, 'EKOEN_SCHEDULE_UI')
    showToast('Zaktualizowano wyświetlanie weekendów w Matrycy')
  } catch (_) {}
}

const availableActiveTechNames = computed(() => {
  const names = new Set()
  const addPool = (arr) => {
    ;(arr || []).forEach((raw) => {
      const obj = typeof raw === 'string' ? { name: raw } : raw
      if (!obj?.name) return
      const activeFlag = String(obj.is_active ?? 'TAK').trim().toUpperCase()
      if (activeFlag === 'NIE' || activeFlag === 'FALSE' || activeFlag === '0') return
      const clean = formatAccountName(obj.name)
      if (clean && !/^[0-9a-f-]{24,}$/i.test(clean)) names.add(clean)
    })
  }
  addPool(techniciansStore.technicians)
  addPool(scheduleStore.techList)
  addPool(ticketsStore.techList)
  addPool(storageStore.techs)
  return Array.from(names).sort((a, b) => a.localeCompare(b, 'pl'))
})

const onTechShortcutSlotChange = (slotNum, val) => {
  const nextMap = { ...(store.techShortcutMap || {}) }
  if (!val || val === 'AUTO') {
    delete nextMap[String(slotNum)]
  } else {
    // Jeśli ten sam technik był wcześniej przypisany ręcznie pod inny slot, zwalniamy tamten slot
    if (val !== 'NONE') {
      Object.keys(nextMap).forEach((k) => {
        if (k !== String(slotNum) && nextMap[k] === val) delete nextMap[k]
      })
    }
    nextMap[String(slotNum)] = val
  }
  store.techShortcutMap = nextMap
  saveWithToast(val && val !== 'AUTO' && val !== 'NONE'
    ? `Przypisano Alt+${slotNum} → ${val}`
    : `Zaktualizowano slot Alt+${slotNum}`)
}

const resetTechShortcutsToAuto = () => {
  store.techShortcutMap = {}
  saveWithToast('Przywrócono automatyczne skróty Alt+1..9')
}

const activeSoundPresetMeta = computed(() =>
  NOTIFICATION_SOUND_PRESETS.find(p => p.id === (store.soundPreset || 'ekoen_chime')) || NOTIFICATION_SOUND_PRESETS[0]
)

const volumeSliderTrackBg = computed(() => {
  const val = Math.max(10, Math.min(100, Number(store.soundVolume ?? 80)))
  const pct = Math.round(((val - 10) / 90) * 100)
  const restCol = isDark.value ? '#1e293b' : '#e2e8f0'
  return `linear-gradient(to right, ${activeAccentHex.value} 0%, ${activeAccentHex.value} ${pct}%, ${restCol} ${pct}%, ${restCol} 100%)`
})

const selectSoundPreset = (presetId) => {
  store.soundPreset = presetId
  store.saveSettings()
  store.playNotificationSound(presetId)
  const found = NOTIFICATION_SOUND_PRESETS.find(p => p.id === presetId)
  showToast(`Wybrano dźwięk: ${found ? found.name : presetId}`)
}

const testNotificationSound = () => {
  store.playNotificationSound()
  const found = NOTIFICATION_SOUND_PRESETS.find(p => p.id === (store.soundPreset || 'ekoen_chime'))
  showToast(`Odtworzono: ${found ? found.name : 'Sygnał powiadomienia'}`)
}

const requestBrowserNotifications = async () => {
  if (typeof Notification === 'undefined') {
    showToast('Twoja przeglądarka nie obsługuje powiadomień Push.')
    return
  }
  const res = await Notification.requestPermission()
  browserNotifPermission.value = res
  if (res === 'granted') {
    showToast('Włączono powiadomienia systemowe przeglądarki!')
  } else {
    showToast('Brak zgody na powiadomienia w ustawieniach przeglądarki.')
  }
}

const handlePasswordChange = () => {
  if (pwdForm.value.next !== pwdForm.value.confirm) {
    showToast('Nowe hasła nie są identyczne!', 3000)
    return
  }
  const email = authStore.user?.email || authStore.user?.username || ''
  if (typeof google !== 'undefined' && google.script?.run?.changeUserPassword) {
    isChangingPwd.value = true
    google.script.run
      .withSuccessHandler((res) => {
        isChangingPwd.value = false
        if (res && res.success !== false) {
          pwdForm.value = { current: '', next: '', confirm: '' }
          showToast('Hasło zostało pomyślnie zmienione!')
        } else {
          showToast(res?.message || res?.error || 'Nie udało się zmienić hasła.', 3200)
        }
      })
      .withFailureHandler((err) => {
        isChangingPwd.value = false
        showToast(err?.message || 'Błąd komunikacji z serwerem.', 3200)
      })
      .changeUserPassword(email, pwdForm.value.current, pwdForm.value.next)
  } else {
    pwdForm.value = { current: '', next: '', confirm: '' }
    showToast('Zapisano żądanie zmiany hasła (tryb lokalny).')
  }
}

const formatStorageUnit = (kbVal) => {
  const n = Number(kbVal) || 0
  if (n >= 1024) return `${(n / 1024).toFixed(1)} MB`
  return `${n >= 100 ? Math.round(n) : n.toFixed(1)} KB`
}

const measureLocalCacheSize = async () => {
  try {
    let lsBytes = 0
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i) || ''
      if (k.startsWith('CACHE_') || k.startsWith('EKOEN_') || k.startsWith('ekoen_')) {
        lsBytes += (k.length + (localStorage.getItem(k) || '').length) * 2
      }
    }
    const lsKb = lsBytes / 1024
    const idbKb = await idbEstimateSizeKb()
    cacheSizeKb.value = idbKb > 0
      ? `LS: ${formatStorageUnit(lsKb)} • IDB: ${formatStorageUnit(idbKb)}`
      : `${formatStorageUnit(lsKb)}`
  } catch (_) {
    cacheSizeKb.value = '0.0 KB'
  }
}

const forceCloudPull = () => {
  const email = authStore.user?.email || authStore.user?.username || ''
  if (email && typeof store.pullCloudSettings === 'function') {
    store.pullCloudSettings(email)
    showToast('Pobrano profil ustawień z chmury!')
  } else {
    showToast('Zsynchronizowano lokalny profil użytkownika.')
  }
}

const clearDataSnapshotsOnly = async () => {
  const removed = []
  for (let i = localStorage.length - 1; i >= 0; i--) {
    const k = localStorage.key(i) || ''
    if (k.startsWith('CACHE_')) {
      removed.push(k)
      localStorage.removeItem(k)
    }
  }
  await idbClearAllCache()
  await measureLocalCacheSize()
  showToast('Wyczyszczono bufory danych localStorage i IndexedDB (układ UI zachowany)!')
}

const confirmResetUiLayouts = () => {
  confirmModal.value = {
    show: true,
    message: 'Czy na pewno chcesz zresetować układ kolumn, sortowania i własne zakładki KPI we wszystkich modułach do wartości domyślnych?',
    onConfirm: () => {
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i) || ''
        if (k.endsWith('_UI') || k === PANEL_VIEWS_STORAGE_KEY) {
          localStorage.removeItem(k)
        }
      }
      measureLocalCacheSize()
      showToast('Przywrócono domyślne układy tabel i zakładek KPI!')
    }
  }
}

onMounted(() => {
  updateViewportCheck()
  window.addEventListener('resize', updateViewportCheck)

  store.loadSettings()
  if (!authStore.isDev) {
    store.mainColor = '#58b347'
    store.colorEffect = 'none'
  }

  try {
    const savedExt = JSON.parse(localStorage.getItem(EXTENDED_SETTINGS_KEY) || 'null')
    if (savedExt && typeof savedExt === 'object') {
      extPrefs.value = {
        ...getDefaultExtPrefs(),
        ...savedExt,
        mobileFeatures: { ...getDefaultExtPrefs().mobileFeatures, ...(savedExt.mobileFeatures || {}) },
        alerts: { ...getDefaultExtPrefs().alerts, ...(savedExt.alerts || {}) }
      }
    }
  } catch (_) {}

  const savedMode = localStorage.getItem('ekoen_ui_mode')
  if (savedMode) currentUiMode.value = savedMode
  if (isModernBlockedOnCurrentDevice.value && currentUiMode.value === 'modern') {
    switchGlobalUi('classic')
  }

  try {
    const savedPanels = localStorage.getItem(PANEL_VIEWS_STORAGE_KEY)
    if (savedPanels) panelViews.value = { ...panelViews.value, ...JSON.parse(savedPanels) }

    const logUi = JSON.parse(localStorage.getItem('EKOEN_LOGISTICS_UI') || '{}')
    if (logUi.service_hours) logisticsPrefs.value.service_hours = Number(logUi.service_hours)
    if (logUi.max_daily_hours) logisticsPrefs.value.max_daily_hours = Number(logUi.max_daily_hours)
    if (logUi.accommodation_policy) logisticsPrefs.value.accommodation_policy = logUi.accommodation_policy
    if (logUi.include_return !== undefined) logisticsPrefs.value.include_return = Boolean(logUi.include_return)

    const stoUi = JSON.parse(localStorage.getItem('EKOEN_STORAGE_UI') || '{}')
    if (stoUi.lowStockThreshold !== undefined) storageLowStockThreshold.value = Number(stoUi.lowStockThreshold)

    const staUi = JSON.parse(localStorage.getItem('EKOEN_STATIONS_UI') || '{}')
    if (staUi.active_module) defaultStationsModule.value = staUi.active_module

    const schUi = JSON.parse(localStorage.getItem('EKOEN_SCHEDULE_UI') || '{}')
    scheduleShowWeekends.value = Boolean(schUi.matrix_show_weekend)
  } catch (_) {}

  measureLocalCacheSize()
})

onUnmounted(() => {
  window.removeEventListener('resize', updateViewportCheck)
  store.setActiveFeedbackView('')
})

// =========================================================================
// LOGIKA ARCHIWUM / KOSZA SYSTEMOWEGO (sys_trash — TYLKO DEV)
// =========================================================================
const ticketsStore = useTicketsStore()
const offersStore = useOffersStore()
const billingsStore = useBillingsStore()
const scheduleStore = useScheduleStore()
const stationsStore = useStationsStore()
const mapStore = useMapStore()
const storageStore = useStorageStore()
const techniciansStore = useTechniciansStore()
const analyticsStore = useAnalyticsStore()

const trashItems = ref([])
const isTrashLoading = ref(false)
const isTrashMutating = ref(false)
const trashSearchQuery = ref('')
const trashModuleFilter = ref('ALL')
const selectedTrashIds = ref([])
const expandedTrashId = ref('')

const runTrashGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (typeof google === 'undefined' || !google.script?.run || typeof google.script.run[fnName] !== 'function') {
      resolve({ success: true, items: [], __localSkip: true })
      return
    }
    google.script.run
      .withSuccessHandler((raw) => {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : (raw || { success: false })
          resolve(parsed)
        } catch (e) {
          reject(e)
        }
      })
      .withFailureHandler((err) => reject(err))
      [fnName](...args)
  })

const fetchTrashItems = async (silent = false) => {
  if (!authStore.isDev) return
  if (!silent) isTrashLoading.value = true
  try {
    const res = await runTrashGasCall('getTrashData')
    if (res && res.success !== false && Array.isArray(res.items)) {
      trashItems.value = res.items
      const validIds = new Set(res.items.map(x => x.id))
      selectedTrashIds.value = selectedTrashIds.value.filter(id => validIds.has(id))
    }
  } catch (err) {
    if (!silent) showToast(`Błąd pobierania archiwum: ${err?.message || err}`, 3200)
  } finally {
    isTrashLoading.value = false
  }
}

const trashModuleOptions = computed(() => {
  const counts = new Map()
  const labels = new Map()
  trashItems.value.forEach(it => {
    const key = it.source_table || 'other'
    counts.set(key, (counts.get(key) || 0) + 1)
    labels.set(key, it.module_label || key)
  })
  const opts = [{ id: 'ALL', label: 'Wszystkie moduły', count: trashItems.value.length }]
  Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .forEach(([key, count]) => {
      opts.push({ id: key, label: labels.get(key), count })
    })
  return opts
})

const filteredTrashItems = computed(() => {
  const q = trashSearchQuery.value.toLowerCase().trim()
  return trashItems.value.filter(it => {
    if (trashModuleFilter.value !== 'ALL' && it.source_table !== trashModuleFilter.value) return false
    if (!q) return true
    const actorNice = formatAccountName(it.deleted_by || '')
    const hay = `${it.record_id} ${it.record_label} ${it.deleted_by} ${actorNice} ${it.module_label} ${it.source_table} ${it.deleted_at}`.toLowerCase()
    return hay.includes(q)
  })
})

const isAllVisibleTrashSelected = computed(() =>
  filteredTrashItems.value.length > 0 &&
  filteredTrashItems.value.every(it => selectedTrashIds.value.includes(it.id))
)

const toggleSelectTrashOne = (id) => {
  if (selectedTrashIds.value.includes(id)) {
    selectedTrashIds.value = selectedTrashIds.value.filter(x => x !== id)
  } else {
    selectedTrashIds.value = [...selectedTrashIds.value, id]
  }
}

const toggleSelectAllVisibleTrash = () => {
  const visIds = filteredTrashItems.value.map(it => it.id)
  if (isAllVisibleTrashSelected.value) {
    const visSet = new Set(visIds)
    selectedTrashIds.value = selectedTrashIds.value.filter(id => !visSet.has(id))
  } else {
    selectedTrashIds.value = Array.from(new Set([...selectedTrashIds.value, ...visIds]))
  }
}

const toggleExpandTrashPreview = (id) => {
  expandedTrashId.value = expandedTrashId.value === id ? '' : id
}

const formatTrashDate = (rawIso) => {
  if (!rawIso) return '-'
  const d = new Date(rawIso)
  if (isNaN(d.getTime())) return String(rawIso).slice(0, 19).replace('T', ' ')
  return d.toLocaleString('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const formatTrashActor = (rawActor) => {
  if (!rawActor) return 'Użytkownik systemu'
  return formatAccountName(rawActor) || rawActor
}

const getTrashModuleBadgeClass = (sourceTable) => {
  const dark = isDark.value
  if (sourceTable === 'sys_offers' || sourceTable === 'sys_offer_catalog') {
    return dark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'
  }
  if (sourceTable === 'sys_tickets') {
    return dark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'
  }
  if (sourceTable === 'sys_billings') {
    return dark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
  if (sourceTable === 'sys_calendar_events') {
    return dark ? 'bg-amber-500/15 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'
  }
  return dark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'
}

const refreshStoresAfterRestore = (restoredTables = []) => {
  const tblSet = new Set(restoredTables)
  if (tblSet.has('sys_tickets')) {
    try { localStorage.removeItem('CACHE_TICKETS_EKOEN') } catch (_) {}
    ticketsStore.fetchTicketsData?.(true)
    scheduleStore.fetchScheduleData?.(true)
  }
  if (tblSet.has('sys_offers') || tblSet.has('sys_offer_catalog')) {
    offersStore.fetchOffersData?.(true)
  }
  if (tblSet.has('sys_billings')) {
    billingsStore.fetchBillingsData?.(true)
    ticketsStore.fetchTicketsData?.(true)
  }
  if (tblSet.has('sys_calendar_events')) {
    try { localStorage.removeItem('CACHE_SCHEDULE_DATA') } catch (_) {}
    scheduleStore.fetchScheduleData?.(true)
  }
  if (tblSet.has('sys_stations') || tblSet.has('sys_area')) {
    stationsStore.fetchStationsData?.(true)
    mapStore.fetchMapData?.(true)
  }
  if (tblSet.has('sys_clients')) {
    try { localStorage.removeItem('CACHE_CLIENTS_DATA') } catch (_) {}
  }
  if (tblSet.has('sys_parts')) {
    storageStore.fetchStorageData?.(true)
  }
  if (tblSet.has('sys_technicians')) {
    techniciansStore.fetchTechniciansData?.(true)
    scheduleStore.fetchScheduleData?.(true)
  }
  if (tblSet.has('sys_analytics_models') || tblSet.size > 0) {
    analyticsStore.fetchAnalyticsData?.(true)
  }
}

const restoreTrashSelection = async (idsArray) => {
  const ids = Array.isArray(idsArray) ? [...idsArray] : []
  if (ids.length === 0 || isTrashMutating.value) return

  isTrashMutating.value = true
  try {
    const res = await runTrashGasCall('restoreTrashItems', ids)
    if (res && res.success !== false) {
      const removedSet = new Set(ids)
      trashItems.value = trashItems.value.filter(it => !removedSet.has(it.id))
      selectedTrashIds.value = selectedTrashIds.value.filter(id => !removedSet.has(id))
      if (removedSet.has(expandedTrashId.value)) expandedTrashId.value = ''
      refreshStoresAfterRestore(res.restoredTables || [])
      showToast(`Przywrócono do systemu: ${res.restoredCount ?? ids.length} poz.!`, 2800)
    } else {
      showToast(res?.error || 'Nie udało się przywrócić zaznaczonych pozycji.', 3200)
    }
  } catch (err) {
    showToast(`Błąd przywracania: ${err?.message || err}`, 3200)
  } finally {
    isTrashMutating.value = false
  }
}

const confirmPurgeTrashSelection = (idsArray, customMessage = '') => {
  const ids = Array.isArray(idsArray) ? [...idsArray] : []
  if (ids.length === 0) return

  const isPurgeAll = ids.includes('ALL')
  confirmModal.value = {
    show: true,
    message: customMessage || `Usunąć bezpowrotnie zaznaczone pozycje (${ids.length}) z archiwum sys_trash? Tej operacji nie można cofnąć.`,
    onConfirm: async () => {
      isTrashMutating.value = true
      try {
        const res = await runTrashGasCall('purgeTrashItems', ids)
        if (res && res.success !== false) {
          if (isPurgeAll) {
            trashItems.value = []
            selectedTrashIds.value = []
            expandedTrashId.value = ''
          } else {
            const purgedSet = new Set(ids)
            trashItems.value = trashItems.value.filter(it => !purgedSet.has(it.id))
            selectedTrashIds.value = selectedTrashIds.value.filter(id => !purgedSet.has(id))
            if (purgedSet.has(expandedTrashId.value)) expandedTrashId.value = ''
          }
          showToast(`Trwale usunięto z kosza: ${res.deletedCount ?? ids.length} poz.`)
        } else {
          showToast(res?.error || 'Nie udało się usunąć pozycji z kosza.', 3200)
        }
      } catch (err) {
        showToast(`Błąd usuwania: ${err?.message || err}`, 3200)
      } finally {
        isTrashMutating.value = false
      }
    }
  }
}

// =========================================================================
// LOGIKA CHANGELOGU, CZATU 0 MS ORAZ KASKADY POWIADOMIEŃ
// =========================================================================
const currentUserEmail = computed(() =>
  String(authStore.user?.email || authStore.user?.username || 'uzytkownik@ekoen.pl').trim()
)

const changelogEntries = computed(() => store.changelogEntries || [])
const myFeedbackMessages = computed(() => store.myFeedbackMessages || [])
const feedbackThreads = computed(() => store.feedbackThreads || [])
const isFeedbackLoading = computed(() => store.isFeedbackLoading)
const isSavingChangelog = ref(false)

const changelogSubTab = ref('list') // 'list' | 'inbox' (dla DEV)
const showNewChangelogForm = ref(false)
const newChangelogForm = ref({ version: '', category: 'NOWOŚĆ', title: '', description: '' })

const showUserFeedbackModal = ref(false)
const selectedDevThreadEmail = ref('')
const feedbackDraftText = ref('')
const pendingFeedbackImage = ref(null)
const feedbackFileInputRef = ref(null)
const userChatScrollRef = ref(null)
const devChatScrollRef = ref(null)

const feedbackLightbox = ref({ show: false, src: '', origUrl: '', name: '' })

const openFeedbackLightbox = (msg) => {
  feedbackLightbox.value = {
    show: true,
    src: msg.localPreviewUrl || msg.thumbUrl || msg.imageUrl,
    origUrl: msg.imageUrl || msg.thumbUrl || msg.localPreviewUrl,
    name: msg.imageName || 'Zrzut ekranu'
  }
}

const getThreadUnreadInfo = (email) => {
  const key = String(email || '').toLowerCase().trim()
  return store.unreadByThreadMap?.[key] || { count: 0, isNewThread: false }
}

const sortedFeedbackThreads = computed(() =>
  [...feedbackThreads.value].sort((a, b) => {
    const uA = getThreadUnreadInfo(a.userEmail).count > 0 ? 1 : 0
    const uB = getThreadUnreadInfo(b.userEmail).count > 0 ? 1 : 0
    if (uA !== uB) return uB - uA
    return String(b.lastMessageAt || '').localeCompare(String(a.lastMessageAt || ''))
  })
)

const activeDevThread = computed(() => {
  const needle = selectedDevThreadEmail.value.toLowerCase().trim()
  if (!needle) return null
  return sortedFeedbackThreads.value.find(t => t.userEmail.toLowerCase() === needle) || null
})

const getChangelogCategoryClass = (cat) => {
  const c = String(cat || '').toUpperCase()
  const dark = isDark.value
  if (c.includes('POPRAWK') || c.includes('FIX')) {
    return dark ? 'bg-amber-500/15 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'
  }
  if (c.includes('ULEPSZ')) {
    return dark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'
  }
  return dark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
}

const scrollUserChatToBottom = () => {
  nextTick(() => {
    if (userChatScrollRef.value) {
      userChatScrollRef.value.scrollTop = userChatScrollRef.value.scrollHeight
    }
  })
}

const scrollDevChatToBottom = () => {
  nextTick(() => {
    if (devChatScrollRef.value) {
      devChatScrollRef.value.scrollTop = devChatScrollRef.value.scrollHeight
    }
  })
}

const syncActiveFeedbackPointer = () => {
  if (showUserFeedbackModal.value) {
    store.setActiveFeedbackView('USER_MODAL')
  } else if (
    authStore.isDev &&
    activeTab.value === 'changelog' &&
    changelogSubTab.value === 'inbox' &&
    activeDevThread.value?.userEmail
  ) {
    store.setActiveFeedbackView(`DEV:${activeDevThread.value.userEmail.toLowerCase()}`)
  } else {
    store.setActiveFeedbackView('')
  }
}

const openUserFeedbackModal = () => {
  showUserFeedbackModal.value = true
  store.fetchFeedbackHub(true, false)
  syncActiveFeedbackPointer()
  scrollUserChatToBottom()
}

const switchDevChangelogSubTab = (sub) => {
  changelogSubTab.value = sub
  if (sub === 'inbox') {
    // Gdy wszystko przeczytane i nic nie wybrano -> pokaż pierwszy wątek; gdy są nowe -> pozwól kliknąć na liście z plakietką NOWY CZAT / Nowe: X
    if (!selectedDevThreadEmail.value && store.totalFeedbackUnread === 0 && sortedFeedbackThreads.value.length > 0) {
      selectedDevThreadEmail.value = sortedFeedbackThreads.value[0].userEmail
    }
    scrollDevChatToBottom()
  }
  syncActiveFeedbackPointer()
}

const selectDevFeedbackThread = (email) => {
  selectedDevThreadEmail.value = email
  syncActiveFeedbackPointer()
  scrollDevChatToBottom()
}

watch(showUserFeedbackModal, () => {
  syncActiveFeedbackPointer()
})

watch(() => myFeedbackMessages.value.length, () => {
  if (showUserFeedbackModal.value) scrollUserChatToBottom()
})

watch(() => activeDevThread.value?.messages?.length, () => {
  if (activeTab.value === 'changelog' && changelogSubTab.value === 'inbox') {
    scrollDevChatToBottom()
  }
})

// Szybka kompresja wklejonego zrzutu (max 1280px) dla natychmiastowego transferu
const compressImageBlobToDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Nie udało się odczytać obrazka.'))
    reader.onload = (ev) => {
      const rawDataUrl = ev.target?.result
      const img = new Image()
      img.onload = () => {
        try {
          const maxDim = 1280
          let w = img.width
          let h = img.height
          if (w > maxDim || h > maxDim) {
            const ratio = Math.min(maxDim / w, maxDim / h)
            w = Math.round(w * ratio)
            h = Math.round(h * ratio)
          }
          const canvas = document.createElement('canvas')
          canvas.width = w
          canvas.height = h
          const ctx = canvas.getContext('2d')
          ctx.drawImage(img, 0, 0, w, h)
          const outMime = file.type === 'image/png' && file.size < 250000 ? 'image/png' : 'image/jpeg'
          const outUrl = canvas.toDataURL(outMime, 0.80)
          resolve({
            dataUrl: outUrl,
            mimeType: outMime,
            name: file.name || `screen_${Date.now()}.${outMime === 'image/png' ? 'png' : 'jpg'}`
          })
        } catch (_) {
          resolve({
            dataUrl: rawDataUrl,
            mimeType: file.type || 'image/png',
            name: file.name || `screen_${Date.now()}.png`
          })
        }
      }
      img.onerror = () => resolve({
        dataUrl: rawDataUrl,
        mimeType: file.type || 'image/png',
        name: file.name || `screen_${Date.now()}.png`
      })
      img.src = rawDataUrl
    }
    reader.readAsDataURL(file)
  })

const attachFeedbackImageFile = async (file) => {
  if (!file || !String(file.type || '').startsWith('image/')) {
    showToast('Możesz załączyć wyłącznie pliki graficzne (PNG, JPG, WebP).', 2800)
    return
  }
  try {
    pendingFeedbackImage.value = await compressImageBlobToDataUrl(file)
  } catch (err) {
    showToast(err?.message || 'Nie udało się wczytać obrazka.', 3000)
  }
}

const handleFeedbackPaste = (e) => {
  const items = e.clipboardData?.items
  if (!items) return
  for (let i = 0; i < items.length; i++) {
    if (items[i].type && items[i].type.startsWith('image/')) {
      const blob = items[i].getAsFile()
      if (blob) {
        e.preventDefault()
        attachFeedbackImageFile(blob)
      }
      break
    }
  }
}

const handleFeedbackDrop = (e) => {
  const file = e.dataTransfer?.files?.[0]
  if (file && String(file.type || '').startsWith('image/')) {
    attachFeedbackImageFile(file)
  }
}

const triggerFeedbackImagePicker = () => {
  if (feedbackFileInputRef.value) {
    feedbackFileInputRef.value.value = ''
    feedbackFileInputRef.value.click()
  }
}

const handleFeedbackFileSelect = (e) => {
  const file = e.target?.files?.[0]
  if (file) attachFeedbackImageFile(file)
}

const submitChangelogEntry = async () => {
  if (!newChangelogForm.value.title.trim() || isSavingChangelog.value) return
  isSavingChangelog.value = true
  try {
    const res = await store.publishChangelogEntry(newChangelogForm.value)
    if (res && res.success !== false) {
      newChangelogForm.value = { version: '', category: 'NOWOŚĆ', title: '', description: '' }
      showNewChangelogForm.value = false
      showToast('Dodano nowy wpis do Changelogu!')
    } else {
      showToast(res?.error || 'Nie udało się zapisać wpisu w Changelogu.', 3200)
    }
  } catch (err) {
    showToast(`Błąd zapisu Changelogu: ${err?.message || err}`, 3200)
  } finally {
    isSavingChangelog.value = false
  }
}

// Wysyłka w 0 ms — pole czyści się od ręki, dymek wpada natychmiast, a zapis do GAS leci w tle
const submitFeedbackMessage = (senderRole, targetEmail) => {
  const cleanText = feedbackDraftText.value.trim()
  const imgObj = pendingFeedbackImage.value
  if ((!cleanText && !imgObj) || !targetEmail) return

  feedbackDraftText.value = ''
  pendingFeedbackImage.value = null

  store.sendChatFeedbackOptimistic({
    senderRole,
    targetEmail,
    text: cleanText,
    imageObj: imgObj,
    onError: (err) => {
      showToast(`Nie udało się wysłać wiadomości: ${err?.message || err}`, 3400)
    }
  })

  if (senderRole === 'DEV') scrollDevChatToBottom()
  else scrollUserChatToBottom()
}

const activeTab = ref('appearance')

const consumePendingFeedbackJump = () => {
  const jmp = store.pendingFeedbackJump
  if (!jmp) return
  store.pendingFeedbackJump = null

  activeTab.value = 'changelog'
  if (authStore.isDev) {
    changelogSubTab.value = 'inbox'
    if (jmp.threadEmail) {
      selectedDevThreadEmail.value = jmp.threadEmail
    }
    syncActiveFeedbackPointer()
    scrollDevChatToBottom()
  } else {
    openUserFeedbackModal()
  }
}

watch(() => store.pendingFeedbackJump, (jmp) => {
  if (jmp) consumePendingFeedbackJump()
})

watch(activeTab, (tabId) => {
  if (tabId === 'trash' && authStore.isDev) {
    fetchTrashItems(false)
  } else if (tabId === 'changelog') {
    store.fetchFeedbackHub(true, false)
  } else if (tabId === 'navigation' && (!techniciansStore.technicians || techniciansStore.technicians.length === 0)) {
    techniciansStore.fetchTechniciansData?.(true)
  }
  syncActiveFeedbackPointer()
})

if (authStore.isDev) {
  fetchTrashItems(true)
}
store.initFeedbackSync()
consumePendingFeedbackJump()

const tabs = computed(() => {
  const unreadTotal = store.totalFeedbackUnread

  const base = [
    {
      id: 'appearance',
      name: 'Wygląd i Układ',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93l2.83 2.83"/><path d="M16.24 16.24l2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07l2.83-2.83"/><path d="M16.24 7.76l2.83-2.83"/></svg>'
    },
    {
      id: 'mobile',
      name: 'Tryb Terenowy',
      badge: 'Mockup',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>'
    },
    {
      id: 'navigation',
      name: 'Nawigacja i Moduły',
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
    },
    {
      id: 'changelog',
      name: 'Changelog i Feedback',
      badge: unreadTotal > 0 ? String(unreadTotal) : '',
      alertBadge: unreadTotal > 0,
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>'
    }
  ]

  if (authStore.isDev) {
    base.push({
      id: 'trash',
      name: 'Archiwum / Kosz',
      badge: trashItems.value.length > 0 ? String(trashItems.value.length) : 'DEV',
      icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>'
    })
  }

  return base
})
</script>

<style scoped>
.animate-fadeIn { animation: fadeIn 0.2s ease-out; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }

.ps-color-slider {
  -webkit-appearance: none;
  appearance: none;
  height: 11px;
  border-radius: 9999px;
  outline: none;
  border: 1px solid rgba(15, 23, 42, 0.14);
}
.ps-color-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background: #ffffff;
  border: 3px solid var(--acc);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.38);
  cursor: pointer;
  transition: transform 0.12s ease;
}
.ps-color-slider::-webkit-slider-thumb:hover {
  transform: scale(1.12);
}
.ps-color-slider::-moz-range-thumb {
  width: 18px;
  height: 18px;
  border-radius: 9999px;
  background: #ffffff;
  border: 3px solid var(--acc);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.38);
  cursor: pointer;
}

.settings-range {
  -webkit-appearance: none;
  appearance: none;
  height: 5px;
  border-radius: 9999px;
  outline: none;
}
.settings-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 15px;
  height: 15px;
  border-radius: 9999px;
  background: var(--acc);
  border: 2.5px solid #ffffff;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.28);
  cursor: pointer;
  transition: transform 0.15s ease;
}
.settings-range::-webkit-slider-thumb:hover {
  transform: scale(1.12);
}
.settings-range::-moz-range-thumb {
  width: 15px;
  height: 15px;
  border-radius: 9999px;
  background: var(--acc);
  border: 2.5px solid #ffffff;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.28);
  cursor: pointer;
}

.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }

@keyframes settingsPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes settingsBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.settings-card) { animation: settingsPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.settings-card) { animation: settingsBreathe 5s ease-in-out infinite; }
</style>