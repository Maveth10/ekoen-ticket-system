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
      <ChristmasAccents variant="bento-ambient" :isDark="isDark" />
    </div>

    <!-- PŁYWAJĄCY PASEK EDYCJI (Desktop + Mobile) -->
    <div
      v-if="isEditMode"
      @click.stop
      class="fixed bottom-5 left-1/2 -translate-x-1/2 z-[120] w-max max-w-[94vw] bg-slate-900/95 backdrop-blur-md text-white px-3.5 sm:px-4 py-2.5 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-2.5 sm:gap-3 animate-fadeIn"
      style="margin-bottom: env(safe-area-inset-bottom, 0px);"
    >
      <span class="text-[10px] font-black uppercase tracking-widest text-amber-400 pl-1 whitespace-nowrap">Tryb edycji</span>
      <div class="w-px h-4 bg-white/15 shrink-0"></div>
      <button @click="resetLayout" class="text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-rose-400 transition-colors px-2 py-1 cursor-pointer whitespace-nowrap">
        Resetuj
      </button>
      <button
        @click="toggleEditMode"
        class="text-white text-[10px] font-black uppercase tracking-widest px-3.5 sm:px-4 py-1.5 rounded-xl transition-all cursor-pointer hover:brightness-95 whitespace-nowrap"
        :style="{ backgroundColor: activeAccentHex }"
      >
        Gotowe
      </button>
    </div>

    <!-- GÓRNY PASEK MOBILNY / TABLETOWY (< 1024px) -->
    <header
      class="lg:hidden shrink-0 px-4 pt-4 pb-2 flex items-center justify-between gap-3 relative z-20"
      style="padding-top: max(1rem, env(safe-area-inset-top, 0px));"
    >
      <div class="flex items-center gap-3 min-w-0 group">
        <div
          class="relative w-10 h-10 rounded-2xl flex items-center justify-center border shrink-0 shadow-xs"
          :class="isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-white/90 border-slate-200'"
        >
          <ChristmasAccents variant="hat" size="sm" />
          <svg viewBox="0 0 200 200" class="w-6 h-6" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="90" :stroke="activeAccentHex" stroke-width="14" />
            <circle cx="100" cy="100" r="68" :fill="activeAccentHex" />
            <path d="M85 70H135V85H85V70ZM65 92.5H115V107.5H65V92.5ZM85 115H135V130H85V115Z" fill="white" />
          </svg>
        </div>
        <div class="min-w-0">
          <div class="font-black text-base tracking-tight leading-none" :class="isDark ? 'text-white' : 'text-slate-900'">
            EKO<span :style="{ color: activeAccentHex }">EN</span>
          </div>
          <div class="text-[11px] font-bold text-slate-400 truncate mt-0.5">
            {{ isEditMode ? 'Przeciągnij kafel, aby zmienić kolejność' : (formatAccountName(userEmail) || userRole || 'Pulpit mobilny') }}
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0">
        <button
          type="button"
          @click="emit('logout')"
          class="h-10 px-3.5 rounded-2xl border flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer"
          :class="isDark
            ? 'bg-slate-900/90 text-slate-300 border-slate-800 active:bg-rose-950/80 active:text-rose-300'
            : 'bg-white/90 text-slate-600 border-slate-200 active:bg-red-50 active:text-red-600 shadow-2xs'"
        >
          <LogOut class="w-4 h-4" :stroke-width="2.3" />
          <span class="hidden sm:inline">Wyloguj</span>
        </button>
      </div>
    </header>

    <!-- ZWINIĘTY PODPIS TWÓRCÓW NA DESKTOPIE (Rozwija się po najechaniu — nie nachodzi na kafle) -->
    <div
      v-if="!isEditMode"
      class="fixed bottom-3.5 left-2 z-[105] hidden lg:flex items-center group/credits rounded-full border shadow-md backdrop-blur-md h-8 px-2 hover:px-3.5 transition-all duration-300 cursor-default select-none overflow-hidden max-w-[32px] hover:max-w-[310px]"
      :class="isDark
        ? 'bg-slate-900/90 border-slate-700/90 text-slate-400 hover:border-slate-600'
        : 'bg-white/90 border-slate-200/90 text-slate-500 hover:border-slate-300'"
      title="Designed & Developed by JD & PS"
    >
      <span class="w-4 h-4 rounded-full flex items-center justify-center text-[11px] font-black shrink-0 leading-none" :style="{ color: activeAccentHex }">
        ©
      </span>
      <span class="ml-2 text-[9.5px] font-black uppercase tracking-widest whitespace-nowrap opacity-0 group-hover/credits:opacity-100 transition-opacity duration-200">
        Designed &amp; Developed by <strong :style="{ color: activeAccentHex }">JD</strong> &amp; <strong :style="{ color: activeAccentHex }">PS</strong>
      </span>
    </div>

    <!-- DYSKRETNY PRZYCISK WYLOGOWANIA NA DESKTOPIE (tylko >= 1024px) -->
    <button
      v-if="!isEditMode"
      type="button"
      @click="emit('logout')"
      class="fixed bottom-6 right-6 z-[110] hidden lg:flex border shadow-lg backdrop-blur-md px-4 py-2.5 rounded-2xl items-center gap-2 transition-all duration-200 active:scale-95 group cursor-pointer"
      :class="isDark
        ? 'bg-slate-900/90 hover:bg-rose-950/80 text-slate-300 hover:text-rose-300 border-slate-700 hover:border-rose-800'
        : 'bg-white/90 hover:bg-red-50 text-slate-500 hover:text-red-600 border-slate-200/90 hover:border-red-200'"
      :title="`Wyloguj (${userEmail || userRole})`"
    >
      <LogOut class="w-4 h-4 transition-transform group-hover:-translate-x-0.5" :stroke-width="2.2" />
      <span class="text-[10px] font-black uppercase tracking-widest">Wyloguj</span>
    </button>

    <!-- SIATKA BENTO BOX -->
    <div
      class="flex-1 overflow-y-auto px-3.5 sm:px-6 lg:px-10 pt-2 lg:pt-8 pb-10 lg:pb-20 custom-scrollbar relative z-10"
      style="padding-bottom: max(2rem, env(safe-area-inset-bottom, 0px));"
      ref="gridContainer"
      @click.self="disableEditMode"
    >
      <TransitionGroup
        name="bento"
        tag="div"
        class="grid grid-cols-12 gap-3 sm:gap-3.5 lg:gap-4 auto-rows-[74px] sm:auto-rows-[90px] lg:auto-rows-[104px] relative pb-6 max-w-[1600px] mx-auto"
        @click.self="disableEditMode"
      >
        <div
          v-for="(tile, tIdx) in visibleLayout"
          :key="tile.id"
          :data-id="tile.id"
          class="bento-tile group relative rounded-[1.4rem] md:rounded-[1.75rem] p-4 sm:p-5 lg:p-6 overflow-hidden transition-all duration-300 ease-out flex flex-col justify-between border"
          :class="[
            isEditMode
              ? 'cursor-grab hover:shadow-xl hover:-translate-y-0.5 touch-none'
              : 'cursor-pointer lg:hover:-translate-y-1 lg:hover:shadow-xl active:scale-[0.98] touch-pan-y',
            dragState.activeId === tile.id ? 'opacity-0' : 'opacity-100'
          ]"
          :style="{ ...getTileGridSpanStyle(tile, tIdx), ...getTileVisuals(tile).cardStyle }"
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

          <!-- Świąteczna choinka na Mapie i machający bałwanek na Harmonogramie -->
          <ChristmasAccents v-if="tile.id === 'map'" variant="mini-tree" />
          <ChristmasAccents v-else-if="tile.id === 'schedule'" variant="mini-snowman" />

          <!-- GÓRNA BELKA KAFLA (IKONA Z CZAPKĄ MIKOŁAJA + PLAKIETKĄ POWIADOMIEŃ + PRZYCISK ROZMIARU W EDYCJI / LICZNIK) -->
          <div class="flex justify-between items-start relative z-10 pointer-events-none">
            <div
              class="w-11 h-11 rounded-2xl flex items-center justify-center transition-transform duration-300 group-hover:scale-105 border relative"
              :style="getTileVisuals(tile).iconBoxStyle"
            >
              <ChristmasAccents v-if="tIdx === 0" variant="hat" size="sm" />
              <component :is="iconMap[tile.id]" class="w-5 h-5" :stroke-width="2" />
              <span
                v-if="getTileAlertCount(tile.id) > 0"
                class="absolute -top-2 -right-2 min-w-[20px] h-[20px] px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-black font-mono flex items-center justify-center shadow-md ring-2 animate-pulse z-20"
                :class="(tile.variant === 'hero-brand' || tile.variant === 'mid-brand' || !getTileVisuals(tile).effectiveDark)
                  ? 'ring-white'
                  : 'ring-slate-900'"
              >
                {{ getTileAlertCount(tile.id) > 99 ? '99' : getTileAlertCount(tile.id) }}
              </span>
            </div>

            <!-- Przycisk zmiany rozmiaru na dotyku i myszce w trybie edycji -->
            <button
              v-if="isEditMode"
              type="button"
              @pointerdown.stop
              @click.stop="openTileSettings(tile, $event)"
              class="pointer-events-auto h-8 px-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-950 text-amber-300 border border-amber-400/50 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 shadow-md active:scale-95 cursor-pointer z-30"
              title="Zmień rozmiar kafla"
            >
              <span>Rozmiar ▾</span>
            </button>

            <div
              v-else-if="getTileLiveBadge(tile.id)"
              class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase backdrop-blur-md border"
              :style="getTileVisuals(tile).badgeStyle"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse"></span>
              <span>{{ getTileLiveBadge(tile.id) }}</span>
            </div>
            <div
              v-else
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

    <!-- PRZEZROCZYSTE TŁO ZAMYKAJĄCE MENU ROZMIARU PO DOTKNIĘCIU OBOK -->
    <div
      v-if="contextMenu.show"
      class="fixed inset-0 z-[99990]"
      @click.stop="contextMenu.show = false"
    ></div>

    <!-- CONTEXT MENU (Zmiana kształtu kafla na Desktopie i Mobile) -->
    <div
      v-if="contextMenu.show"
      class="fixed z-[100000] backdrop-blur-xl p-2.5 rounded-2xl shadow-2xl border flex flex-col gap-1 w-56 animate-fadeIn"
      :class="isDark ? 'bg-slate-900/95 border-slate-700 text-slate-100' : 'bg-white/95 border-slate-200/80 text-slate-700'"
      :style="{ top: contextMenu.y + 'px', left: contextMenu.x + 'px' }"
      @click.stop
    >
      <div class="text-[9px] font-black text-slate-400 uppercase tracking-widest px-2.5 py-1.5 border-b mb-1 flex items-center justify-between" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <span>Rozmiar kafla</span>
        <button type="button" @click="contextMenu.show = false" class="text-xs font-black text-slate-400 hover:text-rose-500 cursor-pointer">✕</button>
      </div>
      <button @click="resizeTile(contextMenu.tileId, 3, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-4 h-4 bg-slate-400 rounded shrink-0"></div>
        <span>{{ viewportTier === 'phone' ? 'Pół szerokości (1/2)' : 'Mały kwadrat (1/4)' }}</span>
      </button>
      <button v-if="viewportTier !== 'phone'" @click="resizeTile(contextMenu.tileId, 4, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-5 h-4 bg-slate-500 rounded shrink-0"></div>
        <span>Kompaktowy (1/3)</span>
      </button>
      <button @click="resizeTile(contextMenu.tileId, 6, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-6 h-4 bg-slate-600 rounded shrink-0"></div>
        <span>{{ viewportTier === 'phone' ? 'Pełna szerokość (1/1)' : 'Średni poziomy (1/2)' }}</span>
      </button>
      <button @click="resizeTile(contextMenu.tileId, 6, 3)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-6 h-6 rounded shrink-0" :style="{ backgroundColor: activeAccentHex }"></div>
        <span>{{ viewportTier === 'phone' ? 'Duży Hero (Wysoki)' : 'Duży Hero (1/2)' }}</span>
      </button>
      <button v-if="viewportTier !== 'phone'" @click="resizeTile(contextMenu.tileId, 12, 2)" class="text-left px-2.5 py-2 text-xs font-bold rounded-xl transition-colors flex items-center gap-2.5 cursor-pointer" :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'">
        <div class="w-8 h-4 bg-slate-700 rounded shrink-0"></div>
        <span>Pełna szerokość</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  Zap, Map as MapIcon, Calendar, Package, Building2,
  CreditCard, Users, PlugZap, FileText, Settings, LogOut, BarChart3, MessageSquare
} from 'lucide-vue-next'

