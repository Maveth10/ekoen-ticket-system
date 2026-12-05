<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      @paste="handleClipboardPaste"
      class="fixed inset-0 z-[2300] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
    >
      <div
        class="rounded-3xl shadow-2xl w-full max-w-[1320px] overflow-hidden border flex flex-col max-h-[94vh] relative transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'"
        @click="closeDropdowns"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK MODALA                                              -->
        <!-- ============================================================ -->
        <div
          class="px-6 sm:px-8 py-4 border-b flex justify-between items-center gap-3 flex-wrap shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="flex items-center gap-3.5 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2.5 flex-wrap">
                <h3 class="text-sm font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                  {{ editTicket
                    ? `Edycja Zgłoszenia #${editTicket.ekoen_code || editTicket.ticket_number || editTicket.id}`
                    : (creationMode === 'MASS' ? 'Nowa Masowa Akcja Serwisowa (GT)' : 'Nowe Zgłoszenie Serwisowe')
                  }}
                </h3>
                <span
                  v-if="editTicket"
                  class="px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase border"
                  :style="{ backgroundColor: `${activeAccentHex}16`, borderColor: `${activeAccentHex}40`, color: activeAccentHex }"
                >
                  Edycja Admin+
                </span>
                <span
                  v-else-if="creationMode === 'SINGLE' && detectedModelLabel"
                  class="px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold border"
                  :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  {{ detectedModelLabel }}
                </span>
              </div>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                {{ creationMode === 'MASS'
                  ? 'Wybierz klienta, stacje z bazy lub listy QP, zespół techników i horyzont realizacji w miesiącach'
                  : 'Automatyczne pobieranie danych stacji QP, kontaktu CRM i historii serwisowej (wspiera Ctrl+V dla zdjęć)'
                }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-3 ml-auto">
            <!-- Przełącznik Pojedyncze zlecenie / Masowa akcja (GT) dla Admin i wyżej -->
            <div
              v-if="!editTicket && canCreateMassAction"
              class="p-1 rounded-2xl border flex items-center gap-1"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
            >
              <button
                type="button"
                @click="switchCreationMode('SINGLE')"
                class="px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="creationMode === 'SINGLE'
                  ? 'text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                :style="creationMode === 'SINGLE' ? { backgroundColor: activeAccentHex } : {}"
              >
                Pojedyncze zlecenie
              </button>
              <button
                type="button"
                @click="switchCreationMode('MASS')"
                class="px-3.5 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="creationMode === 'MASS'
                  ? 'text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
                :style="creationMode === 'MASS' ? { backgroundColor: activeAccentHex } : {}"
              >
                Masowa akcja (GT)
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
        <!-- CIAŁO MODALA: TRYB MASOWEJ AKCJI (GT)                        -->
        <!-- ============================================================ -->
        <div v-if="creationMode === 'MASS' && !editTicket" class="flex-1 overflow-y-auto ticket-custom-scrollbar p-5 sm:p-6">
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
        <!-- CIAŁO MODALA: POJEDYNCZE ZGŁOSZENIE (TWORZENIE / EDYCJA)     -->
        <!-- ============================================================ -->
        <div v-else class="flex-1 overflow-y-auto ticket-custom-scrollbar p-5 sm:p-6">
          <div class="grid grid-cols-1 xl:grid-cols-5 gap-5 items-start h-full">

            <!-- LEWA KOLUMNA: FORMULARZ ZGŁOSZENIA -->
            <div class="xl:col-span-3 space-y-4 flex flex-col">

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
                <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <h4 class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                    1. Informacje o stacji ładowania
                  </h4>
                  <span v-if="stationAutoFilled" class="text-[10px] font-black" :style="{ color: activeAccentHex }">
                    ✓ Zsynchronizowano z bazą QP
                  </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <!-- Wyszukiwarka QP -->
                  <div class="sm:col-span-2 relative" @click.stop>
                    <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Stacja (Numer QP) *</label>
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

            <!-- PRAWA KOLUMNA: PEŁNA HISTORIA STACJI (AXON + EKOEN) -->
            <div
              class="xl:col-span-2 flex flex-col h-[560px] xl:h-full border rounded-2xl shadow-2xs overflow-hidden"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
            >
              <div
                class="p-4 border-b shrink-0 flex items-center justify-between"
                :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-100'"
              >
                <h4 class="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                  <svg class="w-4 h-4" :style="{ color: activeAccentHex }" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>
                  <span>Historia zgłoszeń stacji</span>
                </h4>
                <span v-if="stationHistory.length > 0" class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black" :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }">
                  {{ stationHistory.length }}
                </span>
              </div>

              <div class="flex-1 overflow-y-auto p-4 flex flex-col gap-2.5 ticket-custom-scrollbar">
                <div v-if="!form.qpId.trim()" class="flex flex-col items-center justify-center text-center py-16 opacity-60">
                  <svg class="w-11 h-11 text-slate-400 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                  <span class="text-[11px] font-black uppercase tracking-widest text-slate-400">
                    Wybierz stację QP po lewej,<br />aby sprawdzić wcześniejsze awarie
                  </span>
                </div>

                <div v-else-if="stationHistory.length === 0" class="flex flex-col items-center justify-center text-center py-16">
                  <span class="text-xs font-bold text-slate-400">Brak wcześniejszych zgłoszeń dla stacji {{ normalizedCurrentQp }}.</span>
                </div>

                <div
                  v-else
                  v-for="ht in stationHistory"
                  :key="ht.code"
                  @click="expandedHistCode = expandedHistCode === ht.code ? '' : ht.code"
                  class="border rounded-2xl p-3.5 transition-all cursor-pointer"
                  :class="isDark ? 'bg-slate-950/50 border-slate-800 hover:border-slate-700' : 'bg-slate-50/70 border-slate-200/90 hover:bg-white'"
                >
                  <div class="flex items-center justify-between gap-2 mb-1">
                    <span class="text-[10.5px] font-mono font-black" :style="{ color: activeAccentHex }">#{{ ht.code }}</span>
                    <div class="flex items-center gap-1.5">
                      <span v-if="ht.dateShort" class="text-[9.5px] font-mono font-semibold text-slate-400">{{ ht.dateShort }}</span>
                      <span
                        class="px-2 py-0.5 rounded text-[8.5px] font-black uppercase border"
                        :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                      >
                        {{ ht.status || 'Zgłoszenie' }}
                      </span>
                    </div>
                  </div>

                  <div class="text-xs font-bold leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                    {{ ht.title || 'Zgłoszenie serwisowe' }}
                  </div>

                  <div
                    v-if="expandedHistCode === ht.code && (ht.diagnosis || ht.description || ht.partsStr)"
                    class="mt-2.5 pt-2.5 border-t space-y-1.5 text-[11px]"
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
          class="px-6 sm:px-8 py-4 border-t shrink-0 flex items-center justify-between flex-wrap gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <div class="text-xs font-bold">
            <span v-if="validationMessage" class="text-rose-500">{{ validationMessage }}</span>
            <span v-else-if="creationMode === 'MASS' && !editTicket" class="text-slate-400">
              Utworzy główną akcję GT-XXX oraz {{ massSelectedStationsMap.size }} zleceń podrzędnych wewnątrz zakładki Ekoen
            </span>
            <span v-else class="text-slate-400">* Pola wymagane (Numer QP oraz Tytuł zgłoszenia)</span>
          </div>

          <div class="flex gap-3 ml-auto">
            <button
              type="button"
              @click="$emit('close')"
              class="border font-extrabold py-2.5 px-6 rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
            >
              Anuluj
            </button>
            <button
              type="button"
              :disabled="isSubmittingMass || (creationMode === 'MASS' && !editTicket && massSelectedStationsMap.size === 0)"
              @click="submit"
              class="flex items-center gap-2 px-7 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-widest shadow-md transition-all cursor-pointer hover:brightness-95 disabled:opacity-45"
              :style="{ backgroundColor: activeAccentHex }"
            >
              <span>
                {{ editTicket
                  ? 'Zapisz zmiany'
                  : (creationMode === 'MASS'
                    ? (isSubmittingMass ? 'Tworzenie akcji...' : `Utwórz Akcję GT (${massSelectedStationsMap.size})`)
                    : 'Utwórz Zgłoszenie')
                }}
              </span>
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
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
import { useModalIntelligence, normalizeShortQp } from '../composables/useModalIntelligence'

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
import { useGroupTicketsStore } from '../stores/useGroupTicketsStore'
import { useStationsStore } from '../stores/useStationsStore'

const props = defineProps({
  show: Boolean,
  prefilledQp: { type: String, default: '' },
  editTicket: { type: Object, default: null },
  canCreateMassAction: { type: Boolean, default: false }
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
  findClientByName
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

const knownTechs = computed(() => {
  const byId = new Map()
  const names = new Set()
  const reg = (t) => {
    if (!t) return
    if (typeof t === 'string') {
      if (!/^[0-9a-f-]{24,}$/i.test(t.trim())) names.add(t.trim())
      return
    }
    const nm = String(t.name || '').trim()
    if (nm) {
      names.add(nm)
      if (t.id) byId.set(String(t.id).toLowerCase(), nm)
    }
  }
  ;(ticketsStore.techList || []).forEach(reg)
  ;(techniciansStore.technicians || []).forEach(reg)
  ;(mapStore.techs || []).forEach(reg)
  ;(scheduleStore.techList || []).forEach(reg)

  return {
    byId,
    names: Array.from(names).sort((a, b) => a.localeCompare(b, 'pl'))
  }
})

const availableTechNames = computed(() => {
  const arr = [...knownTechs.value.names]
  if (form.value.technician && !arr.includes(form.value.technician)) {
    arr.unshift(form.value.technician)
  }
  return arr
})

const resolveTechName = (raw) => {
  const first = String(raw || '').split(',')[0].trim()
  if (!first) return ''
  return knownTechs.value.byId.get(first.toLowerCase()) || (/^[0-9a-f-]{24,}$/i.test(first) ? '' : first)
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
      technician_id: resolveTechName(s.technician_id || '')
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

// --- LOGIKA POJEDYNCZEGO ZGŁOSZENIA ---
const qpSuggestions = computed(() => suggestStations(form.value.qpId, '', 10))
const clientSuggestionsList = computed(() => suggestClients(form.value.client, 8))
const activeTitleTemplates = computed(() => TITLE_TEMPLATES_BY_CAT[form.value.category] || TITLE_TEMPLATES_BY_CAT.AWARIA)
const normalizedCurrentQp = computed(() => normalizeShortQp(form.value.qpId))

const stationHistory = computed(() => {
  const qNorm = normalizedCurrentQp.value
  if (!qNorm || qNorm.length < 4) return []

  return unifiedTickets.value.list
    .filter(t => t.qp === qNorm)
    .map(t => ({
      ...t,
      dateShort: String(t.raw?.created_at || '').slice(0, 10)
    }))
})

const fillClientContactFromCrm = (clientName) => {
  const cHit = findClientByName(clientName)
  if (!cHit) return
  if (cHit.contact_person) form.value.contact_name = cHit.contact_person
  if (cHit.phone) form.value.contact_phone = cHit.phone
  if (cHit.email) form.value.contact_email = cHit.email
}

const applyStation = (st) => {
  form.value.qpId = st.qp
  form.value.city = st.city || ''
  form.value.street = st.street || ''
  form.value.zip = st.raw?.postcode || st.raw?.zip || ''
  form.value.technician = resolveTechName(st.techName)

  const mdl = (st.model && st.model !== '-') ? st.model : ''
  detectedModelLabel.value = mdl
  form.value.manufacturer = mdl ? `EKOENERGETYKA • ${mdl}` : 'EKOENERGETYKA'

  if (st.clientName) {
    form.value.client = st.clientName
    fillClientContactFromCrm(st.clientName)
  }

  stationAutoFilled.value = true
  showQpDropdown.value = false
  if (validationError.value === 'qp') {
    validationError.value = ''
    validationMessage.value = ''
  }
}

const onQpInput = () => {
  showQpDropdown.value = true
  stationAutoFilled.value = false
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

const clearStationSelection = () => {
  form.value.qpId = ''
  detectedModelLabel.value = ''
  stationAutoFilled.value = false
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
  form.value = defaultForm()
  creationMode.value = 'SINGLE'
  massPickerTab.value = 'BASE'
  massPasteRawText.value = ''
  massSelectedStationsMap.value = new Map()
  massStFilter.client = 'ALL'
  massStFilter.model = 'ALL'
  massStFilter.q = ''

  attachments.value = []
  detectedModelLabel.value = ''
  stationAutoFilled.value = false
  expandedHistCode.value = ''
  validationError.value = ''
  validationMessage.value = ''
  closeDropdowns()

  if (props.editTicket) {
    const et = props.editTicket
    const rawCat = String(et.category || et.priority || 'AWARIA').toUpperCase()
    const validCat = CATEGORIES.some(c => c.id === rawCat) ? rawCat : 'AWARIA'
    const clientStr = String(et.client || et.contact_name || '').trim()
    const isInt = clientStr.toUpperCase().includes('WEWNĘTRZN') || clientStr.toUpperCase().includes('WEWNETRZN')

    form.value.category = validCat
    form.value.qpId = normalizeShortQp(et.qp_id || et.station_id) || String(et.qp_id || et.station_id || '')
    form.value.manufacturer = et.manufacturer || et.product || 'EKOENERGETYKA'
    form.value.technician = resolveTechName(et.technician_id)
    form.value.city = et.city || ''
    form.value.street = et.street || et.address || ''
    form.value.zip = et.zip || et.postcode || ''
    form.value.isInternal = isInt
    form.value.client = isInt ? '' : clientStr
    form.value.contact_name = et.contact_person || et.contact_name || ''
    form.value.contact_phone = et.contact_phone || ''
    form.value.contact_email = et.contact_email || ''
    form.value.title = et.title || et.subject || ''
    form.value.description = et.description || ''
    return
  }

  if (props.prefilledQp) {
    const cleanPre = normalizeShortQp(props.prefilledQp)
    form.value.qpId = cleanPre
    const matched = findStationByQp(cleanPre)
    if (matched) {
      applyStation(matched)
    }
  } else {
    nextTick(() => qpInputRef.value?.focus())
  }
})

const submit = async () => {
  // 1. ZAPIS MASOWEJ AKCJI SERWISOWEJ (GT)
  if (creationMode.value === 'MASS' && !props.editTicket) {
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

  // 2. ZAPIS POJEDYNCZEGO ZGŁOSZENIA (NOWE LUB EDYCJA)
  const cleanQp = form.value.qpId.trim().toUpperCase()
  const cleanTitle = form.value.title.trim()

  if (!cleanQp) {
    validationError.value = 'qp'
    validationMessage.value = 'Wybierz lub wpisz numer stacji (QP).'
    qpInputRef.value?.focus()
    return
  }
  if (!cleanTitle) {
    validationError.value = 'title'
    validationMessage.value = 'Wpisz tytuł zgłoszenia.'
    return
  }

  const finalClient = form.value.isInternal ? 'EKOEN (Wewnętrzne)' : (form.value.client.trim() || 'EKOEN')
  const finalTitle = (form.value.evse !== 'ALL' && !cleanTitle.includes(form.value.evse))
    ? `[${form.value.evse}] ${cleanTitle}`
    : cleanTitle

  const isEditing = Boolean(props.editTicket)
  const payload = {
    ...(isEditing ? props.editTicket : {}),
    ...form.value,
    qpId: cleanQp,
    qp_id: cleanQp,
    station_id: cleanQp,
    title: finalTitle,
    subject: finalTitle,
    technician_id: form.value.technician,
    client: finalClient,
    contact_name: form.value.isInternal ? finalClient : (form.value.contact_name.trim() || finalClient),
    status: isEditing ? (props.editTicket.status || 'NOWE') : 'NOWE',
    ticket_status: isEditing ? (props.editTicket.ticket_status || 'Nowe') : 'Nowe',
    created_at: isEditing ? (props.editTicket.created_at || new Date().toISOString()) : new Date().toISOString(),
    attachments: attachments.value
  }

  if (!isEditing && Array.isArray(storageStore.openTickets)) {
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

const handleKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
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