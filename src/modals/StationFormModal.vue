<template>
  <Teleport to="body">
    <div
      v-if="isModalVisible"
      class="fixed inset-0 z-[12000] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans select-none animate-fadeIn"
      :style="accentVars"
      @click.self="close"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden border flex flex-col max-h-[93dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="activeDropdown = null"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK                                                     -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex justify-between items-center gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ isEdit ? 'Edycja Parametrów Stacji QP' : 'Rejestracja Nowej Stacji' }}
              </h3>
              <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                Infrastruktura Ekoenergetyka • Synchronizacja z Mapą
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="close"
            class="w-9 h-9 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- ============================================================ -->
        <!-- FORMULARZ                                                    -->
        <!-- ============================================================ -->
        <form
          id="mas-station-form"
          @submit.prevent="handleSubmit"
          class="overflow-y-auto p-4 sm:p-6 flex-1 custom-scrollbar space-y-4 sm:space-y-5"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- Datalist modeli ładowarek Ekoenergetyka -->
          <datalist id="sfmEkoModelsDatalist">
            <option v-for="m in chargerModelSuggestions" :key="m" :value="m" />
          </datalist>

          <!-- SEKCJA 1: IDENTYFIKACJA I PARAMETRY -->
          <div
            class="p-4 rounded-2xl border space-y-4"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
          >
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <!-- Identyfikator QP -->
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Identyfikator stacji (QP) *</label>
                  <span v-if="duplicateQpWarning" class="text-[9.5px] font-black text-amber-500">Istnieje już w bazie</span>
                </div>
                <input
                  ref="qpInputRef"
                  required
                  v-model="form.public_id"
                  @blur="normalizeQpField"
                  type="text"
                  placeholder="np. QP-20536"
                  class="sfm-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-mono font-black uppercase focus:outline-none transition-colors"
                  :class="[
                    isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                    duplicateQpWarning ? '!border-amber-500' : ''
                  ]"
                />
              </div>

              <!-- Klient / Partner z podpowiedziami z CRM -->
              <div class="relative" @click.stop>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Klient / Operator</label>
                <input
                  v-model="form.client_name"
                  @focus="activeDropdown = 'client'"
                  @input="activeDropdown = 'client'"
                  type="text"
                  placeholder="np. EKOEN, ORLEN, MZK..."
                  class="sfm-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-extrabold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
                <div
                  v-if="activeDropdown === 'client' && clientSuggestionsList.length > 0"
                  class="absolute left-0 right-0 top-full mt-1 rounded-2xl border shadow-2xl z-50 max-h-48 overflow-y-auto custom-scrollbar divide-y"
                  :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                >
                  <button
                    v-for="c in clientSuggestionsList"
                    :key="c.name"
                    type="button"
                    @mousedown.prevent="selectClientOption(c)"
                    class="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                    :class="isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'"
                  >
                    <span class="font-extrabold truncate">{{ c.name }}</span>
                    <span v-if="c.stationsCount > 0" class="text-[10px] font-mono font-black shrink-0" :style="{ color: activeAccentHex }">
                      {{ c.stationsCount }} QP
                    </span>
                  </button>
                </div>
              </div>

              <!-- Model ładowarki Ekoenergetyka -->
              <div>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Model ładowarki</label>
                <input
                  v-model="form.model"
                  list="sfmEkoModelsDatalist"
                  type="text"
                  placeholder="np. Axon Easy 180"
                  class="sfm-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <!-- Data przeglądu UDT -->
              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Termin przeglądu / UDT</label>
                  <button
                    type="button"
                    @click="setInspectionPlusYear"
                    class="text-[9.5px] font-black uppercase tracking-wider cursor-pointer hover:underline"
                    :style="{ color: activeAccentHex }"
                  >
                    +1 rok
                  </button>
                </div>
                <input
                  v-model="form.inspection_date"
                  type="date"
                  class="sfm-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                />
              </div>
            </div>
          </div>

          <!-- SEKCJA 2: UMOWA, GWARANCJA, SLA I MODEL ROZLICZEŃ (ZASILANA Z ZAKŁADKI SLOWNIKI) -->
          <div
            class="p-4 rounded-2xl border space-y-4"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
          >
            <div class="flex items-center justify-between gap-2 flex-wrap border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <h4 class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                Umowa, Gwarancja i Rozliczenia
              </h4>

              <!-- Automatyczne wskaźniki (computed badges) -->
              <div class="flex items-center gap-1.5 flex-wrap">
                <span
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-black uppercase"
                  :class="liveWarrantyStatus.isOnEepWarranty
                    ? (isDark ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
                    : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600')"
                >
                  {{ liveWarrantyStatus.badgeLabel }}
                </span>

                <span
                  v-if="liveContractStatus.state !== 'NONE'"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-black uppercase"
                  :class="liveContractStatus.state === 'EXPIRED'
                    ? (isDark ? 'bg-rose-500/20 border-rose-500/45 text-rose-300' : 'bg-rose-50 border-rose-300 text-rose-700')
                    : (liveContractStatus.state === 'EXPIRING'
                      ? (isDark ? 'bg-amber-500/20 border-amber-500/45 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800')
                      : (isDark ? 'bg-sky-500/15 border-sky-500/40 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'))"
                >
                  UMOWA: {{ liveContractStatus.shortLabel }}
                </span>

                <span
                  v-if="liveInspectionStatus.state !== 'NONE'"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-black uppercase"
                  :class="liveInspectionStatus.state === 'OVERDUE'
                    ? (isDark ? 'bg-rose-500/20 border-rose-500/45 text-rose-300' : 'bg-rose-50 border-rose-300 text-rose-700')
                    : (liveInspectionStatus.state === 'PLAN_SOON'
                      ? (isDark ? 'bg-amber-500/20 border-amber-500/45 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800')
                      : (isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'))"
                >
                  PRZEGLĄD: {{ liveInspectionStatus.shortLabel }}
                </span>
              </div>
            </div>

            <!-- Wiersz 1: Tryb obsługi (SLOWNIKI!A:A) + Nr umowy -->
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div class="sm:col-span-7">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  Podstawa / Tryb obsługi (SLOWNIKI)
                </label>
                <select
                  v-model="form.tryb_obslugi"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-extrabold focus:outline-none cursor-pointer"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                >
                  <option value="">-- Wybierz tryb obsługi --</option>
                  <option v-for="opt in getDictOptions('tryb_obslugi', form.tryb_obslugi)" :key="opt" :value="opt">
                    {{ opt }}
                  </option>
                </select>
              </div>

              <div class="sm:col-span-5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                  Numer umowy
                </label>
                <input
                  v-model="form.nr_umowy"
                  type="text"
                  placeholder="np. UM/EEP/2026/04"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-mono font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>
            </div>

            <!-- Wiersz 2: Wariant rozliczenia (SLOWNIKI!B:B) -->
            <div>
              <div class="flex items-center justify-between gap-2 mb-1 flex-wrap">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Wariant rozliczenia — Płatnik pierwotny i Refaktura (SLOWNIKI)
                </label>
                <span v-if="autoSuggestedWarrantyBilling" class="text-[9.5px] font-extrabold" :style="{ color: activeAccentHex }">
                  ✓ Podpowiedziano wariant gwarancyjny EEP (możesz zmienić na refakturę)
                </span>
              </div>
              <select
                v-model="form.wariant_rozliczenia"
                @change="onManualBillingVariantChange"
                class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-extrabold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="">-- Wybierz wariant rozliczenia --</option>
                <option v-for="opt in getDictOptions('wariant_rozliczenia', form.wariant_rozliczenia)" :key="opt" :value="opt">
                  {{ opt }}
                </option>
              </select>
            </div>

            <!-- Wiersz 3: Ramy czasowe umowy (Od / Do — puste = bezterminowo) -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Umowa od</label>
                <input
                  v-model="form.umowa_od"
                  type="date"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-mono font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div>
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                    Umowa do <span class="font-semibold lowercase opacity-80">(puste = bezterminowo)</span>
                  </label>
                  <button
                    v-if="form.umowa_do"
                    type="button"
                    @click="form.umowa_do = ''"
                    class="text-[9.5px] font-black uppercase hover:underline cursor-pointer"
                    :style="{ color: activeAccentHex }"
                  >
                    Ustaw bezterminowo
                  </button>
                </div>
                <input
                  v-model="form.umowa_do"
                  type="date"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-mono font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>
            </div>

            <!-- Wiersz 4: Gwarancja producenta EEP oraz opcjonalna gwarancja EKOEN -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Gwarancja EEP od</label>
                <input
                  v-model="form.gwarancja_eep_od"
                  type="date"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-mono font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Gwarancja EEP do</label>
                <input
                  v-model="form.gwarancja_eep_do"
                  type="date"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-mono font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Gwarancja EKOEN do</label>
                <input
                  v-model="form.gwarancja_ekoen_do"
                  type="date"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-mono font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>
            </div>

            <!-- Wiersz 5: SLA (TAK/NIE + Wariant z SLOWNIKI!C:C) + Kolejny przegląd (+12 mies.) -->
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
              <div class="sm:col-span-3">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">SLA aktywne</label>
                <select
                  v-model="form.sla_aktywne"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-black uppercase focus:outline-none cursor-pointer"
                  :class="form.sla_aktywne === 'TAK'
                    ? (isDark ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
                    : (isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700')"
                >
                  <option value="NIE">NIE</option>
                  <option value="TAK">TAK</option>
                </select>
              </div>

              <div class="sm:col-span-5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Wariant SLA (SLOWNIKI)</label>
                <select
                  v-model="form.sla_wariant"
                  @change="onSlaVariantPicked"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                >
                  <option value="">-- Wybierz wariant SLA --</option>
                  <option v-for="opt in getDictOptions('sla_wariant', form.sla_wariant)" :key="opt" :value="opt">
                    {{ opt }}
                  </option>
                </select>
              </div>

              <div class="sm:col-span-4">
                <div class="flex items-center justify-between mb-1">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Kolejny przegląd</label>
                  <button
                    v-if="form.inspection_date"
                    type="button"
                    @click="recalcNextInspectionFromUdt"
                    class="text-[9.5px] font-black uppercase hover:underline cursor-pointer"
                    :style="{ color: activeAccentHex }"
                    title="Wylicz ponownie jako data przeglądu + 12 miesięcy"
                  >
                    Auto (+12m)
                  </button>
                </div>
                <input
                  v-model="form.kolejny_przeglad"
                  @input="manualNextInspectionTouched = true"
                  type="date"
                  class="sfm-input w-full h-[40px] px-3 border rounded-xl text-xs font-mono font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>
            </div>

            <!-- Wiersz 6: Uwagi SLA -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">
                Szczegóły i uwagi SLA (kary umowne, okna serwisowe, wymogi raportowania)
              </label>
              <textarea
                v-model="form.sla_uwagi"
                rows="2"
                placeholder="np. Czas reakcji liczony w dni robocze 8:00-18:00, wymagany protokół PDF w 24h po wizycie..."
                class="sfm-input w-full p-2.5 border rounded-xl text-xs font-medium resize-none focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
              ></textarea>
            </div>
          </div>

          <!-- SEKCJA 3: GEOLOKALIZACJA I ADRES -->
          <div
            class="p-4 rounded-2xl border space-y-4"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
          >
            <div class="flex items-center justify-between gap-2 flex-wrap border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <h4 class="text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                Geolokalizacja i Adres
              </h4>

              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  :disabled="isGeoBusy"
                  @click="useDeviceGpsLocation"
                  class="px-2.5 py-1.5 rounded-lg text-white text-[10px] font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer disabled:opacity-50 flex items-center gap-1 shadow-2xs"
                  :style="{ backgroundColor: activeAccentHex }"
                  title="Pobierz aktualne współrzędne GPS z telefonu / urządzenia i uzupełnij adres"
                >
                  <span>Mój GPS</span>
                </button>

                <button
                  v-if="form.gps_lat && form.gps_lng"
                  type="button"
                  :disabled="isGeoBusy"
                  @click="reverseGeocodeFromCoords"
                  class="px-2.5 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-50"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
                >
                  {{ isGeoBusy ? 'Pobieranie...' : 'Adres z GPS ↙' }}
                </button>

                <button
                  type="button"
                  :disabled="isGeoBusy || !form.city.trim()"
                  @click="forwardGeocodeFromAddress"
                  class="px-2.5 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-colors cursor-pointer disabled:opacity-40"
                  :style="{ borderColor: `${activeAccentHex}45`, backgroundColor: `${activeAccentHex}12`, color: activeAccentHex }"
                >
                  {{ isGeoBusy ? 'Szukanie...' : 'GPS z adresu ↗' }}
                </button>
              </div>
            </div>

            <div class="grid grid-cols-6 gap-3.5">
              <div class="col-span-6 sm:col-span-3">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Szerokość geogr. (LAT)</label>
                <input
                  v-model="form.gps_lat"
                  @paste="onCoordsPaste"
                  type="text"
                  placeholder="np. 51.935612 (możesz wkleić parę LAT, LNG)"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-mono font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>
              <div class="col-span-6 sm:col-span-3">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Długość geogr. (LNG)</label>
                <input
                  v-model="form.gps_lng"
                  type="text"
                  placeholder="np. 15.506189"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-mono font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div class="col-span-6 sm:col-span-2">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Kraj</label>
                <input
                  v-model="form.country"
                  list="sfmCountriesList"
                  type="text"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
                <datalist id="sfmCountriesList">
                  <option value="Polska" />
                  <option value="Niemcy" />
                  <option value="Czechy" />
                  <option value="Słowacja" />
                  <option value="Austria" />
                </datalist>
              </div>

              <div class="col-span-6 sm:col-span-4">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Miasto *</label>
                <input
                  required
                  v-model="form.city"
                  type="text"
                  placeholder="np. Zielona Góra"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div class="col-span-6 sm:col-span-4">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Ulica</label>
                <input
                  v-model="form.street"
                  type="text"
                  placeholder="np. Rozwojowa"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div class="col-span-6 sm:col-span-2">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Numer</label>
                <input
                  v-model="form.street_number"
                  type="text"
                  placeholder="np. 9"
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div class="col-span-6">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Wskazówki dojazdu / Info logistyczne</label>
                <input
                  v-model="form.logistics_info"
                  type="text"
                  placeholder="np. Wjazd przez bramę nr 2, kod do szlabanu 4580, kontakt z ochroną..."
                  class="sfm-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-medium focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                />
              </div>
            </div>

            <div v-if="geoStatusNote" class="text-[11px] font-bold" :class="geoStatusError ? 'text-amber-500' : 'text-emerald-500'">
              {{ geoStatusNote }}
            </div>
          </div>

          <!-- SEKCJA 3: OPIEKA SERWISOWA, REGION I STATUS -->
          <div
            class="p-4 rounded-2xl border grid grid-cols-1 sm:grid-cols-3 gap-4"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
          >
            <!-- Opiekunowie / Technicy -->
            <div class="relative" @click.stop>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Opiekunowie / Technicy</label>
              <button
                type="button"
                @click="activeDropdown = activeDropdown === 'tech' ? null : 'tech'"
                class="w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <span :class="form.selectedTechs.length ? '' : 'text-slate-400'" class="truncate">
                  {{ form.selectedTechs.length ? form.selectedTechs.join(', ') : 'Wybierz techników...' }}
                </span>
                <svg class="w-4 h-4 text-slate-400 shrink-0 ml-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              <div
                v-if="activeDropdown === 'tech'"
                class="absolute left-0 right-0 bottom-full mb-1.5 border rounded-2xl shadow-2xl z-50 p-2 max-h-52 overflow-y-auto space-y-1 custom-scrollbar"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <div
                  v-for="tech in availableTechObjects"
                  :key="tech.name"
                  @click="toggleSelection('selectedTechs', tech.name)"
                  class="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-colors"
                  :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                >
                  <div
                    class="w-4 h-4 rounded border flex items-center justify-center shrink-0"
                    :style="form.selectedTechs.includes(tech.name) ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
                    :class="form.selectedTechs.includes(tech.name) ? '' : (isDark ? 'border-slate-600 bg-slate-950' : 'border-slate-300 bg-white')"
                  >
                    <svg v-if="form.selectedTechs.includes(tech.name)" class="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <span class="text-xs font-bold truncate">{{ tech.name }}</span>
                </div>
              </div>
            </div>

            <!-- Strefy / Regiony -->
            <div class="relative" @click.stop>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Strefa / Województwo</label>
              <button
                type="button"
                @click="activeDropdown = activeDropdown === 'region' ? null : 'region'"
                class="w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold flex items-center justify-between cursor-pointer transition-colors"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <span :class="form.selectedRegions.length ? '' : 'text-slate-400'" class="truncate">
                  {{ form.selectedRegions.length ? form.selectedRegions.join(', ') : 'Wybierz region...' }}
                </span>
                <svg class="w-4 h-4 text-slate-400 shrink-0 ml-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              <div
                v-if="activeDropdown === 'region'"
                class="absolute left-0 right-0 bottom-full mb-1.5 border rounded-2xl shadow-2xl z-50 p-2 max-h-52 overflow-y-auto space-y-1 custom-scrollbar"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <div
                  v-for="reg in availableRegionsList"
                  :key="reg"
                  @click="toggleSelection('selectedRegions', reg)"
                  class="flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-colors"
                  :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                >
                  <div
                    class="w-4 h-4 rounded border flex items-center justify-center shrink-0"
                    :style="form.selectedRegions.includes(reg) ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex } : {}"
                    :class="form.selectedRegions.includes(reg) ? '' : (isDark ? 'border-slate-600 bg-slate-950' : 'border-slate-300 bg-white')"
                  >
                    <svg v-if="form.selectedRegions.includes(reg)" class="w-3 h-3 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
                  </div>
                  <span class="text-xs font-bold truncate">{{ reg }}</span>
                </div>
              </div>
            </div>

            <!-- Status -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Status operacyjny *</label>
              <select
                v-model="form.status"
                class="sfm-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-extrabold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="Działa">Działa (OK)</option>
                <option value="Uruchomienie">Uruchomienie</option>
                <option value="Przegląd">Przegląd</option>
                <option value="Awaria">Awaria</option>
              </select>
            </div>
          </div>
        </form>

        <!-- ============================================================ -->
        <!-- STOPKA W STANDARDZIE EKOEN (RESPONSYWNA NA 360px+)           -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-t shrink-0 flex items-center justify-between gap-2"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            v-if="isEdit"
            type="button"
            :disabled="isSubmitting"
            @click="showDeleteConfirm = true"
            class="px-3 sm:px-3.5 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Usuń stację"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            <span class="hidden sm:inline">Usuń stację</span>
          </button>

          <div class="flex items-center gap-2 ml-auto">
            <button
              type="button"
              @click="close"
              class="px-4 sm:px-5 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
            >
              Anuluj
            </button>

            <button
              type="submit"
              form="mas-station-form"
              :disabled="isSubmitting || !form.public_id.trim() || !form.city.trim()"
              class="px-4 sm:px-7 py-2.5 rounded-xl text-white font-black text-xs uppercase tracking-widest shadow-md transition-all cursor-pointer disabled:opacity-45 hover:brightness-95"
              :style="{ backgroundColor: activeAccentHex }"
            >
              {{ isSubmitting ? 'Geokodowanie...' : (isEdit ? 'Zapisz' : 'Zarejestruj') }}
            </button>
          </div>
        </div>
      </div>

      <!-- Potwierdzenie usunięcia stacji -->
      <ConfirmModal
        :show="showDeleteConfirm"
        :message="`Czy na pewno chcesz trwale usunąć stację ${form.public_id || ''} z bazy danych?`"
        @cancel="showDeleteConfirm = false"
        @confirm="executeDelete"
      />
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useMapStore } from '../stores/useMapStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import {
  enqueueSyncTask,
  useModalIntelligence,
  normalizeShortQp,
  normalizeStationDateIso,
  computeDefaultNextInspectionIso,
  evaluateStationWarranty,
  evaluateStationContract,
  evaluateStationInspection
} from '../composables/useModalIntelligence'
import ConfirmModal from '../common/ConfirmModal.vue'

const DEFAULT_REGIONS = [
  'DOLNOŚLĄSKIE', 'KUJAWSKO-POMORSKIE', 'LUBELSKIE', 'LUBUSKIE',
  'ŁÓDZKIE', 'MAŁOPOLSKIE', 'MAZOWIECKIE', 'OPOLSKIE',
  'PODKARPACKIE', 'PODLASKIE', 'POMORSKIE', 'ŚLĄSKIE',
  'ŚWIĘTOKRZYSKIE', 'WARMIŃSKO-MAZURSKIE', 'WIELKOPOLSKIE', 'ZACHODNIOPOMORSKIE',
  'NIEMCY', 'CZECHY', 'SŁOWACJA'
]

const props = defineProps({
  show: { type: Boolean, default: undefined },
  stationData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save', 'saved', 'deleted'])

const store = useMapStore()
const stationsStore = useStationsStore()
const ticketsStore = useTicketsStore()
const techniciansStore = useTechniciansStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const {
  ensureReferenceData,
  chargerModelSuggestions,
  suggestClients,
  unifiedClients,
  stationsIndex,
  systemDictionaries
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--sfm-accent': activeAccentHex.value }))

const internalOpen = ref(false)
const isEdit = ref(false)
const isSubmitting = ref(false)
const isGeoBusy = ref(false)
const geoStatusNote = ref('')
const geoStatusError = ref(false)
const activeDropdown = ref(null)
const showDeleteConfirm = ref(false)
const qpInputRef = ref(null)

const isModalVisible = computed(() =>
  props.show !== undefined ? props.show : internalOpen.value
)

const isHydratingForm = ref(false)
const manualBillingVariantTouched = ref(false)
const manualNextInspectionTouched = ref(false)
const autoSuggestedWarrantyBilling = ref(false)
const originalStationSnapshot = ref(null)

const form = reactive({
  id: '',
  public_id: '',
  client_id: '',
  client_name: '',
  model: '',
  inspection_date: '',
  tryb_obslugi: '',
  nr_umowy: '',
  umowa_od: '',
  umowa_do: '',
  gwarancja_eep_od: '',
  gwarancja_eep_do: '',
  gwarancja_ekoen_do: '',
  wariant_rozliczenia: '',
  sla_aktywne: 'NIE',
  sla_wariant: '',
  sla_uwagi: '',
  kolejny_przeglad: '',
  gps_lat: '',
  gps_lng: '',
  country: 'Polska',
  city: '',
  street: '',
  street_number: '',
  logistics_info: '',
  status: 'Działa',
  selectedTechs: [],
  selectedRegions: []
})

const getDictOptions = (dictKey, currentValue = '') => {
  const base = Array.isArray(systemDictionaries.value?.[dictKey])
    ? [...systemDictionaries.value[dictKey]]
    : []
  const cur = String(currentValue || '').trim()
  if (cur && !base.some(x => x.toLowerCase() === cur.toLowerCase())) {
    base.push(cur)
  }
  return base
}

const liveWarrantyStatus = computed(() => evaluateStationWarranty(form))
const liveContractStatus = computed(() => evaluateStationContract(form))
const liveInspectionStatus = computed(() => evaluateStationInspection(form))

const onManualBillingVariantChange = () => {
  manualBillingVariantTouched.value = true
  autoSuggestedWarrantyBilling.value = false
}

const onSlaVariantPicked = () => {
  const picked = String(form.sla_wariant || '').trim().toLowerCase()
  if (picked && !picked.startsWith('brak')) {
    form.sla_aktywne = 'TAK'
  } else if (picked.startsWith('brak')) {
    form.sla_aktywne = 'NIE'
  }
}

const recalcNextInspectionFromUdt = () => {
  const computedNext = computeDefaultNextInspectionIso(form.inspection_date)
  if (computedNext) {
    form.kolejny_przeglad = computedNext
    manualNextInspectionTouched.value = false
  }
}

// Watcher UX 1: Gwarancja EEP aktywna lub tryb "Umowa serwisowa EEP" -> podpowiedz wariant gwarancyjny EEP (bez blokowania edycji)
watch(
  () => [form.tryb_obslugi, form.gwarancja_eep_do],
  () => {
    if (isHydratingForm.value) return
    const isEepServiceContract = /umowa\s+serwisowa\s+eep/i.test(String(form.tryb_obslugi || ''))
    if ((liveWarrantyStatus.value.isOnEepWarranty || isEepServiceContract) && (!form.wariant_rozliczenia || !manualBillingVariantTouched.value)) {
      const variants = getDictOptions('wariant_rozliczenia')
      const eepVariant =
        variants.find(v => /eep\s+pokrywa\s+100%/i.test(v)) ||
        variants.find(v => /^eep\b/i.test(v)) ||
        variants[0] ||
        ''
      if (eepVariant && form.wariant_rozliczenia !== eepVariant) {
        form.wariant_rozliczenia = eepVariant
        autoSuggestedWarrantyBilling.value = true
      }
    }
  }
)

// Watcher UX 2: Zmiana daty ostatniego przeglądu UDT -> domyślnie wylicz kolejny_przeglad (+12 mies.)
watch(
  () => form.inspection_date,
  (nextInspIso) => {
    if (isHydratingForm.value) return
    if (nextInspIso && (!form.kolejny_przeglad || !manualNextInspectionTouched.value)) {
      form.kolejny_przeglad = computeDefaultNextInspectionIso(nextInspIso)
    }
  }
)

const availableTechObjects = computed(() => {
  const pool = store.techs?.length ? store.techs : (techniciansStore.technicians || [])
  return pool.filter(t => t?.name)
})

const availableRegionsList = computed(() => {
  const set = new Set(DEFAULT_REGIONS)
  ;(store.areas || []).forEach(a => {
    if (a?.name) set.add(String(a.name).toUpperCase())
  })
  return Array.from(set)
})

const clientSuggestionsList = computed(() => suggestClients(form.client_name, 10))

const duplicateQpWarning = computed(() => {
  const norm = normalizeShortQp(form.public_id)
  if (!norm || norm.length < 4) return false
  const hit = stationsIndex.value.byQp.get(norm)
  return Boolean(hit && (!isEdit.value || String(hit.id) !== String(form.id)))
})

const normalizeQpField = () => {
  const raw = form.public_id.trim().toUpperCase()
  if (/^\d{3,6}$/.test(raw)) {
    form.public_id = `QP-${raw}`
  } else {
    form.public_id = raw
  }
}

const selectClientOption = (c) => {
  form.client_name = c.name
  form.client_id = c.name
  activeDropdown.value = null
}

const setInspectionPlusYear = () => {
  const d = form.inspection_date ? new Date(form.inspection_date) : new Date()
  if (isNaN(d.getTime())) return
  d.setFullYear(d.getFullYear() + 1)
  form.inspection_date = d.toISOString().slice(0, 10)
}

// Wklejenie pary "51.9356, 15.5062" lub pełnego linku z Google Maps prosto do pola LAT
const onCoordsPaste = (e) => {
  const txt = String(e.clipboardData?.getData('text') || '').trim()
  if (!txt) return

  const urlMatch = txt.match(/(?:@|[?&](?:q|query|ll|destination)=)(-?\d{1,2}\.\d{3,})[,;%2C\s]+(-?\d{1,3}\.\d{3,})/i)
  if (urlMatch) {
    e.preventDefault()
    form.gps_lat = Number(urlMatch[1]).toFixed(6)
    form.gps_lng = Number(urlMatch[2]).toFixed(6)
    if (!form.city) reverseGeocodeFromCoords()
    return
  }

  const parts = txt.split(/[,;\s]+/).map(s => s.trim()).filter(Boolean)
  if (parts.length === 2 && !isNaN(parseFloat(parts[0])) && !isNaN(parseFloat(parts[1]))) {
    e.preventDefault()
    form.gps_lat = parts[0]
    form.gps_lng = parts[1]
    if (!form.city) reverseGeocodeFromCoords()
  }
}

// Pobranie aktualnych współrzędnych GPS bezpośrednio z telefonu / urządzenia w terenie
function useDeviceGpsLocation() {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    geoStatusError.value = true
    geoStatusNote.value = 'To urządzenie nie udostępnia modułu GPS — wpisz miasto i kliknij „GPS z adresu ↗”.'
    return
  }

  isGeoBusy.value = true
  geoStatusError.value = false
  geoStatusNote.value = 'Pobieranie pozycji GPS z urządzenia...'

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      form.gps_lat = Number(pos.coords.latitude).toFixed(6)
      form.gps_lng = Number(pos.coords.longitude).toFixed(6)
      isGeoBusy.value = false
      reverseGeocodeFromCoords()
    },
    (err) => {
      isGeoBusy.value = false
      geoStatusError.value = true
      geoStatusNote.value = err?.code === 1
        ? 'Odmowa dostępu do lokalizacji (lub blokada ramki przeglądarki) — wklej pinezkę/link z Google Maps w pole LAT.'
        : 'Nie udało się odczytać sygnału GPS — wpisz miasto i kliknij „GPS z adresu ↗”.'
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  )
}

// Reverse Geocoding (Współrzędne z kliknięcia na mapie -> Adres i Województwo)
async function reverseGeocodeFromCoords() {
  const lat = parseFloat(String(form.gps_lat).replace(',', '.'))
  const lng = parseFloat(String(form.gps_lng).replace(',', '.'))
  if (isNaN(lat) || isNaN(lng)) return

  isGeoBusy.value = true
  geoStatusNote.value = ''
  geoStatusError.value = false
  try {
    const resp = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=pl`
    )
    const data = await resp.json()
    const addr = data?.address
    if (addr) {
      if (addr.country) form.country = addr.country
      const cityVal = addr.city || addr.town || addr.village || addr.municipality || ''
      if (cityVal) form.city = cityVal
      if (addr.road) form.street = addr.road
      if (addr.house_number) form.street_number = addr.house_number
      if (addr.state) {
        const cleanState = String(addr.state).replace(/województwo\s+/i, '').trim().toUpperCase()
        if (cleanState && !form.selectedRegions.includes(cleanState)) {
          form.selectedRegions = [cleanState]
        }
      }
      geoStatusNote.value = '✓ Uzupełniono adres na podstawie współrzędnych GPS.'
    }
  } catch (_) {
    geoStatusError.value = true
    geoStatusNote.value = 'Nie udało się pobrać adresu ze współrzędnych.'
  } finally {
    isGeoBusy.value = false
  }
}

// Forward Geocoding (Adres -> Współrzędne GPS)
async function forwardGeocodeFromAddress() {
  if (!form.city.trim()) return false
  isGeoBusy.value = true
  geoStatusNote.value = ''
  geoStatusError.value = false
  try {
    const streetPart = [form.street, form.street_number].filter(Boolean).join(' ')
    const q = [streetPart, form.city, form.country].filter(Boolean).join(', ')
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`)
    const data = await res.json()
    if (Array.isArray(data) && data.length > 0) {
      form.gps_lat = Number(data[0].lat).toFixed(6)
      form.gps_lng = Number(data[0].lon).toFixed(6)
      geoStatusNote.value = `✓ Wyznaczono współrzędne GPS (${form.gps_lat}, ${form.gps_lng}).`
      return true
    }
    geoStatusError.value = true
    geoStatusNote.value = 'Nie odnaleziono dokładnego punktu GPS — możesz wpisać współrzędne ręcznie lub zapisać stację.'
    return false
  } catch (_) {
    geoStatusError.value = true
    geoStatusNote.value = 'Chwilowy brak odpowiedzi serwera map OpenStreetMap.'
    return false
  } finally {
    isGeoBusy.value = false
  }
}

const populateForm = (editMode = false, lat = '', lng = '', stationData = null) => {
  ensureReferenceData()
  isHydratingForm.value = true
  isEdit.value = editMode
  geoStatusNote.value = ''
  geoStatusError.value = false
  showDeleteConfirm.value = false
  activeDropdown.value = null
  autoSuggestedWarrantyBilling.value = false
  originalStationSnapshot.value = (editMode && stationData) ? { ...stationData } : null

  Object.assign(form, {
    id: '',
    public_id: '',
    client_id: '',
    client_name: '',
    model: '',
    inspection_date: '',
    tryb_obslugi: '',
    nr_umowy: '',
    umowa_od: '',
    umowa_do: '',
    gwarancja_eep_od: '',
    gwarancja_eep_do: '',
    gwarancja_ekoen_do: '',
    wariant_rozliczenia: '',
    sla_aktywne: 'NIE',
    sla_wariant: '',
    sla_uwagi: '',
    kolejny_przeglad: '',
    gps_lat: lat ? String(lat) : '',
    gps_lng: lng ? String(lng) : '',
    country: 'Polska',
    city: '',
    street: '',
    street_number: '',
    logistics_info: '',
    status: 'Działa',
    selectedTechs: [],
    selectedRegions: []
  })

  if (editMode && stationData) {
    const rawCid = stationData.client_name || stationData.client || stationData.client_id || ''
    const resolvedClient = unifiedClients.value.byId.get(String(rawCid).toLowerCase())?.name || rawCid
    const inspIso = normalizeStationDateIso(stationData.inspection_date)
    const explicitNextIso = normalizeStationDateIso(stationData.kolejny_przeglad)

    form.id = stationData.id || ''
    form.public_id = stationData.public_id || stationData.name || ''
    form.client_id = resolvedClient
    form.client_name = resolvedClient
    form.model = stationData.model || ''
    form.inspection_date = inspIso
    form.tryb_obslugi = String(stationData.tryb_obslugi || '').trim()
    form.nr_umowy = String(stationData.nr_umowy || '').trim()
    form.umowa_od = normalizeStationDateIso(stationData.umowa_od)
    form.umowa_do = normalizeStationDateIso(stationData.umowa_do)
    form.gwarancja_eep_od = normalizeStationDateIso(stationData.gwarancja_eep_od)
    form.gwarancja_eep_do = normalizeStationDateIso(stationData.gwarancja_eep_do)
    form.gwarancja_ekoen_do = normalizeStationDateIso(stationData.gwarancja_ekoen_do)
    form.wariant_rozliczenia = String(stationData.wariant_rozliczenia || '').trim()
    form.sla_aktywne = (stationData.sla_aktywne === true || String(stationData.sla_aktywne || '').toUpperCase() === 'TAK') ? 'TAK' : 'NIE'
    form.sla_wariant = String(stationData.sla_wariant || '').trim()
    form.sla_uwagi = String(stationData.sla_uwagi || '').trim()
    form.kolejny_przeglad = explicitNextIso || computeDefaultNextInspectionIso(inspIso)
    form.country = stationData.country || 'Polska'
    form.city = stationData.city || ''
    form.street = stationData.street || ''
    form.street_number = stationData.street_number || ''
    form.logistics_info = stationData.logistics_info || stationData.additional_info || stationData.notes || ''
    form.status = stationData.status || 'Działa'
    form.gps_lat = stationData.gps_lat || (lat ? String(lat) : '')
    form.gps_lng = stationData.gps_lng || (lng ? String(lng) : '')

    manualBillingVariantTouched.value = Boolean(form.wariant_rozliczenia)
    manualNextInspectionTouched.value = Boolean(explicitNextIso)

    const rawTechs = stationData.technician_id || stationData.technician || ''
    form.selectedTechs = String(rawTechs).split(',').map(s => s.trim()).filter(Boolean)

    const rawRegs = stationData.region || stationData.geo_region || ''
    form.selectedRegions = String(rawRegs).split(',').map(s => s.trim()).filter(Boolean)
  } else {
    manualBillingVariantTouched.value = false
    manualNextInspectionTouched.value = false
    if (lat && lng) {
      reverseGeocodeFromCoords()
    }
  }

  nextTick(() => {
    isHydratingForm.value = false
    qpInputRef.value?.focus()
  })
}

function open(editMode = false, lat = '', lng = '', stationData = null) {
  populateForm(editMode, lat, lng, stationData)
  internalOpen.value = true
}

function close() {
  internalOpen.value = false
  activeDropdown.value = null
  showDeleteConfirm.value = false
  emit('close')
}

watch(() => props.show, (val) => {
  if (val) {
    populateForm(Boolean(props.stationData?.id), '', '', props.stationData)
  }
})

function toggleSelection(listName, val) {
  const list = form[listName]
  const idx = list.indexOf(val)
  if (idx > -1) list.splice(idx, 1)
  else list.push(val)
}

// Natychmiastowa aktualizacja wszystkich store'ów stacji (0 ms)
const upsertStationAcrossStores = (stationRecord) => {
  const patchList = (arr) => {
    if (!Array.isArray(arr)) return
    const idx = arr.findIndex(s => String(s.id) === String(stationRecord.id))
    if (idx > -1) arr[idx] = { ...arr[idx], ...stationRecord }
    else arr.unshift(stationRecord)
  }
  patchList(store.stations)
  patchList(stationsStore.stations)
  patchList(ticketsStore.stations)
}

const removeStationAcrossStores = (stationId) => {
  if (Array.isArray(store.stations)) {
    store.stations = store.stations.filter(s => String(s.id) !== String(stationId))
  }
  if (Array.isArray(stationsStore.stations)) {
    stationsStore.stations = stationsStore.stations.filter(s => String(s.id) !== String(stationId))
  }
  if (Array.isArray(ticketsStore.stations)) {
    ticketsStore.stations = ticketsStore.stations.filter(s => String(s.id) !== String(stationId))
  }
}

async function handleSubmit() {
  normalizeQpField()
  if (!form.public_id.trim() || !form.city.trim()) return

  isSubmitting.value = true
  if (!form.gps_lat || !form.gps_lng) {
    await forwardGeocodeFromAddress()
  }
  isSubmitting.value = false

  const regionJoined = form.selectedRegions.join(', ')
  const techJoined = form.selectedTechs.join(', ')
  const clientClean = form.client_name.trim()
  const cleanInsp = normalizeStationDateIso(form.inspection_date)
  const cleanNextInsp = normalizeStationDateIso(form.kolejny_przeglad) || computeDefaultNextInspectionIso(cleanInsp)

  const payload = {
    ...(originalStationSnapshot.value || {}),
    id: form.id || `STAT_${Date.now()}`,
    public_id: form.public_id.trim(),
    client_id: clientClean,
    client_name: clientClean,
    status: form.status || 'Działa',
    model: form.model.trim(),
    inspection_date: cleanInsp,
    tryb_obslugi: String(form.tryb_obslugi || '').trim(),
    nr_umowy: String(form.nr_umowy || '').trim(),
    umowa_od: normalizeStationDateIso(form.umowa_od),
    umowa_do: normalizeStationDateIso(form.umowa_do),
    gwarancja_eep_od: normalizeStationDateIso(form.gwarancja_eep_od),
    gwarancja_eep_do: normalizeStationDateIso(form.gwarancja_eep_do),
    gwarancja_ekoen_do: normalizeStationDateIso(form.gwarancja_ekoen_do),
    wariant_rozliczenia: String(form.wariant_rozliczenia || '').trim(),
    sla_aktywne: form.sla_aktywne === 'TAK' ? 'TAK' : 'NIE',
    sla_wariant: String(form.sla_wariant || '').trim(),
    sla_uwagi: String(form.sla_uwagi || '').trim(),
    kolejny_przeglad: cleanNextInsp,
    country: form.country.trim() || 'Polska',
    city: form.city.trim(),
    street: form.street.trim(),
    street_number: form.street_number.trim(),
    region: regionJoined,
    geo_region: regionJoined,
    gps_lat: String(form.gps_lat || '').replace(',', '.').trim(),
    gps_lng: String(form.gps_lng || '').replace(',', '.').trim(),
    logistics_info: form.logistics_info.trim(),
    additional_info: form.logistics_info.trim(),
    technician_id: techJoined
  }

  // 1. Reakcja w 0 ms na mapie i w tabelach
  upsertStationAcrossStores(payload)
  emit('save', payload)
  emit('saved', payload)
  close()

  // 2. Zapis w kolejce FIFO w tle
  if (typeof google !== 'undefined' && google.script?.run) {
    enqueueSyncTask('stations', () => new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(res => resolve(res))
        .withFailureHandler(err => reject(err))
        .saveStationToBase(payload)
    })).then(() => {
      store.fetchMapData?.(true)
    }).catch((err) => {
      console.error('Błąd zapisu stacji:', err)
    })
  }
}

function executeDelete() {
  const idToDelete = form.id
  showDeleteConfirm.value = false
  if (!idToDelete) return

  removeStationAcrossStores(idToDelete)
  emit('deleted', idToDelete)
  close()

  if (typeof google !== 'undefined' && google.script?.run) {
    enqueueSyncTask('stations', () => new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(res => resolve(res))
        .withFailureHandler(err => reject(err))
        .deleteStationsBulk([idToDelete])
    })).then(() => {
      store.fetchMapData?.(true)
    })
  }
}

const handleKeydown = (e) => {
  if (!isModalVisible.value || e.key !== 'Escape') return
  if (showDeleteConfirm.value) {
    showDeleteConfirm.value = false
    return
  }
  if (activeDropdown.value) {
    activeDropdown.value = null
    return
  }
  close()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))

defineExpose({ open, close })
</script>

<style scoped>
.sfm-input:focus {
  border-color: var(--sfm-accent);
}
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>