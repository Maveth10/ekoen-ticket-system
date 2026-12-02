<template>
  <div
    class="h-full w-full overflow-hidden flex flex-col relative select-none transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#e2e8f0] text-slate-800',
      effectWrapperClass
    ]"
    @click.self="disableEditMode"
  >
    <!-- TŁO AMBIENT + GIGANTYCZNE LOGO EKOEN W TLE -->
    <div class="absolute inset-0 overflow-hidden pointer-events-none z-0">
      <div
        class="absolute -top-[15%] -right-[5%] w-[45%] h-[45%] rounded-full blur-[100px] transition-colors duration-500"
        :style="{ backgroundColor: hexWithAlpha(activeAccentHex, isDark ? 0.14 : 0.09) }"
      ></div>
      <div
        class="absolute -bottom-[15%] -left-[5%] w-[40%] h-[40%] rounded-full blur-[100px]"
        :class="isDark ? 'bg-slate-800/40' : 'bg-slate-400/15'"
      ></div>

      <svg
        viewBox="0 0 200 200"
        class="absolute -right-[12%] -bottom-[24%] w-[88vh] h-[88vh] max-w-[980px] max-h-[980px] -rotate-12 transition-colors duration-500"
        :style="{ color: hexWithAlpha(activeAccentHex, isDark ? 0.11 : 0.13) }"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M100 10C149.706 10 190 50.2944 190 100C190 149.706 149.706 190 100 190C50.2944 190 10 149.706 10 100C10 50.2944 50.2944 10 100 10Z" stroke="currentColor" stroke-width="11" />
        <circle cx="100" cy="100" r="70" fill="currentColor" fill-opacity="0.55" />
        <path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" :fill="isDark ? '#0b1120' : '#e2e8f0'" class="transition-colors duration-300" />
      </svg>
    </div>

    <!-- PŁYWAJĄCY PASEK EDYCJI (Pojawia się po kliknięciu PPM na kafel) -->
    <div
      v-if="isEditMode"
      @click.stop
      class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[120] bg-slate-900/95 backdrop-blur-md text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-3 animate-fadeIn"
    >
      <span class="text-[10px] font-black uppercase tracking-widest text-amber-400 pl-1">Tryb edycji</span>
      <div class="w-px h-4 bg-white/15"></div>
      <button @click="resetLayout" class="text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-rose-400 transition-colors px-2 py-1 cursor-pointer">
        Resetuj układ
      </button>
      <button
        @click="toggleEditMode"
        class="text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-xl transition-all cursor-pointer hover:brightness-95"
        :style="{ backgroundColor: activeAccentHex }"
      >
        Gotowe
      </button>
    </div>

    <!-- DYSKRETNY PODPIS TWÓRCÓW (Lewy dolny róg) -->
    <div v-if="!isEditMode" class="fixed bottom-5 left-6 z-[105] hidden md:block">
      <SystemCredits variant="login" />
    </div>

    <!-- DYSKRETNY PRZYCISK WYLOGOWANIA (Prawy dolny róg) -->
    <button
      v-if="!isEditMode"
      @click="emit('logout')"
      class="fixed bottom-6 right-6 z-[110] border shadow-lg backdrop-blur-md px-4 py-2.5 rounded-2xl flex items-center gap-2 transition-all duration-200 active:scale-95 group cursor-pointer"
      :class="isDark
        ? 'bg-slate-900/90 hover:bg-rose-950/80 text-slate-300 hover:text-rose-300 border-slate-700 hover:border-rose-800'
        : 'bg-white/90 hover:bg-red-50 text-slate-500 hover:text-red-600 border-slate-200/90 hover:border-red-200'"
      :title="`Wyloguj (${userEmail || userRole})`"
    >
      <LogOut class="w-4 h-4 transition-transform group-hover:-translate-x-0.5" :stroke-width="2.2" />
      <span class="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Wyloguj</span>
    </button>

    <!-- SIATKA BENTO BOX -->
    <div
      class="flex-1 overflow-y-auto px-4 md:px-10 pt-5 md:pt-8 pb-20 custom-scrollbar relative z-10"
      ref="gridContainer"
      @click.self="disableEditMode"
    >
      <TransitionGroup
        name="bento"
        tag="div"
        class="grid grid-cols-12 gap-3 md:gap-4 auto-rows-[88px] md:auto-rows-[104px] relative pb-10 max-w-[1600px] mx-auto"
        @click.self="disableEditMode"
      >
        <div
          v-for="tile in visibleLayout"
          :key="tile.id"
          :data-id="tile.id"
          class="bento-tile group relative rounded-[1.5rem] md:rounded-[1.75rem] p-4 md:p-6 overflow-hidden transition-all duration-300 ease-out flex flex-col justify-between border"
          :class="[
            isEditMode
              ? 'cursor-grab hover:shadow-xl hover:-translate-y-0.5'
              : 'cursor-pointer hover:-translate-y-1 hover:shadow-xl active:scale-[0.98]',
            dragState.activeId === tile.id ? 'opacity-0' : 'opacity-100'
          ]"
          :style="{ ...getTileGridSpanStyle(tile), ...getTileVisuals(tile).cardStyle }"
          @contextmenu.prevent="openTileSettings(tile, $event)"
          @pointerdown="onPointerDown(tile, $event)"
          @click="handleTileClick(tile)"
        >
          <!-- SUBTELNA POŚWIATA W NAROŻNIKU -->
          <div
            class="absolute -top-12 -right-12 w-44 h-44 rounded-full blur-3xl pointer-events-none transition-opacity duration-500 opacity-60 group-hover:opacity-100"
            :style="{ backgroundColor: getTileVisuals(tile).glowColor }"
          ></div>

          <!-- GIGANTYCZNY ZNAK WODNY SVG W TLE -->
          <div
            class="absolute -bottom-7 -right-7 pointer-events-none transition-transform duration-500 ease-out group-hover:scale-110 group-hover:-rotate-6"
            :class="tile.h >= 3 ? 'w-52 h-52' : 'w-36 h-36'"
            :style="{ color: getTileVisuals(tile).watermarkColor }"
          >
            <div v-if="tile.watermark" class="w-full h-full" v-html="tile.watermark"></div>
            <component v-else :is="iconMap[tile.id]" class="w-full h-full" :stroke-width="1.4" />
          </div>

          <!-- GÓRNA BELKA KAFLA (IKONA + LICZNIK / STRZAŁKA) -->
          <div class="flex justify-between items-start relative z-10 pointer-events-none">
            <div
              class="w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 border"
              :style="getTileVisuals(tile).iconBoxStyle"
            >
              <component :is="iconMap[tile.id]" class="w-5 h-5" :stroke-width="2" />
            </div>

            <div
              v-if="getTileLiveBadge(tile.id)"
              class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase backdrop-blur-md border"
              :style="getTileVisuals(tile).badgeStyle"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
              <span>{{ getTileLiveBadge(tile.id) }}</span>
            </div>
            <div
              v-else-if="!isEditMode"
              class="w-8 h-8 rounded-full flex items-center justify-center opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300"
              :class="getTileVisuals(tile).effectiveDark ? 'bg-white/10 text-white' : 'bg-slate-900/5 text-slate-600'"
            >
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 17L17 7M17 7H7M17 7v10"/></svg>
            </div>
          </div>

          <!-- DOLNA BELKA KAFLA (TYTUŁ + OPIS) -->
          <div class="relative z-10 mt-auto pt-3 pointer-events-none">
            <div
              v-if="tile.tag && tile.h >= 2"
              class="text-[9px] font-black uppercase tracking-[0.18em] mb-1"
              :style="{ color: getTileVisuals(tile).tagColor }"
            >
              {{ tile.tag }}
            </div>
            <h3 class="text-base md:text-lg font-black tracking-tight leading-tight" :class="getTileVisuals(tile).titleClass">
              {{ tile.name }}
            </h3>
            <p v-if="tile.w >= 4" class="text-[11px] font-semibold mt-1 line-clamp-1" :class="getTileVisuals(tile).descClass">
              {{ tile.desc }}
            </p>
          </div>

          <!-- RAMKA TRYBU EDYCJI -->
          <div v-if="isEditMode" class="absolute inset-0 border-2 border-dashed border-amber-400/75 rounded-[1.75rem] pointer-events-none z-20"></div>
        </div>
      </TransitionGroup>
    </div>

    <!-- DRAG CLONE (Z fizyką bezwładności) -->
    <div
      v-if="dragState.activeId && dragState.tile"
      class="fixed pointer-events-none z-[9999] rounded-[1.75rem] p-6 shadow-2xl overflow-hidden flex flex-col justify-between will-change-transform ring-2 ring-white/50 border"
      :style="{
        width: dragState.width + 'px',
        height: dragState.height + 'px',
        top: 0,
        left: 0,
        transform: `translate3d(${dragState.currX - dragState.offsetX}px, ${dragState.currY - dragState.offsetY}px, 0) scale(1.03) skew(${physics.currentSkewX}deg, ${physics.currentSkewY}deg) rotate(${physics.currentSkewX * 0.15}deg)`,
        ...getTileVisuals(dragState.tile).cardStyle
      }"
    >
      <div
        class="absolute -bottom-7 -right-7 pointer-events-none"
        :class="dragState.tile.h >= 3 ? 'w-52 h-52' : 'w-36 h-36'"
        :style="{ color: getTileVisuals(dragState.tile).watermarkColor }"
      >
        <div v-if="dragState.tile.watermark" class="w-full h-full" v-html="dragState.tile.watermark"></div>
        <component v-else :is="iconMap[dragState.tile.id]" class="w-full h-full" :stroke-width="1.4" />
      </div>

      <div class="flex justify-between items-start relative z-10">
        <div class="w-11 h-11 rounded-2xl flex items-center justify-center border" :style="getTileVisuals(dragState.tile).iconBoxStyle">
          <component :is="iconMap[dragState.tile.id]" class="w-5 h-5" :stroke-width="2" />
        </div>
      </div>

      <div class="relative z-10 mt-auto">
        <h3 class="text-lg font-black tracking-tight" :class="getTileVisuals(dragState.tile).titleClass">
          {{ dragState.tile.name }}
        </h3>
      </div>
    </div>

    <!-- CONTEXT MENU (Prawe kliknięcie - zmiana kształtu) -->
    <div
      v-if="contextMenu.show"
      class="fixed z-[100000] backdrop-blur-xl p-2.5 rounded-2xl shadow-2xl border flex flex-col gap-1 w-52 animate-fadeIn"
      :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200/80 text-slate-700'"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
      @click.stop
    >
      <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2.5 py-1.5 border-b mb-1" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        Rozmiar kafla
      </div>
      <button @click="resizeTile(contextMenu.tileId, 3, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-4 h-4 bg-slate-400 rounded"></div> Mały kwadrat (1/4)
      </button>
      <button @click="resizeTile(contextMenu.tileId, 4, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-5 h-4 bg-slate-500 rounded"></div> Kompaktowy (1/3)
      </button>
      <button @click="resizeTile(contextMenu.tileId, 6, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-6 h-4 bg-slate-600 rounded"></div> Średni poziomy (1/2)
      </button>
      <button @click="resizeTile(contextMenu.tileId, 6, 3)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-6 h-6 rounded" :style="{ backgroundColor: activeAccentHex }"></div> Duży Hero (1/2)
      </button>
      <button @click="resizeTile(contextMenu.tileId, 12, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-8 h-4 bg-slate-700 rounded"></div> Pełna szerokość
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  Zap, Map as MapIcon, Calendar, Package, Building2,
  CreditCard, Users, PlugZap, FileText, Settings, LogOut, BarChart3
} from 'lucide-vue-next'

