<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      @paste="handleClipboardPaste"
      class="fixed inset-0 z-[35000] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-[1320px] overflow-hidden border flex flex-col h-[94dvh] sm:h-auto max-h-[94dvh] relative transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'"
        @click="closeDropdowns"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK MODALA                                              -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-8 py-3.5 sm:py-4 border-b flex justify-between items-center gap-3 flex-wrap shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                  {{ internalTarget
                    ? (internalTarget.mode === 'REOPEN'
                      ? `Ponowne Otwarcie #${internalTarget.code}`
                      : `Edycja Zgłoszenia #${internalTarget.code}`)
                    : (creationMode === 'MASS' ? 'Nowa Masowa Akcja Serwisowa (GT)' : 'Nowe Zgłoszenie Serwisowe')
                  }}
                </h3>

                <span
                  v-if="internalTarget"
                  class="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border shrink-0"
                  :class="internalTarget.mode === 'REOPEN'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : ''"
                  :style="internalTarget.mode !== 'REOPEN' ? { backgroundColor: `${activeAccentHex}16`, borderColor: `${activeAccentHex}40`, color: activeAccentHex } : {}"
                >
                  {{ internalTarget.mode === 'REOPEN' ? `↺ Ożywienie • ${internalTarget.sourceLabel}` : `✎ Edycja • ${internalTarget.sourceLabel}` }}
                </span>
                <span
                  v-else-if="creationMode === 'SINGLE' && detectedModelLabel"
                  class="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold border shrink-0"
                  :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  {{ detectedModelLabel }}
                </span>
              </div>
              <p class="hidden sm:block text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                {{ creationMode === 'MASS' && !internalTarget
                  ? 'Wybierz klienta, stacje z bazy lub listy QP, zespół techników i horyzont realizacji w miesiącach'
                  : 'Automatyczna weryfikacja duplikatów w Axon, Ekoen i Akcjach GT oraz ożywianie dawnych zgłoszeń'
                }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 sm:gap-3 ml-auto">
            <!-- Powrót do czystego formularza nowego zgłoszenia, jeśli przełączono z poziomu historii/alertu -->
            <button
              v-if="internalTarget && !editTicket"
              type="button"
              @click="resetToNewCreationKeepStation"
              class="px-3 py-1.5 rounded-xl border text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[var(--tfm-accent)]' : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70'"
            >
              ← Nowe zgłoszenie
            </button>

            <!-- Przełącznik dla ról decyzyjnych: Zgłoszenie do weryfikacji (ZGL) vs Bezpośrednie Zlecenie -->
            <button
              v-if="!internalTarget && !editTicket && creationMode === 'SINGLE' && canDirectCreateOrder"
              type="button"
              @click="submitAsSubmission = !submitAsSubmission"
              class="px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              :class="submitAsSubmission
                ? 'border-amber-400 bg-amber-500/15 text-amber-500'
                : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600')"
              title="Wybierz czy utworzyć zgłoszenie w poczekalni weryfikacji (ZGL), czy od razu aktywne zlecenie (QP-XXX-001)"
            >
              {{ submitAsSubmission ? 'Tryb: Do weryfikacji (ZGL)' : 'Tryb: Od razu Zlecenie' }}
            </button>

            <!-- Przełącznik Pojedyncze zlecenie / Masowa akcja (GT) -->
            <div
              v-if="!internalTarget && !editTicket && canCreateMassAction"
              class="p-1 rounded-2xl border flex items-center gap-1"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
            >
              <button
                type="button"
                @click="switchCreationMode('SINGLE')"
                class="px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="creationMode === 'SINGLE'
                  ? 'text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                :style="creationMode === 'SINGLE' ? { backgroundColor: activeAccentHex } : {}"
              >
                Pojedyncze
              </button>
              <button
                type="button"
                @click="switchCreationMode('MASS')"
                class="px-2.5 sm:px-3.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="creationMode === 'MASS'
                  ? 'text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                :style="creationMode === 'MASS' ? { backgroundColor: activeAccentHex } : {}"
              >
                Akcja (GT)
              </button>
            </div>

            <button
              type="button"
              @click="$emit('close')"
              class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-rose-500 hover:bg-slate-100'"
            >✕</button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- KOMUNIKAT DECYZYJNY: AKTYWNE ZGŁOSZENIE NA STACJI (AXON/EKO/GT) -->
        <!-- ============================================================ -->
        <div
          v-if="showActiveConflictPrompt && activeStationTickets.length > 0 && !internalTarget"
          class="absolute inset-0 z-[70] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          @click.self="confirmCreateNewDespiteActive"
        >
          <div
            class="w-full max-w-xl rounded-3xl border shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
            :class="isDark ? 'bg-slate-900 border-amber-500/40 text-slate-100' : 'bg-white border-amber-300 text-slate-800'"
          >
            <div
              class="px-5 py-4 border-b flex items-start gap-3"
              :class="isDark ? 'bg-amber-500/10 border-slate-800' : 'bg-amber-50/90 border-amber-200/80'"
            >
              <div class="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 font-black text-base shadow-sm">
                !
              </div>
              <div class="min-w-0 flex-1">
                <h4 class="text-xs sm:text-sm font-black uppercase tracking-wider" :class="isDark ? 'text-amber-300' : 'text-amber-950'">
                  Stacja {{ normalizedCurrentQp }} ma już aktywne zgłoszenie ({{ activeStationTickets.length }})
                </h4>
                <p class="text-[11px] font-semibold mt-0.5 leading-snug" :class="isDark ? 'text-slate-300' : 'text-amber-900/80'">
                  Wybierz edycję aktualnego zlecenia (wczyta dane bez nadawania nowego numeru) lub utwórz mimo to zupełnie nowe zgłoszenie.
                </p>
              </div>
            </div>

            <div class="p-4 overflow-y-auto ticket-custom-scrollbar space-y-2.5 flex-1">
              <div
                v-for="actTk in activeStationTickets"
                :key="'conf_' + actTk.uid"
                class="p-3.5 rounded-2xl border flex items-center justify-between gap-3 transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 hover:border-slate-700' : 'bg-slate-50/90 border-slate-200 hover:bg-white'"
              >
                <div class="min-w-0 flex-1 space-y-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="px-2 py-0.5 rounded text-[9px] font-black uppercase border" :class="getSourcePillClass(actTk.sourceType)">
                      {{ actTk.sourceLabel }}
                    </span>
                    <span class="font-mono font-black text-xs" :style="{ color: activeAccentHex }">
                      #{{ actTk.code }}
                    </span>
                    <span
                      class="px-2 py-0.5 rounded text-[9px] font-black uppercase border"
                      :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                    >
                      {{ actTk.statusLabel }}
                    </span>
                    <span v-if="actTk.techLabel" class="text-[10px] font-bold text-slate-400 truncate">
                      • {{ actTk.techLabel }}
                    </span>
                  </div>
                  <div class="text-xs font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ actTk.title || 'Zgłoszenie serwisowe' }}
                  </div>
                </div>

                <button
                  type="button"
                  @click="loadHistoryTicketIntoForm(actTk, 'EDIT')"
                  class="px-3.5 py-2 rounded-xl text-white text-[10.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer hover:brightness-95 shadow-xs"
                  :style="{ backgroundColor: activeAccentHex }"
                >
                  ✎ Edytuj
                </button>
              </div>
            </div>

            <div
              class="px-5 py-3.5 border-t flex flex-wrap items-center justify-end gap-2.5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <button
                type="button"
                @click="confirmCreateNewDespiteActive"
                class="px-4 py-2.5 rounded-xl border text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'"
              >
                + Utwórz mimo to nowe
              </button>
              <button
                type="button"
                @click="loadHistoryTicketIntoForm(activeStationTickets[0], 'EDIT')"
                class="px-5 py-2.5 rounded-xl text-white text-[11px] font-black uppercase tracking-wider cursor-pointer hover:brightness-95 shadow-md"
                :style="{ backgroundColor: activeAccentHex }"
              >
                ✎ Edytuj aktualne (#{{ activeStationTickets[0].code }})
              </button>
            </div>
          </div>
        </div>

        <!-- MOBILNY PRZEŁĄCZNIK FORMULARZ / HISTORIA STACJI (< 1280px) -->
        <div
          v-if="creationMode === 'SINGLE' || internalTarget"
          class="xl:hidden px-4 py-2 border-b shrink-0"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div
            class="grid grid-cols-2 p-1 rounded-xl border gap-1"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="mobileSingleTab = 'FORM'"
              class="py-1.5 px-3 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="mobileSingleTab === 'FORM'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              Formularz zlecenia
            </button>
            <button
              type="button"
              @click="mobileSingleTab = 'HISTORY'"
              class="py-1.5 px-3 rounded-lg text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
              :class="mobileSingleTab === 'HISTORY'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              <span>Historia / Ożyw</span>
              <span
                v-if="stationHistory.length > 0"
                class="px-1.5 py-0.2 rounded-full text-[10px] font-mono text-white"
                :style="{ backgroundColor: activeStationTickets.length > 0 ? '#f59e0b' : activeAccentHex }"
              >
                {{ stationHistory.length }}
              </span>
            </button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- CIAŁO MODALA: TRYB MASOWEJ AKCJI (GT)                        -->
        <!-- ============================================================ -->
        <div v-if="creationMode === 'MASS' && !internalTarget && !editTicket" class="flex-1 overflow-y-auto ticket-custom-scrollbar p-4 sm:p-6">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            <!-- LEWA KOLUMNA (5/12): PARAMETRY AKCJI, MIESIĄCE I ZESPÓŁ TECHNIKÓW -->
            <div class="lg:col-span-5 space-y-4">
              <div
                class="border rounded-2xl p-5 shadow-2xs space-y-4"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
              >
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Klient *</label>
                    <input
                      v-model="form.client"
                      list="tfmMassClientsList"
                      @change="onMassClientChange"
                      type="text"
                      placeholder="np. ORLEN / EKOEN"
                      class="tfm-input w-full border rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                        validationError === 'mass_client' ? '!border-rose-500' : ''
                      ]"
                    />
                    <datalist id="tfmMassClientsList">
                      <option v-for="cl in massUniqueClients" :key="cl" :value="cl" />
                    </datalist>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Rodzaj akcji</label>
                    <select
                      v-model="form.action_type"
                      class="tfm-input w-full border rounded-xl px-3 py-2 text-xs font-bold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700'"
                    >
                      <option value="PRZEGLĄD">Przegląd okresowy</option>
                      <option value="POMIARY UDT">Pomiary UDT</option>
                      <option value="REWORK / HW">Kampania Rework / HW</option>
                      <option value="AKTUALIZACJA SW">Aktualizacja SW</option>
                      <option value="AUDYT / INNE">Audyt / Inna akcja</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Nazwa / Temat akcji grupowej *</label>
                  <input
                    v-model="form.title"
                    type="text"
                    placeholder="np. Przegląd roczny 100 stacji DC"
                    class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none"
                    :class="[
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                      validationError === 'title' ? '!border-rose-500' : ''
                    ]"
                  />
                </div>

                <!-- Horyzont czasowy w miesiącach -->
                <div
                  class="p-3.5 rounded-xl border space-y-2.5"
                  :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50/90 border-slate-200'"
                >
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                      Planowany czas wykonania
                    </span>
                    <div class="flex items-center gap-1">
                      <button
                        v-for="mPreset in [1, 2, 3, 5, 6, 12]"
                        :key="mPreset"
                        type="button"
                        @click="setMassPlannedMonths(mPreset)"
                        class="px-2 py-0.5 rounded-md text-[10px] font-mono font-black border cursor-pointer transition-colors"
                        :class="Number(form.planned_months) === mPreset
                          ? 'text-white'
                          : (isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-slate-200 text-slate-600')"
                        :style="Number(form.planned_months) === mPreset ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
                      >
                        {{ mPreset }}m
                      </button>
                    </div>
                  </div>

                  <div class="grid grid-cols-3 gap-2">
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Miesięcy</span>
                      <input
                        type="number"
                        min="0.5"
                        max="36"
                        step="0.5"
                        v-model.number="form.planned_months"
                        @input="recalcMassEndDate"
                        class="w-full h-8 px-2.5 rounded-lg border font-mono text-xs font-black"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Start</span>
                      <input
                        type="date"
                        v-model="form.start_date"
                        @change="recalcMassEndDate"
                        class="w-full h-8 px-2 rounded-lg border font-mono text-[11px] font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Koniec planu</span>
                      <input
                        type="date"
                        v-model="form.end_date"
                        class="w-full h-8 px-2 rounded-lg border font-mono text-[11px] font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                      />
                    </div>
                  </div>
                </div>

                <!-- Wybór wszystkich zaangażowanych techników -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <label class="text-[10px] font-black uppercase tracking-widest text-slate-400">
                      Technicy biorący udział ({{ form.massTechs.length }})
                    </label>
                    <button
                      type="button"
                      @click="autoPickMassTechsFromStations"
                      class="text-[10px] font-extrabold hover:underline cursor-pointer"
                      :style="{ color: activeAccentHex }"
                    >
                      + Pobierz opiekunów wybranych stacji
                    </button>
                  </div>

                  <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto ticket-custom-scrollbar p-0.5">
                    <button
                      v-for="tName in availableTechNames"
                      :key="tName"
                      type="button"
                      @click="toggleMassTech(tName)"
                      class="px-2.5 py-1 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-all"
                      :class="form.massTechs.includes(tName)
                        ? 'text-white shadow-2xs'
                        : (isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600')"
                      :style="form.massTechs.includes(tName) ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
                    >
                      {{ tName }}
                    </button>
                  </div>

                  <label class="flex items-center gap-2 text-[11px] font-bold text-slate-400 cursor-pointer pt-1">
                    <input type="checkbox" v-model="form.autoAssignRegionalTech" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>Przypisz każdą stację do jej rejonowego opiekuna z Bazy Stacji</span>
                  </label>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Instrukcja / Zakres prac dla serwisu</label>
                  <textarea
                    v-model="form.description"
                    rows="3"
                    placeholder="Wspólne wytyczne dla techników realizujących tę akcję..."
                    class="tfm-input w-full p-2.5 rounded-xl border text-xs font-medium resize-y focus:outline-none"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  ></textarea>
                </div>
              </div>
            </div>

            <!-- PRAWA KOLUMNA (7/12): DOBÓR STACJI Z BAZY LUB WKLEJENIE LISTY QP -->
            <div
              class="lg:col-span-7 border rounded-2xl p-5 shadow-2xs flex flex-col gap-3 min-h-[480px]"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="massPickerTab = 'BASE'"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase border cursor-pointer transition-colors"
                    :class="massPickerTab === 'BASE' ? 'text-white' : (isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600')"
                    :style="massPickerTab === 'BASE' ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
                  >
                    Wybierz z Bazy Stacji
                  </button>
                  <button
                    type="button"
                    @click="massPickerTab = 'PASTE'"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase border cursor-pointer transition-colors"
                    :class="massPickerTab === 'PASTE' ? 'text-white' : (isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600')"
                    :style="massPickerTab === 'PASTE' ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
                  >
                    Wklej listę QP / Adresów
                  </button>
                </div>

                <span
                  class="px-3 py-1 rounded-xl border font-mono text-xs font-black"
                  :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}40`, color: activeAccentHex }"
                >
                  Wybrano stacji: {{ massSelectedStationsMap.size }}
                </span>
              </div>

              <!-- Tryb A: Filtrowanie z Bazy Stacji -->
              <div v-if="massPickerTab === 'BASE'" class="flex-1 flex flex-col gap-2.5 min-h-0">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    v-model="massStFilter.client"
                    class="h-9 px-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    <option value="ALL">Wszyscy klienci</option>
                    <option v-for="cl in massUniqueClients" :key="cl" :value="cl">{{ cl }}</option>
                  </select>

                  <select
                    v-model="massStFilter.model"
                    class="h-9 px-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    <option value="ALL">Wszystkie modele stacji</option>
                    <option v-for="md in massUniqueModels" :key="md" :value="md">{{ md }}</option>
                  </select>

                  <input
                    v-model="massStFilter.q"
                    type="text"
                    placeholder="Miasto, ulica lub QP..."
                    class="tfm-input h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-400 font-bold">Pasujących w bazie: {{ massFilteredStations.length }}</span>
                  <div class="flex gap-3">
                    <button type="button" @click="selectAllFilteredMassStations" class="font-black hover:underline cursor-pointer" :style="{ color: activeAccentHex }">
                      + Zaznacz wszystkie widoczne ({{ massFilteredStations.length }})
                    </button>
                    <button v-if="massSelectedStationsMap.size > 0" type="button" @click="massSelectedStationsMap = new Map()" class="font-bold text-rose-500 hover:underline cursor-pointer">
                      Wyczyść wybór
                    </button>
                  </div>
                </div>

                <div
                  class="flex-1 rounded-2xl border overflow-y-auto max-h-[380px] ticket-custom-scrollbar divide-y"
                  :class="isDark ? 'bg-slate-950 border-slate-800 divide-slate-800' : 'bg-slate-50/40 border-slate-200 divide-slate-100'"
                >
                  <label
                    v-for="st in massFilteredStations.slice(0, 350)"
                    :key="st.qp"
                    class="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs cursor-pointer transition-colors"
                    :class="isDark ? 'hover:bg-slate-900' : 'hover:bg-white'"
                  >
                    <div class="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        :checked="massSelectedStationsMap.has(st.qp)"
                        @change="togglePickMassStation(st)"
                        class="w-4 h-4 rounded"
                        :style="{ accentColor: activeAccentHex }"
                      />
                      <span class="font-mono font-black shrink-0" :style="{ color: activeAccentHex }">{{ st.qp }}</span>
                      <span class="font-bold truncate">{{ st.client }}</span>
                      <span class="text-slate-400 truncate">{{ [st.city, st.street].filter(Boolean).join(', ') }}</span>
                    </div>
                    <span class="text-[10.5px] font-mono text-slate-400 shrink-0">{{ st.model }}</span>
                  </label>
                </div>
              </div>

              <!-- Tryb B: Wklejanie listy kodów QP / adresów -->
              <div v-else class="flex-1 flex flex-col gap-3">
                <p class="text-xs text-slate-400 font-medium">
                  Wklej numery stacji <strong>QP</strong> (po jednym w wierszu) albo wiersze z adresem np. <code class="font-mono">QP-14991; Wrocław; ul. Legnicka 58</code>:
                </p>
                <textarea
                  v-model="massPasteRawText"
                  rows="11"
                  placeholder="QP-10288&#10;QP-14991&#10;QP-20536; Warszawa; ul. Żelazna 51"
                  class="tfm-input w-full flex-1 p-3.5 rounded-2xl border font-mono text-xs focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                ></textarea>
                <button
                  type="button"
                  @click="parseAndAddMassPastedStations"
                  class="self-start px-4 py-2 rounded-xl text-white text-xs font-black uppercase tracking-wider cursor-pointer hover:brightness-95"
                  :style="{ backgroundColor: activeAccentHex }"
                >
                  + Rozpoznaj i dodaj stacje
                </button>
              </div>
            </div>

          </div>
        </div>

        <!-- ============================================================ -->
        <!-- CIAŁO MODALA: POJEDYNCZE ZGŁOSZENIE / EDYCJA / OŻYWIENIE     -->
        <!-- ============================================================ -->
        <div v-else class="flex-1 overflow-y-auto ticket-custom-scrollbar p-4 sm:p-6">
          <div class="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start h-full">

            <!-- LEWA KOLUMNA: FORMULARZ ZGŁOSZENIA -->
            <div
              class="xl:col-span-3 space-y-4 flex-col"
              :class="mobileSingleTab !== 'FORM' ? 'hidden xl:flex' : 'flex'"
            >
              <!-- ALERT BANNER Z WARUNKAMI STACJI (TRYB | GWARANCJA EEP | ROZLICZENIE | SLA) + WYJĄTEK PER ZLECENIE -->
              <div
                v-if="selectedTicketStationEntry"
                class="rounded-2xl border p-3.5 sm:p-4 space-y-3 animate-fadeIn"
                :class="selectedTicketStationEntry.serviceProfile.warranty.isOnEepWarranty
                  ? (isDark ? 'bg-emerald-950/30 border-emerald-500/40' : 'bg-emerald-50/80 border-emerald-300')
                  : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200')"
              >
                <div class="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11px] leading-snug">
                  <span class="font-mono font-black uppercase text-xs" :style="{ color: activeAccentHex }">
                    {{ selectedTicketStationEntry.qp }}
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">Tryb:</strong>
                    <strong class="ml-1" :class="isDark ? 'text-white' : 'text-slate-900'">{{ selectedTicketStationEntry.serviceProfile.trybObslugi || 'Standardowy' }}</strong>
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">Gwarancja EEP:</strong>
                    <strong
                      class="ml-1 font-mono"
                      :class="selectedTicketStationEntry.serviceProfile.warranty.isOnEepWarranty ? 'text-emerald-500' : (isDark ? 'text-slate-300' : 'text-slate-700')"
                    >
                      {{ selectedTicketStationEntry.serviceProfile.warranty.badgeLabel }}
                    </strong>
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">Rozliczenie:</strong>
                    <strong class="ml-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ selectedTicketStationEntry.serviceProfile.wariantRozliczenia || 'Brak wariantu' }}</strong>
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">SLA:</strong>
                    <strong class="ml-1" :class="selectedTicketStationEntry.serviceProfile.slaAktywne ? 'text-indigo-400' : 'text-slate-400'">
                      {{ selectedTicketStationEntry.serviceProfile.slaAktywne ? (selectedTicketStationEntry.serviceProfile.slaWariant || 'Aktywne') : 'Brak SLA' }}
                    </strong>
                  </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center pt-2 border-t" :class="isDark ? 'border-slate-800/80' : 'border-slate-200/80'">
                  <label class="sm:col-span-5 text-[10px] font-black uppercase tracking-wider text-slate-400">
                    Wyjątek rozliczeniowy (tylko to zlecenie):
                  </label>
                  <div class="sm:col-span-7">
                    <select
                      v-model="form.wyjatek_przy_zgloszeniu"
                      class="tfm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option v-for="opt in ticketExceptionOptions" :key="opt" :value="opt">
                        {{ opt }}
                      </option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- OKNO POTWIERDZENIA ŚWIADOMEJ ZMIANY TRYBU ROZLICZENIA (STACJA NA GWARANCJI EEP / UMOWIE) -->
              <div
                v-if="showTicketWarrantyOverrideConfirm && selectedTicketStationEntry"
                class="rounded-2xl border-2 border-amber-500 p-4 space-y-3 shadow-lg animate-fadeIn"
                :class="isDark ? 'bg-amber-950/40 text-amber-100' : 'bg-amber-50 text-amber-950'"
              >
                <div class="text-xs font-black uppercase tracking-wider text-amber-500">
                  ⚠ Stacja {{ selectedTicketStationEntry.qp }} na gwarancji EEP / aktywnej umowie
                </div>
                <p class="text-xs font-semibold leading-relaxed">
                  Wybrano kategorię <strong>Realizacja Oferty (komercyjną)</strong> bez wskazanego wyjątku rozliczeniowego ({{ selectedTicketStationEntry.serviceProfile.warranty.badgeLabel }} • {{ selectedTicketStationEntry.serviceProfile.trybObslugi || 'Aktywna umowa' }}). Czy na pewno chcesz zapisać zlecenie komercyjne?
                </p>
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    @click="showTicketWarrantyOverrideConfirm = false"
                    class="px-3.5 py-1.5 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-amber-300 text-slate-700'"
                  >
                    Wróć i wybierz wyjątek
                  </button>
                  <button
                    type="button"
                    @click="confirmTicketWarrantyOverrideAndSubmit"
                    class="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[10.5px] font-black uppercase cursor-pointer"
                  >
                    Tak, utwórz komercyjne
                  </button>
                </div>
              </div>
              <!-- Baner aktywnego trybu Edycji lub Ponownego Otwarcia (Ożywienia) -->
              <div
                v-if="internalTarget"
                class="rounded-2xl border p-4 space-y-2.5 animate-fadeIn"
                :class="internalTarget.mode === 'REOPEN'
                  ? (isDark ? 'bg-amber-500/10 border-amber-500/40 text-amber-100' : 'bg-amber-50/90 border-amber-300 text-amber-950')
                  : (isDark ? 'bg-emerald-950/30 border-[#58b347]/45 text-emerald-100' : 'bg-[#f0f7f1] border-[#58b347]/40 text-[#1c4516]')"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border" :class="getSourcePillClass(internalTarget.sourceType)">
                      {{ internalTarget.sourceLabel }}
                    </span>
                    <span class="text-xs font-black">
                      {{ internalTarget.mode === 'REOPEN'
                        ? `Ponowne otwarcie zlecenia #${internalTarget.code} (przywrócenie do aktywnych bez nowego numeru)`
                        : `Edycja aktywnego zlecenia #${internalTarget.code} (bez nadawania nowego numeru)`
                      }}
                    </span>
                  </div>

                  <button
                    v-if="!editTicket"
                    type="button"
                    @click="resetToNewCreationKeepStation"
                    class="text-[10px] font-black uppercase underline cursor-pointer opacity-80 hover:opacity-100"
                  >
                    Anuluj i twórz nowe
                  </button>
                </div>

                <!-- Dodatkowe pole powodu ponownego otwarcia -->
                <div v-if="internalTarget.mode === 'REOPEN'" class="pt-1">
                  <label class="block text-[9.5px] font-black uppercase tracking-wider opacity-80 mb-1">
                    Powód ponownego otwarcia / nowe objawy (zostanie dopisany z datą):
                  </label>
                  <input
                    v-model="reopenReasonNote"
                    type="text"
                    placeholder="np. Nawrót usterki po 2 dniach, ponowny błąd złącza CCS2..."
                    class="w-full h-9 px-3 rounded-xl border text-xs font-bold outline-none"
                    :class="isDark ? 'bg-slate-950 border-amber-500/40 text-slate-100' : 'bg-white border-amber-300 text-slate-800'"
                  />
                </div>

                <div
                  v-if="internalTarget.sourceType === 'GT' && internalTarget.gtGroup?.description"
                  class="text-[11px] opacity-85 pt-1 border-t border-current/15"
                >
                  <strong>Wytyczne akcji {{ internalTarget.gtGroup.gt_number }}:</strong> {{ internalTarget.gtGroup.description }}
                </div>
              </div>

              <!-- Dyskretny pasek informacyjny po wybraniu "Utwórz mimo to nowe" -->
              <div
                v-else-if="activeStationTickets.length > 0"
                class="rounded-2xl border px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap text-xs"
                :class="isDark ? 'bg-amber-500/10 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'"
              >
                <span class="font-bold">
                  Stacja ma już {{ activeStationTickets.length }} aktywne zgł. (#{{ activeStationTickets[0].code }}) — tworzysz nowe.
                </span>
                <button
                  type="button"
                  @click="showActiveConflictPrompt = true"
                  class="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
                >
                  Przełącz na edycję
                </button>
              </div>

              <!-- Podpowiedź, gdy stacja nie ma aktywnych, ale ma zamknięte zlecenia Ekoen / GT możliwe do ożywienia -->
              <div
                v-else-if="reopenableClosedTickets.length > 0"
                class="rounded-2xl border px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap text-xs"
                :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
              >
                <span class="font-semibold">
                  Stacja posiada zamknięte zlecenia Ekoen/GT (<strong>{{ reopenableClosedTickets.length }}</strong>) — możesz ożywić ostatnie (#{{ reopenableClosedTickets[0].code }}).
                </span>
                <button
                  type="button"
                  @click="loadHistoryTicketIntoForm(reopenableClosedTickets[0], 'REOPEN')"
                  class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}45`, color: activeAccentHex }"
                >
                  ↺ Otwórz ponownie #{{ reopenableClosedTickets[0].code }}
                </button>
              </div>

              <!-- Kategoria -->
              <div
                class="border rounded-2xl p-4 shadow-2xs"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
              >
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">Kategoria Zgłoszenia *</label>
                <div class="flex flex-wrap gap-2">
                  <button
                    v-for="cat in CATEGORIES"
                    :key="cat.id"
                    @click="form.category = cat.id"
                    type="button"
                    class="px-3.5 py-2 rounded-xl border text-[11px] flex items-center justify-center gap-1.5 transition-all flex-1 cursor-pointer"
                    :style="form.category === cat.id
                      ? { backgroundColor: `${activeAccentHex}16`, borderColor: activeAccentHex, color: activeAccentHex }
                      : {}"
                    :class="form.category === cat.id
                      ? 'font-black shadow-2xs'
                      : (isDark ? 'font-extrabold bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200' : 'font-extrabold bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-100')"
                  >
                    <span>{{ cat.label }}</span>
                  </button>
                </div>
              </div>

              <!-- Dane Stacji i Adres -->
              <div
                class="border rounded-2xl p-5 shadow-2xs space-y-4"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <h4 class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                    1. Informacje o stacji ładowania
                  </h4>
                  <div class="flex items-center gap-2">
                    <span v-if="stationAutoFilled" class="text-[10px] font-black" :style="{ color: activeAccentHex }">
                      ✓ Zsynchronizowano z bazą QP
                    </span>
                    <button
                      v-if="!internalTarget"
                      type="button"
                      @click="toggleNoQpStationMode"
                      class="px-2.5 py-0.5 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                      :class="noQpStationMode
                        ? 'bg-amber-500 text-white border-amber-500'
                        : (isDark ? 'bg-slate-950 border-slate-700 text-slate-300 hover:border-amber-400' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-amber-400')"
                      title="Utwórz zgłoszenie lub zlecenie dla obiektu bez nadanego jeszcze numeru QP"
                    >
                      {{ noQpStationMode ? '✓ Obiekt bez QP (BEZ-QP)' : 'Obiekt bez QP / spoza bazy' }}
                    </button>
                  </div>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <!-- Wyszukiwarka QP -->
                  <div class="sm:col-span-2 relative" @click.stop>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                      Stacja (Numer QP lub własne oznaczenie)
                    </label>
                    <div class="relative">
                      <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                      </div>
                      <input
                        ref="qpInputRef"
                        type="text"
                        v-model="form.qpId"
                        @focus="showQpDropdown = true"
                        @input="onQpInput"
                        @blur="onQpBlur"
                        placeholder="Wpisz QP (np. QP-20536), miasto lub klienta..."
                        class="tfm-input w-full border rounded-xl pl-10 pr-8 py-2.5 text-xs font-black font-mono focus:outline-none transition-colors"
                        :class="[
                          isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                          validationError === 'qp' ? '!border-rose-500' : ''
                        ]"
                      />
                      <button
                        v-if="form.qpId"
                        type="button"
                        @click="clearStationSelection"
                        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
                      >✕</button>
                    </div>

                    <!-- Dropdown z podpowiedziami QP -->
                    <div
                      v-if="showQpDropdown && qpSuggestions.length > 0"
                      class="absolute z-50 w-full border rounded-2xl shadow-2xl max-h-60 overflow-y-auto top-full mt-1.5 ticket-custom-scrollbar divide-y"
                      :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                    >
                      <button
                        v-for="s in qpSuggestions"
                        :key="s.id || s.qp"
                        type="button"
                        @mousedown.prevent="applyStation(s)"
                        class="w-full p-3 text-left cursor-pointer transition-colors"
                        :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-mono font-black" :style="{ color: activeAccentHex }">{{ s.qp }}</span>
                          <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider truncate">
                            {{ [s.model !== '-' ? s.model : '', s.city].filter(Boolean).join(' • ') }}
                          </span>
                        </div>
                        <div class="text-[11px] font-bold mt-0.5 truncate" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                          {{ s.clientName || 'Brak przypisanego klienta' }}
                        </div>
                        <div v-if="s.street" class="text-[10px] text-slate-400 font-medium truncate">{{ s.street }}</div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Złącze / Sekcja</label>
                    <select
                      v-model="form.evse"
                      class="tfm-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-extrabold focus:outline-none cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-700'"
                    >
                      <option value="ALL">Cała Stacja</option>
                      <option value="CCS1">Złącze 1 (CCS2)</option>
                      <option value="CCS2">Złącze 2 (CCS2)</option>
                      <option value="AC">Złącze AC (Type 2)</option>
                      <option value="SAT">Satelita (SAT)</option>
                      <option value="PANTO">Pantograf</option>
                    </select>
                  </div>
                </div>

                <!-- Informacja dla stacji spoza sys_stations + szybki zapis nowej stacji w bazie -->
                <div
                  v-if="isUnregisteredSingleStation"
                  class="px-3.5 py-2 rounded-xl border border-dashed flex items-center justify-between gap-3 flex-wrap text-[11px]"
                  :class="isDark ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50/90 text-amber-950'"
                >
                  <span class="font-semibold">
                    Stacji <strong class="font-mono font-black">{{ normalizedManualSingleQp }}</strong> nie ma jeszcze w bazie — utworzysz zlecenie od razu z danymi poniżej lub dopiszesz stację do <code class="font-mono">sys_stations</code>.
                  </span>
                  <button
                    type="button"
                    :disabled="isSavingQuickStation"
                    @click="quickSaveNewStationToDb"
                    class="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    {{ isSavingQuickStation ? 'Zapisywanie...' : '+ Dopisz stację do bazy' }}
                  </button>
                </div>

                <div
                  v-else-if="!internalTarget && (noQpStationMode || !form.qpId.trim())"
                  class="px-3.5 py-2 rounded-xl border border-dashed text-[11px] font-semibold"
                  :class="isDark ? 'border-slate-700 bg-slate-950/60 text-slate-300' : 'border-slate-300 bg-slate-50 text-slate-600'"
                >
                  Brak numeru QP — uzupełnij poniżej <strong>Miasto / Ulicę</strong> lub <strong>Klienta</strong>. System utworzy sprawę bez blokady (kod <span class="font-mono font-black">BEZ-QP-XXX</span> lub <span class="font-mono font-black">ZGL</span>).
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Producent / Model</label>
                    <input
                      type="text"
                      v-model="form.manufacturer"
                      list="tfmEkoModelsList"
                      placeholder="EKOENERGETYKA — np. Axon Easy 180"
                      class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    />
                    <datalist id="tfmEkoModelsList">
                      <option v-for="m in chargerModelSuggestions" :key="m" :value="`EKOENERGETYKA • ${m}`" />
                    </datalist>
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Przypisany Technik / Opiekun</label>
                    <select
                      v-model="form.technician"
                      class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none cursor-pointer transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    >
                      <option value="">-- Nieprzypisany (Pula otwarta) --</option>
                      <option
                        v-if="internalTarget && form.technician && !availableTechNames.includes(form.technician)"
                        :value="form.technician"
                        disabled
                      >
                        {{ form.technician }} (Nieaktywny)
                      </option>
                      <option v-for="tName in availableTechNames" :key="tName" :value="tName">{{ tName }}</option>
                    </select>
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Miasto</label>
                    <input
                      type="text"
                      v-model="form.city"
                      placeholder="np. Zielona Góra"
                      class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    />
                  </div>

                  <div class="sm:col-span-2">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Ulica i numer</label>
                    <input
                      type="text"
                      v-model="form.street"
                      placeholder="np. ul. Nowy Kisielin - Rozwojowa 9"
                      class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    />
                  </div>
                </div>
              </div>

              <!-- Zgłoszenie wewnętrzne + Dane Klienta -->
              <div
                class="border rounded-2xl p-5 shadow-2xs space-y-4"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
              >
                <div class="flex items-center justify-between border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <div>
                    <h4 class="text-[10px] font-black uppercase tracking-widest text-sky-500">2. Klient i Osoba kontaktowa</h4>
                    <p class="text-[10px] text-slate-400 font-semibold mt-0.5">Przełącz na wewnętrzne dla zadań własnych serwisu EKOEN</p>
                  </div>

                  <label class="inline-flex items-center gap-2.5 cursor-pointer select-none">
                    <span class="text-[10px] font-black uppercase tracking-wider" :class="form.isInternal ? 'text-amber-500' : 'text-slate-400'">
                      Wewnętrzne EKOEN
                    </span>
                    <input type="checkbox" v-model="form.isInternal" class="sr-only peer" />
                    <div
                      class="w-10 h-5.5 rounded-full peer relative transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:after:translate-x-4.5"
                      :class="isDark ? 'bg-slate-700' : 'bg-slate-200'"
                      :style="form.isInternal ? { backgroundColor: activeAccentHex } : {}"
                    ></div>
                  </label>
                </div>

                <div
                  class="space-y-3 transition-opacity duration-200"
                  :class="form.isInternal ? 'opacity-35 pointer-events-none select-none' : ''"
                >
                  <div class="relative" @click.stop>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Nazwa Klienta / Operatora</label>
                    <input
                      type="text"
                      v-model="form.client"
                      @focus="showClientDropdown = true"
                      @input="onClientInput"
                      placeholder="Wybierz z bazy CRM lub wpisz nazwę..."
                      class="tfm-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-extrabold focus:outline-none transition-colors"
                      :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                    />
                    <div
                      v-if="showClientDropdown && clientSuggestionsList.length > 0"
                      class="absolute left-0 right-0 top-full mt-1 rounded-2xl border shadow-2xl z-40 max-h-48 overflow-y-auto ticket-custom-scrollbar divide-y"
                      :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                    >
                      <button
                        v-for="c in clientSuggestionsList"
                        :key="c.name"
                        type="button"
                        @mousedown.prevent="applyClient(c)"
                        class="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                        :class="isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'"
                      >
                        <span class="font-extrabold truncate">{{ c.name }}</span>
                        <span v-if="c.contact_person || c.phone" class="text-[10px] text-slate-400 truncate">
                          {{ [c.contact_person, c.phone].filter(Boolean).join(' • ') }}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Osoba kontaktowa</label>
                      <input
                        type="text"
                        v-model="form.contact_name"
                        placeholder="Imię i nazwisko..."
                        class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none transition-colors"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Telefon</label>
                      <input
                        type="text"
                        v-model="form.contact_phone"
                        placeholder="+48..."
                        class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold font-mono focus:outline-none transition-colors"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                    <div>
                      <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">E-mail</label>
                      <input
                        type="email"
                        v-model="form.contact_email"
                        placeholder="serwis@firma.pl"
                        class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none transition-colors"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                      />
                    </div>
                  </div>

                  <div v-if="isSubmissionCreateMode" class="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                    <div :class="canChooseSubmissionTargetDept ? 'sm:col-span-7' : 'sm:col-span-12'">
                      <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Dostępność stacji / Wskazówki wejścia na obiekt</label>
                      <input
                        type="text"
                        v-model="form.access_notes"
                        placeholder="np. Stacja ogólnodostępna 24/7 lub teren zamknięty (awizacja, brama, godziny)..."
                        class="tfm-input w-full border rounded-xl px-3.5 py-2 text-xs font-bold focus:outline-none transition-colors"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                      />
                    </div>

                    <div v-if="canChooseSubmissionTargetDept" class="sm:col-span-5">
                      <label class="block text-[10px] font-black uppercase tracking-widest text-[var(--tfm-accent)] mb-1">Przekaż bezpośrednio na dział</label>
                      <select
                        v-model="form.target_department"
                        class="tfm-input w-full border rounded-xl px-3 py-2 text-xs font-extrabold focus:outline-none cursor-pointer"
                        :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      >
                        <option v-for="d in authStore.ticketTargetDepartments" :key="d.dept_key" :value="d.dept_key">
                          {{ d.name }}
                        </option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Tytuł, Szybkie Szablony i Opis -->
              <div
                class="border rounded-2xl p-5 shadow-2xs space-y-4"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
              >
                <div>
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">3. Tytuł Zgłoszenia *</label>
                  <input
                    type="text"
                    v-model="form.title"
                    @input="validationError === 'title' ? (validationError = '') : null"
                    placeholder="Krótki, precyzyjny temat usterki lub zadania..."
                    class="tfm-input w-full border rounded-xl px-4 py-2.5 text-sm font-bold focus:outline-none transition-colors"
                    :class="[
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                      validationError === 'title' ? '!border-rose-500' : ''
                    ]"
                  />

                  <!-- Szybkie podpowiedzi tematów zależne od wybranej kategorii -->
                  <div class="flex flex-wrap gap-1.5 mt-2">
                    <button
                      v-for="tpl in activeTitleTemplates"
                      :key="tpl"
                      type="button"
                      @click="applyTitleTemplate(tpl)"
                      class="tfm-chip px-2.5 py-1 rounded-lg border text-[10px] font-bold transition-colors cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600'"
                    >
                      + {{ tpl }}
                    </button>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Opis Techniczny / Objawy usterki</label>
                  <textarea
                    v-model="form.description"
                    placeholder="Podaj objawy z systemu telemetrycznego, kody błędów z ekranu HMI lub wymagany zakres prac..."
                    class="tfm-input w-full border rounded-xl px-4 py-3 text-xs font-medium focus:outline-none transition-colors resize-none ticket-custom-scrollbar min-h-[105px]"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                  ></textarea>
                </div>

                <!-- Załączniki + Drag & Drop + Schowek Ctrl+V -->
                <div class="pt-1 space-y-2.5">
                  <div class="flex items-center justify-between">
                    <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                      <svg class="w-3.5 h-3.5" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
                      <span>Załączniki ({{ attachments.length }})</span>
                    </span>
                    <span class="text-[10px] font-semibold text-slate-400">Przeciągnij pliki lub wklej zrzut (Ctrl+V)</span>
                  </div>

                  <label
                    @dragover.prevent="isDragOver = true"
                    @dragleave.prevent="isDragOver = false"
                    @drop.prevent="handleFileDrop"
                    class="tfm-dropzone flex justify-center w-full h-14 px-4 transition border-2 border-dashed rounded-xl cursor-pointer items-center gap-3"
                    :class="isDark ? 'bg-slate-950/60 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-300 text-slate-600'"
                    :style="isDragOver ? { borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}14` } : {}"
                  >
                    <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                    <span class="text-xs font-bold">Dodaj zdjęcia, logi stacji lub protokoły PDF (max 15 MB)</span>
                    <input type="file" class="hidden" multiple accept="image/*,video/*,.pdf,.csv,.txt,.log" @change="handleFiles" />
                  </label>

                  <div v-if="attachments.length > 0" class="flex flex-wrap gap-2 max-h-28 overflow-y-auto ticket-custom-scrollbar pt-1">
                    <div
                      v-for="(att, idx) in attachments"
                      :key="idx"
                      class="flex items-center gap-2 border rounded-xl px-3 py-1.5 text-xs"
                      :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                    >
                      <span class="font-bold truncate max-w-[200px]">{{ att.name }}</span>
                      <button type="button" @click="removeFile(idx)" class="text-slate-400 hover:text-rose-500 font-black cursor-pointer">✕</button>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <!-- PRAWA KOLUMNA: PEŁNA HISTORIA STACJI (AXON + EKOEN + GRUPOWE GT) -->
            <div
              class="xl:col-span-2 flex-col h-[560px] xl:h-full border rounded-2xl shadow-2xs overflow-hidden"
              :class="[
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80',
                mobileSingleTab !== 'HISTORY' ? 'hidden xl:flex' : 'flex'
              ]"
            >
              <div
                class="p-4 border-b shrink-0 flex items-center justify-between gap-2"
                :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-100'"
              >
                <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                  <svg class="w-4 h-4" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
                  <span>Historia zgłoszeń stacji (Axon • Ekoen • GT)</span>
                </h4>
                <span v-if="stationHistory.length > 0" class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black" :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }">
                  {{ stationHistory.length }}
                </span>
              </div>

              <div class="flex-1 overflow-y-auto p-3.5 sm:p-4 flex flex-col gap-2.5 ticket-custom-scrollbar">
                <div v-if="!form.qpId.trim()" class="flex flex-col items-center justify-center text-center py-16 opacity-60">
                  <svg class="w-11 h-11 text-slate-400 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                  <span class="text-[11px] font-black uppercase tracking-widest text-slate-400">
                    Wybierz stację QP,<br />aby sprawdzić aktywne i zamknięte zlecenia
                  </span>
                </div>

                <div v-else-if="stationHistory.length === 0" class="flex flex-col items-center justify-center text-center py-16">
                  <span class="text-xs font-bold text-slate-400">Brak wcześniejszych zgłoszeń dla stacji {{ normalizedCurrentQp }}.</span>
                </div>

                <div
                  v-else
                  v-for="ht in stationHistory"
                  :key="ht.uid"
                  @click="expandedHistCode = expandedHistCode === ht.uid ? '' : ht.uid"
                  class="border rounded-2xl p-3.5 transition-all cursor-pointer space-y-2"
                  :class="[
                    internalTarget?.uid === ht.uid
                      ? (isDark ? 'bg-emerald-950/35 border-[#58b347] ring-1 ring-[#58b347]/50' : 'bg-[#f0f7f1] border-[#58b347] ring-1 ring-[#58b347]/40')
                      : (isDark ? 'bg-slate-950/50 border-slate-800 hover:border-slate-700' : 'bg-slate-50/70 border-slate-200/90 hover:bg-white'),
                    !ht.isClosed ? 'border-l-4 !border-l-amber-500' : ''
                  ]"
                >
                  <div class="flex items-center justify-between gap-1.5 flex-wrap">
                    <div class="flex items-center gap-1.5 min-w-0">
                      <span class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border shrink-0" :class="getSourcePillClass(ht.sourceType)">
                        {{ ht.sourceLabel }}
                      </span>
                      <span class="text-[11px] font-mono font-black truncate" :style="{ color: activeAccentHex }">#{{ ht.code }}</span>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                      <span v-if="ht.dateShort" class="text-[9.5px] font-mono font-semibold text-slate-400">{{ ht.dateShort }}</span>
                      <span
                        class="px-2 py-0.5 rounded text-[8.5px] font-black uppercase border"
                        :class="ht.isClosed
                          ? (isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500')
                          : (isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800')"
                      >
                        {{ ht.statusLabel }}
                      </span>
                    </div>
                  </div>

                  <div class="text-xs font-bold leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                    {{ ht.title || 'Zgłoszenie serwisowe' }}
                  </div>

                  <!-- Dolny pasek karty historii: Technik + przycisk Edytuj / Otwórz ponownie -->
                  <div class="flex items-center justify-between gap-2 pt-1" @click.stop>
                    <span class="text-[10px] font-semibold text-slate-400 truncate">
                      {{ ht.techLabel ? `Tech: ${ht.techLabel}` : 'Brak przypisanego technika' }}
                    </span>

                    <span
                      v-if="internalTarget?.uid === ht.uid"
                      class="px-2.5 py-1 rounded-lg bg-[#58b347] text-white text-[9.5px] font-black uppercase tracking-wider shrink-0"
                    >
                      {{ internalTarget.mode === 'REOPEN' ? '✓ Ożywiane' : '✓ W edycji' }}
                    </span>
                    <button
                      v-else-if="!ht.isClosed"
                      type="button"
                      @click="loadHistoryTicketIntoForm(ht, 'EDIT')"
                      class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                      :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}45`, color: activeAccentHex }"
                      title="Wczytaj to aktywne zlecenie do edycji bez nadawania nowego numeru"
                    >
                      ✎ Edytuj aktualne
                    </button>
                    <button
                      v-else-if="ht.sourceType !== 'AXON'"
                      type="button"
                      @click="loadHistoryTicketIntoForm(ht, 'REOPEN')"
                      class="px-2.5 py-1 rounded-lg border border-amber-400/60 bg-amber-500/15 hover:bg-amber-500 hover:text-white text-amber-600 dark:text-amber-300 text-[9.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                      title="Ożyw to zamknięte zlecenie bez tworzenia nowego numeru"
                    >
                      ↺ Otwórz ponownie
                    </button>
                    <span
                      v-else
                      class="px-2 py-0.5 rounded-lg border text-[9px] font-bold uppercase tracking-wider shrink-0 select-none"
                      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-500' : 'bg-slate-100 border-slate-200 text-slate-400'"
                      title="Zlecenia Axon Connect są otwierane i zamykane wyłącznie po stronie zewnętrznego systemu"
                    >
                      Zamknięte w AC
                    </span>
                  </div>

                  <div
                    v-if="expandedHistCode === ht.uid && (ht.diagnosis || ht.description || ht.partsStr)"
                    class="pt-2 border-t space-y-1.5 text-[11px]"
                    :class="isDark ? 'border-slate-800 text-slate-300' : 'border-slate-200 text-slate-600'"
                  >
                    <div v-if="ht.description"><strong class="text-slate-400">Opis:</strong> {{ ht.description }}</div>
                    <div v-if="ht.diagnosis"><strong :style="{ color: activeAccentHex }">Diagnoza:</strong> {{ ht.diagnosis }}</div>
                    <div v-if="ht.partsStr" class="font-mono text-[10px]"><strong>Części:</strong> {{ ht.partsStr }}</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        <!-- ============================================================ -->
        <!-- STOPKA MODALA                                                -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-8 py-3.5 sm:py-4 border-t shrink-0 flex items-center justify-between flex-wrap gap-2.5"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="hidden sm:block text-xs font-bold">
            <span v-if="validationMessage" class="text-rose-500">{{ validationMessage }}</span>
            <span v-else-if="internalTarget?.mode === 'REOPEN'" class="text-amber-500">
              Zlecenie #{{ internalTarget.code }} zostanie ponownie otwarte i przywrócone na listę aktywnych
            </span>
            <span v-else-if="internalTarget?.mode === 'EDIT'" :style="{ color: activeAccentHex }">
              Edycja zlecenia #{{ internalTarget.code }} — numer pozostaje bez zmian
            </span>
            <span v-else-if="creationMode === 'MASS' && !editTicket" class="text-slate-400">
              Utworzy główną akcję GT-XXX oraz {{ massSelectedStationsMap.size }} zleceń podrzędnych wewnątrz zakładki Ekoen
            </span>
            <span v-else class="text-slate-400">* Wymagany Tytuł zgłoszenia oraz Stacja QP (lub Miasto / Klient dla obiektu spoza bazy)</span>
          </div>
          <div v-if="validationMessage" class="sm:hidden w-full text-[11px] font-bold text-rose-500">
            {{ validationMessage }}
          </div>

          <div class="flex gap-2.5 ml-auto w-full sm:w-auto justify-end">
            <button
              type="button"
              @click="$emit('close')"
              class="border font-extrabold py-2.5 px-4 sm:px-6 rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
            >
              Anuluj
            </button>
            <button
              type="button"
              :disabled="isSubmittingMass || (creationMode === 'MASS' && !internalTarget && !editTicket && massSelectedStationsMap.size === 0)"
              @click="submit"
              class="flex-1 sm:flex-initial flex items-center justify-center gap-2 px-5 sm:px-7 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-widest shadow-md transition-all cursor-pointer hover:brightness-95 disabled:opacity-45"
              :style="{ backgroundColor: internalTarget?.mode === 'REOPEN' ? '#d97706' : activeAccentHex }"
            >
              <span>
                {{ internalTarget
                  ? (internalTarget.mode === 'REOPEN'
                    ? `↺ Otwórz ponownie #${internalTarget.code}`
                    : `Zapisz zmiany (#${internalTarget.code})`)
                  : (creationMode === 'MASS'
                    ? (isSubmittingMass ? 'Tworzenie akcji...' : `Utwórz Akcję GT (${massSelectedStationsMap.size})`)
                    : (isCallCenterConsultant
                      ? `Przekaż: ${authStore.departmentsMap?.INFOLINIA?.name || 'Infolinia i Obsługa Zgłoszeń'}`
                      : (isSubmissionCreateMode
                        ? `Wyślij → ${authStore.departmentsMap?.[form.target_department]?.name || 'Dział Serwisu i Techniki'}`
                        : 'Utwórz Zlecenie')))
                }}
              </span>
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useMapStore } from '../stores/useMapStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence, normalizeShortQp, isNoBillingExceptionSelected } from '../composables/useModalIntelligence'
import { buildInactiveTechLookup } from '../composables/techStatus'

