<template>
  <div class="w-full" :style="accentVars">
    <!-- NAGŁÓWEK: Tytuł, Subtitle i Przełącznik Widoków -->
    <div class="px-8 pt-6 pb-4 flex flex-col md:flex-row justify-between items-start shrink-0 gap-4">
      <div class="flex-1 min-w-0">
        <h1 class="text-2xl font-black tracking-tight flex items-center gap-3 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
          {{ title }}
        </h1>
        <p class="text-xs font-semibold mt-1 truncate" :class="isDark ? 'text-slate-400' : 'text-slate-500'">
          {{ subtitle }}
        </p>
      </div>

      <div v-if="views && views.length > 0" class="flex flex-wrap items-center gap-4 justify-end shrink-0">
        <div
          class="flex p-1 rounded-xl shadow-inner border gap-1 transition-colors"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200/60'"
        >
          <button
            v-for="v in views"
            :key="v.value"
            @click="$emit('switch-view', v.value)"
            class="px-5 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all cursor-pointer"
            :class="activeView === v.value
              ? (isDark ? 'bg-slate-800 text-white shadow-sm' : 'bg-white text-slate-800 shadow-sm')
              : (isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-500 hover:text-slate-700')"
          >
            {{ v.label }}
          </button>
        </div>
      </div>
    </div>

    <!-- PASEK KAFELKÓW (ZAKŁADEK) -->
    <div v-if="(tabs && tabs.length > 0) || showAddTile" class="px-8 shrink-0 w-full relative">
      <div
        class="pt-2 pb-4 overflow-x-auto kpi-custom-scrollbar w-full"
        @wheel.prevent="onScroll"
        @mousemove="checkEdgeScroll"
        @mouseleave="stopEdgeScroll"
        @dragover.prevent="checkEdgeScroll"
        ref="scrollContainer"
      >
        <div class="flex gap-4 items-stretch select-none w-max pr-2">
          <template v-for="t in visibleTabs" :key="t.id">
            <!-- SPECJALNY KAFELEK: GRUPA TECHNIKÓW -->
            <div
              v-if="t.id === 'GROUP_TECHS'"
              @mouseenter="openTechPanel"
              @mouseleave="closeTechPanel"
              draggable="true"
              @dragstart="dragStart($event, t.id)"
              @dragover.prevent
              @drop="drop($event, t.id)"
              class="relative rounded-2xl p-5 transition-all flex flex-col justify-center w-[240px] shrink-0 snap-start group border cursor-pointer"
              :class="isAnyTechActive
                ? (isDark ? 'bg-slate-800/90 border-slate-500 border-2 shadow-lg -translate-y-0.5' : 'bg-slate-50 border-slate-400 border-2 shadow-[0_0_15px_rgba(148,163,184,0.3)] -translate-y-0.5')
                : (isDark ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-sm' : 'bg-white border-slate-200 shadow-sm')"
            >
              <div class="flex justify-between items-center w-full mb-1 pointer-events-none">
                <p class="text-[10px] font-black uppercase tracking-widest transition-colors" :class="isAnyTechActive ? (isDark ? 'text-slate-200' : 'text-slate-600') : 'text-slate-400'">
                  TECHNICY ({{ visibleTechTabs.length }}/{{ techTabs.length }})
                </p>
                <svg class="w-4 h-4 transition-colors" :class="isAnyTechActive ? 'text-slate-400' : (isDark ? 'text-slate-600' : 'text-slate-300')" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>

              <div class="flex items-center -space-x-2.5 mt-2 pointer-events-none">
                <template v-if="visibleTechTabs.length === 0">
                  <span class="text-[11px] font-bold text-slate-400">Wybierz techników</span>
                </template>
                <template v-else>
                  <div
                    v-for="(tech, i) in visibleTechTabs.slice(0, 4)"
                    :key="tech.id"
                    class="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black text-white border-2 shadow-sm"
                    :class="isDark ? 'border-slate-900' : 'border-white'"
                    :style="{ backgroundColor: tech.color, zIndex: 10 - i }"
                  >
                    {{ getInitials(tech.name) }}
                  </div>
                  <div
                    v-if="visibleTechTabs.length > 4"
                    class="w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-black border-2 shadow-sm z-0"
                    :class="isDark ? 'text-slate-300 bg-slate-800 border-slate-900' : 'text-slate-500 bg-slate-100 border-white'"
                  >
                    +{{ visibleTechTabs.length - 4 }}
                  </div>
                </template>
              </div>
            </div>

            <!-- STANDARDOWY KAFELEK KPI -->
            <div
              v-else
              draggable="true"
              @dragstart="dragStart($event, t.id)"
              @dragover.prevent
              @drop="drop($event, t.id)"
              @click="$emit('select-tab', t.id)"
              @contextmenu.prevent="$emit('edit-tab', t)"
              class="relative rounded-2xl p-5 border transition-all cursor-pointer flex items-center justify-between hover:shadow-md w-[240px] shrink-0 snap-start group"
              :style="getCardStyle(t)"
            >
              <!-- Przycisk usunięcia (Tylko dla niestandardowych zakładek) -->
              <div
                v-if="t.filter === 'CUSTOM'"
                @click.stop="$emit('delete-tab', t.id)"
                class="absolute top-[-1px] right-[-1px] w-9 h-9 bg-red-500 hover:bg-red-600 transition-colors cursor-pointer z-10 flex items-start justify-end opacity-0 group-hover:opacity-100"
                style="border-top-right-radius: 15px; clip-path: polygon(0 0, 100% 0, 100% 100%);"
                title="Usuń własny filtr (PPM aby edytować)"
              >
                <svg class="w-3.5 h-3.5 text-white mr-1.5 mt-1.5 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </div>

              <div class="overflow-hidden pr-2 min-w-0 flex-1 pointer-events-none">
                <p
                  class="text-[10px] font-black uppercase tracking-widest mb-1 truncate w-full transition-colors"
                  :style="{ color: currentActiveTabs.includes(t.id) ? resolveTabColor(t.color) : '#94a3b8' }"
                >
                  {{ t.name }}
                </p>
                <p class="text-3xl font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ (tabCounts && tabCounts[t.id]) || 0 }}
                </p>
              </div>
              <div class="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-all pointer-events-none" :style="getIconStyle(t)">
                <span v-html="decodeIcon(t.icon)"></span>
              </div>
            </div>
          </template>

          <!-- DODAJ NOWY FILTR -->
          <div
            v-if="showAddTile"
            @click="$emit('open-modal')"
            class="kpi-add-tile border-2 border-dashed rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition-all gap-1 w-[240px] shrink-0 snap-start"
            :class="isDark ? 'border-slate-700 text-slate-500 hover:bg-slate-900/60' : 'border-slate-300 text-slate-400 hover:bg-white/60'"
          >
            <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
            <span class="text-[10px] font-black uppercase tracking-widest">NOWY FILTR</span>
          </div>
        </div>
      </div>
    </div>

    <!-- HOVER PANEL DLA KAFELKA TECHNIKÓW -->
    <Teleport to="body">
      <div
        v-if="isTechPanelOpen"
        class="fixed z-[99999] w-80 pt-2 transition-all duration-300 pointer-events-auto flex flex-col animate-fadeIn"
        :style="techPanelStyle"
        @mouseenter="keepTechPanelOpen"
        @mouseleave="closeTechPanel"
      >
        <div
          class="backdrop-blur-xl border rounded-2xl shadow-[0_30px_80px_-15px_rgba(0,0,0,0.28)] p-5"
          :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200 text-slate-800'"
        >
          <div class="flex items-center justify-between mb-4 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <h4 class="text-[11px] font-black uppercase tracking-widest">Wybierz widocznych</h4>
            <span
              class="text-[9px] font-black px-2 py-1 rounded-md uppercase tracking-wider"
              :style="{ backgroundColor: hexToRgba(activeAccentHex, 0.16), color: activeAccentHex }"
            >
              {{ visibleTechTabs.length }} z {{ techTabs.length }}
            </span>
          </div>
          <div class="grid grid-cols-2 gap-2 max-h-[350px] overflow-y-auto kpi-custom-scrollbar pt-1 pb-2 px-1">
            <button
              v-for="t in techTabs"
              :key="t.id"
              @click="toggleTech(t.id)"
              class="px-2 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all duration-200 border border-solid hover:-translate-y-0.5 truncate cursor-pointer"
              :style="!t.isHidden
                ? `background-color: ${t.color}; color: white; border-color: ${t.color}; box-shadow: 0 4px 15px ${hexToRgba(t.color, 0.25)};`
                : (isDark ? 'background-color: transparent; color: #94a3b8; border-color: #334155;' : 'background-color: transparent; color: #64748b; border-color: #cbd5e1;')"
            >
              {{ t.name }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onBeforeUnmount } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'

const props = defineProps({
  title: String,
  subtitle: String,
  views: { type: Array, default: () => [] },
  activeView: String,
  activeTabs: { type: Array, default: null },
  activeTabId: { type: String, default: '' },
  tabs: { type: Array, default: () => [] },
  tabCounts: { type: Object, default: () => ({}) },
  showAddTile: { type: Boolean, default: true }
})

const emit = defineEmits([
  'switch-view', 'select-tab', 'edit-tab', 'delete-tab',
  'open-modal', 'reorder-tabs', 'save-settings'
])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const hexToRgba = (hex, alpha) => {
  if (!hex || !hex.startsWith('#')) return `rgba(88, 179, 71, ${alpha})`
  let c = hex.substring(1)
  if (c.length === 3) c = c.split('').map(x => x + x).join('')
  const num = parseInt(c, 16)
  if (isNaN(num)) return `rgba(88, 179, 71, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const accentVars = computed(() => ({
  '--kpi-accent': activeAccentHex.value,
  '--kpi-track': hexToRgba(activeAccentHex.value, 0.12),
  '--kpi-thumb': hexToRgba(activeAccentHex.value, 0.45)
}))

// Domyślne zielone zakładki automatycznie przejmują kolor akcentu DEV
const resolveTabColor = (rawColor) => {
  if (!rawColor || String(rawColor).toLowerCase() === '#58b347') {
    return activeAccentHex.value
  }
  return rawColor
}

const currentActiveTabs = computed(() => {
  if (props.activeTabs && Array.isArray(props.activeTabs)) return props.activeTabs
  if (props.activeTabId) return [props.activeTabId]
  return ['ALL']
})

const isAnyTechActive = computed(() =>
  currentActiveTabs.value.some(id => String(id).startsWith('TECH_'))
)

const decodeIcon = (iconStr) => {
  if (!iconStr) return ''
  try {
    let svg = iconStr.trim()
    if (!svg.startsWith('<svg')) {
      svg = decodeURIComponent(escape(atob(iconStr)))
    }
    if (svg.includes('2-2h9py') || !svg.includes('</svg>')) {
      return `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
    }
    return svg
  } catch (e) {
    return `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`
  }
}