import { useAuthStore } from '../../stores/useAuthStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useClientsStore } from '../../stores/useClientsStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useTheme } from '../../composables/useTheme'
import SystemCredits from '../../common/SystemCredits.vue'

const iconMap = {
  tickets: Zap,
  map: MapIcon,
  schedule: Calendar,
  analytics: BarChart3,
  storage: Package,
  clients: Building2,
  billings: CreditCard,
  technicians: Users,
  stations: PlugZap,
  offers: FileText,
  settings: Settings
}

defineProps({
  userRole: String,
  userEmail: String
})

const emit = defineEmits(['toggle-ui', 'switch-view', 'logout'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const stationsStore = useStationsStore()
const mapStore = useMapStore()
const storageStore = useStorageStore()
const clientsStore = useClientsStore()
const techniciansStore = useTechniciansStore()
const offersStore = useOffersStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const candidate = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
})

const effectWrapperClass = computed(() => {
  if (!authStore.isDev) return ''
  if (settingsStore.colorEffect === 'pulse') return 'bento-fx-pulse'
  if (settingsStore.colorEffect === 'breathe') return 'bento-fx-breathe'
  return ''
})

const hexWithAlpha = (hex, alpha) => {
  const clean = String(hex || '#58b347').replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean, 16)
  if (isNaN(num)) return `rgba(88, 179, 71, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const hexToSafeHsl = (hex) => {
  const clean = String(hex || '#58b347').replace('#', '')
  const r = parseInt(clean.slice(0, 2), 16) / 255
  const g = parseInt(clean.slice(2, 4), 16) / 255
  const b = parseInt(clean.slice(4, 6), 16) / 255

  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break
      case g: h = (b - r) / d + 2; break
      case b: h = (r - g) / d + 4; break
    }
    h /= 6
  }

  return {
    h: Math.round(h * 360),
    s: Math.min(82, Math.max(36, Math.round(s * 100))),
    l: Math.min(52, Math.max(38, Math.round(l * 100)))
  }
}

const activeHsl = computed(() => hexToSafeHsl(activeAccentHex.value))

const getTileVisuals = (tile) => {
  const { h, s, l } = activeHsl.value
  const dark = isDark.value
  const hex = activeAccentHex.value
  const v = tile.variant || 'clean-surface'

  if (v === 'hero-brand') {
    return {
      effectiveDark: true,
      cardStyle: {
        background: `linear-gradient(135deg, hsl(${h}, ${s}%, ${l}%) 0%, hsl(${h}, ${Math.min(90, s + 4)}%, ${l - 8}%) 55%, hsl(${h}, ${Math.min(92, s + 8)}%, ${l - 21}%) 100%)`,
        borderColor: 'rgba(255, 255, 255, 0.22)',
        boxShadow: `0 14px 32px -10px ${hexWithAlpha(hex, dark ? 0.42 : 0.5)}`
      },
      iconBoxStyle: { backgroundColor: 'rgba(255,255,255,0.20)', borderColor: 'rgba(255,255,255,0.28)', color: '#ffffff' },
      badgeStyle: { backgroundColor: 'rgba(255,255,255,0.20)', borderColor: 'rgba(255,255,255,0.30)', color: '#ffffff' },
      glowColor: `hsla(${h}, 85%, 78%, 0.35)`,
      watermarkColor: 'rgba(255, 255, 255, 0.15)',
      tagColor: `hsl(${h}, 80%, 90%)`,
      titleClass: 'text-white',
      descClass: 'text-white/80'
    }
  }

  if (v === 'hero-obsidian') {
    return {
      effectiveDark: true,
      cardStyle: {
        background: `linear-gradient(135deg, hsl(${h}, 28%, 11%) 0%, hsl(${h}, 32%, 15%) 55%, hsl(${h}, 30%, 8%) 100%)`,
        borderColor: hexWithAlpha(hex, 0.35),
        boxShadow: '0 14px 32px -10px rgba(8, 15, 26, 0.55)'
      },
      iconBoxStyle: { backgroundColor: hexWithAlpha(hex, 0.20), borderColor: hexWithAlpha(hex, 0.40), color: `hsl(${h}, 80%, 70%)` },
      badgeStyle: { backgroundColor: hexWithAlpha(hex, 0.22), borderColor: hexWithAlpha(hex, 0.45), color: `hsl(${h}, 85%, 76%)` },
      glowColor: hexWithAlpha(hex, 0.28),
      watermarkColor: hexWithAlpha(hex, 0.11),
      tagColor: `hsl(${h}, 78%, 68%)`,
      titleClass: 'text-white',
      descClass: 'text-slate-300/70'
    }
  }

  if (v === 'banner-deep') {
    return {
      effectiveDark: true,
      cardStyle: {
        background: `linear-gradient(95deg, hsl(${h}, 34%, 17%) 0%, hsl(${h}, 36%, 23%) 52%, hsl(${h}, 38%, 30%) 100%)`,
        borderColor: hexWithAlpha(hex, 0.30),
        boxShadow: '0 12px 28px -10px rgba(15, 23, 42, 0.45)'
      },
      iconBoxStyle: { backgroundColor: 'rgba(255,255,255,0.15)', borderColor: 'rgba(255,255,255,0.22)', color: '#ffffff' },
      badgeStyle: { backgroundColor: 'rgba(255,255,255,0.16)', borderColor: 'rgba(255,255,255,0.26)', color: '#ffffff' },
      glowColor: hexWithAlpha(hex, 0.25),
      watermarkColor: 'rgba(255, 255, 255, 0.09)',
      tagColor: `hsl(${h}, 82%, 75%)`,
      titleClass: 'text-white',
      descClass: 'text-white/75'
    }
  }

  if (v === 'mid-brand') {
    return {
      effectiveDark: true,
      cardStyle: {
        background: `linear-gradient(135deg, hsl(${h}, ${s}%, ${l - 9}%) 0%, hsl(${h}, ${s + 4}%, ${l - 15}%) 55%, hsl(${h}, ${s + 6}%, ${l - 25}%) 100%)`,
        borderColor: 'rgba(255,255,255,0.18)',
        boxShadow: `0 10px 24px -8px ${hexWithAlpha(hex, 0.4)}`
      },
      iconBoxStyle: { backgroundColor: 'rgba(255,255,255,0.20)', borderColor: 'rgba(255,255,255,0.24)', color: '#ffffff' },
      badgeStyle: { backgroundColor: 'rgba(255,255,255,0.20)', borderColor: 'rgba(255,255,255,0.28)', color: '#ffffff' },
      glowColor: `hsla(${h}, 80%, 72%, 0.25)`,
      watermarkColor: 'rgba(255, 255, 255, 0.12)',
      tagColor: `hsl(${h}, 82%, 82%)`,
      titleClass: 'text-white',
      descClass: 'text-white/80'
    }
  }

  if (v === 'neutral-dark') {
    return {
      effectiveDark: true,
      cardStyle: {
        background: 'linear-gradient(135deg, #1f2924 0%, #18211c 55%, #101713 100%)',
        borderColor: dark ? 'rgba(71, 85, 105, 0.55)' : 'rgba(255, 255, 255, 0.12)',
        boxShadow: '0 10px 24px -8px rgba(16, 23, 19, 0.45)'
      },
      iconBoxStyle: { backgroundColor: 'rgba(255,255,255,0.10)', borderColor: 'rgba(255,255,255,0.16)', color: `hsl(${h}, 75%, 72%)` },
      badgeStyle: { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.20)', color: '#f1f5f9' },
      glowColor: hexWithAlpha(hex, 0.20),
      watermarkColor: 'rgba(255, 255, 255, 0.07)',
      tagColor: `hsl(${h}, 72%, 68%)`,
      titleClass: 'text-white',
      descClass: 'text-slate-300/75'
    }
  }

  if (dark) {
    const isTinted = v === 'tinted-soft'
    return {
      effectiveDark: true,
      cardStyle: {
        background: isTinted
          ? `linear-gradient(135deg, hsl(222, 32%, 14%) 0%, hsl(${h}, 24%, 15%) 60%, hsl(${h}, 28%, 11%) 100%)`
          : 'linear-gradient(135deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%)',
        borderColor: isTinted ? hexWithAlpha(hex, 0.38) : 'rgba(51, 65, 85, 0.85)',
        boxShadow: '0 10px 26px -10px rgba(0, 0, 0, 0.5)'
      },
      iconBoxStyle: { backgroundColor: hex, borderColor: hexWithAlpha('#ffffff', 0.18), color: '#ffffff' },
      badgeStyle: { backgroundColor: hexWithAlpha(hex, 0.22), borderColor: hexWithAlpha(hex, 0.48), color: `hsl(${h}, 80%, 76%)` },
      glowColor: hexWithAlpha(hex, 0.22),
      watermarkColor: hexWithAlpha(hex, 0.11),
      tagColor: `hsl(${h}, 72%, 66%)`,
      titleClass: 'text-slate-100',
      descClass: 'text-slate-400'
    }
  }

  if (v === 'tinted-soft') {
    return {
      effectiveDark: false,
      cardStyle: {
        background: `linear-gradient(135deg, hsl(${h}, 55%, 97%) 0%, hsl(${h}, 48%, 92%) 55%, hsl(${h}, 42%, 84%) 100%)`,
        borderColor: hexWithAlpha(hex, 0.35),
        boxShadow: `0 8px 20px -8px ${hexWithAlpha(hex, 0.20)}`
      },
      iconBoxStyle: { backgroundColor: hex, borderColor: hex, color: '#ffffff' },
      badgeStyle: { backgroundColor: 'rgba(255,255,255,0.78)', borderColor: hexWithAlpha(hex, 0.40), color: `hsl(${h}, ${s + 10}%, 26%)` },
      glowColor: hexWithAlpha(hex, 0.20),
      watermarkColor: `hsla(${h}, ${s}%, 28%, 0.11)`,
      tagColor: `hsl(${h}, ${s + 8}%, 30%)`,
      titleClass: 'text-slate-900',
      descClass: 'text-slate-600'
    }
  }

  return {
    effectiveDark: false,
    cardStyle: {
      background: `linear-gradient(135deg, #ffffff 0%, hsl(${h}, 35%, 97%) 62%, hsl(${h}, 30%, 90%) 100%)`,
      borderColor: hexWithAlpha(hex, 0.28),
      boxShadow: '0 8px 20px -8px rgba(15, 23, 42, 0.08)'
    },
    iconBoxStyle: { backgroundColor: `hsl(${h}, ${s}%, ${l - 12}%)`, borderColor: 'transparent', color: '#ffffff' },
    badgeStyle: { backgroundColor: hexWithAlpha(hex, 0.14), borderColor: hexWithAlpha(hex, 0.34), color: `hsl(${h}, ${s + 10}%, 26%)` },
    glowColor: hexWithAlpha(hex, 0.18),
    watermarkColor: `hsla(${h}, ${s}%, 28%, 0.09)`,
    tagColor: `hsl(${h}, ${s + 6}%, 32%)`,
    titleClass: 'text-slate-900',
    descClass: 'text-slate-600'
  }
}

