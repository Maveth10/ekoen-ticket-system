<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 animate-fadeIn font-sans"
      :style="accentVars"
      @click.self="$emit('close')"
    >
      <div
        class="rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden border flex flex-col max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="showFleetDropdown = false"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK                                                     -->
        <!-- ============================================================ -->
        <div
          class="px-6 py-4 border-b flex items-center justify-between shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0 font-black text-xs text-white shadow-xs"
              :style="{ backgroundColor: form.zone_color || activeAccentHex, borderColor: 'rgba(255,255,255,0.2)' }"
            >
              {{ techInitials }}
            </div>
            <div>
              <h3 class="text-sm font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ isEditMode ? 'Edycja Danych Serwisanta' : 'Rejestracja Serwisanta' }}
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Kadry, uprawnienia SEP, skrót harmonogramu i przypisane auta z floty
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

        <!-- ============================================================ -->
        <!-- FORMULARZ                                                    -->
        <!-- ============================================================ -->
        <form
          @submit.prevent="submit"
          class="p-6 overflow-y-auto custom-scrollbar flex-1 space-y-4"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <div class="grid grid-cols-12 gap-4">

            <!-- Imię i Nazwisko + Telefon -->
            <div class="col-span-12 sm:col-span-7">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">IMIĘ I NAZWISKO *</label>
              <input
                ref="nameInput"
                v-model="form.name"
                @input="nameError = false"
                type="text"
                required
                placeholder="np. Jan Kowalski"
                class="tech-input w-full border rounded-xl px-4 py-2.5 text-sm font-extrabold focus:outline-none transition-colors"
                :class="[
                  isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800',
                  nameError ? '!border-rose-500' : ''
                ]"
              />
            </div>

            <div class="col-span-12 sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">TELEFON SŁUŻBOWY</label>
              <input
                v-model="form.phone"
                type="tel"
                placeholder="+48 600 000 000"
                class="tech-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold focus:outline-none transition-colors h-[42px]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
              />
            </div>

            <!-- Kolor operacyjny + Klawisz skrótu -->
            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">KOLOR STREFY I GRAFIKU</label>
              <div
                class="flex items-center justify-between gap-2 border rounded-xl px-3 h-[42px]"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <div class="flex items-center gap-2">
                  <input type="color" v-model="form.zone_color" class="w-7 h-7 rounded-lg border-none bg-transparent cursor-pointer p-0 shrink-0" />
                  <span class="text-xs font-mono font-black uppercase" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ form.zone_color }}
                  </span>
                </div>
                <div class="flex items-center gap-1">
                  <button
                    v-for="sw in ['#3b82f6', '#58b347', '#8b5cf6', '#f59e0b', '#ef4444', '#0d9488']"
                    :key="sw"
                    type="button"
                    @click="form.zone_color = sw"
                    class="w-3.5 h-3.5 rounded-full border border-black/15 cursor-pointer hover:scale-110 transition-transform"
                    :style="{ backgroundColor: sw }"
                  ></button>
                </div>
              </div>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">KLAWISZ SKRÓTU</label>
                <span v-if="shortcutConflictOwner" class="text-[9.5px] font-bold text-amber-500 truncate">
                  Zajęty: {{ shortcutConflictOwner }}
                </span>
              </div>
              <div
                class="tech-input relative flex items-center border rounded-xl transition-all h-[42px] overflow-hidden"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <div class="pl-3 pr-2 text-slate-400 pointer-events-none">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/><path d="M14 8h.01"/><path d="M18 8h.01"/><path d="M7 16h10"/></svg>
                </div>
                <input
                  type="text"
                  :value="isRecordingShortcut ? 'WCIŚNIJ KOMBINACJĘ...' : form.shortcut_key"
                  readonly
                  placeholder="Kliknij, aby przypisać..."
                  @focus="isRecordingShortcut = true"
                  @blur="isRecordingShortcut = false"
                  @keydown="onShortcutKeydown"
                  class="w-full pr-8 py-2 text-xs font-mono font-black uppercase bg-transparent border-none focus:outline-none cursor-pointer"
                  :class="isRecordingShortcut ? 'text-amber-500' : (isDark ? 'text-slate-200 placeholder:text-slate-500' : 'text-slate-700 placeholder:text-slate-400')"
                />
                <button
                  v-if="form.shortcut_key"
                  @click="form.shortcut_key = ''"
                  type="button"
                  class="absolute right-2.5 text-slate-400 hover:text-rose-500 text-xs font-black cursor-pointer"
                >✕</button>
              </div>
            </div>

            <!-- POJAZDY ZINTEGROWANE Z BAZĄ FLOTY (storageStore) -->
            <div class="col-span-12 relative" @click.stop>
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">
                  POJAZDY SERWISOWE (Z FLOTY MAGAZYNU)
                </label>
                <select
                  v-model="form.car_category"
                  class="text-[10px] font-black uppercase tracking-wider rounded-lg px-2 py-0.5 border outline-none cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                >
                  <option value="Osobowy">Kat.: Osobowy</option>
                  <option value="Van / Bus">Kat.: Van / Bus</option>
                  <option value="Kombi">Kat.: Kombi</option>
                  <option value="Podnośnik koszowy">Kat.: Podnośnik</option>
                </select>
              </div>

              <!-- Pigułki wybranych rejestracji + pole dopisywania -->
              <div
                class="tech-input min-h-[44px] p-1.5 border rounded-xl flex items-center flex-wrap gap-1.5 transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                @click="plateInputRef?.focus(); showFleetDropdown = true"
              >
                <span
                  v-for="(pl, pIdx) in selectedPlates"
                  :key="pl"
                  class="px-2.5 py-1 rounded-lg text-xs font-mono font-black flex items-center gap-1.5 border"
                  :style="{ backgroundColor: `${activeAccentHex}16`, borderColor: `${activeAccentHex}40`, color: activeAccentHex }"
                >
                  <span>{{ pl }}</span>
                  <button type="button" @click.stop="removePlate(pIdx)" class="hover:text-rose-500 cursor-pointer">✕</button>
                </span>

                <input
                  ref="plateInputRef"
                  v-model="plateDraft"
                  @focus="showFleetDropdown = true"
                  @input="onPlateDraftInput"
                  @keydown.enter.prevent="commitPlateDraft"
                  @keydown.backspace="onPlateBackspace"
                  type="text"
                  :placeholder="selectedPlates.length === 0 ? 'Wybierz z floty poniżej lub wpisz nr rej...' : 'Dodaj kolejny...'"
                  class="flex-1 min-w-[150px] bg-transparent px-2 py-1 text-xs font-mono font-bold uppercase focus:outline-none"
                  :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
                />
              </div>

              <!-- Lista pojazdów z bazy magazynowej -->
              <div
                v-if="showFleetDropdown && fleetVehicles.length > 0"
                class="absolute left-0 right-0 top-full mt-1.5 rounded-2xl border shadow-2xl z-40 max-h-48 overflow-y-auto custom-scrollbar divide-y"
                :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
              >
                <div class="px-3.5 py-1.5 text-[9.5px] font-black uppercase tracking-widest text-slate-400">
                  Dostępne pojazdy w module Magazyn i Flota ({{ fleetVehicles.length }})
                </div>
                <button
                  v-for="veh in fleetVehicles"
                  :key="veh.plate"
                  type="button"
                  @mousedown.prevent="toggleFleetVehicle(veh)"
                  class="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                  :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="font-mono font-black" :style="{ color: selectedPlates.includes(veh.plate) ? activeAccentHex : '' }">
                      {{ selectedPlates.includes(veh.plate) ? '✓ ' : '' }}{{ veh.plate }}
                    </span>
                    <span class="text-slate-400 truncate">{{ veh.name }}</span>
                  </div>
                  <span
                    class="px-2 py-0.5 rounded text-[9.5px] font-bold border shrink-0"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                  >
                    {{ veh.type }}
                  </span>
                </button>
              </div>
            </div>

            <!-- WAŻNOŚĆ SEP + KONIEC UMOWY -->
            <div class="col-span-12 sm:col-span-6">
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">WAŻNOŚĆ UPRAWNIEŃ SEP</label>
                <div class="flex items-center gap-1">
                  <button
                    type="button"
                    @click=" bumpDateYears('sep_expiry', 5)"
                    class="px-1.5 py-0.5 rounded text-[9px] font-black border cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'"
                    title="Ustaw datę +5 lat od dziś"
                  >+5 lat</button>
                </div>
              </div>
              <input
                v-model="form.sep_expiry"
                type="date"
                class="tech-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none cursor-pointer transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
              />
              <div v-if="sepStatusBadge" class="text-[10px] font-bold mt-1" :class="sepStatusBadge.cls">
                {{ sepStatusBadge.text }}
              </div>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <div class="flex items-center justify-between mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">KONIEC UMOWY / BADAŃ</label>
                <button
                  type="button"
                  @click="bumpDateYears('contract_expiry', 1)"
                  class="px-1.5 py-0.5 rounded text-[9px] font-black border cursor-pointer transition-colors"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'"
                  title="Ustaw datę +1 rok od dziś"
                >+1 rok</button>
              </div>
              <input
                v-model="form.contract_expiry"
                type="date"
                class="tech-input w-full border rounded-xl px-3.5 py-2.5 text-xs font-bold focus:outline-none cursor-pointer transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
              />
            </div>

          </div>
        </form>

        <!-- ============================================================ -->
        <!-- STOPKA / PRZYCISKI AKCJI                                     -->
        <!-- ============================================================ -->
        <div
          class="px-6 py-4 border-t flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <button
            v-if="isEditMode"
            @click="$emit('delete', form.id)"
            type="button"
            class="px-3.5 py-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Usuń pracownika"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
            <span>Usuń</span>
          </button>

          <div class="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              @click="$emit('close')"
              class="px-5 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
            >
              Anuluj
            </button>

            <button
              @click="submit"
              :disabled="isSaving || !form.name.trim()"
              type="button"
              class="px-6 py-2.5 text-white font-black uppercase tracking-widest rounded-xl text-xs transition-all shadow-md disabled:opacity-45 cursor-pointer hover:brightness-95"
              :style="{ backgroundColor: activeAccentHex }"
            >
              {{ isSaving ? 'Zapisywanie...' : (isEditMode ? 'Zapisz modyfikacje' : 'Zarejestruj serwisanta') }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useMapStore } from '../stores/useMapStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const props = defineProps({
  show: Boolean,
  techData: { type: Object, default: null }
})

