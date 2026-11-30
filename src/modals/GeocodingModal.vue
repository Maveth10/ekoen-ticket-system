<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      class="fixed inset-0 z-[3200] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4 animate-fadeIn font-sans"
    >
      <div
        class="rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border flex flex-col transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <!-- Nagłówek -->
        <div
          class="px-6 py-4 border-b flex justify-between items-center"
          :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{
                backgroundColor: `${activeAccentHex}18`,
                borderColor: `${activeAccentHex}35`,
                color: activeAccentHex
              }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>
            </div>
            <div>
              <h3 class="font-black text-sm uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                Geokodowanie Stacji QP
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Automatyczne wyznaczanie współrzędnych GPS z adresów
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

        <!-- Zawartość i podgląd braków ze store'a -->
        <div
          class="p-6 space-y-4"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <p class="text-xs font-medium leading-relaxed" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
            System wyszuka adresy (miasto oraz ulicę) w bazie OpenStreetMap i zapisze wyliczone współrzędne <span class="font-mono font-bold">LAT / LNG</span> bezpośrednio w tabeli stacji.
          </p>

          <!-- Karty liczników -->
          <div class="grid grid-cols-2 gap-3">
            <div
              class="p-3.5 rounded-2xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">Wszystkie braki GPS</div>
              <div class="text-xl font-black font-mono mt-1" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ totalCount || missingGpsPreview.total }} <span class="text-xs font-bold text-slate-400">QP</span>
              </div>
              <div v-if="missingGpsPreview.withAddress > 0" class="text-[10px] font-bold mt-0.5" :style="{ color: activeAccentHex }">
                Posiada adres: {{ missingGpsPreview.withAddress }} stacji
              </div>
            </div>

            <div
              class="p-3.5 rounded-2xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="text-[10px] font-black uppercase tracking-wider text-slate-400">Zaznaczone w tabeli</div>
              <div class="text-xl font-black font-mono mt-1" :style="selectedCount > 0 ? { color: activeAccentHex } : {}">
                {{ selectedCount || 0 }} <span class="text-xs font-bold text-slate-400">QP</span>
              </div>
              <div class="text-[10px] font-bold text-slate-400 mt-0.5">
                {{ selectedCount > 0 ? 'Gotowe do skanowania' : 'Brak zaznaczenia' }}
              </div>
            </div>
          </div>

          <!-- Podgląd wykrytych stacji bez GPS -->
          <div
            v-if="missingGpsPreview.samples.length > 0"
            class="p-3.5 rounded-2xl border space-y-2"
            :class="isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400">
              Przykładowe stacje oczekujące na koordynaty
            </div>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="st in missingGpsPreview.samples"
                :key="st.qp"
                class="px-2.5 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1.5"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ st.qp }}</span>
                <span class="text-slate-400 truncate max-w-[140px]">{{ st.addr || 'Brak wpisanego adresu' }}</span>
              </span>
            </div>
          </div>
        </div>

        <!-- Stopka Akcji -->
        <div
          class="px-6 py-4 border-t flex items-center justify-between gap-2.5 flex-wrap"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <button
            type="button"
            @click="$emit('close')"
            class="px-5 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            Anuluj
          </button>

          <div class="flex items-center gap-2 ml-auto">
            <button
              type="button"
              :disabled="!selectedCount"
              @click="$emit('scan', 'selected')"
              class="px-4 py-2.5 rounded-xl border-2 text-xs font-black uppercase tracking-wider transition-all cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
            >
              Skanuj zaznaczone ({{ selectedCount || 0 }})
            </button>

            <button
              type="button"
              :disabled="!(totalCount || missingGpsPreview.total)"
              @click="$emit('scan', 'all')"
              class="px-5 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider shadow-md transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:brightness-95"
              :style="{ backgroundColor: activeAccentHex }"
            >
              Skanuj wszystkie braki
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const props = defineProps({
  show: Boolean,
  selectedCount: { type: Number, default: 0 },
  totalCount: { type: Number, default: 0 }
})

const emit = defineEmits(['close', 'scan'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const { stationsIndex } = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const missingGpsPreview = computed(() => {
  const missing = stationsIndex.value.list.filter(s => {
    const lat = parseFloat(String(s.lat || '').replace(',', '.'))
    const lng = parseFloat(String(s.lng || '').replace(',', '.'))
    return isNaN(lat) || isNaN(lng) || lat === 0 || lng === 0
  })

  const withAddress = missing.filter(s => Boolean(s.city || s.street)).length
  const samples = missing.slice(0, 6).map(s => ({
    qp: s.qp,
    addr: s.location
  }))

  return {
    total: missing.length,
    withAddress,
    samples
  }
})

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}
onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>