const ekoenWatermark = `<svg viewBox="0 0 200 200" fill="none" class="w-full h-full"><path d="M100 10C149.706 10 190 50.2944 190 100C190 149.706 149.706 190 100 190C50.2944 190 10 149.706 10 100C10 50.2944 50.2944 10 100 10Z" stroke="currentColor" stroke-width="10"/><circle cx="100" cy="100" r="68" fill="currentColor" fill-opacity="0.2"/><path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="currentColor"/></svg>`

const defaultTiles = [
  {
    id: 'tickets', w: 6, h: 3, variant: 'hero-brand',
    tag: 'Operacje Live', name: 'Zgłoszenia', desc: 'Centrum awarii, Axon Connect i zgłoszenia wewnętrzne',
    watermark: ekoenWatermark
  },
  {
    id: 'map', w: 6, h: 3, variant: 'hero-obsidian',
    tag: 'Geolokalizacja', name: 'Mapa Systemu', desc: 'Podgląd stacji, stref techników i planer tras'
  },
  {
    id: 'schedule', w: 8, h: 2, variant: 'banner-deep',
    tag: 'Planowanie', name: 'Harmonogram', desc: 'Kalendarz wizyt serwisowych i dyspozycja zespołu w terenie'
  },
  {
    id: 'analytics', w: 4, h: 2, variant: 'tinted-soft',
    tag: 'Business Intelligence', name: 'Analityka i Raporty', desc: 'Modele BI, wykresy i zestawienia księgowe'
  },
  {
    id: 'storage', w: 4, h: 2, variant: 'tinted-soft',
    tag: 'Logistyka', name: 'Magazyn', desc: 'Stany części, przesunięcia i flota'
  },
  {
    id: 'clients', w: 4, h: 2, variant: 'clean-surface',
    tag: 'Baza B2B', name: 'Klienci CRM', desc: 'Kontrahenci, umowy SLA i kontakty'
  },
  {
    id: 'billings', w: 4, h: 2, variant: 'tinted-soft',
    tag: 'Finanse', name: 'Rozliczenia', desc: 'Cenniki, raporty i fakturowanie'
  },
  {
    id: 'technicians', w: 3, h: 2, variant: 'clean-surface',
    tag: 'Zespół', name: 'Technicy', desc: 'Kadry, SEP i pojazdy'
  },
  {
    id: 'stations', w: 3, h: 2, variant: 'mid-brand',
    tag: 'Infrastruktura', name: 'Stacje', desc: 'Baza ładowarek QP'
  },
  {
    id: 'offers', w: 3, h: 2, variant: 'clean-surface',
    tag: 'Sprzedaż', name: 'Oferty', desc: 'Wyceny i dokumenty'
  },
  {
    id: 'settings', w: 3, h: 2, variant: 'neutral-dark',
    tag: 'System', name: 'Ustawienia', desc: 'Motyw i preferencje'
  }
]