const emit = defineEmits(['close', 'save', 'delete'])

const techniciansStore = useTechniciansStore()
const storageStore = useStorageStore()
const mapStore = useMapStore()
const scheduleStore = useScheduleStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--tech-accent': activeAccentHex.value }))

const isSaving = ref(false)
const nameError = ref(false)
const isRecordingShortcut = ref(false)
const showFleetDropdown = ref(false)
const nameInput = ref(null)
const plateInputRef = ref(null)
const selectedPlates = ref([])
const plateDraft = ref('')

const getDefaultForm = () => ({
  id: '',
  name: '',
  zone_color: '#3b82f6',
  shortcut_key: '',
  phone: '',
  car_plate: '',
  car_category: 'Osobowy',
  sep_expiry: '',
  contract_expiry: ''
})

const form = ref(getDefaultForm())
const isEditMode = computed(() => Boolean(form.value.id))

const techInitials = computed(() => {
  const clean = form.value.name.trim()
  if (!clean) return '+'
  const parts = clean.split(/\s+/)
  return parts.length >= 2
    ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    : clean.slice(0, 2).toUpperCase()
})

const formatDateForInput = (dStr) => {
  if (!dStr) return ''
  const str = String(dStr).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10)
  const d = new Date(str)
  if (isNaN(d.getTime())) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

