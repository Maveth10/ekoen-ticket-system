<template>
  <div
    class="w-full border rounded-2xl p-4 shadow-sm animate-pulse flex flex-col gap-4 transition-colors"
    :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white border-slate-100'"
  >
    <div class="flex items-center gap-5 w-full">
      <!-- Awatar -->
      <div
        class="w-14 h-14 rounded-[14px] shrink-0"
        :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"
      ></div>

      <!-- Teksty (Nazwa i tagi) -->
      <div class="flex-1 flex flex-col gap-2">
        <div class="h-4 rounded-md w-1/3" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>
        <div class="flex gap-2">
          <div class="h-3 rounded-md w-24" :class="isDark ? 'bg-slate-800/60' : 'bg-slate-100'"></div>
          <div class="h-3 rounded-md w-32" :class="isDark ? 'bg-slate-800/60' : 'bg-slate-100'"></div>
        </div>
      </div>

      <!-- Prawy element -->
      <div
        class="w-[46px] h-[46px] rounded-full shrink-0 border-2"
        :class="isDark ? 'bg-slate-800/80' : 'bg-slate-100'"
        :style="{ borderColor: `${activeAccentHex}35` }"
      ></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})
</script>