const canAccessTile = (tileId) => {
  if (tileId === 'settings') return true
  if (tileId === 'offers') return Boolean(authStore.offerPermissions?.canViewPanel)
  return authStore.hasPanelAccess ? authStore.hasPanelAccess(tileId) : true
}

const layout = ref([])
const visibleLayout = computed(() => layout.value.filter(t => canAccessTile(t.id)))

const liveBadgesMap = computed(() => {
  const out = {}

  const openTix = (ticketsStore.tickets || []).filter(t => {
    const st = `${t.status || ''} ${t.ticket_status || ''} ${t.settlement_status || ''}`.toLowerCase()
    if (st.includes('zakończ') || st.includes('zamknięt') || st.includes('closed') || st.includes('anulow') || st.includes('done')) return false
    if ((st.includes('rozliczone') || st.includes('poprawione')) && !st.includes('nierozliczone') && !st.includes('wstępn')) return false
    return true
  }).length
  out.tickets = openTix > 0 ? `${openTix} aktywnych` : 'Aktywne'

  const todayIso = new Date().toISOString().slice(0, 10)
  const todayVisits = (scheduleStore.events || []).filter(ev =>
    ev.start_time && String(ev.start_time).startsWith(todayIso) && String(ev.event_type || '').toLowerCase() !== 'absence'
  ).length
  if (todayVisits > 0) out.schedule = `Dziś: ${todayVisits}`

  const stationsPool = (stationsStore.stations?.length ? stationsStore.stations : mapStore.stations) || []
  if (stationsPool.length > 0) out.stations = `${stationsPool.length} QP`

  const thr = storageStore.lowStockThreshold !== undefined ? Number(storageStore.lowStockThreshold) : 3
  const lowParts = (storageStore.parts || []).filter(p => !p.vehicle_plate && (parseInt(p.zg_stock, 10) || 0) <= thr).length
  if (lowParts > 0) out.storage = `Niski stan: ${lowParts}`

  const drafts = offersStore.kpiStats?.draftsCount || 0
  if (drafts > 0) out.offers = `Do wyceny: ${drafts}`

  if ((clientsStore.clients || []).length > 0) out.clients = `${clientsStore.clients.length} firm`
  if ((techniciansStore.technicians || []).length > 0) out.technicians = `${techniciansStore.technicians.length} os.`
  if (settingsStore.totalFeedbackUnread > 0) out.settings = `Nowe: ${settingsStore.totalFeedbackUnread}`

  return out
})

