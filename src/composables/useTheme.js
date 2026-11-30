import { ref, computed, watch } from 'vue'
import { getActivePinia } from 'pinia'
import { useAuthStore } from '../stores/useAuthStore'

const SETTINGS_STORAGE_KEY = 'EKOEN_USER_SETTINGS'
const DEFAULT_BRAND_HEX = '#58b347'

export const THEME_COLOR_PRESETS = [
  { id: 'ekoen', name: 'Ekoen Zielony', hex: '#58b347' },
  { id: 'emerald', name: 'Szmaragdowy', hex: '#059669' },
  { id: 'ocean', name: 'Oceaniczny', hex: '#0284c7' },
  { id: 'royal', name: 'Królewski Błękit', hex: '#2563eb' },
  { id: 'indigo', name: 'Indygo', hex: '#4f46e5' },
  { id: 'violet', name: 'Fioletowy', hex: '#7c3aed' },
  { id: 'amber', name: 'Bursztynowy', hex: '#d97706' },
  { id: 'rose', name: 'Rubinowy', hex: '#e11d48' }
]

const themeMode = ref('auto') // 'light' | 'dark' | 'auto'
const autoScheduleType = ref('system') // 'system' | 'time'
const nightStart = ref('19:00')
const nightEnd = ref('06:30')
const rawPrimaryColor = ref(DEFAULT_BRAND_HEX)
const rawColorEffect = ref('none') // 'none' | 'pulse' | 'breathe' | 'rgb'

const systemPrefersDark = ref(false)
const timePrefersDark = ref(false)
let initialized = false
let rgbTimer = null
let rgbHue = 110

const isCurrentSessionDev = () => {
  try {
    if (getActivePinia()) {
      const auth = useAuthStore()
      if (auth.user) return Boolean(auth.isDev)
    }
    const rawSession = localStorage.getItem('ekoen_user_session')
    if (rawSession) {
      const parsed = JSON.parse(rawSession)
      return String(parsed?.role || '').trim().toUpperCase() === 'DEV'
    }
  } catch (_) {}
  return false
}

// Publiczny primaryColor oraz colorEffect automatycznie zwracają domyślny zielony dla każdego poniżej DEV
const primaryColor = computed({
  get: () => (isCurrentSessionDev() ? (rawPrimaryColor.value || DEFAULT_BRAND_HEX) : DEFAULT_BRAND_HEX),
  set: (val) => {
    if (isCurrentSessionDev() && val && /^#[0-9A-Fa-f]{6}$/.test(val)) {
      rawPrimaryColor.value = val
    } else {
      rawPrimaryColor.value = DEFAULT_BRAND_HEX
    }
  }
})

const colorEffect = computed({
  get: () => (isCurrentSessionDev() ? (rawColorEffect.value || 'none') : 'none'),
  set: (val) => {
    rawColorEffect.value = isCurrentSessionDev() ? (val || 'none') : 'none'
  }
})

const parseTimeToMinutes = (timeStr, fallbackMin) => {
  const parts = String(timeStr || '').split(':')
  if (parts.length < 2) return fallbackMin
  const h = parseInt(parts[0], 10)
  const m = parseInt(parts[1], 10)
  if (isNaN(h) || isNaN(m)) return fallbackMin
  return h * 60 + m
}

const checkTimeIsNight = () => {
  const now = new Date()
  const curMin = now.getHours() * 60 + now.getMinutes()
  const startMin = parseTimeToMinutes(nightStart.value, 19 * 60)
  const endMin = parseTimeToMinutes(nightEnd.value, 6 * 60 + 30)

  if (startMin > endMin) {
    return curMin >= startMin || curMin < endMin
  }
  return curMin >= startMin && curMin < endMin
}

const hexToRgb = (hex) => {
  const clean = String(hex || DEFAULT_BRAND_HEX).replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean
  const num = parseInt(full, 16)
  if (isNaN(num)) return { r: 88, g: 179, b: 71 }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  }
}

const hslToHex = (h, s, l) => {
  const sNorm = s / 100
  const lNorm = l / 100
  const k = n => (n + h / 30) % 12
  const a = sNorm * Math.min(lNorm, 1 - lNorm)
  const f = n => lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  const toHex = x => Math.round(255 * f(x)).toString(16).padStart(2, '0')
  return `#${toHex(0)}${toHex(8)}${toHex(4)}`
}

