<template>
  <div :style="accentCssVars" class="w-full min-w-0 flex flex-col gap-3 relative z-10 pb-8">

    <!-- ========================================================================= -->
    <!-- ZAKŁADKA 2: INFRASTRUKTURA EKOEN (POJEDYNCZE STACJE ORAZ HUBY + SATELITY) -->
    <!-- ========================================================================= -->
    <template v-if="store.activeModule === 'ekoen'">
      <div
        v-if="ekoenGroups.length === 0"
        class="station-card p-10 sm:p-14 rounded-2xl border text-center flex flex-col items-center justify-center gap-3 shadow-sm"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        <div class="w-14 h-14 rounded-2xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] flex items-center justify-center">
          <svg class="w-7 h-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="3"/><circle cx="19" cy="5" r="2"/><circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><circle cx="5" cy="19" r="2"/><line x1="14.2" y1="9.8" x2="17.5" y2="6.5"/><line x1="9.8" y1="9.8" x2="6.5" y2="6.5"/><line x1="14.2" y1="14.2" x2="17.5" y2="17.5"/><line x1="9.8" y1="14.2" x2="6.5" y2="17.5"/></svg>
        </div>
        <h3 class="text-sm sm:text-base font-black uppercase tracking-wider" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
          Brak obiektów infrastruktury Ekoen spełniających kryteria
        </h3>
        <p class="text-xs font-medium text-slate-400 max-w-lg leading-relaxed">
          Dodaj pojedynczą stację ładowania lub rozbudowany układ <strong>HUB + Satelity</strong> wraz z formą własności (własna, wynajem, dzierżawa) oraz zasadami rozliczeń serwisowych.
        </p>
        <button
          v-if="canManage"
          type="button"
          @click="$emit('open-edit', null)"
          class="mt-1 px-5 py-2.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all"
        >
          + Dodaj pierwszy Hub / Stację Ekoen
        </button>
      </div>

      <!-- KARTY AKORDEONOWE HUBÓW I STACJI EKOEN -->
      <div
        v-for="(grp, gIdx) in ekoenGroups"
        :key="grp.id"
        class="station-card group w-full flex flex-col rounded-2xl border transition-colors duration-200 shadow-sm"
        :class="[
          getHubAccordionClass(grp, gIdx),
          mutedIds.has(grp.id) ? 'opacity-50' : ''
        ]"
      >
        <!-- NAGŁÓWEK AKORDEONU -->
        <div
          @click="store.toggleHubExpanded(grp.id)"
          class="flex items-center justify-between p-3.5 sm:p-4 cursor-pointer select-none gap-3 sm:gap-4 flex-wrap lg:flex-nowrap transition-colors"
          :class="store.expandedHubIds.includes(grp.id)
            ? (isDark ? 'rounded-t-2xl border-b border-slate-800 bg-[var(--acc-soft)]' : 'rounded-t-2xl border-b border-slate-200 bg-[var(--acc-soft)]')
            : 'rounded-2xl hover:bg-[var(--acc-soft)]'"
        >
          <!-- Lewa sekcja: Zaznaczenie + Ikona HUB/EV + Nazwa i QP + Własność -->
          <div class="flex items-center gap-3 min-w-[230px] flex-1">
            <div class="flex items-center pl-0.5" @click.stop>
              <div
                @click.stop="$emit('toggle-select', grp.id)"
                class="w-1.5 h-6 rounded-full cursor-pointer transition-all shrink-0"
                :class="selectedIds.includes(grp.id)
                  ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                  : (isDark ? 'bg-slate-700 group-hover:bg-slate-500' : 'bg-slate-300 group-hover:bg-slate-400')"
              ></div>
            </div>

            <div
              class="w-11 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 font-black border leading-none"
              :class="grp.isHub
                ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
                : (isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700')"
            >
              <span class="text-[10.5px]">{{ grp.isHub ? 'HUB' : 'EV' }}</span>
              <span v-if="grp.isHub" class="text-[8.5px] font-mono opacity-80 mt-0.5">{{ grp.satellites.length }} sat</span>
            </div>

            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <span
                  @click.stop="$emit('open-analytics', getShortId(grp.public_id))"
                  class="font-mono font-black text-xs px-2 py-0.5 rounded-md border cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'"
                  title="Otwórz analitykę tego numeru QP"
                >
                  {{ getShortId(grp.public_id) }}
                </span>

                <h3 class="text-sm font-black uppercase tracking-tight truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ grp.name || getShortId(grp.public_id) }}
                </h3>

                <!-- Forma własności -->
                <span class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider border shrink-0" :class="getOwnershipBadgeClass(grp.ownership_type)">
                  {{ grp.ownership_type || 'WŁASNA EKOEN' }}
                </span>
              </div>

              <div class="flex items-center gap-2 flex-wrap text-[11px] font-semibold text-slate-400 mt-1">
                <span class="font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ grp.client_name || getClientName(grp.client_id) }}</span>
                <span v-if="grp.cpo_operator">• CPO: <strong class="text-[var(--acc)]">{{ grp.cpo_operator }}</strong></span>
                <span>• {{ getLocationString(grp) }}</span>
                <span v-if="!grp.gps_lat || !grp.gps_lng" class="text-amber-500 font-black text-[10px]">(Brak GPS)</span>
              </div>
            </div>
          </div>

          <!-- Środkowa sekcja: Model kosztowy napraw + SLA + Ważność umowy + Opiekun -->
          <div class="hidden md:flex flex-col items-start justify-center gap-1.5 flex-1 min-w-[240px]" @click.stop>
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-2.5 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border" :class="getCostModelMeta(grp.cost_model).cls">
                {{ getCostModelMeta(grp.cost_model).shortLabel }}
              </span>

              <span
                v-if="grp.sla_hours"
                class="px-2 py-0.5 rounded-md text-[9.5px] font-mono font-black uppercase border"
                :class="isDark ? 'bg-indigo-500/15 border-indigo-500/35 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-700'"
              >
                SLA {{ grp.sla_hours }}
              </span>

              <span
                v-if="grp.contract_indefinite !== 'TAK' && grp.contract_until && getContractMeta(grp.contract_until).alert"
                class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase border"
                :class="getContractMeta(grp.contract_until).cls"
              >
                {{ getContractMeta(grp.contract_until).label }}
              </span>
            </div>

            <div class="flex items-center gap-2 flex-wrap">
              <span
                v-if="grp.technician_id"
                class="border px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                :style="getSingleTechStyle(grp.technician_id)"
              >
                {{ grp.technician_id }}
              </span>
              <span v-if="grp.model" class="text-[10.5px] font-bold text-slate-400">
                {{ grp.model }}{{ grp.power_kw ? ` (${grp.power_kw})` : '' }}
              </span>
            </div>
          </div>

          <!-- Prawa sekcja: Licznik awarii + Akcje + Strzałka rozwinięcia -->
          <div class="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0" @click.stop>
            <span
              v-if="getUnitTickets(grp).length > 0"
              class="px-2.5 py-1 rounded-xl border text-[10px] font-black uppercase tracking-wider"
              :class="isDark ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-red-50 border-red-200 text-red-600'"
            >
              Awarie: {{ getUnitTickets(grp).length }}
            </span>

            <a
              v-if="getExternalNavUrl(grp)"
              :href="getExternalNavUrl(grp)"
              target="_blank"
              rel="noopener noreferrer"
              class="hidden sm:flex w-8 h-8 rounded-xl border items-center justify-center transition-colors hover:text-emerald-500"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
              title="Nawiguj GPS (Google Maps)"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
            </a>

            <button
              type="button"
              @click="jumpToMap(grp)"
              class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer hover:text-sky-500"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
              title="Skocz do lokalizacji na Mapie"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            </button>

            <button
              v-if="canManage"
              type="button"
              @click="$emit('open-edit', grp.id)"
              class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer hover:text-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
              title="Edytuj obiekt, satelity i warunki umowy"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
            </button>

            <div
              @click="store.toggleHubExpanded(grp.id)"
              class="w-8 h-8 rounded-full border flex items-center justify-center transition-transform duration-200 cursor-pointer"
              :class="store.expandedHubIds.includes(grp.id)
                ? 'rotate-180 border-[var(--acc)] text-[var(--acc)] bg-[var(--acc-soft)]'
                : (isDark ? 'border-slate-700 text-slate-400 bg-slate-800' : 'border-slate-200 text-slate-400 bg-white')"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
            </div>
          </div>

          <!-- Mobilny pasek SLA, opiekuna i szybkiej akcji pod kciuk (< 768px) -->
          <div
            class="md:hidden w-full pt-2.5 mt-0.5 border-t flex items-center justify-between gap-2 flex-wrap"
            :class="isDark ? 'border-slate-800' : 'border-slate-200/80'"
            @click.stop
          >
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase border" :class="getCostModelMeta(grp.cost_model).cls">
                {{ getCostModelMeta(grp.cost_model).shortLabel }}
              </span>
              <span
                v-if="grp.sla_hours"
                class="px-2 py-0.5 rounded-md text-[9px] font-mono font-black uppercase border"
                :class="isDark ? 'bg-indigo-500/15 border-indigo-500/35 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-700'"
              >
                SLA {{ grp.sla_hours }}
              </span>
              <span
                v-if="grp.technician_id"
                class="border px-2 py-0.5 rounded-md text-[9px] font-black uppercase truncate max-w-[130px]"
                :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                :style="getSingleTechStyle(grp.technician_id)"
              >
                {{ grp.technician_id }}
              </span>
            </div>

            <div class="flex items-center gap-1.5 ml-auto">
              <a
                v-if="getExternalNavUrl(grp)"
                :href="getExternalNavUrl(grp)"
                target="_blank"
                rel="noopener noreferrer"
                class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all"
                :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                <span>GPS</span>
              </a>
              <button
                type="button"
                @click="$emit('create-ticket', getShortId(grp.public_id))"
                class="h-8 px-2.5 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer"
              >
                <span>+ Zgłoszenie</span>
              </button>
            </div>
          </div>
        </div>

        <!-- ROZWINIĘTE WNĘTRZE OBIEKTU EKOEN (v-if — WARUNKI UMOWY, ZALEŻNOŚCI ORAZ SATELITY) -->
        <div
          v-if="store.expandedHubIds.includes(grp.id)"
          class="rounded-b-2xl p-4 sm:p-5 space-y-4"
          :class="isDark ? 'bg-[#0b1120]/85' : 'bg-slate-50/85'"
        >
          <!-- 1. Karta Warunków Umowy i Zależności Obiektowych -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
            <!-- Warunki umowy i zakres kosztów -->
            <div
              class="lg:col-span-7 rounded-2xl border p-4 space-y-2.5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <span class="text-[10px] font-black uppercase tracking-widest text-[var(--acc)]">Warunki umowy i odpowiedzialność kosztowa</span>
                <span class="text-[10px] font-mono font-bold text-slate-400">
                  Umowa: {{ grp.contract_indefinite === 'TAK' || !grp.contract_until ? 'Bezterminowa' : `do ${grp.contract_until}` }}
                </span>
              </div>

              <div class="flex flex-wrap gap-1.5">
                <span class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase border" :class="getCostModelMeta(grp.cost_model).cls">
                  {{ getCostModelMeta(grp.cost_model).fullLabel }}
                </span>
                <span
                  v-for="(tag, tIdx) in grp.contract_tags"
                  :key="tIdx"
                  class="px-2.5 py-1 rounded-lg text-[10px] font-extrabold border"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                >
                  ✓ {{ tag }}
                </span>
              </div>

              <p v-if="grp.service_terms" class="text-xs font-medium leading-relaxed pt-1 whitespace-pre-line" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ grp.service_terms }}
              </p>
            </div>

            <!-- Zależności właścicielskie i dane techniczne jednostki głównej -->
            <div
              class="lg:col-span-5 rounded-2xl border p-4 space-y-2.5 flex flex-col justify-between"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="space-y-2">
                <div class="border-b pb-2 flex items-center justify-between" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Zależności i parametry bazowe</span>
                  <span v-if="grp.inspection_date" class="text-[10.5px]" :class="getUdtMeta(grp.inspection_date).cls">
                    UDT: {{ getUdtMeta(grp.inspection_date).text }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span class="block text-[9.5px] font-black uppercase text-slate-400">Model / Moc</span>
                    <span class="font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                      {{ grp.model || '-' }}{{ grp.power_kw ? ` • ${grp.power_kw}` : '' }}
                    </span>
                  </div>
                  <div>
                    <span class="block text-[9.5px] font-black uppercase text-slate-400">S/N / Złącza</span>
                    <span class="font-mono font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                      {{ [grp.serial_number, grp.connectors].filter(Boolean).join(' • ') || '-' }}
                    </span>
                  </div>
                </div>

                <div v-if="grp.dependency_note" class="text-[11px] font-medium leading-relaxed pt-1 border-t" :class="isDark ? 'border-slate-800 text-slate-300' : 'border-slate-100 text-slate-600'">
                  <strong class=" uppercase text-[9.5px] text-slate-400 mr-1">Zależności:</strong>{{ grp.dependency_note }}
                </div>
              </div>

              <div v-if="canManage" class="flex items-center justify-end gap-2 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <button
                  type="button"
                  @click="toggleInlineSatAdder(grp.id)"
                  class="px-3 py-1.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
                >
                  {{ inlineSatParentId === grp.id ? '✕ Zamknij formularz' : '+ Dodaj satelitę' }}
                </button>
                <button
                  type="button"
                  @click="$emit('open-edit', grp.id)"
                  class="px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-700'"
                >
                  Pełna edycja
                </button>
              </div>
            </div>
          </div>

          <!-- 2. Szybkie dodawanie satelity inline w 0 ms -->
          <div
            v-if="inlineSatParentId === grp.id"
            class="rounded-2xl border border-[var(--acc-border)] p-3.5 space-y-2.5"
            :class="isDark ? 'bg-slate-900' : 'bg-white'"
          >
            <div class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)]">
              Nowa satelita dla obiektu {{ grp.name }}
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
              <div class="sm:col-span-3">
                <label class="block text-[9px] font-black uppercase text-slate-400 mb-1">Numer QP satelity *</label>
                <input v-model="inlineSatDraft.public_id" type="text" placeholder="np. QP-24513" class="w-full h-9 px-3 rounded-xl border text-xs font-mono font-black uppercase outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
              </div>
              <div class="sm:col-span-3">
                <label class="block text-[9px] font-black uppercase text-slate-400 mb-1">Stanowisko / Nazwa</label>
                <input v-model="inlineSatDraft.name" type="text" :placeholder="`Satelita #${grp.satellites.length + 1}`" class="w-full h-9 px-3 rounded-xl border text-xs font-bold outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[9px] font-black uppercase text-slate-400 mb-1">Model</label>
                <input v-model="inlineSatDraft.model" type="text" placeholder="SAT 400" class="w-full h-9 px-3 rounded-xl border text-xs font-bold outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[9px] font-black uppercase text-slate-400 mb-1">Złącza / Moc</label>
                <input v-model="inlineSatDraft.connectors" type="text" placeholder="1x CCS 400kW" class="w-full h-9 px-3 rounded-xl border text-xs font-semibold outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
              </div>
              <div class="sm:col-span-2 flex justify-end">
                <button
                  type="button"
                  @click="saveInlineSatellite(grp)"
                  class="w-full h-9 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase cursor-pointer"
                >
                  Zapisz satelitę
                </button>
              </div>
            </div>
          </div>

          <!-- 3. Lista Satelit w Hubie (Karty mobilne <768px + Tabela z mocną zebrą >=768px) -->
          <div
            v-if="grp.satellites.length > 0"
            class="rounded-2xl border overflow-hidden"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div
              class="px-4 py-2.5 border-b flex items-center justify-between text-[10px] font-black uppercase tracking-widest"
              :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
            >
              <span>Satelity / Punkty ładowania ({{ grp.satellites.length }})</span>
            </div>

            <!-- Mobilne karty satelit (< 768px) -->
            <div class="md:hidden divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
              <div
                v-for="(sat, sIdx) in grp.satellites"
                :key="'msat_' + (sat.uid || sat.public_id || sIdx)"
                class="p-3.5 space-y-2"
                :class="getZebraRowClass(sat.uid, sIdx)"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        @click="$emit('open-analytics', getShortId(sat.public_id))"
                        class="text-sm font-mono font-black text-[var(--acc)] hover:underline cursor-pointer"
                      >
                        {{ getShortId(sat.public_id) }}
                      </button>
                      <span class="text-xs font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        {{ sat.name || `Satelita #${sIdx + 1}` }}
                      </span>
                      <span
                        v-if="store.getTicketsByQpString(sat.public_id).length === 0"
                        class="px-2 py-0.5 rounded text-[9px] font-black uppercase border"
                        :class="isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                      >
                        Sprawna
                      </span>
                    </div>
                    <div class="text-[11px] font-semibold text-slate-400 mt-0.5">
                      {{ sat.model || 'SAT 400' }}
                      <span v-if="sat.connectors"> • {{ sat.connectors }}</span>
                      <span v-if="sat.serial_number" class="font-mono"> • S/N: {{ sat.serial_number }}</span>
                    </div>
                    <div v-if="sat.inspection_date || sat.notes" class="text-[10.5px] text-slate-400 mt-0.5">
                      <span v-if="sat.inspection_date" :class="getUdtMeta(sat.inspection_date).cls">UDT: {{ getUdtMeta(sat.inspection_date).text }}</span>
                      <span v-if="sat.notes" class="ml-1.5">{{ sat.notes }}</span>
                    </div>
                  </div>

                  <button
                    v-if="canManage"
                    type="button"
                    @click="removeSatelliteInline(grp, sat.uid || sat.public_id)"
                    class="w-7 h-7 rounded-lg border flex items-center justify-center text-slate-400 hover:text-rose-500 text-xs font-black shrink-0 cursor-pointer"
                    :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'"
                    title="Usuń satelitę"
                  >✕</button>
                </div>

                <div v-if="store.getTicketsByQpString(sat.public_id).length > 0" class="flex flex-wrap gap-1.5">
                  <button
                    v-for="tk in store.getTicketsByQpString(sat.public_id)"
                    :key="tk.raw_id"
                    type="button"
                    @click="$emit('jump-ticket', { ...tk, qp_match: getShortId(sat.public_id) })"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-mono font-black cursor-pointer flex items-center gap-1"
                    :class="isDark ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-red-50 border-red-200 text-red-600'"
                  >
                    <span>#{{ tk.display_id }} ({{ tk.technician_id || 'Brak tech.' }}) ↗</span>
                  </button>
                </div>

                <div class="flex items-center gap-1.5 pt-1">
                  <a
                    v-if="getEosStationUrl(sat.public_id)"
                    :href="getEosStationUrl(sat.public_id)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    E<span class="text-[var(--acc)]">{}</span>S ↗
                  </a>
                  <button
                    type="button"
                    @click="$emit('open-analytics', getShortId(sat.public_id))"
                    class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    Historia
                  </button>
                  <button
                    type="button"
                    @click="$emit('create-ticket', getShortId(sat.public_id))"
                    class="ml-auto h-8 px-3 rounded-xl bg-[var(--acc-soft)] border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider cursor-pointer"
                  >
                    + Zgłoszenie
                  </button>
                </div>
              </div>
            </div>

            <!-- Tabela satelit na tabletach i komputerach (>= 768px) -->
            <div class="hidden md:block w-full overflow-x-auto custom-scrollbar">
              <table class="w-full text-left text-xs border-collapse">
                <thead
                  class="text-[9.5px] font-black uppercase tracking-widest border-b sticky top-0 z-[70] shadow-xs"
                  :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-50 text-slate-500 border-slate-200'"
                >
                  <tr>
                    <th class="py-2.5 px-4 w-36">QP Satelity</th>
                    <th class="py-2.5 px-4 w-48">Stanowisko</th>
                    <th class="py-2.5 px-4 w-48">Model & Złącza</th>
                    <th class="py-2.5 px-4 w-28">UDT</th>
                    <th class="py-2.5 px-4">Uwagi / Aktywne zgłoszenia</th>
                    <th v-if="canManage" class="py-2.5 px-4 w-16 text-right">Usuń</th>
                  </tr>
                </thead>
                <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                  <tr
                    v-for="(sat, sIdx) in grp.satellites"
                    :key="sat.uid || sat.public_id || sIdx"
                    :class="getZebraRowClass(sat.uid, sIdx)"
                  >
                    <td class="py-2.5 px-4 font-mono font-black text-[var(--acc)]">
                      <span
                        @click="$emit('open-analytics', getShortId(sat.public_id))"
                        class="cursor-pointer hover:underline"
                        title="Otwórz historię i analitykę tej satelity"
                      >
                        {{ getShortId(sat.public_id) }}
                      </span>
                    </td>
                    <td class="py-2.5 px-4 font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ sat.name || `Satelita #${sIdx + 1}` }}
                      <div v-if="sat.serial_number" class="text-[10px] font-mono font-semibold text-slate-400">S/N: {{ sat.serial_number }}</div>
                    </td>
                    <td class="py-2.5 px-4 font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                      {{ sat.model || 'SAT 400' }}
                      <span v-if="sat.connectors" class="block text-[10px] font-medium text-slate-400">{{ sat.connectors }}</span>
                    </td>
                    <td class="py-2.5 px-4">
                      <span :class="getUdtMeta(sat.inspection_date).cls">{{ getUdtMeta(sat.inspection_date).text }}</span>
                    </td>
                    <td class="py-2.5 px-4">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <template v-if="store.getTicketsByQpString(sat.public_id).length > 0">
                          <span
                            v-for="tk in store.getTicketsByQpString(sat.public_id)"
                            :key="tk.raw_id"
                            @click="$emit('jump-ticket', { ...tk, qp_match: getShortId(sat.public_id) })"
                            class="px-2 py-0.5 rounded-md border text-[10px] font-mono font-black cursor-pointer hover:brightness-95"
                            :class="isDark ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-red-50 border-red-200 text-red-600'"
                            title="Przejdź do tego zgłoszenia"
                          >
                            #{{ tk.display_id }} ({{ tk.technician_id || 'Brak tech.' }}) ↗
                          </span>
                        </template>
                        <span
                          v-else
                          class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border"
                          :class="isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                        >
                          Sprawna
                        </span>
                        <span v-if="sat.notes" class="text-[11px] font-medium text-slate-400">• {{ sat.notes }}</span>
                      </div>
                    </td>
                    <td v-if="canManage" class="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        @click="removeSatelliteInline(grp, sat.uid || sat.public_id)"
                        class="text-slate-400 hover:text-red-500 font-black text-xs px-1.5 py-0.5 cursor-pointer"
                        title="Usuń satelitę z Huba"
                      >✕</button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- Aktywne zgłoszenia bezpośrednio na jednostce głównej (dla pojedynczych stacji lub szafy Huba) -->
          <div v-if="store.getTicketsByQpString(grp.public_id).length > 0" class="flex items-center gap-2 flex-wrap text-xs">
            <span class="text-[10px] font-black uppercase tracking-wider text-red-500">Aktywne zgłoszenia na jednostce głównej:</span>
            <button
              v-for="tk in store.getTicketsByQpString(grp.public_id)"
              :key="tk.raw_id"
              type="button"
              @click="$emit('jump-ticket', { ...tk, qp_match: getShortId(grp.public_id) })"
              class="px-2.5 py-1 rounded-lg border font-mono font-black text-[11px] cursor-pointer"
              :class="isDark ? 'bg-red-500/20 border-red-500/40 text-red-300' : 'bg-red-50 border-red-200 text-red-600'"
            >
              #{{ tk.display_id }} • {{ tk.status }} ({{ tk.technician_id }}) ↗
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- ========================================================================= -->
    <!-- ZAKŁADKA 1: BAZA STACJI EKOENERGETYKA (KARTY MOBILE + TABELA DESKTOP)     -->
    <!-- ========================================================================= -->
    <template v-else>

      <!-- A. WIDOK MOBILNY I TABLETOWY (< 1024px — KARTY TERENOWE POD KCIUK) -->
      <div class="lg:hidden flex flex-col gap-3">
        <div
          v-if="stations.length === 0"
          class="p-10 text-center font-bold rounded-2xl border shadow-sm"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-white border-slate-200 text-slate-400'"
        >
          Brak stacji w bazie spełniających zadane kryteria.
        </div>

        <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div
            v-for="(s, idx) in stations"
            :key="'mob_st_' + s.id"
            class="station-card rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all shadow-2xs"
            :class="[
              getMobileCardZebraClass(s.id, idx),
              getRowTickets(s.id).length > 0 && !mutedIds.has(s.id) ? 'border-l-4 !border-l-rose-500' : '',
              mutedIds.has(s.id) ? 'opacity-55' : ''
            ]"
          >
            <!-- 1. Góra karty: Zaznaczenie + QP + Model + Region + Edycja / Wycisz -->
            <div class="space-y-2">
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-start gap-2.5 min-w-0">
                  <button
                    v-if="canManage"
                    type="button"
                    @click.stop="$emit('toggle-select', s.id)"
                    class="w-4 h-7 flex items-center justify-center shrink-0 cursor-pointer"
                    title="Zaznacz stację"
                  >
                    <span
                      class="w-1.5 h-6 rounded-full transition-all"
                      :class="selectedIds.includes(s.id)
                        ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                        : (isDark ? 'bg-slate-700' : 'bg-slate-300')"
                    ></span>
                  </button>

                  <div class="min-w-0">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        @click="$emit('open-analytics', getShortId(s.public_id))"
                        class="text-base font-mono font-black tracking-tight text-[var(--acc)] active:opacity-75 cursor-pointer"
                      >
                        {{ getShortId(s.public_id) }}
                      </button>

                      <span
                        v-if="s.model && s.model !== '-'"
                        class="px-2 py-0.5 rounded-md text-[9.5px] font-extrabold border truncate max-w-[150px]"
                        :class="isDark ? 'bg-slate-950/70 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                      >
                        {{ s.model }}
                      </span>

                      <span
                        v-if="getRowTickets(s.id).length === 0"
                        class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border"
                        :class="isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                      >
                        OK
                      </span>
                    </div>

                    <div
                      @click="emitCopy(getClientName(s.client_id), 'Klient')"
                      class="text-xs font-extrabold truncate mt-0.5 cursor-pointer"
                      :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    >
                      {{ getClientName(s.client_id) }}
                    </div>
                  </div>
                </div>

                <!-- Prawy górny róg: Region + szybka edycja/wyciszenie -->
                <div class="flex items-center gap-1 shrink-0">
                  <span
                    class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase border inline-flex items-center gap-1 max-w-[115px] truncate"
                    :class="getRegionMeta(s.region || s.country).cls"
                    :style="getRegionMeta(s.region || s.country).style"
                  >
                    <span v-if="getRegionMeta(s.region || s.country).flag">{{ getRegionMeta(s.region || s.country).flag }}</span>
                    <span class="truncate">{{ getRegionMeta(s.region || s.country).label }}</span>
                  </span>

                  <button
                    v-if="canManage"
                    type="button"
                    @click="$emit('open-edit', s.id)"
                    class="w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
                    title="Edytuj parametry stacji"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                  </button>

                  <button
                    type="button"
                    @click="$emit('toggle-mute', s.id)"
                    class="w-8 h-8 rounded-xl border flex items-center justify-center cursor-pointer active:scale-95 transition-all"
                    :class="mutedIds.has(s.id)
                      ? 'bg-amber-500/20 border-amber-500/45 text-amber-500'
                      : (isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-slate-200 text-slate-400')"
                    :title="mutedIds.has(s.id) ? 'Odwycisz stację' : 'Wycisz powiadomienia awarii'"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                  </button>
                </div>
              </div>

              <!-- 2. Adres + Wskazówki dojazdu / kod bramy na wierzchu -->
              <div
                @click="emitCopy(getLocationString(s), 'Adres stacji')"
                class="text-xs font-semibold flex items-start gap-1.5 leading-snug cursor-pointer"
                :class="isDark ? 'text-slate-300' : 'text-slate-600'"
              >
                <svg class="w-3.5 h-3.5 mt-0.5 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span class="break-words">
                  {{ getLocationString(s) }}
                  <span v-if="!s.gps_lat || !s.gps_lng" class="text-amber-500 font-black text-[10px] ml-1">(Brak GPS)</span>
                </span>
              </div>

              <div
                v-if="getStationLogisticsNote(s)"
                class="px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold leading-snug"
                :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-amber-50/90 border-amber-200 text-amber-900'"
              >
                <span class="font-black uppercase text-[9.5px] mr-1">Wjazd / Info:</span>{{ getStationLogisticsNote(s) }}
              </div>

              <!-- Pigułki Umowy, Gwarancji EEP, Rozliczenia, SLA i Kolejnego przeglądu na karcie mobilnej -->
              <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span
                  class="px-2 py-0.5 rounded-md border text-[9px] font-mono font-black uppercase"
                  :class="getStationProfile(s).warranty.isOnEepWarranty
                    ? (isDark ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
                    : (isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500')"
                >
                  {{ getStationProfile(s).warranty.isOnEepWarranty ? `Gwar. EEP do ${getStationProfile(s).warranty.eepUntil}` : 'Po gwar. EEP' }}
                </span>

                <span
                  v-if="getStationProfile(s).trybObslugi"
                  class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase truncate max-w-[165px]"
                  :class="isDark ? 'bg-sky-500/15 border-sky-500/35 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'"
                >
                  {{ getStationProfile(s).trybObslugi }}
                </span>

                <span
                  v-if="getStationProfile(s).wariantRozliczenia"
                  class="px-2 py-0.5 rounded-md border text-[9px] font-bold truncate max-w-[200px]"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'"
                >
                  {{ getStationProfile(s).wariantRozliczenia }}
                </span>

                <span
                  v-if="getStationProfile(s).slaAktywne"
                  class="px-2 py-0.5 rounded-md border text-[9px] font-mono font-black uppercase"
                  :class="isDark ? 'bg-indigo-500/15 border-indigo-500/35 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-800'"
                >
                  {{ getStationProfile(s).slaWariant || 'SLA: TAK' }}
                </span>

                <span
                  v-if="getStationProfile(s).inspection.nextDateIso"
                  class="px-2 py-0.5 rounded-md border text-[9px] font-mono font-black uppercase"
                  :class="getNextInspectionBadgeClass(getStationProfile(s).inspection.state)"
                >
                  Przegląd: {{ getStationProfile(s).inspection.nextDateIso }}
                </span>
              </div>

              <!-- 3. Opiekun + UDT + Aktywne awarie (1-klik otwiera zgłoszenie) -->
              <div class="flex items-center justify-between gap-2 flex-wrap pt-1">
                <span
                  v-if="s.technician_id && s.technician_id !== 'Auto (Geo)'"
                  class="border px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider truncate max-w-[200px]"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  :style="getSingleTechStyle(s.technician_id)"
                >
                  {{ s.technician_id }}
                </span>
                <span v-else class="text-[10px] font-bold text-slate-400">Brak opiekuna</span>

                <span v-if="s.inspection_date" class="text-[10.5px] ml-auto" :class="getUdtMeta(s.inspection_date).cls">
                  UDT: {{ getUdtMeta(s.inspection_date).text }}
                </span>
              </div>

              <div v-if="getRowTickets(s.id).length > 0 && !mutedIds.has(s.id)" class="flex flex-col gap-1.5 pt-0.5">
                <button
                  v-for="t in getRowTickets(s.id)"
                  :key="'mt_' + t.display_id"
                  type="button"
                  @click="$emit('jump-ticket', { ...t, qp_match: getShortId(s.public_id) })"
                  class="w-full px-3 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 active:scale-[0.99] transition-transform cursor-pointer"
                  :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-900'"
                >
                  <div class="min-w-0 flex items-center gap-1.5">
                    <span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0"></span>
                    <span class="font-mono font-black text-xs shrink-0">#{{ t.display_id }}</span>
                    <span class="text-[10.5px] font-bold truncate opacity-85">• {{ t.status }}</span>
                  </div>
                  <span class="text-[10px] font-black uppercase shrink-0">Otwórz ↗</span>
                </button>
              </div>
            </div>

            <!-- 4. Dolny pasek 4 akcji pod kciuk: Nawiguj GPS | EOS | Mapa | + Zgłoszenie -->
            <div
              class="grid grid-cols-4 gap-1.5 pt-2.5 border-t"
              :class="isDark ? 'border-slate-800' : 'border-slate-200/80'"
            >
              <a
                v-if="getExternalNavUrl(s)"
                :href="getExternalNavUrl(s)"
                target="_blank"
                rel="noopener noreferrer"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-all"
                :class="isDark
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                <span class="truncate">GPS</span>
              </a>
              <span
                v-else
                class="h-9 px-2 rounded-xl border text-[10px] font-bold uppercase flex items-center justify-center opacity-40"
                :class="isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-400'"
              >
                Brak GPS
              </span>

              <a
                v-if="getEosStationUrl(s.public_id)"
                :href="getEosStationUrl(s.public_id)"
                target="_blank"
                rel="noopener noreferrer"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center active:scale-95 transition-all"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-900 border-slate-900 text-white'"
              >
                <span>E<span class="text-[var(--acc)]">{}</span>S ↗</span>
              </a>
              <button
                v-else
                type="button"
                @click="$emit('open-analytics', getShortId(s.public_id))"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                Historia
              </button>

              <button
                type="button"
                @click="jumpToMap(s)"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                <span class="truncate">Mapa</span>
              </button>

              <button
                type="button"
                @click="$emit('create-ticket', getShortId(s.public_id))"
                class="h-9 px-2 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-0.5 shadow-2xs active:scale-95 transition-all cursor-pointer"
              >
                <span class="truncate">+ Zgłosz.</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- B. WIDOK DESKTOPOWY TABELI (>= 1024px — WZMOCNIONA ZEBRA + PRZYKLEJONY NAGŁÓWEK) -->
      <div
        class="station-card hidden lg:block border rounded-2xl shadow-sm relative z-10 w-full pb-8 overflow-x-auto custom-scrollbar"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
      >
        <table class="w-full min-w-[1440px] text-left border-collapse table-fixed select-none relative z-10">
          <thead
            class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[100] shadow-sm hover:z-[110]"
            :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
          >
            <tr>
              <th
                v-for="(col, idx) in visibleColumns"
                :key="col.id"
                :draggable="!col.locked"
                @dragstart="$emit('drag-start', idx)"
                @dragover.prevent
                @drop="$emit('drop-col', idx)"
                :style="col.width === 'auto' ? '' : `width: ${col.width};`"
                class="py-3.5 px-3 border-r last:border-none first:rounded-tl-2xl last:rounded-tr-2xl cursor-pointer transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 hover:bg-slate-900' : 'bg-slate-100 border-slate-200/70 hover:bg-slate-200/60'"
                @click="col.sortable ? $emit('sort', col.id) : null"
              >
                <div v-if="col.id === 'actions'" class="flex items-center justify-between w-full">
                  <div class="stations-m-tooltip-wrapper inline-flex pointer-events-auto">
                    <div
                      @click.stop="$emit('toggle-select-all')"
                      class="w-1.5 h-5 rounded-full cursor-pointer transition-all"
                      :class="isAllSelected
                        ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                        : (isDark ? 'bg-slate-700 hover:bg-slate-500' : 'bg-slate-300 hover:bg-slate-400')"
                    ></div>
                    <div class="stations-m-tooltip stations-m-tooltip-bottom stations-m-tooltip-left">Zaznacz widoczne</div>
                  </div>
                  <span class="pointer-events-none truncate mx-1">{{ col.label }}</span>
                  <div class="stations-m-tooltip-wrapper inline-flex pointer-events-auto">
                    <button
                      @click.stop="$emit('toggle-mute-all')"
                      class="transition-colors cursor-pointer"
                      :class="selectedIds.length > 0 ? 'text-amber-500 hover:text-amber-400' : (isDark ? 'text-slate-600 hover:text-amber-400' : 'text-slate-400 hover:text-amber-500')"
                    >
                      <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                    </button>
                    <div class="stations-m-tooltip stations-m-tooltip-bottom stations-m-tooltip-left">Wycisz / Odwycisz zaznaczone</div>
                  </div>
                </div>

                <div v-else class="flex items-center gap-1 justify-between w-full pointer-events-none min-w-0">
                  <span class="truncate">{{ col.label }}</span>
                  <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[var(--acc)] inline ml-1 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                    <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                    <path v-else d="m18 15-6-6-6 6"/>
                  </svg>
                  <svg v-else-if="col.sortable" class="w-3.5 h-3.5 opacity-35 inline ml-1 shrink-0 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>
                </div>
              </th>
            </tr>
          </thead>

          <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <tr v-if="stations.length === 0">
              <td :colspan="visibleColumns.length" class="p-12 text-center text-slate-400 font-bold">
                Brak stacji w bazie spełniających zadane kryteria.
              </td>
            </tr>

            <tr
              v-for="(s, idx) in stations"
              :key="s.id"
              class="h-[76px] transition-colors group hover:bg-[var(--acc-soft)]"
              :class="[
                getZebraRowClass(s.id, idx),
                mutedIds.has(s.id) ? 'opacity-45' : ''
              ]"
            >
              <td
                v-for="col in visibleColumns"
                :key="col.id"
                class="h-[76px] py-0 px-3 border-r last:border-r-0 relative align-middle min-w-0"
                :class="isDark ? 'border-slate-800/80' : 'border-slate-200/60'"
              >
                <!-- AKCJE -->
                <div v-if="col.id === 'actions'" class="h-[76px] flex items-center gap-2.5">
                  <div
                    @click.stop="$emit('toggle-select', s.id)"
                    class="w-1.5 h-6 rounded-full cursor-pointer transition-all shrink-0"
                    :class="selectedIds.includes(s.id)
                      ? 'bg-[var(--acc)] shadow-[0_0_8px_var(--acc-glow)] scale-y-110'
                      : (isDark ? 'bg-slate-700 group-hover:bg-slate-500' : 'bg-slate-300 group-hover:bg-slate-400')"
                  ></div>
                  <div class="flex items-center gap-1.5" :class="isDark ? 'text-slate-500' : 'text-slate-400'">
                    <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                      <button @click.stop="jumpToMap(s)" class="hover:text-sky-500 transition-colors cursor-pointer">
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                      </button>
                      <div class="stations-m-tooltip stations-m-tooltip-bottom">Skok do mapy</div>
                    </div>

                    <div v-if="canManage" class="stations-m-tooltip-wrapper inline-flex min-w-0">
                      <button @click.stop="$emit('open-edit', s.id)" class="hover:text-[var(--acc)] transition-colors cursor-pointer">
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                      </button>
                      <div class="stations-m-tooltip stations-m-tooltip-bottom">Edytuj Stację</div>
                    </div>

                    <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                      <button @click.stop="$emit('toggle-mute', s.id)" class="transition-colors cursor-pointer" :class="mutedIds.has(s.id) ? 'text-amber-500' : 'hover:text-amber-500'">
                        <svg v-if="mutedIds.has(s.id)" class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
                        <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                      </button>
                      <div class="stations-m-tooltip stations-m-tooltip-bottom">{{ mutedIds.has(s.id) ? 'Odwycisz' : 'Wycisz awarię' }}</div>
                    </div>
                  </div>
                </div>

                <!-- PUBLIC ID + PRZYCISK EOS POD NUMEREM QP -->
                <div v-else-if="col.id === 'public_id'" class="h-[76px] flex flex-col justify-center gap-1 font-mono font-black text-xs min-w-0" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  <div class="stations-m-tooltip-wrapper w-full flex items-center min-w-0">
                    <span @click.stop="$emit('open-analytics', getShortId(s.public_id))" class="truncate block w-full cursor-pointer hover:text-[var(--acc)] transition-colors">
                      {{ getShortId(s.public_id) }}
                    </span>
                    <div class="stations-m-tooltip stations-m-tooltip-left">Otwórz analitykę (Pełne ID: {{ s.public_id || '-' }})</div>
                  </div>

                  <a
                    v-if="getEosStationUrl(s.public_id)"
                    :href="getEosStationUrl(s.public_id)"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click.stop
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9px] font-black tracking-wider w-fit transition-colors"
                    :class="isDark
                      ? 'bg-slate-950/80 border-slate-700 text-slate-300 hover:border-[var(--acc)] hover:text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-[#58b347]/50 hover:text-[#2c6623]'"
                    title="Otwórz stację w systemie EOS"
                  >
                    <span>E<span class="text-slate-400">{</span><span class="text-[#58b347]">}</span>S</span>
                    <svg class="w-2.5 h-2.5 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  </a>
                </div>

                <!-- CLIENT -->
                <div v-else-if="col.id === 'client'" class="h-[76px] flex items-center font-extrabold text-xs" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  <div class="stations-m-tooltip-wrapper w-full flex items-center min-w-0">
                    <span @click.stop="emitCopy(getClientName(s.client_id), 'Klient')" class="truncate block w-full cursor-pointer hover:text-[var(--acc)] transition-colors">
                      {{ getClientName(s.client_id) }}
                    </span>
                    <div class="stations-m-tooltip">{{ getClientName(s.client_id) }}</div>
                  </div>
                </div>

                <!-- LOCATION -->
                <div v-else-if="col.id === 'location'" class="h-[76px] flex items-center font-medium text-xs" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  <div class="flex items-center w-full min-w-0">
                    <div class="stations-m-tooltip-wrapper flex-1 flex items-center min-w-0">
                      <span @click.stop="emitCopy(getLocationString(s), 'Lokalizacja')" class="truncate w-full cursor-pointer hover:text-[var(--acc)] transition-colors">
                        {{ getLocationString(s) }}
                      </span>
                      <div class="stations-m-tooltip stations-m-tooltip-right">{{ getLocationString(s) }}</div>
                    </div>
                    <div v-if="!s.gps_lat || !s.gps_lng || String(s.gps_lat).trim() === ''" class="stations-m-tooltip-wrapper inline-flex min-w-0">
                      <svg class="w-3.5 h-3.5 text-amber-500 shrink-0 ml-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2 6.3-6.4 2.1 2-6.3z"/></svg>
                      <div class="stations-m-tooltip">Brak koordynatów GPS</div>
                    </div>
                  </div>
                </div>

                <!-- REGION -->
                <div v-else-if="col.id === 'region'" class="h-[76px] flex items-center">
                  <span
                    class="px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase inline-flex items-center gap-1.5 truncate max-w-full border"
                    :class="[getRegionMeta(s.region || s.country).cls, isDark ? 'text-slate-200' : 'text-slate-700']"
                    :style="getRegionMeta(s.region || s.country).style"
                  >
                    <span v-if="getRegionMeta(s.region || s.country).flag" class="text-sm leading-none">{{ getRegionMeta(s.region || s.country).flag }}</span>
                    <span v-else-if="getRegionMeta(s.region || s.country).dot" class="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"></span>
                    <span class="truncate">{{ getRegionMeta(s.region || s.country).label }}</span>
                  </span>
                </div>

                <!-- MODEL -->
                <div v-else-if="col.id === 'model'" class="h-[76px] flex items-center font-bold text-xs" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  <div class="stations-m-tooltip-wrapper w-full flex items-center min-w-0">
                    <span class="truncate block w-full">{{ s.model || '-' }}</span>
                    <div class="stations-m-tooltip">{{ s.model || '-' }}</div>
                  </div>
                </div>

                <!-- TRYB OBSŁUGI + STATUS UMOWY -->
                <div v-else-if="col.id === 'tryb_obslugi'" class="h-[76px] flex flex-col justify-center gap-1 min-w-0">
                  <span
                    v-if="getStationProfile(s).trybObslugi"
                    class="font-extrabold text-[11px] leading-tight truncate block"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    :title="getStationProfile(s).trybObslugi"
                  >
                    {{ getStationProfile(s).trybObslugi }}
                  </span>
                  <span v-else class="text-[10.5px] italic text-slate-400">Nie przypisano</span>

                  <div v-if="getStationProfile(s).contract.state !== 'NONE'" class="flex items-center gap-1 min-w-0">
                    <span
                      class="px-1.5 py-0.2 rounded border text-[8.5px] font-mono font-black uppercase shrink-0"
                      :class="getContractStateBadgeClass(getStationProfile(s).contract.state)"
                      :title="getStationProfile(s).contract.label"
                    >
                      {{ getStationProfile(s).contract.shortLabel }}
                    </span>
                    <span v-if="getStationProfile(s).nrUmowy" class="text-[9.5px] font-mono text-slate-400 truncate" :title="getStationProfile(s).nrUmowy">
                      {{ getStationProfile(s).nrUmowy }}
                    </span>
                  </div>
                </div>

                <!-- STATUS GWARANCJI EEP -->
                <div v-else-if="col.id === 'gwarancja_eep'" class="h-[76px] flex flex-col justify-center gap-1 min-w-0">
                  <span
                    class="w-fit px-2 py-0.5 rounded-md border text-[9px] font-black uppercase tracking-wider truncate max-w-full"
                    :class="getStationProfile(s).warranty.isOnEepWarranty
                      ? (isDark ? 'bg-emerald-500/20 border-emerald-500/45 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
                      : (isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500')"
                    :title="getStationProfile(s).warranty.badgeLabel"
                  >
                    {{ getStationProfile(s).warranty.shortLabel }}
                  </span>
                  <span v-if="getStationProfile(s).warranty.eepUntil" class="text-[10px] font-mono font-bold text-slate-400 truncate">
                    do {{ getStationProfile(s).warranty.eepUntil }}
                  </span>
                </div>

                <!-- WARIANT ROZLICZENIA -->
                <div v-else-if="col.id === 'wariant_rozliczenia'" class="h-[76px] flex items-center min-w-0">
                  <span
                    v-if="getStationProfile(s).wariantRozliczenia"
                    class="text-[11px] font-bold leading-snug line-clamp-2"
                    :class="isDark ? 'text-slate-200' : 'text-slate-700'"
                    :title="getStationProfile(s).wariantRozliczenia"
                  >
                    {{ getStationProfile(s).wariantRozliczenia }}
                  </span>
                  <span v-else class="text-[10.5px] italic text-slate-400">-</span>
                </div>

                <!-- SLA (TAK / NIE + WARIANT) -->
                <div v-else-if="col.id === 'sla_info'" class="h-[76px] flex flex-col justify-center gap-0.5 min-w-0">
                  <template v-if="getStationProfile(s).slaAktywne">
                    <span
                      class="w-fit px-2 py-0.5 rounded-md border text-[9px] font-black uppercase"
                      :class="isDark ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300' : 'bg-indigo-50 border-indigo-200 text-indigo-800'"
                      :title="getStationProfile(s).slaUwagi || getStationProfile(s).slaWariant"
                    >
                      SLA: TAK
                    </span>
                    <span v-if="getStationProfile(s).slaWariant" class="text-[10px] font-bold truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'" :title="getStationProfile(s).slaWariant">
                      {{ getStationProfile(s).slaWariant }}
                    </span>
                  </template>
                  <span v-else class="text-[10px] font-bold text-slate-400 opacity-60 uppercase">NIE</span>
                </div>

                <!-- KOLEJNY PRZEGLĄD -->
                <div v-else-if="col.id === 'kolejny_przeglad'" class="h-[76px] flex flex-col justify-center gap-1 min-w-0">
                  <template v-if="getStationProfile(s).inspection.nextDateIso">
                    <span
                      class="w-fit px-2 py-0.5 rounded-md border text-[8.5px] font-black uppercase tracking-wider"
                      :class="getNextInspectionBadgeClass(getStationProfile(s).inspection.state)"
                    >
                      {{ getStationProfile(s).inspection.shortLabel }}
                    </span>
                    <span class="text-[10.5px] font-mono font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      {{ getStationProfile(s).inspection.nextDateIso }}
                    </span>
                  </template>
                  <span v-else class="text-[10.5px] text-slate-400">-</span>
                </div>

                <!-- UDT -->
                <div v-else-if="col.id === 'udt'" class="h-[76px] flex items-center text-xs">
                  <span :class="getUdtMeta(s.inspection_date).cls">{{ getUdtMeta(s.inspection_date).text }}</span>
                </div>

                <!-- ZGŁOSZENIE (stałe 76px + wyraźna linia rozdzielająca wiele wpisów) -->
                <div v-else-if="col.id === 'ticket'" class="h-[76px] flex flex-col justify-center text-xs text-left">
                  <div v-if="getRowTickets(s.id).length === 0" class="text-slate-400 opacity-50 font-bold">Brak</div>

                  <div v-else-if="getRowTickets(s.id).length === 1" class="w-full min-w-0">
                    <div
                      v-for="t in getRowTickets(s.id)"
                      :key="t.display_id"
                      class="stations-m-tooltip-wrapper w-full flex flex-col items-start text-left min-w-0"
                    >
                      <div @click.stop="emitCopy(t.display_id, 'ID Zgłoszenia')" class="font-mono font-black text-[var(--acc)] text-[13px] leading-tight truncate w-full cursor-pointer hover:underline">
                        #{{ t.display_id }}
                      </div>
                      <div class="text-[10px] font-bold truncate w-full mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        <span class="text-slate-400 font-medium">Tech:</span> {{ t.technician_id || '-' }}
                      </div>
                      <div class="stations-m-tooltip stations-m-tooltip-bottom text-left min-w-[150px]">
                        <div class="mb-1 text-[10px] text-slate-400">ID ZGŁOSZENIA</div>
                        <div class="font-bold text-white mb-2">#{{ t.display_id }}</div>
                        <div class="mb-1 text-[10px] text-slate-400">PRZYPISANY TECHNIK</div>
                        <div class="font-bold text-white">{{ t.technician_id || 'Nieprzypisany' }}</div>
                      </div>
                    </div>
                  </div>

                  <div
                    v-else
                    :data-pair-scroll="s.id"
                    @scroll="syncPairedCellScroll($event, s.id)"
                    class="w-full max-h-[70px] flex flex-col pr-1"
                    :class="getRowTickets(s.id).length > 2 ? 'justify-start overflow-y-auto inner-cell-scroll py-1' : 'justify-center'"
                  >
                    <div
                      v-for="(t, tIdx) in getRowTickets(s.id)"
                      :key="t.display_id + '_' + tIdx"
                      class="w-full min-w-0 flex flex-col justify-center shrink-0"
                      :class="tIdx > 0
                        ? [
                            'mt-1.5 pt-1.5 h-[33px] border-t',
                            isDark ? 'border-slate-600' : 'border-slate-300'
                          ]
                        : 'h-[26px]'"
                      :title="`#${t.display_id} • Technik: ${t.technician_id || 'Nieprzypisany'}`"
                    >
                      <div @click.stop="emitCopy(t.display_id, 'ID Zgłoszenia')" class="font-mono font-black text-[var(--acc)] text-[11.5px] leading-none truncate w-full cursor-pointer hover:underline">
                        #{{ t.display_id }}
                      </div>
                      <div class="text-[9.5px] font-bold leading-tight truncate w-full mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        <span class="text-slate-400 font-medium">Tech:</span> {{ t.technician_id || '-' }}
                      </div>
                    </div>
                  </div>
                </div>

                <!-- TECH -->
                <div v-else-if="col.id === 'tech'" class="h-[76px] flex items-center">
                  <template v-if="!s.technician_id || s.technician_id === 'Auto (Geo)'">
                    <span class="text-slate-400 opacity-55 font-bold text-[10px]">BRAK OPIEKUNA</span>
                  </template>
                  <template v-else-if="String(s.technician_id).includes(',')">
                    <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                      <span
                        class="border px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase truncate max-w-full block w-fit shadow-2xs transition-colors cursor-help"
                        :class="isDark ? 'text-indigo-200' : 'text-slate-800'"
                        style="background-color: rgba(99, 102, 241, 0.24); border-color: rgba(99, 102, 241, 0.6);"
                      >
                        KILKU TECHNIKÓW
                      </span>
                      <div class="stations-m-tooltip stations-m-tooltip-bottom flex flex-col text-left text-[11px] font-medium min-w-[140px]">
                        <div class="mb-1 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest border-b border-slate-600 pb-1">PRZYPISANI TECHNICY</div>
                        <span v-for="tn in String(s.technician_id).split(',').map(x => x.trim()).filter(Boolean)" :key="tn" class="block py-1.5 border-b border-white/10 last:border-0 font-bold text-white">
                          {{ tn }}
                        </span>
                      </div>
                    </div>
                  </template>
                  <template v-else>
                    <span
                      class="border px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase truncate max-w-full block w-fit shadow-2xs transition-colors"
                      :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                      :style="getSingleTechStyle(s.technician_id)"
                    >
                      {{ String(s.technician_id).trim() }}
                    </span>
                  </template>
                </div>

                <!-- STATUS (stałe 76px + linia rozdzielająca dokładnie na tej samej wysokości co w ZGŁOSZENIE) -->
                <div v-else-if="col.id === 'status'" class="h-[76px] flex flex-col justify-center text-left">
                  <div v-if="getRowTickets(s.id).length === 0" class="flex items-center">
                    <span class="text-slate-400 opacity-50 font-bold text-[10px]">BRAK</span>
                  </div>

                  <div v-else-if="mutedIds.has(s.id)" class="flex items-center">
                    <div class="stations-m-tooltip-wrapper">
                      <span
                        class="border px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5"
                        :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-300'"
                      >
                        <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span> WYCISZONA
                      </span>
                      <div class="stations-m-tooltip stations-m-tooltip-right">Awaria została wyciszona</div>
                    </div>
                  </div>

                  <div v-else-if="getRowTickets(s.id).length === 1" class="flex flex-col items-start gap-1 w-full">
                    <template v-for="t in getRowTickets(s.id)" :key="t.display_id">
                      <span
                        class="w-max px-2 py-0.5 border rounded-md text-[9px] font-black uppercase tracking-wider truncate max-w-full shadow-2xs"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                        :style="getTicketCategoryPillStyle(t.category)"
                      >
                        {{ t.category || 'Brak' }}
                      </span>
                      <span
                        class="w-max px-2 py-0.5 border rounded-md text-[9px] font-black uppercase tracking-wider truncate max-w-full shadow-2xs"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                        :style="getTicketStatusPillStyle(t.status)"
                      >
                        {{ t.status || 'Brak' }}
                      </span>
                    </template>
                  </div>

                  <div
                    v-else
                    :data-pair-scroll="s.id"
                    @scroll="syncPairedCellScroll($event, s.id)"
                    class="w-full max-h-[70px] flex flex-col pr-1"
                    :class="getRowTickets(s.id).length > 2 ? 'justify-start overflow-y-auto inner-cell-scroll py-1' : 'justify-center'"
                  >
                    <div
                      v-for="(t, tIdx) in getRowTickets(s.id)"
                      :key="t.display_id + '_st_' + tIdx"
                      class="w-full min-w-0 flex items-center gap-1 shrink-0"
                      :class="tIdx > 0
                        ? [
                            'mt-1.5 pt-1.5 h-[33px] border-t',
                            isDark ? 'border-slate-600' : 'border-slate-300'
                          ]
                        : 'h-[26px]'"
                      :title="`${t.category || 'Serwis'} • ${t.status || 'Nowe'}`"
                    >
                      <span
                        class="px-1.5 py-0.5 border rounded-md text-[8.5px] font-black uppercase tracking-wider shrink-0 shadow-2xs"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                        :style="getTicketCategoryPillStyle(t.category)"
                      >
                        {{ t.category || 'Serwis' }}
                      </span>
                      <span
                        class="px-1.5 py-0.5 border rounded-md text-[8.5px] font-black uppercase tracking-wider truncate min-w-0 shadow-2xs"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                        :style="getTicketStatusPillStyle(t.status)"
                      >
                        {{ t.status || 'Nowe' }}
                      </span>
                    </div>
                  </div>
                </div>

              </td>
            </tr>
          </tbody>
        </table>
      </div>

    </template>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useClientsStore } from '../../stores/useClientsStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

const props = defineProps({
  stations: { type: Array, default: () => [] },
  ekoenGroups: { type: Array, default: () => [] },
  isLoading: Boolean,
  visibleColumns: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  mutedIds: { type: Object, default: () => new Set() },
  currentSort: { type: Object, default: () => ({}) }
})

const emit = defineEmits([
  'sort', 'toggle-select-all', 'toggle-select', 'toggle-mute-all', 'toggle-mute',
  'drag-start', 'drop-col', 'open-analytics', 'open-edit', 'notify', 'copy',
  'quick-save-ekoen', 'create-ticket', 'jump-ticket'
])

const store = useStationsStore()
const mapStore = useMapStore()
const clientsStore = useClientsStore()
const settingsStore = useSettingsStore()

const {
  isDark,
  canManage,
  activeAccentHex,
  accentCssVars,
  hexWithAlpha,
  evaluateStationServiceProfile
} = useModalIntelligence()

const stationProfilesByIdMap = computed(() => {
  const map = new Map()
  ;(props.stations || []).forEach(s => {
    map.set(s.id, evaluateStationServiceProfile(s))
  })
  return map
})

const getStationProfile = (s) =>
  stationProfilesByIdMap.value.get(s?.id) || evaluateStationServiceProfile(s)

const getContractStateBadgeClass = (state) => {
  if (state === 'EXPIRED') return isDark.value ? 'bg-rose-500/20 border-rose-500/45 text-rose-300' : 'bg-rose-50 border-rose-300 text-rose-700'
  if (state === 'EXPIRING') return isDark.value ? 'bg-amber-500/20 border-amber-500/45 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800'
  return isDark.value ? 'bg-sky-500/15 border-sky-500/40 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-800'
}

const getNextInspectionBadgeClass = (state) => {
  if (state === 'OVERDUE') return isDark.value ? 'bg-rose-500/20 border-rose-500/45 text-rose-300' : 'bg-rose-50 border-rose-300 text-rose-700'
  if (state === 'PLAN_SOON') return isDark.value ? 'bg-amber-500/20 border-amber-500/45 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800'
  return isDark.value ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
}

// Szybkie dodawanie satelity inline w 0 ms
const inlineSatParentId = ref(null)
const inlineSatDraft = ref({ public_id: '', name: '', model: 'SAT 400', connectors: '1x CCS2 400kW' })

const toggleInlineSatAdder = (hubId) => {
  if (inlineSatParentId.value === hubId) {
    inlineSatParentId.value = null
    return
  }
  inlineSatDraft.value = { public_id: '', name: '', model: 'SAT 400', connectors: '1x CCS2 400kW' }
  inlineSatParentId.value = hubId
}

const saveInlineSatellite = (grp) => {
  const cleanQp = String(inlineSatDraft.value.public_id || '').trim().toUpperCase()
  if (!cleanQp) {
    emit('notify', 'Podaj numer QP nowej satelity.')
    return
  }
  const nextSats = [
    ...(grp.satellites || []),
    {
      uid: `sat_${Date.now()}`,
      public_id: cleanQp,
      name: String(inlineSatDraft.value.name || '').trim() || `Satelita #${(grp.satellites?.length || 0) + 1}`,
      model: String(inlineSatDraft.value.model || 'SAT 400').trim(),
      connectors: String(inlineSatDraft.value.connectors || '').trim(),
      serial_number: '',
      inspection_date: '',
      notes: ''
    }
  ]

  inlineSatParentId.value = null
  emit('quick-save-ekoen', {
    ...grp,
    unit_type: 'HUB',
    satellites: nextSats,
    satellites_json: JSON.stringify(nextSats)
  })
}

const removeSatelliteInline = (grp, satKey) => {
  const nextSats = (grp.satellites || []).filter(s => (s.uid || s.public_id) !== satKey)
  emit('quick-save-ekoen', {
    ...grp,
    satellites: nextSats,
    satellites_json: JSON.stringify(nextSats)
  })
}

const isAllSelected = computed(() =>
  props.stations && props.stations.length > 0 && props.stations.every(s => props.selectedIds.includes(s.id))
)

const getZebraRowClass = (id, idx) => {
  if (id && props.selectedIds.includes(id)) return 'bg-[var(--acc-soft)]'
  if (isDark.value) return idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800'
  return idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'
}

const getMobileCardZebraClass = (id, idx) => {
  if (id && props.selectedIds.includes(id)) return 'bg-[var(--acc-soft)] border-[var(--acc-border)]'
  if (isDark.value) return idx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800 border-slate-700'
  return idx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/75 border-slate-300/90'
}

const getHubAccordionClass = (grp, gIdx) => {
  if (store.expandedHubIds.includes(grp.id)) {
    return isDark.value
      ? 'bg-slate-900 border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
      : 'bg-white border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
  }
  return getMobileCardZebraClass(grp.id, gIdx)
}

const getOwnershipBadgeClass = (ownership) => {
  const up = String(ownership || 'WŁASNA EKOEN').toUpperCase()
  if (up.includes('WYNAJ') || up.includes('DZIERŻ') || up.includes('DZIERZ') || up.includes('LEASING')) {
    return isDark.value ? 'bg-sky-500/20 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'
  }
  if (up.includes('KLIENT')) {
    return isDark.value ? 'bg-amber-500/20 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'
  }
  if (up.includes('WSPÓŁ') || up.includes('REV')) {
    return isDark.value ? 'bg-purple-500/20 text-purple-300 border-purple-500/35' : 'bg-purple-50 text-purple-700 border-purple-200'
  }
  return 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'
}

const getCostModelMeta = (code) => {
  const up = String(code || 'FULL_EKOEN').toUpperCase()
  if (up === 'REMOTE_FREE_ONSITE_PAID') {
    return {
      shortLabel: 'Zdalne 0 zł / Wyjazd płatny',
      fullLabel: 'Darmowe wsparcie zdalne • Wyjazdy i części płatne',
      cls: isDark.value ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-800 border-sky-200'
    }
  }
  if (up === 'LABOR_FREE_PARTS_CLIENT') {
    return {
      shortLabel: 'Robocizna 0 zł / Części klient',
      fullLabel: 'Robocizna w ryczałcie • Części pokrywa klient',
      cls: isDark.value ? 'bg-teal-500/15 text-teal-300 border-teal-500/35' : 'bg-teal-50 text-teal-800 border-teal-200'
    }
  }
  if (up === 'WARRANTY_EEP') {
    return {
      shortLabel: 'Gwarancja EEP',
      fullLabel: 'Gwarancja producenta (EEP) + obsługa EKOEN',
      cls: isDark.value ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35' : 'bg-indigo-50 text-indigo-800 border-indigo-200'
    }
  }
  if (up === 'FULL_CLIENT') {
    return {
      shortLabel: 'Płatne 100% (Klient)',
      fullLabel: '100% rozliczane powykonawczo z klientem',
      cls: isDark.value ? 'bg-amber-500/15 text-amber-300 border-amber-500/35' : 'bg-amber-50 text-amber-800 border-amber-200'
    }
  }
  if (up === 'CUSTOM') {
    return {
      shortLabel: 'Warunki indywidualne',
      fullLabel: 'Indywidualne warunki rozliczeń serwisowych',
      cls: isDark.value ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-300'
    }
  }
  return {
    shortLabel: '100% Koszt EKOEN',
    fullLabel: 'Wszystko naprawiamy na nasz koszt (Full Service EKOEN)',
    cls: isDark.value ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-800 border-emerald-200'
  }
}

const getContractMeta = (dateStr) => {
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return { alert: false, label: '', cls: '' }
  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000)
  if (diffDays < 0) {
    return {
      alert: true,
      label: `Umowa wygasła (${Math.abs(diffDays)}d)`,
      cls: isDark.value ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse' : 'bg-red-50 text-red-600 border-red-200 animate-pulse'
    }
  }
  if (diffDays <= 30) {
    return {
      alert: true,
      label: `Umowa kończy się (${diffDays}d)`,
      cls: isDark.value ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-800 border-amber-200'
    }
  }
  return { alert: false, label: '', cls: '' }
}

const getShortId = (fullId) => {
  if (!fullId || fullId === '-') return '-'
  return String(fullId).split('-').slice(0, 2).join('-')
}

const clientNameMap = computed(() => {
  const map = new Map()
  ;(store.clients || []).forEach(c => {
    if (c?.id) map.set(String(c.id).toLowerCase(), c.name)
    if (c?.name) map.set(String(c.name).toLowerCase(), c.name)
  })
  ;(clientsStore.clients || []).forEach(c => {
    if (c?.id) map.set(String(c.id).toLowerCase(), c.name)
    if (c?.name) map.set(String(c.name).toLowerCase(), c.name)
  })
  return map
})

const getClientName = (clientId) => {
  if (!clientId) return '-'
  return clientNameMap.value.get(String(clientId).toLowerCase().trim()) || clientId
}

const rowTicketsMap = computed(() => {
  void store.tickets
  const map = new Map()
  ;(props.stations || []).forEach(s => {
    map.set(s.id, store.getStationActiveTickets(s) || [])
  })
  ;(props.ekoenGroups || []).forEach(g => {
    map.set(g.id, store.getStationActiveTickets(g) || [])
  })
  return map
})

const getRowTickets = (stationId) => rowTicketsMap.value.get(stationId) || []
const getUnitTickets = (unit) => rowTicketsMap.value.get(unit.id) || []

const techStyleMap = computed(() => {
  const colorByTech = new Map()

  ;(store.techList || []).forEach(t => {
    const name = typeof t === 'string' ? t : t?.name
    const color = typeof t === 'object' ? (t.zone_color || t.color) : ''
    if (name && color) colorByTech.set(name.trim().toLowerCase(), color)
  })

  ;(mapStore.techs || []).forEach(t => {
    const name = t?.name
    const color = t?.zone_color || t?.color
    if (name && color) colorByTech.set(name.trim().toLowerCase(), color)
  })

  const styleMap = new Map()
  colorByTech.forEach((color, key) => {
    styleMap.set(
      key,
      `background-color: ${hexWithAlpha(color, isDark.value ? 0.28 : 0.24)}; border-color: ${hexWithAlpha(color, 0.65)};`
    )
  })
  return styleMap
})

const getSingleTechStyle = (techName) => {
  if (!techName) return ''
  const tName = String(techName).split(',')[0].trim().toLowerCase()
  return techStyleMap.value.get(tName) ||
    `background-color: ${hexWithAlpha(activeAccentHex.value, isDark.value ? 0.22 : 0.18)}; border-color: ${hexWithAlpha(activeAccentHex.value, 0.55)};`
}

const getLocationString = (s) => {
  if (!s) return '-'
  const parts = [s.city, s.street, s.street_number].map(x => String(x || '').trim()).filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : '-'
}

const getUdtMeta = (isoString) => {
  if (!isoString || String(isoString).trim() === '' || isoString === '-') {
    return { text: '-', cls: 'font-medium text-slate-400' }
  }
  const d = new Date(isoString)
  if (isNaN(d.getTime())) return { text: String(isoString), cls: 'font-medium text-slate-400' }

  const formatted = d.toLocaleDateString('pl-PL', { year: 'numeric', month: '2-digit', day: '2-digit' })
  const diffDays = (d.getTime() - Date.now()) / 86400000
  if (diffDays < 0) return { text: `${formatted} !`, cls: 'font-black text-red-500' }
  if (diffDays <= 30) return { text: formatted, cls: 'font-extrabold text-amber-500' }
  return { text: formatted, cls: isDark.value ? 'font-medium text-slate-300' : 'font-medium text-slate-600' }
}

const getRegionMeta = (region) => {
  const rUp = region ? String(region).trim().toUpperCase() : 'POLSKA'
  const baseCls = isDark.value ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200/90'

  if (rUp === 'POLSKA' || rUp === 'PL') return { label: 'POLSKA', flag: '🇵🇱', dot: false, cls: baseCls, style: '' }
  if (rUp === 'SŁOWACJA' || rUp === 'SK' || rUp === 'SVK') return { label: 'SŁOWACJA', flag: '🇸🇰', dot: false, cls: baseCls, style: '' }
  if (rUp === 'CZECHY' || rUp === 'CZ') return { label: 'CZECHY', flag: '🇨🇿', dot: false, cls: baseCls, style: '' }
  if (rUp === 'WĘGRY' || rUp === 'HU' || rUp === 'HUN') return { label: 'WĘGRY', flag: '🇭🇺', dot: false, cls: baseCls, style: '' }
  if (rUp === 'POZA REGIONEM') {
    return { label: 'POZA REGIONEM', flag: '', dot: true, cls: '', style: 'background-color: rgba(239, 68, 68, 0.22); border-color: rgba(239, 68, 68, 0.58);' }
  }
  return { label: rUp, flag: '', dot: false, cls: '', style: 'background-color: rgba(59, 130, 246, 0.22); border-color: rgba(59, 130, 246, 0.58);' }
}

const getTicketCategoryPillStyle = (category) => {
  const cat = String(category || '').toLowerCase()
  if (cat.includes('awaria') || cat.includes('napraw') || cat.includes('repair')) return 'background-color: rgba(239, 68, 68, 0.20); border-color: rgba(239, 68, 68, 0.50);'
  if (cat.includes('przegl') || cat.includes('inspect') || cat.includes('udt')) return 'background-color: rgba(14, 165, 233, 0.20); border-color: rgba(14, 165, 233, 0.50);'
  if (cat.includes('uruchom') || cat.includes('commission')) return 'background-color: rgba(245, 158, 11, 0.22); border-color: rgba(245, 158, 11, 0.52);'
  return 'background-color: rgba(148, 163, 184, 0.18); border-color: rgba(148, 163, 184, 0.45);'
}

const getTicketStatusPillStyle = (status) => {
  const st = String(status || '').toLowerCase()
  if (st.includes('części') || st.includes('czesci') || st.includes('parts') || st.includes('wstrzym')) return 'background-color: rgba(245, 158, 11, 0.26); border-color: rgba(245, 158, 11, 0.62);'
  if (st.includes('realizac') || st.includes('nowe') || st.includes('open') || st.includes('awaria')) return 'background-color: rgba(239, 68, 68, 0.24); border-color: rgba(239, 68, 68, 0.60);'
  if (st.includes('wykonan') || st.includes('zrealizowan') || st.includes('rozlicz') || st.includes('closed')) return 'background-color: rgba(16, 185, 129, 0.24); border-color: rgba(16, 185, 129, 0.60);'
  return 'background-color: rgba(99, 102, 241, 0.24); border-color: rgba(99, 102, 241, 0.60);'
}

const emitCopy = (val, label) => {
  if (!val || val === '-') return
  navigator.clipboard?.writeText(String(val)).then(() => {
    emit('copy', label)
  })
}

const syncPairedCellScroll = (e, stationId) => {
  const top = e.target.scrollTop
  document.querySelectorAll(`[data-pair-scroll="${stationId}"]`).forEach(el => {
    if (el !== e.target) el.scrollTop = top
  })
}

const getExternalNavUrl = (s) => {
  if (!s) return ''
  const lat = parseFloat(String(s.gps_lat || '').replace(',', '.'))
  const lng = parseFloat(String(s.gps_lng || '').replace(',', '.'))
  if (!isNaN(lat) && !isNaN(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
  }
  const addr = [s.street, s.street_number, s.city, s.country].map(x => String(x || '').trim()).filter(Boolean).join(', ')
  if (addr) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}`
  }
  return ''
}

const getEosStationUrl = (qpRaw) => {
  const shortQp = getShortId(qpRaw)
  if (!shortQp || shortQp === '-' || !/^QP-\d+/i.test(shortQp)) return ''
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(shortQp)}`
}

const getStationLogisticsNote = (s) =>
  String(s?.logistics_info || s?.additional_info || s?.notes || '').trim()

const jumpToMap = (s) => {
  if (!s) return
  if (!s.gps_lat || !s.gps_lng || String(s.gps_lat).trim() === '') {
    emit('notify', 'Ten obiekt nie posiada jeszcze przypisanych współrzędnych GPS.')
    return
  }
  settingsStore.requestMapJump(s)
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.inner-cell-scroll::-webkit-scrollbar { width: 3px; }
.inner-cell-scroll::-webkit-scrollbar-track { background: transparent; }
.inner-cell-scroll::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.45); border-radius: 8px; }

