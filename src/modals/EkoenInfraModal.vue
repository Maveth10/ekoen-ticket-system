<template>
  <Teleport to="body">
    <div
      v-if="show"
      :style="accentCssVars"
      class="fixed inset-0 z-[36000] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4 md:p-6 animate-fadeIn font-sans"
      @click.self="$emit('close')"
    >
      <div
        class="w-full max-w-5xl h-[94dvh] sm:h-auto max-h-[94dvh] sm:max-h-[93vh] border rounded-t-3xl sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >

        <!-- NAGŁÓWEK MODALA + PRZEŁĄCZNIK STACJA / HUB -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <div class="flex items-center justify-between gap-3 min-w-0 w-full sm:w-auto">
            <div class="flex items-center gap-3 min-w-0">
              <div class="w-10 h-10 rounded-2xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] flex items-center justify-center font-black text-xs shrink-0">
                {{ form.unit_type === 'HUB' ? 'HUB' : 'EV' }}
              </div>
              <div class="min-w-0">
                <h3 class="text-xs sm:text-base font-black uppercase tracking-wider truncate">
                  {{ isEditing ? `Edycja: ${form.name || form.public_id || 'Obiekt Ekoen'}` : 'Nowy obiekt Ekoen' }}
                </h3>
                <p class="hidden sm:block text-[11px] font-semibold text-slate-400 truncate">
                  Stacje własne, wynajmowane, dzierżawione, układy Hub + Satelity oraz warunki umów SLA
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="$emit('close')"
              class="sm:hidden w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer hover:text-red-500"
              :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-400'"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <div class="flex items-center gap-2 w-full sm:w-auto sm:ml-auto">
            <div
              class="grid grid-cols-2 sm:flex p-1 rounded-xl border w-full sm:w-auto"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
            >
              <button
                type="button"
                @click="switchUnitType('SINGLE')"
                class="px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                :class="form.unit_type === 'SINGLE'
                  ? 'bg-[var(--acc)] text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                Pojedyncza stacja
              </button>
              <button
                type="button"
                @click="switchUnitType('HUB')"
                class="px-2.5 sm:px-3 py-1.5 rounded-lg text-[10px] sm:text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                :class="form.unit_type === 'HUB'
                  ? 'bg-[var(--acc)] text-white shadow-xs'
                  : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-900')"
              >
                HUB + Satelity ({{ satellites.length }})
              </button>
            </div>

            <button
              type="button"
              @click="$emit('close')"
              class="hidden sm:flex w-9 h-9 rounded-xl border items-center justify-center transition-colors shrink-0 cursor-pointer hover:text-red-500"
              :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-red-50'"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>

        <!-- MOBILNY PRZEŁĄCZNIK SEKCJI (< 640px — BRAK DŁUGIEGO PRZEWIJANIA) -->
        <div
          class="sm:hidden px-3.5 py-2 border-b shrink-0"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div
            class="grid p-1 rounded-xl border gap-1"
            :class="[
              isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200',
              form.unit_type === 'HUB' ? 'grid-cols-3' : 'grid-cols-2'
            ]"
          >
            <button
              type="button"
              @click="mobileInfraSection = 'BASIC'"
              class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="mobileInfraSection === 'BASIC'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              Obiekt i GPS
            </button>
            <button
              type="button"
              @click="mobileInfraSection = 'SLA'"
              class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="mobileInfraSection === 'SLA'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              Umowa i SLA
            </button>
            <button
              v-if="form.unit_type === 'HUB'"
              type="button"
              @click="mobileInfraSection = 'SATS'"
              class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="mobileInfraSection === 'SATS'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              Satelity ({{ satellites.length }})
            </button>
          </div>
        </div>

        <!-- TREŚĆ FORMULARZA -->
        <form
          id="ekoen-infra-form"
          novalidate
          @submit.prevent="handleSubmit"
          class="flex-1 overflow-y-auto modal-scrollbar p-3.5 sm:p-6 space-y-4 sm:space-y-5"
          :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
        >
          <div
            v-if="validationErrorMsg"
            class="px-3.5 py-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 text-rose-500 text-xs font-bold flex items-center justify-between gap-2"
          >
            <span>{{ validationErrorMsg }}</span>
            <button type="button" @click="validationErrorMsg = ''" class="font-black cursor-pointer">✕</button>
          </div>

          <!-- SEKCJA 1: IDENTYFIKACJA, LOKALIZACJA I PARAMETRY BAZOWE -->
          <div
            class="border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4"
            :class="[
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
              mobileInfraSection !== 'BASIC' ? 'hidden sm:block' : ''
            ]"
          >
          <div class="border-b pb-2.5 flex items-center justify-between" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <span class="text-[11px] font-black uppercase tracking-widest text-slate-400">
              1. {{ form.unit_type === 'HUB' ? 'Dane Huba / Jednostki Centralnej (Power Unit)' : 'Dane Stacji i Lokalizacja' }}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                {{ form.unit_type === 'HUB' ? 'Kod QP Huba / Szafy *' : 'Numer QP / ID Stacji *' }}
              </label>
              <input v-model="form.public_id" type="text" required placeholder="np. QP-19827 lub HUB-WAW-01" :class="inputClass" class="font-mono font-black uppercase" />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa obiektu / lokalizacji *</label>
              <input v-model="form.name" type="text" required placeholder="np. Zajezdnia MZA Ostrobramska / MOP Mogiły" :class="inputClass" class="font-extrabold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient / Kontrahent</label>
              <input v-model="form.client_name" list="eko-infra-clients-list" type="text" placeholder="np. EKOEN / MZA Warszawa" :class="inputClass" class="font-bold" />
              <datalist id="eko-infra-clients-list">
                <option v-for="c in clientSuggestions" :key="c.name" :value="c.name" />
              </datalist>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                {{ form.unit_type === 'HUB' ? 'Model jednostki centralnej' : 'Model ładowarki' }}
              </label>
              <input v-model="form.model" list="eko-infra-models-list" type="text" placeholder="np. Axon Side 360 / Axon Easy 240" :class="inputClass" class="font-bold" />
              <datalist id="eko-infra-models-list">
                <option v-for="m in chargerModelSuggestions" :key="m" :value="m" />
              </datalist>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Moc całkowita (kW) / Złącza</label>
              <div class="grid grid-cols-2 gap-2">
                <input v-model="form.power_kw" type="text" placeholder="np. 400 kW" :class="inputClass" class="font-mono font-bold" />
                <input v-model="form.connectors" type="text" placeholder="np. 2x CCS2" :class="inputClass" class="font-bold" />
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nr seryjny (S/N)</label>
              <input v-model="form.serial_number" type="text" placeholder="Opcjonalnie" :class="inputClass" class="font-mono font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Termin badania UDT</label>
              <input v-model="form.inspection_date" type="date" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miasto</label>
              <input v-model="form.city" type="text" placeholder="np. Warszawa" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ulica i numer</label>
              <div class="grid grid-cols-3 gap-2">
                <input v-model="form.street" type="text" placeholder="Ulica" :class="inputClass" class="col-span-2 font-medium" />
                <input v-model="form.street_number" type="text" placeholder="Nr" :class="inputClass" class="font-mono font-bold" />
              </div>
            </div>

            <div>
              <div class="flex items-center justify-between gap-1 mb-1">
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">Współrzędne GPS</label>
                <button
                  type="button"
                  :disabled="isGpsBusy"
                  @click="fillDeviceGps"
                  class="px-2 py-0.5 rounded-md bg-[var(--acc)] text-white text-[9px] font-black uppercase tracking-wider active:scale-95 transition-transform cursor-pointer disabled:opacity-50"
                >
                  {{ isGpsBusy ? 'GPS...' : 'Mój GPS' }}
                </button>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <input v-model="form.gps_lat" @paste="onGpsCoordsPaste" type="text" placeholder="52.2297" :class="inputClass" class="font-mono text-[11px]" />
                <input v-model="form.gps_lng" type="text" placeholder="21.0122" :class="inputClass" class="font-mono text-[11px]" />
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Opiekun / Serwisant</label>
              <select v-model="form.technician_id" :class="inputClass" class="font-extrabold cursor-pointer">
                <option value="">-- Brak opiekuna --</option>
                <option v-for="t in techOptions" :key="t.id || t.name || t" :value="t.name || t">
                  {{ t.name || t }}
                </option>
              </select>
            </div>
          </div>
        </div>

        <!-- SEKCJA 2: FORMA WŁASNOŚCI, ZALEŻNOŚCI OBIEKTOWE I WARUNKI UMOWY / SLA -->
        <div
          class="border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
            mobileInfraSection !== 'SLA' ? 'hidden sm:block' : ''
          ]"
        >
          <div class="border-b pb-2.5 flex flex-wrap items-center justify-between gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-[var(--acc)]">
                2. Własność, zależności i warunki serwisowe (SLA)
              </span>
              <p class="text-[10.5px] font-medium text-slate-400 mt-0.5">
                Określ czyja jest infrastruktura, kto pokrywa koszty napraw i jakie warunki obowiązują w umowie.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <!-- Forma własności -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Forma własności / Relacja</label>
              <select v-model="form.ownership_type" :class="inputClass" class="font-extrabold cursor-pointer">
                <option v-for="own in OWNERSHIP_OPTIONS" :key="own" :value="own">{{ own }}</option>
              </select>
            </div>

            <!-- Model kosztowy napraw -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Rozliczanie napraw i serwisu</label>
              <select v-model="form.cost_model" :class="inputClass" class="font-extrabold cursor-pointer">
                <option v-for="cm in COST_MODEL_OPTIONS" :key="cm.value" :value="cm.value">{{ cm.label }}</option>
              </select>
            </div>

            <!-- SLA -->
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Czas reakcji SLA / Operator CPO</label>
              <div class="grid grid-cols-2 gap-2">
                <select v-model="form.sla_hours" :class="inputClass" class="font-extrabold cursor-pointer">
                  <option value="">Brak SLA</option>
                  <option value="4H">SLA 4h</option>
                  <option value="8H">SLA 8h</option>
                  <option value="12H">SLA 12h</option>
                  <option value="24H">SLA 24h</option>
                  <option value="48H">SLA 48h</option>
                  <option value="72H">SLA 72h</option>
                </select>
                <input v-model="form.cpo_operator" type="text" placeholder="CPO np. Ekoen" :class="inputClass" class="font-bold" />
              </div>
            </div>

            <!-- Ważność umowy -->
            <div>
              <div class="flex items-center justify-between mb-1">
                <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">Umowa ważna do</label>
                <label class="inline-flex items-center gap-1 text-[9.5px] font-extrabold text-slate-400 cursor-pointer">
                  <input v-model="form.contract_indefinite" type="checkbox" class="accent-[var(--acc)]" />
                  <span>Bezterm.</span>
                </label>
              </div>
              <input v-model="form.contract_until" type="date" :disabled="form.contract_indefinite" :class="inputClass" class="font-bold disabled:opacity-45" />
            </div>
          </div>

          <!-- Klikalne pigułki warunków umowy + dodawanie własnych bez limitu -->
          <div class="space-y-2 pt-1">
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">
              Aktywne zasady umowy (kliknij, aby zaznaczyć lub dopisz własną):
            </label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="tag in allAvailableTags"
                :key="tag"
                type="button"
                @click="toggleContractTag(tag)"
                class="px-2.5 py-1 rounded-lg border text-[10px] font-extrabold transition-all cursor-pointer"
                :class="contractTags.includes(tag)
                  ? 'bg-[var(--acc)] border-[var(--acc)] text-white shadow-2xs'
                  : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-400 hover:text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100')"
              >
                {{ contractTags.includes(tag) ? `✓ ${tag}` : `+ ${tag}` }}
              </button>
            </div>

            <div class="flex items-center gap-2 pt-1 max-w-md">
              <input
                v-model="customTagInput"
                type="text"
                @keydown.enter.prevent="addCustomContractTag"
                placeholder="Wpisz własny warunek (np. Darmowy podjazd do 50 km)..."
                class="flex-1 h-8 px-3 rounded-xl border text-xs font-semibold outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
              />
              <button
                type="button"
                @click="addCustomContractTag"
                class="h-8 px-3 rounded-xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] text-[10px] font-black uppercase cursor-pointer"
              >
                + Dodaj warunek
              </button>
            </div>
          </div>

          <!-- Zależności właścicielskie i szczegółowe notatki umowne -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Zależności obiektowe (grunt / przyłącze OSD / operator / podlicznik)
              </label>
              <textarea
                v-model="form.dependency_note"
                rows="2"
                placeholder="np. Grunt dzierżawiony od PKP, przyłącze energetyczne na EKOEN, system bilingowy Elocity..."
                class="w-full rounded-xl border p-2.5 text-xs font-medium outline-none focus:border-[var(--acc)] resize-y"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
              ></textarea>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Szczegóły umowy serwisowej / Wyłączenia odpowiedzialności
              </label>
              <textarea
                v-model="form.service_terms"
                rows="2"
                placeholder="np. Wszystko naprawiamy na nasz koszt poza uszkodzeniami mechanicznymi wtyczek CCS i aktami wandalizmu..."
                class="w-full rounded-xl border p-2.5 text-xs font-medium outline-none focus:border-[var(--acc)] resize-y"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
              ></textarea>
            </div>
          </div>
        </div>

        <!-- SEKCJA 3: SATELITY / PUNKTY ŁADOWANIA HUBA (WIDOCZNE DLA TRYBU HUB) -->
        <div
          v-if="form.unit_type === 'HUB'"
          class="border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
            mobileInfraSection !== 'SATS' ? 'hidden sm:block' : ''
          ]"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-[var(--acc)]">
                3. Satelity i punkty ładowania w Hubie ({{ satellites.length }})
              </span>
              <p class="text-[10.5px] font-medium text-slate-400 mt-0.5">
                Każda satelita ma własny numer QP śledzony pod kątem aktywnych zgłoszeń i badań UDT.
              </p>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                @click="addBatchSatellites(4)"
                class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-700'"
              >
                + Seria 4x SAT
              </button>
              <button
                type="button"
                @click="addSatelliteRow()"
                class="h-8 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
              >
                + Dodaj satelitę
              </button>
            </div>
          </div>

          <div v-if="satellites.length === 0" class="py-8 text-center rounded-xl border border-dashed border-slate-500/30 text-xs font-semibold text-slate-400">
            Brak przypisanych satelit — kliknij <strong>+ Dodaj satelitę</strong> lub <strong>+ Seria 4x SAT</strong> powyżej.
          </div>

          <div v-else class="space-y-2.5">
            <div
              v-for="(sat, sIdx) in satellites"
              :key="sat.uid"
              class="p-3 rounded-xl border space-y-2 transition-colors"
              :class="isDark
                ? (sIdx % 2 === 0 ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-800 border-slate-700')
                : (sIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/65 border-slate-300/90')"
            >
              <div class="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
                <div class="col-span-1 sm:col-span-2">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Numer QP *</label>
                  <input v-model="sat.public_id" type="text" placeholder="np. QP-24512" :class="subInputClass" class="font-mono font-black uppercase" />
                </div>

                <div class="col-span-1 sm:col-span-3">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Stanowisko / Nazwa</label>
                  <input v-model="sat.name" type="text" :placeholder="`Satelita #${sIdx + 1}`" :class="subInputClass" class="font-bold" />
                </div>

                <div class="col-span-1 sm:col-span-3">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Model satelity</label>
                  <input v-model="sat.model" list="eko-infra-models-list" type="text" placeholder="np. SAT 400 / SAT 600" :class="subInputClass" class="font-bold" />
                </div>

                <div class="col-span-1 sm:col-span-2">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Złącza / Moc</label>
                  <input v-model="sat.connectors" type="text" placeholder="np. 1x CCS 400kW" :class="subInputClass" class="font-semibold" />
                </div>

                <div class="col-span-2 sm:col-span-2 flex items-end gap-1.5">
                  <div class="flex-1 min-w-0">
                    <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Badanie UDT</label>
                    <input v-model="sat.inspection_date" type="date" :class="subInputClass" class="font-bold" />
                  </div>
                  <button
                    type="button"
                    @click="satellites.splice(sIdx, 1)"
                    class="h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:text-red-500 hover:border-red-400"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-400'"
                    title="Usuń satelitę"
                  >✕</button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <div class="sm:col-span-4">
                  <input v-model="sat.serial_number" type="text" placeholder="Nr seryjny satelity (S/N)..." class="w-full h-8 px-3 rounded-lg border text-[11px] font-mono outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'" />
                </div>
                <div class="sm:col-span-8">
                  <input v-model="sat.notes" type="text" placeholder="Opcjonalna uwaga dla tego punktu..." class="w-full h-8 px-3 rounded-lg border text-[11px] outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'" />
                </div>
              </div>
            </div>
          </div>
        </div>

        </form>

        <!-- STOPKA MODALA -->
        <div
          class="px-4 sm:px-6 py-3.5 border-t flex items-center justify-between gap-2 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            v-if="isEditing && props.unitData?.id"
            type="button"
            @click="$emit('delete', props.unitData.id)"
            class="h-10 px-3 sm:px-4 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
            :class="isDark ? 'border-red-500/35 bg-red-500/15 text-red-300 hover:bg-red-500/25' : 'border-red-200 bg-red-50 hover:bg-red-100 text-red-600'"
            title="Usuń obiekt"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            <span class="hidden sm:inline">Usuń obiekt</span>
          </button>
          <div v-else></div>

          <div class="flex items-center gap-2 ml-auto">
            <button
              type="button"
              @click="$emit('close')"
              class="h-10 px-4 rounded-xl border text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'"
            >
              Anuluj
            </button>
            <button
              type="submit"
              form="ekoen-infra-form"
              class="h-10 px-5 sm:px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all"
              :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.30)}` }"
            >
              {{ isEditing ? 'Zapisz' : (form.unit_type === 'HUB' ? 'Dodaj Hub' : 'Dodaj stację') }}
            </button>
          </div>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useStationsStore } from '../stores/useStationsStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const OWNERSHIP_OPTIONS = [
  'WŁASNA EKOEN',
  'WYNAJEM',
  'DZIERŻAWA',
  'LEASING',
  'KLIENTA (UTRZYMANIE)',
  'WSPÓŁWŁASNOŚĆ / REV-SHARE'
]

const COST_MODEL_OPTIONS = [
  { value: 'FULL_EKOEN', label: '100% na koszt EKOEN (Full Service)' },
  { value: 'REMOTE_FREE_ONSITE_PAID', label: 'Wsparcie zdalne darmowe / Wyjazdy płatne' },
  { value: 'LABOR_FREE_PARTS_CLIENT', label: 'Robocizna w cenie / Części płatne' },
  { value: 'WARRANTY_EEP', label: 'Gwarancja producenta (EEP) + obsługa EKOEN' },
  { value: 'FULL_CLIENT', label: '100% płatne przez klienta (Powykonawczo)' },
  { value: 'CUSTOM', label: 'Indywidualne rozliczenie kontraktowe' }
]

const PRESET_CONTRACT_TAGS = [
  'Wszystko naprawiamy na nasz koszt',
  'Darmowe wsparcie zdalne',
  'Przeglądy okresowe w cenie',
  'UDT po stronie EKOEN',
  'Części zamienne w cenie ryczałtu',
  'Uszkodzenia mechaniczne płatne osobno',
  'Monitoring EOS / OCPP 24/7',
  'Gwarancja dostępności SLA ≥ 98%'
]

const props = defineProps({
  show: { type: Boolean, default: false },
  unitData: { type: Object, default: null },
  initialUnitType: { type: String, default: 'SINGLE' }
})

const emit = defineEmits(['close', 'save', 'delete'])

const stationsStore = useStationsStore()
const techniciansStore = useTechniciansStore()
const {
  isDark,
  activeAccentHex,
  accentCssVars,
  hexWithAlpha,
  ensureReferenceData,
  suggestClients,
  findClientByName,
  chargerModelSuggestions
} = useModalIntelligence()

const isEditing = computed(() => Boolean(props.unitData && props.unitData.id))

const clientSuggestions = computed(() => suggestClients('', 60))
const techOptions = computed(() =>
  techniciansStore.technicians?.length ? techniciansStore.technicians : (stationsStore.techList || [])
)

const inputClass = computed(() => [
  'w-full h-10 px-3.5 rounded-xl border text-xs outline-none focus:border-[var(--acc)] transition-colors',
  isDark.value ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'
])

const subInputClass = computed(() => [
  'w-full h-9 px-3 rounded-xl border text-xs outline-none focus:border-[var(--acc)] transition-colors',
  isDark.value ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
])

const makeEmptyForm = (uType = 'SINGLE') => ({
  unit_type: uType,
  public_id: '',
  name: '',
  client_name: 'EKOEN',
  cpo_operator: 'EKOEN',
  ownership_type: 'WŁASNA EKOEN',
  cost_model: 'FULL_EKOEN',
  sla_hours: '24H',
  contract_until: '',
  contract_indefinite: true,
  service_terms: '',
  dependency_note: '',
  city: '',
  street: '',
  street_number: '',
  region: 'POLSKA',
  country: 'Polska',
  gps_lat: '',
  gps_lng: '',
  model: uType === 'HUB' ? 'Axon Side 360' : 'Axon Easy 180',
  power_kw: '',
  connectors: '',
  serial_number: '',
  inspection_date: '',
  technician_id: ''
})

const form = ref(makeEmptyForm())
const contractTags = ref([])
const customTagInput = ref('')
const satellites = ref([])
const mobileInfraSection = ref('BASIC')
const isGpsBusy = ref(false)
const validationErrorMsg = ref('')

let satSeq = 1
const makeSatUid = () => `sat_${Date.now()}_${satSeq++}`

const allAvailableTags = computed(() => {
  const set = new Set(PRESET_CONTRACT_TAGS)
  contractTags.value.forEach(t => set.add(t))
  return Array.from(set)
})

const parseJsonSafe = (raw, fallback = []) => {
  if (Array.isArray(raw)) return raw
  if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try { return JSON.parse(raw) } catch (_) { return fallback }
  }
  return fallback
}

watch(() => props.show, (visible) => {
  if (!visible) return
  ensureReferenceData()
  mobileInfraSection.value = 'BASIC'
  validationErrorMsg.value = ''
  customTagInput.value = ''

  const u = props.unitData
  if (u) {
    const parsedSats = parseJsonSafe(u.satellites?.length ? u.satellites : u.satellites_json, [])
    const parsedTags = parseJsonSafe(u.contract_tags?.length ? u.contract_tags : u.contract_tags_json, [])

    form.value = {
      unit_type: String(u.unit_type || (parsedSats.length > 0 ? 'HUB' : 'SINGLE')).toUpperCase(),
      public_id: u.public_id || '',
      name: u.name || '',
      client_name: u.client_name || u.client_id || 'EKOEN',
      cpo_operator: u.cpo_operator || '',
      ownership_type: u.ownership_type || 'WŁASNA EKOEN',
      cost_model: u.cost_model || 'FULL_EKOEN',
      sla_hours: u.sla_hours || '',
      contract_until: String(u.contract_until || '').slice(0, 10),
      contract_indefinite: u.contract_indefinite === true || u.contract_indefinite === 'TAK' || !u.contract_until,
      service_terms: u.service_terms || '',
      dependency_note: u.dependency_note || '',
      city: u.city || '',
      street: u.street || '',
      street_number: u.street_number || '',
      region: u.region || 'POLSKA',
      country: u.country || 'Polska',
      gps_lat: u.gps_lat || '',
      gps_lng: u.gps_lng || '',
      model: u.model || '',
      power_kw: u.power_kw || '',
      connectors: u.connectors || '',
      serial_number: u.serial_number || '',
      inspection_date: String(u.inspection_date || '').slice(0, 10),
      technician_id: u.technician_id || ''
    }
    contractTags.value = [...parsedTags]
    satellites.value = parsedSats.map(s => ({
      uid: s.uid || makeSatUid(),
      public_id: s.public_id || '',
      name: s.name || '',
      model: s.model || 'SAT 400',
      connectors: s.connectors || '',
      serial_number: s.serial_number || '',
      inspection_date: String(s.inspection_date || '').slice(0, 10),
      notes: s.notes || ''
    }))
  } else {
    const startType = props.initialUnitType === 'HUB' ? 'HUB' : 'SINGLE'
    form.value = makeEmptyForm(startType)
    contractTags.value = ['Wszystko naprawiamy na nasz koszt', 'Darmowe wsparcie zdalne']
    satellites.value = startType === 'HUB'
      ? [{ uid: makeSatUid(), public_id: '', name: 'Satelita #1', model: 'SAT 400', connectors: '1x CCS2 400kW', serial_number: '', inspection_date: '', notes: '' }]
      : []
  }
})

const switchUnitType = (nextType) => {
  form.value.unit_type = nextType
  if (nextType === 'SINGLE' && mobileInfraSection.value === 'SATS') {
    mobileInfraSection.value = 'BASIC'
  }
  if (nextType === 'HUB' && satellites.value.length === 0) {
    addSatelliteRow()
  }
}

const onGpsCoordsPaste = (e) => {
  const txt = String(e.clipboardData?.getData('text') || '').trim()
  if (!txt) return
  const urlMatch = txt.match(/(?:@|[?&](?:q|query|ll|destination)=)(-?\d{1,2}\.\d{3,})[,;%2C\s]+(-?\d{1,3}\.\d{3,})/i)
  if (urlMatch) {
    e.preventDefault()
    form.value.gps_lat = Number(urlMatch[1]).toFixed(6)
    form.value.gps_lng = Number(urlMatch[2]).toFixed(6)
    return
  }
  const parts = txt.split(/[,;\s]+/).map(s => s.trim()).filter(Boolean)
  if (parts.length === 2 && !isNaN(parseFloat(parts[0])) && !isNaN(parseFloat(parts[1]))) {
    e.preventDefault()
    form.value.gps_lat = parts[0]
    form.value.gps_lng = parts[1]
  }
}

const fillDeviceGps = () => {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    validationErrorMsg.value = 'Brak dostępu do modułu GPS na tym urządzeniu.'
    return
  }
  isGpsBusy.value = true
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      form.value.gps_lat = Number(pos.coords.latitude).toFixed(6)
      form.value.gps_lng = Number(pos.coords.longitude).toFixed(6)
      isGpsBusy.value = false
    },
    () => {
      isGpsBusy.value = false
      validationErrorMsg.value = 'Nie udało się odczytać pozycji GPS — wklej pinezkę z Google Maps.'
    },
    { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
  )
}

const toggleContractTag = (tag) => {
  const idx = contractTags.value.indexOf(tag)
  if (idx > -1) contractTags.value.splice(idx, 1)
  else contractTags.value.push(tag)
}

const addCustomContractTag = () => {
  const clean = customTagInput.value.trim()
  if (!clean) return
  if (!contractTags.value.includes(clean)) {
    contractTags.value.push(clean)
  }
  customTagInput.value = ''
}

const addSatelliteRow = () => {
  const nextNr = satellites.value.length + 1
  satellites.value.push({
    uid: makeSatUid(),
    public_id: '',
    name: `Satelita #${nextNr}`,
    model: 'SAT 400',
    connectors: '1x CCS2',
    serial_number: '',
    inspection_date: '',
    notes: ''
  })
}

