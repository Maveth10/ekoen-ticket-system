<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('cancel')"
      class="fixed inset-0 z-[45000] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn pointer-events-auto font-sans"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full sm:max-w-sm overflow-hidden border flex flex-col transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <div
          class="px-5 sm:px-6 py-4 border-b flex items-center gap-3"
          :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-white'"
        >
          <div
            class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
            :class="variant === 'primary' ? '' : (isDark ? 'bg-amber-500/15 text-amber-400 border-amber-500/30' : 'bg-amber-50 text-amber-500 border-amber-200')"
            :style="variant === 'primary' ? { backgroundColor: `${activeAccentHex}20`, color: activeAccentHex, borderColor: `${activeAccentHex}45` } : {}"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M12 9v4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="12" cy="17.5" r="1.3" fill="currentColor"/>
            </svg>
          </div>
          <h3 class="text-xs font-black uppercase tracking-widest">{{ title }}</h3>
        </div>

        <div
          class="p-5 sm:p-6 text-sm font-medium leading-relaxed"
          :class="isDark ? 'text-slate-300 bg-slate-900' : 'text-slate-600 bg-slate-50/50'"
        >
          <p>{{ message }}</p>
        </div>

        <div
          class="p-4 border-t flex justify-end gap-2.5"
          :class="isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-100 bg-white'"
          style="padding-bottom: max(1rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            type="button"
            @click="$emit('cancel')"
            class="flex-1 h-11 sm:h-auto border font-extrabold py-2.5 px-5 rounded-xl text-xs uppercase tracking-widest transition-colors active:scale-95 cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
          >
            {{ cancelText }}
          </button>
          <button
            type="button"
            @click="$emit('confirm')"
            class="flex-1 h-11 sm:h-auto text-white font-black py-2.5 px-5 rounded-xl text-xs uppercase tracking-widest transition-all shadow-sm active:scale-95 cursor-pointer hover:brightness-95"
            :class="variant === 'primary' ? '' : 'bg-[#ef4444] hover:bg-red-600'"
            :style="variant === 'primary' ? { backgroundColor: activeAccentHex } : {}"
          >
            {{ confirmText }}
          </button>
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

const props = defineProps({
  show: Boolean,
  message: String,
  title: { type: String, default: 'Wymagane potwierdzenie' },
  confirmText: { type: String, default: 'Zatwierdź' },
  cancelText: { type: String, default: 'Anuluj' },
  variant: { type: String, default: 'danger' } // 'danger' | 'primary'
})

const emit = defineEmits(['cancel', 'confirm'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const handleKeydown = (e) => {
  if (!props.show) return
  if (e.key === 'Escape') emit('cancel')
  else if (e.key === 'Enter') emit('confirm')
}

const handleMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  emit('cancel')
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleMobileBack)
})
</script>