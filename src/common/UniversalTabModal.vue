<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[20500] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4 animate-fadeIn pointer-events-auto font-sans"
      :style="accentVars"
      @click.self="$emit('close')"
    >
      <div
        class="rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border flex flex-col max-h-[90vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="activeDropdownId = null"
      >
        <!-- Nagłówek -->
        <div
          class="px-6 py-4 border-b flex justify-between items-center shrink-0"
          :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50/80 border-slate-100'"
        >
          <h3 class="text-sm font-black uppercase tracking-widest">
            {{ isEditing ? 'EDYCJA ZAKŁADKI (FILTRA)' : 'STWÓRZ NOWĄ ZAKŁADKĘ (FILTR)' }}
          </h3>
          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer"
            :class="isDark ? 'text-slate-400 hover:bg-slate-800 hover:text-white' : 'text-slate-400 hover:bg-slate-200/60 hover:text-slate-700'"
          >✕</button>
        </div>

        <!-- Zawartość -->
        <div class="p-6 space-y-5 overflow-y-auto modal-custom-scrollbar flex-1">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
            <div class="md:col-span-2">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">NAZWA ZAKŁADKI NA PASKU *</label>
              <input
                ref="nameInput"
                v-model="form.name"
                @keydown.enter.prevent="submitTab"
                type="text"
                placeholder="Wpisz nazwę filtru..."
                class="tab-focus-input w-full border rounded-xl px-4 py-3 text-sm font-bold focus:outline-none shadow-2xs transition-colors"
                :class="isDark ? 'bg-slate-950/70 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
              />
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2">KOLOR KAFELKA</label>
              <div
                class="flex items-center gap-2 border rounded-xl p-1.5 shadow-2xs"
                :class="isDark ? 'bg-slate-950/70 border-slate-700' : 'bg-white border-slate-200'"
              >
                <input type="color" v-model="form.color" class="w-8 h-8 rounded-lg border-none bg-transparent cursor-pointer p-0 shrink-0" />
                <input
                  type="text"
                  v-model="form.color"
                  maxlength="7"
                  class="w-full border-none bg-transparent text-xs font-mono font-black uppercase focus:outline-none"
                  :class="isDark ? 'text-slate-200' : 'text-slate-700'"
                />
              </div>
              <div class="flex items-center gap-1.5 mt-2">
                <button
                  v-for="sw in quickColorSwatches"
                  :key="sw"
                  type="button"
                  @click="form.color = sw"
                  class="w-4 h-4 rounded-full border border-black/15 cursor-pointer transition-transform hover:scale-110"
                  :class="String(form.color || '').toLowerCase() === sw.toLowerCase() ? 'ring-2 ring-offset-1 ring-slate-400' : ''"
                  :style="{ backgroundColor: sw }"
                ></button>
              </div>
            </div>
          </div>

          <!-- Wybór ikony (Wbudowane + Szybki Batch Iconify) -->
          <div
            class="border rounded-2xl p-4 space-y-3"
            :class="isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200/80'"
          >
            <div class="flex justify-between items-center">
              <label class="text-[10px] font-black uppercase tracking-widest text-slate-400">WYBIERZ IKONĘ FILTRA</label>
              <span
                class="p-1.5 border rounded-xl flex items-center justify-center"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                :style="{ color: form.color || activeAccentHex }"
                v-html="decodeBase64Icon(form.iconPreviewBase64)"
              ></span>
            </div>

            <div
              class="tab-focus-input relative flex items-center border rounded-xl shadow-2xs transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
            >
              <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input
                type="text"
                v-model="iconSearchQuery"
                placeholder="Szukaj ikony (np. bolt, car, tool, alert, klucz, auto)..."
                class="w-full pl-2.5 pr-8 py-2 text-xs font-semibold bg-transparent focus:outline-none"
                :class="isDark ? 'text-slate-200 placeholder:text-slate-500' : 'text-slate-700'"
              />
              <button
                v-if="iconSearchQuery"
                type="button"
                @click="clearIconSearch"
                class="mr-2.5 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
                title="Wyczyść wyszukiwanie ikon"
              >✕</button>
            </div>

            <div class="grid grid-cols-6 sm:grid-cols-8 gap-2 max-h-40 overflow-y-auto modal-custom-scrollbar p-1">
              <div
                v-if="isIconSearching"
                class="col-span-full text-center text-xs font-bold text-slate-400 py-5 uppercase tracking-widest animate-pulse"
              >
                Wyszukiwanie ikon...
              </div>

              <div
                v-else-if="iconSearchQuery.trim() && displayedIcons.length === 0"
                class="col-span-full text-center text-xs font-bold text-slate-400 py-5"
              >
                {{ iconSearchError || 'Brak pasujących ikon — spróbuj innego słowa (np. bolt, wrench, user).' }}
              </div>

              <template v-else>
                <button
                  v-for="icon in displayedIcons"
                  :key="icon.name"
                  type="button"
                  @click="selectIcon(icon)"
                  :title="icon.name"
                  class="group p-2.5 rounded-xl cursor-pointer flex items-center justify-center transition-all border"
                  :class="form.selectedIconName === icon.name
                    ? 'border-2'
                    : (isDark ? 'border-slate-700 bg-slate-900 hover:border-slate-500 text-slate-400 hover:text-slate-100' : 'border-slate-200 bg-white hover:border-slate-400 text-slate-500 hover:text-slate-800')"
                  :style="form.selectedIconName === icon.name
                    ? { borderColor: activeAccentHex, backgroundColor: hexToRgba(activeAccentHex, 0.14), color: activeAccentHex }
                    : {}"
                  v-html="icon.svg"
                ></button>
              </template>
            </div>
          </div>

          <!-- Warunki filtrowania -->
          <div
            class="p-5 rounded-2xl border shadow-2xs space-y-3"
            :class="isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <label class="block text-[10px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
              WARUNKI FILTROWANIA DLA ZAKŁADKI (Opcjonalnie)
            </label>
            <div class="flex flex-col gap-2 w-full">
              <div v-for="(q, idx) in searchQueries" :key="q.id" class="flex items-center gap-3 w-full">
                <div class="relative shrink-0 min-w-[100px]">
                  <div
                    @click.stop="idx !== 0 ? toggleLogicDropdown(q.id) : null"
                    :style="getLogicStyle(q.logic, idx)"
                    class="rounded-2xl px-3 text-[11px] font-black uppercase tracking-widest flex items-center justify-center h-[40px] transition-all select-none border"
                    :class="idx === 0 ? 'pointer-events-none' : 'cursor-pointer'"
                  >
                    {{ idx === 0 ? 'ZAWIERA' : (q.logic === 'NOT' ? 'WYKLUCZ' : q.logic === 'OR' ? 'LUB' : 'ORAZ') }}
                  </div>

                  <div
                    v-show="activeDropdownId === q.id && idx !== 0"
                    @click.stop
                    class="absolute top-full left-0 mt-1.5 w-full border rounded-2xl shadow-xl z-[220] overflow-hidden"
                    :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                  >
                    <div
                      @click.stop="setLogic(q, 'AND')"
                      class="px-3 py-2.5 flex items-center justify-center text-[10px] font-black cursor-pointer border-b"
                      :class="isDark ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50'"
                      :style="{ color: activeAccentHex }"
                    >ORAZ</div>
                    <div
                      @click.stop="setLogic(q, 'OR')"
                      class="px-3 py-2.5 flex items-center justify-center text-[10px] font-black cursor-pointer border-b"
                      :class="isDark ? 'text-slate-300 border-slate-800 hover:bg-slate-800' : 'text-slate-500 border-slate-100 hover:bg-slate-50'"
                    >LUB</div>
                    <div
                      @click.stop="setLogic(q, 'NOT')"
                      class="px-3 py-2.5 flex items-center justify-center text-[10px] font-black text-red-500 cursor-pointer"
                      :class="isDark ? 'hover:bg-rose-950/60' : 'hover:bg-red-50'"
                    >WYKLUCZ</div>
                  </div>
                </div>

                <div
                  class="tab-focus-input relative flex-1 flex items-center border rounded-xl overflow-hidden transition-colors h-[40px]"
                  :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                >
                  <div class="flex items-center justify-center pl-4 w-9 h-full shrink-0 text-slate-400">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                  </div>
                  <input
                    v-model="q.text"
                    @keydown.enter.prevent="submitTab"
                    type="text"
                    placeholder="Wpisz szukaną frazę..."
                    class="w-full pl-3 pr-3 py-2 text-xs font-bold focus:outline-none bg-transparent h-full border-none"
                    :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-700'"
                  />
                </div>

                <button
                  v-if="idx > 0"
                  type="button"
                  @click="searchQueries.splice(idx, 1)"
                  class="p-2 text-slate-400 hover:text-rose-500 transition-colors shrink-0 h-[40px] flex items-center justify-center cursor-pointer"
                >
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                </button>
              </div>

              <button
                type="button"
                @click="searchQueries.push({ id: 'd_' + Date.now(), logic: 'AND', text: '' })"
                class="text-[11px] font-black border rounded-2xl py-2.5 px-5 w-max flex items-center justify-center gap-2 transition-all mt-1 cursor-pointer"
                :class="isDark
                  ? 'text-slate-300 bg-slate-900 border-slate-700 hover:border-slate-500'
                  : 'text-slate-500 hover:text-slate-700 bg-white border-slate-200 hover:border-slate-300'"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                <span>Dodaj warunek wyszukiwania</span>
              </button>
            </div>
          </div>
        </div>

        <!-- Stopka -->
        <div
          class="p-5 border-t shrink-0 flex gap-3"
          :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200'"
        >
          <button
            type="button"
            @click="$emit('close')"
            class="flex-1 border font-bold py-3.5 rounded-xl text-xs uppercase tracking-widest transition-colors shadow-2xs cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'"
          >
            Anuluj
          </button>
          <button
            type="button"
            :disabled="!form.name || !form.name.trim()"
            @click="submitTab"
            class="flex-1 text-white font-black py-3.5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-md cursor-pointer disabled:opacity-45 hover:brightness-95"
            :style="{ backgroundColor: activeAccentHex }"
          >
            Zapisz zakładkę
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

const ICONIFY_HOSTS = [
  'https://api.iconify.design',
  'https://api.simplesvg.com',
  'https://api.unisvg.com'
]

const PL_TO_EN_HINTS = {
  auto: 'car',
  samochód: 'car',
  samochod: 'car',
  klucz: 'wrench',
  narzędzia: 'tools',
  narzedzia: 'tools',
  serwis: 'wrench',
  uwaga: 'alert',
  alarm: 'alert',
  błąd: 'alert-circle',
  blad: 'alert-circle',
  awaria: 'zap-off',
  piorun: 'bolt',
  prąd: 'bolt',
  prad: 'bolt',
  stacja: 'ev-station',
  ładowarka: 'charging-pile',
  ladowarka: 'charging-pile',
  kalendarz: 'calendar',
  zegar: 'clock',
  czas: 'clock',
  użytkownik: 'user',
  uzytkownik: 'user',
  technik: 'user-cog',
  osoba: 'user',
  mapa: 'map-pin',
  lokalizacja: 'map-pin',
  faktura: 'file-invoice',
  oferta: 'file-text',
  dokument: 'file-text',
  pieniądze: 'coins',
  pieniadze: 'coins',
  euro: 'currency-euro',
  części: 'package',
  czesci: 'package',
  magazyn: 'warehouse',
  paczka: 'package',
  telefon: 'phone',
  flaga: 'flag',
  gwiazdka: 'star',
  dom: 'home',
  firma: 'building'
}

const props = defineProps({
  show: Boolean,
  isEditing: Boolean,
  form: { type: Object, required: true },
  searchQueries: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'save'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const hexToRgba = (hex, alpha) => {
  const clean = String(hex || '#58b347').replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map(x => x + x).join('') : clean, 16)
  if (isNaN(num)) return `rgba(88, 179, 71, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const accentVars = computed(() => ({ '--tm-accent': activeAccentHex.value }))

const quickColorSwatches = computed(() => [
  activeAccentHex.value, '#0284c7', '#7c3aed', '#f59e0b', '#ef4444', '#0d9488', '#475569'
])

const BUILTIN_ICONS = [
  { name: 'builtin:list', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>' },
  { name: 'builtin:bolt', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>' },
  { name: 'builtin:alert', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' },
  { name: 'builtin:wrench', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>' },
  { name: 'builtin:star', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>' },
  { name: 'builtin:check', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>' },
  { name: 'builtin:clock', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>' },
  { name: 'builtin:flag', rawSvg: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>' }
].map(it => ({
  ...it,
  svg: it.rawSvg.replace('w-6 h-6', 'w-5 h-5')
}))

const nameInput = ref(null)
const activeDropdownId = ref(null)
const iconSearchQuery = ref('')
const isIconSearching = ref(false)
const iconSearchError = ref('')
const iconList = ref([])

let searchTimeout = null
let activeAbortCtrl = null
let latestSearchSeq = 0

const displayedIcons = computed(() =>
  iconSearchQuery.value.trim() ? iconList.value : BUILTIN_ICONS
)

const encodeSvgToB64 = (svgStr) => window.btoa(unescape(encodeURIComponent(svgStr)))

const cancelPendingSearch = () => {
  if (searchTimeout) {
    clearTimeout(searchTimeout)
    searchTimeout = null
  }
  if (activeAbortCtrl) {
    activeAbortCtrl.abort()
    activeAbortCtrl = null
  }
}

const clearIconSearch = () => {
  cancelPendingSearch()
  latestSearchSeq++
  iconSearchQuery.value = ''
  iconList.value = []
  iconSearchError.value = ''
  isIconSearching.value = false
}

// Fetch z automatycznym przełączeniem na zapasowy serwer Iconify w razie limitu / błędu
const fetchIconifyJsonWithFallback = async (pathAndQuery, signal) => {
  let lastErr = null
  for (const host of ICONIFY_HOSTS) {
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
    try {
      const resp = await fetch(`${host}${pathAndQuery}`, { signal })
      if (resp.ok) return await resp.json()
    } catch (err) {
      if (err?.name === 'AbortError') throw err
      lastErr = err
    }
  }
  throw lastErr || new Error('Brak odpowiedzi z serwerów Iconify')
}

// Jednolita wyszukiwarka reagująca na każdą zmianę tekstu (wpisywanie, kasowanie, wklejanie)
watch(iconSearchQuery, (rawVal) => {
  cancelPendingSearch()
  const rawTrimmed = String(rawVal || '').toLowerCase().trim()
  const seq = ++latestSearchSeq

  if (!rawTrimmed) {
    iconList.value = []
    iconSearchError.value = ''
    isIconSearching.value = false
    return
  }

  isIconSearching.value = true
  iconSearchError.value = ''

  searchTimeout = setTimeout(async () => {
    const ctrl = new AbortController()
    activeAbortCtrl = ctrl
    const timeoutGuard = setTimeout(() => ctrl.abort(), 7000)

    try {
      const mappedQuery = PL_TO_EN_HINTS[rawTrimmed] || rawTrimmed
      const preferredPrefixes = 'lucide,tabler,mdi,ph,solar,carbon,heroicons'

      let searchData = await fetchIconifyJsonWithFallback(
        `/search?query=${encodeURIComponent(mappedQuery)}&limit=32&prefixes=${preferredPrefixes}`,
        ctrl.signal
      )

      // Jeśli w głównych zestawach nic nie znaleziono, przeszukaj wszystkie kolekcje Iconify
      if (!searchData?.icons?.length) {
        searchData = await fetchIconifyJsonWithFallback(
          `/search?query=${encodeURIComponent(mappedQuery)}&limit=32`,
          ctrl.signal
        )
      }

      if (seq !== latestSearchSeq) return

      const iconsFound = Array.isArray(searchData?.icons) ? searchData.icons : []
      if (iconsFound.length === 0) {
        iconList.value = []
        return
      }

      // Grupowanie ikon po prefiksie -> 1 zbiorcze zapytanie JSON na kolekcję zamiast 24 osobnych zapytań SVG
      const byPrefix = new Map()
      iconsFound.forEach(fullName => {
        const [prefix, name] = String(fullName).split(':')
        if (!prefix || !name) return
        if (!byPrefix.has(prefix)) byPrefix.set(prefix, [])
        byPrefix.get(prefix).push(name)
      })

      const batchPromises = Array.from(byPrefix.entries()).map(async ([prefix, names]) => {
        const jsonPack = await fetchIconifyJsonWithFallback(
          `/${prefix}.json?icons=${encodeURIComponent(names.join(','))}`,
          ctrl.signal
        )
        return { prefix, jsonPack }
      })

      const settledPacks = await Promise.allSettled(batchPromises)
      if (seq !== latestSearchSeq) return

      const svgByFullName = new Map()
      settledPacks.forEach(res => {
        if (res.status !== 'fulfilled' || !res.value?.jsonPack) return
        const { prefix, jsonPack } = res.value
        const defaultW = jsonPack.width || 24
        const defaultH = jsonPack.height || 24

        const resolveIconData = (iconKey) => {
          if (jsonPack.icons?.[iconKey]) return jsonPack.icons[iconKey]
          const alias = jsonPack.aliases?.[iconKey]
          if (alias?.parent && jsonPack.icons?.[alias.parent]) {
            return { ...jsonPack.icons[alias.parent], ...alias }
          }
          return null
        }

        const requestedNames = byPrefix.get(prefix) || []
        requestedNames.forEach(name => {
          const item = resolveIconData(name)
          if (!item?.body) return
          const left = item.left ?? jsonPack.left ?? 0
          const top = item.top ?? jsonPack.top ?? 0
          const w = item.width ?? defaultW
          const h = item.height ?? defaultH
          const viewBox = `${left} ${top} ${w} ${h}`

          svgByFullName.set(`${prefix}:${name}`, {
            name: `${prefix}:${name}`,
            svg: `<svg class="w-5 h-5 transition-colors" viewBox="${viewBox}" fill="currentColor">${item.body}</svg>`,
            rawSvg: `<svg class="w-6 h-6" viewBox="${viewBox}" fill="currentColor">${item.body}</svg>`
          })
        })
      })

      iconList.value = iconsFound.map(fn => svgByFullName.get(fn)).filter(Boolean)
    } catch (err) {
      if (seq !== latestSearchSeq) return
      if (err?.name !== 'AbortError') {
        iconList.value = []
        iconSearchError.value = 'Chwilowy problem z połączeniem do bazy ikon — wpisz frazę ponownie.'
      }
    } finally {
      clearTimeout(timeoutGuard)
      if (seq === latestSearchSeq) {
        isIconSearching.value = false
      }
    }
  }, 300)
})

watch(() => props.show, (isOpen) => {
  clearIconSearch()
  if (isOpen) {
    if (!props.form.iconPreviewBase64) {
      props.form.iconPreviewBase64 = encodeSvgToB64(BUILTIN_ICONS[0].rawSvg)
      props.form.selectedIconName = BUILTIN_ICONS[0].name
    }
    if (!props.isEditing && (!props.form.color || props.form.color === '#58b347')) {
      props.form.color = activeAccentHex.value
    }
    nextTick(() => nameInput.value?.focus())
  }
})

const selectIcon = (iconObj) => {
  if (!iconObj?.rawSvg) return
  props.form.selectedIconName = iconObj.name
  props.form.iconPreviewBase64 = encodeSvgToB64(iconObj.rawSvg)
}

const submitTab = () => {
  if (!props.form?.name || !props.form.name.trim()) return
  emit('save', { form: props.form, queries: props.searchQueries })
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  cancelPendingSearch()
})

const toggleLogicDropdown = (id) => {
  activeDropdownId.value = activeDropdownId.value === id ? null : id
}
const setLogic = (q, logic) => {
  q.logic = logic
  activeDropdownId.value = null
}

const getLogicStyle = (logic, idx) => {
  if (idx === 0 || (logic !== 'NOT' && logic !== 'OR')) {
    return {
      backgroundColor: hexToRgba(activeAccentHex.value, isDark.value ? 0.18 : 0.12),
      color: activeAccentHex.value,
      borderColor: hexToRgba(activeAccentHex.value, 0.38)
    }
  }
  if (logic === 'NOT') {
    return {
      backgroundColor: isDark.value ? 'rgba(239, 68, 68, 0.16)' : '#fef2f2',
      color: '#ef4444',
      borderColor: isDark.value ? 'rgba(239, 68, 68, 0.4)' : '#fecaca'
    }
  }
  return {
    backgroundColor: isDark.value ? '#1e293b' : '#f8fafc',
    color: isDark.value ? '#cbd5e1' : '#64748b',
    borderColor: isDark.value ? '#334155' : '#e2e8f0'
  }
}

const decodeBase64Icon = (b64) => {
  if (!b64) return ''
  const str = String(b64).trim()
  if (str.startsWith('<svg')) return str.replace('w-6 h-6', 'w-5 h-5')
  try {
    return decodeURIComponent(escape(window.atob(str))).replace('w-6 h-6', 'w-5 h-5')
  } catch (_) {
    return ''
  }
}
</script>

<style scoped>
.tab-focus-input:focus,
.tab-focus-input:focus-within {
  border-color: var(--tm-accent);
}
.modal-custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.modal-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>