const CATEGORIES = [
  { id: 'AWARIA', label: 'Awaria' },
  { id: 'URUCHOMIENIE', label: 'Uruchomienie' },
  { id: 'PRZEGLAD', label: 'Przegląd' },
  { id: 'JAKOSC', label: 'Jakość / Rework' },
  { id: 'OFERTA', label: 'Realizacja Oferty' }
]

const TITLE_TEMPLATES_BY_CAT = {
  AWARIA: [
    'Brak komunikacji ze stacją (Offline)',
    'Błąd sesji ładowania na złączu CCS2',
    'Błąd modułu mocy DC',
    'Uszkodzenie mechaniczne wtyczki / przewodu CCS2',
    'Zadziałanie zabezpieczenia RCD / wyłącznika'
  ],
  URUCHOMIENIE: [
    'Uruchomienie zerowe i konfiguracja stacji',
    'Odbiór techniczny i pomiary UDT',
    'Testy komunikacji OCPP i sesji ładowania'
  ],
  PRZEGLAD: [
    'Przegląd okresowy roczny + pomiary elektryczne',
    'Konserwacja filtrów, momentów dokręcenia i złączy'
  ],
  JAKOSC: [
    'Akcja serwisowa / modernizacja fabryczna',
    'Aktualizacja oprogramowania sterowników'
  ],
  OFERTA: [
    'Wymiana przewodu ładowania CCS2 wg oferty',
    'Naprawa pogwarancyjna stacji ładowania'
  ]
}

