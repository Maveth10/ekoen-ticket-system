<template>
  <!-- GŁÓWNY WRAPPER: BOTTOM SHEET NA <1024px / PŁYWAJĄCY PANEL NA PC -->
  <div
    v-if="isOpen"
    :style="accentCssVars"
    class="absolute inset-x-0 bottom-0 top-auto lg:top-20 lg:left-6 lg:right-auto lg:bottom-auto z-[440] lg:z-30 pointer-events-none flex flex-col items-center lg:items-start justify-end lg:justify-start font-sans"
  >
    <div
      class="w-full sm:max-w-lg lg:w-[385px] rounded-t-3xl lg:rounded-[22px] border-t lg:border backdrop-blur-2xl shadow-[0_-16px_40px_rgba(0,0,0,0.35)] lg:shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)] flex flex-col overflow-hidden pointer-events-auto transition-all duration-250"
      :class="[
        isDark ? 'bg-slate-900/96 border-slate-700 text-slate-100' : 'bg-white/96 border-slate-200 text-slate-800',
        isDrawingActive && isMobileMinimized ? 'max-h-[116px] lg:max-h-[82vh]' : 'max-h-[68dvh] lg:max-h-[82vh]'
      ]"
    >
      <!-- Uchwyt dotykowego zwijania na mobile (< 1024px) -->
      <div
        class="lg:hidden pt-2 pb-1 flex items-center justify-center shrink-0 cursor-pointer touch-none"
        @click="isDrawingActive ? (isMobileMinimized = !isMobileMinimized) : null"
        @touchstart.passive="onEditorTouchStart"
        @touchend.passive="onEditorTouchEnd"
      >
        <div class="w-11 h-1.5 rounded-full" :class="isDark ? 'bg-slate-700' : 'bg-slate-300'"></div>
      </div>

      <!-- Nieblokujący baner informacyjny / walidacji (zamiast alert()) -->
      <div
        v-if="editorNotice"
        class="mx-4 mt-2 px-3 py-2 rounded-xl border border-amber-500/35 bg-amber-500/15 text-amber-500 text-[11px] font-bold flex items-center justify-between gap-2 shrink-0"
      >
        <span>{{ editorNotice }}</span>
        <button type="button" @click="editorNotice = ''" class="font-black cursor-pointer">✕</button>
      </div>

      <!-- ================================================================ -->
      <!-- WIDOK 1: AKTYWNE RYSOWANIE TERYTORIUM                            -->
      <!-- ================================================================ -->
      <div v-if="isDrawingActive" class="px-4 pb-3.5 pt-2 lg:p-5 flex flex-col overflow-y-auto custom-scrollbar">
        <div class="flex items-center justify-between gap-2 pb-2.5 border-b shrink-0" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <div class="flex items-center gap-2 min-w-0">
            <span
              class="w-3 h-3 rounded-full shrink-0 border border-black/15"
              :style="{ backgroundColor: activeDrawContext?.color || activeAccentHex }"
            ></span>
            <h3 class="font-black text-xs sm:text-sm truncate uppercase tracking-wider">
              {{ activeDrawContext?.techName || 'Ustawianie terytorium' }}
            </h3>
            <span
              v-if="drawMethod === 'click' && selectedRegionIds.size > 0"
              class="px-1.5 py-0.5 rounded-md text-[9.5px] font-mono font-black bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] shrink-0"
            >
              {{ selectedRegionIds.size }} reg.
            </span>
          </div>

          <button
            type="button"
            @click="isMobileMinimized = !isMobileMinimized"
            class="lg:hidden px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
          >
            {{ isMobileMinimized ? 'Opcje ▲' : 'Mapa ▼' }}
          </button>
        </div>

        <!-- Narzędzia rysowania (ukrywane na mobile po kliknięciu "Mapa ▼", zawsze widoczne na PC) -->
        <div v-show="!isMobileMinimized || !isBelowLg" class="pt-3 space-y-3">
          <!-- Tryb narzędzia -->
          <div
            class="grid grid-cols-3 gap-1 p-1 rounded-xl border"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200/70'"
          >
            <button
              type="button"
              @click="setDrawMethod('edit')"
              class="text-[9.5px] uppercase tracking-wider font-black py-2 rounded-lg transition-all cursor-pointer"
              :class="drawMethod === 'edit'
                ? (isDark ? 'bg-slate-800 text-[var(--acc)] shadow-xs' : 'bg-white text-[var(--acc)] shadow-xs')
                : 'text-slate-400 hover:text-slate-200'"
            >
              Wskaźnik
            </button>
            <button
              type="button"
              @click="setDrawMethod('manual')"
              class="text-[9.5px] uppercase tracking-wider font-black py-2 rounded-lg transition-all cursor-pointer"
              :class="drawMethod === 'manual'
                ? (isDark ? 'bg-slate-800 text-[var(--acc)] shadow-xs' : 'bg-white text-[var(--acc)] shadow-xs')
                : 'text-slate-400 hover:text-slate-200'"
            >
              Rysuj
            </button>
            <button
              type="button"
              @click="setDrawMethod('click')"
              class="text-[9.5px] uppercase tracking-wider font-black py-2 rounded-lg transition-all cursor-pointer"
              :class="drawMethod === 'click'
                ? (isDark ? 'bg-slate-800 text-[var(--acc)] shadow-xs' : 'bg-white text-[var(--acc)] shadow-xs')
                : 'text-slate-400 hover:text-slate-200'"
            >
              Regiony
            </button>
          </div>

          <!-- Operacja logiczna na strefie -->
          <div>
            <label class="text-[9px] font-black text-slate-400 uppercase tracking-widest pl-1 mb-1.5 block">
              Wpływ na Twoją strefę
            </label>
            <div class="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                @click="setDrawOperation('union')"
                class="py-2 rounded-xl text-[9.5px] uppercase tracking-wider font-black border transition-all cursor-pointer"
                :class="drawOperation === 'union'
                  ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                  : (isDark ? 'border-slate-700 bg-slate-800/70 text-slate-400' : 'border-slate-200 bg-white text-slate-500')"
              >
                + Dodaj
              </button>
              <button
                type="button"
                @click="setDrawOperation('difference')"
                class="py-2 rounded-xl text-[9.5px] uppercase tracking-wider font-black border transition-all cursor-pointer"
                :class="drawOperation === 'difference'
                  ? (isDark ? 'border-rose-500 bg-rose-500/15 text-rose-300' : 'border-rose-500 bg-rose-50 text-rose-600')
                  : (isDark ? 'border-slate-700 bg-slate-800/70 text-slate-400' : 'border-slate-200 bg-white text-slate-500')"
              >
                − Wyklucz
              </button>
              <button
                type="button"
                @click="setDrawOperation('intersect')"
                class="py-2 rounded-xl text-[9.5px] uppercase tracking-wider font-black border transition-all cursor-pointer"
                :class="drawOperation === 'intersect'
                  ? (isDark ? 'border-sky-500 bg-sky-500/15 text-sky-300' : 'border-sky-500 bg-sky-50 text-sky-600')
                  : (isDark ? 'border-slate-700 bg-slate-800/70 text-slate-400' : 'border-slate-200 bg-white text-slate-500')"
              >
                ∩ Wspólna
              </button>
            </div>
          </div>

          <!-- Szybkie akcje dla trybu Regiony lub Rysuj -->
          <div
            class="p-3 rounded-xl border text-[10.5px] leading-relaxed space-y-2"
            :class="isDark ? 'bg-[#0b1120]/80 border-slate-800 text-slate-300' : 'bg-emerald-50/70 border-emerald-200/80 text-emerald-950'"
          >
            <template v-if="drawMethod === 'click'">
              <div>
                <b>Województwa:</b> 1× klik w środek lub we wspólną granicę.<br />
                <b>Państwa:</b> 2× klik granicy kraju = cały kraj • 1× klik wspólnej granicy 2 państw = oba kraje.
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  @click="selectCountriesBulk(['PL'])"
                  class="flex-1 py-1.5 px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-[var(--acc)] hover:border-[var(--acc)]' : 'bg-white border-emerald-200 text-[var(--acc)] hover:bg-emerald-100/60'"
                >
                  + Cała Polska
                </button>
                <button
                  v-if="hasSlovakiaRegions"
                  type="button"
                  @click="selectCountriesBulk(['SK'])"
                  class="flex-1 py-1.5 px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-sky-400 hover:border-sky-400' : 'bg-white border-sky-200 text-sky-700 hover:bg-sky-50'"
                >
                  + Słowacja
                </button>
                <button
                  v-if="selectedRegionIds.size > 0"
                  type="button"
                  @click="clearSelectedRegions"
                  class="py-1.5 px-2.5 rounded-lg border text-[10px] font-black uppercase text-rose-500 cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-rose-200'"
                >
                  Wyczyść
                </button>
              </div>
            </template>

            <template v-else-if="drawMethod === 'manual'">
              <div class="flex items-center justify-between gap-2">
                <span>
                  Dotykaj mapy, aby stawiać punkty (<b>{{ currentSketchPts.length }} pkt</b><template v-if="manualPolygons.length > 0">, zamknięte: {{ manualPolygons.length }}</template>).
                </span>
              </div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  :disabled="currentSketchPts.length === 0"
                  @click="undoManualVertex"
                  class="px-2.5 py-1.5 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer disabled:opacity-40"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  ↶ Cofnij pkt
                </button>
                <button
                  v-if="currentSketchPts.length >= 3"
                  type="button"
                  @click="finishCurrentManualLoop"
                  class="px-2.5 py-1.5 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-[var(--acc)]' : 'bg-white border-emerald-200 text-[var(--acc)]'"
                >
                  + Kolejna figura
                </button>
                <button
                  v-if="currentSketchPts.length > 0 || manualPolygons.length > 0"
                  type="button"
                  @click="resetManualSketch"
                  class="ml-auto px-2.5 py-1.5 rounded-lg border text-[9.5px] font-black uppercase text-rose-500 cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                >
                  Resetuj
                </button>
              </div>
            </template>

            <template v-else>
              <span>Kliknij istniejący wielokąt na mapie, aby przesuwać jego wierzchołki.</span>
            </template>
          </div>
        </div>

        <!-- Pasek zapisu zawsze pod ręką (także w trybie zminimalizowanym na mobile) -->
        <div
          class="flex gap-2 pt-2.5 mt-2.5 border-t shrink-0"
          :class="isDark ? 'border-slate-800' : 'border-slate-100'"
        >
          <button
            type="button"
            @click="cancelDrawing"
            class="flex-1 py-2.5 px-3 rounded-xl border font-extrabold text-xs uppercase tracking-wider transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
          >
            Anuluj
          </button>
          <button
            type="button"
            @click="saveDrawing"
            :disabled="isSaving"
            class="flex-1 flex items-center justify-center gap-2 text-white font-black py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all bg-[var(--acc)] hover:brightness-95 disabled:opacity-50 cursor-pointer shadow-md"
          >
            {{ isSaving ? 'Zapis...' : 'Zapisz strefę' }}
          </button>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- WIDOK 2: KREATOR NOWEGO OBSZARU ANALITYCZNEGO                    -->
      <!-- ================================================================ -->
      <div v-else-if="isCreatingNew" class="p-4 lg:p-5 flex flex-col">
        <div class="flex justify-between items-center mb-4 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <h3 class="font-black text-xs sm:text-sm uppercase tracking-widest">Nowy obszar analityczny</h3>
          <button
            type="button"
            @click="isCreatingNew = false"
            class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer"
            :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
          >✕</button>
        </div>

        <div class="space-y-3.5 mb-4">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa obszaru *</label>
            <input
              type="text"
              v-model="newName"
              @keydown.enter.prevent="initStartDrawingNew"
              placeholder="Np. Korytarz A2 / Polska Zachodnia..."
              class="w-full h-10 px-3.5 border rounded-xl text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
            />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kolor na mapie</label>
            <div
              class="flex items-center justify-between gap-2 border rounded-xl px-2.5 h-10"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
            >
              <div class="flex items-center gap-2">
                <input type="color" v-model="newColor" class="w-7 h-7 rounded-lg border-none bg-transparent cursor-pointer p-0" />
                <span class="text-xs font-mono font-black uppercase" :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ newColor }}</span>
              </div>
              <div class="flex items-center gap-1.5">
                <button
                  v-for="sw in ['#58b347', '#0284c7', '#2563eb', '#7c3aed', '#d97706', '#e11d48']"
                  :key="sw"
                  type="button"
                  @click="newColor = sw"
                  class="w-5 h-5 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                  :style="{ backgroundColor: sw }"
                ></button>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          @click="initStartDrawingNew"
          class="w-full py-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white font-black text-xs uppercase tracking-widest shadow-md cursor-pointer transition-all"
        >
          Utwórz i narysuj strefę
        </button>
      </div>

      <!-- ================================================================ -->
      <!-- WIDOK 3: SZCZEGÓŁY WYBRANEGO TECHNIKA / OBSZARU                  -->
      <!-- ================================================================ -->
      <div v-else-if="selectedItemData" class="p-4 lg:p-5 flex flex-col min-h-0 flex-1">
        <div class="flex items-center justify-between gap-2 mb-4 border-b pb-3 shrink-0" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              @click="selectedItem = null"
              class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-[var(--acc)] shrink-0 cursor-pointer"
              :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m15 18-6-6 6-6"/></svg>
            </button>
            <span class="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15" :style="{ backgroundColor: selectedItemData.color }"></span>
            <h3 class="font-black text-xs sm:text-sm truncate uppercase tracking-wider">{{ selectedItem }}</h3>
          </div>

          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 shrink-0 cursor-pointer"
            :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
          >✕</button>
        </div>

        <div
          v-if="selectedItemData.zones.length === 0"
          class="text-center border p-5 rounded-2xl space-y-3"
          :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <p class="text-xs text-slate-400 font-semibold">Ten obiekt nie ma jeszcze przypisanego terytorium na mapie.</p>
          <button
            type="button"
            @click="startEditing(selectedItemData.id, false)"
            class="w-full py-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white font-black text-xs uppercase tracking-widest shadow-md flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Narysuj strefę</span>
          </button>
        </div>

        <div v-else class="overflow-y-auto space-y-2.5 pr-1 custom-scrollbar">
          <div
            v-for="zone in selectedItemData.zones"
            :key="zone.id"
            class="border p-3.5 rounded-2xl space-y-3"
            :class="isDark ? 'bg-[#0b1120]/75 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
          >
            <div class="flex justify-between items-center gap-2">
              <div>
                <div class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aktywny obrys na mapie</div>
                <div class="text-xs font-extrabold text-[var(--acc)] mt-0.5">{{ getZoneStats(selectedItemData) }}</div>
              </div>
              <div class="flex gap-1.5">
                <button
                  type="button"
                  @click="startEditing(zone, false)"
                  class="w-9 h-9 rounded-xl border flex items-center justify-center text-[var(--acc)] hover:bg-[var(--acc-soft)] cursor-pointer transition-colors"
                  :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'"
                  title="Edytuj wierzchołki strefy"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                </button>
                <button
                  type="button"
                  @click="$emit('deleteSector', zone.id, currentTargetType)"
                  class="w-9 h-9 rounded-xl border flex items-center justify-center text-amber-500 hover:bg-amber-500/15 cursor-pointer transition-colors"
                  :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-slate-50'"
                  title="Wyczyść obrys z mapy"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                </button>
              </div>
            </div>

            <button
              type="button"
              @click="startEditing(zone, true)"
              class="w-full py-2.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            >
              <span>+ Doklej lub wytnij regiony</span>
            </button>
          </div>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- WIDOK 4: LISTA GŁÓWNA TECHNIKÓW I REGIONÓW                       -->
      <!-- ================================================================ -->
      <div v-else class="p-4 lg:p-5 flex flex-col min-h-0 flex-1">
        <div class="flex justify-between items-center mb-3 border-b pb-2.5 shrink-0" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
          <h3 class="font-black text-xs sm:text-sm flex items-center gap-2 uppercase tracking-widest">
            <svg class="w-4 h-4 text-[var(--acc)] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" x2="9" y1="3" y2="18"/><line x1="15" x2="15" y1="6" y2="21"/></svg>
            <span>Edytor Terytoriów</span>
          </h3>
          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
            :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
          >✕</button>
        </div>

        <!-- Zakładki Technicy / Regiony -->
        <div
          class="grid grid-cols-2 gap-1 p-1 rounded-xl border mb-3 shrink-0"
          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200/70'"
        >
          <button
            type="button"
            @click="activeTab = 'technicians'"
            class="text-[10.5px] uppercase tracking-wider font-black py-2 rounded-lg transition-all cursor-pointer"
            :class="activeTab === 'technicians'
              ? (isDark ? 'bg-slate-800 text-[var(--acc)] shadow-xs' : 'bg-white text-[var(--acc)] shadow-xs')
              : 'text-slate-400 hover:text-slate-200'"
          >
            Technicy ({{ (sectors || []).length }})
          </button>
          <button
            type="button"
            @click="activeTab = 'regions'"
            class="text-[10.5px] uppercase tracking-wider font-black py-2 rounded-lg transition-all cursor-pointer"
            :class="activeTab === 'regions'
              ? (isDark ? 'bg-slate-800 text-[var(--acc)] shadow-xs' : 'bg-white text-[var(--acc)] shadow-xs')
              : 'text-slate-400 hover:text-slate-200'"
          >
            Obszary ({{ (regions || []).length }})
          </button>
        </div>

        <!-- Szukajka + Przycisk nowego obszaru -->
        <div class="flex items-center gap-2 mb-3 shrink-0">
          <input
            v-model="searchQuery"
            type="search"
            inputmode="search"
            :placeholder="activeTab === 'technicians' ? 'Szukaj technika...' : 'Szukaj obszaru...'"
            class="flex-1 min-w-0 h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
          />
          <button
            v-if="activeTab === 'regions'"
            type="button"
            @click="openNewAreaCreator"
            class="h-9 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white font-black text-[10.5px] uppercase tracking-wider shrink-0 cursor-pointer shadow-xs"
          >
            + Nowy obszar
          </button>
        </div>

        <div
          v-if="filteredGroupedEntries.length === 0"
          class="text-[11px] text-slate-400 p-5 text-center rounded-2xl border border-dashed font-bold uppercase tracking-wider"
          :class="isDark ? 'border-slate-800 bg-[#0b1120]/40' : 'border-slate-200 bg-slate-50'"
        >
          Brak pozycji do wyświetlenia.
        </div>

        <div v-else class="overflow-y-auto space-y-2 pr-1 custom-scrollbar flex-1 min-h-0">
          <div
            v-for="([name, data], idx) in filteredGroupedEntries"
            :key="name"
            class="flex justify-between items-center border p-2.5 rounded-xl hover:border-[var(--acc)] transition-colors"
            :class="isDark
              ? (idx % 2 === 0 ? 'bg-[#0b1120]/80 border-slate-800' : 'bg-slate-800/75 border-slate-700')
              : (idx % 2 === 0 ? 'bg-white border-slate-200 shadow-2xs' : 'bg-slate-100/80 border-slate-200')"
          >
            <div
              class="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
              @click="$emit('toggleVisibility', data.id, currentTargetType)"
              title="Dotknij, aby pokazać lub ukryć strefę na mapie"
            >
              <div
                class="w-3.5 h-3.5 rounded-full shrink-0 border border-black/15 transition-opacity"
                :class="isItemHidden(data.id) ? 'opacity-25' : 'opacity-100'"
                :style="{ backgroundColor: data.color }"
              ></div>
              <div class="min-w-0" :class="isItemHidden(data.id) ? 'opacity-45' : 'opacity-100'">
                <div class="text-xs font-black truncate uppercase tracking-wider">{{ name }}</div>
                <div
                  class="text-[9.5px] font-bold mt-0.5 uppercase tracking-wider truncate"
                  :class="data.zones.length > 0 ? 'text-[var(--acc)]' : 'text-slate-400'"
                >
                  {{ getZoneStats(data) }}
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1 shrink-0 ml-2">
              <button
                type="button"
                @click="selectedItem = name"
                class="w-8 h-8 rounded-lg border flex items-center justify-center text-slate-400 hover:text-[var(--acc)] hover:border-[var(--acc)] transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                title="Edytuj lub narysuj strefę"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              </button>

              <button
                v-if="activeTab === 'regions'"
                type="button"
                @click.stop="$emit('hardDeleteEntity', data.id, 'area')"
                class="w-8 h-8 rounded-lg border flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-400 transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                title="Usuń obszar analityczny z bazy"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
              <button
                v-else-if="data.zones.length > 0"
                type="button"
                @click.stop="$emit('deleteSector', data.id, 'technician')"
                class="w-8 h-8 rounded-lg border flex items-center justify-center text-slate-400 hover:text-amber-500 hover:border-amber-400 transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                title="Wyczyść obrys strefy tego technika"
              >
                <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import * as turf from '@turf/turf'