const getTileLiveBadge = (tileId) => liveBadgesMap.value[tileId] || ''

const saveLayout = () => {
  const minimal = layout.value.map(({ id, w, h }) => ({ id, w, h }))
  settingsStore.syncModuleState('bentoLayout', minimal, 'ekoen_bento_layout')
}

const loadLayout = () => {
  const catalog = Object.fromEntries(defaultTiles.map(t => [t.id, t]))
  const savedRaw = localStorage.getItem('ekoen_bento_layout')
  if (savedRaw) {
    try {
      const saved = JSON.parse(savedRaw)
      if (Array.isArray(saved) && saved.length > 0) {
        const merged = saved
          .filter(item => catalog[item.id])
          .map(item => ({ ...catalog[item.id], w: item.w, h: item.h }))
        const existingIds = new Set(merged.map(m => m.id))
        defaultTiles.forEach(t => {
          if (!existingIds.has(t.id)) merged.push({ ...t })
        })
        layout.value = merged
        return
      }
    } catch (_) {}
  }
  layout.value = defaultTiles.map(t => ({ ...t }))
}

const resetLayout = () => {
  localStorage.removeItem('ekoen_bento_layout')
  layout.value = defaultTiles.map(t => ({ ...t }))
  contextMenu.show = false
  saveLayout()
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadLayout()
})

