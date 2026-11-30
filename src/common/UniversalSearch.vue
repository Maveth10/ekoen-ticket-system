<template>
  <div
    class="px-8 pb-6 shrink-0 border-b w-full relative z-50 transition-colors"
    :class="isDark ? 'bg-[#0b1120] border-slate-800/80' : 'bg-[#f4f6f8] border-slate-200/50'"
    :style="accentVars"
  >
    <div
      class="w-full border rounded-2xl p-5 shadow-sm flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 relative transition-colors"
      :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white border-slate-200/80'"
    >
      <!-- Lewa sekcja: Wyszukiwarka z dynamicznym warunkiem -->
      <div class="flex-1 w-full max-w-3xl flex flex-col gap-2">
        <div v-for="(q, idx) in queries" :key="q.id" class="flex items-center gap-3 w-full animate-fadeIn">
          <div class="relative shrink-0 min-w-[100px]">
            <div
              @click.stop="idx !== 0 ? toggleLogic(q.id) : null"
              :style="getLogicStyle(q.logic, idx)"
              class="rounded-2xl px-3 text-[11px] font-black uppercase tracking-widest flex items-center justify-center h-[40px] transition-all select-none border"
              :class="idx === 0 ? 'pointer-events-none' : 'cursor-pointer hover:brightness-95'"
            >
              {{ idx === 0 ? 'ZAWIERA' : (q.logic === 'NOT' ? 'WYKLUCZ' : q.logic === 'OR' ? 'LUB' : 'ORAZ') }}
            </div>

            <div
              v-show="activeDropdownId === q.id && idx !== 0"
              @click.stop
              class="absolute top-full left-0 mt-1.5 w-full border rounded-2xl shadow-xl z-[200] overflow-hidden"
              :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
            >
              <div
                @click.stop="setLogic(q, 'AND')"
                class="px-3 py-3 flex items-center justify-center text-[10px] font-black cursor-pointer border-b transition-colors"
                :class="isDark ? 'border-slate-800 hover:bg-slate-800' : 'border-slate-100 hover:bg-slate-50'"
                :style="{ color: activeAccentHex }"
              >
                ORAZ
              </div>
              <div
                @click.stop="setLogic(q, 'OR')"
                class="px-3 py-3 flex items-center justify-center text-[10px] font-black cursor-pointer border-b transition-colors"
                :class="isDark ? 'text-slate-300 border-slate-800 hover:bg-slate-800' : 'text-slate-500 border-slate-100 hover:bg-slate-50'"
              >
                LUB
              </div>
              <div
                @click.stop="setLogic(q, 'NOT')"
                class="px-3 py-3 flex items-center justify-center text-[10px] font-black text-red-500 cursor-pointer transition-colors"
                :class="isDark ? 'hover:bg-rose-950/60' : 'hover:bg-red-50'"
              >
                WYKLUCZ
              </div>
            </div>
          </div>

          <div
            class="search-input-box relative flex-1 flex items-center border rounded-xl overflow-hidden transition-colors h-[40px]"
            :class="isDark ? 'bg-slate-950/70 border-slate-700/80' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-center pl-4 w-9 h-full shrink-0 text-slate-400">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            <input
              :value="q.text"
              @input="updateText(q, $event.target.value)"
              @keydown.enter="flushImmediate(q, $event.target.value)"
              type="text"
              :placeholder="placeholder"
              class="w-full pl-3 pr-8 py-2 text-xs font-bold focus:outline-none bg-transparent h-full border-none placeholder:font-semibold"
              :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-700 placeholder:text-slate-400'"
            />
            <button
              v-if="q.text"
              type="button"
              @click="clearRowText(q)"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer px-1"
              title="Wyczyść frazę"
            >✕</button>
          </div>

          <button
            v-if="idx > 0"
            type="button"
            @click="$emit('remove-row', q.id)"
            class="p-2 text-slate-400 hover:text-rose-500 transition-colors shrink-0 h-[40px] flex items-center justify-center cursor-pointer"
            title="Usuń warunek"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          </button>
        </div>

        <button
          type="button"
          @click="$emit('add-row')"
          class="text-[11px] font-black border rounded-2xl py-2.5 px-5 w-max flex items-center justify-center gap-2 transition-all mt-1 cursor-pointer"
          :class="isDark
            ? 'text-slate-300 hover:text-white bg-slate-800/80 border-slate-700 hover:border-slate-600'
            : 'text-slate-500 hover:text-slate-700 bg-white border-slate-200 hover:border-slate-300'"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
          <span>Dodaj warunek wyszukiwania</span>
        </button>
      </div>

      <!-- Prawa sekcja: Dynamiczne wstrzykiwanie akcji przez rodzica -->
      <div class="flex flex-wrap gap-2 lg:gap-3 items-center shrink-0 w-full lg:w-auto relative ml-auto">
        <slot name="actions"></slot>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

defineProps({
  queries: { type: Array, required: true },
  placeholder: { type: String, default: 'Szukaj danych...' }
})

defineEmits(['add-row', 'remove-row'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeDropdownId = ref(null)
const rowTimers = new Map()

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

const accentVars = computed(() => ({
  '--us-accent': activeAccentHex.value
}))

const toggleLogic = (id) => {
  activeDropdownId.value = activeDropdownId.value === id ? null : id
}

const setLogic = (q, logic) => {
  q.logic = logic
  activeDropdownId.value = null
}

const closeDropdownOnOutsideClick = () => {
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

const updateText = (q, value) => {
  if (rowTimers.has(q.id)) clearTimeout(rowTimers.get(q.id))
  const timer = setTimeout(() => {
    q.text = value
    rowTimers.delete(q.id)
  }, 180)
  rowTimers.set(q.id, timer)
}

const flushImmediate = (q, value) => {
  if (rowTimers.has(q.id)) {
    clearTimeout(rowTimers.get(q.id))
    rowTimers.delete(q.id)
  }
  q.text = value
}

const clearRowText = (q) => {
  flushImmediate(q, '')
}

onMounted(() => {
  window.addEventListener('click', closeDropdownOnOutsideClick)
})

onUnmounted(() => {
  window.removeEventListener('click', closeDropdownOnOutsideClick)
  rowTimers.forEach(t => clearTimeout(t))
  rowTimers.clear()
})
</script>

<style scoped>
.search-input-box:focus-within {
  border-color: var(--us-accent);
}
</style>