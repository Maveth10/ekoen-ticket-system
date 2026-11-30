<template>
  <Teleport to="body">
    <transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0 translate-y-3 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-2 scale-95"
    >
      <div
        v-if="show && (msg || message)"
        class="fixed bottom-7 left-1/2 -translate-x-1/2 z-[100000] pointer-events-none font-sans"
      >
        <div
          class="px-7 py-3.5 rounded-full text-white flex items-center justify-center gap-3 border shadow-2xl"
          :style="pillStyle"
        >
          <svg v-if="type === 'error'" class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <svg v-else class="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          <span class="text-[12.5px] font-black uppercase tracking-widest whitespace-nowrap">
            {{ msg || message }}
          </span>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const props = defineProps({
  show: Boolean,
  msg: { type: String, default: '' },
  message: { type: String, default: '' },
  type: { type: String, default: 'success' } // 'success' | 'error' | 'info'
})

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const pillStyle = computed(() => {
  if (props.type === 'error') {
    return {
      backgroundColor: '#dc2626',
      borderColor: '#b91c1c',
      boxShadow: '0 10px 30px rgba(220, 38, 38, 0.45)'
    }
  }
  if (props.type === 'info') {
    return {
      backgroundColor: '#0f172a',
      borderColor: '#334155',
      boxShadow: '0 10px 30px rgba(15, 23, 42, 0.45)'
    }
  }
  const hex = activeAccentHex.value
  return {
    backgroundColor: hex,
    borderColor: 'rgba(255,255,255,0.22)',
    boxShadow: `0 10px 30px ${hex}66`
  }
})
</script>