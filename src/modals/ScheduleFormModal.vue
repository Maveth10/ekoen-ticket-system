<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[36200] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
      @click.self="closeModal"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border flex flex-col max-h-[94dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="closePopovers"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK                                                     -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-7 py-3.5 sm:py-4 border-b flex justify-between items-center shrink-0 gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-wrap">
            <div
              class="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-4.5 h-4.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            </div>

            <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
              {{ isForeignTechEventLocked ? 'Podgląd Zdarzenia' : (isEditingMode ? 'Edycja w Grafiku' : 'Kreator Zdarzenia') }}
            </h3>
            <span
              v-if="isForeignTechEventLocked"
              class="text-[9.5px] font-black uppercase tracking-wider px-2 py-0.5 rounded-lg border"
              :class="isDark ? 'bg-amber-500/15 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'"
            >
              Podgląd
            </span>

            <span
              v-if="activeData.ticket_id"
              class="text-[10px] font-black font-mono px-2 py-0.5 rounded-lg border transition-all"
              :class="isFieldHighlighted('ticket_id') ? 'bg-sky-500/20 text-sky-400 border-sky-400 ring-2 ring-sky-400/40' : ''"
              :style="!isFieldHighlighted('ticket_id') ? { backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}38`, color: activeAccentHex } : {}"
            >
              #{{ activeData.ticket_id }}
            </span>

            <span
              v-if="isHoveringPaste && pastePreviewState"
              class="text-[9px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-sky-500 text-white shadow-xs animate-pulse"
            >
              Podgląd schowka
            </span>
          </div>

          <button
            type="button"
            @click="closeModal"
            class="w-9 h-9 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- ============================================================ -->
        <!-- CIAŁO FORMULARZA                                             -->
        <!-- ============================================================ -->
        <form
          @submit.prevent="handleSubmit"
          class="p-4 sm:p-7 space-y-4 sm:space-y-5 overflow-y-auto schedule-custom-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <div
            v-if="isForeignTechEventLocked"
            class="px-3.5 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2"
            :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'"
          >
            <span>Podgląd wydarzenia przypisanego do innego serwisanta — edycja jest zablokowana.</span>
          </div>

          <div :class="isForeignTechEventLocked ? 'pointer-events-none opacity-80 select-none' : ''" class="space-y-4 sm:space-y-5">
          <!-- WYBÓR TYPU ZDARZENIA (RESPONSYWNE ETYKIETY NA 360px+) -->
          <div
            class="grid grid-cols-3 gap-2 sm:gap-2.5 rounded-2xl transition-all duration-150"
            :class="isFieldHighlighted('event_type') ? 'ring-2 ring-sky-400 ring-offset-2' : ''"
          >
            <button
              type="button"
              @click="handleEventTypeChange('service')"
              class="py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl border-2 transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
              :class="activeData.event_type === 'service'
                ? 'border-sky-500 bg-sky-500/15 text-sky-500 font-black shadow-2xs'
                : (isDark ? 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 font-bold' : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 font-bold')"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
              <span class="sm:hidden text-[10px] uppercase tracking-wider truncate">Serwis</span>
              <span class="hidden sm:inline text-[10px] uppercase tracking-wider truncate">Wizyta Serwisowa</span>
            </button>

            <button
              type="button"
              @click="handleEventTypeChange('task')"
              class="py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl border-2 transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
              :style="activeData.event_type === 'task'
                ? { borderColor: activeAccentHex, backgroundColor: `${activeAccentHex}14`, color: activeAccentHex }
                : {}"
              :class="activeData.event_type === 'task'
                ? 'font-black shadow-2xs'
                : (isDark ? 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 font-bold' : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 font-bold')"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/><path d="m14 9 3 3-3 3"/></svg>
              <span class="sm:hidden text-[10px] uppercase tracking-wider truncate">Zadanie</span>
              <span class="hidden sm:inline text-[10px] uppercase tracking-wider truncate">Zadanie Operacyjne</span>
            </button>

            <button
              type="button"
              @click="handleEventTypeChange('absence')"
              class="py-2.5 sm:py-3 px-2 sm:px-3 rounded-xl border-2 transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer"
              :class="activeData.event_type === 'absence'
                ? 'border-rose-500 bg-rose-500/15 text-rose-500 font-black shadow-2xs'
                : (isDark ? 'border-slate-800 bg-slate-900 text-slate-400 hover:border-slate-700 font-bold' : 'border-slate-200 bg-white text-slate-400 hover:border-slate-300 font-bold')"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/><line x1="2" y1="2" x2="22" y2="22" stroke-width="2.4"/></svg>
              <span class="text-[10px] uppercase tracking-wider truncate">Nieobecność</span>
            </button>
          </div>

          <!-- POTRÓJNE AUTOUZUPEŁNIANIE: ZGŁOSZENIA + OFERTY OES + STACJE QP -->
          <div v-if="activeData.event_type !== 'absence'" class="relative" @click.stop>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                Powiąż ze zgłoszeniem, ofertą OES lub stacją QP
              </label>
              <button
                v-if="activeData.ticket_id"
                type="button"
                @click="unlinkTicket"
                class="text-[9.5px] font-black uppercase tracking-wider text-rose-500 hover:underline cursor-pointer"
              >
                Odepnij #{{ activeData.ticket_id }} ✕
              </button>
            </div>

            <div class="relative">
              <div class="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </div>
              <input
                type="text"
                v-model="qpSearchQuery"
                @focus="isQpDropdownOpen = true"
                @input="isQpDropdownOpen = true"
                placeholder="Kliknij lub wpisz QP, nr zlecenia, OES, miasto lub klienta..."
                class="sch-input w-full h-[42px] pl-10 pr-8 border rounded-xl text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              />
              <button
                v-if="qpSearchQuery"
                type="button"
                @click="qpSearchQuery = ''; isQpDropdownOpen = false"
                class="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer text-xs font-black"
              >✕</button>
            </div>

            <div
              v-if="isQpDropdownOpen && qpAutocompleteResults.length > 0"
              class="absolute top-full left-0 right-0 mt-1.5 border rounded-2xl shadow-2xl z-[2025] max-h-64 overflow-y-auto schedule-custom-scrollbar divide-y"
              :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
            >
              <div
                v-for="item in qpAutocompleteResults"
                :key="item.key"
                @click="applyAutocompleteItem(item, item.kind !== 'STATION' && !item.isClosed)"
                class="px-3.5 py-2.5 cursor-pointer flex items-center justify-between gap-3 transition-colors"
                :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
              >
                <div class="flex flex-col min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span
                      class="text-[8.5px] font-black uppercase px-1.5 py-0.5 rounded border"
                      :class="item.kind === 'OFFER'
                        ? 'bg-violet-500/15 text-violet-500 border-violet-500/30'
                        : item.kind === 'STATION'
                          ? 'bg-sky-500/15 text-sky-500 border-sky-500/30'
                          : (item.isClosed ? (isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-500 border-slate-200') : 'bg-amber-500/15 text-amber-500 border-amber-500/30')"
                    >
                      {{ item.kind === 'OFFER' ? 'Oferta CPQ' : item.kind === 'STATION' ? 'Stacja QP' : (item.isClosed ? 'Archiwalne' : item.status) }}
                    </span>
                    <span v-if="item.qp" class="text-[11px] font-black font-mono" :style="{ color: activeAccentHex }">{{ item.qp }}</span>
                    <span v-if="item.code" class="text-[10px] font-bold font-mono text-slate-400">#{{ item.code }}</span>
                  </div>
                  <span class="text-xs font-bold truncate mt-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ item.title }}</span>
                  <span v-if="item.address" class="text-[10px] text-slate-400 truncate">{{ item.address }}</span>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  <button
                    v-if="item.isClosed"
                    type="button"
                    @click.stop="applyAutocompleteItem(item, false)"
                    class="px-2 py-1 rounded-lg text-[9px] font-black uppercase bg-sky-500/15 hover:bg-sky-500/25 text-sky-500 border border-sky-500/30 cursor-pointer"
                    title="Wypełnij tylko dane stacji QP bez podpinania zamkniętego zgłoszenia"
                  >
                    Tylko QP
                  </button>
                  <button
                    type="button"
                    @click.stop="applyAutocompleteItem(item, item.kind !== 'STATION')"
                    class="px-2.5 py-1 rounded-lg text-[9px] font-black uppercase text-white cursor-pointer hover:brightness-95"
                    :style="{ backgroundColor: activeAccentHex }"
                  >
                    {{ item.kind === 'STATION' ? 'Wstaw QP' : 'Podepnij' }}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- PRZYPISANIE DO TECHNIKA + PODKATEGORIA -->
          <div class="grid grid-cols-2 gap-4">
            <div class="flex flex-col col-span-2 sm:col-span-1 relative" @click.stop>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Przypisz do Technika *</label>

              <div class="relative w-full">
                <div
                  @click="!isTechnician && !isForeignTechEventLocked ? (isTechDropdownOpen = !isTechDropdownOpen) : null"
                  class="w-full h-[44px] px-3.5 rounded-xl text-xs font-extrabold flex items-center justify-between transition-all border"
                  :class="[
                    isTechnician ? 'cursor-default' : 'cursor-pointer',
                    isFieldHighlighted('technician_id')
                      ? 'border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40'
                      : (isDark ? 'bg-slate-900 border-slate-700 text-slate-100 hover:border-slate-600' : 'bg-white border-slate-200 text-slate-800 hover:border-slate-300'),
                    validationMissingTech ? '!border-rose-500' : ''
                  ]"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span v-if="selectedTechColor" class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: selectedTechColor }"></span>
                    <span class="truncate">{{ selectedTechName }}</span>
                  </div>
                  <span
                    v-if="isTechnician && !isForeignTechEventLocked"
                    class="text-[9px] font-black uppercase px-2 py-0.5 rounded border shrink-0"
                    :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                  >
                    Moje konto
                  </span>
                  <svg v-else-if="!isTechnician" class="w-4 h-4 shrink-0 transition-transform duration-200 text-slate-400" :class="isTechDropdownOpen ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m6 9 6 6 6-6"/></svg>
                </div>

                <div
                  v-if="isTechDropdownOpen && !isTechnician"
                  class="absolute top-full left-0 right-0 mt-1.5 border rounded-2xl shadow-2xl z-[2020] overflow-hidden max-h-[240px] overflow-y-auto schedule-custom-scrollbar divide-y"
                  :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                >
                  <div
                    v-for="tech in selectableTechList"
                    :key="tech.id"
                    @click="selectTech(tech)"
                    class="px-3.5 py-2.5 text-xs font-bold transition-colors flex items-center justify-between gap-2"
                    :class="[
                      isTechAbsent(tech.id, tech.name) && form.event_type !== 'absence'
                        ? 'opacity-45 italic cursor-not-allowed'
                        : 'cursor-pointer',
                      form.technician_id === tech.id
                        ? ''
                        : (isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700')
                    ]"
                    :style="form.technician_id === tech.id ? { backgroundColor: `${activeAccentHex}16`, color: activeAccentHex } : {}"
                  >
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: tech.zone_color || tech.color || '#94a3b8' }"></span>
                      <span class="truncate">{{ tech.name }}</span>
                    </div>
                    <span
                      class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded border shrink-0 not-italic"
                      :class="getTechDayBadge(tech).cls"
                    >
                      {{ getTechDayBadge(tech).label }}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Kategoria podrzędna -->
            <div class="flex flex-col col-span-2 sm:col-span-1">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Kategoria</label>
              <select
                :value="activeData.event_subtype"
                @change="form.event_subtype = $event.target.value"
                required
                class="sch-input w-full h-[44px] px-3.5 border rounded-xl text-xs font-extrabold focus:outline-none transition-all cursor-pointer"
                :class="isFieldHighlighted('event_subtype')
                  ? 'border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40'
                  : (isDark ? 'border-slate-700 bg-slate-900 text-slate-100' : 'border-slate-200 bg-white text-slate-800')"
              >
                <template v-if="activeData.event_type === 'service'">
                  <option value="Awaria">Awaria / Naprawa</option>
                  <option value="Przegląd">Przegląd okresowy</option>
                  <option value="Diagnostyka">Diagnostyka / Testy</option>
                  <option value="Modernizacja">Modernizacja / Retrofit</option>
                  <option value="Uruchomienie">Uruchomienie</option>
                  <option value="Inne">Inna wizyta serwisowa</option>
                  <option v-if="isCustomSubtype" :value="activeData.event_subtype">{{ activeData.event_subtype }}</option>
                </template>
                <template v-else-if="activeData.event_type === 'task'">
                  <option value="Szkolenie">Szkolenie / Uprawnienia</option>
                  <option value="Delegacja">Delegacja długa</option>
                  <option value="Warsztat">Prace warsztatowe / Magazyn</option>
                  <option value="Auto">Wymiana opon / Serwis Auta</option>
                  <option value="Biuro">Praca biurowa</option>
                  <option value="Inne">Inne zadanie</option>
                  <option v-if="isCustomSubtype" :value="activeData.event_subtype">{{ activeData.event_subtype }}</option>
                </template>
                <template v-else-if="activeData.event_type === 'absence'">
                  <option v-if="isForeignAbsenceEditLocked" value="Nieobecność">Nieobecność</option>
                  <template v-else>
                    <option value="L4">L4 (Zwolnienie lekarskie)</option>
                    <option value="Urlop">Urlop Wypoczynkowy</option>
                    <option value="Na zadanie">Urlop na żądanie</option>
                    <option value="Opieka">Opieka</option>
                    <option value="Bezpłatny">Urlop bezpłatny</option>
                    <option value="Nieobecność">Nieobecność (ogólna)</option>
                  </template>
                </template>
              </select>
            </div>
          </div>

          <!-- TYTUŁ I OPIS -->
          <div class="flex flex-col">
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Tytuł / Krótki Opis</label>
            <input
              :value="activeData.title"
              @input="form.title = $event.target.value"
              required
              placeholder="Np. QP-20536 • Gdańsk • Wymiana przewodu CCS2..."
              class="sch-input w-full h-[44px] px-4 border rounded-xl text-sm font-bold focus:outline-none transition-all"
              :class="isFieldHighlighted('title')
                ? 'border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40'
                : (isDark ? 'border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500' : 'border-slate-200 bg-white text-slate-800')"
            />
          </div>

          <div class="flex flex-col">
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Dodatkowe Notatki / Adres (Opcjonalnie)</label>
            <textarea
              :value="activeData.description"
              @input="form.description = $event.target.value"
              rows="2"
              placeholder="Adres stacji, model ładowarki Ekoenergetyka lub wskazówki dla serwisanta..."
              class="sch-input w-full p-3.5 border rounded-xl text-xs font-medium focus:outline-none transition-all resize-none schedule-custom-scrollbar"
              :class="isFieldHighlighted('description')
                ? 'border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40'
                : (isDark ? 'border-slate-700 bg-slate-900 text-slate-200 placeholder:text-slate-500' : 'border-slate-200 bg-white text-slate-600')"
            ></textarea>
          </div>

          <!-- RAMY CZASOWE + DETEKTOR KOLIZJI Z WOLNYM OKNEM -->
          <div
            ref="timeSectionRef"
            class="border rounded-2xl p-4 sm:p-5 space-y-4 transition-all duration-200"
            :class="[
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90',
              showSameTimeWarning ? '!border-amber-400 ring-2 ring-amber-400/40' : ''
            ]"
          >
            <div class="flex items-center justify-between pb-3 border-b flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">Ramy Czasowe</span>

              <label class="flex items-center gap-2.5 cursor-pointer select-none">
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Całodniowe / Wiele dni</span>
                <input
                  type="checkbox"
                  :checked="activeData.is_all_day"
                  @change="handleAllDayChange($event.target.checked)"
                  class="sr-only peer"
                />
                <div
                  class="w-9 h-5 rounded-full peer relative transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4"
                  :class="isDark ? 'bg-slate-700' : 'bg-slate-200'"
                  :style="activeData.is_all_day ? { backgroundColor: activeAccentHex } : {}"
                ></div>
              </label>
            </div>

            <!-- Ostrzeżenie o tym samym czasie przy próbie zapisu kopii -->
            <div
              v-if="showSameTimeWarning && isSameTimeAsOriginal"
              class="px-3.5 py-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-500 text-[11px] font-bold flex items-center justify-between gap-3 animate-fadeIn"
            >
              <span>Wybierz inny dzień lub godzinę rozpoczęcia niż oryginał (np. kliknij <strong>+1d →</strong>), aby zapisać kopię — albo użyj <strong>Do schowka</strong>.</span>
              <button type="button" @click="showSameTimeWarning = false" class="font-black cursor-pointer shrink-0">✕</button>
            </div>

            <!-- Ostrzeżenie o nakładaniu się godzin u wybranego serwisanta + 1-klikowe wolne okno -->
            <div
              v-if="overlappingSlotSuggestion"
              class="px-3.5 py-2 rounded-xl border flex items-center justify-between gap-2 flex-wrap text-[11px]"
              :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'"
            >
              <span class="font-bold">Serwisant ma już w tych godzinach wpis: „{{ overlappingSlotSuggestion.conflictTitle }}”.</span>
              <button
                v-if="overlappingSlotSuggestion.freeStart"
                type="button"
                @click="applySuggestedFreeSlot"
                class="px-2.5 py-1 rounded-lg text-white text-[10px] font-black uppercase tracking-wider cursor-pointer shrink-0"
                :style="{ backgroundColor: activeAccentHex }"
              >
                Ustaw wolne okno ({{ overlappingSlotSuggestion.freeLabel }})
              </button>
            </div>

            <!-- Pasek szybkiego przesuwania terminu i czasu trwania -->
            <div class="flex items-center justify-between gap-2 flex-wrap">
              <div class="flex items-center gap-1">
                <button type="button" @click="shiftDates(-7)" class="px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors cursor-pointer" :class="isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'">-1 tydz.</button>
                <button type="button" @click="shiftDates(-1)" class="px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors cursor-pointer" :class="isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'">← -1d</button>
                <button
                  type="button"
                  @click="moveToToday"
                  class="px-2.5 py-1 rounded-lg text-[10px] font-black border transition-colors cursor-pointer"
                  :style="{ backgroundColor: `${activeAccentHex}15`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >Dziś</button>
                <button type="button" @click="shiftDates(1)" class="px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors cursor-pointer" :class="isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'">+1d →</button>
                <button type="button" @click="shiftDates(7)" class="px-2.5 py-1 rounded-lg text-[10px] font-black transition-colors cursor-pointer" :class="isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-600'">+1 tydz.</button>
              </div>

              <div v-if="!activeData.is_all_day" class="flex items-center gap-1">
                <span class="text-[9px] font-black uppercase tracking-wider text-slate-400 mr-0.5">Czas:</span>
                <button v-for="hOpt in [1, 2, 4]" :key="hOpt" type="button" @click="applyDurationHours(hOpt)" class="px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'">{{ hOpt }}h</button>
                <button type="button" @click="applyFullShiftHours" class="px-2 py-1 rounded-lg text-[10px] font-black border cursor-pointer" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300 hover:bg-slate-800' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'" title="Ustaw godziny 08:00 - 16:00">08–16</button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div class="flex flex-col">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Początek *</label>
                <input
                  :type="activeData.is_all_day ? 'date' : 'datetime-local'"
                  :value="activeData.start_time"
                  @input="onStartTimeInput($event.target.value)"
                  required
                  class="sch-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none transition-all"
                  :class="isFieldHighlighted('start_time')
                    ? 'border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40'
                    : (isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-800')"
                />
              </div>
              <div class="flex flex-col">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Zakończenie</label>
                <input
                  :type="activeData.is_all_day ? 'date' : 'datetime-local'"
                  :value="activeData.end_time"
                  @input="form.end_time = $event.target.value"
                  class="sch-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none transition-all"
                  :class="isFieldHighlighted('end_time')
                    ? 'border-sky-400 bg-sky-500/15 ring-2 ring-sky-400/40'
                    : (isDark ? 'border-slate-700 bg-slate-950 text-slate-100' : 'border-slate-200 bg-slate-50 text-slate-800')"
                />
              </div>
            </div>
          </div>

          </div>

          <div v-if="validationBanner" class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-500">
            {{ validationBanner }}
          </div>
        </form>

        <!-- ============================================================ -->
        <!-- STOPKA (KOMPAKTOWA NA MOBILE + SAFE-AREA)                    -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-7 py-3.5 sm:py-4 border-t flex items-center gap-2 sm:gap-2.5 shrink-0 flex-wrap"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            type="button"
            @click="closeModal"
            class="px-4 sm:px-5 py-2.5 sm:py-3 border font-extrabold rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer shrink-0"
            :class="[
              isDark ? 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700' : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100',
              isForeignTechEventLocked && activeData.event_type === 'absence' ? 'ml-auto' : ''
            ]"
          >
            {{ isForeignTechEventLocked ? 'Zamknij' : 'Anuluj' }}
          </button>

          <!-- ŚRODKOWY SLOT W TRYBIE EDYCJI: Schowek + Zapisz kopię -->
          <template v-if="isEditingMode">
            <button
              v-if="!isForeignAbsenceEditLocked && (!isForeignTechEventLocked || activeData.event_type !== 'absence')"
              type="button"
              @click="handleCopyToClipboard"
              class="px-3.5 py-3 rounded-xl text-xs font-extrabold border transition-all flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              :class="[
                copiedFeedback
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                  : (isDark ? 'border-slate-700 bg-slate-800 hover:border-sky-500/50 text-slate-200 hover:text-sky-400' : 'border-slate-200 bg-slate-50 hover:bg-sky-50 hover:border-sky-200 text-slate-700 hover:text-sky-700'),
                isForeignTechEventLocked ? 'ml-auto' : ''
              ]"
              title="Skopiuj dane zdarzenia do schowka, zamknij okno i wklej w nowym terminie"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>
              <span>{{ copiedFeedback ? 'Skopiowano ✓' : 'Do schowka' }}</span>
            </button>

            <button
              v-if="!isForeignTechEventLocked"
              type="button"
              @click="handleSaveAsCopy"
              class="flex-1 py-3 px-3 rounded-xl text-xs font-extrabold border transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              :class="isSameTimeAsOriginal
                ? (isDark ? 'border-slate-800 bg-slate-950 text-slate-500 hover:border-amber-500/40 hover:text-amber-400' : 'border-slate-200 bg-slate-100 text-slate-400 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700')
                : 'border-sky-500/40 bg-sky-500/15 text-sky-500 hover:bg-sky-500/25'"
              :title="isSameTimeAsOriginal
                ? 'Najpierw wybierz inną datę lub godzinę rozpoczęcia niż oryginał (np. +1d)'
                : 'Utwórz nową wizytę w wybranym wyżej terminie bez nadpisywania oryginału'"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              <span class="truncate">Zapisz kopię</span>
            </button>
          </template>

          <!-- ŚRODKOWY SLOT W KREATORZE NOWEGO WPISU: Wklej ze schowka (z podglądem na hover) -->
          <div v-else-if="clipboardEvent" class="flex-1 flex items-stretch gap-1 min-w-0">
            <button
              type="button"
              @mouseenter="isHoveringPaste = true"
              @mouseleave="isHoveringPaste = false"
              @click="handlePasteFromClipboard"
              class="flex-1 py-3 px-3 rounded-xl text-xs font-extrabold border transition-all flex items-center justify-center gap-2 cursor-pointer min-w-0"
              :class="pastedFeedback
                ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                : 'border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-500'"
              title="Najedź kursorem, aby podejrzeć dane • Kliknij, aby wkleić do formularza"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg>
              <span class="truncate">
                {{ pastedFeedback ? 'Wklejono ✓' : `Wklej: ${clipboardShortLabel}` }}
              </span>
            </button>
            <button
              type="button"
              @click="clearClipboard"
              class="px-2.5 rounded-xl border text-xs font-black transition-colors cursor-pointer shrink-0"
              :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-400 hover:text-rose-400' : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-rose-500'"
              title="Wyczyść schowek"
            >✕</button>
          </div>

          <button
            v-if="!isForeignTechEventLocked"
            type="button"
            @click="handleSubmit"
            class="flex-1 text-white font-black py-3 px-5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer hover:brightness-95"
            :style="{ backgroundColor: activeAccentHex }"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M20 6L9 17l-5-5"/></svg>
            <span class="truncate">{{ isEditingMode ? 'Zapisz zmiany' : 'Zapisz Zdarzenie' }}</span>
          </button>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import {
  useScheduleStore,
  canViewTechAbsenceDetails,
  resolveAbsenceDisplayMeta,
  normalizePersonIdentity
} from '../stores/useScheduleStore'
import { useTechniciansStore, isTechActive } from '../stores/useTechniciansStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const CLIPBOARD_STORAGE_KEY = 'ekoen_schedule_event_clipboard_v1'
const loadStoredClipboard = () => {
  try {
    const raw = sessionStorage.getItem(CLIPBOARD_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch (_) {
    return null
  }
}
const sharedClipboardEvent = ref(loadStoredClipboard())

const props = defineProps({
  show: { type: Boolean, default: false },
  initialData: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['close', 'save'])

const store = useScheduleStore()
const techniciansStore = useTechniciansStore()
const offersStore = useOffersStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const {
  isTechnician,
  myTechId,
  myTechName,
  isMyTechRecord,
  ensureReferenceData,
  unifiedTickets,
  stationsIndex
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--sch-accent': activeAccentHex.value }))

const SERVICE_SUBTYPES = ['Awaria', 'Przegląd', 'Diagnostyka', 'Modernizacja', 'Uruchomienie', 'Inne']
const TASK_SUBTYPES = ['Szkolenie', 'Delegacja', 'Warsztat', 'Auto', 'Biuro', 'Inne']
const ABSENCE_SUBTYPES = ['L4', 'Urlop', 'Na zadanie', 'Opieka', 'Bezpłatny']

const form = ref({
  id: '',
  ticket_id: null,
  technician_id: '',
  title: '',
  description: '',
  start_time: '',
  end_time: '',
  event_type: 'task',
  event_subtype: 'Warsztat',
  is_all_day: false
})

const originalStartNormalized = ref('')
const showSameTimeWarning = ref(false)
const validationBanner = ref('')
const validationMissingTech = ref(false)
const timeSectionRef = ref(null)

const isHoveringPaste = ref(false)
const copiedFeedback = ref(false)
const pastedFeedback = ref(false)

const qpSearchQuery = ref('')
const isQpDropdownOpen = ref(false)
const isTechDropdownOpen = ref(false)

const closePopovers = () => {
  isQpDropdownOpen.value = false
  isTechDropdownOpen.value = false
}

// Połączona lista aktywnych techników (+ bieżący właściciel przy podglądzie historycznego wpisu)
const mergedTechList = computed(() => {
  const curRef = String(form.value.technician_id || '').trim().toLowerCase()
  const byId = new Map()
  ;(store.techList || []).filter(isTechActive).forEach(t => {
    if (t?.id) byId.set(String(t.id), t)
  })
  ;(techniciansStore.technicians || []).forEach(t => {
    if (!t?.id || byId.has(String(t.id))) return
    const isCurrentOwner = curRef && (
      String(t.id).toLowerCase() === curRef ||
      String(t.name || '').trim().toLowerCase() === curRef
    )
    if (isTechActive(t) || isCurrentOwner) {
      byId.set(String(t.id), t)
    }
  })
  return Array.from(byId.values())
})

const selectableTechList = computed(() =>
  isTechnician.value ? mergedTechList.value.filter(t => isMyTechRecord(t)) : mergedTechList.value
)

const resolveOwnScheduleTechId = () => {
  const hit = mergedTechList.value.find(t => isMyTechRecord(t))
  return hit?.id || myTechId.value || myTechName.value || ''
}

const clipboardEvent = computed(() => sharedClipboardEvent.value)

const clipboardShortLabel = computed(() => {
  const c = clipboardEvent.value
  if (!c) return ''
  const qpMatch = String(c.title || '').match(/QP-\d+/i)
  if (qpMatch) return qpMatch[0].toUpperCase()
  if (c.ticket_id) return `#${c.ticket_id}`
  return String(c.title || c.event_subtype || 'Wpis').substring(0, 18)
})

const isEditingMode = computed(() => {
  if (props.initialData?.isEditing) return true
  const rawId = props.initialData?.id
  if (!rawId) return false
  return (store.events || []).some(e => String(e.id) === String(rawId))
})

// --- BEZPIECZNE FORMATOWANIE DAT LOKALNYCH ---
const parseLocalDate = (raw) => {
  if (!raw) return null
  const str = String(raw).trim().replace(/^(\d{4}-\d{2}-\d{2})\s+/, '$1T')
  const d = new Date(str)
  if (!isNaN(d.getTime())) return d
  const pl = str.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/)
  if (pl) return new Date(Number(pl[3]), Number(pl[2]) - 1, Number(pl[1]), 8, 0, 0)
  return null
}

const pad2 = (n) => String(n).padStart(2, '0')

const formatLocalInput = (d, isAllDay) => {
  if (!d || isNaN(d.getTime())) return ''
  const yyyy = d.getFullYear()
  const mm = pad2(d.getMonth() + 1)
  const dd = pad2(d.getDate())
  if (isAllDay) return `${yyyy}-${mm}-${dd}`
  return `${yyyy}-${mm}-${dd}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

const toInputFormat = (isoString, isAllDay) => {
  const d = parseLocalDate(isoString)
  return d ? formatLocalInput(d, isAllDay) : ''
}

const fromInputFormat = (inputString, isAllDay, isEnd = false) => {
  if (!inputString) return ''
  const clean = String(inputString).trim().replace(' ', 'T')
  if (isAllDay) {
    const dayPart = clean.substring(0, 10)
    return isEnd ? `${dayPart}T23:59:59` : `${dayPart}T00:00:00`
  }
  if (clean.length === 16) return clean + ':00'
  return clean
}

const currentStartNormalized = computed(() =>
  fromInputFormat(form.value.start_time, form.value.is_all_day, false)
)

const isSameTimeAsOriginal = computed(() =>
  isEditingMode.value &&
  Boolean(originalStartNormalized.value) &&
  currentStartNormalized.value === originalStartNormalized.value
)

watch(currentStartNormalized, (nowStr) => {
  if (nowStr !== originalStartNormalized.value) {
    showSameTimeWarning.value = false
  }
})

// --- SPRAWDZANIE NIEOBECNOŚCI I KOLIZJI GODZINOWYCH ---
const findTechAbsenceOnDay = (techId, techName, targetDateStr) => {
  if (!targetDateStr) return null
  return (store.events || []).find(ev => {
    if (isEditingMode.value && String(ev.id) === String(form.value.id)) return false
    const isAbsence = ev.event_type === 'absence' || ev.extendedProps?.event_type === 'absence'
    if (!isAbsence) return false

    const startStr = String(ev.start_time || '').replace(' ', 'T').substring(0, 10)
    const endStr = ev.end_time ? String(ev.end_time).replace(' ', 'T').substring(0, 10) : startStr
    if (targetDateStr < startStr || targetDateStr > endStr) return false

    const absTech = ev.technician_id || ev.extendedProps?.technicianName || ''
    return (techId && absTech === techId) || (techName && absTech === techName)
  }) || null
}

const checkTechAbsentOnDay = (techId, techName, targetDateStr) =>
  Boolean(findTechAbsenceOnDay(techId, techName, targetDateStr))

// Detekcja nakładania się wizyt serwisanta + propozycja pierwszej wolnej luki w tym dniu
const overlappingSlotSuggestion = computed(() => {
  if (form.value.is_all_day || form.value.event_type === 'absence' || !form.value.technician_id || !form.value.start_time) {
    return null
  }
  const sDate = parseLocalDate(form.value.start_time)
  const eDate = parseLocalDate(form.value.end_time) || (sDate ? new Date(sDate.getTime() + 2 * 3600000) : null)
  if (!sDate || !eDate) return null

  const dayStr = formatLocalInput(sDate, true)
  const techObj = selectedTechObj.value
  const tId = techObj?.id || form.value.technician_id
  const tName = techObj?.name || form.value.technician_id

  const sameDayTechEvents = (store.events || []).filter(ev => {
    if (isEditingMode.value && String(ev.id) === String(form.value.id)) return false
    if ((ev.event_type || ev.extendedProps?.event_type) === 'absence') return false
    const evDay = String(ev.start_time || '').replace(' ', 'T').slice(0, 10)
    if (evDay !== dayStr) return false
    const evT = ev.technician_id || ev.extendedProps?.technicianName || ''
    return evT === tId || evT === tName
  })

  const conflict = sameDayTechEvents.find(ev => {
    const evS = parseLocalDate(ev.start_time)?.getTime() || 0
    const evE = parseLocalDate(ev.end_time)?.getTime() || (evS + 2 * 3600000)
    return sDate.getTime() < evE && eDate.getTime() > evS
  })

  if (!conflict) return null

  const durMs = Math.max(1800000, eDate.getTime() - sDate.getTime())
  let freeStart = ''
  let freeEnd = ''
  let freeLabel = ''

  for (let h = 7; h <= 21; h += 0.5) {
    const candS = new Date(sDate.getFullYear(), sDate.getMonth(), sDate.getDate(), Math.floor(h), (h % 1) ? 30 : 0)
    const candE = new Date(candS.getTime() + durMs)
    const hasOverlap = sameDayTechEvents.some(ev => {
      const evS = parseLocalDate(ev.start_time)?.getTime() || 0
      const evE = parseLocalDate(ev.end_time)?.getTime() || (evS + 2 * 3600000)
      return candS.getTime() < evE && candE.getTime() > evS
    })
    if (!hasOverlap) {
      freeStart = formatLocalInput(candS, false)
      freeEnd = formatLocalInput(candE, false)
      freeLabel = `${pad2(candS.getHours())}:${pad2(candS.getMinutes())}–${pad2(candE.getHours())}:${pad2(candE.getMinutes())}`
      break
    }
  }

  return {
    conflictTitle: conflict.title || 'Wizyta serwisowa',
    freeStart,
    freeEnd,
    freeLabel
  }
})

const applySuggestedFreeSlot = () => {
  if (!overlappingSlotSuggestion.value?.freeStart) return
  form.value.start_time = overlappingSlotSuggestion.value.freeStart
  form.value.end_time = overlappingSlotSuggestion.value.freeEnd
}

// --- SCHOWEK I PODGLĄD WKLEJANIA NA HOVER ---
const pastePreviewState = computed(() => {
  const clip = clipboardEvent.value
  if (!clip || isEditingMode.value) return null

  const baseStart = parseLocalDate(form.value.start_time) || new Date()
  const targetDayStr = formatLocalInput(baseStart, true)

  let previewStart = ''
  let previewEnd = ''

  if (clip.is_all_day) {
    previewStart = targetDayStr
    const endObj = new Date(
      baseStart.getFullYear(),
      baseStart.getMonth(),
      baseStart.getDate() + (clip.allDaySpanDays || 0)
    )
    previewEnd = formatLocalInput(endObj, true)
  } else {
    const hasTimeInForm = String(form.value.start_time || '').includes('T')
    const startObj = hasTimeInForm
      ? baseStart
      : new Date(
          baseStart.getFullYear(),
          baseStart.getMonth(),
          baseStart.getDate(),
          clip.originHour ?? 8,
          clip.originMinute ?? 0
        )
    const durMs = clip.durationMs || 2 * 3600000
    previewStart = formatLocalInput(startObj, false)
    previewEnd = formatLocalInput(new Date(startObj.getTime() + durMs), false)
  }

  let targetTechId = isTechnician.value
    ? resolveOwnScheduleTechId()
    : (form.value.technician_id || clip.technician_id || '')
  if (!isTechnician.value && targetTechId && clip.event_type !== 'absence') {
    const techObj = mergedTechList.value.find(t => t.id === targetTechId || t.name === targetTechId)
    if (techObj && checkTechAbsentOnDay(techObj.id, techObj.name, targetDayStr)) {
      targetTechId = ''
    }
  }

  return {
    ...form.value,
    ticket_id: clip.ticket_id || null,
    technician_id: targetTechId,
    title: clip.title || '',
    description: clip.description || '',
    event_type: clip.event_type || 'service',
    event_subtype: clip.event_subtype || 'Awaria',
    is_all_day: Boolean(clip.is_all_day),
    start_time: previewStart,
    end_time: previewEnd
  }
})

const activeData = computed(() =>
  (isHoveringPaste.value && pastePreviewState.value) ? pastePreviewState.value : form.value
)

const isFieldHighlighted = (field) => {
  if (!isHoveringPaste.value || !pastePreviewState.value) return false
  const previewVal = String(pastePreviewState.value[field] ?? '')
  const currentVal = String(form.value[field] ?? '')
  if (['title', 'description', 'ticket_id', 'technician_id'].includes(field)) {
    return Boolean(previewVal) && (previewVal !== currentVal || field === 'title')
  }
  return previewVal !== currentVal
}

const isCustomSubtype = computed(() => {
  const cur = activeData.value.event_subtype
  if (!cur) return false
  if (activeData.value.event_type === 'service') return !SERVICE_SUBTYPES.includes(cur)
  if (activeData.value.event_type === 'task') return !TASK_SUBTYPES.includes(cur)
  return false
})

const handleCopyToClipboard = () => {
  const s = parseLocalDate(form.value.start_time)
  const e = parseLocalDate(form.value.end_time)

  let durationMs = 2 * 3600000
  let allDaySpanDays = 0

  if (form.value.is_all_day && s && e && e.getTime() >= s.getTime()) {
    allDaySpanDays = Math.round((e.getTime() - s.getTime()) / 86400000)
  } else if (!form.value.is_all_day && s && e && e.getTime() > s.getTime()) {
    durationMs = e.getTime() - s.getTime()
  }

  const clipPayload = {
    ticket_id: form.value.ticket_id || null,
    technician_id: form.value.technician_id || '',
    title: form.value.title || '',
    description: form.value.description || '',
    event_type: form.value.event_type || 'service',
    event_subtype: form.value.event_subtype || 'Awaria',
    is_all_day: Boolean(form.value.is_all_day),
    durationMs,
    allDaySpanDays,
    originHour: s ? s.getHours() : 8,
    originMinute: s ? s.getMinutes() : 0
  }

  sharedClipboardEvent.value = clipPayload
  try { sessionStorage.setItem(CLIPBOARD_STORAGE_KEY, JSON.stringify(clipPayload)) } catch (_) {}

  copiedFeedback.value = true
  setTimeout(() => {
    copiedFeedback.value = false
    closeModal()
  }, 240)
}

const handlePasteFromClipboard = () => {
  if (!pastePreviewState.value) return
  form.value = { ...pastePreviewState.value }
  isHoveringPaste.value = false
  pastedFeedback.value = true
  setTimeout(() => { pastedFeedback.value = false }, 1400)
}

const clearClipboard = () => {
  isHoveringPaste.value = false
  sharedClipboardEvent.value = null
  try { sessionStorage.removeItem(CLIPBOARD_STORAGE_KEY) } catch (_) {}
}

// --- ZMIANA TYPU ZDARZENIA I TRYBU CAŁODNIOWEGO ---
const handleEventTypeChange = (newType) => {
  form.value.event_type = newType
  if (newType === 'absence') {
    if (!ABSENCE_SUBTYPES.includes(form.value.event_subtype) && form.value.event_subtype !== 'Nieobecność') {
      form.value.event_subtype = 'Urlop'
    }
    if (!form.value.technician_id) {
      const myIdentities = [
        authStore.user?.full_name,
        authStore.user?.name,
        authStore.user?.username,
        authStore.user?.email
      ].map(normalizePersonIdentity).filter(Boolean)
      const selfTech = mergedTechList.value.find(t => myIdentities.includes(normalizePersonIdentity(t.name)))
      if (selfTech) form.value.technician_id = selfTech.id
    }
    form.value.ticket_id = null
    handleAllDayChange(true)
  } else if (newType === 'task') {
    if (ABSENCE_SUBTYPES.includes(form.value.event_subtype) || SERVICE_SUBTYPES.includes(form.value.event_subtype)) {
      if (form.value.event_subtype !== 'Inne') form.value.event_subtype = 'Warsztat'
    }
  } else if (newType === 'service') {
    if (ABSENCE_SUBTYPES.includes(form.value.event_subtype) || TASK_SUBTYPES.includes(form.value.event_subtype)) {
      if (form.value.event_subtype !== 'Inne') form.value.event_subtype = 'Awaria'
    }
  }
}

const handleAllDayChange = (isAllDayNow) => {
  form.value.is_all_day = isAllDayNow
  if (form.value.start_time) {
    const s = parseLocalDate(form.value.start_time)
    if (s && !isAllDayNow && !String(form.value.start_time).includes('T')) s.setHours(8, 0, 0, 0)
    form.value.start_time = s ? formatLocalInput(s, isAllDayNow) : ''
  }
  if (form.value.end_time) {
    const e = parseLocalDate(form.value.end_time)
    if (e && !isAllDayNow && !String(form.value.end_time).includes('T')) e.setHours(10, 0, 0, 0)
    form.value.end_time = e ? formatLocalInput(e, isAllDayNow) : ''
  }
}

const onStartTimeInput = (newStartStr) => {
  const prevStart = parseLocalDate(form.value.start_time)
  const prevEnd = parseLocalDate(form.value.end_time)
  const nextStart = parseLocalDate(newStartStr)

  form.value.start_time = newStartStr
  validationBanner.value = ''

  if (prevStart && prevEnd && nextStart && prevEnd.getTime() >= prevStart.getTime()) {
    const diffMs = prevEnd.getTime() - prevStart.getTime()
    form.value.end_time = formatLocalInput(new Date(nextStart.getTime() + diffMs), form.value.is_all_day)
  }
}

const shiftDates = (daysDelta) => {
  const s = parseLocalDate(form.value.start_time) || new Date()
  const e = parseLocalDate(form.value.end_time)
  s.setDate(s.getDate() + daysDelta)
  form.value.start_time = formatLocalInput(s, form.value.is_all_day)
  if (e) {
    e.setDate(e.getDate() + daysDelta)
    form.value.end_time = formatLocalInput(e, form.value.is_all_day)
  }
}

const moveToToday = () => {
  const now = new Date()
  const s = parseLocalDate(form.value.start_time) || new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0)
  const e = parseLocalDate(form.value.end_time)
  const durationMs = (e && e.getTime() >= s.getTime()) ? (e.getTime() - s.getTime()) : (2 * 3600000)

  const nextStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), s.getHours(), s.getMinutes())
  const nextEnd = new Date(nextStart.getTime() + durationMs)

  form.value.start_time = formatLocalInput(nextStart, form.value.is_all_day)
  form.value.end_time = formatLocalInput(nextEnd, form.value.is_all_day)
}

const applyDurationHours = (hours) => {
  const s = parseLocalDate(form.value.start_time) || new Date()
  if (!form.value.start_time) form.value.start_time = formatLocalInput(s, false)
  form.value.end_time = formatLocalInput(new Date(s.getTime() + hours * 3600000), false)
}

const applyFullShiftHours = () => {
  const base = parseLocalDate(form.value.start_time) || new Date()
  const s = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 8, 0)
  const e = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 16, 0)
  form.value.start_time = formatLocalInput(s, false)
  form.value.end_time = formatLocalInput(e, false)
}

// --- POTRÓJNE AUTOUZUPEŁNIANIE (ZGŁOSZENIA + OFERTY OES + STACJE QP) ---
const qpAutocompleteResults = computed(() => {
  const q = qpSearchQuery.value.toLowerCase().trim()
  const results = []
  const seenTicketCodes = new Set()

  // 1. Zgłoszenia z Harmonogramu oraz TicketsView (unifiedTickets)
  const scheduleTickets = store.tickets || []
  scheduleTickets.forEach(t => {
    const code = String(t.ticket_code || t.t_code || t.t_id || '').trim()
    if (code) seenTicketCodes.add(code.toLowerCase())
    const hay = `${t.t_qp || ''} ${code} ${t.t_title || ''} ${t.t_address || ''} ${t.t_client || ''}`.toLowerCase()
    if (q && !hay.includes(q)) return
    if (!q && t.t_is_closed) return

    results.push({
      kind: 'TICKET',
      key: `ST_${code || Math.random()}`,
      qp: t.t_qp || '',
      code,
      title: t.t_title || 'Zgłoszenie serwisowe',
      desc: t.t_desc || '',
      address: t.t_address && t.t_address !== 'Brak lokalizacji' ? t.t_address : '',
      category: t.t_category || '',
      status: t.t_status && t.t_status !== 'BRAK STATUSU ZLECENIA' ? t.t_status : 'Otwarte',
      isClosed: Boolean(t.t_is_closed),
      techId: t.actualTechId || t.technician_id || ''
    })
  })

  unifiedTickets.value.list.forEach(ut => {
    if (seenTicketCodes.has(ut.code.toLowerCase())) return
    const stLow = String(ut.status || '').toLowerCase()
    const isClosed = stLow.includes('zakończ') || stLow.includes('zamknięt') || stLow.includes('closed') || stLow.includes('anulow')
    const hay = `${ut.qp} ${ut.code} ${ut.title} ${ut.location} ${ut.clientName}`.toLowerCase()
    if (q && !hay.includes(q)) return
    if (!q && isClosed) return

    results.push({
      kind: 'TICKET',
      key: `UT_${ut.code}`,
      qp: ut.qp,
      code: ut.code,
      title: ut.title || 'Zgłoszenie serwisowe',
      desc: ut.description || '',
      address: ut.location || '',
      category: ut.raw?.category || '',
      status: ut.status || 'Nowe',
      isClosed,
      techId: ut.raw?.technician_id || ''
    })
  })

  // 2. Oferty handlowe OES z modułu Ofert CPQ
  if (q) {
    ;(offersStore.offers || []).forEach(off => {
      if (off.status_offer === 'ANULOWANE') return
      const hay = `${off.offer_number || ''} ${off.station_qp || ''} ${off.client_name || ''} ${off.project_name || ''}`.toLowerCase()
      if (!hay.includes(q)) return
      const firstQp = String(off.station_qp || '').split(/[\n,;]+/)[0]?.trim() || ''
      const linkedCode = String(off.ticket_ids || '').split(/[,;\s]+/)[0]?.trim() || off.offer_number

      results.push({
        kind: 'OFFER',
        key: `OFF_${off.id}`,
        qp: firstQp,
        code: linkedCode !== '-' ? linkedCode : '',
        title: `${off.offer_number !== '-' ? off.offer_number + ' • ' : ''}${off.project_name || off.client_name || 'Realizacja oferty'}`,
        desc: off.description || '',
        address: String(off.station_location || '').replace(/\n+/g, ', '),
        category: 'Modernizacja',
        status: off.status_offer || 'Oferta',
        isClosed: false,
        techId: ''
      })
    })
  }

  // 3. Bezpośrednie stacje QP z bazy infrastruktury (gdy planujemy przegląd/uruchomienie bez zgłoszenia)
  if (q.length >= 2) {
    stationsIndex.value.list.forEach(st => {
      const hay = `${st.qp} ${st.city} ${st.street} ${st.clientName} ${st.model}`.toLowerCase()
      if (!hay.includes(q)) return
      results.push({
        kind: 'STATION',
        key: `QP_${st.qp}`,
        qp: st.qp,
        code: st.activeTicketId || '',
        title: [st.clientName, st.model !== '-' ? st.model : ''].filter(Boolean).join(' • ') || 'Stacja ładowania',
        desc: '',
        address: st.location || '',
        category: 'Przegląd',
        status: 'Stacja QP',
        isClosed: false,
        techId: String(st.techName || '').split(',')[0].trim()
      })
    })
  }

  results.sort((a, b) => Number(a.isClosed) - Number(b.isClosed))
  return results.slice(0, 14)
})

const applyAutocompleteItem = (item, linkTicket = true) => {
  form.value.event_type = 'service'
  form.value.ticket_id = linkTicket && item.code ? String(item.code) : null

  const catLow = String(item.category || '').toLowerCase()
  if (catLow.includes('przegl') || catLow.includes('mainten')) form.value.event_subtype = 'Przegląd'
  else if (catLow.includes('modern') || catLow.includes('retro')) form.value.event_subtype = 'Modernizacja'
  else if (catLow.includes('uruchom') || catLow.includes('commission')) form.value.event_subtype = 'Uruchomienie'
  else if (catLow.includes('diagn')) form.value.event_subtype = 'Diagnostyka'
  else form.value.event_subtype = 'Awaria'

  if (linkTicket && item.kind !== 'STATION') {
    const hasQpInTitle = item.qp && String(item.title || '').toUpperCase().includes(item.qp.toUpperCase())
    form.value.title = hasQpInTitle ? item.title : [item.qp, item.title].filter(Boolean).join(' • ')
    form.value.description = [item.address, item.desc].filter(Boolean).join('\n')
  } else {
    form.value.title = [item.qp, item.address || item.title].filter(Boolean).join(' • ')
    form.value.description = item.address || ''
  }

  if (isTechnician.value) {
    form.value.technician_id = resolveOwnScheduleTechId()
    validationMissingTech.value = false
  } else if (!form.value.technician_id && item.techId) {
    const techObj = mergedTechList.value.find(
      x => x.id === item.techId || String(x.name || '').toLowerCase() === String(item.techId).toLowerCase()
    )
    if (techObj && !isTechAbsent(techObj.id, techObj.name)) {
      form.value.technician_id = techObj.id
      validationMissingTech.value = false
    }
  }

  qpSearchQuery.value = ''
  isQpDropdownOpen.value = false
}

const unlinkTicket = () => {
  form.value.ticket_id = null
}

// --- OBŁOŻENIE TECHNIKÓW W WYBRANYM DNIU ---
const selectedDayStr = computed(() => {
  if (!activeData.value.start_time) return ''
  return String(activeData.value.start_time).replace(' ', 'T').substring(0, 10)
})

const isTechAbsent = (techId, techName) =>
  checkTechAbsentOnDay(techId, techName, selectedDayStr.value)

const getTechDayBadge = (tech) => {
  const absEv = findTechAbsenceOnDay(tech.id, tech.name, selectedDayStr.value)
  if (absEv) {
    const meta = resolveAbsenceDisplayMeta(absEv, mergedTechList.value, tech.name)
    return { label: meta.subtype || 'Nieobecność', cls: 'bg-rose-500/15 text-rose-500 border-rose-500/30' }
  }
  const dayStr = selectedDayStr.value
  if (!dayStr) return { label: 'Wolny', cls: 'bg-slate-500/10 text-slate-400 border-slate-500/20' }

  const dayEvents = (store.events || []).filter(ev => {
    if (isEditingMode.value && String(ev.id) === String(form.value.id)) return false
    const evType = ev.event_type || ev.extendedProps?.event_type
    if (evType === 'absence') return false
    const evDay = String(ev.start_time || '').replace(' ', 'T').substring(0, 10)
    if (evDay !== dayStr) return false
    return ev.technician_id === tech.id || ev.technician_id === tech.name || ev.extendedProps?.technicianName === tech.name
  })

  if (dayEvents.length === 0) {
    return { label: 'Wolny', cls: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30' }
  }
  return {
    label: `${dayEvents.length} wiz. w tym dniu`,
    cls: dayEvents.length >= 2
      ? 'bg-amber-500/15 text-amber-500 border-amber-500/30'
      : 'bg-sky-500/15 text-sky-500 border-sky-500/30'
  }
}

const selectedTechObj = computed(() => {
  const curTech = activeData.value.technician_id
  if (!curTech) return null
  const raw = String(curTech).toLowerCase().trim()
  return mergedTechList.value.find(
    t => String(t.id || '').toLowerCase().trim() === raw || String(t.name || '').toLowerCase().trim() === raw
  ) || null
})

const selectedTechName = computed(() => {
  const curTech = activeData.value.technician_id
  if (!curTech) return '-- Wybierz technika --'
  return selectedTechObj.value ? selectedTechObj.value.name : String(curTech)
})

const selectedTechColor = computed(() =>
  selectedTechObj.value ? (selectedTechObj.value.zone_color || selectedTechObj.value.color || '#94a3b8') : ''
)

const selectTech = (tech) => {
  if (isTechnician.value && !isMyTechRecord(tech)) return
  if (form.value.event_type !== 'absence' && isTechAbsent(tech.id, tech.name)) return
  form.value.technician_id = tech.id
  isTechDropdownOpen.value = false
  validationMissingTech.value = false
  validationBanner.value = ''
}

// --- INICJALIZACJA DANYCH PRZY OTWARCIU MODALA ---
watch(() => props.show, (newVal) => {
  if (newVal && props.initialData) {
    ensureReferenceData()
    qpSearchQuery.value = ''
    closePopovers()
    isHoveringPaste.value = false
    copiedFeedback.value = false
    pastedFeedback.value = false
    showSameTimeWarning.value = false
    validationBanner.value = ''
    validationMissingTech.value = false

    const isAllDayVal = props.initialData.is_all_day === true || props.initialData.all_day === 'TAK'
    const rawType = props.initialData.event_type
    const evType = ['service', 'task', 'absence'].includes(rawType)
      ? rawType
      : (props.initialData.ticket_id ? 'service' : 'task')

    let defaultSub = 'Warsztat'
    if (evType === 'service') defaultSub = 'Awaria'
    else if (evType === 'absence') defaultSub = 'L4'

    const isEditingExisting = Boolean(
      props.initialData.isEditing ||
      (props.initialData.id && (store.events || []).some(e => String(e.id) === String(props.initialData.id)))
    )

    const rawTech = String(props.initialData.technician_id || '').trim()
    const matchedTech = rawTech
      ? mergedTechList.value.find(t => t.id === rawTech || String(t.name || '').toLowerCase() === rawTech.toLowerCase())
      : null

    const startFormatted = toInputFormat(props.initialData.start_time, isAllDayVal)
    let endFormatted = toInputFormat(props.initialData.end_time, isAllDayVal)

    if (!endFormatted && startFormatted) {
      if (isAllDayVal) endFormatted = startFormatted
      else {
        const sDate = parseLocalDate(startFormatted)
        if (sDate) endFormatted = formatLocalInput(new Date(sDate.getTime() + 2 * 3600000), false)
      }
    }

    const ownTechId = isTechnician.value ? resolveOwnScheduleTechId() : ''
    const resolvedTechId = (isTechnician.value && !isEditingExisting)
      ? ownTechId
      : (matchedTech ? matchedTech.id : rawTech)
    const resolvedTechLabel = (isTechnician.value && !isEditingExisting)
      ? (myTechName.value || ownTechId)
      : (matchedTech ? matchedTech.name : rawTech)
    const maskExistingAbsence =
      Boolean(props.initialData.isEditing) &&
      evType === 'absence' &&
      !canViewTechAbsenceDetails(resolvedTechId, mergedTechList.value, resolvedTechLabel)

    form.value = {
      id: props.initialData.id || `temp_${Date.now()}`,
      ticket_id: props.initialData.ticket_id || null,
      technician_id: resolvedTechId,
      title: maskExistingAbsence ? 'Nieobecność' : (props.initialData.title || ''),
      description: maskExistingAbsence ? '' : (props.initialData.description || ''),
      event_type: evType,
      event_subtype: maskExistingAbsence ? 'Nieobecność' : (props.initialData.event_subtype || defaultSub),
      is_all_day: isAllDayVal,
      start_time: startFormatted,
      end_time: endFormatted
    }

    originalStartNormalized.value = fromInputFormat(startFormatted, isAllDayVal, false)
  } else if (!newVal) {
    isHoveringPaste.value = false
  }
})

const closeModal = () => {
  isHoveringPaste.value = false
  emit('close')
}

const buildSavePayload = (forceNewId = false) => {
  const startIso = fromInputFormat(form.value.start_time, form.value.is_all_day, false)
  const endIso = form.value.end_time
    ? fromInputFormat(form.value.end_time, form.value.is_all_day, true)
    : startIso

  return {
    ...form.value,
    id: forceNewId ? `temp_${Date.now()}_${Math.floor(Math.random() * 100)}` : form.value.id,
    title: form.value.title.trim() || (form.value.event_type === 'absence' ? form.value.event_subtype : 'Wizyta serwisowa'),
    start_time: startIso,
    end_time: endIso,
    all_day: form.value.is_all_day ? 'TAK' : 'NIE'
  }
}

// Natychmiastowe odświeżenie powiązanych wizyt w tabeli Ofert (0 ms)
const syncVisitPreviewToOffers = (payload) => {
  if (!payload.ticket_id || payload.event_type === 'absence') return
  const tKey = String(payload.ticket_id).replace(/^#/, '').toLowerCase()
  const techName = selectedTechName.value !== '-- Wybierz technika --' ? selectedTechName.value : ''
  const dateShort = String(payload.start_time || '').slice(0, 10)

  ;(offersStore.offers || []).forEach(off => {
    const tokens = String(off.ticket_ids || '').toLowerCase().split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim())
    if (tokens.includes(tKey) || String(off.offer_number || '').toLowerCase() === tKey) {
      if (!Array.isArray(off.scheduledVisits)) off.scheduledVisits = []
      const existingIdx = off.scheduledVisits.findIndex(v => String(v.id) === String(payload.id))
      const entry = { id: payload.id, date: dateShort, tech: techName, title: payload.title }
      if (existingIdx > -1) off.scheduledVisits[existingIdx] = entry
      else off.scheduledVisits.push(entry)
    }
  })
}

const isForeignTechEventLocked = computed(() => {
  if (!isEditingMode.value || !isTechnician.value) return false
  return !isMyTechRecord(activeData.value.technician_id) && !isMyTechRecord(selectedTechName.value)
})

const isForeignAbsenceEditLocked = computed(() =>
  isEditingMode.value &&
  activeData.value.event_type === 'absence' &&
  Boolean(activeData.value.technician_id) &&
  !canViewTechAbsenceDetails(activeData.value.technician_id, mergedTechList.value, selectedTechName.value)
)

const validateBeforeSave = () => {
  if (isForeignTechEventLocked.value) {
    validationBanner.value = 'Możesz edytować wyłącznie własne wydarzenia w harmonogramie.'
    return false
  }
  if (isForeignAbsenceEditLocked.value) {
    validationBanner.value = 'Tylko właściciel wpisu oraz Administrator mogą edytować szczegóły tej nieobecności.'
    return false
  }
  if (isTechnician.value && !isMyTechRecord(form.value.technician_id) && !isMyTechRecord(selectedTechName.value)) {
    validationBanner.value = 'Możesz przypisywać wydarzenia wyłącznie do własnego konta serwisanta.'
    return false
  }
  if (!form.value.technician_id) {
    validationMissingTech.value = true
    validationBanner.value = 'Wybierz technika z listy przed zapisaniem zdarzenia.'
    return false
  }
  if (!form.value.start_time) {
    validationBanner.value = 'Podaj datę i godzinę rozpoczęcia zdarzenia.'
    return false
  }
  return true
}

const handleSubmit = () => {
  if (!validateBeforeSave()) return
  const payload = buildSavePayload(false)
  syncVisitPreviewToOffers(payload)
  emit('save', payload)
}

const handleSaveAsCopy = () => {
  if (!validateBeforeSave()) return
  if (isSameTimeAsOriginal.value) {
    showSameTimeWarning.value = true
    timeSectionRef.value?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  const payload = buildSavePayload(true)
  syncVisitPreviewToOffers(payload)
  emit('save', payload)
}

const handleKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
  if (isQpDropdownOpen.value || isTechDropdownOpen.value) {
    closePopovers()
    return
  }
  closeModal()
}

const handleScheduleModalMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  if (isQpDropdownOpen.value || isTechDropdownOpen.value) {
    closePopovers()
    return
  }
  closeModal()
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleScheduleModalMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleScheduleModalMobileBack)
})
</script>

<style scoped>
.sch-input:focus {
  border-color: var(--sch-accent);
}
.schedule-custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.schedule-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.schedule-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.schedule-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--sch-accent); }
</style>