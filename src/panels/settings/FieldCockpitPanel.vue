<template>
  <div class="p-4 sm:p-8 animate-fadeIn space-y-5">
    <!-- NAGŁÓWEK KOKPITU I PRZEŁĄCZNIK POLITYKI MOBILNEJ -->
    <div class="flex items-start justify-between gap-3 flex-wrap">
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <h2 class="text-base sm:text-lg font-black flex items-center gap-2" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
            <svg class="w-5 h-5 text-[var(--acc)] shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
            <span>Kokpit Terenowy & Polityka Mobile</span>
          </h2>
          <span class="px-2 py-0.5 rounded-md bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] text-[9.5px] font-black uppercase tracking-wider">
            LIVE
          </span>
        </div>
        <p class="text-xs text-slate-400 font-semibold mt-1">
          Rzeczywisty panel zadaniowy serwisanta: wizyty z grafiku, stoper GPS (RBH), rozchód części z auta, protokoły 5.1–5.5 i bufor offline.
        </p>
      </div>

      <div class="flex items-center gap-2 w-full sm:w-auto justify-end">
        <button
          type="button"
          @click="showPolicySettings = !showPolicySettings"
          class="h-9 px-3 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
          :class="showPolicySettings
            ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
            : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700')"
        >
          <span>⚙ Polityka Mobile</span>
        </button>

        <button
          type="button"
          @click="isFullscreen = true"
          class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all whitespace-nowrap"
        >
          ⛶ Pełny ekran
        </button>
      </div>
    </div>

    <!-- ZWIJANA KONFIGURACJA POLITYKI MOBILE / TABLET -->
    <div
      v-if="showPolicySettings"
      class="p-4 rounded-2xl border space-y-3 animate-fadeIn"
      :class="isDark ? 'bg-[#0b1120]/80 border-slate-800' : 'bg-slate-50 border-slate-200'"
    >
      <div class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
        Zachowanie interfejsu na telefonach i tabletach (&lt; 1024px)
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        <label
          v-for="pol in [
            { id: 'BLOCK_MODERN', title: 'Blokuj wysuwane Bento na mobile/tablecie (Zalecane)', desc: 'Chroni przed przypadkowym wysunięciem pulpitu podczas przesuwania map i tabel.' },
            { id: 'UNLOCKED', title: 'Brak blokady (Swobodny wybór Klasyczny / Modern)', desc: 'Pozwala używać wysuwanego Bento również na mniejszych ekranach dotykowych.' }
          ]"
          :key="pol.id"
          class="p-3 rounded-xl border cursor-pointer transition-all flex items-start gap-2.5"
          :class="extPrefs.mobilePolicy === pol.id
            ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
            : (isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200')"
        >
          <input
            type="radio"
            :value="pol.id"
            v-model="extPrefs.mobilePolicy"
            @change="$emit('switch-policy')"
            class="mt-0.5 accent-[var(--acc)]"
          />
          <div>
            <div class="text-xs font-black" :class="extPrefs.mobilePolicy === pol.id ? 'text-[var(--acc)]' : ''">{{ pol.title }}</div>
            <div class="text-[10.5px] text-slate-400 mt-0.5 leading-snug">{{ pol.desc }}</div>
          </div>
        </label>
      </div>

      <div class="flex flex-wrap items-center gap-4 pt-2 border-t text-xs font-bold" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
        <label class="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" v-model="extPrefs.mobileFeatures.gloveLargeButtons" @change="$emit('save-prefs')" class="w-4 h-4 rounded accent-[var(--acc)]" />
          <span>Powiększone przyciski terenowe (48–52px)</span>
        </label>
        <label class="flex items-center gap-2 cursor-pointer select-none">
          <input type="checkbox" v-model="extPrefs.mobileFeatures.gpsCheckIn" @change="$emit('save-prefs')" class="w-4 h-4 rounded accent-[var(--acc)]" />
          <span>Dołączaj współrzędne GPS przy starcie wizyty</span>
        </label>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- GŁÓWNY KOKPIT TERENOWY (OSADZONY LUB PEŁNOEKRANOWY TELEPORT)        -->
    <!-- =================================================================== -->
    <Teleport to="body" :disabled="!isFullscreen">
      <div
        :style="accentCssVars"
        :class="[
          isFullscreen
            ? 'fixed inset-0 z-[35500] flex flex-col overflow-hidden font-sans'
            : 'rounded-2xl sm:rounded-3xl border overflow-hidden flex flex-col shadow-sm',
          isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'
        ]"
      >
        <!-- PASEK STATUSU SERWISANTA, DATY I SIECI -->
        <div
          class="px-3.5 sm:px-5 py-3 border-b flex items-center justify-between gap-2.5 flex-wrap shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <div class="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
            <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: selectedTechObj?.zone_color || activeAccentHex }"></span>

            <!-- Wybór technika (odblokowany dla administracji / DEV lub gdy konto nie ma przypiętej karty) -->
            <select
              v-if="canSwitchTechnician"
              v-model="selectedTechId"
              class="h-8 px-2.5 rounded-xl border text-xs font-black focus:outline-none focus:border-[var(--acc)] max-w-[200px] truncate cursor-pointer"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            >
              <option value="">-- Wybierz serwisanta --</option>
              <option v-for="t in availableTechs" :key="t.id" :value="t.id">{{ t.name }}</option>
            </select>
            <span v-else class="text-xs font-black truncate">
              {{ selectedTechObj?.name || formatAccountName(authStore.user?.email) }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 ml-auto shrink-0">
            <!-- Status Online / Bufor Garażowy Offline -->
            <button
              type="button"
              @click="cockpitTab = 'offline'"
              class="h-8 px-2.5 rounded-xl border text-[10px] font-mono font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
              :class="isEffectiveOffline
                ? 'bg-amber-500/20 border-amber-500/45 text-amber-400'
                : (isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')"
            >
              <span class="w-2 h-2 rounded-full" :class="isEffectiveOffline ? 'bg-amber-400 animate-pulse' : 'bg-emerald-500'"></span>
              <span>{{ isEffectiveOffline ? `OFFLINE (${offlineQueue.length})` : (offlineQueue.length > 0 ? `BUFOR (${offlineQueue.length})` : 'ONLINE') }}</span>
            </button>

            <button
              type="button"
              @click="refreshAllFieldData"
              :disabled="isRefreshing"
              class="h-8 w-8 rounded-xl border flex items-center justify-center text-xs font-black cursor-pointer disabled:opacity-50"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
              title="Odśwież wizyty, zgłoszenia i stany magazynowe"
            >
              <span :class="isRefreshing ? 'animate-spin inline-block' : ''">↻</span>
            </button>

            <button
              v-if="isFullscreen"
              type="button"
              @click="isFullscreen = false"
              class="h-8 px-3 rounded-xl bg-rose-600 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            >
              ✕ Zamknij
            </button>
          </div>
        </div>

        <!-- OBSZAR ROBOCZY KOKPITU (2 KOLUMNY NA TABLECIE/PC W WIDOKU WIZYTY) -->
        <div
          class="flex-1 min-h-0 overflow-y-auto custom-scrollbar p-3.5 sm:p-5"
          :class="isFullscreen ? '' : 'max-h-[640px]'"
        >
          <!-- ============================================================= -->
          <!-- EKRAN 1: WIZYTY DNIA, ZLECENIA I STOPER PRACY GPS (RBH)        -->
          <!-- ============================================================= -->
          <div v-if="cockpitTab === 'day'" class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

            <!-- Lista przystanków dnia + przypisanych zleceń -->
            <div class="lg:col-span-5 space-y-3">
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-1">
                  <button type="button" @click="shiftDay(-1)" class="w-8 h-8 rounded-xl border font-black text-xs cursor-pointer" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">◀</button>
                  <input
                    type="date"
                    v-model="selectedDateIso"
                    class="h-8 px-2.5 rounded-xl border text-xs font-mono font-black focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  />
                  <button type="button" @click="shiftDay(1)" class="w-8 h-8 rounded-xl border font-black text-xs cursor-pointer" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">▶</button>
                  <button
                    v-if="selectedDateIso !== todayIso"
                    type="button"
                    @click="selectedDateIso = todayIso"
                    class="h-8 px-2.5 rounded-xl bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] text-[10px] font-black uppercase cursor-pointer"
                  >
                    Dziś
                  </button>
                </div>

                <button
                  type="button"
                  @click="openInLogisticsPlanner"
                  class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider text-[var(--acc)] cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                >
                  🗺 Trasa AI ↗
                </button>
              </div>

              <!-- Zaplanowane wizyty w kalendarzu na wybrany dzień -->
              <div class="space-y-2">
                <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Grafik na {{ selectedDateIso }} ({{ dayScheduledVisits.length }})
                </div>

                <div
                  v-if="dayScheduledVisits.length === 0"
                  class="p-4 rounded-2xl border border-dashed text-center text-xs font-semibold text-slate-400"
                  :class="isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-white/60'"
                >
                  Brak wpisanych wizyt w kalendarzu na ten dzień. Poniżej znajdują się otwarte zlecenia serwisanta.
                </div>

                <div
                  v-for="(vis, vIdx) in dayScheduledVisits"
                  :key="vis.id"
                  @click="selectActiveJob(vis.jobKey)"
                  class="p-3 rounded-2xl border cursor-pointer transition-all"
                  :class="activeJobKey === vis.jobKey
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)] shadow-2xs'
                    : (isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300')"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-mono font-black text-xs" :class="activeJobKey === vis.jobKey ? 'text-[var(--acc)]' : ''">
                      {{ vIdx + 1 }}. {{ vis.qp || vis.ticketCode || 'WIZYTA' }}
                    </span>
                    <span class="text-[10px] font-mono font-bold text-slate-400">{{ vis.timeRange }}</span>
                  </div>
                  <div class="text-[11px] font-bold truncate mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ vis.title }}
                  </div>
                  <div v-if="vis.location" class="text-[10px] text-slate-400 truncate mt-0.5">
                    📍 {{ vis.location }}
                  </div>
                </div>
              </div>

              <!-- Pozostałe otwarte zlecenia przypisane do technika -->
              <div v-if="assignedOpenTickets.length > 0" class="space-y-2 pt-2">
                <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Przypisane otwarte zlecenia ({{ assignedOpenTickets.length }})
                </div>
                <div class="max-h-56 overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
                  <div
                    v-for="tk in assignedOpenTickets"
                    :key="tk.jobKey"
                    @click="selectActiveJob(tk.jobKey)"
                    class="p-2.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between gap-2"
                    :class="activeJobKey === tk.jobKey
                      ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                      : (isDark ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200')"
                  >
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5">
                        <span class="font-mono font-black text-[11px] text-[var(--acc)]">#{{ tk.ticketCode }}</span>
                        <span v-if="tk.qp" class="font-mono font-bold text-[10.5px] text-slate-400">{{ tk.qp }}</span>
                      </div>
                      <div class="text-[11px] font-semibold truncate mt-0.5">{{ tk.title || tk.client }}</div>
                    </div>
                    <span class="px-2 py-0.5 rounded text-[9px] font-black uppercase border shrink-0" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">
                      {{ tk.workStatus }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Szczegóły wybranej wizyty / zlecenia + Stoper GPS -->
            <div class="lg:col-span-7 space-y-3">
              <div
                v-if="!activeJob"
                class="p-8 rounded-2xl border border-dashed text-center text-xs font-bold text-slate-400"
                :class="isDark ? 'border-slate-800 bg-slate-900/40' : 'border-slate-200 bg-white'"
              >
                Wybierz wizytę z grafiku lub przypisane zlecenie z listy, aby rozpocząć pracę w terenie.
              </div>

              <template v-else>
                <div
                  class="p-4 sm:p-5 rounded-2xl border-2 space-y-3.5"
                  :class="activeTimerForCurrentJob
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-[var(--acc)] bg-[var(--acc-soft)]'"
                >
                  <div class="flex items-start justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span v-if="activeJob.ticketCode" class="px-2.5 py-0.5 rounded-lg bg-[var(--acc)] text-white font-mono font-black text-xs">
                        #{{ activeJob.ticketCode }}
                      </span>
                      <span v-if="activeJob.qp" class="px-2.5 py-0.5 rounded-lg border font-mono font-black text-xs" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'">
                        {{ activeJob.qp }}
                      </span>
                      <span v-if="activeJob.model" class="text-xs font-extrabold text-slate-400">
                        {{ activeJob.model }}
                      </span>
                    </div>

                    <button
                      v-if="activeJob.ticketCode"
                      type="button"
                      @click="jumpToFullTicketCard"
                      class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                    >
                      Pełna karta ↗
                    </button>
                  </div>

                  <div>
                    <div class="text-sm sm:text-base font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
                      {{ activeJob.title }}
                    </div>
                    <div class="text-xs font-bold text-slate-400 mt-1">
                      {{ [activeJob.client, activeJob.location].filter(Boolean).join(' • ') || 'Brak dokładnego adresu' }}
                    </div>
                  </div>

                  <!-- Prawdziwy Stoper Wizyty GPS + Nawigacja -->
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      v-if="!activeTimerForCurrentJob"
                      type="button"
                      @click="startWorkTimer"
                      :class="btnSizeClass"
                      class="rounded-xl bg-[var(--acc)] hover:brightness-95 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md active:scale-98 cursor-pointer transition-all"
                    >
                      <span>▶ Start pracy {{ extPrefs.mobileFeatures?.gpsCheckIn ? '(GPS)' : '' }}</span>
                    </button>
                    <button
                      v-else
                      type="button"
                      @click="stopWorkTimerAndLog"
                      :class="btnSizeClass"
                      class="rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md animate-pulse cursor-pointer transition-all"
                    >
                      <span>⏹ Zakończ ({{ liveElapsedFormatted }} • {{ liveRbhFormatted }} RBH)</span>
                    </button>

                    <button
                      type="button"
                      @click="navigateToActiveJob"
                      :class="btnSizeClass"
                      class="rounded-xl border-2 border-[var(--acc)] text-[var(--acc)] font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 active:scale-98 cursor-pointer transition-all"
                      :style="{ backgroundColor: isDark ? 'rgba(15,23,42,0.85)' : '#ffffff' }"
                    >
                      <span>📍 Nawiguj do stacji</span>
                    </button>
                  </div>

                  <div v-if="activeTimerForCurrentJob?.gpsText" class="text-[10.5px] font-mono font-bold text-emerald-500">
                    ✓ Zameldowano GPS: {{ activeTimerForCurrentJob.gpsText }} (start {{ activeTimerForCurrentJob.startClock }})
                  </div>
                </div>

                <!-- Opis usterki i dotychczasowa diagnoza ze zlecenia -->
                <div
                  class="p-4 rounded-2xl border space-y-2.5 text-xs"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                >
                  <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Opis zgłoszenia / Zakres prac</div>
                  <p class="font-medium whitespace-pre-line leading-relaxed" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ activeJob.description || 'Brak dodatkowego opisu w zgłoszeniu.' }}
                  </p>

                  <div v-if="activeJob.partsStr" class="pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)] block mb-1">Zapisane części na zleceniu:</span>
                    <div class="font-mono text-[11px] whitespace-pre-line text-slate-400">{{ activeJob.partsStr }}</div>
                  </div>

                  <div class="pt-2 flex flex-wrap gap-2">
                    <button
                      type="button"
                      @click="cockpitTab = 'parts'"
                      class="px-3 py-2 rounded-xl border text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                    >
                      📦 Pobierz część z auta →
                    </button>
                    <button
                      type="button"
                      @click="cockpitTab = 'report'"
                      class="px-3 py-2 rounded-xl bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
                    >
                      ✍️ Dopisz diagnozę / Protokół PDF →
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>

          <!-- ============================================================= -->
          <!-- EKRAN 2: PRAWDZIWY AUTO-MAGAZYN SERWISANTA + SKANER QR/SKU     -->
          <!-- ============================================================= -->
          <div v-else-if="cockpitTab === 'parts'" class="space-y-3.5 max-w-4xl mx-auto">
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <!-- Wybór magazynu źródłowego -->
              <select
                v-model="selectedStockSource"
                class="sm:col-span-4 h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-if="selectedTechObj" :value="selectedTechObj.id">Auto: {{ selectedTechObj.name }}</option>
                <option value="ZG">Magazyn Centralny ZG</option>
                <option value="WA">Magazyn Warszawa</option>
              </select>

              <!-- Zlecenie docelowe rozchodu -->
              <select
                v-model="activeJobKey"
                class="sm:col-span-5 h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="">-- Wybierz zlecenie do rozchodu --</option>
                <option v-for="jb in allAvailableJobs" :key="jb.jobKey" :value="jb.jobKey">
                  {{ jb.ticketCode ? `#${jb.ticketCode}` : jb.qp }} • {{ jb.qp || jb.client }}
                </option>
              </select>

              <!-- Skaner aparatu QR / Barcode -->
              <button
                type="button"
                @click="toggleCameraScanner"
                class="sm:col-span-3 h-10 px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>📷 {{ isScannerActive ? 'Zamknij kamerę' : 'Skanuj SKU / QR' }}</span>
              </button>
            </div>

            <!-- Podgląd kamery skanera kodów -->
            <div
              v-if="isScannerActive"
              class="p-3 rounded-2xl border border-[var(--acc)] bg-slate-950 text-white space-y-2"
            >
              <div class="flex items-center justify-between text-xs font-bold">
                <span>Skieruj aparat na kod kreskowy lub QR części zamiennej</span>
                <button type="button" @click="stopCameraScanner" class="text-rose-400 font-black cursor-pointer">✕</button>
              </div>
              <video ref="scannerVideoRef" autoplay playsinline muted class="w-full max-h-52 rounded-xl object-cover bg-black"></video>
              <div v-if="scannerHint" class="text-[11px] text-amber-300 font-semibold">{{ scannerHint }}</div>
            </div>

            <!-- Szukajka części + filtr stanu > 0 -->
            <div class="flex items-center gap-2">
              <input
                v-model="partSearchQuery"
                type="search"
                placeholder="Szukaj po kodzie SKU, nazwie lub kategorii..."
                class="flex-1 h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
              <button
                type="button"
                @click="onlyAvailableStock = !onlyAvailableStock"
                class="h-10 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
                :class="onlyAvailableStock
                  ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
                  : (isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-slate-200 text-slate-500')"
              >
                {{ onlyAvailableStock ? 'Na stanie (>0)' : 'Wszystkie SKU' }}
              </button>
            </div>

            <!-- Lista rzeczywistych części z sys_parts -->
            <div
              class="rounded-2xl border divide-y overflow-hidden"
              :class="isDark ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-200'"
            >
              <div v-if="filteredVanParts.length === 0" class="p-8 text-center text-xs font-bold text-slate-400">
                Brak części spełniających kryteria w wybranym magazynie.
              </div>

              <div
                v-for="pt in filteredVanParts.slice(0, 40)"
                :key="pt.sku"
                class="p-3 flex items-center justify-between gap-3 text-xs"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="font-mono font-black text-[11px] text-[var(--acc)]">{{ pt.sku }}</span>
                    <span class="text-[10px] font-bold text-slate-400 truncate">{{ pt.category }}</span>
                  </div>
                  <div class="font-extrabold truncate mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ pt.name }}
                  </div>
                </div>

                <div class="flex items-center gap-2 shrink-0">
                  <span
                    class="px-2.5 py-1 rounded-lg border font-mono font-black text-xs"
                    :class="pt.availableQty > 0
                      ? (isDark ? 'bg-[#0b1120] border-slate-700 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700')
                      : 'text-slate-400 border-slate-700/40'"
                  >
                    {{ pt.availableQty }} szt.
                  </span>

                  <button
                    type="button"
                    :disabled="pt.availableQty <= 0"
                    @click="consumePartOnActiveJob(pt)"
                    class="h-9 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 disabled:opacity-35 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
                  >
                    Zużyj -1
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- ============================================================= -->
          <!-- EKRAN 3: DIAGNOZA TERENOWA I GENERATOR PROTOKOŁÓW PDF 5.1–5.5  -->
          <!-- ============================================================= -->
          <div v-else-if="cockpitTab === 'report'" class="space-y-4 max-w-3xl mx-auto">
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <select
                v-model="activeJobKey"
                class="flex-1 min-w-[210px] h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="">-- Wybierz zlecenie do raportu / diagnozy --</option>
                <option v-for="jb in allAvailableJobs" :key="'rp_' + jb.jobKey" :value="jb.jobKey">
                  {{ jb.ticketCode ? `#${jb.ticketCode}` : jb.qp }} • {{ jb.qp || jb.client }}
                </option>
              </select>

              <button
                type="button"
                @click="showReportPdfModal = true"
                :class="btnSizeClass"
                class="px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md flex items-center gap-2 cursor-pointer"
              >
                <span>📄 Protokół / Raport PDF (5.1–5.5)</span>
              </button>
            </div>

            <div
              class="p-4 sm:p-5 rounded-2xl border space-y-3.5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                  Szybka diagnoza i zmiana statusu zlecenia
                </span>
                <span v-if="activeJob?.ticketCode" class="font-mono text-xs font-black text-slate-400">
                  #{{ activeJob.ticketCode }} ({{ activeJob.module.toUpperCase() }})
                </span>
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status prac na stacji</label>
                <select
                  v-model="fieldDiagForm.ticketStatus"
                  class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                >
                  <option value="W trakcie realizacji">W trakcie realizacji</option>
                  <option value="Oczekuje na części">Oczekuje na części</option>
                  <option value="Wymagana ponowna wizyta">Wymagana ponowna wizyta</option>
                  <option value="Wykonano">Wykonano (Zakończono prace)</option>
                </select>
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ustalenia techniczne / Diagnoza z wizyty</label>
                <textarea
                  v-model="fieldDiagForm.diagnosisText"
                  rows="4"
                  placeholder="Opisz wykonane czynności, pomiary, wymienione elementy..."
                  class="w-full p-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-y"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                ></textarea>
              </div>

              <div class="flex justify-end">
                <button
                  type="button"
                  :disabled="!activeJob?.ticketObj || isSavingDiag"
                  @click="saveFieldDiagnosis"
                  :class="btnSizeClass"
                  class="px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 disabled:opacity-40 text-white text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer"
                >
                  {{ isSavingDiag ? 'Zapisywanie...' : (isEffectiveOffline ? 'Zapisz w buforze Offline' : 'Zapisz diagnozę w zleceniu') }}
                </button>
              </div>
            </div>
          </div>

          <!-- ============================================================= -->
          <!-- EKRAN 4: PRAWDZIWA KOLEJKA OFFLINE (GARAŻE PODZIEMNE)          -->
          <!-- ============================================================= -->
          <div v-else class="space-y-4 max-w-3xl mx-auto">
            <div
              class="p-4 rounded-2xl border flex items-center justify-between gap-3 flex-wrap"
              :class="isEffectiveOffline
                ? 'border-amber-500/45 bg-amber-500/10'
                : (isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200')"
            >
              <div>
                <div class="text-xs font-black uppercase tracking-wider" :class="isEffectiveOffline ? 'text-amber-400' : 'text-emerald-500'">
                  {{ !isBrowserOnline ? 'Brak połączenia z internetem (Offline)' : (forceOfflineBuffer ? 'Włączono ręczny Tryb Garażowy (Buforowanie)' : 'Połączenie aktywne — gotowość do synchronizacji') }}
                </div>
                <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                  Zużycia części i notatki zapisane bez zasięgu czekają bezpiecznie w pamięci urządzenia i wyślą się automatycznie po powrocie sieci.
                </p>
              </div>

              <label class="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none shrink-0">
                <input type="checkbox" v-model="forceOfflineBuffer" class="w-4 h-4 rounded accent-amber-500" />
                <span>Tryb garażowy</span>
              </label>
            </div>

            <div class="flex items-center justify-between">
              <span class="text-[10.5px] font-black uppercase tracking-widest text-slate-400">
                Oczekujące operacje w buforze ({{ offlineQueue.length }})
              </span>
              <button
                v-if="offlineQueue.length > 0"
                type="button"
                :disabled="!isBrowserOnline || isFlushingQueue"
                @click="flushOfflineQueue"
                class="h-9 px-4 rounded-xl bg-[var(--acc)] disabled:opacity-45 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
              >
                {{ isFlushingQueue ? 'Synchronizacja...' : '↻ Wyślij teraz do chmury' }}
              </button>
            </div>

            <div
              class="rounded-2xl border divide-y overflow-hidden"
              :class="isDark ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-200'"
            >
              <div v-if="offlineQueue.length === 0" class="p-10 text-center text-xs font-bold text-slate-400">
                Bufor offline jest pusty — wszystkie operacje terenowe są zsynchronizowane z bazą.
              </div>

              <div
                v-for="qItem in offlineQueue"
                :key="qItem.id"
                class="p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded bg-amber-500/20 text-amber-500 font-mono font-black text-[9.5px] uppercase">
                      {{ qItem.kind === 'PART_USE' ? 'ZUŻYCIE SKU' : 'DIAGNOZA' }}
                    </span>
                    <span class="font-mono font-bold text-[11px] text-[var(--acc)]">{{ qItem.ticketLabel }}</span>
                    <span class="text-[10px] font-mono text-slate-400">{{ qItem.createdAt }}</span>
                  </div>
                  <div class="font-semibold truncate mt-1" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ qItem.summary }}
                  </div>
                </div>

                <button
                  type="button"
                  @click="removeOfflineQueueItem(qItem.id)"
                  class="w-8 h-8 rounded-lg border text-rose-500 font-black cursor-pointer shrink-0"
                  :class="isDark ? 'border-slate-800 bg-[#0b1120]' : 'border-slate-200 bg-slate-50'"
                  title="Usuń z kolejki"
                >✕</button>
              </div>
            </div>
          </div>
        </div>

        <!-- DOLNY PASEK NAWIGACJI KOKPITU TERENOWEGO POD KCIUK -->
        <div
          class="grid grid-cols-4 gap-1.5 p-2 border-t shrink-0 select-none"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          :style="isFullscreen ? 'padding-bottom: max(0.5rem, env(safe-area-inset-bottom, 0px));' : ''"
        >
          <button
            v-for="nav in [
              { id: 'day', label: 'Wizyta i GPS', badge: dayScheduledVisits.length },
              { id: 'parts', label: 'Auto SKU', badge: 0 },
              { id: 'report', label: 'Protokół PDF', badge: 0 },
              { id: 'offline', label: 'Offline', badge: offlineQueue.length }
            ]"
            :key="nav.id"
            type="button"
            @click="cockpitTab = nav.id"
            class="py-2 px-1.5 rounded-xl flex items-center justify-center gap-1.5 text-[10.5px] sm:text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
            :class="cockpitTab === nav.id
              ? 'bg-[var(--acc)] text-white shadow-xs'
              : (isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-slate-200' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800')"
          >
            <span class="truncate">{{ nav.label }}</span>
            <span
              v-if="nav.badge > 0"
              class="px-1.5 py-0.2 rounded-full text-[9px] font-mono"
              :class="cockpitTab === nav.id ? 'bg-white/25 text-white' : 'bg-amber-500 text-white'"
            >
              {{ nav.badge }}
            </span>
          </button>
        </div>
      </div>
    </Teleport>

    <!-- PRAWDZIWY GENERATOR PROTOKOŁÓW 5.1–5.5 I RAPORTÓW SERWISOWYCH PDF -->
    <ReportGeneratorModal
      :show="showReportPdfModal"
      :ticket="activeJob?.ticketObj || null"
      :module="activeJob?.module || 'axon'"
      :displayCode="activeJob?.ticketCode || ''"
      @close="showReportPdfModal = false"
      @saved="onReportPdfSaved"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../../stores/useAuthStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useModalIntelligence, normalizeShortQp } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'
