<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[999999] font-sans"
      :style="{ '--cm-accent': activeAccentHex }"
      @click.prevent="$emit('close')"
      @contextmenu.prevent="$emit('close')"
    >
      <div
        ref="menuRef"
        class="absolute backdrop-blur-xl rounded-2xl shadow-[0_18px_45px_-10px_rgba(0,0,0,0.25)] border min-w-[250px] overflow-hidden animate-fadeIn py-1.5"
        :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200/90 text-slate-700'"
        :style="{ top: `${adjustedY}px`, left: `${adjustedX}px` }"
        @click.stop
      >
        <div
          v-if="title"
          class="px-4 py-2.5 border-b mb-1 flex items-center justify-between"
          :class="isDark ? 'border-slate-800' : 'border-slate-100'"
        >
          <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">{{ title }}</span>
        </div>

        <ul class="px-1.5 space-y-0.5">
          <li v-for="(item, index) in filteredItems" :key="index">
            <button
              type="button"
              @click="handleAction(item)"
              class="cm-item w-full text-left px-3.5 py-2.5 rounded-xl flex items-center gap-3.5 transition-colors cursor-pointer group"
              :class="[
                item.danger
                  ? (isDark ? 'text-rose-400 hover:bg-rose-950/60' : 'text-rose-600 hover:bg-rose-50')
                  : (isDark ? 'text-slate-200 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100/80')
              ]"
            >
              <span
                v-if="item.icon"
                class="cm-icon transition-colors shrink-0"
                :class="item.danger ? 'text-rose-500' : 'text-slate-400'"
                v-html="item.icon"
              ></span>
              <span class="text-[12.5px] font-bold flex-1 truncate">{{ item.label }}</span>
            </button>
          </li>
        </ul>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const props = defineProps({
  show: Boolean,
  x: { type: Number, default: 0 },
  y: { type: Number, default: 0 },
  title: String,
  items: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'action'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const filteredItems = computed(() =>
  (props.items || []).filter(it => it && (!it.devOnly || authStore.isDev))
)

const menuRef = ref(null)
const adjustedX = ref(props.x)
const adjustedY = ref(props.y)

const recalculatePosition = async () => {
  if (!props.show) return
  adjustedX.value = props.x
  adjustedY.value = props.y

  await nextTick()

  if (menuRef.value) {
    const rect = menuRef.value.getBoundingClientRect()
    const pad = 12
    if (rect.right > window.innerWidth) {
      adjustedX.value = Math.max(pad, window.innerWidth - rect.width - pad)
    }
    if (rect.bottom > window.innerHeight) {
      adjustedY.value = Math.max(pad, window.innerHeight - rect.height - pad)
    }
  }
}

watch(() => [props.show, props.x, props.y], recalculatePosition)

const handleAction = (item) => {
  emit('action', item.action)
  emit('close')
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.cm-item:not(.text-rose-600):not(.text-rose-400):hover .cm-icon {
  color: var(--cm-accent);
}
</style>