const addBatchSatellites = (count = 4) => {
  for (let i = 0; i < count; i++) addSatelliteRow()
}

const handleSubmit = () => {
  const cleanQp = String(form.value.public_id || '').trim().toUpperCase()
  const cleanName = String(form.value.name || '').trim()
  if (!cleanQp || !cleanName) {
    mobileInfraSection.value = 'BASIC'
    validationErrorMsg.value = 'Uzupełnij kod QP oraz nazwę obiektu w sekcji 1.'
    return
  }
  validationErrorMsg.value = ''

  const matchedClient = findClientByName(form.value.client_name)
  const cleanSats = form.value.unit_type === 'HUB'
    ? satellites.value
        .filter(s => String(s.public_id || '').trim() || String(s.name || '').trim())
        .map((s, idx) => ({
          uid: s.uid || makeSatUid(),
          public_id: String(s.public_id || '').trim().toUpperCase() || `${cleanQp}-SAT${idx + 1}`,
          name: String(s.name || '').trim() || `Satelita #${idx + 1}`,
          model: String(s.model || 'SAT 400').trim(),
          connectors: String(s.connectors || '').trim(),
          serial_number: String(s.serial_number || '').trim(),
          inspection_date: s.inspection_date || '',
          notes: String(s.notes || '').trim()
        }))
    : []

  const payload = {
    ...(props.unitData ? JSON.parse(JSON.stringify(props.unitData)) : {}),
    ...form.value,
    public_id: cleanQp,
    name: cleanName,
    client_id: matchedClient?.id || form.value.client_name || 'EKOEN',
    client_name: matchedClient?.name || form.value.client_name || 'EKOEN',
    contract_until: form.value.contract_indefinite ? '' : form.value.contract_until,
    contract_indefinite: form.value.contract_indefinite ? 'TAK' : 'NIE',
    contract_tags: [...contractTags.value],
    contract_tags_json: JSON.stringify(contractTags.value),
    satellites: cleanSats,
    satellites_json: JSON.stringify(cleanSats)
  }

  emit('save', payload)
}

const handleInfraMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  emit('close')
}

onMounted(() => window.addEventListener('ekoen:mobile-back', handleInfraMobileBack))
onUnmounted(() => window.removeEventListener('ekoen:mobile-back', handleInfraMobileBack))
</script>

<style scoped>
.modal-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.modal-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>