import { useMapStore } from '../stores/useMapStore'
import { useModalIntelligence } from './useModalIntelligence'

const props = defineProps({
  isOpen: Boolean,
  initialTab: { type: String, default: 'technicians' },
  sectors: { type: Array, default: () => [] },
  regions: { type: Array, default: () => [] },
  hiddenTechs: { type: [Set, Array], default: () => new Set() },
  hiddenAreas: { type: [Set, Array], default: () => new Set() },
  stations: { type: Array, default: () => [] },

  mapInstance: { type: Object, default: null },
  drawInstance: { type: Object, default: null },
  cachedRegionsFeatures: { type: Array, default: () => [] },
  countryPolygons: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'close', 'deleteSector', 'hardDeleteEntity', 'toggleVisibility', 'createNewArea',
  'drawingStateChanged', 'refreshData', 'savingStateChanged'
])

const mapStore = useMapStore()
const { isDark, activeAccentHex, accentCssVars } = useModalIntelligence()

const isBelowLg = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)
const isMobileMinimized = ref(false)
const searchQuery = ref('')
const editorNotice = ref('')
let noticeTimer = null

const notifyEditor = (msg, duration = 3600) => {
  editorNotice.value = msg
  if (noticeTimer) clearTimeout(noticeTimer)
  if (duration > 0) {
    noticeTimer = setTimeout(() => { editorNotice.value = '' }, duration)
  }
}