:deep(.stations-m-tooltip-wrapper) { position: relative; display: inline-flex; align-items: center; justify-content: flex-start; cursor: help; min-width: 0; }
:deep(.stations-m-tooltip) {
  visibility: hidden; opacity: 0; transition: all 0.18s ease;
  pointer-events: none; position: absolute;
  bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%) translateY(4px);
  z-index: 99999; white-space: nowrap; background: #0f172a; color: #f8fafc;
  border: 1px solid rgba(148, 163, 184, 0.22);
  padding: 6px 12px; border-radius: 8px; font-size: 11px;
  box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.35); font-weight: 600;
}
:deep(.stations-m-tooltip::after) {
  content: ''; position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
  border-width: 5px; border-style: solid; border-color: #0f172a transparent transparent transparent;
}
:deep(.stations-m-tooltip-right) { left: auto; right: 0; transform: translateX(0) translateY(4px); }
:deep(.stations-m-tooltip-right::after) { left: auto; right: 15px; transform: translateX(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip) { visibility: visible; opacity: 1; transform: translateX(-50%) translateY(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-right) { transform: translateX(0) translateY(0); }

:deep(.stations-m-tooltip.stations-m-tooltip-bottom) {
  top: calc(100% + 6px); bottom: auto; transform: translateX(-50%) translateY(-4px);
}
:deep(.stations-m-tooltip-bottom::after) {
  bottom: 100%; top: auto; border-color: transparent transparent #0f172a transparent;
}
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-bottom) { transform: translateX(-50%) translateY(0); }

:deep(.stations-m-tooltip-left) { left: 0; right: auto; transform: translateX(0) translateY(4px); }
:deep(.stations-m-tooltip-left::after) { left: 15px; transform: translateX(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-left) { transform: translateX(0) translateY(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-bottom.stations-m-tooltip-left) { transform: translateX(0) translateY(0); }
</style>