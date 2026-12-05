<template>
  <div
    v-if="show"
    :style="accentCssVars"
    class="fixed inset-0 z-[25000] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4 md:p-6 animate-fadeIn"
    @click.self="$emit('close')"
  >
    <div
      class="w-full max-w-4xl h-[93dvh] sm:h-auto max-h-[93dvh] sm:max-h-[92vh] border rounded-t-3xl sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden"
      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
    >

      <!-- NAGŁÓWEK MODALA -->
      <div
        class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="w-10 h-10 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-xs shrink-0"
            :style="{ backgroundColor: form.zone_color || activeAccentHex }"
          >
            {{ getInitials(form.name) }}
          </div>
          <div class="min-w-0">
            <h3 class="text-xs sm:text-base font-black uppercase tracking-wider truncate">
              {{ isEditing ? `Edycja: ${form.name}` : 'Nowy pracownik serwisu' }}
            </h3>
            <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 truncate">
              Dane kontaktowe, pojazd, uprawnienia i mierniki
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="$emit('close')"
          class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer hover:text-red-500"
          :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-400 hover:bg-red-50'"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>

      <!-- MOBILNY PRZEŁĄCZNIK 3 SEKCJI (< 640px — BRAK DŁUGIEGO PRZEWIJANIA) -->
      <div
        class="sm:hidden px-3.5 py-2 border-b shrink-0"
        :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
      >
        <div
          class="grid grid-cols-3 p-1 rounded-xl border gap-1"
          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
        >
          <button
            type="button"
            @click="mobileFormSection = 'BASIC'"
            class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
            :class="mobileFormSection === 'BASIC'
              ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
              : 'text-slate-400'"
          >
            Dane i Auto
          </button>
          <button
            type="button"
            @click="mobileFormSection = 'CERTS'"
            class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
            :class="mobileFormSection === 'CERTS'
              ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
              : 'text-slate-400'"
          >
            Uprawn. ({{ certifications.length }})
          </button>
          <button
            type="button"
            @click="mobileFormSection = 'METERS'"
            class="py-1.5 px-2 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
            :class="mobileFormSection === 'METERS'
              ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
              : 'text-slate-400'"
          >
            Mierniki ({{ meters.length }})
          </button>
        </div>
      </div>

      <!-- TREŚĆ FORMULARZA -->
      <form
        id="tech-form-modal"
        novalidate
        @submit.prevent="handleSubmit"
        class="flex-1 overflow-y-auto modal-scrollbar p-3.5 sm:p-6 space-y-4 sm:space-y-6"
        :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
      >

        <!-- SEKCJA 1: DANE PODSTAWOWE, FLOTA I KOLOR STREFY -->
        <div
          class="border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
            mobileFormSection !== 'BASIC' ? 'hidden sm:block' : ''
          ]"
        >
          <div
            class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5"
            :class="isDark ? 'border-slate-800' : 'border-slate-100'"
          >
            <span class="text-[11px] font-black uppercase tracking-widest text-slate-400">1. Dane osobowe, pojazd i strefa</span>
            <div class="flex items-center gap-3 flex-wrap">
              <!-- Przełącznik statusu aktywności w systemie (tylko role zarządzające) -->
              <div
                v-if="canManage"
                class="flex p-0.5 rounded-xl border"
                :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-100 border-slate-200'"
              >
                <button
                  type="button"
                  @click="form.is_active = 'TAK'"
                  class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
                  :class="form.is_active !== 'NIE'
                    ? 'bg-[var(--acc)] text-white shadow-2xs'
                    : 'text-slate-400 hover:text-slate-600'"
                >
                  Aktywny
                </button>
                <button
                  type="button"
                  @click="form.is_active = 'NIE'"
                  class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-all"
                  :class="form.is_active === 'NIE'
                    ? 'bg-amber-500 text-white shadow-2xs'
                    : 'text-slate-400 hover:text-slate-600'"
                >
                  Archiwalny
                </button>
              </div>

              <div class="flex items-center gap-2">
                <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">Kolor:</label>
                <input v-model="form.zone_color" type="color" class="w-7 h-7 rounded-lg border border-slate-500/30 cursor-pointer p-0.5 bg-transparent" />
                <button
                  type="button"
                  @click="form.zone_color = activeAccentHex"
                  class="text-[9.5px] font-extrabold uppercase px-2 py-1 rounded-lg border cursor-pointer hover:border-[var(--acc)] text-[var(--acc)]"
                  :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'"
                  title="Przywróć kolor domyślny"
                >
                  Domyślny
                </button>
              </div>
            </div>
          </div>

          <div
            v-if="form.is_active === 'NIE'"
            class="px-3.5 py-2.5 rounded-xl border text-[11px] font-bold flex items-center gap-2"
            :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'"
          >
            <span>Pracownik oznaczony jako archiwalny — jest ukryty w Harmonogramie i bieżących listach wyboru, ale jego rozliczenia, naprawy i statystyki pozostają w historii.</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div class="sm:col-span-2 lg:col-span-1">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Imię i Nazwisko *</label>
              <input
                ref="nameInputRef"
                v-model="form.name"
                type="text"
                required
                placeholder="np. Andrzej Kusoski"
                :class="[inputClass, nameMissingError ? '!border-rose-500' : '']"
                class="font-extrabold"
                @input="nameMissingError = false"
              />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Telefon służbowy</label>
              <input v-model="form.phone" type="tel" inputmode="tel" placeholder="np. +48 500 600 700" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Adres E-mail</label>
              <input v-model="form.email" type="email" placeholder="imie.nazwisko@ekoen.pl" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nr rejestracyjny auta</label>
              <input v-model="form.car_plate" type="text" placeholder="np. FZ 12345 / WE 9876A" :class="inputClass" class="font-mono font-black uppercase" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Model / Kategoria pojazdu</label>
              <input v-model="form.car_category" type="text" placeholder="np. Bus serwisowy / Caddy" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miasto bazowe / Strefa</label>
              <input v-model="form.base_city" type="text" placeholder="np. Warszawa / Zielona Góra" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Umowa ważna do ( puste = nieokr. )</label>
              <input v-model="form.contract_expiry" type="date" :class="inputClass" class="font-bold" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Skrót klawiszowy / Kod</label>
              <input v-model="form.shortcut_key" type="text" maxlength="8" placeholder="np. AK / JF" :class="inputClass" class="font-mono font-bold uppercase" />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Notatka kadrowa</label>
              <input v-model="form.notes" type="text" placeholder="Dodatkowe informacje..." :class="inputClass" class="font-medium" />
            </div>
          </div>
        </div>

        <!-- SEKCJA 2: NIELIMITOWANY REJESTR UPRAWNIEŃ, BADAŃ I CERTYFIKATÓW -->
        <div
          class="border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-4"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
            mobileFormSection !== 'CERTS' ? 'hidden sm:block' : ''
          ]"
        >
          <div
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3"
            :class="isDark ? 'border-slate-800' : 'border-slate-100'"
          >
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-[var(--acc)]">
                2. Uprawnienia, badania i certyfikaty ({{ certifications.length }})
              </span>
              <p class="text-[10.5px] font-medium text-slate-400 mt-0.5">
                Brak limitu pozycji — kliknij szablon poniżej lub dodaj dowolne własne uprawnienie.
              </p>
            </div>
            <button
              type="button"
              @click="addCertRow('INNE')"
              class="h-8 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all shrink-0 w-fit"
            >
              + Dodaj puste pole
            </button>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="preset in CERT_PRESETS.filter(p => p.category !== 'INNE')"
              :key="preset.category"
              type="button"
              @click="addCertRow(preset.category)"
              class="px-2.5 py-1 rounded-lg border text-[10px] font-extrabold transition-all hover:scale-[1.02] cursor-pointer"
              :class="getCategoryMeta(preset.category, isDark).badgeClass"
            >
              {{ preset.label }}
            </button>
          </div>

          <div v-if="certifications.length === 0" class="py-6 text-center rounded-xl border border-dashed border-slate-500/30 text-xs font-semibold text-slate-400">
            Brak wpisanych uprawnień — kliknij jeden z przycisków powyżej (np. + SEP E, + Badania lekarskie), aby dodać pierwsze uprawnienie.
          </div>

          <div v-else class="space-y-2.5">
            <div
              v-for="(cert, idx) in certifications"
              :key="cert.uid"
              class="p-3 rounded-xl border space-y-2.5 transition-colors"
              :class="isDark
                ? (idx % 2 === 0 ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-800 border-slate-700')
                : (idx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/65 border-slate-300/90')"
            >
              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                <div class="sm:col-span-3">
                  <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Typ</label>
                  <select v-model="cert.category" @change="onPresetCategoryChange(cert)" :class="subInputClass" class="font-extrabold">
                    <option v-for="p in CERT_PRESETS" :key="p.category" :value="p.category">{{ p.shortLabel }}</option>
                  </select>
                </div>

                <div class="sm:col-span-4">
                  <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa uprawnienia / badania</label>
                  <input v-model="cert.name" type="text" placeholder="np. SEP E Grupa 1 / UDT..." :class="subInputClass" class="font-bold" />
                </div>

                <div class="sm:col-span-5 flex items-end gap-2">
                  <div class="flex-1 min-w-0">
                    <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Numer uprawnień / dokumentu</label>
                    <input v-model="cert.number" type="text" :placeholder="getCategoryMeta(cert.category).placeholderNum" :class="subInputClass" class="font-mono font-extrabold" />
                  </div>
                  <button
                    type="button"
                    @click="certifications.splice(idx, 1)"
                    class="h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:text-red-500 hover:border-red-400"
                    :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-400'"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pt-0.5">
                <div class="sm:col-span-6">
                  <input
                    v-model="cert.scope"
                    type="text"
                    placeholder="Zakres / uwagi (np. do i powyżej 1 kV + pomiary ochronne)..."
                    class="w-full h-8 px-3 rounded-lg border text-[11px] font-medium outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                  />
                </div>

                <div class="sm:col-span-4 flex items-center gap-2">
                  <span class="text-[9.5px] font-black uppercase text-slate-400 shrink-0">Ważne do:</span>
                  <input
                    v-model="cert.expiry"
                    type="date"
                    :disabled="cert.indefinite"
                    class="flex-1 h-8 px-2.5 rounded-lg border disabled:opacity-45 text-[11px] font-bold outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <div class="sm:col-span-2 flex items-center sm:justify-end">
                  <label class="inline-flex items-center gap-1.5 text-[10.5px] font-extrabold cursor-pointer select-none" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    <input v-model="cert.indefinite" type="checkbox" class="rounded accent-[var(--acc)] cursor-pointer" />
                    <span>Bezterminowe</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- SEKCJA 3: MIERNIKI SERWISOWE I WZORCOWANIE -->
        <div
          class="border rounded-2xl p-4 sm:p-5 shadow-2xs space-y-3.5"
          :class="[
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
            mobileFormSection !== 'METERS' ? 'hidden sm:block' : ''
          ]"
        >
          <div
            class="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5"
            :class="isDark ? 'border-slate-800' : 'border-slate-100'"
          >
            <div>
              <span class="text-[11px] font-black uppercase tracking-widest text-slate-400">
                3. Przypisane mierniki i wzorcowanie ({{ meters.length }})
              </span>
              <p class="text-[10.5px] font-medium text-slate-400">
                Śledzenie terminów kalibracji mierników (np. Sonel MPI-540, adapter EVSE-01).
              </p>
            </div>
            <button
              type="button"
              @click="addMeterRow"
              class="h-8 px-3 rounded-xl border hover:border-[var(--acc)] hover:text-[var(--acc)] text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-700'"
            >
              + Dodaj miernik
            </button>
          </div>

          <div v-if="meters.length > 0" class="space-y-2">
            <div
              v-for="(mtr, mIdx) in meters"
              :key="mtr.uid"
              class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end p-3 rounded-xl border"
              :class="isDark
                ? (mIdx % 2 === 0 ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-800 border-slate-700')
                : (mIdx % 2 === 0 ? 'bg-white border-slate-200' : 'bg-slate-200/65 border-slate-300/90')"
            >
              <div class="sm:col-span-4">
                <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Model miernika / adaptera</label>
                <input v-model="mtr.name" type="text" placeholder="np. Sonel MPI-540 + EVSE-01" :class="subInputClass" class="font-bold" />
              </div>
              <div class="sm:col-span-3">
                <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Numer seryjny (S/N)</label>
                <input v-model="mtr.serial" type="text" placeholder="np. KF230914" :class="subInputClass" class="font-mono font-extrabold" />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Nr świadectwa</label>
                <input v-model="mtr.cert_number" type="text" placeholder="Opcjonalnie" :class="subInputClass" class="font-mono font-semibold" />
              </div>
              <div class="sm:col-span-3 flex items-end gap-1.5">
                <div class="flex-1 min-w-0">
                  <label class="block text-[9.5px] font-black uppercase text-slate-400 mb-1">Wzorcowanie do</label>
                  <input v-model="mtr.calibration_expiry" type="date" :class="subInputClass" class="font-bold" />
                </div>
                <button
                  type="button"
                  @click="meters.splice(mIdx, 1)"
                  class="h-9 w-9 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:text-red-500"
                  :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-400' : 'border-slate-200 bg-white text-slate-400'"
                >✕</button>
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
          v-if="canManage && isEditing && props.techData?.id"
          type="button"
          @click="$emit('delete', props.techData.id)"
          class="h-10 px-3 sm:px-4 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors shrink-0"
          :class="isDark ? 'border-red-500/35 bg-red-500/15 text-red-300 hover:bg-red-500/25' : 'border-red-200 bg-red-50 hover:bg-red-100 text-red-600'"
          title="Usuń pracownika"
        >
          <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          <span class="hidden sm:inline">Usuń pracownika</span>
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
            form="tech-form-modal"
            class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all"
            :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.30)}` }"
          >
            {{ isEditing ? 'Zapisz zmiany' : 'Dodaj pracownika' }}
          </button>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { isTechActive } from '../stores/useTechniciansStore'
import { useModalIntelligence } from '../composables/useModalIntelligence'
import {
  CERT_PRESETS,
  getCategoryMeta,
  toIsoDateInput,
  getTechCertifications,
  getTechMeters,
  buildEnrichedTechPayload
} from '../composables/techCredentials'

const props = defineProps({
  show: { type: Boolean, default: false },
  techData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save', 'delete'])

const { isDark, canManage, activeAccentHex, accentCssVars, hexWithAlpha } = useModalIntelligence()

const inputClass = computed(() => [
  'w-full h-10 px-3.5 rounded-xl border text-xs outline-none focus:border-[var(--acc)] transition-colors',
  isDark.value ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'
])

const subInputClass = computed(() => [
  'w-full h-9 px-3 rounded-xl border text-xs outline-none focus:border-[var(--acc)] transition-colors',
  isDark.value ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
])

const isEditing = computed(() => Boolean(props.techData && (props.techData.id || props.techData.name)))

const defaultForm = () => ({
  name: '',
  phone: '',
  email: '',
  car_plate: '',
  car_category: '',
  base_city: '',
  contract_expiry: '',
  zone_color: activeAccentHex.value,
  shortcut_key: '',
  notes: '',
  is_active: 'TAK'
})

const form = ref(defaultForm())
const certifications = ref([])
const meters = ref([])
const mobileFormSection = ref('BASIC')
const nameInputRef = ref(null)
const nameMissingError = ref(false)

let uidSeq = 1
const makeUid = (pfx) => `${pfx}_${Date.now()}_${uidSeq++}`

watch(() => props.show, (visible) => {
  if (!visible) return
  mobileFormSection.value = 'BASIC'
  nameMissingError.value = false
  const t = props.techData
  if (t) {
    form.value = {
      name: t.name || '',
      phone: t.phone || '',
      email: t.email || '',
      car_plate: t.car_plate || '',
      car_category: t.car_category || '',
      base_city: t.base_city || t.region || '',
      contract_expiry: toIsoDateInput(t.contract_expiry),
      zone_color: t.zone_color || t.color || activeAccentHex.value,
      shortcut_key: t.shortcut_key || '',
      notes: t.notes || '',
      is_active: isTechActive(t) ? 'TAK' : 'NIE'
    }
    certifications.value = getTechCertifications(t).map(c => ({ ...c }))
    meters.value = getTechMeters(t).map(m => ({ ...m }))
  } else {
    form.value = defaultForm()
    certifications.value = [
      {
        uid: makeUid('cert'),
        category: 'SEP_E',
        name: 'SEP E — Eksploatacja (Gr. 1)',
        number: '',
        scope: 'Urządzenia i instalacje do i powyżej 1 kV + pomiary',
        expiry: '',
        indefinite: false
      }
    ]
    meters.value = []
  }
})

const getInitials = (name) => {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return '+'
}

const addCertRow = (category = 'INNE') => {
  const meta = getCategoryMeta(category)
  certifications.value.push({
    uid: makeUid('cert'),
    category,
    name: meta.defaultName || '',
    number: '',
    scope: meta.defaultScope || '',
    expiry: '',
    indefinite: false
  })
}

const onPresetCategoryChange = (cert) => {
  const meta = getCategoryMeta(cert.category)
  if (!cert.name || CERT_PRESETS.some(p => p.defaultName === cert.name)) {
    cert.name = meta.defaultName
  }
  if (!cert.scope && meta.defaultScope) {
    cert.scope = meta.defaultScope
  }
}

const addMeterRow = () => {
  meters.value.push({
    uid: makeUid('mtr'),
    name: '',
    serial: '',
    cert_number: '',
    calibration_expiry: ''
  })
}

const handleSubmit = () => {
  const cleanName = String(form.value.name || '').trim()
  if (!cleanName) {
    mobileFormSection.value = 'BASIC'
    nameMissingError.value = true
    nextTick(() => nameInputRef.value?.focus())
    return
  }

  const base = {
    ...(props.techData ? JSON.parse(JSON.stringify(props.techData)) : {}),
    name: cleanName,
    phone: String(form.value.phone || '').trim(),
    email: String(form.value.email || '').trim(),
    car_plate: String(form.value.car_plate || '').trim().toUpperCase(),
    car_category: String(form.value.car_category || '').trim(),
    base_city: String(form.value.base_city || '').trim(),
    contract_expiry: form.value.contract_expiry || '',
    zone_color: form.value.zone_color || activeAccentHex.value,
    shortcut_key: String(form.value.shortcut_key || '').trim().toUpperCase(),
    notes: String(form.value.notes || '').trim()
  }

  const activeFlag = form.value.is_active === 'NIE' ? 'NIE' : 'TAK'
  const fullPayload = {
    ...buildEnrichedTechPayload(base, certifications.value, meters.value),
    is_active: activeFlag
  }
  emit('save', fullPayload)
}
</script>

<style scoped>
.modal-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.modal-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
</style>