let editorTouchStartY = 0
const onEditorTouchStart = (e) => {
  editorTouchStartY = e.touches?.[0]?.clientY || 0
}
const onEditorTouchEnd = (e) => {
  const endY = e.changedTouches?.[0]?.clientY || 0
  if (!editorTouchStartY || !endY) return
  const dy = endY - editorTouchStartY
  editorTouchStartY = 0
  if (dy > 46) {
    if (isDrawingActive.value) isMobileMinimized.value = true
    else if (isCreatingNew.value) isCreatingNew.value = false
    else if (selectedItem.value) selectedItem.value = null
    else emit('close')
  } else if (dy < -32 && isDrawingActive.value) {
    isMobileMinimized.value = false
  }
}

const handleEditorResize = () => {
  if (typeof window === 'undefined') return
  isBelowLg.value = window.innerWidth < 1024
  if (!isBelowLg.value) isMobileMinimized.value = false
}

const activeTab = ref('technicians')
const selectedItem = ref(null)
const isCreatingNew = ref(false)
const newName = ref('')
const newColor = ref('#58b347')

const isDrawingActive = ref(false)
const drawMethod = ref('click')
const drawOperation = ref('union')
const activeDrawContext = ref(null)
const selectedRegionIds = ref(new Set())
const baseEditGeom = ref(null)
const isSaving = ref(false)