// Pojazdy pobrane na żywo z modułu Magazyn i Flota
const fleetVehicles = computed(() => {
  const out = []
  const seen = new Set()
  ;(storageStore.parts || []).forEach(p => {
    const isVeh = p.category === 'Pojazdy' || Boolean(p.vehicle_plate)
    if (!isVeh) return
    const plate = String(p.vehicle_plate || p.id_sku || p.sku || '').trim().toUpperCase()
    if (!plate || seen.has(plate)) return
    seen.add(plate)
    out.push({
      plate,
      name: p.name || 'Pojazd serwisowy',
      type: p.vehicle_type || 'Osobowy'
    })
  })
  return out
})

const syncCarPlateString = () => {
  form.value.car_plate = selectedPlates.value.join(', ')
}

const addPlateToken = (raw) => {
  const clean = String(raw || '').replace(/,/g, '').trim().toUpperCase()
  if (!clean) return
  if (!selectedPlates.value.includes(clean)) {
    selectedPlates.value.push(clean)
    const fleetHit = fleetVehicles.value.find(v => v.plate === clean)
    if (fleetHit?.type) form.value.car_category = fleetHit.type
    syncCarPlateString()
  }
}

const removePlate = (idx) => {
  selectedPlates.value.splice(idx, 1)
  syncCarPlateString()
}