const shadeHex = (hex, percent) => {
  const { r, g, b } = hexToRgb(hex)
  const adjust = (c) => Math.max(0, Math.min(255, Math.round(c + (c * percent) / 100)))
  const toHex = (c) => c.toString(16).padStart(2, '0')
  return `#${toHex(adjust(r))}${toHex(adjust(g))}${toHex(adjust(b))}`
}

const isDark = computed(() => {
  if (themeMode.value === 'dark') return true
  if (themeMode.value === 'light') return false
  return autoScheduleType.value === 'time' ? timePrefersDark.value : systemPrefersDark.value
})

const setCssColorVars = (hex, dark) => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const hoverHex = shadeHex(hex, -14)
  const { r, g, b } = hexToRgb(hex)

  root.style.setProperty('--ekoen-primary', hex)
  root.style.setProperty('--ekoen-primary-hover', hoverHex)
  root.style.setProperty('--ekoen-primary-rgb', `${r}, ${g}, ${b}`)
  root.style.setProperty('--ekoen-primary-soft', dark ? `rgba(${r}, ${g}, ${b}, 0.18)` : `rgba(${r}, ${g}, ${b}, 0.10)`)
  root.style.setProperty('--ekoen-primary-border', `rgba(${r}, ${g}, ${b}, 0.34)`)
}

const manageRgbLoop = () => {
  if (rgbTimer) {
    clearInterval(rgbTimer)
    rgbTimer = null
  }
  if (colorEffect.value === 'rgb' && typeof window !== 'undefined') {
    rgbTimer = setInterval(() => {
      rgbHue = (rgbHue + 4) % 360
      const dynamicHex = hslToHex(rgbHue, 72, 46)
      setCssColorVars(dynamicHex, isDark.value)
    }, 90)
  }
}