const safeTabs = computed(() => Array.isArray(props.tabs) ? props.tabs : [])
const visibleTabs = computed(() => safeTabs.value.filter(t => t && !t.isHidden))
const techTabs = computed(() => safeTabs.value.filter(t => t && String(t.id).startsWith('TECH_')))
const visibleTechTabs = computed(() => techTabs.value.filter(t => !t.isHidden))

const getInitials = (name) => {
  if (!name) return ''
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const isTechPanelOpen = ref(false)
const techPanelStyle = ref({ top: '0px', left: '0px' })
let hideTimeout = null

const openTechPanel = (e) => {
  clearTimeout(hideTimeout)
  const rect = e.currentTarget.getBoundingClientRect()
  let left = rect.left + (rect.width / 2) - 160
  if (left < 10) left = 10
  if (left + 320 > window.innerWidth) left = window.innerWidth - 330

  techPanelStyle.value = {
    top: `${rect.bottom}px`,
    left: `${left}px`
  }
  isTechPanelOpen.value = true
}

const closeTechPanel = () => {
  hideTimeout = setTimeout(() => { isTechPanelOpen.value = false }, 250)
}

const keepTechPanelOpen = () => clearTimeout(hideTimeout)

const scrollContainer = ref(null)

const onScroll = (e) => {
  if (e.deltaY !== 0 && scrollContainer.value) {
    scrollContainer.value.scrollLeft += e.deltaY > 0 ? 50 : -50
  }
}

let edgeScrollReq = null
let edgeScrollSpeed = 0

const checkEdgeScroll = (e) => {
  if (!scrollContainer.value) return
  const rect = scrollContainer.value.getBoundingClientRect()
  const threshold = 80
  const x = e.clientX - rect.left
  let speed = 0

  if (x >= 0 && x < threshold) speed = -15
  else if (x <= rect.width && x > rect.width - threshold) speed = 15

  if (speed !== 0) {
    edgeScrollSpeed = speed
    if (!edgeScrollReq) loopEdgeScroll()
  } else {
    stopEdgeScroll()
  }
}

const loopEdgeScroll = () => {
  if (edgeScrollSpeed !== 0 && scrollContainer.value) {
    scrollContainer.value.scrollLeft += edgeScrollSpeed
    edgeScrollReq = requestAnimationFrame(loopEdgeScroll)
  }
}

const stopEdgeScroll = () => {
  if (edgeScrollReq) {
    cancelAnimationFrame(edgeScrollReq)
    edgeScrollReq = null
  }
  edgeScrollSpeed = 0
}

onBeforeUnmount(() => {
  stopEdgeScroll()
  clearTimeout(hideTimeout)
})

const getCardStyle = (t) => {
  const isActive = currentActiveTabs.value.includes(t.id)
  const color = resolveTabColor(t.color)

  if (isActive) {
    return {
      backgroundColor: hexToRgba(color, isDark.value ? 0.16 : 0.08),
      borderColor: color,
      boxShadow: `0 0 20px ${hexToRgba(color, isDark.value ? 0.32 : 0.25)}`,
      borderWidth: '2px',
      transform: 'translateY(-2px)'
    }
  }
  if (isDark.value) {
    return {
      backgroundColor: 'rgba(15, 23, 42, 0.92)',
      borderColor: 'rgba(51, 65, 85, 0.85)',
      boxShadow: '0 2px 6px rgba(0,0,0,0.25)',
      borderWidth: '1px'
    }
  }
  return {
    backgroundColor: '#ffffff',
    borderColor: 'rgba(226, 232, 240, 0.85)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
    borderWidth: '1px'
  }
}

const getIconStyle = (t) => {
  const isActive = currentActiveTabs.value.includes(t.id)
  const color = resolveTabColor(t.color)

  if (isActive) return { backgroundColor: color, color: '#ffffff' }
  return { backgroundColor: hexToRgba(color, isDark.value ? 0.18 : 0.12), color }
}

const toggleTech = (techId) => {
  const tab = safeTabs.value.find(t => t.id === techId)
  if (tab) {
    tab.isHidden = !tab.isHidden
    if (tab.isHidden && currentActiveTabs.value.includes(techId)) {
      emit('select-tab', techId)
    } else if (!tab.isHidden && !currentActiveTabs.value.includes(techId)) {
      emit('select-tab', techId)
    }
    emit('save-settings')
  }
}

const draggedId = ref(null)
const dragStart = (e, id) => {
  draggedId.value = id
  e.dataTransfer.effectAllowed = 'move'
}

const drop = (e, targetId) => {
  if (draggedId.value && draggedId.value !== targetId) {
    emit('reorder-tabs', { sourceId: draggedId.value, targetId })
  }
  draggedId.value = null
}
</script>

<style scoped>
.kpi-add-tile:hover {
  border-color: var(--kpi-accent);
  color: var(--kpi-accent);
}

.kpi-custom-scrollbar::-webkit-scrollbar { height: 6px; }
.kpi-custom-scrollbar::-webkit-scrollbar-track { background: var(--kpi-track); border-radius: 10px; }
.kpi-custom-scrollbar::-webkit-scrollbar-thumb { background: var(--kpi-thumb); border-radius: 10px; }
.kpi-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--kpi-accent); }
</style>