const hasSlovakiaRegions = computed(() =>
  (props.cachedRegionsFeatures || []).some(f => f?.properties?.countryCode === 'SK')
)

const geoLog = (msg, data) => {
  console.log('%c[SECTOR EDITOR] ' + msg, 'background: #3b82f6; color: #fff; font-weight: bold; padding: 2px 5px; border-radius: 3px;', data !== undefined ? data : '')
}

// ZOPTYMALIZOWANY SILNIK TURF.JS Z ADAPTACYJNĄ KOMPRESJĄ (BEZ ZDUPLIKOWANYCH KLUCZY)
const SpatialEngine = {
  toSingleFeature(obj) {
    if (!obj) return null
    const fc = obj.type === 'FeatureCollection' ? obj : turf.featureCollection([obj.type === 'Feature' ? obj : turf.feature(obj)])
    if (!fc.features || fc.features.length === 0) return null
    return turf.combine(fc).features[0]
  },

  ensureMultiPolygon(geometry) {
    if (!geometry) return null
    if (geometry.type === 'Polygon') return { type: 'MultiPolygon', coordinates: [geometry.coordinates] }
    if (geometry.type === 'Feature') return this.ensureMultiPolygon(geometry.geometry)
    if (geometry.type === 'FeatureCollection') return this.ensureMultiPolygon(turf.combine(geometry).features[0])
    return geometry
  },

  ensureSingleFeature(poly) {
    if (!poly) return null
    if (poly.type === 'FeatureCollection') {
      if (poly.features.length === 0) return null
      if (poly.features.length === 1) return poly.features[0]
      return this.fastCombine(poly.features)
    }
    return poly
  },

  fastCombine(features) {
    if (!features || features.length === 0) return null
    if (features.length === 1) return features[0]
    try {
      return turf.combine(turf.featureCollection(features)).features[0]
    } catch (_) {
      return features[0]
    }
  },

  safeGeom(poly) {
    if (!poly) return null
    const single = this.ensureSingleFeature(poly)
    if (!single) return null
    try {
      return turf.buffer(single, 0)
    } catch (_) {
      return single
    }
  },

  removeTinyHoles(feature, maxHoleAreaSqm = 50000000) {
    if (!feature || !feature.geometry) return feature
    try {
      const clone = JSON.parse(JSON.stringify(feature))
      const geom = clone.geometry

      const cleanRings = (rings) => {
        if (!rings || rings.length === 0) return []
        const exterior = rings[0]
        const validHoles = []
        for (let i = 1; i < rings.length; i++) {
          try {
            const ring = rings[i]
            if (ring.length >= 4) {
              const holePoly = turf.polygon([ring])
              if (turf.area(holePoly) > maxHoleAreaSqm) validHoles.push(ring)
            }
          } catch (_) {}
        }
        return [exterior, ...validHoles]
      }

      if (geom.type === 'Polygon') {
        geom.coordinates = cleanRings(geom.coordinates)
      } else if (geom.type === 'MultiPolygon') {
        geom.coordinates = geom.coordinates.map(polyRings => cleanRings(polyRings))
      }
      return clone
    } catch (_) {
      return feature
    }
  },

  solidify(features, expandKm = 0, minHoleSqm = 50000000) {
    if (!features || features.length === 0) return null
    if (features.length === 1 && expandKm <= 0) return features[0]
    try {
      const fc = turf.featureCollection(features.map(f => {
        const clone = JSON.parse(JSON.stringify(f.type === 'Feature' ? f : turf.feature(f)))
        clone.properties = { dissolveId: 1 }
        return clone
      }))

      let dissolved
      if (expandKm > 0) {
        const buffered = turf.buffer(fc, expandKm, { units: 'kilometers' })
        dissolved = turf.dissolve(buffered, { propertyName: 'dissolveId' })
        const combinedDissolved = this.ensureSingleFeature(dissolved)
        if (!combinedDissolved) return null
        const solid = turf.buffer(combinedDissolved, -expandKm, { units: 'kilometers' })
        dissolved = solid || combinedDissolved
      } else {
        dissolved = turf.dissolve(fc, { propertyName: 'dissolveId' })
        dissolved = this.ensureSingleFeature(dissolved)
      }

      return minHoleSqm > 0 ? this.removeTinyHoles(dissolved, minHoleSqm) : dissolved
    } catch (_) {
      const base = this.ensureSingleFeature(turf.featureCollection(features))
      return minHoleSqm > 0 ? this.removeTinyHoles(base, minHoleSqm) : base
    }
  },

  compress(finalPoly) {
    if (!finalPoly || (!finalPoly.geometry && !finalPoly.features)) return '{}'

    let finalCollection = finalPoly.type === 'FeatureCollection'
      ? finalPoly
      : turf.featureCollection([finalPoly.type === 'Feature' ? finalPoly : turf.feature(finalPoly)])

    turf.propEach(finalCollection, (prop) => {
      for (const key in prop) delete prop[key]
    })
    try { finalCollection = turf.cleanCoords(finalCollection) } catch (_) {}

    let currentPrecision = 4
    turf.coordEach(finalCollection, (coord) => {
      coord[0] = Number(coord[0].toFixed(currentPrecision))
      coord[1] = Number(coord[1].toFixed(currentPrecision))
    })

    let jsonStr = JSON.stringify(finalCollection)
    let tolerance = 0.0006
    let loops = 0
    let isHighQuality = true

    while (jsonStr.length > 45000 && loops < 38) {
      loops++
      if (loops > 10) isHighQuality = false
      if (loops > 22) currentPrecision = 3
      if (loops > 30) currentPrecision = 2

      try {
        finalCollection = turf.simplify(finalCollection, { tolerance, highQuality: isHighQuality, mutate: false })
        turf.coordEach(finalCollection, (coord) => {
          coord[0] = Number(coord[0].toFixed(currentPrecision))
          coord[1] = Number(coord[1].toFixed(currentPrecision))
        })
        jsonStr = JSON.stringify(finalCollection)
      } catch (_) { break }

      tolerance *= 1.45
    }

    if (jsonStr.length > 50000) {
      notifyEditor('Geometria obszaru przekracza limit arkusza (50k znaków). Odznacz część drobnych fragmentów.')
      throw new Error('Przekroczono 50k znaków mimo kompresji')
    }

    geoLog(`Kompresja zakończona (pętle: ${loops}, precyzja: ${currentPrecision}): ${jsonStr.length} znaków.`)
    return jsonStr
  }
}