const applyThemeToDocument = () => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const dark = isDark.value
  const activeHex = primaryColor.value
  const effect = colorEffect.value

  root.classList.toggle('dark', dark)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.setAttribute('data-accent-effect', effect)

  if (effect !== 'rgb') {
    setCssColorVars(activeHex, dark)
  }
  manageRgbLoop()

  let styleEl = document.getElementById('ekoen-dynamic-theme-bridge')
  if (!styleEl) {
    styleEl = document.createElement('style')
    styleEl.id = 'ekoen-dynamic-theme-bridge'
    document.head.appendChild(styleEl)
  }

  styleEl.textContent = `
    /* === MOSTEK KOLORU WIODĄCEGO (AKCENTU) === */
    .bg-\\[\\#58b347\\] { background-color: var(--ekoen-primary) !important; }
    .hover\\:bg-\\[\\#58b347\\]:hover { background-color: var(--ekoen-primary) !important; }
    .hover\\:bg-\\[\\#499b3a\\]:hover { background-color: var(--ekoen-primary-hover) !important; }
    .text-\\[\\#58b347\\], .text-\\[\\#388e3c\\] { color: var(--ekoen-primary) !important; }
    .text-\\[\\#499b3a\\] { color: var(--ekoen-primary-hover) !important; }
    .hover\\:text-\\[\\#58b347\\]:hover, .hover\\:text-\\[\\#499b3a\\]:hover { color: var(--ekoen-primary) !important; }
    .group:hover .group-hover\\:text-\\[\\#58b347\\] { color: var(--ekoen-primary) !important; }
    .group:hover .group-hover\\:bg-\\[\\#58b347\\] { background-color: var(--ekoen-primary) !important; }
    .border-\\[\\#58b347\\], .border-\\[\\#499b3a\\] { border-color: var(--ekoen-primary) !important; }
    .ring-\\[\\#58b347\\] { --tw-ring-color: var(--ekoen-primary) !important; }
    .hover\\:border-\\[\\#58b347\\]:hover { border-color: var(--ekoen-primary) !important; }
    .focus\\:border-\\[\\#58b347\\]:focus { border-color: var(--ekoen-primary) !important; }
    .focus-within\\:border-\\[\\#58b347\\]:focus-within { border-color: var(--ekoen-primary) !important; }
    .bg-\\[\\#58b347\\]\\/10, .bg-\\[\\#58b347\\]\\/5, .bg-\\[\\#eaf5e9\\], .bg-\\[\\#f0f7f1\\], .bg-\\[\\#f2fcf2\\], .bg-\\[\\#dceddb\\] {
      background-color: var(--ekoen-primary-soft) !important;
    }
    .hover\\:bg-\\[\\#58b347\\]\\/10:hover, .hover\\:bg-\\[\\#f0f7f1\\]:hover, .hover\\:bg-\\[\\#eaf5e9\\]:hover {
      background-color: var(--ekoen-primary-soft) !important;
    }
    .border-\\[\\#58b347\\]\\/30, .border-\\[\\#58b347\\]\\/20, .border-\\[\\#58b347\\]\\/40, .hover\\:border-\\[\\#58b347\\]\\/50:hover, .hover\\:border-\\[\\#58b347\\]\\/60:hover {
      border-color: var(--ekoen-primary-border) !important;
    }
    .accent-\\[\\#58b347\\] { accent-color: var(--ekoen-primary) !important; }
    svg [fill="#58b347"] { fill: var(--ekoen-primary) !important; }
    svg [stroke="#58b347"] { stroke: var(--ekoen-primary) !important; }

    /* === EFEKTY AKCENTU === */
    @keyframes ekoenAccentPulse {
      0%, 100% { box-shadow: 0 0 0 0 rgba(var(--ekoen-primary-rgb), 0.45); }
      50% { box-shadow: 0 0 16px 3px rgba(var(--ekoen-primary-rgb), 0.35); }
    }
    @keyframes ekoenAccentBreathe {
      0%, 100% { filter: brightness(1); }
      50% { filter: brightness(1.14); }
    }
    html[data-accent-effect="pulse"] .bg-\\[\\#58b347\\] {
      animation: ekoenAccentPulse 2.4s ease-in-out infinite;
    }
    html[data-accent-effect="breathe"] .bg-\\[\\#58b347\\] {
      animation: ekoenAccentBreathe 3.8s ease-in-out infinite;
    }

    /* === GLOBALNY MOTYW CIEMNY DLA WSZYSTKICH PANELI I MODALI === */
    html.dark body,
    html.dark #app-root,
    html.dark .bg-\\[\\#f4f6f8\\] {
      background-color: #0b1120 !important;
      color: #e2e8f0 !important;
    }
    html.dark .bg-white,
    html.dark .bg-white\\/98,
    html.dark .bg-white\\/95,
    html.dark .bg-white\\/92,
    html.dark .bg-white\\/90 {
      background-color: #1e293b !important;
    }
    html.dark .bg-slate-50,
    html.dark .bg-slate-50\\/40,
    html.dark .bg-slate-50\\/50,
    html.dark .bg-slate-50\\/60,
    html.dark .bg-slate-50\\/70,
    html.dark .bg-slate-50\\/80,
    html.dark .bg-\\[\\#fafbfc\\],
    html.dark .bg-\\[\\#f8fafc\\] {
      background-color: #151f32 !important;
    }
    html.dark .bg-slate-100,
    html.dark .bg-slate-100\\/80,
    html.dark .bg-slate-100\\/90,
    html.dark .bg-slate-200\\/70,
    html.dark .bg-slate-200\\/80 {
      background-color: #0f172a !important;
    }
    html.dark .from-slate-50,
    html.dark .from-\\[\\#f9fbf8\\] {
      background-image: none !important;
      background-color: #151f32 !important;
    }
    html.dark .hover\\:bg-slate-50:hover,
    html.dark .hover\\:bg-slate-50\\/80:hover,
    html.dark .hover\\:bg-slate-100:hover,
    html.dark .hover\\:bg-white:hover {
      background-color: #273549 !important;
    }
    html.dark .border-slate-50,
    html.dark .border-slate-100,
    html.dark .border-slate-100\\/60,
    html.dark .border-slate-100\\/80,
    html.dark .border-slate-200,
    html.dark .border-slate-200\\/50,
    html.dark .border-slate-200\\/60,
    html.dark .border-slate-200\\/70,
    html.dark .border-slate-200\\/80,
    html.dark .border-slate-200\\/90,
    html.dark .border-slate-300,
    html.dark .border-white\\/50,
    html.dark .border-white\\/60 {
      border-color: #334155 !important;
    }
    html.dark .divide-slate-100 > :not([hidden]) ~ :not([hidden]),
    html.dark .divide-slate-100\\/60 > :not([hidden]) ~ :not([hidden]),
    html.dark .divide-slate-50 > :not([hidden]) ~ :not([hidden]) {
      border-color: #283548 !important;
    }
    html.dark .text-slate-900,
    html.dark .text-slate-800 {
      color: #f1f5f9 !important;
    }
    html.dark .text-slate-700,
    html.dark .text-slate-600 {
      color: #cbd5e1 !important;
    }
    html.dark .text-slate-500,
    html.dark .text-slate-400 {
      color: #94a3b8 !important;
    }
    html.dark input:not([type="color"]):not([type="checkbox"]):not([type="radio"]),
    html.dark select,
    html.dark textarea {
      color-scheme: dark;
      color: #f1f5f9;
    }
    html.dark select option {
      background-color: #1e293b;
      color: #f1f5f9;
    }
    html.dark .gm-style .gm-style-iw-c,
    html.dark .gm-style .gm-style-iw-d {
      background-color: #ffffff !important;
      color: #1e293b !important;
    }
  `
}