const isMobile = ref(window.innerWidth < 768)
const handleViewportResize = () => {
  isMobile.value = window.innerWidth < 768
}

const getTileGridSpanStyle = (tile) => {
  if (isMobile.value) {
    return {
      gridColumn: tile.w >= 6 ? 'span 12' : 'span 6',
      gridRow: 'span 2'
    }
  }
  return {
    gridColumn: `span ${tile.w}`,
    gridRow: `span ${tile.h}`
  }
}

const isEditMode = ref(false)
const contextMenu = reactive({ show: false, x: 0, y: 0, tileId: null })

const toggleEditMode = () => {
  isEditMode.value = !isEditMode.value
  contextMenu.show = false
  if (!isEditMode.value) saveLayout()
}

const disableEditMode = () => {
  contextMenu.show = false
}

const openTileSettings = (tile, e) => {
  if (!isEditMode.value) isEditMode.value = true
  contextMenu.tileId = tile.id
  contextMenu.x = Math.min(e.clientX, window.innerWidth - 220)
  contextMenu.y = Math.min(e.clientY, window.innerHeight - 230)
  contextMenu.show = true
}

const resizeTile = (id, newW, newH) => {
  const t = layout.value.find(x => x.id === id)
  if (t) { t.w = newW; t.h = newH }
  contextMenu.show = false
  saveLayout()
}