import { reactive } from 'vue'
import { parseStationTicketCode } from '../stores/useTicketsStore'
import { useGroupTicketsStore, isGroupActionClosed, isMaluchDone } from '../stores/useGroupTicketsStore'
import { useStationsStore } from '../stores/useStationsStore'

const props = defineProps({
  show: Boolean,
  prefilledQp: { type: String, default: '' },
  editTicket: { type: Object, default: null },
  canCreateMassAction: { type: Boolean, default: false },
  defaultSubmissionMode: { type: Boolean, default: false }
})

const emit = defineEmits(['close', 'save', 'save-mass'])

const ticketsStore = useTicketsStore()
const gtStore = useGroupTicketsStore()
const stationsStore = useStationsStore()
const techniciansStore = useTechniciansStore()
const mapStore = useMapStore()
const scheduleStore = useScheduleStore()
const storageStore = useStorageStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const {
  ensureReferenceData,
  chargerModelSuggestions,
  unifiedTickets,
  suggestStations,
  findStationByQp,
  suggestClients,
  findClientByName,
  systemDictionaries
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({
  '--tfm-accent': activeAccentHex.value,
  '--tfm-accent-soft': `${activeAccentHex.value}16`
}))

const calcEndIsoDate = (startIso, months) => {
  const d = new Date(`${startIso || new Date().toISOString().slice(0, 10)}T12:00:00`)
  d.setMonth(d.getMonth() + Math.max(1, Math.round(Number(months) || 1)))
  return d.toISOString().slice(0, 10)
}