watch(() => props.isOpen, (newVal) => {
  editorNotice.value = ''
  isMobileMinimized.value = false
  if (newVal) {
    activeTab.value = props.initialTab
  } else {
    selectedItem.value = null
    isCreatingNew.value = false
    searchQuery.value = ''
  }
})

watch(activeTab, () => {
  selectedItem.value = null
  isCreatingNew.value = false
  editorNotice.value = ''
})

// Spójny identyfikator 'area' wymagany przez MapView (deleteEntityCompletely) oraz GAS
const currentTargetType = computed(() => activeTab.value === 'technicians' ? 'technician' : 'area')
const currentList = computed(() => (activeTab.value === 'technicians' ? props.sectors : props.regions) || [])

const openNewAreaCreator = () => {
  activeTab.value = 'regions'
  newName.value = ''
  newColor.value = activeAccentHex.value || '#58b347'
  editorNotice.value = ''
  isCreatingNew.value = true
}

const isItemHidden = (id) => {
  const collection = activeTab.value === 'technicians' ? props.hiddenTechs : props.hiddenAreas
  if (!collection) return false
  if (typeof collection.has === 'function') return collection.has(id)
  if (Array.isArray(collection)) return collection.includes(id)
  return false
}

const stationPointsCollection = computed(() => {
  const points = props.stations.filter(s => s.gps_lat && s.gps_lng).map(s => {
    return turf.point(
      [parseFloat(s.gps_lng.toString().replace(',', '.')), parseFloat(s.gps_lat.toString().replace(',', '.'))],
      { hasTicket: Boolean(s.active_ticket_id && String(s.active_ticket_id).trim() !== '') }
    )
  })
  return turf.featureCollection(points)
})

const getZoneStats = (data) => {
  if (data.zones.length === 0) return 'Brak mapowania'
  if (isItemHidden(data.id)) return 'Strefa ukryta'

  try {
    const validPolys = data.zones.map(z => typeof z.zone_geometry === 'string' ? JSON.parse(z.zone_geometry) : z.zone_geometry).filter(Boolean)
    if (validPolys.length === 0) return '✓ Strefa na mapie'

    const merged = SpatialEngine.solidify(validPolys, 0.01, 0)
    if (!merged) return '✓ Strefa na mapie'

    const ptsWithin = turf.pointsWithinPolygon(stationPointsCollection.value, merged)
    const total = ptsWithin.features.length
    const tickets = ptsWithin.features.filter(f => f.properties.hasTicket).length
    return `${total} stacji | ${tickets} zgłoszeń`
  } catch (_) {
    return '✓ Strefa na mapie'
  }
}

const groupedItems = computed(() => {
  if (!currentList.value || !Array.isArray(currentList.value)) return {}
  return currentList.value.reduce((acc, item) => {
    if (!item || (!item.name && !item.id)) return acc
    const displayName = item.name || 'Nieznany Obiekt'

    if (!acc[displayName]) {
      acc[displayName] = { id: item.id, color: item.color || item.zone_color || '#58b347', zones: [] }
    }

    if (item.geometry || (item.zone_geometry && item.zone_geometry !== 'null' && item.zone_geometry !== '')) {
      acc[displayName].zones.push(item)
    }
    return acc
  }, {})
})

const filteredGroupedEntries = computed(() => {
  const entries = Object.entries(groupedItems.value)
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return entries
  return entries.filter(([name]) => name.toLowerCase().includes(q))
})

const selectedItemData = computed(() => selectedItem.value ? groupedItems.value[selectedItem.value] : null)

const stepEditorBack = () => {
  if (isDrawingActive.value) { cancelDrawing(); return true }
  if (isCreatingNew.value) { isCreatingNew.value = false; return true }
  if (selectedItem.value) { selectedItem.value = null; return true }
  emit('close')
  return true
}

const handleKeydown = (e) => {
  if (e.key === 'Escape' && props.isOpen) {
    stepEditorBack()
  }
}

const handleSectorMobileBack = (e) => {
  if (!props.isOpen || e.defaultPrevented) return
  e.preventDefault()
  stepEditorBack()
}

onMounted(() => {
  window.addEventListener('resize', handleEditorResize)
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleSectorMobileBack)
})
onBeforeUnmount(() => {
  if (noticeTimer) clearTimeout(noticeTimer)
  window.removeEventListener('resize', handleEditorResize)
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleSectorMobileBack)
})

// ==========================================
// LOGIKA RYSOWANIA (DOTYK + MYSZ) I ZARZĄDZANIE MAPBOX-DRAW
// ==========================================
const manualPolygons = ref([])
const currentSketchPts = ref([])
const editedDrawFeaturesSnapshot = ref([])
let isDrawControlMounted = false