import { useAuthStore } from '../../stores/useAuthStore'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useClientsStore } from '../../stores/useClientsStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useGroupTicketsStore, isGroupActionClosed } from '../../stores/useGroupTicketsStore'
import { useTheme } from '../../composables/useTheme'
import { formatAccountName } from '../../composables/userFormat'
import ChristmasAccents from '../../common/ChristmasAccents.vue'

const iconMap = {
  hotline: MessageSquare,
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
const hotlineStore = useHotlineStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const stationsStore = useStationsStore()
const mapStore = useMapStore()
const storageStore = useStorageStore()
const clientsStore = useClientsStore()
const techniciansStore = useTechniciansStore()
const offersStore = useOffersStore()
const gtStore = useGroupTicketsStore()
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
    id: 'schedule', w: 4, h: 2, variant: 'banner-deep',
    tag: 'Planowanie', name: 'Harmonogram', desc: 'Kalendarz wizyt i dyspozycja zespołu'
  },
  {
    id: 'hotline', w: 4, h: 2, variant: 'mid-brand',
    tag: 'Forum Działów', name: 'Infolinia • Wątki', desc: 'Wątki zgłoszeń, Call Center i przekazywanie na działy'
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
  const openThreads = (hotlineStore.threads || []).filter(th => !hotlineStore.isThreadClosed(th)).length
  if (openThreads > 0) out.hotline = `${openThreads} otwartych`
  if ((techniciansStore.technicians || []).length > 0) out.technicians = `${techniciansStore.technicians.length} os.`
  if (settingsStore.totalFeedbackUnread > 0) out.settings = `Nowe: ${settingsStore.totalFeedbackUnread}`

  return out
})