import ReportGeneratorModal from '../../modals/ReportGeneratorModal.vue'

const TIMERS_STORAGE_KEY = 'EKOEN_FIELD_TIMERS_V1'
const OFFLINE_QUEUE_KEY = 'EKOEN_FIELD_OFFLINE_QUEUE_V1'

const props = defineProps({
  extPrefs: { type: Object, required: true }
})

const emit = defineEmits(['save-prefs', 'switch-policy', 'notify'])

const authStore = useAuthStore()
const scheduleStore = useScheduleStore()
const ticketsStore = useTicketsStore()
const storageStore = useStorageStore()
const stationsStore = useStationsStore()
const techniciansStore = useTechniciansStore()
const settingsStore = useSettingsStore()

const { isDark, activeAccentHex, accentCssVars } = useModalIntelligence()

const showPolicySettings = ref(false)
const isFullscreen = ref(false)
const isRefreshing = ref(false)
const cockpitTab = ref('day')

const todayIso = new Date().toISOString().slice(0, 10)
const selectedDateIso = ref(todayIso)
const selectedTechId = ref('')
const activeJobKey = ref('')

const btnSizeClass = computed(() =>
  props.extPrefs?.mobileFeatures?.gloveLargeButtons !== false ? 'h-12' : 'h-10'
)