const syncManualSketchToMap = () => {
  if (!props.mapInstance || !props.mapInstance.getSource('manual-sketch-data')) return
  const features = []

  manualPolygons.value.forEach(ring => {
    if (ring.length >= 4) {
      features.push({
        type: 'Feature',
        properties: { kind: 'poly' },
        geometry: { type: 'Polygon', coordinates: [ring] }
      })
    }
  })

  const pts = currentSketchPts.value
  if (pts.length >= 3) {
    features.push({
      type: 'Feature',
      properties: { kind: 'poly' },
      geometry: { type: 'Polygon', coordinates: [[...pts, pts[0]]] }
    })
  } else if (pts.length === 2) {
    features.push({
      type: 'Feature',
      properties: { kind: 'line' },
      geometry: { type: 'LineString', coordinates: pts }
    })
  }

  pts.forEach((coord, idx) => {
    features.push({
      type: 'Feature',
      properties: { kind: 'pt', isFirst: idx === 0 ? 1 : 0 },
      geometry: { type: 'Point', coordinates: coord }
    })
  })

  props.mapInstance.getSource('manual-sketch-data').setData({
    type: 'FeatureCollection',
    features
  })
}

const addManualVertex = (lngLatArr) => {
  if (!Array.isArray(lngLatArr) || lngLatArr.length < 2) return
  const pts = currentSketchPts.value

  // Dotknięcie pierwszego wierzchołka (gdy są min. 3 punkty) domyka figurę
  if (pts.length >= 3 && props.mapInstance) {
    try {
      const p0Px = props.mapInstance.project(pts[0])
      const curPx = props.mapInstance.project(lngLatArr)
      if (Math.hypot(p0Px.x - curPx.x, p0Px.y - curPx.y) <= 20) {
        finishCurrentManualLoop()
        return
      }
    } catch (_) {}
  }

  currentSketchPts.value = [...pts, [Number(lngLatArr[0]), Number(lngLatArr[1])]]
  syncManualSketchToMap()
}

const undoManualVertex = () => {
  if (currentSketchPts.value.length > 0) {
    currentSketchPts.value = currentSketchPts.value.slice(0, -1)
    syncManualSketchToMap()
  }
}

const finishCurrentManualLoop = () => {
  if (currentSketchPts.value.length >= 3) {
    manualPolygons.value = [...manualPolygons.value, [...currentSketchPts.value, currentSketchPts.value[0]]]
    currentSketchPts.value = []
    syncManualSketchToMap()
  }
}

function resetManualSketch() {
  manualPolygons.value = []
  currentSketchPts.value = []
  syncManualSketchToMap()
}

const attachDrawControlIfNeeded = () => {
  if (!props.mapInstance || !props.drawInstance || isDrawControlMounted) return
  try {
    props.mapInstance.addControl(props.drawInstance)
    isDrawControlMounted = true
  } catch (_) {}
}

const detachDrawControlIfMounted = (keepSnapshot = true) => {
  if (!props.mapInstance || !props.drawInstance || !isDrawControlMounted) return
  try {
    if (keepSnapshot) {
      const all = props.drawInstance.getAll()
      if (all?.features?.length > 0) {
        editedDrawFeaturesSnapshot.value = all.features
      }
    }
    props.drawInstance.deleteAll()
    props.mapInstance.removeControl(props.drawInstance)
  } catch (_) {}
  isDrawControlMounted = false
}

function initStartDrawingNew() {
  const cleanName = newName.value.trim()
  if (!cleanName) {
    notifyEditor('Wprowadź nazwę nowego obszaru analitycznego.')
    return
  }
  activeTab.value = 'regions'
  selectedItem.value = cleanName
  isCreatingNew.value = false
  startDrawingNew(cleanName, newColor.value || activeAccentHex.value, 'insert', 'area')
}

const startEditing = (zoneOrId, isAppend) => {
  if (!zoneOrId || typeof zoneOrId !== 'object') {
    startDrawingNew(selectedItem.value, selectedItemData.value?.color || activeAccentHex.value, 'update', currentTargetType.value, zoneOrId)
  } else {
    editExisting(zoneOrId, currentTargetType.value, isAppend)
  }
}

function startDrawingNew(name, color, mode, targetType, sectorId) {
  editorNotice.value = ''
  isMobileMinimized.value = false
  manualPolygons.value = []
  currentSketchPts.value = []
  editedDrawFeaturesSnapshot.value = []
  syncManualSketchToMap()
  detachDrawControlIfMounted(false)

  activeDrawContext.value = { mode, techName: name, color, targetType, sectorId }
  isDrawingActive.value = true
  selectedRegionIds.value = new Set()
  drawOperation.value = 'union'

  if (props.mapInstance && props.mapInstance.getSource('regions-data')) {
    props.cachedRegionsFeatures.forEach(f => {
      props.mapInstance.setFeatureState({ source: 'regions-data', id: f.properties.customId }, { selected: false })
    })
  }

  let baseGeom = null
  if (mode === 'update' && sectorId) {
    const targetObj = targetType === 'technician'
      ? props.sectors.find(t => String(t.id) === String(sectorId))
      : props.regions.find(a => String(a.id) === String(sectorId))
    if (targetObj && targetObj.zone_geometry) {
      try {
        baseGeom = typeof targetObj.zone_geometry === 'string' ? JSON.parse(targetObj.zone_geometry) : targetObj.zone_geometry
      } catch (_) {}
    }
  }

  baseEditGeom.value = baseGeom
  if (props.mapInstance && props.mapInstance.getSource('active-base-zone')) {
    props.mapInstance.getSource('active-base-zone').setData(baseGeom || { type: 'FeatureCollection', features: [] })
  }

  if (props.mapInstance && props.mapInstance.getLayer('saved-sectors-layer') && sectorId) {
    props.mapInstance.setFilter('saved-sectors-layer', ['!=', ['get', 'id'], sectorId])
    props.mapInstance.setFilter('saved-sectors-outline', ['!=', ['get', 'id'], sectorId])
  }

  setDrawMethod('click')
  emit('drawingStateChanged', true)
}

function editExisting(sector, targetType, isAppend) {
  if (!sector?.zone_geometry) return
  editorNotice.value = ''
  isMobileMinimized.value = false
  manualPolygons.value = []
  currentSketchPts.value = []
  editedDrawFeaturesSnapshot.value = []
  syncManualSketchToMap()

  activeDrawContext.value = {
    mode: isAppend ? 'append' : 'update',
    techName: sector.name,
    color: sector.color || sector.zone_color || activeAccentHex.value,
    sectorId: sector.id,
    targetType
  }
  isDrawingActive.value = true
  selectedRegionIds.value = new Set()

  const parsedGeom = typeof sector.zone_geometry === 'string' ? JSON.parse(sector.zone_geometry) : sector.zone_geometry
  baseEditGeom.value = parsedGeom

  if (props.mapInstance && props.mapInstance.getSource('active-base-zone')) {
    props.mapInstance.getSource('active-base-zone').setData(parsedGeom || { type: 'FeatureCollection', features: [] })
  }

  if (props.mapInstance && props.mapInstance.getLayer('saved-sectors-layer')) {
    props.mapInstance.setFilter('saved-sectors-layer', ['!=', ['get', 'id'], sector.id])
    props.mapInstance.setFilter('saved-sectors-outline', ['!=', ['get', 'id'], sector.id])
  }

  if (isAppend) {
    detachDrawControlIfMounted(false)
    setDrawMethod('click')
  } else {
    attachDrawControlIfNeeded()
    try {
      props.drawInstance.deleteAll()
      const featureIds = props.drawInstance.add(parsedGeom)
      if (featureIds && featureIds.length > 0) {
        setDrawMethod('edit', 'direct_select', { featureId: featureIds[0] })
      } else {
        setDrawMethod('edit')
      }
    } catch (_) {
      setDrawMethod('edit')
    }
  }
  emit('drawingStateChanged', true)
}