const handleTileClick = (tile) => {
  if (isEditMode.value) return
  emit('switch-view', tile.id)
}

const dragState = reactive({
  activeId: null, tile: null,
  currX: 0, currY: 0,
  offsetX: 0, offsetY: 0,
  width: 0, height: 0,
  lastTime: 0
})

const physics = reactive({
  currentSkewX: 0, currentSkewY: 0,
  targetSkewX: 0, targetSkewY: 0,
  velocityX: 0, velocityY: 0,
  isReleasing: false
})

let rafId = null

const onPointerDown = (tile, e) => {
  if (!isEditMode.value || e.button !== 0) return
  e.preventDefault()
  if (e.currentTarget?.setPointerCapture) {
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch (_) {}
  }

  const el = e.currentTarget
  const rect = el.getBoundingClientRect()

  dragState.tile = tile
  dragState.activeId = tile.id
  dragState.width = rect.width
  dragState.height = rect.height
  dragState.offsetX = e.clientX - rect.left
  dragState.offsetY = e.clientY - rect.top
  dragState.currX = e.clientX
  dragState.currY = e.clientY
  dragState.lastTime = performance.now()

  physics.currentSkewX = 0; physics.currentSkewY = 0
  physics.targetSkewX = 0; physics.targetSkewY = 0
  physics.velocityX = 0; physics.velocityY = 0
  physics.isReleasing = false

  window.addEventListener('pointermove', onPointerMove, { passive: false })
  window.addEventListener('pointerup', onPointerUp)
  window.addEventListener('pointercancel', onPointerUp)

  physicsLoop()
}