const toggleFleetVehicle = (veh) => {
  const idx = selectedPlates.value.indexOf(veh.plate)
  if (idx > -1) {
    selectedPlates.value.splice(idx, 1)
  } else {
    selectedPlates.value.push(veh.plate)
    if (veh.type) form.value.car_category = veh.type
  }
  syncCarPlateString()
}

const commitPlateDraft = () => {
  if (!plateDraft.value.trim()) return
  addPlateToken(plateDraft.value)
  plateDraft.value = ''
}

const onPlateDraftInput = () => {
  if (plateDraft.value.includes(',') || plateDraft.value.endsWith('  ')) {
    commitPlateDraft()
  }
}

const onPlateBackspace = () => {
  if (!plateDraft.value && selectedPlates.value.length > 0) {
    selectedPlates.value.pop()
    syncCarPlateString()
  }
}

// Sprawdzanie kolizji skrótu klawiszowego z innym serwisantem
const shortcutConflictOwner = computed(() => {
  const key = String(form.value.shortcut_key || '').trim().toUpperCase()
  if (!key) return ''
  const pool = techniciansStore.technicians?.length ? techniciansStore.technicians : (mapStore.techs || [])
  const hit = pool.find(t =>
    String(t.id) !== String(form.value.id) &&
    String(t.shortcut_key || '').trim().toUpperCase() === key
  )
  return hit ? hit.name : ''
})

// Status ważności SEP
const sepStatusBadge = computed(() => {
  if (!form.value.sep_expiry) return null
  const diffDays = Math.ceil((new Date(form.value.sep_expiry).getTime() - Date.now()) / 86400000)
  if (diffDays < 0) return { text: `Uprawnienia wygasły (${Math.abs(diffDays)} dni temu)`, cls: 'text-rose-500' }
  if (diffDays <= 45) return { text: `Wygasają za ${diffDays} dni`, cls: 'text-amber-500' }
  return { text: `Aktywne (jeszcze ${diffDays} dni)`, cls: 'text-emerald-500' }
})

const bumpDateYears = (fieldKey, yearsToAdd) => {
  const base = form.value[fieldKey] ? new Date(form.value[fieldKey]) : new Date()
  if (isNaN(base.getTime())) return
  base.setFullYear(base.getFullYear() + yearsToAdd)
  form.value[fieldKey] = formatDateForInput(base)
}