const getTileLiveBadge = (tileId) => liveBadgesMap.value[tileId] || ''

const normalizePersonKey = (val) =>
  String(val || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const normalizedUserRole = computed(() => String(authStore.user?.role || '').trim().toUpperCase())
const isAdminOrHigher = computed(() =>
  authStore.isDev || ['ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER'].includes(normalizedUserRole.value)
)
const isTechnicianRole = computed(() =>
  normalizedUserRole.value === 'TECHNICIAN' || normalizedUserRole.value === 'SUBCONTRACTOR'
)

const currentTechIdentity = computed(() => {
  const rawLogin = String(authStore.user?.email || authStore.user?.username || '').trim()
  if (!rawLogin) return { ids: new Set(), names: new Set() }

  const loginLow = rawLogin.toLowerCase()
  const localPartKey = normalizePersonKey(loginLow.split('@')[0])
  const formattedKey = normalizePersonKey(formatAccountName(rawLogin))

  const ids = new Set()
  const names = new Set()
  if (localPartKey) names.add(localPartKey)
  if (formattedKey) names.add(formattedKey)

  const localTokens = localPartKey.split(' ').filter(Boolean)

  ;(techniciansStore.technicians || []).forEach(t => {
    if (!t) return
    const tMail = String(t.email || '').trim().toLowerCase()
    const tNameNorm = normalizePersonKey(t.name)
    const tTokens = tNameNorm.split(' ').filter(Boolean)

    const exactEmail = Boolean(tMail && tMail === loginLow)
    const exactName = Boolean(tNameNorm && (tNameNorm === localPartKey || tNameNorm === formattedKey))
    const initialAndSurname = Boolean(
      localTokens.length === 2 &&
      localTokens[0].length === 1 &&
      tTokens.length >= 2 &&
      tTokens[0].startsWith(localTokens[0]) &&
      tTokens[tTokens.length - 1] === localTokens[1]
    )

    if (exactEmail || exactName || initialAndSurname) {
      if (t.id) ids.add(String(t.id).trim().toLowerCase())
      if (tNameNorm) names.add(tNameNorm)
    }
  })

  return { ids, names }
})

const bentoAlertCountsMap = computed(() => {
  const alerts = {
    hotline: hotlineStore.deptBadgeCount || 0,
    tickets: 0,
    offers: 0,
    settings: settingsStore.totalFeedbackUnread || 0
  }

  // 1. Plakietka na Ofertach (prośby o ofertę / szkice do wyceny dla Admin i wyżej)
  if (isAdminOrHigher.value && authStore.offerPermissions?.canViewPanel) {
    if (offersStore.kpiStats && typeof offersStore.kpiStats.draftsCount === 'number') {
      alerts.offers = offersStore.kpiStats.draftsCount
    } else {
      alerts.offers = (offersStore.offers || []).filter(o => {
        const st = String(o.status_offer || '').trim().toUpperCase()
        if (['ANULOWANE', 'ODRZUCONA', 'ZAAKCEPTOWANA', 'WYSŁANA', 'ARCHIWUM'].includes(st)) return false
        return st === 'PRZYGOTOWANIE' || !o.offer_number || o.offer_number === '-'
      }).length
    }
  }

  // 2. Plakietka na Zgłoszeniach (przypisane zlecenia i stacje GT z aktywną uwagą dla Technika)
  if (isTechnicianRole.value) {
    const { ids, names } = currentTechIdentity.value
    if (ids.size > 0 || names.size > 0) {
      const isAssignedToMe = (rawAssigned) => {
        const clean = String(rawAssigned || '').trim()
        if (!clean) return false
        return clean.split(/[,;/]+/).map(s => s.trim()).filter(Boolean).some(part => {
          if (ids.has(part.toLowerCase())) return true
          const normPart = normalizePersonKey(part)
          return Boolean(normPart && names.has(normPart))
        })
      }

      const seenCodes = new Set()
      let tCount = 0

      ;(ticketsStore.tickets || []).forEach(t => {
        if (!t) return
        const code = String(t.ticket_code || t.ekoen_code || t.ticket_number || t.id || '').trim().toLowerCase()
        if (!code || seenCodes.has(code)) return
        seenCodes.add(code)

        const stCombined = `${t.status || ''} ${t.ticket_status || ''} ${t.settlement_status || ''}`.toLowerCase()
        if (stCombined.includes('anulow') || stCombined.includes('cancel')) return
        const isClosedAndSettled =
          (stCombined.includes('zakończ') || stCombined.includes('zamknięt') || stCombined.includes('closed')) &&
          (stCombined.includes('rozliczone') || stCombined.includes('poprawione')) &&
          !stCombined.includes('nierozliczone') &&
          !stCombined.includes('wstępn')
        if (isClosedAndSettled) return

        const attStatus = String(t.attention_status || '').trim().toUpperCase()
        if (attStatus === 'DONE') return
        const attNote = String(t.attention_note || '').trim()
        const hasAttention =
          (attNote !== '' && attNote !== '-') ||
          (attStatus !== '' && !['BRAK', 'NONE', 'FALSE', '0', 'OK'].includes(attStatus))

        if (hasAttention && isAssignedToMe(t.technician_id || t.technician || t.tech)) {
          tCount++
        }
      })

      ;(gtStore.groups || []).forEach(grp => {
        if (isGroupActionClosed(grp)) return
        ;(grp.items || []).forEach(it => {
          if (String(it.attention_status || '').toUpperCase() === 'ACTIVE' && isAssignedToMe(it.technician_id)) {
            tCount++
          }
        })
      })

      alerts.tickets = tCount
    }
  }

  return alerts
})

const getTileAlertCount = (tileId) => bentoAlertCountsMap.value[tileId] || 0

const gridContainer = ref(null)

const broadcastBentoOrder = (minimalArr) => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('ekoen:bento-layout-updated', { detail: minimalArr }))
  }
}

