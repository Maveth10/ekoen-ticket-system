<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[36000] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
      @click.self="closeModal"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-4xl overflow-hidden border flex flex-col max-h-[93dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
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
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ isEditing ? 'Edycja Kartoteki Magazynowej' : 'Nowy Asortyment / Pojazd' }}
              </h3>
              <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                Synchronizacja z Magazynem, Diagnozą i Wycenami CPQ
              </p>
            </div>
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
          class="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto custom-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- Datalisty podpowiedzi Ekoenergetyka -->
          <datalist id="simPartNamesList">
            <option v-for="n in nameSuggestions" :key="n" :value="n" />
          </datalist>
          <datalist id="simOriginsList">
            <option v-for="o in originSuggestions" :key="o" :value="o" />
          </datalist>

          <div class="grid grid-cols-12 gap-4">

            <!-- Kategoria -->
            <div class="col-span-12 sm:col-span-4">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Kategoria asortymentu</label>
              <select
                v-model="form.category"
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-extrabold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                :style="{ color: activeAccentHex }"
              >
                <option v-for="cat in CATEGORIES" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>

            <!-- SKU / Index + Auto-generator -->
            <div class="col-span-12 sm:col-span-3">
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">SKU / Index *</label>
                <button
                  v-if="!isEditing"
                  type="button"
                  @click="generateAutoSku"
                  class="text-[9.5px] font-black uppercase tracking-wider cursor-pointer hover:underline"
                  :style="{ color: activeAccentHex }"
                >
                  Generuj
                </button>
              </div>
              <input
                v-model="form.sku"
                required
                @input="form.sku = form.sku.toUpperCase()"
                placeholder="np. EEP-CCS2-250"
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-mono font-black uppercase focus:outline-none transition-colors"
                :class="[
                  isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800',
                  duplicateSkuHit ? '!border-amber-500' : ''
                ]"
              />
              <div v-if="duplicateSkuHit" class="text-[10px] font-bold text-amber-500 mt-1 truncate">
                Istnieje: {{ duplicateSkuHit.name }} (nadpisze wpis)
              </div>
            </div>

            <!-- Nazwa / Model -->
            <div class="col-span-12 sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Nazwa / Model *</label>
              <input
                v-model="form.name"
                list="simPartNamesList"
                required
                :placeholder="isVehicleCategory ? 'np. Renault Trafic Serwis' : 'np. Przewód ładowania CCS2 250A 5m (Axon Easy)'"
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-extrabold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <!-- Sekcja warunkowa: Pojazdy i Narzędzia pomiarowe -->
            <div
              v-if="form.category === 'Pojazdy' || form.category === 'Narzędzia'"
              class="col-span-12 grid grid-cols-12 gap-4 p-4 border rounded-2xl animate-fadeIn"
              :class="isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200/80'"
            >
              <div :class="isVehicleCategory ? 'col-span-12 sm:col-span-3' : 'col-span-12 sm:col-span-4'">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                  {{ isVehicleCategory ? 'Nr Rejestracyjny' : 'Nr seryjny (S/N)' }}
                </label>
                <input
                  v-model="dynamicIdentifier"
                  @input="dynamicIdentifier = $event.target.value.toUpperCase()"
                  :placeholder="isVehicleCategory ? 'np. FZ 12345' : 'np. SN-994021'"
                  class="sim-input w-full h-[40px] px-3.5 border rounded-xl text-xs font-mono font-black uppercase focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div v-if="isVehicleCategory" class="col-span-12 sm:col-span-3">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Typ nadwozia</label>
                <select
                  v-model="form.vehicle_type"
                  class="sim-input w-full h-[40px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                >
                  <option v-for="vt in ['Van / Bus', 'Osobowy', 'Kombi', 'Podnośnik koszowy', 'Inne']" :key="vt" :value="vt">{{ vt }}</option>
                </select>
              </div>

              <div :class="isVehicleCategory ? 'col-span-12 sm:col-span-2' : 'col-span-12 sm:col-span-4'">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Status</label>
                <select
                  v-model="form.service_status"
                  class="sim-input w-full h-[40px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                >
                  <option value="Sprawny">Sprawny</option>
                  <option value="W serwisie">W serwisie</option>
                  <option value="Uszkodzony">Uszkodzony</option>
                </select>
              </div>

              <div :class="isVehicleCategory ? 'col-span-12 sm:col-span-2' : 'col-span-12 sm:col-span-4'">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                  {{ isVehicleCategory ? 'Przegląd tech.' : 'Wzorcowanie / Kalibr.' }}
                </label>
                <input
                  type="date"
                  v-model="form.inspection_date"
                  class="sim-input w-full h-[40px] px-2.5 border rounded-xl text-xs font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                />
              </div>

              <div v-if="isVehicleCategory" class="col-span-12 sm:col-span-2">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Polisa OC/AC</label>
                <input
                  type="date"
                  v-model="form.insurance_date"
                  class="sim-input w-full h-[40px] px-2.5 border rounded-xl text-xs font-bold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                />
              </div>
            </div>

            <!-- J.M., Cena netto, Dostawca, Faktura -->
            <div class="col-span-6 sm:col-span-2">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">J.M.</label>
              <select
                v-model="form.unit"
                :disabled="isVehicleCategory"
                class="sim-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer disabled:opacity-50"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="szt.">szt.</option>
                <option value="mb">mb</option>
                <option value="kpl.">kpl.</option>
                <option value="op.">op.</option>
              </select>
            </div>

            <div class="col-span-6 sm:col-span-3">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Cena jedn. netto (PLN)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                v-model="form.price"
                placeholder="0.00"
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-black font-mono text-right focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <div class="col-span-12 sm:col-span-4">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Dostawca / Producent</label>
              <input
                type="text"
                v-model="form.origin"
                list="simOriginsList"
                placeholder="np. Ekoenergetyka-Polska"
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <div class="col-span-12 sm:col-span-3">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Nr Faktury / WZ</label>
              <input
                type="text"
                v-model="form.invoice"
                placeholder="Opcjonalnie..."
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold font-mono focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <!-- Stany magazynowe ZG + WAW jednocześnie (lub lokalizacja 1 szt. dla unikalnego S/N / Pojazdu) -->
            <template v-if="isUniqueItem">
              <div class="col-span-12 sm:col-span-4">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Baza przypisania (1 szt.)</label>
                <div
                  class="grid grid-cols-2 p-1 rounded-xl border h-[42px]"
                  :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                >
                  <button
                    type="button"
                    @click="activeWarehouse = 'ZG'"
                    class="rounded-lg text-xs font-black transition-all cursor-pointer"
                    :style="activeWarehouse === 'ZG' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                    :class="activeWarehouse === 'ZG' ? '' : 'text-slate-400'"
                  >Zielona Góra</button>
                  <button
                    type="button"
                    @click="activeWarehouse = 'WA'"
                    class="rounded-lg text-xs font-black transition-all cursor-pointer"
                    :style="activeWarehouse === 'WA' ? { backgroundColor: activeAccentHex, color: '#ffffff' } : {}"
                    :class="activeWarehouse === 'WA' ? '' : 'text-slate-400'"
                  >Warszawa</button>
                </div>
              </div>
            </template>

            <template v-else>
              <div class="col-span-4 sm:col-span-2">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Stan ZG</label>
                <input
                  type="number"
                  min="0"
                  v-model.number="form.zg_stock"
                  required
                  class="sim-input w-full h-[42px] px-2 border rounded-xl text-sm font-black font-mono text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div class="col-span-4 sm:col-span-2">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Stan WAW</label>
                <input
                  type="number"
                  min="0"
                  v-model.number="form.warsaw_stock"
                  required
                  class="sim-input w-full h-[42px] px-2 border rounded-xl text-sm font-black font-mono text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                />
              </div>

              <div class="col-span-4 sm:col-span-2">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Próg min.</label>
                <input
                  type="number"
                  min="0"
                  v-model.number="form.min_stock"
                  class="sim-input w-full h-[42px] px-2 border rounded-xl text-xs font-black font-mono text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                />
              </div>
            </template>

            <!-- Uwagi / Notatki -->
            <div :class="isUniqueItem ? 'col-span-12 sm:col-span-8' : 'col-span-12 sm:col-span-6'">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Uwagi / Kompatybilność</label>
              <input
                type="text"
                v-model="form.notes"
                placeholder="np. Kompatybilne z Axon Easy 120/180, Axon Side DLBS..."
                class="sim-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-medium focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              />
            </div>

          </div>
        </form>

        <!-- ============================================================ -->
        <!-- STOPKA                                                       -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-t flex items-center justify-between gap-2 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            v-if="isEditing && (form.sku || form.id)"
            type="button"
            @click="emit('delete', form.sku || form.id)"
            class="px-3 sm:px-4 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
            title="Usuń pozycję z katalogu"
          >
            <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            <span class="hidden sm:inline">Usuń pozycję</span>
          </button>
          <div v-else></div>

          <div class="flex items-center gap-2 ml-auto">
            <button
              type="button"
              @click="closeModal"
              class="px-4 sm:px-6 py-2.5 border font-extrabold rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
            >
              Anuluj
            </button>
            <button
              type="button"
              :disabled="!form.sku.trim() || !form.name.trim()"
              @click="handleSubmit"
              class="px-5 sm:px-7 py-2.5 text-white font-black rounded-xl text-xs uppercase tracking-widest shadow-md transition-all cursor-pointer disabled:opacity-45 hover:brightness-95"
              :style="{ backgroundColor: activeAccentHex }"
            >
              {{ isEditing ? 'Zapisz' : 'Dodaj pozycję' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import { useStorageStore } from '../stores/useStorageStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const CATEGORIES = [
  'Części zamienne',
  'Pojazdy',
  'Materiały eksploatacyjne',
  'Narzędzia',
  'Materiały biurowe',
  'Inne'
]

const EKO_PART_NAME_SUGGESTIONS = [
  'Przewód ładowania CCS2 250A 5m (Axon Easy)',
  'Przewód ładowania CCS2 350A chłodzony (SAT / Axon Side)',
  'Moduł mocy DC 30kW Ekoenergetyka',
  'Moduł mocy DC 40kW Ekoenergetyka',
  'Sterownik komunikacji PLC / EVCC',
  'Stycznik główny DC 500A',
  'Wyłącznik różnicowoprądowy RCD Typ B',
  'Czytnik kart RFID Mifare',
  'Panel dotykowy HMI stacji ładowania',
  'Filtr wentylacji szafy prostownikowej (kpl.)',
  'Zasilacz buforowy 24V DC',
  'Modem komunikacyjny LTE / Router przemysłowy'
]

const props = defineProps({
  show: { type: Boolean, default: false },
  isEditing: { type: Boolean, default: false },
  initialData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save', 'delete'])

const storageStore = useStorageStore()
const ticketsStore = useTicketsStore()
const offersStore = useOffersStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--sim-accent': activeAccentHex.value }))

const activeWarehouse = ref('ZG')

const defaultForm = () => ({
  id: '',
  sku: '',
  id_sku: '',
  name: '',
  category: 'Części zamienne',
  unit: 'szt.',
  price: '',
  origin: '',
  invoice: '',
  zg_stock: 0,
  warsaw_stock: 0,
  used_stock: 0,
  min_stock: 3,
  serial_number: '',
  vehicle_plate: '',
  vehicle_type: 'Van / Bus',
  service_status: 'Sprawny',
  inspection_date: '',
  insurance_date: '',
  notes: '',
  is_muted: false,
  mobile_muted: false
})

const form = ref(defaultForm())
const isVehicleCategory = computed(() => form.value.category === 'Pojazdy')

const dynamicIdentifier = computed({
  get: () => (isVehicleCategory.value ? form.value.vehicle_plate : form.value.serial_number),
  set: (val) => {
    if (isVehicleCategory.value) {
      form.value.vehicle_plate = val
      form.value.serial_number = ''
    } else {
      form.value.serial_number = val
      form.value.vehicle_plate = ''
    }
  }
})

const isUniqueItem = computed(() => {
  const cat = form.value.category
  const val = dynamicIdentifier.value
  return (cat === 'Pojazdy' || cat === 'Narzędzia') && val && String(val).trim().length > 0
})

const duplicateSkuHit = computed(() => {
  if (props.isEditing || !form.value.sku.trim()) return null
  const needle = form.value.sku.trim().toLowerCase()
  return (storageStore.parts || []).find(p => String(p.id_sku || p.sku || '').toLowerCase() === needle) || null
})

const nameSuggestions = computed(() => {
  if (isVehicleCategory.value) {
    return ['Renault Trafic Serwis', 'Volkswagen Crafter Serwis', 'Toyota Proace City', 'Skoda Octavia Combi', 'Ford Transit Custom']
  }
  if (form.value.category === 'Narzędzia') {
    return ['Miernik instalacji Sonel MPI-540', 'Tester stacji EV Sonel EVSE-01', 'Kamera termowizyjna FLIR', 'Klucz dynamometryczny izolowany VDE']
  }
  return EKO_PART_NAME_SUGGESTIONS
})

const originSuggestions = computed(() => {
  const set = new Set(['Ekoenergetyka-Polska', 'Magazyn Centralny ZG', 'TME', 'Farnell', 'Sonel', 'TIM S.A.'])
  ;(storageStore.parts || []).forEach(p => {
    if (p.origin && String(p.origin).trim()) set.add(String(p.origin).trim())
  })
  return Array.from(set)
})

const generateAutoSku = () => {
  const prefixMap = {
    'Części zamienne': 'EEP',
    Pojazdy: 'VEH',
    'Materiały eksploatacyjne': 'EKS',
    Narzędzia: 'NAR',
    'Materiały biurowe': 'BIU',
    Inne: 'MAG'
  }
  const pref = prefixMap[form.value.category] || 'PRT'
  const count = (storageStore.parts || []).length + 1
  const suffix = String(count).padStart(3, '0')
  let candidate = `${pref}-${suffix}`
  const existingSet = new Set((storageStore.parts || []).map(p => String(p.id_sku || p.sku || '').toUpperCase()))
  if (existingSet.has(candidate)) {
    candidate = `${pref}-${Date.now().toString().slice(-4)}`
  }
  form.value.sku = candidate
}

watch([isUniqueItem, activeWarehouse], ([unique, wh]) => {
  if (unique) {
    form.value.zg_stock = wh === 'ZG' ? 1 : 0
    form.value.warsaw_stock = wh === 'WA' ? 1 : 0
  }
})

watch(() => form.value.category, (newCat) => {
  if (newCat === 'Pojazdy') {
    form.value.unit = 'szt.'
    if (!form.value.service_status) form.value.service_status = 'Sprawny'
  } else if (newCat === 'Narzędzia' && !form.value.service_status) {
    form.value.service_status = 'Sprawny'
  }
})

watch(() => props.show, (newVal) => {
  if (!newVal) return
  if (props.isEditing && props.initialData) {
    const d = props.initialData
    const resolvedSku = d.id_sku || d.sku || ''
    form.value = {
      ...defaultForm(),
      ...d,
      sku: resolvedSku,
      id_sku: resolvedSku,
      zg_stock: Number(d.zg_stock) || 0,
      warsaw_stock: Number(d.warsaw_stock) || 0,
      min_stock: d.min_stock !== undefined && d.min_stock !== '' ? Number(d.min_stock) : 3
    }
    activeWarehouse.value = (form.value.warsaw_stock > 0 && form.value.zg_stock === 0) ? 'WA' : 'ZG'
  } else {
    form.value = defaultForm()
    activeWarehouse.value = 'ZG'
  }
})

const closeModal = () => emit('close')

// Natychmiastowe rozpropagowanie nowej/edytowanej części do Diagnozy i Ofert CPQ (0 ms)
const broadcastPartToCrossStores = (payload) => {
  if (payload.vehicle_plate) return

  // 1. Katalog w Zgłoszeniach (DiagnoseModal)
  if (Array.isArray(ticketsStore.partsCatalog)) {
    const idx = ticketsStore.partsCatalog.findIndex(p => String(p.sku || '').toLowerCase() === payload.id_sku.toLowerCase())
    const entry = {
      sku: payload.id_sku,
      name: payload.name,
      category: payload.category,
      used_total: Number(payload.used_stock) || 0,
      stocks: {
        ...(idx > -1 ? ticketsStore.partsCatalog[idx].stocks : {}),
        zg_stock: Number(payload.zg_stock) || 0,
        warsaw_stock: Number(payload.warsaw_stock) || 0
      }
    }
    if (idx > -1) ticketsStore.partsCatalog[idx] = entry
    else ticketsStore.partsCatalog.unshift(entry)
  }

  // 2. Części magazynowe w Kreatorze Ofert CPQ (OffersCreatorModal)
  if (Array.isArray(offersStore.warehouseParts)) {
    const wIdx = offersStore.warehouseParts.findIndex(w => String(w.code || '').toLowerCase() === payload.id_sku.toLowerCase())
    const whEntry = {
      id: `WH_${payload.id_sku}`,
      item_type: 'WAREHOUSE_PART',
      code: payload.id_sku,
      name: payload.name,
      category: payload.category,
      unit_price_pln: parseFloat(String(payload.price || '0').replace(',', '.')) || 0
    }
    if (wIdx > -1) offersStore.warehouseParts[wIdx] = whEntry
    else offersStore.warehouseParts.unshift(whEntry)
  }
}

const handleSubmit = () => {
  const cleanSku = form.value.sku.trim().toUpperCase()
  const cleanName = form.value.name.trim()
  if (!cleanSku || !cleanName) return

  const payload = {
    ...form.value,
    sku: cleanSku,
    id_sku: cleanSku,
    name: cleanName
  }

  if (!['Pojazdy', 'Narzędzia'].includes(payload.category)) {
    payload.inspection_date = ''
    payload.insurance_date = ''
    payload.service_status = ''
    payload.vehicle_type = ''
    payload.vehicle_plate = ''
    payload.serial_number = ''
  } else if (payload.category === 'Narzędzia') {
    payload.insurance_date = ''
    payload.vehicle_type = ''
    payload.vehicle_plate = ''
  } else if (payload.category === 'Pojazdy') {
    payload.serial_number = ''
    payload.unit = 'szt.'
  }

  if ((payload.category === 'Pojazdy' && payload.vehicle_plate) || (payload.category === 'Narzędzia' && payload.serial_number)) {
    payload.zg_stock = activeWarehouse.value === 'ZG' ? 1 : 0
    payload.warsaw_stock = activeWarehouse.value === 'WA' ? 1 : 0
  }

  broadcastPartToCrossStores(payload)
  emit('save', payload)
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') closeModal()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.sim-input:focus {
  border-color: var(--sim-accent);
}
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>