const onPointerMove = (e) => {
  if (!dragState.activeId) return
  e.preventDefault()

  const now = performance.now()
  const dt = Math.max(1, now - dragState.lastTime)
  const dx = e.clientX - dragState.currX
  const dy = e.clientY - dragState.currY

  dragState.currX = e.clientX
  dragState.currY = e.clientY
  dragState.lastTime = now

  const tX = (dx / dt) * -6
  const tY = (dy / dt) * 6

  physics.targetSkewX = Math.max(-8, Math.min(8, tX))
  physics.targetSkewY = Math.max(-8, Math.min(8, tY))

  const elementsUnderCursor = document.elementsFromPoint(e.clientX, e.clientY)
  const targetTileEl = elementsUnderCursor.find(
    el => el.classList.contains('bento-tile') && el.dataset.id !== dragState.activeId
  )

  if (targetTileEl) {
    swapTiles(dragState.activeId, targetTileEl.dataset.id)
  }
}

const swapTiles = (id1, id2) => {
  const idx1 = layout.value.findIndex(t => t.id === id1)
  const idx2 = layout.value.findIndex(t => t.id === id2)
  if (idx1 !== -1 && idx2 !== -1) {
    const temp = layout.value[idx1]
    layout.value[idx1] = layout.value[idx2]
    layout.value[idx2] = temp
  }
}

const physicsLoop = () => {
  if (!dragState.activeId && !physics.isReleasing) return

  if (physics.isReleasing) {
    physics.targetSkewX = 0
    physics.targetSkewY = 0
  }

  const tension = 0.16
  const friction = 0.65

  const ax = (physics.targetSkewX - physics.currentSkewX) * tension
  const ay = (physics.targetSkewY - physics.currentSkewY) * tension

  physics.velocityX = (physics.velocityX + ax) * friction
  physics.velocityY = (physics.velocityY + ay) * friction

  physics.currentSkewX += physics.velocityX
  physics.currentSkewY += physics.velocityY

  physics.targetSkewX *= 0.8
  physics.targetSkewY *= 0.8

  if (physics.isReleasing && Math.abs(physics.velocityX) < 0.08 && Math.abs(physics.currentSkewX) < 0.08) {
    physics.isReleasing = false
    dragState.activeId = null
    dragState.tile = null
    saveLayout()
    return
  }

  rafId = requestAnimationFrame(physicsLoop)
}

const onPointerUp = () => {
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
  window.removeEventListener('pointercancel', onPointerUp)
  physics.isReleasing = true
}

onMounted(() => {
  loadLayout()
  window.addEventListener('resize', handleViewportResize)

  if (!ticketsStore.tickets?.length) ticketsStore.fetchTicketsData?.()
  if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData?.(true)
  if (!mapStore.stations?.length && !stationsStore.stations?.length) mapStore.fetchMapData?.(true)
})

onUnmounted(() => {
  if (rafId) cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleViewportResize)
  window.removeEventListener('pointermove', onPointerMove)
  window.removeEventListener('pointerup', onPointerUp)
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }

.animate-fadeIn { animation: fadeIn 0.18s ease-out; }
@keyframes fadeIn { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }

.bento-move {
  transition: transform 0.3s cubic-bezier(0.25, 1, 0.5, 1);
}

@keyframes bentoPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.18) brightness(1.03); }
}
@keyframes bentoBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.05); }
}
.bento-fx-pulse .bento-tile { animation: bentoPulse 3.2s ease-in-out infinite; }
.bento-fx-breathe .bento-tile { animation: bentoBreathe 5s ease-in-out infinite; }
</style>