const defaultForm = () => {
  const today = new Date().toISOString().slice(0, 10)
  return {
    category: 'AWARIA',
    qpId: '',
    evse: 'ALL',
    manufacturer: 'EKOENERGETYKA',
    technician: '',
    city: '',
    street: '',
    zip: '',
    isInternal: false,
    client: '',
    contact_name: '',
    contact_phone: '',
    contact_email: '',
    access_notes: '',
    target_department: 'SERWIS',
    wyjatek_przy_zgloszeniu: (systemDictionaries.value?.wyjatek_przy_zgloszeniu?.[0]) || 'Brak (zgodnie z kartą stacji)',
    title: '',
    description: '',
    action_type: 'PRZEGLĄD',
    planned_months: 3,
    start_date: today,
    end_date: calcEndIsoDate(today, 3),
    massTechs: [],
    autoAssignRegionalTech: true
  }
}

const creationMode = ref('SINGLE') // 'SINGLE' | 'MASS'
const submitAsSubmission = ref(false)
const canDirectCreateOrder = computed(() =>
  authStore.isDev || authStore.can('tickets', 'directCreate')
)
const canHotlineTriageInModal = computed(() =>
  authStore.isDev || authStore.can('tickets', 'hotlineTriage')
)
const isCallCenterConsultant = computed(() =>
  authStore.userDepartment === 'INFOLINIA' && !canHotlineTriageInModal.value && !canDirectCreateOrder.value
)
const canChooseSubmissionTargetDept = computed(() =>
  canHotlineTriageInModal.value || canDirectCreateOrder.value
)
const isSubmissionCreateMode = computed(() =>
  creationMode.value === 'SINGLE' && !internalTarget.value && !props.editTicket && (!canDirectCreateOrder.value || submitAsSubmission.value)
)
const isSubmittingMass = ref(false)
const massPickerTab = ref('BASE')
const massPasteRawText = ref('')
const massSelectedStationsMap = ref(new Map())
const massStFilter = reactive({ client: 'ALL', model: 'ALL', q: '' })

