import { ref, computed, watch } from 'vue'
import { getActivePinia } from 'pinia'
import { useAuthStore } from '../stores/useAuthStore'

const SETTINGS_STORAGE_KEY = 'EKOEN_USER_SETTINGS'
export const DEFAULT_BRAND_HEX = '#58b347'

const themeMode = ref('auto') // 'light' | 'dark' | 'auto'
const autoScheduleType = ref('system') // 'system' | 'time'
const nightStart = ref('19:00')
const nightEnd = ref('06:30')
const rawPrimaryColor = ref(DEFAULT_BRAND_HEX)
const rawAccentIntensity = ref(100) // 40 - 180 (%)
const rawColorEffect = ref('none') // 'none' | 'pulse' | 'breathe' | 'rgb'
const liveAnimatedHex = ref(DEFAULT_BRAND_HEX)
const forceLightMode = ref(false)

const systemPrefersDark = ref(false)
const timePrefersDark = ref(false)
let initialized = false
let rgbTimer = null
let rgbHue = 110

export const hexToRgbObj = (hex) => {
  const clean = String(hex || DEFAULT_BRAND_HEX).replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map(c => c + c).join('') : clean
  const num = parseInt(full, 16)
  if (isNaN(num) || full.length !== 6) return { r: 88, g: 179, b: 71 }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255
  }
}