const loadInitialFromStorage = () => {
  try {
    const rawUser = localStorage.getItem(SETTINGS_STORAGE_KEY)
    if (rawUser) {
      const p = JSON.parse(rawUser)
      if (p.theme) themeMode.value = p.theme
      if (p.autoThemeMode) autoScheduleType.value = p.autoThemeMode
      if (p.nightStart) nightStart.value = p.nightStart
      if (p.nightEnd) nightEnd.value = p.nightEnd
      if (p.mainColor && /^#[0-9A-Fa-f]{6}$/.test(p.mainColor)) {
        rawPrimaryColor.value = p.mainColor
      }
      if (p.colorEffect) rawColorEffect.value = p.colorEffect
    }
  } catch (_) {}
}

const initThemeEngine = () => {
  if (initialized || typeof window === 'undefined') return
  initialized = true

  loadInitialFromStorage()

  const mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null
  if (mq) {
    systemPrefersDark.value = mq.matches
    const listener = (e) => { systemPrefersDark.value = e.matches }
    if (mq.addEventListener) mq.addEventListener('change', listener)
    else if (mq.addListener) mq.addListener(listener)
  }

  timePrefersDark.value = checkTimeIsNight()
  setInterval(() => {
    timePrefersDark.value = checkTimeIsNight()
  }, 30000)

  watch([themeMode, autoScheduleType, nightStart, nightEnd, primaryColor, colorEffect, isDark], () => {
    timePrefersDark.value = checkTimeIsNight()
    applyThemeToDocument()
  }, { immediate: true })
}

export function useTheme() {
  initThemeEngine()

  const syncFromSettings = (stateObj = {}) => {
    if (stateObj.theme) themeMode.value = stateObj.theme
    if (stateObj.autoThemeMode) autoScheduleType.value = stateObj.autoThemeMode
    if (stateObj.nightStart) nightStart.value = stateObj.nightStart
    if (stateObj.nightEnd) nightEnd.value = stateObj.nightEnd

    if (isCurrentSessionDev()) {
      if (stateObj.mainColor && /^#[0-9A-Fa-f]{6}$/.test(stateObj.mainColor)) {
        rawPrimaryColor.value = stateObj.mainColor
      }
      if (stateObj.colorEffect) rawColorEffect.value = stateObj.colorEffect
    } else {
      rawPrimaryColor.value = DEFAULT_BRAND_HEX
      rawColorEffect.value = 'none'
    }
    applyThemeToDocument()
  }

  return {
    themeMode,
    autoScheduleType,
    nightStart,
    nightEnd,
    primaryColor,
    colorEffect,
    isDark,
    systemPrefersDark,
    timePrefersDark,
    presets: THEME_COLOR_PRESETS,
    setThemeMode: (m) => { themeMode.value = m },
    setAutoScheduleType: (t) => { autoScheduleType.value = t },
    setPrimaryColor: (hex) => { primaryColor.value = hex },
    syncFromSettings
  }
}