const qpInputRef = ref(null)
const form = ref(defaultForm())
const attachments = ref([])
const showQpDropdown = ref(false)
const showClientDropdown = ref(false)
const stationAutoFilled = ref(false)
const detectedModelLabel = ref('')
const expandedHistCode = ref('')
const isDragOver = ref(false)
const validationError = ref('')
const validationMessage = ref('')

const closeDropdowns = () => {
  showQpDropdown.value = false
  showClientDropdown.value = false
}

const switchCreationMode = (nextMode) => {
  creationMode.value = nextMode
  validationError.value = ''
  validationMessage.value = ''
  if (nextMode === 'MASS' && !stationsStore.stations?.length && !gtStore.stations?.length) {
    stationsStore.fetchStationsData?.(true)
    gtStore.fetchGroupTickets?.(true)
  }
}

const activeTechGuard = computed(() =>
  buildInactiveTechLookup(techniciansStore.technicians || [])
)

const knownTechs = computed(() => {
  const byId = new Map()
  const activeNames = new Set()
  const { isTechAllowed } = activeTechGuard.value

  const reg = (t) => {
    if (!t) return
    if (typeof t === 'string') {
      const clean = t.trim()
      if (clean && !/^[0-9a-f-]{24,}$/i.test(clean) && isTechAllowed(clean)) {
        activeNames.add(clean)
      }
      return
    }
    const nm = String(t.name || '').trim()
    if (nm) {
      if (t.id) byId.set(String(t.id).toLowerCase(), nm)
      if (isTechAllowed(t)) {
        activeNames.add(nm)
      }
    }
  }

  ;(techniciansStore.technicians || []).forEach(reg)
  ;(ticketsStore.techList || []).forEach(reg)
  ;(mapStore.techs || []).forEach(reg)
  ;(scheduleStore.techList || []).forEach(reg)

  return {
    byId,
    names: Array.from(activeNames).sort((a, b) => a.localeCompare(b, 'pl'))
  }
})

// Wyłącznie aktywni technicy — nieaktywni nigdy nie trafiają na listę wyboru
const availableTechNames = computed(() => knownTechs.value.names)

const resolveTechName = (raw) => {
  const first = String(raw || '').split(',')[0].trim()
  if (!first) return ''
  return knownTechs.value.byId.get(first.toLowerCase()) || (/^[0-9a-f-]{24,}$/i.test(first) ? '' : first)
}

// Zwraca pierwszego AKTYWNEGO opiekuna stacji (pomija osoby nieaktywne)
const resolveActiveTechName = (raw) => {
  const candidates = String(raw || '').split(/[,;/]+/).map(s => s.trim()).filter(Boolean)
  for (const tok of candidates) {
    const resolved = knownTechs.value.byId.get(tok.toLowerCase()) || (/^[0-9a-f-]{24,}$/i.test(tok) ? '' : tok)
    if (resolved && activeTechGuard.value.isTechAllowed(resolved)) {
      return resolved
    }
  }
  return ''
}

// --- LOGIKA WYBORU STACJI DLA MASOWEJ AKCJI (GT) ---
const normalizedMassStations = computed(() => {
  const pool = stationsStore.stations?.length
    ? stationsStore.stations
    : (gtStore.stations?.length ? gtStore.stations : (mapStore.stations?.length ? mapStore.stations : (ticketsStore.stations || [])))
  const map = new Map()
  pool.forEach((s) => {
    const qp = normalizeShortQp(s.public_id || s.id)
    if (!qp) return
    map.set(qp, {
      qp,
      station_qp: qp,
      client: String(s.client_name || s.client_id || 'EKOEN').trim(),
      client_name: String(s.client_name || s.client_id || 'EKOEN').trim(),
      city: String(s.city || '').trim(),
      street: [s.street, s.street_number].filter(Boolean).join(' ').trim(),
      model: String(s.model || '').trim(),
      technician_id: resolveActiveTechName(s.technician_id || '')
    })
  })
  return Array.from(map.values())
})

