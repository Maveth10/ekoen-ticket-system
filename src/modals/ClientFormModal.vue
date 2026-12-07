<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[36000] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
      @click.self="$emit('close')"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border flex flex-col max-h-[93dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="showNameSuggestions = false"
      >
        <!-- Nagłówek w ujednoliconym stylu Ekoen -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex justify-between items-center gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
              :style="{
                backgroundColor: `${activeAccentHex}18`,
                borderColor: `${activeAccentHex}35`,
                color: activeAccentHex
              }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M19 21V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v16"/><path d="M3 21h18"/><path d="M9 7h1"/><path d="M9 11h1"/><path d="M14 7h1"/><path d="M14 11h1"/><path d="M10 21v-4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v4"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ form.id ? 'Edycja Kontrahenta CRM' : 'Nowy Kontrahent w Bazie CRM' }}
              </h3>
              <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                <template v-if="linkedStationsCount > 0">
                  Powiązane stacje w sieci: <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ linkedStationsCount }} QP</span>
                </template>
                <template v-else>Dane widoczne natychmiast w Ofertach, Mapie i Stacjach</template>
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="$emit('close')"
            class="w-9 h-9 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- Formularz -->
        <form
          @submit.prevent="submit"
          class="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto client-custom-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- Przełącznik typu klienta: Firma B2B vs Osoba prywatna -->
          <div
            class="grid grid-cols-2 p-1 rounded-2xl border gap-1"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="form.client_type = 'COMPANY'"
              class="py-2 px-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="form.client_type !== 'PRIVATE'
                ? 'text-white shadow-xs'
                : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              :style="form.client_type !== 'PRIVATE' ? { backgroundColor: activeAccentHex } : {}"
            >
              Firma / Instytucja
            </button>
            <button
              type="button"
              @click="form.client_type = 'PRIVATE'"
              class="py-2 px-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer"
              :class="form.client_type === 'PRIVATE'
                ? 'text-white shadow-xs'
                : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              :style="form.client_type === 'PRIVATE' ? { backgroundColor: activeAccentHex } : {}"
            >
              Osoba prywatna
            </button>
          </div>

          <!-- Nazwa klienta + inteligentne podpowiedzi ze stacji i ofert -->
          <div class="relative" @click.stop>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                {{ form.client_type === 'PRIVATE' ? 'IMIĘ I NAZWISKO KLIENTA *' : 'NAZWA FIRMY / OPERATORA *' }}
              </label>
              <span
                v-if="autoFilledHint"
                class="text-[10px] font-black px-2 py-0.5 rounded-full"
                :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }"
              >
                ✓ Podpowiedziano dane
              </span>
            </div>

            <input
              ref="nameInput"
              v-model="form.name"
              @focus="showNameSuggestions = true"
              @input="onNameInput"
              type="text"
              required
              class="cfm-input w-full border rounded-xl px-4 py-2.5 text-sm font-extrabold focus:outline-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              :placeholder="form.client_type === 'PRIVATE' ? 'Np. Jan Nowak' : 'Np. EKOEN Sp. z o.o., ORLEN S.A., Miejskie Zakłady Komunikacyjne...'"
            />

            <!-- Ostrzeżenie, gdy wpisano nazwę lub NIP istniejącego klienta przy dodawaniu nowego -->
            <div
              v-if="(existingDuplicateClient || duplicateNipClient) && !form.id"
              class="mt-2 p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
              :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'"
            >
              <span class="font-bold truncate">
                W bazie istnieje już: „{{ (duplicateNipClient || existingDuplicateClient).name }}”
              </span>
              <button
                type="button"
                @click="applyClientSuggestion(duplicateNipClient || existingDuplicateClient)"
                class="px-2.5 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer shrink-0"
              >
                Wczytaj do edycji
              </button>
            </div>

            <!-- Dropdown podpowiedzi operatorów wykrytych na stacjach / ofertach -->
            <div
              v-if="showNameSuggestions && nameSuggestions.length > 0 && !form.id"
              class="absolute left-0 right-0 top-full mt-1.5 rounded-2xl border shadow-2xl z-40 max-h-52 overflow-y-auto client-custom-scrollbar divide-y"
              :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
            >
              <div class="px-3.5 py-1.5 text-[9.5px] font-black uppercase tracking-widest text-slate-400">
                Wykryci operatorzy ze stacji i ofert
              </div>
              <button
                v-for="cand in nameSuggestions"
                :key="cand.name"
                type="button"
                @mousedown.prevent="applyClientSuggestion(cand)"
                class="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
              >
                <div class="min-w-0">
                  <div class="text-xs font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ cand.name }}
                  </div>
                  <div v-if="cand.contactSummary || cand.nip" class="text-[10px] font-semibold text-slate-400 truncate">
                    {{ [cand.nip ? `NIP: ${cand.nip}` : '', cand.contactSummary].filter(Boolean).join(' • ') }}
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span v-if="cand.stationsCount > 0" class="px-2 py-0.5 rounded-md text-[9.5px] font-mono font-black" :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }">
                    {{ cand.stationsCount }} QP
                  </span>
                  <span
                    class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border"
                    :class="cand.inCrm
                      ? (isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200')
                      : 'bg-sky-500/15 text-sky-600 border-sky-400/30'"
                  >
                    {{ cand.inCrm ? 'W CRM' : 'Ze stacji' }}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <!-- Nazwa własna (skrócona / handlowa / wewnętrzna nazwa obiektu) -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                NAZWA WŁASNA (SKRÓCONA / HANDLOWA / WEWNĘTRZNA)
              </label>
              <span class="text-[9.5px] font-semibold text-slate-400">Widoczna na liście i w wyszukiwarce</span>
            </div>
            <input
              v-model="form.custom_name"
              type="text"
              class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-extrabold focus:outline-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              placeholder="Np. Orlen Charge, MPK Zajezdnia Franowo, Hub Ekoen..."
            />
          </div>

          <!-- Dedykowana rubryka NIP + Miasto + Ulica / Adres rozliczeniowy -->
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3.5 sm:gap-4">
            <div class="sm:col-span-4">
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                  NIP / VAT UE
                </label>
                <span
                  v-if="nipDigitsCount > 0"
                  class="text-[9.5px] font-mono font-black"
                  :class="nipDigitsCount === 10 ? 'text-emerald-500' : 'text-slate-400'"
                >
                  {{ nipDigitsCount === 10 ? '✓ 10 cyfr' : `${nipDigitsCount} cyfr` }}
                </span>
              </div>
              <input
                v-model="form.nip"
                @blur="normalizeNipOnBlur"
                type="text"
                inputmode="text"
                maxlength="20"
                class="cfm-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono font-black uppercase focus:outline-none transition-colors"
                :class="[
                  isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800',
                  duplicateNipClient && String(duplicateNipClient.id) !== String(form.id) ? '!border-amber-500' : ''
                ]"
                :placeholder="form.client_type === 'PRIVATE' ? 'Opcjonalnie' : 'Np. 9731077223'"
              />
            </div>

            <div class="sm:col-span-3">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">MIASTO</label>
              <input
                v-model="form.city"
                type="text"
                class="cfm-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
                placeholder="Np. Warszawa"
              />
            </div>

            <div class="sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">ADRES ROZLICZENIOWY (ULICA, KOD)</label>
              <input
                v-model="form.address"
                type="text"
                class="cfm-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
                placeholder="Np. ul. Żelazna 51/53, 00-841"
              />
            </div>
          </div>

          <!-- Kontakt i Telefon -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">OSOBA KONTAKTOWA</label>
              <input
                v-model="form.contact_person"
                type="text"
                class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
                placeholder="Jan Kowalski"
              />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">TELEFON</label>
              <input
                v-model="form.phone"
                type="tel"
                inputmode="tel"
                class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-bold font-mono focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
                placeholder="+48 600 000 000"
              />
            </div>
          </div>

          <!-- WARUNKI UMOWY (OPERATOR / DZIERŻAWA / OFERTA / UMOWA SLA) ORAZ OKRES TRWANIA -->
          <div
            class="p-4 rounded-2xl border space-y-3.5"
            :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-between gap-2 flex-wrap border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <span class="text-[10.5px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
                Warunki współpracy i okres trwania umowy
              </span>
              <span
                v-if="liveContractStatus.hasPeriod"
                class="px-2.5 py-0.5 rounded-full border text-[9.5px] font-mono font-black"
                :class="liveContractStatus.state === 'EXPIRED'
                  ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                  : (liveContractStatus.state === 'EXPIRING_SOON'
                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                    : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500')"
              >
                {{ liveContractStatus.shortLabel }}
              </span>
            </div>

            <!-- Wybór warunków umowy (można zaznaczyć jeden lub połączyć np. Dzierżawa + Umowa SLA) -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                Model / Warunki umowy (kliknij, aby zaznaczyć)
              </label>
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  v-for="opt in CLIENT_CONTRACT_TERMS_OPTIONS"
                  :key="opt.id"
                  type="button"
                  @click="toggleContractTerm(opt.id)"
                  class="h-9 px-3 rounded-xl border text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  :class="form.contract_terms.includes(opt.id)
                    ? 'text-white border-transparent shadow-xs'
                    : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-slate-500' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100')"
                  :style="form.contract_terms.includes(opt.id) ? { backgroundColor: activeAccentHex } : {}"
                >
                  <span v-if="form.contract_terms.includes(opt.id)">✓</span>
                  <span>{{ opt.label }}</span>
                </button>
              </div>
            </div>

            <!-- Okres obowiązywania: Od - Do / Bezterminowa + szybkie presety miesięcy -->
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Okres trwania umowy
                </label>

                <div class="flex items-center gap-1.5 flex-wrap">
                  <button
                    v-for="mAdd in [12, 24, 36, 60]"
                    :key="mAdd"
                    type="button"
                    @click="applyContractMonthsPreset(mAdd)"
                    class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-black transition-colors cursor-pointer"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-[var(--cfm-accent)]' : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-[var(--cfm-accent)]'"
                    :title="`Ustaw czas trwania na ${mAdd} miesięcy od daty rozpoczęcia`"
                  >
                    +{{ mAdd }}m
                  </button>

                  <button
                    type="button"
                    @click="toggleIndefiniteContract"
                    class="px-2.5 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                    :class="form.contract_indefinite
                      ? 'text-white border-transparent'
                      : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600')"
                    :style="form.contract_indefinite ? { backgroundColor: activeAccentHex } : {}"
                  >
                    {{ form.contract_indefinite ? '✓ Bezterminowa' : 'Bezterminowa' }}
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <span class="block text-[9.5px] font-bold uppercase text-slate-400 mb-1">Obowiązuje od</span>
                  <input
                    v-model="form.contract_from"
                    type="date"
                    class="cfm-input w-full h-10 px-3.5 rounded-xl border text-xs font-mono font-bold focus:outline-none transition-colors"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <div>
                  <div class="flex items-center justify-between mb-1">
                    <span class="block text-[9.5px] font-bold uppercase text-slate-400">Obowiązuje do</span>
                    <button
                      v-if="form.contract_from || form.contract_until || form.contract_indefinite"
                      type="button"
                      @click="clearContractDates"
                      class="text-[9.5px] font-bold text-rose-500 hover:underline cursor-pointer"
                    >
                      Wyczyść okres
                    </button>
                  </div>
                  <div
                    v-if="form.contract_indefinite"
                    class="w-full h-10 px-3.5 rounded-xl border flex items-center text-xs font-black uppercase tracking-wider"
                    :class="isDark ? 'bg-teal-500/10 border-teal-500/35 text-teal-300' : 'bg-teal-50 border-teal-200 text-teal-800'"
                  >
                    Umowa na czas nieokreślony
                  </div>
                  <input
                    v-else
                    v-model="form.contract_until"
                    type="date"
                    class="cfm-input w-full h-10 px-3.5 rounded-xl border text-xs font-mono font-bold focus:outline-none transition-colors"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- E-mail i SLA z szybkimi pigułkami -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">E-MAIL</label>
              <input
                v-model="form.email"
                type="email"
                inputmode="email"
                class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
                placeholder="serwis@firma.pl"
              />
            </div>
            <div>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">SLA (CZAS REAKCJI)</label>
                <div class="flex items-center gap-1">
                  <button
                    v-for="slaOpt in ['12H', '24H', '48H', '72H']"
                    :key="slaOpt"
                    type="button"
                    @click="form.sla_hours = slaOpt"
                    class="px-1.5 py-0.5 rounded text-[9px] font-mono font-black border transition-colors cursor-pointer"
                    :class="String(form.sla_hours).toUpperCase() === slaOpt
                      ? 'text-white border-transparent'
                      : (isDark ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400')"
                    :style="String(form.sla_hours).toUpperCase() === slaOpt ? { backgroundColor: activeAccentHex } : {}"
                  >
                    {{ slaOpt }}
                  </button>
                </div>
              </div>
              <input
                v-model="form.sla_hours"
                type="text"
                class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-black font-mono focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                placeholder="Np. 48H"
              />
            </div>
          </div>

          <!-- MRR i Kolor znacznika -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">ABONAMENT SERWISOWY (MRR PLN)</label>
              <input
                v-model.number="form.mrr"
                type="number"
                inputmode="decimal"
                step="any"
                min="0"
                class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-black font-mono focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                placeholder="0"
              />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">KOLOR ZNACZNIKA KLIENTA</label>
              <div
                class="flex items-center justify-between gap-2 border rounded-xl px-2.5 h-[40px]"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <div class="flex items-center gap-2">
                  <input
                    v-model="form.color_hex"
                    type="color"
                    class="w-7 h-7 rounded-lg border-none bg-transparent cursor-pointer p-0 shrink-0"
                  />
                  <span class="text-xs font-mono font-black uppercase" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ form.color_hex }}
                  </span>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    v-for="sw in ['#58b347', '#0284c7', '#2563eb', '#7c3aed', '#d97706', '#e11d48']"
                    :key="sw"
                    type="button"
                    @click="form.color_hex = sw"
                    class="w-4 h-4 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                    :style="{ backgroundColor: sw }"
                  ></button>
                </div>
              </div>
            </div>
          </div>

          <!-- Notatki -->
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">NOTATKI HANDLOWE / WARUNKI UMOWY</label>
            <textarea
              v-model="form.notes"
              rows="3"
              class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none transition-colors resize-none client-custom-scrollbar"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
              placeholder="Warunki umowy, indywidualne ustalenia fakturowania, zasady wejścia na obiekty..."
            ></textarea>
          </div>
        </form>

        <!-- Stopka -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-t shrink-0 flex justify-end gap-2.5 sm:gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            @click="$emit('close')"
            type="button"
            class="px-4 sm:px-6 py-2.5 border font-extrabold rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            Anuluj
          </button>
          <button
            @click="submit"
            type="button"
            :disabled="!form.name.trim()"
            class="flex-1 sm:flex-initial px-5 sm:px-7 py-2.5 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-45 hover:brightness-95"
            :style="{ backgroundColor: activeAccentHex }"
          >
            {{ form.id ? 'Zapisz zmiany' : 'Dodaj klienta' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import {
  useClientsStore,
  cleanNipString,
  extractLegacyNipFromNotes,
  CLIENT_CONTRACT_TERMS_OPTIONS,
  parseClientContractTerms,
  serializeClientContractTerms,
  normalizeClientDateIso,
  evaluateClientContractStatus
} from '../stores/useClientsStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const props = defineProps({
  show: Boolean,
  clientData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save'])

const clientsStore = useClientsStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const {
  ensureReferenceData,
  suggestClients,
  findClientByName,
  broadcastClientUpdate
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--cfm-accent': activeAccentHex.value }))

const nameInput = ref(null)
const showNameSuggestions = ref(false)
const autoFilledHint = ref(false)

const detectPrivateFlag = (obj) => {
  const rawType = String(obj?.client_type || obj?.type || obj?.category || '').toLowerCase()
  if (obj?.is_private === true || String(obj?.is_private || '').toUpperCase() === 'TAK') return true
  return rawType.includes('prywat') || rawType.includes('private') || rawType.includes('osoba') || rawType.includes('indywidual')
}

const defaultForm = () => ({
  id: '',
  client_type: 'COMPANY',
  name: '',
  custom_name: '',
  nip: '',
  city: '',
  address: '',
  contact_person: '',
  phone: '',
  email: '',
  contract_terms: [],
  contract_from: '',
  contract_until: '',
  contract_indefinite: false,
  sla_hours: '48H',
  mrr: 0,
  color_hex: activeAccentHex.value,
  notes: ''
})

const form = ref(defaultForm())

const toggleContractTerm = (termId) => {
  const cur = [...(form.value.contract_terms || [])]
  const idx = cur.indexOf(termId)
  if (idx > -1) cur.splice(idx, 1)
  else cur.push(termId)
  form.value.contract_terms = cur
}

const toggleIndefiniteContract = () => {
  form.value.contract_indefinite = !form.value.contract_indefinite
  if (form.value.contract_indefinite) {
    form.value.contract_until = ''
  }
}

const applyContractMonthsPreset = (monthsToAdd) => {
  form.value.contract_indefinite = false
  const baseIso = normalizeClientDateIso(form.value.contract_from) || new Date().toISOString().slice(0, 10)
  form.value.contract_from = baseIso
  const [y, m, d] = baseIso.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1 + Number(monthsToAdd), d || 1)
  dt.setDate(dt.getDate() - 1)
  const ey = dt.getFullYear()
  const em = String(dt.getMonth() + 1).padStart(2, '0')
  const ed = String(dt.getDate()).padStart(2, '0')
  form.value.contract_until = `${ey}-${em}-${ed}`
}

const clearContractDates = () => {
  form.value.contract_from = ''
  form.value.contract_until = ''
  form.value.contract_indefinite = false
}

const liveContractStatus = computed(() =>
  evaluateClientContractStatus({
    contract_from: form.value.contract_from,
    contract_until: form.value.contract_until,
    contract_indefinite: form.value.contract_indefinite ? 'TAK' : 'NIE'
  })
)

const nipDigitsOnly = (val) => String(val || '').replace(/\D+/g, '')
const nipDigitsCount = computed(() => nipDigitsOnly(form.value.nip).length)

const normalizeNipOnBlur = () => {
  form.value.nip = cleanNipString(form.value.nip)
}

const existingDuplicateClient = computed(() => {
  const hit = findClientByName(form.value.name)
  return (hit && hit.inCrm) ? hit : null
})

const duplicateNipClient = computed(() => {
  const digits = nipDigitsOnly(form.value.nip)
  if (digits.length < 10) return null
  return (clientsStore.clients || []).find(c => {
    if (!c) return false
    if (form.value.id && String(c.id) === String(form.value.id)) return false
    return nipDigitsOnly(c.nip) === digits
  }) || null
})

const linkedStationsCount = computed(() => {
  const hit = findClientByName(form.value.name)
  return hit?.stationsCount || 0
})

const nameSuggestions = computed(() => {
  const q = form.value.name.trim()
  const list = suggestClients(q, 10)
  return [...list].sort((a, b) => Number(a.inCrm) - Number(b.inCrm) || (b.stationsCount - a.stationsCount))
})

const stripExtractedNipFromNotes = (notesStr, extractedNip) => {
  if (!notesStr || !extractedNip) return String(notesStr || '')
  return String(notesStr)
    .replace(/(?:^|[\s,;•|])NIP\s*:?\s*(?:[A-Z]{2}\s*)?(?:\d[\s-]*){10}(?=$|[\s,;•|])/gi, ' ')
    .replace(/^\s*[•|,-]\s*|\s*[•|,-]\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

const onNameInput = () => {
  showNameSuggestions.value = true
  autoFilledHint.value = false
  const hit = findClientByName(form.value.name)
  if (hit && !hit.inCrm) {
    if (!form.value.nip && hit.nip) { form.value.nip = cleanNipString(hit.nip); autoFilledHint.value = true }
    if (!form.value.address && hit.address) { form.value.address = hit.address; autoFilledHint.value = true }
    if (!form.value.contact_person && hit.contact_person) { form.value.contact_person = hit.contact_person; autoFilledHint.value = true }
    if (!form.value.email && hit.email) { form.value.email = hit.email; autoFilledHint.value = true }
    if (!form.value.phone && hit.phone) { form.value.phone = hit.phone; autoFilledHint.value = true }
  }
}

const applyClientSuggestion = (cand) => {
  showNameSuggestions.value = false
  const resolvedNip = cleanNipString(cand.nip) || extractLegacyNipFromNotes(cand.notes)
  const isIndef = cand.contract_indefinite === true || String(cand.contract_indefinite || '').toUpperCase() === 'TAK'
  form.value = {
    id: cand.inCrm ? (cand.id || '') : '',
    client_type: detectPrivateFlag(cand) ? 'PRIVATE' : 'COMPANY',
    name: cand.name || '',
    custom_name: cand.custom_name || '',
    nip: resolvedNip,
    city: cand.city || '',
    address: cand.address || '',
    contact_person: cand.contact_person || '',
    phone: cand.phone || '',
    email: cand.email || '',
    contract_terms: parseClientContractTerms(cand.contract_terms),
    contract_from: normalizeClientDateIso(cand.contract_from),
    contract_until: isIndef ? '' : normalizeClientDateIso(cand.contract_until),
    contract_indefinite: isIndef,
    sla_hours: cand.sla_hours || '48H',
    mrr: Number(cand.mrr) || 0,
    color_hex: cand.color_hex || cand.color || activeAccentHex.value,
    notes: stripExtractedNipFromNotes(cand.notes, resolvedNip)
  }
  autoFilledHint.value = true
}

watch(() => props.show, (isOpen) => {
  if (!isOpen) return
  ensureReferenceData()
  showNameSuggestions.value = false
  autoFilledHint.value = false

  if (props.clientData) {
    const d = props.clientData
    const legacyNip = extractLegacyNipFromNotes(d.notes)
    const resolvedNip = cleanNipString(d.nip ?? d.tax_id ?? d.vat_id) || legacyNip
    const isIndef = d.contract_indefinite === true || String(d.contract_indefinite || '').toUpperCase() === 'TAK'

    form.value = {
      id: d.id || '',
      client_type: detectPrivateFlag(d) ? 'PRIVATE' : 'COMPANY',
      name: d.name || '',
      custom_name: d.custom_name || '',
      nip: resolvedNip,
      city: d.city || '',
      address: d.address || '',
      contact_person: d.contact_person || d.contactPerson || '',
      phone: d.phone || '',
      email: d.email || '',
      contract_terms: parseClientContractTerms(d.contract_terms),
      contract_from: normalizeClientDateIso(d.contract_from),
      contract_until: isIndef ? '' : normalizeClientDateIso(d.contract_until),
      contract_indefinite: isIndef,
      sla_hours: d.sla_hours || d.sla || '48H',
      mrr: Number(d.mrr) || 0,
      color_hex: d.color_hex || d.color || activeAccentHex.value,
      notes: (!d.nip && legacyNip) ? stripExtractedNipFromNotes(d.notes, legacyNip) : (d.notes || '')
    }
  } else {
    form.value = defaultForm()
  }

  nextTick(() => nameInput.value?.focus())
})

const submit = () => {
  const cleanName = form.value.name.trim()
  if (!cleanName) return

  const cleanNip = cleanNipString(form.value.nip)
  const isIndef = Boolean(form.value.contract_indefinite)
  const payload = {
    ...(props.clientData ? JSON.parse(JSON.stringify(props.clientData)) : {}),
    ...form.value,
    name: cleanName,
    custom_name: String(form.value.custom_name || '').trim(),
    nip: cleanNip,
    city: form.value.city.trim(),
    address: form.value.address.trim(),
    contract_terms: serializeClientContractTerms(form.value.contract_terms),
    contract_from: normalizeClientDateIso(form.value.contract_from),
    contract_until: isIndef ? '' : normalizeClientDateIso(form.value.contract_until),
    contract_indefinite: isIndef ? 'TAK' : 'NIE',
    is_private: form.value.client_type === 'PRIVATE' ? 'TAK' : 'NIE',
    color: form.value.color_hex,
    color_hex: form.value.color_hex
  }

  broadcastClientUpdate(payload)
  emit('save', payload)
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}

const handleMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleMobileBack)
})
</script>

<style scoped>
.cfm-input:focus {
  border-color: var(--cfm-accent);
}
.client-custom-scrollbar::-webkit-scrollbar { width: 5px; }
.client-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.client-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>