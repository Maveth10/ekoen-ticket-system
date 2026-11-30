<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[3000] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-fadeIn font-sans"
      :style="accentVars"
      @click.self="$emit('close')"
    >
      <div
        class="rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border flex flex-col max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="showNameSuggestions = false"
      >
        <!-- Nagłówek w ujednoliconym stylu Ekoen -->
        <div
          class="px-6 py-4 border-b flex justify-between items-center shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="flex items-center gap-3">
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
            <div>
              <h3 class="text-sm font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ form.id ? 'Edycja Kontrahenta CRM' : 'Nowy Kontrahent w Bazie CRM' }}
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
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
            class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- Formularz -->
        <form
          @submit.prevent="submit"
          class="p-6 space-y-5 overflow-y-auto client-custom-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- Nazwa klienta + inteligentne podpowiedzi ze stacji i ofert -->
          <div class="relative" @click.stop>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">NAZWA FIRMY / OPERATORA *</label>
              <span
                v-if="autoFilledHint"
                class="text-[10px] font-black px-2 py-0.5 rounded-full"
                :style="{ backgroundColor: `${activeAccentHex}18`, color: activeAccentHex }"
              >
                ✓ Podpowiedziano dane kontaktowe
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
              placeholder="Np. EKOEN Sp. z o.o., ORLEN S.A., Miejskie Zakłady Komunikacyjne..."
            />

            <!-- Ostrzeżenie, gdy wpisano nazwę istniejącego klienta przy dodawaniu nowego -->
            <div
              v-if="existingDuplicateClient && !form.id"
              class="mt-2 p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
              :class="isDark ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'"
            >
              <span class="font-bold">Klient „{{ existingDuplicateClient.name }}” istnieje już w bazie CRM.</span>
              <button
                type="button"
                @click="applyClientSuggestion(existingDuplicateClient)"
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

          <!-- Kontakt i Telefon -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                type="text"
                class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-bold font-mono focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
                placeholder="+48 600 000 000"
              />
            </div>
          </div>

          <!-- E-mail i SLA z szybkimi pigułkami -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">E-MAIL</label>
              <input
                v-model="form.email"
                type="email"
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
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">ABONAMENT SERWISOWY (MRR PLN)</label>
              <input
                v-model.number="form.mrr"
                type="number"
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
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">NOTATKI / NIP / ADRES ROZLICZENIOWY</label>
            <textarea
              v-model="form.notes"
              rows="3"
              class="cfm-input w-full border rounded-xl px-4 py-2.5 text-xs font-medium focus:outline-none transition-colors resize-none client-custom-scrollbar"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
              placeholder="Warunki umowy, NIP, adres fakturowania, zasady wejścia na obiekty..."
            ></textarea>
          </div>
        </form>

        <!-- Stopka -->
        <div
          class="px-6 py-4 border-t shrink-0 flex justify-end gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <button
            @click="$emit('close')"
            type="button"
            class="px-6 py-2.5 border font-extrabold rounded-xl text-xs uppercase tracking-widest transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            Anuluj
          </button>
          <button
            @click="submit"
            type="button"
            :disabled="!form.name.trim()"
            class="px-7 py-2.5 text-white font-black rounded-xl text-xs uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-45 hover:brightness-95"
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
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const props = defineProps({
  show: Boolean,
  clientData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save'])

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

const defaultForm = () => ({
  id: '',
  name: '',
  contact_person: '',
  phone: '',
  email: '',
  sla_hours: '48H',
  mrr: 0,
  color_hex: activeAccentHex.value,
  notes: ''
})

const form = ref(defaultForm())

const existingDuplicateClient = computed(() => {
  const hit = findClientByName(form.value.name)
  return (hit && hit.inCrm) ? hit : null
})

const linkedStationsCount = computed(() => {
  const hit = findClientByName(form.value.name)
  return hit?.stationsCount || 0
})

const nameSuggestions = computed(() => {
  const q = form.value.name.trim()
  const list = suggestClients(q, 10)
  // Na górze operatorzy wykryci w sys_stations/ofertach, których nie ma jeszcze w sys_clients
  return [...list].sort((a, b) => Number(a.inCrm) - Number(b.inCrm) || (b.stationsCount - a.stationsCount))
})

const onNameInput = () => {
  showNameSuggestions.value = true
  autoFilledHint.value = false
  const hit = findClientByName(form.value.name)
  if (hit && !hit.inCrm) {
    if (!form.value.contact_person && hit.contact_person) { form.value.contact_person = hit.contact_person; autoFilledHint.value = true }
    if (!form.value.email && hit.email) { form.value.email = hit.email; autoFilledHint.value = true }
    if (!form.value.phone && hit.phone) { form.value.phone = hit.phone; autoFilledHint.value = true }
    if (!form.value.notes && (hit.nip || hit.address)) {
      form.value.notes = [hit.nip ? `NIP: ${hit.nip}` : '', hit.address].filter(Boolean).join(' • ')
      autoFilledHint.value = true
    }
  }
}

const applyClientSuggestion = (cand) => {
  showNameSuggestions.value = false
  form.value = {
    id: cand.inCrm ? (cand.id || '') : '',
    name: cand.name || '',
    contact_person: cand.contact_person || '',
    phone: cand.phone || '',
    email: cand.email || '',
    sla_hours: cand.sla_hours || '48H',
    mrr: cand.mrr || 0,
    color_hex: cand.color_hex || activeAccentHex.value,
    notes: cand.notes || [cand.nip ? `NIP: ${cand.nip}` : '', cand.address].filter(Boolean).join(' • ')
  }
  autoFilledHint.value = true
}

watch(() => props.show, (isOpen) => {
  if (!isOpen) return
  ensureReferenceData()
  showNameSuggestions.value = false
  autoFilledHint.value = false

  if (props.clientData) {
    form.value = {
      id: props.clientData.id || '',
      name: props.clientData.name || '',
      contact_person: props.clientData.contact_person || props.clientData.contactPerson || '',
      phone: props.clientData.phone || '',
      email: props.clientData.email || '',
      sla_hours: props.clientData.sla_hours || props.clientData.sla || '48H',
      mrr: Number(props.clientData.mrr) || 0,
      color_hex: props.clientData.color_hex || props.clientData.color || activeAccentHex.value,
      notes: props.clientData.notes || ''
    }
  } else {
    form.value = defaultForm()
  }

  nextTick(() => nameInput.value?.focus())
})

const submit = () => {
  const cleanName = form.value.name.trim()
  if (!cleanName) return

  const payload = {
    ...form.value,
    name: cleanName,
    color: form.value.color_hex, // wymagane przez saveClientToBase w Code.gs
    color_hex: form.value.color_hex
  }

  // Natychmiastowa aktualizacja we wszystkich otwartych store'ach przed odpowiedzią serwera
  broadcastClientUpdate(payload)
  emit('save', payload)
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.cfm-input:focus {
  border-color: var(--cfm-accent);
}
.client-custom-scrollbar::-webkit-scrollbar { width: 5px; }
.client-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.client-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>