const massUniqueClients = computed(() => {
  const s = new Set()
  normalizedMassStations.value.forEach(x => { if (x.client) s.add(x.client) })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const massUniqueModels = computed(() => {
  const s = new Set()
  normalizedMassStations.value.forEach((x) => {
    if (massStFilter.client !== 'ALL' && x.client !== massStFilter.client) return
    if (x.model && x.model !== '-') s.add(x.model)
  })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const massFilteredStations = computed(() => {
  const q = massStFilter.q.trim().toLowerCase()
  return normalizedMassStations.value.filter((x) => {
    if (massStFilter.client !== 'ALL' && x.client !== massStFilter.client) return false
    if (massStFilter.model !== 'ALL' && x.model !== massStFilter.model) return false
    if (q && !`${x.qp} ${x.city} ${x.street} ${x.model} ${x.client}`.toLowerCase().includes(q)) return false
    return true
  })
})

const recalcMassEndDate = () => {
  form.value.end_date = calcEndIsoDate(form.value.start_date, form.value.planned_months)
}

const setMassPlannedMonths = (m) => {
  form.value.planned_months = m
  recalcMassEndDate()
}

const onMassClientChange = () => {
  if (form.value.client && massUniqueClients.value.includes(form.value.client)) {
    massStFilter.client = form.value.client
  }
}

const toggleMassTech = (tName) => {
  const idx = form.value.massTechs.indexOf(tName)
  if (idx > -1) form.value.massTechs.splice(idx, 1)
  else form.value.massTechs.push(tName)
}

const togglePickMassStation = (st) => {
  const next = new Map(massSelectedStationsMap.value)
  if (next.has(st.qp)) next.delete(st.qp)
  else next.set(st.qp, st)
  massSelectedStationsMap.value = next
}

const selectAllFilteredMassStations = () => {
  const next = new Map(massSelectedStationsMap.value)
  massFilteredStations.value.forEach(st => next.set(st.qp, st))
  massSelectedStationsMap.value = next
}

const autoPickMassTechsFromStations = () => {
  const set = new Set(form.value.massTechs)
  massSelectedStationsMap.value.forEach((st) => {
    if (st.technician_id) set.add(st.technician_id)
  })
  form.value.massTechs = Array.from(set)
}

const parseAndAddMassPastedStations = () => {
  const lines = massPasteRawText.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (!lines.length) return
  const byQp = new Map(normalizedMassStations.value.map(s => [s.qp.toUpperCase(), s]))
  const next = new Map(massSelectedStationsMap.value)

  lines.forEach((line) => {
    const parts = line.split(/[;|\t]+/).map(s => s.trim())
    const qpMatch = parts[0].match(/(QP-\d+|ST-\d+|\b\d{3,6}\b)/i)
    const qp = qpMatch
      ? (/^\d+$/.test(qpMatch[1]) ? `QP-${qpMatch[1]}` : qpMatch[1].toUpperCase())
      : parts[0].toUpperCase().slice(0, 24)
    if (!qp) return

    const baseHit = byQp.get(qp)
    if (baseHit) {
      next.set(qp, baseHit)
    } else {
      next.set(qp, {
        qp,
        station_qp: qp,
        client: form.value.client || 'EKOEN',
        client_name: form.value.client || 'EKOEN',
        city: parts[1] || '',
        street: parts[2] || '',
        model: '',
        technician_id: ''
      })
    }
  })

  massSelectedStationsMap.value = next
  massPasteRawText.value = ''
  massPickerTab.value = 'BASE'
}

// --- LOGIKA POJEDYNCZEGO ZGŁOSZENIA, WYKRYWANIA DUPLIKATÓW I OŻYWIANIA ---
const mobileSingleTab = ref('FORM')
const internalTarget = ref(null) // { mode: 'EDIT' | 'REOPEN', uid, code, sourceType, sourceLabel, raw, gtGroup }
const showActiveConflictPrompt = ref(false)
const confirmedCreateNewForQp = ref('')
const reopenReasonNote = ref('')

const qpSuggestions = computed(() => suggestStations(form.value.qpId, '', 10))
const clientSuggestionsList = computed(() => suggestClients(form.value.client, 8))
const activeTitleTemplates = computed(() => TITLE_TEMPLATES_BY_CAT[form.value.category] || TITLE_TEMPLATES_BY_CAT.AWARIA)
const normalizedCurrentQp = computed(() => normalizeShortQp(form.value.qpId))
const selectedTicketStationEntry = computed(() =>
  normalizedCurrentQp.value ? findStationByQp(normalizedCurrentQp.value) : null
)
const ticketExceptionOptions = computed(() => {
  const list = Array.isArray(systemDictionaries.value?.wyjatek_przy_zgloszeniu)
    ? [...systemDictionaries.value.wyjatek_przy_zgloszeniu]
    : ['Brak (zgodnie z kartą stacji)']
  const cur = String(form.value.wyjatek_przy_zgloszeniu || '').trim()
  if (cur && !list.includes(cur)) list.push(cur)
  return list
})
const showTicketWarrantyOverrideConfirm = ref(false)
const ticketWarrantyOverrideConfirmed = ref(false)

const isEkoTicketCodeLike = (val) => {
  const s = String(val || '').trim()
  return Boolean(parseStationTicketCode(s)) || /^(EKO-\d{4}-\d+|EKO-|EE_\d+|EKOEN|BEZ-QP-|GT-)/i.test(s)
}

const detectRawSourceType = (r) => {
  if (!r) return 'EKOEN'
  if (r.gt_id || r.item_code || String(r.id || '').startsWith('GTI_')) return 'GT'
  const isEko =
    Boolean(r.ekoen_code) ||
    isEkoTicketCodeLike(r.ticket_number) ||
    (!r.ticket_code && Boolean(r.station_id || r.subject))
  return isEko ? 'EKOEN' : 'AXON'
}

const isRegularRecordClosedOrDone = (r) => {
  if (!r) return true
  if (r.is_reopened === 'TAK' || r.is_reopened === true) {
    const opLow = String(r.ticket_status || '').toLowerCase()
    if (!opLow.includes('wykonano') && !opLow.includes('rozliczone')) return false
  }
  if ([r.closed_at, r.cancelled_at, r.completed_at, r.zamknieto, r.zakonczono].some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')) {
    return true
  }
  const sysLow = String(r.status || '').toLowerCase()
  if (
    sysLow.includes('zakończ') || sysLow.includes('zrealizowan') || sysLow.includes('close') ||
    sysLow.includes('done') || sysLow.includes('zrobione') || sysLow.includes('zamknięt') ||
    sysLow.includes('anulowan') || sysLow.includes('cancel')
  ) {
    return true
  }
  const workLow = `${r.ticket_status || ''} ${r.work_status || ''} ${r.settlement_status || ''}`.toLowerCase()
  if (workLow.includes('wykonano')) return true
  if (workLow.includes('rozliczone') && !workLow.includes('nierozliczone') && !workLow.includes('wstępn') && !workLow.includes('wstepn')) {
    return true
  }
  return false
}

const getSourcePillClass = (srcType) => {
  if (srcType === 'GT') {
    return isDark.value
      ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300'
      : 'bg-[#dff1dc] border-[#58b347]/50 text-[#1c4516]'
  }
  if (srcType === 'AXON') {
    return isDark.value
      ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
      : 'bg-sky-50 border-sky-200 text-sky-800'
  }
  return isDark.value
    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
    : 'bg-[#f0f7f1] border-[#58b347]/40 text-[#2c6623]'
}

// Pełna historia stacji łącząca Axon Connect + Ekoen + Archiwum + Akcje Grupowe (GT)
const stationHistory = computed(() => {
  const qNorm = normalizedCurrentQp.value
  if (!qNorm || qNorm.length < 4) return []

  const byUid = new Map()
  const seenRawIds = new Set()

  const registerRegular = (rawObj) => {
    if (!rawObj) return
    const rawQpField = String(rawObj.qp_id || rawObj.station_id || rawObj.qp || rawObj.t_qp || '').trim()
    if (!rawQpField) return
    const matchesQp = rawQpField
      .split(/[\n,;/]+/)
      .some(tok => normalizeShortQp(tok) === qNorm)
    if (!matchesQp) return

    const src = detectRawSourceType(rawObj)
    const code = String(
      src === 'EKOEN'
        ? (rawObj.ekoen_code || rawObj.ticket_number || rawObj.id || '')
        : (rawObj.ticket_code || rawObj.t_code || rawObj.ticket_number || rawObj.id || '')
    ).replace(/^#/, '').trim()
    if (!code) return

    const uid = `${src}:${code.toUpperCase()}`
    const rawIdKey = rawObj.id ? `${src}_ID:${String(rawObj.id).toLowerCase()}` : ''
    if (byUid.has(uid) || (rawIdKey && seenRawIds.has(rawIdKey))) return

    if (rawIdKey) seenRawIds.add(rawIdKey)
    const closed = isRegularRecordClosedOrDone(rawObj)
    const statusLabel = closed
      ? (String(rawObj.ticket_status || '').toLowerCase().includes('wykonano') ? 'WYKONANO' : (rawObj.status || 'ZAKOŃCZONE'))
      : (rawObj.ticket_status || rawObj.status || 'NOWE')

    byUid.set(uid, {
      uid,
      code,
      qp: qNorm,
      sourceType: src,
      sourceLabel: src === 'AXON' ? 'AXON' : 'EKOEN',
      isClosed: closed,
      statusLabel: String(statusLabel).toUpperCase(),
      techLabel: resolveTechName(rawObj.technician_id || rawObj.technician),
      dateShort: String(rawObj.created_at || rawObj.date_created || '').slice(0, 10),
      sortTs: new Date(rawObj.reopened_at || rawObj.created_at || rawObj.date_created || 0).getTime() || 0,
      title: rawObj.title || rawObj.subject || '',
      description: rawObj.description || '',
      diagnosis: rawObj.raw_diagnoza || '',
      partsStr: rawObj.parts_str || '',
      raw: rawObj,
      gtGroup: null
    })
  }

  // 1. Najświeższe pule z pamięci RAM i Cache (aktywne + historia)
  ;(ticketsStore.tickets || []).forEach(registerRegular)
  ;(ticketsStore.moduleMemory?.ekoen || []).forEach(registerRegular)
  ;(ticketsStore.moduleMemory?.axon || []).forEach(registerRegular)
  ;(ticketsStore.moduleMemory?.historia || []).forEach(registerRegular)
  ;(unifiedTickets.value?.list || []).forEach(ut => {
    if (ut?.qp === qNorm && ut.raw) registerRegular(ut.raw)
  })

  // 2. Stacje wewnątrz Akcji Grupowych (GT-XXX)
  ;(gtStore.groups || []).forEach((grp) => {
    const grpClosed = isGroupActionClosed(grp)
    ;(grp.items || []).forEach((it) => {
      if (normalizeShortQp(it.station_qp) !== qNorm) return
      const code = String(it.item_code || `${grp.gt_number}/${it.station_qp}`).trim()
      const uid = `GT:${String(it.id || code).toUpperCase()}`
      if (byUid.has(uid)) return

      const closed = grpClosed || isMaluchDone(it)
      const statusLabel = grpClosed
        ? (grp.status || 'ZAKOŃCZONA')
        : (it.ticket_status || 'Oczekuje na realizację')

      byUid.set(uid, {
        uid,
        code,
        qp: qNorm,
        sourceType: 'GT',
        sourceLabel: 'AKCJA GT',
        isClosed: closed,
        statusLabel: String(statusLabel).toUpperCase(),
        techLabel: resolveTechName(it.technician_id),
        dateShort: String(it.updated_at || grp.created_at || '').slice(0, 10),
        sortTs: new Date(it.updated_at || grp.created_at || 0).getTime() || 0,
        title: `[${grp.gt_number}] ${grp.title || 'Akcja grupowa'}`,
        description: it.notes || grp.description || '',
        diagnosis: it.raw_diagnoza || '',
        partsStr: it.parts_str || '',
        raw: it,
        gtGroup: grp
      })
    })
  })

  return Array.from(byUid.values()).sort((a, b) => {
    if (a.isClosed !== b.isClosed) return a.isClosed ? 1 : -1
    return b.sortTs - a.sortTs
  })
})

const activeStationTickets = computed(() => stationHistory.value.filter(h => !h.isClosed))
const reopenableClosedTickets = computed(() =>
  stationHistory.value.filter(h => h.isClosed && h.sourceType !== 'AXON')
)

const maybeTriggerActiveConflictPrompt = () => {
  if (creationMode.value !== 'SINGLE' || internalTarget.value || props.editTicket) return
  const qNorm = normalizedCurrentQp.value
  if (!qNorm || qNorm.length < 4) return
  if (confirmedCreateNewForQp.value === qNorm) return
  if (activeStationTickets.value.length > 0) {
    showActiveConflictPrompt.value = true
  }
}

// Jeśli ciche dociągnięcie z chmury znalazło aktywne zlecenie chwilę po wybraniu QP, pokaż komunikat
watch(
  () => [normalizedCurrentQp.value, activeStationTickets.value.length],
  ([qNorm, actCount]) => {
    if (props.show && qNorm && actCount > 0 && !internalTarget.value && !props.editTicket && confirmedCreateNewForQp.value !== qNorm) {
      showActiveConflictPrompt.value = true
    }
  }
)

const confirmCreateNewDespiteActive = () => {
  confirmedCreateNewForQp.value = normalizedCurrentQp.value
  showActiveConflictPrompt.value = false
}

const mapRawCategoryToFormId = (rawCatStr) => {
  const up = String(rawCatStr || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
  if (up.includes('URUCHOM') || up.includes('COMMISS')) return 'URUCHOMIENIE'
  if (up.includes('PRZEGL') || up.includes('UDT') || up.includes('INSPECT')) return 'PRZEGLAD'
  if (up.includes('JAKOS') || up.includes('REWORK') || up.includes('SW') || up.includes('AKTUALIZ')) return 'JAKOSC'
  if (up.includes('OFERT')) return 'OFERTA'
  return 'AWARIA'
}

const loadHistoryTicketIntoForm = (ht, mode = 'EDIT') => {
  if (!ht) return
  if (mode === 'REOPEN' && ht.sourceType === 'AXON') {
    validationMessage.value = 'Zlecenia Axon Connect są otwierane i zamykane wyłącznie po stronie zewnętrznego systemu.'
    return
  }
  showActiveConflictPrompt.value = false
  showQpDropdown.value = false
  showClientDropdown.value = false
  validationError.value = ''
  validationMessage.value = ''
  reopenReasonNote.value = ''
  mobileSingleTab.value = 'FORM'
  creationMode.value = 'SINGLE'

  internalTarget.value = {
    mode,
    uid: ht.uid,
    code: ht.code,
    sourceType: ht.sourceType,
    sourceLabel: ht.sourceLabel,
    raw: ht.raw,
    gtGroup: ht.gtGroup || null
  }

  const r = ht.raw || {}
  const grp = ht.gtGroup || null
  const qpVal = normalizeShortQp(r.qp_id || r.station_id || r.station_qp || ht.qp) || form.value.qpId
  const stRef = qpVal ? findStationByQp(qpVal) : null

  const rawClient = String(r.client || r.client_name || grp?.client_name || stRef?.clientName || '').trim()
  const isInt = /WEWN[ĘE]TRZN/i.test(rawClient)
  const rawTitle = ht.sourceType === 'GT'
    ? (grp?.title || ht.title || '')
    : (r.title || r.subject || ht.title || '')

  const evseMatch = String(rawTitle).match(/^\[(CCS1|CCS2|AC|SAT|PANTO)\]\s*/i)
  const detectedEvse = evseMatch ? evseMatch[1].toUpperCase() : 'ALL'

  const mdl = r.manufacturer || r.product || r.model || (stRef?.model && stRef.model !== '-' ? `EKOENERGETYKA • ${stRef.model}` : 'EKOENERGETYKA')

  form.value.category = mapRawCategoryToFormId(r.category || r.priority || grp?.action_type)
  form.value.qpId = qpVal
  form.value.evse = detectedEvse
  form.value.manufacturer = mdl
  form.value.technician = mode === 'REOPEN'
    ? (resolveActiveTechName(r.technician_id || r.technician) || resolveActiveTechName(stRef?.techName))
    : (resolveTechName(r.technician_id || r.technician) || resolveActiveTechName(stRef?.techName))
  form.value.city = r.city || stRef?.city || ''
  form.value.street = r.street || r.address || stRef?.street || ''
  form.value.zip = r.zip || r.postcode || stRef?.raw?.postcode || ''
  const rawContactPerson = String(r.contact_person || r.contact_name || '').trim()
  form.value.isInternal = isInt
  form.value.client = isInt ? '' : rawClient
  form.value.contact_name = (rawContactPerson && rawContactPerson.toLowerCase() !== rawClient.toLowerCase()) ? rawContactPerson : ''
  form.value.contact_phone = r.contact_phone || ''
  form.value.contact_email = r.contact_email || ''
  form.value.wyjatek_przy_zgloszeniu = r.wyjatek_przy_zgloszeniu || ticketExceptionOptions.value[0] || 'Brak (zgodnie z kartą stacji)'
  form.value.title = rawTitle
  form.value.description = ht.sourceType === 'GT' ? (r.notes || '') : (r.description || '')

  if (!form.value.contact_phone && !form.value.contact_email && rawClient && !isInt) {
    fillClientContactFromCrm(rawClient)
  }
}

const resetToNewCreationKeepStation = () => {
  const savedQp = form.value.qpId
  internalTarget.value = null
  reopenReasonNote.value = ''
  validationError.value = ''
  validationMessage.value = ''
  form.value = defaultForm()
  if (savedQp) {
    form.value.qpId = savedQp
    confirmedCreateNewForQp.value = normalizeShortQp(savedQp)
    const matched = findStationByQp(savedQp)
    if (matched) applyStation(matched, true)
  }
}

const fillClientContactFromCrm = (clientName) => {
  const cHit = findClientByName(clientName)
  if (!cHit) return
  if (cHit.contact_person) form.value.contact_name = cHit.contact_person
  if (cHit.phone) form.value.contact_phone = cHit.phone
  if (cHit.email) form.value.contact_email = cHit.email
}

const applyStation = (st, skipConflictCheck = false) => {
  const prevQp = normalizedCurrentQp.value
  form.value.qpId = st.qp
  form.value.city = st.city || ''
  form.value.street = st.street || ''
  form.value.zip = st.raw?.postcode || st.raw?.zip || ''
  if (!internalTarget.value) {
    form.value.technician = resolveActiveTechName(st.techName)
  }

  const mdl = (st.model && st.model !== '-') ? st.model : ''
  detectedModelLabel.value = mdl
  form.value.manufacturer = mdl ? `EKOENERGETYKA • ${mdl}` : 'EKOENERGETYKA'

  if (st.clientName && !internalTarget.value) {
    form.value.client = st.clientName
    fillClientContactFromCrm(st.clientName)
  }

  if (prevQp !== st.qp) {
    confirmedCreateNewForQp.value = ''
  }

  stationAutoFilled.value = true
  showQpDropdown.value = false
  if (validationError.value === 'qp') {
    validationError.value = ''
    validationMessage.value = ''
  }
  if (!skipConflictCheck) {
    nextTick(() => maybeTriggerActiveConflictPrompt())
  }
}

const noQpStationMode = ref(false)
const isSavingQuickStation = ref(false)

const formatManualSingleQp = (rawVal) => {
  const clean = String(rawVal || '').trim()
  if (!clean || clean === '-' || clean.toUpperCase() === 'BEZ-QP') return ''
  if (/^\d{3,6}$/.test(clean)) return `QP-${clean}`
  return normalizeShortQp(clean) || clean.toUpperCase()
}

const normalizedManualSingleQp = computed(() => formatManualSingleQp(form.value.qpId))

const isUnregisteredSingleStation = computed(() => {
  const code = normalizedManualSingleQp.value
  if (!code || code.length < 3) return false
  return !findStationByQp(code)
})

const toggleNoQpStationMode = () => {
  noQpStationMode.value = !noQpStationMode.value
  if (noQpStationMode.value) {
    form.value.qpId = ''
    stationAutoFilled.value = false
    detectedModelLabel.value = ''
    showQpDropdown.value = false
    validationError.value = ''
    validationMessage.value = ''
  } else {
    nextTick(() => qpInputRef.value?.focus())
  }
}

const quickSaveNewStationToDb = async () => {
  const qpCode = normalizedManualSingleQp.value
  if (!qpCode || isSavingQuickStation.value) return
  isSavingQuickStation.value = true
  try {
    const cleanModel = String(form.value.manufacturer || '')
      .replace(/^EKOENERGETYKA\s*[•\-]?\s*/i, '')
      .trim()
    const newStationRec = {
      id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `st_${Date.now()}`,
      public_id: qpCode,
      client_id: form.value.isInternal ? 'EKOEN' : (form.value.client.trim() || 'EKOEN'),
      status: 'Działa',
      model: cleanModel && cleanModel.toUpperCase() !== 'EKOENERGETYKA' ? cleanModel : '',
      country: 'Polska',
      city: form.value.city.trim(),
      street: form.value.street.trim(),
      street_number: '',
      technician_id: form.value.technician || ''
    }

    if (Array.isArray(stationsStore.stations)) stationsStore.stations = [newStationRec, ...stationsStore.stations]
    if (Array.isArray(mapStore.stations)) mapStore.stations = [newStationRec, ...mapStore.stations]
    if (Array.isArray(ticketsStore.stations)) ticketsStore.stations = [newStationRec, ...ticketsStore.stations]

    if (typeof google !== 'undefined' && google.script?.run) {
      await new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler(resolve)
          .withFailureHandler(reject)
          .saveStationToBase(newStationRec)
      })
    }
    form.value.qpId = qpCode
    stationAutoFilled.value = true
    noQpStationMode.value = false
  } catch (err) {
    validationMessage.value = `Nie udało się dopisać stacji: ${err?.message || err}`
  } finally {
    isSavingQuickStation.value = false
  }
}

const onQpInput = () => {
  if (form.value.qpId.trim()) noQpStationMode.value = false
  showQpDropdown.value = true
  stationAutoFilled.value = false
  confirmedCreateNewForQp.value = ''
  if (validationError.value === 'qp') {
    validationError.value = ''
    validationMessage.value = ''
  }
  const exact = findStationByQp(form.value.qpId)
  if (exact && normalizeShortQp(form.value.qpId) === exact.qp) {
    applyStation(exact)
    showQpDropdown.value = false
  }
}

const onQpBlur = () => {
  setTimeout(() => {
    showQpDropdown.value = false
    if (/^\d{3,6}$/.test(form.value.qpId.trim())) {
      form.value.qpId = `QP-${form.value.qpId.trim()}`
    }
    if (form.value.qpId.trim()) {
      maybeTriggerActiveConflictPrompt()
    }
  }, 160)
}

const clearStationSelection = () => {
  form.value.qpId = ''
  detectedModelLabel.value = ''
  stationAutoFilled.value = false
  confirmedCreateNewForQp.value = ''
  showActiveConflictPrompt.value = false
  if (!props.editTicket) internalTarget.value = null
  showQpDropdown.value = true
  nextTick(() => qpInputRef.value?.focus())
}

const onClientInput = () => {
  showClientDropdown.value = true
  fillClientContactFromCrm(form.value.client)
}

const applyClient = (c) => {
  form.value.client = c.name
  fillClientContactFromCrm(c.name)
  showClientDropdown.value = false
}

const applyTitleTemplate = (tpl) => {
  const evsePrefix = form.value.evse !== 'ALL' ? `[${form.value.evse}] ` : ''
  form.value.title = `${evsePrefix}${tpl}`
  if (validationError.value === 'title') {
    validationError.value = ''
    validationMessage.value = ''
  }
}

const processRawFiles = (fileList) => {
  if (!fileList || fileList.length === 0) return
  const MAX_FILE_SIZE = 15 * 1024 * 1024

  Array.from(fileList).forEach(file => {
    if (file.size > MAX_FILE_SIZE) {
      validationMessage.value = `Plik ${file.name} przekracza limit 15 MB.`
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const base64Data = String(e.target.result || '').split(',')[1] || ''
      attachments.value.push({
        name: file.name || `zrzut_${Date.now()}.png`,
        mimeType: file.type || 'application/octet-stream',
        data: base64Data
      })
    }
    reader.readAsDataURL(file)
  })
}

const handleFiles = (event) => {
  processRawFiles(event.target.files)
  event.target.value = ''
}

const handleFileDrop = (event) => {
  isDragOver.value = false
  processRawFiles(event.dataTransfer?.files)
}

const handleClipboardPaste = (event) => {
  const items = event.clipboardData?.items
  if (!items) return
  const pastedFiles = []
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file') {
      const f = items[i].getAsFile()
      if (f) pastedFiles.push(f)
    }
  }
  if (pastedFiles.length > 0) processRawFiles(pastedFiles)
}

const removeFile = (idx) => {
  attachments.value.splice(idx, 1)
}

watch(() => props.show, (isOpen) => {
  if (!isOpen) return
  ensureReferenceData()
  if (!techniciansStore.technicians?.length) techniciansStore.fetchTechniciansData?.(true)
  ticketsStore.ensureAllTicketPoolsLoaded?.()
  gtStore.fetchGroupTickets?.(true)

  form.value = defaultForm()
  form.value.target_department = isCallCenterConsultant.value
    ? 'INFOLINIA'
    : (authStore.ticketTargetDepartments[0]?.dept_key || 'SERWIS')
  creationMode.value = 'SINGLE'
  submitAsSubmission.value = !canDirectCreateOrder.value || Boolean(props.defaultSubmissionMode)
  mobileSingleTab.value = 'FORM'
  internalTarget.value = null
  showActiveConflictPrompt.value = false
  showTicketWarrantyOverrideConfirm.value = false
  ticketWarrantyOverrideConfirmed.value = false
  confirmedCreateNewForQp.value = ''
  reopenReasonNote.value = ''

  massPickerTab.value = 'BASE'
  massPasteRawText.value = ''
  massSelectedStationsMap.value = new Map()
  massStFilter.client = 'ALL'
  massStFilter.model = 'ALL'
  massStFilter.q = ''

  noQpStationMode.value = false
  attachments.value = []
  detectedModelLabel.value = ''
  stationAutoFilled.value = false
  expandedHistCode.value = ''
  validationError.value = ''
  validationMessage.value = ''
  closeDropdowns()

  if (props.editTicket) {
    const et = props.editTicket
    const src = detectRawSourceType(et)
    const code = String(
      src === 'GT'
        ? (et.item_code || et.id)
        : (src === 'EKOEN' ? (et.ekoen_code || et.ticket_number || et.id) : (et.ticket_code || et.id))
    ).replace(/^#/, '').trim()

    loadHistoryTicketIntoForm({
      uid: `${src}:${code.toUpperCase()}`,
      code,
      qp: normalizeShortQp(et.qp_id || et.station_id),
      sourceType: src,
      sourceLabel: src === 'GT' ? 'AKCJA GT' : src,
      title: et.title || et.subject || '',
      description: et.description || '',
      raw: et,
      gtGroup: et.__gtGroup || (et.gt_id ? (gtStore.groups || []).find(g => g.id === et.gt_id) : null)
    }, 'EDIT')
    return
  }

  if (props.prefilledQp) {
    const cleanPre = normalizeShortQp(props.prefilledQp)
    form.value.qpId = cleanPre
    const matched = findStationByQp(cleanPre)
    if (matched) {
      applyStation(matched)
    } else {
      nextTick(() => maybeTriggerActiveConflictPrompt())
    }
  } else {
    nextTick(() => qpInputRef.value?.focus())
  }
})

const submit = async () => {
  // 1. ZAPIS MASOWEJ AKCJI SERWISOWEJ (GT)
  if (creationMode.value === 'MASS' && !internalTarget.value && !props.editTicket) {
    if (massSelectedStationsMap.value.size === 0) {
      validationMessage.value = 'Zaznacz co najmniej jedną stację dla akcji masowej.'
      return
    }
    if (isSubmittingMass.value) return
    isSubmittingMass.value = true
    try {
      const pickedList = Array.from(massSelectedStationsMap.value.values()).map(st => ({
        ...st,
        technician_id: form.value.autoAssignRegionalTech ? (st.technician_id || '') : ''
      }))
      if (form.value.massTechs.length === 0 && form.value.autoAssignRegionalTech) {
        autoPickMassTechsFromStations()
      }
      const clientFinal = form.value.client.trim() || pickedList[0]?.client_name || 'EKOEN'
      const res = await gtStore.createGroupAction({
        client_name: clientFinal,
        action_type: form.value.action_type,
        title: form.value.title.trim() || `${form.value.action_type} — ${clientFinal} (${pickedList.length} stacji)`,
        planned_months: form.value.planned_months,
        start_date: form.value.start_date,
        end_date: form.value.end_date,
        techs: form.value.massTechs,
        description: form.value.description.trim(),
        stations: pickedList
      })
      emit('save-mass', {
        gtNumber: res?.group?.gt_number || 'GT',
        id: res?.group?.id || '',
        count: pickedList.length
      })
    } finally {
      isSubmittingMass.value = false
    }
    return
  }

  // 2. WALIDACJA PÓL POJEDYNCZEGO ZGŁOSZENIA (obsługuje również stacje spoza sys_stations oraz tryb BEZ-QP)
  const cleanQp = noQpStationMode.value ? '' : formatManualSingleQp(form.value.qpId)
  const cleanTitle = form.value.title.trim()
  const hasManualLocationOrClient = Boolean(
    form.value.city.trim() ||
    form.value.street.trim() ||
    form.value.client.trim() ||
    form.value.isInternal
  )

  if (!cleanQp && !hasManualLocationOrClient) {
    mobileSingleTab.value = 'FORM'
    validationError.value = 'qp'
    validationMessage.value = 'Podaj numer stacji QP albo uzupełnij przynajmniej Miasto / Ulicę lub Klienta (dla obiektu spoza bazy).'
    nextTick(() => qpInputRef.value?.focus())
    return
  }

  // Ochrona przed pominięciem ostrzeżenia o aktywnym zgłoszeniu
  if (!internalTarget.value && activeStationTickets.value.length > 0 && confirmedCreateNewForQp.value !== cleanQp) {
    showActiveConflictPrompt.value = true
    return
  }

  if (!cleanTitle && internalTarget.value?.sourceType !== 'GT') {
    mobileSingleTab.value = 'FORM'
    validationError.value = 'title'
    validationMessage.value = 'Wpisz tytuł zgłoszenia.'
    return
  }

  if (
    !internalTarget.value &&
    form.value.category === 'OFERTA' &&
    selectedTicketStationEntry.value?.serviceProfile?.requiresCommercialOfferWarning &&
    isNoBillingExceptionSelected(form.value.wyjatek_przy_zgloszeniu) &&
    !ticketWarrantyOverrideConfirmed.value
  ) {
    showTicketWarrantyOverrideConfirm.value = true
    return
  }

  const finalClient = form.value.isInternal ? 'EKOEN (Wewnętrzne)' : (form.value.client.trim() || 'EKOEN')
  const finalTitle = (form.value.evse !== 'ALL' && !cleanTitle.includes(form.value.evse))
    ? `[${form.value.evse}] ${cleanTitle}`
    : cleanTitle

  const nowDatePl = new Date().toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
  const cleanReason = reopenReasonNote.value.trim()

  // 3A. EDYCJA LUB PONOWNE OTWARCIE (OŻYWIENIE) STACJI W AKCJI GRUPOWEJ (GT)
  if (internalTarget.value && internalTarget.value.sourceType === 'GT') {
    const tgt = internalTarget.value
    const grp = tgt.gtGroup
    const rawIt = tgt.raw || {}
    const isReopen = tgt.mode === 'REOPEN'

    if (isReopen && grp && isGroupActionClosed(grp)) {
      await gtStore.updateGroupHeader({ id: grp.id, status: 'W REALIZACJI' })
    }

    const baseNote = form.value.description.trim()
    const stamp = `[Ponownie otwarte ${nowDatePl}]${cleanReason ? ' ' + cleanReason : ''}`
    const nextNotes = isReopen
      ? [stamp, baseNote].filter(Boolean).join(' — ')
      : baseNote

    await gtStore.updateSingleMaluch(grp?.id || rawIt.gt_id, rawIt.id, {
      station_qp: cleanQp,
      client_name: finalClient,
      city: form.value.city.trim(),
      street: form.value.street.trim(),
      model: form.value.manufacturer.replace(/^EKOENERGETYKA\s*•\s*/i, '').trim() || rawIt.model || '',
      technician_id: form.value.technician || '',
      ticket_status: isReopen ? 'Oczekuje na realizację' : (rawIt.ticket_status || 'Oczekuje na realizację'),
      notes: nextNotes,
      ...(isReopen ? { completed_at: '' } : {})
    })

    if (attachments.value.length > 0 && typeof google !== 'undefined' && google.script?.run?.uploadFileToCaseFolder) {
      for (const att of attachments.value) {
        google.script.run.uploadFileToCaseFolder({
          ticketId: tgt.code,
          internalId: rawIt.id,
          qpId: cleanQp,
          attachmentsUrl: rawIt.attachments_url || grp?.folder_url || '',
          module: 'ekoen',
          categoryTag: '[DIAGNOZA]',
          fileName: att.name,
          mimeType: att.mimeType || 'application/octet-stream',
          base64Data: `data:${att.mimeType || 'application/octet-stream'};base64,${att.data}`
        })
      }
    }

    emit('save', {
      id: rawIt.id,
      ticket_number: tgt.code,
      __displayCode: tgt.code,
      __actionMode: tgt.mode,
      __sourceType: 'GT',
      __handledGt: true
    })
    return
  }

  // 3B. EDYCJA LUB PONOWNE OTWARCIE (OŻYWIENIE) ISTNIEJĄCEGO ZLECENIA AXON / EKOEN
  if (internalTarget.value) {
    const tgt = internalTarget.value
    const orig = { ...(tgt.raw || {}) }
    const isReopen = tgt.mode === 'REOPEN'
    const isAxon = tgt.sourceType === 'AXON'

    if (isReopen && isAxon) {
      validationMessage.value = 'Zleceń Axon Connect nie można ponownie otwierać ręcznie — utwórz nowe zgłoszenie wewnętrzne Ekoen.'
      return
    }

    let finalDesc = form.value.description.trim()
    if (isReopen) {
      const stamp = cleanReason
        ? `[Ponownie otwarte ${nowDatePl}]: ${cleanReason}`
        : `[Ponownie otwarte ${nowDatePl}]`
      if (!finalDesc.includes(stamp)) {
        finalDesc = [stamp, finalDesc].filter(Boolean).join('\n\n')
      }
    }

    const nextOpStatus = form.value.technician ? 'Oczekuje na realizację' : 'Nowe'

    const payload = {
      ...orig,
      category: form.value.category,
      priority: isAxon ? (orig.priority || form.value.category) : form.value.category,
      qpId: cleanQp,
      qp_id: cleanQp,
      station_id: cleanQp,
      manufacturer: form.value.manufacturer,
      product: form.value.manufacturer,
      technician: form.value.technician,
      technician_id: form.value.technician,
      city: form.value.city.trim(),
      street: form.value.street.trim(),
      address: form.value.street.trim(),
      zip: form.value.zip.trim(),
      postcode: form.value.zip.trim(),
      client: finalClient,
      client_name: finalClient,
      contact_name: form.value.isInternal ? '' : form.value.contact_name.trim(),
      contact_person: form.value.isInternal ? '' : form.value.contact_name.trim(),
      contact_phone: form.value.isInternal ? '' : form.value.contact_phone.trim(),
      contact_email: form.value.isInternal ? '' : form.value.contact_email.trim(),
      title: finalTitle,
      subject: finalTitle,
      description: finalDesc,
      module: isAxon ? 'axon' : 'ekoen',
      ticket_code: isAxon ? String(orig.ticket_code || tgt.code).trim() : (orig.ticket_code || ''),
      ticket_number: !isAxon ? String(orig.ticket_number || orig.ekoen_code || tgt.code).trim() : (orig.ticket_number || ''),
      ekoen_code: !isAxon ? String(orig.ekoen_code || orig.ticket_number || tgt.code).trim() : (orig.ekoen_code || ''),
      ...(isReopen ? {
        status: 'OTWARTE',
        axon_status: orig.axon_status && /close|zamk|cancel|anul/i.test(orig.axon_status) ? 'REOPENED' : (orig.axon_status || ''),
        ticket_status: nextOpStatus,
        work_status: nextOpStatus,
        settlement_status: '',
        closed_at: '',
        date_closed: '',
        completed_at: '',
        cancelled_at: '',
        zamknieto: '',
        zakonczono: '',
        is_reopened: 'TAK',
        reopened_at: new Date().toISOString()
      } : {
        status: orig.status || 'OTWARTE',
        ticket_status: orig.ticket_status || 'Nowe'
      }),
      attachments: attachments.value,
      __actionMode: tgt.mode,
      __sourceType: tgt.sourceType,
      __displayCode: tgt.code
    }

    emit('save', payload)
    return
  }

  // 3C. UTWORZENIE NOWEGO ZGŁOSZENIA (CALL CENTER -> KOORDYNATOR -> DZIAŁ) LUB ZLECENIA EKOEN
  const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
  const subActor = authStore.user?.email || 'Infolinia'
  const srcDept = authStore.userDepartment || 'SERWIS'
  const tgtDept = isCallCenterConsultant.value
    ? 'INFOLINIA'
    : String(form.value.target_department || 'SERWIS').toUpperCase()
  const goesToKoordynator = isSubmissionCreateMode.value && (isCallCenterConsultant.value || tgtDept === 'INFOLINIA')
  const resolvedVerStat = goesToKoordynator ? 'HOTLINE_TRIAGE' : 'PENDING'

  const subMetaObj = isSubmissionCreateMode.value
    ? {
        source: isCallCenterConsultant.value ? 'CALL_CENTER' : 'INFOLINIA',
        target_department: tgtDept,
        evse: form.value.evse || 'ALL',
        station_model: form.value.manufacturer,
        access_notes: form.value.access_notes.trim(),
        company_name: finalClient,
        contact_person: form.value.isInternal ? '' : form.value.contact_name.trim(),
        contact_phone: form.value.isInternal ? '' : form.value.contact_phone.trim(),
        contact_email: form.value.isInternal ? '' : form.value.contact_email.trim(),
        supplement_count: 0,
        history: [{
          at: nowStamp,
          type: 'SUBMITTED',
          actor: subActor,
          text: goesToKoordynator
            ? 'Call Center zarejestrowało zgłoszenie dla Koordynatora Infolinii'
            : `Zarejestrowano zgłoszenie skierowane na dział: ${tgtDept}`
        }]
      }
    : null

  const payload = {
    ...form.value,
    qpId: cleanQp,
    qp_id: cleanQp,
    station_id: cleanQp,
    title: finalTitle,
    subject: finalTitle,
    technician_id: isSubmissionCreateMode.value ? '' : form.value.technician,
    client: finalClient,
    client_name: finalClient,
    contact_name: form.value.isInternal ? '' : form.value.contact_name.trim(),
    contact_person: form.value.isInternal ? '' : form.value.contact_name.trim(),
    status: isSubmissionCreateMode.value ? (goesToKoordynator ? 'WERYFIKACJA_INFOLINIA' : 'DO_WERYFIKACJI') : 'NOWE',
    ticket_status: isSubmissionCreateMode.value
      ? (goesToKoordynator ? 'Weryfikacja Koordynatora' : 'Do weryfikacji')
      : (form.value.technician ? 'Oczekuje na realizację' : 'Nowe'),
    ...(isSubmissionCreateMode.value ? {
      source_department: srcDept,
      target_department: tgtDept,
      verification_status: resolvedVerStat,
      submitted_by: subActor,
      submission_meta: subMetaObj,
      submission_meta_json: JSON.stringify(subMetaObj)
    } : {}),
    created_at: new Date().toISOString(),
    attachments: attachments.value,
    __actionMode: 'CREATE',
    __sourceType: 'EKOEN'
  }

  if (!isSubmissionCreateMode.value && Array.isArray(storageStore.openTickets)) {
    const tempCode = ticketsStore.computeNextStationTicketNumber(cleanQp)
    storageStore.openTickets.unshift({
      id: tempCode,
      qp: cleanQp,
      client: finalClient,
      tech: form.value.technician || '',
      visits: []
    })
  }

  emit('save', payload)
}

const confirmTicketWarrantyOverrideAndSubmit = () => {
  ticketWarrantyOverrideConfirmed.value = true
  showTicketWarrantyOverrideConfirm.value = false
  submit()
}

const handleKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
  if (showActiveConflictPrompt.value) {
    showActiveConflictPrompt.value = false
    return
  }
  if (showQpDropdown.value || showClientDropdown.value) {
    closeDropdowns()
    return
  }
  emit('close')
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.tfm-input:focus {
  border-color: var(--tfm-accent);
}
.tfm-chip:hover,
.tfm-dropzone:hover {
  border-color: var(--tfm-accent);
  background-color: var(--tfm-accent-soft);
  color: var(--tfm-accent);
}
.ticket-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.ticket-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--tfm-accent); }
</style>