function setDrawMethod(method, forceMode, forceOptions) {
  drawMethod.value = method
  setTimeout(() => {
    if (!props.mapInstance) return
    if (method === 'edit') {
      attachDrawControlIfNeeded()
      if (props.drawInstance) {
        if (editedDrawFeaturesSnapshot.value.length > 0 && props.drawInstance.getAll().features.length === 0) {
          try { props.drawInstance.add({ type: 'FeatureCollection', features: editedDrawFeaturesSnapshot.value }) } catch (_) {}
        }
        if (forceMode) props.drawInstance.changeMode(forceMode, forceOptions)
        else props.drawInstance.changeMode('simple_select')
      }
      props.mapInstance.getCanvas().style.cursor = ''
    } else if (method === 'manual') {
      detachDrawControlIfMounted(true)
      props.mapInstance.getCanvas().style.cursor = 'crosshair'
      syncManualSketchToMap()
    } else if (method === 'click') {
      detachDrawControlIfMounted(true)
      props.mapInstance.getCanvas().style.cursor = ''
    }
    emit('drawingStateChanged', isDrawingActive.value)
  }, 10)
}

function setDrawOperation(op) {
  const val = String(op).toLowerCase().trim()
  drawOperation.value = val

  if (val.includes('diff') || val.includes('sub') || val.includes('inter') || val.includes('remov')) {
    if (activeDrawContext.value && activeDrawContext.value.mode === 'update') {
      activeDrawContext.value.mode = 'append'
      editedDrawFeaturesSnapshot.value = []
      if (isDrawControlMounted && props.drawInstance) props.drawInstance.deleteAll()
    }
  }

  if (drawMethod.value) {
    setDrawMethod(drawMethod.value)
  }
}

function clearSelectedRegions() {
  if (props.mapInstance && props.mapInstance.getSource('regions-data')) {
    props.cachedRegionsFeatures.forEach(f => {
      props.mapInstance.setFeatureState({ source: 'regions-data', id: f.properties.customId }, { selected: false })
    })
  }
  selectedRegionIds.value = new Set()
}

function cancelDrawing() {
  activeDrawContext.value = null
  isDrawingActive.value = false
  isMobileMinimized.value = false
  baseEditGeom.value = null
  editorNotice.value = ''
  manualPolygons.value = []
  currentSketchPts.value = []
  editedDrawFeaturesSnapshot.value = []

  syncManualSketchToMap()
  detachDrawControlIfMounted(false)

  if (props.mapInstance && props.mapInstance.getSource('active-base-zone')) {
    props.mapInstance.getSource('active-base-zone').setData({ type: 'FeatureCollection', features: [] })
  }

  clearSelectedRegions()

  if (props.mapInstance && props.mapInstance.getLayer('saved-sectors-layer')) {
    props.mapInstance.setFilter('saved-sectors-layer', null)
    props.mapInstance.setFilter('saved-sectors-outline', null)
  }
  if (props.mapInstance) {
    props.mapInstance.getCanvas().style.cursor = ''
  }
  emit('drawingStateChanged', false)
}

// Zaznaczanie / odznaczanie grupy województw (np. przy kliknięciu wspólnej granicy województw)
const selectRegionsBulk = (idsArray = []) => {
  const cleanIds = (idsArray || []).map(Number).filter(Boolean)
  if (!cleanIds.length) return
  const next = new Set(selectedRegionIds.value)
  const allAlreadySelected = cleanIds.every(id => next.has(id))

  cleanIds.forEach(id => {
    if (allAlreadySelected) {
      next.delete(id)
      props.mapInstance?.setFeatureState({ source: 'regions-data', id }, { selected: false })
    } else {
      next.add(id)
      props.mapInstance?.setFeatureState({ source: 'regions-data', id }, { selected: true })
    }
  })
  selectedRegionIds.value = next
}

// Zaznaczanie / odznaczanie całych państw (2x klik granicy państwa lub 1x klik wspólnej granicy 2 państw)
const selectCountriesBulk = (countryCodes = []) => {
  if (!props.mapInstance || !props.cachedRegionsFeatures.length) return
  const codeSet = new Set((countryCodes || []).map(c => String(c || '').toUpperCase()).filter(Boolean))
  if (!codeSet.size) return

  const matchingIds = props.cachedRegionsFeatures
    .filter(f => codeSet.has(String(f.properties?.countryCode || '').toUpperCase()))
    .map(f => Number(f.properties.customId))
    .filter(Boolean)

  selectRegionsBulk(matchingIds)
}