watch(() => props.show, (isOpen) => {
  if (!isOpen) return
  isSaving.value = false
  nameError.value = false
  showFleetDropdown.value = false
  plateDraft.value = ''

  if (!storageStore.parts?.length && storageStore.fetchStorageData) {
    storageStore.fetchStorageData(true)
  }

  if (props.techData) {
    const rawPlates = String(props.techData.car_plate || '')
      .split(',')
      .map(s => s.trim().toUpperCase())
      .filter(Boolean)
    selectedPlates.value = rawPlates

    form.value = {
      id: props.techData.id || '',
      name: props.techData.name || '',
      zone_color: props.techData.zone_color || props.techData.color || '#3b82f6',
      shortcut_key: props.techData.shortcut_key || '',
      phone: props.techData.phone || '',
      car_plate: rawPlates.join(', '),
      car_category: props.techData.car_category || 'Osobowy',
      sep_expiry: formatDateForInput(props.techData.sep_expiry),
      contract_expiry: formatDateForInput(props.techData.contract_expiry)
    }
  } else {
    selectedPlates.value = []
    form.value = getDefaultForm()
  }

  nextTick(() => nameInput.value?.focus())
})

const onShortcutKeydown = (e) => {
  e.preventDefault()
  e.stopPropagation()

  const { key, ctrlKey, altKey, shiftKey, metaKey } = e
  if (['Control', 'Shift', 'Alt', 'Meta', 'Dead', 'CapsLock', 'Tab'].includes(key)) return

  if (key === 'Escape') {
    isRecordingShortcut.value = false
    e.target.blur()
    return
  }

  if (key === 'Backspace' || key === 'Delete') {
    form.value.shortcut_key = ''
    isRecordingShortcut.value = false
    e.target.blur()
    return
  }

  const keys = []
  if (ctrlKey || metaKey) keys.push('Ctrl')
  if (altKey) keys.push('Alt')
  if (shiftKey) keys.push('Shift')

  let displayKey = key.length === 1 ? key.toUpperCase() : key
  if (displayKey === ' ') displayKey = 'Space'

  keys.push(displayKey)
  form.value.shortcut_key = keys.join('+').toUpperCase()
  isRecordingShortcut.value = false
  e.target.blur()
}

// Natychmiastowa synchronizacja serwisanta we wszystkich otwartych modułach (0 ms)
const broadcastTechAcrossStores = (techPayload) => {
  const normalized = {
    ...techPayload,
    id: techPayload.id || `TECH_TMP_${Date.now()}`,
    color: techPayload.zone_color
  }

  const upsertIn = (arr) => {
    if (!Array.isArray(arr)) return
    const idx = arr.findIndex(t =>
      (t.id && String(t.id) === String(normalized.id)) ||
      String(t.name || '').toLowerCase() === String(normalized.name).toLowerCase()
    )
    if (idx > -1) arr[idx] = { ...arr[idx], ...normalized }
    else arr.push(normalized)
  }

  upsertIn(mapStore.techs)
  upsertIn(scheduleStore.techList)
  upsertIn(storageStore.techs)
}

const submit = () => {
  if (plateDraft.value.trim()) commitPlateDraft()
  const cleanName = form.value.name.trim()
  if (!cleanName) {
    nameError.value = true
    nameInput.value?.focus()
    return
  }

  isSaving.value = true
  const payload = { ...form.value, name: cleanName }
  broadcastTechAcrossStores(payload)
  emit('save', payload)

  setTimeout(() => { isSaving.value = false }, 800)
}

const handleGlobalKeydown = (e) => {
  if (!props.show || isRecordingShortcut.value) return
  if (e.key === 'Escape') {
    if (showFleetDropdown.value) {
      showFleetDropdown.value = false
      return
    }
    emit('close')
  }
}

onMounted(() => window.addEventListener('keydown', handleGlobalKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleGlobalKeydown))
</script>

<style scoped>
.tech-input:focus,
.tech-input:focus-within {
  border-color: var(--tech-accent);
}
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>