const normalizeKey = (v) =>
  String(v || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const availableTechs = computed(() => {
  const map = new Map()
  ;[...(techniciansStore.technicians || []), ...(scheduleStore.techList || []), ...(storageStore.techs || [])].forEach(t => {
    if (!t?.id && !t?.name) return
    if (String(t.is_active || 'TAK').toUpperCase() === 'NIE') return
    const key = String(t.id || t.name)
    if (!map.has(key)) map.set(key, { id: key, name: t.name || key, email: t.email || '', zone_color: t.zone_color || '#58b347' })
  })
  return Array.from(map.values()).sort((a, b) => String(a.name).localeCompare(String(b.name), 'pl'))
})

const canSwitchTechnician = computed(() =>
  authStore.isAdmin || authStore.roleLevel <= 4 || !matchedLoggedTech.value
)

const matchedLoggedTech = computed(() => {
  const mail = String(authStore.user?.email || '').trim().toLowerCase()
  if (!mail) return null
  const localNorm = normalizeKey(mail.split('@')[0])
  const niceNorm = normalizeKey(formatAccountName(mail))
  return availableTechs.value.find(t => {
    if (t.email && String(t.email).toLowerCase() === mail) return true
    const tNorm = normalizeKey(t.name)
    return Boolean(tNorm && (tNorm === localNorm || tNorm === niceNorm))
  }) || null
})

const selectedTechObj = computed(() =>
  availableTechs.value.find(t => String(t.id) === String(selectedTechId.value)) || matchedLoggedTech.value || availableTechs.value[0] || null
)

watch([availableTechs, matchedLoggedTech], () => {
  if (matchedLoggedTech.value) {
    selectedTechId.value = matchedLoggedTech.value.id
  } else if (!selectedTechId.value && availableTechs.value.length > 0) {
    selectedTechId.value = availableTechs.value[0].id
  }
}, { immediate: true })

const shiftDay = (delta) => {
  const [y, m, d] = selectedDateIso.value.split('-').map(Number)
  const dt = new Date(y, m - 1, d + delta)
  const pad = n => String(n).padStart(2, '0')
  selectedDateIso.value = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
}

const findStationMeta = (qpRaw) => {
  const shortQp = normalizeShortQp(qpRaw)
  if (!shortQp) return null
  return (stationsStore.stations || []).find(s => normalizeShortQp(s.public_id || s.id) === shortQp) || null
}

const buildJobFromTicket = (t, extraTime = '') => {
  const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').replace(/^#/, '').trim()
  const qp = normalizeShortQp(t.qp_id || t.station_id)
  const st = findStationMeta(qp)
  const loc = [t.city || st?.city, t.street || t.address || [st?.street, st?.street_number].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  const isEko = /^(EE_|EKO-|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(code) || String(t.module || '').toLowerCase() === 'ekoen'

  return {
    jobKey: `TK_${code}`,
    ticketCode: code,
    ticketObj: t,
    module: isEko ? 'ekoen' : 'axon',
    qp,
    model: t.product || st?.model || '',
    client: t.client || t.contact_name || st?.client_id || 'EKOEN',
    location: loc,
    gpsLat: parseFloat(String(t.gps_lat || st?.gps_lat || '').replace(',', '.')),
    gpsLng: parseFloat(String(t.gps_lng || st?.gps_lng || '').replace(',', '.')),
    title: t.title || t.subject || `Zlecenie serwisowe ${qp || code}`,
    description: t.description || '',
    rawDiagnoza: t.raw_diagnoza || '',
    partsStr: t.parts_str || '',
    workStatus: t.ticket_status || t.status || 'Nowe',
    timeRange: extraTime
  }
}

const techMatches = (rawAssigned) => {
  const tech = selectedTechObj.value
  if (!tech) return false
  const raw = String(rawAssigned || '').trim()
  if (!raw) return false
  const idLow = String(tech.id).toLowerCase()
  const nameNorm = normalizeKey(tech.name)
  return raw.split(/[,;/]+/).some(part => {
    const p = part.trim()
    return p.toLowerCase() === idLow || normalizeKey(p) === nameNorm
  })
}

const dayScheduledVisits = computed(() => {
  const tech = selectedTechObj.value
  if (!tech) return []
  const dIso = selectedDateIso.value
  const allTks = ticketsStore.tickets || []

  return (scheduleStore.events || [])
    .filter(ev => {
      if (String(ev.event_type || '').toLowerCase() === 'absence') return false
      const evDay = String(ev.start_time || '').slice(0, 10)
      if (evDay !== dIso) return false
      return techMatches(ev.technician_id) || techMatches(ev.extendedProps?.technicianName)
    })
    .sort((a, b) => String(a.start_time).localeCompare(String(b.start_time)))
    .map(ev => {
      const tidClean = String(ev.ticket_id || '').replace(/^#/, '').trim().toLowerCase()
      const matchedTk = tidClean
        ? allTks.find(t => [t.id, t.ticket_code, t.ekoen_code, t.ticket_number].some(c => String(c || '').replace(/^#/, '').trim().toLowerCase() === tidClean))
        : null

      const sTime = String(ev.start_time || '').slice(11, 16)
      const eTime = String(ev.end_time || '').slice(11, 16)
      const timeRange = sTime ? (eTime ? `${sTime}–${eTime}` : sTime) : 'Cały dzień'

      if (matchedTk) {
        return { id: ev.id, ...buildJobFromTicket(matchedTk, timeRange) }
      }
      const qp = normalizeShortQp(ev.title)
      const st = findStationMeta(qp)
      return {
        id: ev.id,
        jobKey: `EV_${ev.id}`,
        ticketCode: String(ev.ticket_id || '').replace(/^#/, '').trim(),
        ticketObj: null,
        module: 'ekoen',
        qp,
        model: st?.model || '',
        client: st?.client_id || '',
        location: st ? [st.city, st.street, st.street_number].filter(Boolean).join(' ') : '',
        gpsLat: parseFloat(String(st?.gps_lat || '').replace(',', '.')),
        gpsLng: parseFloat(String(st?.gps_lng || '').replace(',', '.')),
        title: ev.title || 'Wizyta serwisowa',
        description: ev.description || '',
        rawDiagnoza: '',
        partsStr: '',
        workStatus: 'Zaplanowana',
        timeRange
      }
    })
})

const assignedOpenTickets = computed(() => {
  const scheduledCodes = new Set(dayScheduledVisits.value.map(v => v.ticketCode.toLowerCase()).filter(Boolean))
  return (ticketsStore.tickets || [])
    .filter(t => {
      if (!techMatches(t.technician_id || t.technician)) return false
      const stLow = `${t.status || ''} ${t.ticket_status || ''}`.toLowerCase()
      if (stLow.includes('zakończ') || stLow.includes('zamknięt') || stLow.includes('closed') || stLow.includes('anulow') || stLow.includes('rozliczone')) {
        return false
      }
      const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').replace(/^#/, '').trim().toLowerCase()
      return !scheduledCodes.has(code)
    })
    .slice(0, 25)
    .map(t => buildJobFromTicket(t))
})

const allAvailableJobs = computed(() => [...dayScheduledVisits.value, ...assignedOpenTickets.value])

const activeJob = computed(() =>
  allAvailableJobs.value.find(j => j.jobKey === activeJobKey.value) || allAvailableJobs.value[0] || null
)

watch(allAvailableJobs, (list) => {
  if (list.length > 0 && !list.some(j => j.jobKey === activeJobKey.value)) {
    activeJobKey.value = list[0].jobKey
  }
}, { immediate: true })

const selectActiveJob = (key) => {
  activeJobKey.value = key
}

// --- STOPER WIZYTY GPS (TRWAŁY W LOCALSTORAGE) ---
const activeTimers = ref({})
const nowTickMs = ref(Date.now())
let clockInterval = null

try {
  activeTimers.value = JSON.parse(localStorage.getItem(TIMERS_STORAGE_KEY) || '{}') || {}
} catch (_) {}

const persistTimers = () => {
  try { localStorage.setItem(TIMERS_STORAGE_KEY, JSON.stringify(activeTimers.value)) } catch (_) {}
}

const activeTimerForCurrentJob = computed(() =>
  activeJob.value ? activeTimers.value[activeJob.value.jobKey] || null : null
)

const liveElapsedSec = computed(() => {
  const t = activeTimerForCurrentJob.value
  if (!t?.startedAt) return 0
  return Math.max(0, Math.floor((nowTickMs.value - t.startedAt) / 1000))
})

const liveElapsedFormatted = computed(() => {
  const s = liveElapsedSec.value
  const pad = n => String(n).padStart(2, '0')
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
})

const liveRbhFormatted = computed(() => {
  const hrs = liveElapsedSec.value / 3600
  return (Math.max(0.5, Math.ceil(hrs * 2) / 2)).toFixed(1)
})

const startWorkTimer = () => {
  if (!activeJob.value) return
  const key = activeJob.value.jobKey
  const now = new Date()
  const startClock = now.toTimeString().slice(0, 5)

  activeTimers.value = {
    ...activeTimers.value,
    [key]: { startedAt: now.getTime(), startClock, gpsText: '' }
  }
  persistTimers()

  if (props.extPrefs?.mobileFeatures?.gpsCheckIn && navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (activeTimers.value[key]) {
          activeTimers.value[key].gpsText = `${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`
          persistTimers()
        }
      },
      () => {},
      { enableHighAccuracy: true, timeout: 7000 }
    )
  }
}

const stopWorkTimerAndLog = () => {
  const job = activeJob.value
  const t = activeTimerForCurrentJob.value
  if (!job || !t) return

  const endClock = new Date().toTimeString().slice(0, 5)
  const rbh = liveRbhFormatted.value
  const gpsNote = t.gpsText ? ` • GPS: ${t.gpsText}` : ''
  const logLine = `[WIZYTA ${selectedDateIso.value} ${t.startClock}–${endClock} • ${rbh} RBH${gpsNote}]`

  const next = { ...activeTimers.value }
  delete next[job.jobKey]
  activeTimers.value = next
  persistTimers()

  fieldDiagForm.value.diagnosisText = [fieldDiagForm.value.diagnosisText.trim(), logLine].filter(Boolean).join('\n')
  cockpitTab.value = 'report'
  emit('notify', `Zakończono pomiar czasu (${rbh} RBH) — dopisano do diagnozy!`)
}

const navigateToActiveJob = () => {
  const j = activeJob.value
  if (!j) return
  if (!isNaN(j.gpsLat) && !isNaN(j.gpsLng) && (j.gpsLat !== 0 || j.gpsLng !== 0)) {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${j.gpsLat},${j.gpsLng}`, '_blank')
    return
  }
  if (j.location) {
    window.open(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(j.location)}`, '_blank')
  } else {
    emit('notify', 'Brak współrzędnych lub adresu dla wybranej pozycji.')
  }
}

const openInLogisticsPlanner = () => {
  isFullscreen.value = false
  const payload = {
    techId: selectedTechObj.value?.id || '',
    dateFrom: selectedDateIso.value,
    dateTo: selectedDateIso.value,
    ts: Date.now()
  }
  settingsStore.pendingLogisticsJump = payload
  window.dispatchEvent(new CustomEvent('ekoen:open-logistics', { detail: payload }))
}

const jumpToFullTicketCard = () => {
  if (!activeJob.value?.ticketCode) return
  isFullscreen.value = false
  ticketsStore.requestTicketJump?.({
    ticketCode: activeJob.value.ticketCode,
    qp: activeJob.value.qp,
    targetModule: activeJob.value.module,
    fromView: 'settings'
  })
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

// --- AUTO-MAGAZYN SERWISANTA + SKANER KODÓW KAMERĄ ---
const selectedStockSource = ref('ZG')
const partSearchQuery = ref('')
const onlyAvailableStock = ref(true)
const isScannerActive = ref(false)
const scannerHint = ref('')
const scannerVideoRef = ref(null)
let mediaStream = null
let barcodePollTimer = null

watch(selectedTechObj, (t) => {
  if (t?.id) selectedStockSource.value = t.id
}, { immediate: true })

const getPartStockForSource = (part, srcId) => {
  if (srcId === 'ZG') return parseInt(part.zg_stock, 10) || 0
  if (srcId === 'WA') return parseInt(part.warsaw_stock, 10) || 0
  const techName = selectedTechObj.value?.name
  if (techName && part[techName] !== undefined) return parseInt(part[techName], 10) || 0
  return 0
}

const filteredVanParts = computed(() => {
  const q = partSearchQuery.value.trim().toLowerCase()
  const src = selectedStockSource.value
  return (storageStore.parts || [])
    .filter(p => !p.vehicle_plate)
    .map(p => ({
      raw: p,
      sku: p.id_sku || p.sku || '',
      name: p.name || '',
      category: p.category || 'Część',
      availableQty: getPartStockForSource(p, src)
    }))
    .filter(item => {
      if (onlyAvailableStock.value && item.availableQty <= 0) return false
      if (!q) return true
      return `${item.sku} ${item.name} ${item.category}`.toLowerCase().includes(q)
    })
})

const stopCameraScanner = () => {
  isScannerActive.value = false
  scannerHint.value = ''
  if (barcodePollTimer) { clearInterval(barcodePollTimer); barcodePollTimer = null }
  if (mediaStream) {
    mediaStream.getTracks().forEach(tr => tr.stop())
    mediaStream = null
  }
}

const toggleCameraScanner = async () => {
  if (isScannerActive.value) {
    stopCameraScanner()
    return
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    emit('notify', 'Przeglądarka nie udostępnia kamery w tym trybie.')
    return
  }
  try {
    isScannerActive.value = true
    mediaStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
    if (scannerVideoRef.value) {
      scannerVideoRef.value.srcObject = mediaStream
    }
    if ('BarcodeDetector' in window) {
      const detector = new window.BarcodeDetector()
      barcodePollTimer = setInterval(async () => {
        if (!scannerVideoRef.value) return
        try {
          const codes = await detector.detect(scannerVideoRef.value)
          if (codes?.length > 0 && codes[0].rawValue) {
            partSearchQuery.value = String(codes[0].rawValue).trim()
            onlyAvailableStock.value = false
            emit('notify', `Zeskanowano kod: ${partSearchQuery.value}`)
            stopCameraScanner()
          }
        } catch (_) {}
      }, 450)
    } else {
      scannerHint.value = 'Podgląd kamery aktywny — odczytaj indeks SKU i wpisz go w polu poniżej.'
    }
  } catch (_) {
    stopCameraScanner()
    emit('notify', 'Brak uprawnień do kamery urządzenia.')
  }
}

// --- BUFOR OFFLINE + WYKONYWANIE OPERACJI ---
const isBrowserOnline = ref(typeof navigator !== 'undefined' ? navigator.onLine : true)
const forceOfflineBuffer = ref(false)
const isFlushingQueue = ref(false)
const offlineQueue = ref([])

try {
  offlineQueue.value = JSON.parse(localStorage.getItem(OFFLINE_QUEUE_KEY) || '[]') || []
} catch (_) {}

const persistOfflineQueue = () => {
  try { localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(offlineQueue.value)) } catch (_) {}
}

const isEffectiveOffline = computed(() => !isBrowserOnline.value || forceOfflineBuffer.value)

const runFieldGas = (fnName, payload) =>
  new Promise((resolve, reject) => {
    if (typeof google === 'undefined' || !google.script?.run || typeof google.script.run[fnName] !== 'function') {
      resolve({ success: true, __localMock: true })
      return
    }
    google.script.run
      .withSuccessHandler(res => {
        const parsed = typeof res === 'string' ? (() => { try { return JSON.parse(res) } catch (_) { return { success: true } } })() : res
        if (parsed && parsed.success === false) reject(new Error(parsed.error || parsed.message || 'Błąd zapisu'))
        else resolve(parsed)
      })
      .withFailureHandler(err => reject(err))
      [fnName](payload)
  })

const consumePartOnActiveJob = async (pt) => {
  if (!activeJob.value?.ticketCode) {
    emit('notify', 'Wybierz zlecenie docelowe przed zdjęciem części ze stanu!')
    return
  }
  const src = selectedStockSource.value
  const tCode = activeJob.value.ticketCode

  // Optymistyczna aktualizacja stanu w pamięci (0 ms)
  if (src === 'ZG') pt.raw.zg_stock = Math.max(0, (parseInt(pt.raw.zg_stock, 10) || 0) - 1)
  else if (src === 'WA') pt.raw.warsaw_stock = Math.max(0, (parseInt(pt.raw.warsaw_stock, 10) || 0) - 1)
  else if (selectedTechObj.value?.name) {
    const col = selectedTechObj.value.name
    pt.raw[col] = Math.max(0, (parseInt(pt.raw[col], 10) || 0) - 1)
  }
  pt.raw.used_stock = (parseInt(pt.raw.used_stock, 10) || 0) + 1

  const opPayload = {
    type: 'ZUŻYCIE',
    part_sku: pt.sku,
    quantity: 1,
    from: src,
    ticket_number: tCode,
    technician_id: selectedTechObj.value?.id || src,
    notes: 'Zużycie z Kokpitu Terenowego'
  }

  if (isEffectiveOffline.value) {
    offlineQueue.value.push({
      id: `oq_${Date.now()}`,
      kind: 'PART_USE',
      fnName: 'saveStorageOperation',
      payload: opPayload,
      ticketLabel: `#${tCode}`,
      summary: `${pt.sku} (${pt.name}) × 1 szt.`,
      createdAt: new Date().toTimeString().slice(0, 5)
    })
    persistOfflineQueue()
    emit('notify', `Zapisano zużycie ${pt.sku} w buforze Offline!`)
    return
  }

  try {
    await runFieldGas('saveStorageOperation', opPayload)
    emit('notify', `Zdjęto ze stanu: ${pt.sku} → #${tCode}`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu rozchodu magazynowego.')
  }
}

// --- SZYBKA DIAGNOZA I GENERATOR PROTOKOŁU PDF ---
const showReportPdfModal = ref(false)
const isSavingDiag = ref(false)
const fieldDiagForm = ref({
  ticketStatus: 'W trakcie realizacji',
  diagnosisText: ''
})

watch(activeJob, (jb) => {
  if (!jb) return
  fieldDiagForm.value.ticketStatus = jb.workStatus && jb.workStatus !== 'Nowe' ? jb.workStatus : 'W trakcie realizacji'
  fieldDiagForm.value.diagnosisText = jb.rawDiagnoza || ''
}, { immediate: true })

const saveFieldDiagnosis = async () => {
  const jb = activeJob.value
  if (!jb?.ticketObj) return

  const statusVal = fieldDiagForm.value.ticketStatus
  const diagVal = fieldDiagForm.value.diagnosisText.trim()

  // Optymistyczna aktualizacja zlecenia w pamięci
  jb.ticketObj.ticket_status = statusVal
  jb.ticketObj.raw_diagnoza = diagVal

  const fnName = jb.module === 'ekoen' ? 'createEkoenTicketInBase' : 'saveAxonTicketToBase'
  const rpcPayload = jb.module === 'ekoen'
    ? { id: jb.ticketObj.id, ticket_number: jb.ticketCode, qp_id: jb.qp, ticket_status: statusVal, raw_diagnoza: diagVal }
    : { id: jb.ticketCode, ticket_code: jb.ticketCode, qp_id: jb.qp, ticket_status: statusVal, raw_diagnoza: diagVal }

  if (isEffectiveOffline.value) {
    offlineQueue.value.push({
      id: `oq_${Date.now()}`,
      kind: 'DIAGNOSIS',
      fnName,
      payload: rpcPayload,
      ticketLabel: `#${jb.ticketCode}`,
      summary: `Status: ${statusVal} • ${diagVal.slice(0, 60) || 'Aktualizacja statusu'}`,
      createdAt: new Date().toTimeString().slice(0, 5)
    })
    persistOfflineQueue()
    emit('notify', `Zapisano diagnozę #${jb.ticketCode} w buforze Offline!`)
    return
  }

  isSavingDiag.value = true
  try {
    await runFieldGas(fnName, rpcPayload)
    emit('notify', `Zapisano diagnozę i status w zleceniu #${jb.ticketCode}!`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu diagnozy.')
  } finally {
    isSavingDiag.value = false
  }
}

const removeOfflineQueueItem = (id) => {
  offlineQueue.value = offlineQueue.value.filter(x => x.id !== id)
  persistOfflineQueue()
}

const flushOfflineQueue = async () => {
  if (!isBrowserOnline.value || offlineQueue.value.length === 0 || isFlushingQueue.value) return
  isFlushingQueue.value = true
  const remaining = []

  for (const item of offlineQueue.value) {
    try {
      await runFieldGas(item.fnName, item.payload)
    } catch (_) {
      remaining.push(item)
    }
  }

  offlineQueue.value = remaining
  persistOfflineQueue()
  isFlushingQueue.value = false
  forceOfflineBuffer.value = false
  refreshAllFieldData()
  emit('notify', remaining.length === 0 ? 'Zsynchronizowano wszystkie operacje z bufora Offline!' : `Pozostało do wysłania: ${remaining.length}`)
}

const onReportPdfSaved = () => {
  ticketsStore.fetchTicketsData?.(true)
  emit('notify', 'Wygenerowano i podpięto protokół PDF!')
}

const refreshAllFieldData = async () => {
  isRefreshing.value = true
  await Promise.allSettled([
    scheduleStore.fetchScheduleData?.(true),
    ticketsStore.fetchTicketsData?.(true),
    storageStore.fetchStorageData?.(true),
    stationsStore.fetchStationsData?.(true),
    techniciansStore.fetchTechniciansData?.(true)
  ])
  isRefreshing.value = false
}

const onOnlineChange = () => {
  isBrowserOnline.value = navigator.onLine
  if (navigator.onLine && !forceOfflineBuffer.value && offlineQueue.value.length > 0) {
    flushOfflineQueue()
  }
}

onMounted(() => {
  clockInterval = setInterval(() => { nowTickMs.value = Date.now() }, 1000)
  window.addEventListener('online', onOnlineChange)
  window.addEventListener('offline', onOnlineChange)

  if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData?.(true)
  if (!ticketsStore.tickets?.length) ticketsStore.fetchTicketsData?.(true)
  if (!storageStore.parts?.length) storageStore.fetchStorageData?.(true)
  if (!stationsStore.stations?.length) stationsStore.fetchStationsData?.(true)
  if (!techniciansStore.technicians?.length) techniciansStore.fetchTechniciansData?.(true)
})

onUnmounted(() => {
  stopCameraScanner()
  if (clockInterval) clearInterval(clockInterval)
  window.removeEventListener('online', onOnlineChange)
  window.removeEventListener('offline', onOnlineChange)
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>