const saveLayout = () => {
  const minimal = layout.value.map(({ id, w, h }) => ({ id, w, h }))
  settingsStore.syncModuleState('bentoLayout', minimal, 'ekoen_bento_layout')
  broadcastBentoOrder(minimal)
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
        if (!existingIds.has('hotline')) {
          const schTile = merged.find(m => m.id === 'schedule')
          if (schTile && schTile.w === 8) schTile.w = 4
          const schIdx = merged.findIndex(m => m.id === 'schedule')
          const hotDef = defaultTiles.find(t => t.id === 'hotline')
          if (hotDef) {
            if (schIdx > -1) merged.splice(schIdx + 1, 0, { ...hotDef })
            else merged.push({ ...hotDef })
            existingIds.add('hotline')
          }
        }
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

const resolveViewportTier = () => {
  if (typeof window === 'undefined') return 'desktop'
  if (window.innerWidth < 640) return 'phone'
  if (window.innerWidth < 1024) return 'tablet'
  return 'desktop'
}

const viewportTier = ref(resolveViewportTier())
const handleViewportResize = () => {
  viewportTier.value = resolveViewportTier()
  contextMenu.show = false
}

const getTileGridSpanStyle = (tile, idx = 0) => {
  if (viewportTier.value === 'phone') {
    const rowSpan = tile.h >= 3 ? 'span 3' : 'span 2'
    if (tile.w >= 6) {
      return { gridColumn: 'span 12', gridRow: rowSpan }
    }
    if (!isEditMode.value) {
      const list = visibleLayout.value
      const isLast = idx === list.length - 1
      let smallRunCount = 0
      for (let i = idx; i >= 0 && list[i].w < 6; i--) smallRunCount++
      if (isLast && smallRunCount % 2 === 1) {
        return { gridColumn: 'span 12', gridRow: rowSpan }
      }
    }
    return {
      gridColumn: 'span 6',
      gridRow: rowSpan
    }
  }

  if (viewportTier.value === 'tablet') {
    const rowSpan = tile.h >= 3 ? 'span 3' : 'span 2'
    if (tile.w >= 8) return { gridColumn: 'span 12', gridRow: rowSpan }
    if (tile.w >= 6) return { gridColumn: 'span 6', gridRow: rowSpan }
    return { gridColumn: 'span 4', gridRow: rowSpan }
  }

  return {
    gridColumn: `span ${tile.w}`,
    gridRow: `span ${tile.h}`
  }
}

const isEditMode = ref(false)
const contextMenu = reactive({ show: false, x: 0, y: 0, tileId: null })
let suppressNextTileClick = false
let longPressTimer = null

const clearLongPressTimer = () => {
  if (longPressTimer) {
    clearTimeout(longPressTimer)
    longPressTimer = null
  }
}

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
  const rawX = e?.clientX ?? (window.innerWidth / 2 - 112)
  const rawY = e?.clientY ?? (window.innerHeight / 2 - 130)
  contextMenu.tileId = tile.id
  contextMenu.x = Math.max(12, Math.min(rawX, window.innerWidth - 236))
  contextMenu.y = Math.max(12, Math.min(rawY, window.innerHeight - 280))
  contextMenu.show = true
}