export const rgbToHexStr = (r, g, b) => {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(Number(v) || 0)))
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`
}

export const rgbToHsvObj = (r, g, b, fallbackHue = 110) => {
  const rN = Math.max(0, Math.min(255, Number(r) || 0)) / 255
  const gN = Math.max(0, Math.min(255, Number(g) || 0)) / 255
  const bN = Math.max(0, Math.min(255, Number(b) || 0)) / 255
  const max = Math.max(rN, gN, bN)
  const min = Math.min(rN, gN, bN)
  const d = max - min

  let h = fallbackHue
  if (d > 0.00001) {
    if (max === rN) h = 60 * (((gN - bN) / d) % 6)
    else if (max === gN) h = 60 * ((bN - rN) / d + 2)
    else h = 60 * ((rN - gN) / d + 4)
    if (h < 0) h += 360
  }

  const s = max === 0 ? 0 : (d / max) * 100
  const v = max * 100
  return {
    h: Math.round(h * 10) / 10,
    s: Math.round(s * 10) / 10,
    v: Math.round(v * 10) / 10
  }
}

export const hsvToRgbObj = (h, s, v) => {
  const sN = Math.max(0, Math.min(100, Number(s) || 0)) / 100
  const vN = Math.max(0, Math.min(100, Number(v) || 0)) / 100
  const c = vN * sN
  const hh = (((Number(h) || 0) % 360) + 360) % 360 / 60
  const x = c * (1 - Math.abs((hh % 2) - 1))

  let r1 = 0, g1 = 0, b1 = 0
  if (hh >= 0 && hh < 1) [r1, g1, b1] = [c, x, 0]
  else if (hh < 2) [r1, g1, b1] = [x, c, 0]
  else if (hh < 3) [r1, g1, b1] = [0, c, x]
  else if (hh < 4) [r1, g1, b1] = [0, x, c]
  else if (hh < 5) [r1, g1, b1] = [x, 0, c]
  else [r1, g1, b1] = [c, 0, x]

  const m = vN - c
  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255)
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
  const { r, g, b } = hexToRgbObj(hex)
  const adjust = (c) => Math.max(0, Math.min(255, Math.round(c + (percent < 0 ? c : (255 - c)) * (percent / 100))))
  return rgbToHexStr(adjust(r), adjust(g), adjust(b))
}

const isCurrentSessionClient = () => {
  try {
    if (getActivePinia()) {
      const auth = useAuthStore()
      const role = String(auth.user?.role || '').trim().toUpperCase()
      if (role.startsWith('CLIENT')) return true
    }
    const rawSession = localStorage.getItem('ekoen_user_session')
    if (rawSession) {
      const parsed = JSON.parse(rawSession)
      const role = String(parsed?.role || '').trim().toUpperCase()
      if (role.startsWith('CLIENT')) return true
    }
  } catch (_) {}
  return false
}

const isCurrentSessionDev = () => {
  if (forceLightMode.value) return false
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

const primaryColor = computed({
  get: () => {
    if (!isCurrentSessionDev()) return DEFAULT_BRAND_HEX
    if (rawColorEffect.value === 'rgb') return liveAnimatedHex.value || rawPrimaryColor.value || DEFAULT_BRAND_HEX
    return rawPrimaryColor.value || DEFAULT_BRAND_HEX
  },
  set: (val) => {
    if (isCurrentSessionDev() && val && /^#[0-9A-Fa-f]{6}$/.test(String(val).trim())) {
      const norm = String(val).trim().toLowerCase()
      rawPrimaryColor.value = norm
      if (rawColorEffect.value !== 'rgb') liveAnimatedHex.value = norm
    } else if (!isCurrentSessionDev()) {
      rawPrimaryColor.value = DEFAULT_BRAND_HEX
      liveAnimatedHex.value = DEFAULT_BRAND_HEX
    }
  }
})

const liveAccentHex = computed(() => primaryColor.value)

const colorEffect = computed({
  get: () => (isCurrentSessionDev() ? (rawColorEffect.value || 'none') : 'none'),
  set: (val) => {
    rawColorEffect.value = isCurrentSessionDev() ? (val || 'none') : 'none'
    if (rawColorEffect.value !== 'rgb') {
      liveAnimatedHex.value = isCurrentSessionDev() ? (rawPrimaryColor.value || DEFAULT_BRAND_HEX) : DEFAULT_BRAND_HEX
    }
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
  if (startMin > endMin) return curMin >= startMin || curMin < endMin
  return curMin >= startMin && curMin < endMin
}

const isDark = computed(() => {
  if (forceLightMode.value || isCurrentSessionClient()) return false
  if (themeMode.value === 'dark') return true
  if (themeMode.value === 'light') return false
  return autoScheduleType.value === 'time' ? timePrefersDark.value : systemPrefersDark.value
})

const setCssColorVars = (hex, dark) => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const hoverHex = shadeHex(hex, -14)
  const deepHex = shadeHex(hex, -28)
  const { r, g, b } = hexToRgbObj(hex)

  const mult = isCurrentSessionDev()
    ? Math.max(0.4, Math.min(1.8, (Number(rawAccentIntensity.value) || 100) / 100))
    : 1
  const softAlpha = Math.min(0.42, Math.max(0.04, (dark ? 0.18 : 0.11) * mult)).toFixed(3)
  const borderAlpha = Math.min(0.88, Math.max(0.14, (dark ? 0.48 : 0.36) * mult)).toFixed(3)
  const glowAlpha = Math.min(0.85, Math.max(0.12, 0.42 * mult)).toFixed(3)

  const softRgba = `rgba(${r}, ${g}, ${b}, ${softAlpha})`
  const borderRgba = `rgba(${r}, ${g}, ${b}, ${borderAlpha})`
  const glowRgba = `rgba(${r}, ${g}, ${b}, ${glowAlpha})`

  // Globalne zmienne akcentu współdzielone przez wszystkie widoki, tabele i modale
  root.style.setProperty('--ekoen-primary', hex)
  root.style.setProperty('--ekoen-primary-hover', hoverHex)
  root.style.setProperty('--ekoen-primary-deep', deepHex)
  root.style.setProperty('--ekoen-primary-rgb', `${r}, ${g}, ${b}`)
  root.style.setProperty('--ekoen-primary-soft', softRgba)
  root.style.setProperty('--ekoen-primary-border', borderRgba)

  root.style.setProperty('--acc', hex)
  root.style.setProperty('--acc-hover', hoverHex)
  root.style.setProperty('--acc-soft', softRgba)
  root.style.setProperty('--acc-border', borderRgba)
  root.style.setProperty('--acc-glow', glowRgba)

  root.style.setProperty('--sch-accent', hex)
  root.style.setProperty('--diag-accent', hex)
  root.style.setProperty('--som-accent', hex)
  root.style.setProperty('--rgm-accent', hex)
}

const manageRgbLoop = () => {
  if (rgbTimer) {
    clearInterval(rgbTimer)
    rgbTimer = null
  }
  if (colorEffect.value === 'rgb' && typeof window !== 'undefined') {
    rgbTimer = setInterval(() => {
      rgbHue = (rgbHue + 3) % 360
      const dynamicHex = hslToHex(rgbHue, 76, 47)
      liveAnimatedHex.value = dynamicHex
      setCssColorVars(dynamicHex, isDark.value)
    }, 85)
  }
}

const applyThemeToDocument = () => {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const dark = isDark.value
  const baseHex = isCurrentSessionDev() ? (rawPrimaryColor.value || DEFAULT_BRAND_HEX) : DEFAULT_BRAND_HEX
  const effect = colorEffect.value

  root.classList.toggle('dark', dark)
  root.setAttribute('data-theme', dark ? 'dark' : 'light')
  root.setAttribute('data-accent-effect', effect)

  if (effect !== 'rgb') {
    liveAnimatedHex.value = baseHex
    setCssColorVars(baseHex, dark)
  } else {
    setCssColorVars(liveAnimatedHex.value || baseHex, dark)
  }
  manageRgbLoop()

  let styleEl = document.getElementById('ekoen-dynamic-theme-bridge')
  if (!styleEl) {
    styleEl = document.createElement('style')
    styleEl.id = 'ekoen-dynamic-theme-bridge'
    document.head.appendChild(styleEl)
  }

  styleEl.textContent = `
    /* === KOMPLETNY MOSTEK KOLORU WIODĄCEGO (AKCENTU FULL RGB) === */
    .bg-\\[\\#58b347\\] { background-color: var(--ekoen-primary) !important; }
    .bg-\\[\\#499b3a\\] { background-color: var(--ekoen-primary-hover) !important; }
    .hover\\:bg-\\[\\#58b347\\]:hover { background-color: var(--ekoen-primary) !important; }
    .hover\\:bg-\\[\\#499b3a\\]:hover { background-color: var(--ekoen-primary-hover) !important; }

    .text-\\[\\#58b347\\], .text-\\[\\#388e3c\\], .text-\\[\\#15803d\\] { color: var(--ekoen-primary) !important; }
    .text-\\[\\#499b3a\\] { color: var(--ekoen-primary-hover) !important; }
    .text-\\[\\#2c6623\\] { color: ${dark ? 'var(--ekoen-primary)' : 'var(--ekoen-primary-deep)'} !important; }
    .hover\\:text-\\[\\#58b347\\]:hover, .hover\\:text-\\[\\#499b3a\\]:hover, .hover\\:text-\\[\\#2c6623\\]:hover { color: var(--ekoen-primary) !important; }
    .group:hover .group-hover\\:text-\\[\\#58b347\\],
    .group:hover .group-hover\\:text-\\[\\#2c6623\\] { color: var(--ekoen-primary) !important; }
    .group:hover .group-hover\\:bg-\\[\\#58b347\\] { background-color: var(--ekoen-primary) !important; }

    .border-\\[\\#58b347\\], .border-\\[\\#499b3a\\] { border-color: var(--ekoen-primary) !important; }
    .ring-\\[\\#58b347\\] { --tw-ring-color: var(--ekoen-primary) !important; }
    .hover\\:border-\\[\\#58b347\\]:hover { border-color: var(--ekoen-primary) !important; }
    .focus\\:border-\\[\\#58b347\\]:focus { border-color: var(--ekoen-primary) !important; }
    .focus-within\\:border-\\[\\#58b347\\]:focus-within { border-color: var(--ekoen-primary) !important; }

    .bg-\\[\\#58b347\\]\\/10, .bg-\\[\\#58b347\\]\\/15, .bg-\\[\\#58b347\\]\\/5,
    .bg-\\[\\#eaf5e9\\], .bg-\\[\\#eaf5e9\\]\\/80, .bg-\\[\\#eaf5e9\\]\\/70,
    .bg-\\[\\#f0f7f1\\], .bg-\\[\\#f0f7f1\\]\\/70, .bg-\\[\\#f2fcf2\\], .bg-\\[\\#dceddb\\] {
      background-color: var(--ekoen-primary-soft) !important;
    }
    .hover\\:bg-\\[\\#58b347\\]\\/10:hover,
    .hover\\:bg-\\[\\#f0f7f1\\]:hover, .hover\\:bg-\\[\\#f0f7f1\\]\\/70:hover,
    .hover\\:bg-\\[\\#eaf5e9\\]:hover, .hover\\:bg-\\[\\#eaf5e9\\]\\/80:hover, .hover\\:bg-\\[\\#eaf5e9\\]\\/70:hover {
      background-color: var(--ekoen-primary-soft) !important;
    }

    .border-\\[\\#58b347\\]\\/20, .border-\\[\\#58b347\\]\\/30, .border-\\[\\#58b347\\]\\/35,
    .border-\\[\\#58b347\\]\\/40, .border-\\[\\#58b347\\]\\/50,
    .hover\\:border-\\[\\#58b347\\]\\/40:hover, .hover\\:border-\\[\\#58b347\\]\\/50:hover, .hover\\:border-\\[\\#58b347\\]\\/60:hover {
      border-color: var(--ekoen-primary-border) !important;
    }
    .shadow-\\[\\#58b347\\]\\/20 {
      --tw-shadow-color: rgba(var(--ekoen-primary-rgb), 0.24) !important;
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
    html[data-accent-effect="pulse"] .bg-\\[\\#58b347\\],
    html[data-accent-effect="pulse"] .bg-\\[var\\(--acc\\)\\] {
      animation: ekoenAccentPulse 2.4s ease-in-out infinite;
    }
    html[data-accent-effect="breathe"] .bg-\\[\\#58b347\\],
    html[data-accent-effect="breathe"] .bg-\\[var\\(--acc\\)\\] {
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
    html.dark .bg-slate-50\\/90,
    html.dark .bg-slate-50\\/95,
    html.dark .bg-\\[\\#fafbfc\\],
    html.dark .bg-\\[\\#f8fafc\\] {
      background-color: #151f32 !important;
    }
    html.dark .bg-slate-100,
    html.dark .bg-slate-100\\/60,
    html.dark .bg-slate-100\\/70,
    html.dark .bg-slate-100\\/80,
    html.dark .bg-slate-100\\/90,
    html.dark .bg-slate-200,
    html.dark .bg-slate-200\\/55,
    html.dark .bg-slate-200\\/60,
    html.dark .bg-slate-200\\/65,
    html.dark .bg-slate-200\\/70,
    html.dark .bg-slate-200\\/75,
    html.dark .bg-slate-200\\/80,
    html.dark .bg-slate-200\\/90 {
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
    html.dark .hover\\:bg-slate-100\\/80:hover,
    html.dark .hover\\:bg-slate-200:hover,
    html.dark .hover\\:bg-slate-200\\/60:hover,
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
    html.dark .border-slate-200\\/75,
    html.dark .border-slate-200\\/80,
    html.dark .border-slate-200\\/85,
    html.dark .border-slate-200\\/90,
    html.dark .border-slate-300,
    html.dark .border-slate-300\\/80,
    html.dark .border-slate-300\\/85,
    html.dark .border-slate-300\\/90,
    html.dark .border-white\\/50,
    html.dark .border-white\\/60 {
      border-color: #334155 !important;
    }

    /* === CIEMNE SZKŁO DLA PASTELOWYCH STATUSÓW, PLAKIETEK I BANERÓW === */
    html.dark .bg-emerald-50, html.dark .bg-emerald-50\\/30, html.dark .bg-emerald-50\\/40, html.dark .bg-emerald-50\\/70, html.dark .bg-emerald-100,
    html.dark .bg-green-50, html.dark .bg-green-100 {
      background-color: rgba(16, 185, 129, 0.15) !important;
    }
    html.dark .hover\\:bg-emerald-50:hover, html.dark .hover\\:bg-emerald-100:hover, html.dark .hover\\:bg-emerald-200\\/70:hover,
    html.dark .hover\\:bg-green-100:hover {
      background-color: rgba(16, 185, 129, 0.24) !important;
    }
    html.dark .border-emerald-200, html.dark .border-emerald-200\\/90, html.dark .border-emerald-300,
    html.dark .border-green-200, html.dark .border-green-300 {
      border-color: rgba(52, 211, 153, 0.38) !important;
    }
    html.dark .text-emerald-700, html.dark .text-emerald-800, html.dark .text-emerald-900,
    html.dark .text-green-700, html.dark .text-green-800 {
      color: #6ee7b7 !important;
    }

    html.dark .bg-amber-50, html.dark .bg-amber-50\\/40, html.dark .bg-amber-50\\/60, html.dark .bg-amber-50\\/70, html.dark .bg-amber-100 {
      background-color: rgba(245, 158, 11, 0.15) !important;
    }
    html.dark .hover\\:bg-amber-50:hover, html.dark .hover\\:bg-amber-100:hover, html.dark .hover\\:bg-amber-200:hover {
      background-color: rgba(245, 158, 11, 0.25) !important;
    }
    html.dark .border-amber-200, html.dark .border-amber-300 {
      border-color: rgba(251, 191, 36, 0.38) !important;
    }
    html.dark .text-amber-600, html.dark .text-amber-700, html.dark .text-amber-800, html.dark .text-amber-900 {
      color: #fcd34d !important;
    }

    html.dark .bg-orange-50, html.dark .bg-orange-50\\/90, html.dark .bg-orange-100 {
      background-color: rgba(249, 115, 22, 0.15) !important;
    }
    html.dark .hover\\:bg-orange-100:hover {
      background-color: rgba(249, 115, 22, 0.25) !important;
    }
    html.dark .border-orange-100, html.dark .border-orange-200, html.dark .border-orange-300 {
      border-color: rgba(251, 146, 60, 0.38) !important;
    }
    html.dark .text-orange-600, html.dark .text-orange-700, html.dark .text-orange-800, html.dark .text-orange-900 {
      color: #fdba74 !important;
    }

    html.dark .bg-red-50, html.dark .bg-red-50\\/40, html.dark .bg-red-50\\/70, html.dark .bg-red-100,
    html.dark .bg-rose-50, html.dark .bg-rose-100 {
      background-color: rgba(239, 68, 68, 0.15) !important;
    }
    html.dark .hover\\:bg-red-50:hover, html.dark .hover\\:bg-red-50\\/40:hover, html.dark .hover\\:bg-red-100:hover,
    html.dark .hover\\:bg-rose-50:hover, html.dark .hover\\:bg-rose-100:hover {
      background-color: rgba(239, 68, 68, 0.25) !important;
    }
    html.dark .border-red-100, html.dark .border-red-200, html.dark .border-red-300,
    html.dark .border-rose-200, html.dark .border-rose-300 {
      border-color: rgba(248, 113, 113, 0.38) !important;
    }
    html.dark .text-red-600, html.dark .text-red-700, html.dark .text-red-800,
    html.dark .text-rose-600, html.dark .text-rose-700 {
      color: #fca5a5 !important;
    }

    html.dark .bg-sky-50, html.dark .bg-sky-50\\/60, html.dark .bg-sky-50\\/70, html.dark .bg-sky-100,
    html.dark .bg-blue-50, html.dark .bg-cyan-50, html.dark .bg-indigo-50 {
      background-color: rgba(14, 165, 233, 0.15) !important;
    }
    html.dark .hover\\:bg-sky-50:hover, html.dark .hover\\:bg-sky-50\\/70:hover, html.dark .hover\\:bg-sky-100:hover,
    html.dark .hover\\:bg-blue-50:hover, html.dark .hover\\:bg-cyan-100:hover, html.dark .hover\\:bg-indigo-50:hover {
      background-color: rgba(14, 165, 233, 0.25) !important;
    }
    html.dark .border-sky-200, html.dark .border-sky-300,
    html.dark .border-blue-100, html.dark .border-blue-200, html.dark .border-blue-300,
    html.dark .border-cyan-200, html.dark .border-cyan-300, html.dark .border-indigo-300 {
      border-color: rgba(56, 189, 248, 0.38) !important;
    }
    html.dark .text-sky-600, html.dark .text-sky-700, html.dark .text-sky-800, html.dark .text-sky-900,
    html.dark .text-blue-600, html.dark .text-blue-700, html.dark .text-blue-800,
    html.dark .text-cyan-700, html.dark .text-cyan-800, html.dark .text-indigo-700 {
      color: #7dd3fc !important;
    }

    html.dark .bg-purple-50, html.dark .bg-purple-100, html.dark .bg-violet-50, html.dark .bg-violet-100 {
      background-color: rgba(168, 85, 247, 0.16) !important;
    }
    html.dark .hover\\:bg-purple-50:hover, html.dark .hover\\:bg-violet-100:hover {
      background-color: rgba(168, 85, 247, 0.25) !important;
    }
    html.dark .border-purple-200, html.dark .border-purple-300, html.dark .border-violet-200, html.dark .border-violet-300 {
      border-color: rgba(192, 132, 252, 0.38) !important;
    }
    html.dark .text-purple-600, html.dark .text-purple-700, html.dark .text-violet-700 {
      color: #d8b4fe !important;
    }

    html.dark .bg-pink-50, html.dark .bg-pink-100 {
      background-color: rgba(236, 72, 153, 0.15) !important;
    }
    html.dark .hover\\:bg-pink-100:hover {
      background-color: rgba(236, 72, 153, 0.25) !important;
    }
    html.dark .border-pink-200, html.dark .border-pink-300 {
      border-color: rgba(244, 114, 182, 0.38) !important;
    }
    html.dark .text-pink-600, html.dark .text-pink-700 {
      color: #f9a8d4 !important;
    }
    html.dark .divide-slate-100 > :not([hidden]) ~ :not([hidden]),
    html.dark .divide-slate-100\\/60 > :not([hidden]) ~ :not([hidden]),
    html.dark .divide-slate-200 > :not([hidden]) ~ :not([hidden]),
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
        rawPrimaryColor.value = p.mainColor.toLowerCase()
        liveAnimatedHex.value = rawPrimaryColor.value
      }
      if (p.accentIntensity !== undefined) rawAccentIntensity.value = Number(p.accentIntensity) || 100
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

  watch([themeMode, autoScheduleType, nightStart, nightEnd, rawPrimaryColor, rawAccentIntensity, rawColorEffect, isDark], () => {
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
        rawPrimaryColor.value = stateObj.mainColor.toLowerCase()
      }
      if (stateObj.accentIntensity !== undefined) {
        rawAccentIntensity.value = Number(stateObj.accentIntensity) || 100
      }
      if (stateObj.colorEffect) rawColorEffect.value = stateObj.colorEffect
    } else {
      rawPrimaryColor.value = DEFAULT_BRAND_HEX
      rawAccentIntensity.value = 100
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
    liveAccentHex,
    colorEffect,
    isDark,
    systemPrefersDark,
    timePrefersDark,
    setThemeMode: (m) => { themeMode.value = m },
    setAutoScheduleType: (t) => { autoScheduleType.value = t },
    setForceLightMode: (flag) => {
      forceLightMode.value = Boolean(flag)
      applyThemeToDocument()
    },
    setAccentIntensity: (val) => {
      rawAccentIntensity.value = Math.max(40, Math.min(180, Number(val) || 100))
      applyThemeToDocument()
    },
    setPrimaryColor: (hex) => {
      if (/^#[0-9A-Fa-f]{6}$/.test(String(hex || '').trim())) {
        rawPrimaryColor.value = String(hex).trim().toLowerCase()
        if (rawColorEffect.value !== 'rgb') liveAnimatedHex.value = rawPrimaryColor.value
        applyThemeToDocument()
      }
    },
    syncFromSettings
  }
}