function saveDrawing() {
  editorNotice.value = ''

  if (currentSketchPts.value.length > 0 && currentSketchPts.value.length < 3 && manualPolygons.value.length === 0 && selectedRegionIds.value.size === 0) {
    notifyEditor('Postaw co najmniej 3 punkty na mapie, aby utworzyć wielokąt.')
    return
  }

  const closedManualFeatures = []
  manualPolygons.value.forEach(ring => {
    if (ring.length >= 4) {
      closedManualFeatures.push({
        type: 'Feature',
        properties: {},
        geometry: { type: 'Polygon', coordinates: [ring] }
      })
    }
  })
  if (currentSketchPts.value.length >= 3) {
    closedManualFeatures.push({
      type: 'Feature',
      properties: {},
      geometry: { type: 'Polygon', coordinates: [[...currentSketchPts.value, currentSketchPts.value[0]]] }
    })
  }

  const drawBoxFeatures = isDrawControlMounted && props.drawInstance
    ? (props.drawInstance.getAll()?.features || [])
    : editedDrawFeaturesSnapshot.value

  const newDrawnFeatures = [...drawBoxFeatures, ...closedManualFeatures]

  if (newDrawnFeatures.length === 0 && selectedRegionIds.value.size === 0 && activeDrawContext.value?.mode !== 'update') {
    notifyEditor('Zaznacz regiony na mapie lub narysuj wielokąt (min. 3 punkty).')
    return
  }

  isSaving.value = true
  emit('savingStateChanged', true)

  setTimeout(() => {
    try {
      const ctx = activeDrawContext.value
      const selectedRegions = Array.from(selectedRegionIds.value)
        .map(id => props.cachedRegionsFeatures.find(x => x.properties.customId === id))
        .filter(Boolean)

      // 1. Zabezpieczenie rysowanych stref
      let newDrawPoly = null
      if (newDrawnFeatures.length > 0) {
        newDrawPoly = SpatialEngine.solidify(newDrawnFeatures, 0.01, 0)

        if (newDrawPoly && props.countryPolygons.length > 0) {
          const allCountriesPoly = SpatialEngine.solidify(props.countryPolygons, 0.05, 0)
          let isInside = true

          try {
            const f1 = turf.truncate(SpatialEngine.safeGeom(newDrawPoly), { precision: 4 })
            const f2 = turf.truncate(SpatialEngine.safeGeom(allCountriesPoly), { precision: 4 })
            const intersection = turf.intersect(turf.featureCollection([f1, f2]))

            if (intersection) {
              newDrawPoly = intersection
            } else {
              const center = turf.center(newDrawPoly)
              const flattenedCountries = turf.flatten(allCountriesPoly)
              let centerInside = false
              for (const f of flattenedCountries.features) {
                if (turf.booleanPointInPolygon(center, f)) {
                  centerInside = true
                  break
                }
              }
              if (!centerInside) isInside = false
            }
          } catch (_) {}

          if (!isInside) {
            notifyEditor('Rysunek znajduje się całkowicie poza obsługiwanymi państwami.')
            isSaving.value = false
            emit('savingStateChanged', false)
            return
          }
        }
      }

      // 2. Wyklikane województwa / regiony
      let regionPoly = null
      if (selectedRegions.length > 0) {
        regionPoly = SpatialEngine.solidify(selectedRegions, 0.0001, 5000000)
      }

      // 3. Połączenie narysowanego + wyklikanego
      let modifierPoly = null
      if (newDrawPoly && regionPoly) {
        modifierPoly = SpatialEngine.solidify([newDrawPoly, regionPoly], 0.0001, 0)
      } else {
        modifierPoly = newDrawPoly || regionPoly
      }

      // 4. Operacje logiczne na istniejącej strefie
      let finalPoly = null
      const op = drawOperation.value.toLowerCase()
      const basePoly = (ctx.mode === 'update' && newDrawnFeatures.length > 0 && selectedRegions.length === 0)
        ? null
        : baseEditGeom.value

      if (!modifierPoly) {
        finalPoly = basePoly
      } else if (!basePoly) {
        finalPoly = modifierPoly
      } else {
        try {
          if (op.includes('union') || op.includes('add')) {
            const fc = turf.featureCollection([SpatialEngine.safeGeom(basePoly), SpatialEngine.safeGeom(modifierPoly)])
            fc.features.forEach(f => { f.properties = { did: 1 } })
            const b = turf.buffer(fc, 0.001, { units: 'kilometers' })
            const d = turf.dissolve(b, { propertyName: 'did' })
            finalPoly = turf.buffer(d.features[0], -0.001, { units: 'kilometers' }) || d.features[0]
          } else if (op.includes('difference') || op.includes('sub')) {
            const expandedModifier = turf.buffer(modifierPoly, 0.001, { units: 'kilometers' }) || modifierPoly
            finalPoly = turf.difference(turf.featureCollection([SpatialEngine.safeGeom(basePoly), expandedModifier]))
          } else if (op.includes('intersect') || op.includes('inter')) {
            finalPoly = turf.intersect(turf.featureCollection([SpatialEngine.safeGeom(basePoly), SpatialEngine.safeGeom(modifierPoly)]))
          }
        } catch (e) {
          console.warn('Boolean op error:', e)
          finalPoly = basePoly
        }
      }

      // 5. Oczyszczanie odprysków przed kompresją
      if (finalPoly) {
        let validParts = []
        try {
          turf.flatten(finalPoly).features.forEach(f => {
            if (turf.area(f) > 3000000) validParts.push(f)
          })
        } catch (_) { validParts = [finalPoly] }

        finalPoly = SpatialEngine.fastCombine(validParts)
        finalPoly = SpatialEngine.removeTinyHoles(finalPoly, 50000000)
      }

      if (!finalPoly) finalPoly = turf.featureCollection([])
      if (finalPoly && finalPoly.geometry) {
        finalPoly.geometry = SpatialEngine.ensureMultiPolygon(finalPoly.geometry)
      }

      const jsonStr = finalPoly ? SpatialEngine.compress(finalPoly) : '{}'

      const applyImmediateMemoryUpdate = (entityId) => {
        if (ctx.targetType === 'technician') {
          mapStore.techs = (mapStore.techs || []).map(t =>
            String(t.id) === String(entityId) ? { ...t, zone_geometry: jsonStr } : t
          )
        } else {
          const exists = (mapStore.areas || []).some(a => String(a.id) === String(entityId))
          if (exists) {
            mapStore.areas = (mapStore.areas || []).map(a =>
              String(a.id) === String(entityId) ? { ...a, zone_geometry: jsonStr } : a
            )
          } else {
            mapStore.areas = [...(mapStore.areas || []), { id: entityId, name: ctx.techName, color: ctx.color, zone_geometry: jsonStr }]
          }
        }
      }

      const finishSave = (success, savedId = ctx.sectorId) => {
        if (props.mapInstance && props.mapInstance.getLayer('saved-sectors-layer')) {
          props.mapInstance.setFilter('saved-sectors-layer', null)
          props.mapInstance.setFilter('saved-sectors-outline', null)
        }
        if (success && savedId) {
          applyImmediateMemoryUpdate(savedId)
        }
        cancelDrawing()
        isSaving.value = false
        emit('savingStateChanged', false)

        if (success) {
          emit('refreshData')
        }
      }

      if (typeof google !== 'undefined' && google.script) {
        if (ctx.mode === 'insert' && ctx.targetType === 'area') {
          const newId = 'area_' + Date.now()
          google.script.run
            .withSuccessHandler(() => {
              google.script.run
                .withSuccessHandler(() => { finishSave(true, newId) })
                .withFailureHandler((err) => { notifyEditor('Błąd zapisu geometrii: ' + err.message); finishSave(false) })
                .updateAreaGeometry(newId, jsonStr)
            })
            .withFailureHandler((err) => { notifyEditor('Błąd utworzenia obszaru: ' + err.message); finishSave(false) })
            .createNewAreaRecord(newId, ctx.techName, ctx.color)
        } else {
          const gasMethodName = ctx.targetType === 'technician' ? 'updateTechnicianGeometry' : 'updateAreaGeometry'
          google.script.run
            .withSuccessHandler(() => { finishSave(true, ctx.sectorId) })
            .withFailureHandler((err) => {
              console.error('GAS ERROR:', err)
              notifyEditor('Błąd zapisu na serwerze: ' + err.message)
              finishSave(false)
            })[gasMethodName](ctx.sectorId, jsonStr)
        }
      } else {
        const mockId = (ctx.mode === 'insert' && ctx.targetType === 'area') ? ('area_' + Date.now()) : ctx.sectorId
        setTimeout(() => { finishSave(true, mockId) }, 350)
      }
    } catch (e) {
      console.error(e)
      isSaving.value = false
      emit('savingStateChanged', false)
    }
  }, 80)
}

defineExpose({
  toggleRegionSelection: (id, forceSelect = false) => {
    const numId = Number(id)
    if (!numId) return
    const next = new Set(selectedRegionIds.value)
    if (!forceSelect && next.has(numId)) {
      next.delete(numId)
      props.mapInstance?.setFeatureState({ source: 'regions-data', id: numId }, { selected: false })
    } else {
      next.add(numId)
      props.mapInstance?.setFeatureState({ source: 'regions-data', id: numId }, { selected: true })
    }
    selectedRegionIds.value = next
  },
  selectRegionsBulk,
  selectCountriesBulk,
  addManualVertex,
  getDrawMethod: () => drawMethod.value,
  isDrawing: () => isDrawingActive.value,
  cancelDrawing
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>