const resizeTile = (id, newW, newH) => {
  const t = layout.value.find(x => x.id === id)
  if (t) { t.w = newW; t.h = newH }
  contextMenu.show = false
  saveLayout()
}

const handleTileClick = (tile) => {
  if (suppressNextTileClick) {
    suppressNextTileClick = false
    return
  }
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

const checkAndSwapUnderPoint = (clientX, clientY) => {
  const elementsUnderCursor = document.elementsFromPoint(clientX, clientY)
  const targetTileEl = elementsUnderCursor.find(
    el => el.classList?.contains('bento-tile') && el.dataset.id !== dragState.activeId
  )
  if (targetTileEl) {
    swapTiles(dragState.activeId, targetTileEl.dataset.id)
  }
}

const onPointerDown = (tile, e) => {
  // Na urządzeniach dotykowych długie przytrzymanie kafla (0.45 s) włącza tryb edycji Bento
  if (!isEditMode.value) {
    if (e.pointerType === 'touch') {
      clearLongPressTimer()
      const startX = e.clientX
      const startY = e.clientY
      const cancelWatch = () => {
        clearLongPressTimer()
        window.removeEventListener('pointermove', moveWatch)
        window.removeEventListener('pointerup', cancelWatch)
        window.removeEventListener('pointercancel', cancelWatch)
      }
      const moveWatch = (mv) => {
        if (Math.hypot(mv.clientX - startX, mv.clientY - startY) > 10) {
          cancelWatch()
        }
      }
      window.addEventListener('pointermove', moveWatch, { passive: true })
      window.addEventListener('pointerup', cancelWatch, { passive: true })
      window.addEventListener('pointercancel', cancelWatch, { passive: true })

      longPressTimer = setTimeout(() => {
        cancelWatch()
        suppressNextTileClick = true
        isEditMode.value = true
        navigator.vibrate?.(25)
      }, 450)
    }
    return
  }

  if (e.button !== 0 && e.pointerType === 'mouse') return
  contextMenu.show = false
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

  checkAndSwapUnderPoint(e.clientX, e.clientY)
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

  // Automatyczne przewijanie listy przy trzymaniu kafla blisko górnej lub dolnej krawędzi ekranu
  const scroller = gridContainer.value
  if (scroller && dragState.activeId && !physics.isReleasing) {
    const sRect = scroller.getBoundingClientRect()
    const edgeZone = 75
    if (dragState.currY < sRect.top + edgeZone) {
      const ratio = Math.min(1, (sRect.top + edgeZone - dragState.currY) / edgeZone)
      scroller.scrollTop -= Math.ceil(11 * ratio)
      checkAndSwapUnderPoint(dragState.currX, dragState.currY)
    } else if (dragState.currY > sRect.bottom - edgeZone) {
      const ratio = Math.min(1, (dragState.currY - (sRect.bottom - edgeZone)) / edgeZone)
      scroller.scrollTop += Math.ceil(11 * ratio)
      checkAndSwapUnderPoint(dragState.currX, dragState.currY)
    }
  }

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

const handleBentoMobileBack = (e) => {
  if (e.defaultPrevented) return
  if (contextMenu.show) {
    e.preventDefault()
    contextMenu.show = false
    return
  }
  if (isEditMode.value) {
    e.preventDefault()
    toggleEditMode()
  }
}

let bentoBadgesTimer = null

const refreshBentoAlertSources = () => {
  if (typeof document !== 'undefined' && document.hidden) return
  if (canAccessTile('hotline')) {
    hotlineStore.fetchForumData?.(true)
  }
  if (isAdminOrHigher.value && authStore.offerPermissions?.canViewPanel) {
    offersStore.fetchOffersData?.(true)
  }
  if (isTechnicianRole.value) {
    ticketsStore.fetchTicketsData?.(true)
    gtStore.fetchGroupTickets?.(true)
    if (!techniciansStore.technicians?.length) {
      techniciansStore.fetchTechniciansData?.(true)
    }
  }
}

onMounted(() => {
  loadLayout()
  window.addEventListener('resize', handleViewportResize)
  window.addEventListener('ekoen:mobile-back', handleBentoMobileBack)

  if (!ticketsStore.tickets?.length) ticketsStore.fetchTicketsData?.()
  if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData?.(true)
  if (!mapStore.stations?.length && !stationsStore.stations?.length) mapStore.fetchMapData?.(true)

  refreshBentoAlertSources()
  bentoBadgesTimer = setInterval(refreshBentoAlertSources, 60000)
})

onUnmounted(() => {
  clearLongPressTimer()
  if (rafId) cancelAnimationFrame(rafId)
  if (bentoBadgesTimer) {
    clearInterval(bentoBadgesTimer)
    bentoBadgesTimer = null
  }
  window.removeEventListener('resize', handleViewportResize)
  window.removeEventListener('ekoen:mobile-back', handleBentoMobileBack)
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