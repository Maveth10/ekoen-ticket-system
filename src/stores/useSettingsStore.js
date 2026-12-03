import '../composables/storageShield'
import { defineStore } from 'pinia'
import { useTheme } from '../composables/useTheme'
import { useAuthStore } from './useAuthStore'
import { formatAccountName } from '../composables/userFormat'

let cloudSyncDebounceTimer = null
let pendingCloudPatch = {}
let isHydratingFromCloud = false

let feedbackPollTimer = null
let feedbackInflightPromise = null
let feedbackFocusHandler = null
let activeFeedbackSends = 0
let lastServerPulseVer = ''
let lastFeedbackPollTs = 0
let hasBaselineForEmail = false
const knownFeedbackMsgIds = new Set()
const localPreviewByMsgId = new Map()
let baselineLoadedForEmail = ''

const NON_SERIALIZABLE_STATE_KEYS = [
  'cloudSyncVersion',
  'pendingMapJump',
  'pendingLogisticsJump',
  'offersActiveTab',
  'changelogEntries',
  'myFeedbackMessages',
  'feedbackThreads',
  'isFeedbackLoading',
  'feedbackReadMap',
  'activeFeedbackViewTarget',
  'feedbackPopup',
  'pendingFeedbackJump'
]

export const NOTIFICATION_SOUND_PRESETS = [
  { id: 'ekoen_chime', name: 'EKOEN Chime', tag: 'Domyślny', desc: 'Czysty dwutonowy dzwonek firmowy (E5 → B5)' },
  { id: 'crystal_bell', name: 'Kryształowy dzwonek', tag: 'Subtelny', desc: 'Jasny, szklisty ton z miękkim wybrzmieniem' },
  { id: 'modern_pop', name: 'Nowoczesny Czat (Pop)', tag: 'Komunikator', desc: 'Krótki, sprężysty sygnał wiadomości' },
  { id: 'warm_marimba', name: 'Ciepła marimba', tag: 'Akord', desc: 'Przyjemny trójdźwięk durowy (C5 → E5 → G5)' },
  { id: 'soft_harp', name: 'Łagodna harfa', tag: 'Biuro', desc: 'Delikatne czteronutowe arpeggio w górę' },
  { id: 'sonar_ping', name: 'Impuls sonaru', tag: 'Minimal', desc: 'Pojedynczy, głęboki impuls rezonujący' },
  { id: 'double_beep', name: 'Dyspozytornia', tag: 'Wyraźny', desc: 'Podwójny sygnał terminala operacyjnego' },
  { id: 'ev_charged', name: 'Start sesji EV', tag: 'Energia', desc: 'Dynamiczny pasaż nawiązujący do startu ładowarki' },
  { id: 'retro_coin', name: 'Klasyczny 8-bit', tag: 'Retro', desc: 'Charakterystyczny skok oktawowy w stylu retro' },
  { id: 'urgent_radar', name: 'Pilny alarm SLA', tag: 'Głośny', desc: 'Trójimpulsowy sygnał ostrzegawczy do pracy w terenie' }
]

let sharedNotifAudioCtx = null

export const playSynthesizedSound = (presetId = 'ekoen_chime', volumePct = 80) => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    if (!sharedNotifAudioCtx || sharedNotifAudioCtx.state === 'closed') {
      sharedNotifAudioCtx = new AudioCtx()
    }
    const ctx = sharedNotifAudioCtx
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {})
    }

    const volScale = Math.max(0.05, Math.min(1, (Number(volumePct) || 80) / 100)) * 0.26
    const now = ctx.currentTime

    const note = (freq, startOffset, dur, wave = 'sine', relGain = 1, glideTo = 0) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = wave
      osc.frequency.setValueAtTime(freq, now + startOffset)
      if (glideTo > 0) {
        osc.frequency.exponentialRampToValueAtTime(glideTo, now + startOffset + dur)
      }
      const peak = Math.max(0.002, volScale * relGain)
      gain.gain.setValueAtTime(0.0001, now + startOffset)
      gain.gain.linearRampToValueAtTime(peak, now + startOffset + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0008, now + startOffset + dur)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + dur + 0.015)
    }

    switch (presetId) {
      case 'crystal_bell':
        note(1046.5, 0, 0.38, 'sine', 0.9)
        note(2093.0, 0, 0.22, 'sine', 0.35)
        note(1567.98, 0.09, 0.42, 'sine', 0.75)
        break
      case 'modern_pop':
        note(340, 0, 0.08, 'sine', 0.95, 760)
        note(980, 0.075, 0.11, 'triangle', 0.65, 1180)
        break
      case 'warm_marimba':
        note(523.25, 0, 0.14, 'triangle', 0.9)
        note(659.25, 0.085, 0.15, 'triangle', 0.9)
        note(783.99, 0.17, 0.26, 'triangle', 1.0)
        break
      case 'soft_harp':
        note(698.46, 0, 0.22, 'sine', 0.65)
        note(880.0, 0.065, 0.24, 'sine', 0.72)
        note(1046.5, 0.13, 0.26, 'sine', 0.8)
        note(1318.51, 0.195, 0.36, 'sine', 0.85)
        break
      case 'sonar_ping':
        note(880.0, 0, 0.46, 'sine', 0.95)
        note(440.0, 0, 0.32, 'sine', 0.35)
        break
      case 'double_beep':
        note(880.0, 0, 0.09, 'triangle', 0.95)
        note(880.0, 0.13, 0.12, 'triangle', 1.0)
        break
      case 'ev_charged':
        note(440.0, 0, 0.1, 'triangle', 0.75)
        note(554.37, 0.07, 0.1, 'triangle', 0.82)
        note(659.25, 0.14, 0.11, 'triangle', 0.9)
        note(880.0, 0.21, 0.28, 'sine', 1.0)
        break
      case 'retro_coin':
        note(987.77, 0, 0.075, 'square', 0.45)
        note(1318.51, 0.075, 0.26, 'square', 0.48)
        break
      case 'urgent_radar':
        note(932.33, 0, 0.09, 'sawtooth', 0.55)
        note(932.33, 0.12, 0.09, 'sawtooth', 0.6)
        note(1174.66, 0.24, 0.2, 'sawtooth', 0.68)
        break
      case 'ekoen_chime':
      default:
        note(659.25, 0, 0.14, 'sine', 0.88)
        note(987.77, 0.11, 0.26, 'sine', 0.95)
        break
    }
  } catch (_) {}
}

const LOCAL_MIRROR_KEYS = {
  bentoLayout: 'ekoen_bento_layout',
  logisticsUi: 'EKOEN_LOGISTICS_UI',
  analyticsUi: 'EKOEN_ANALYTICS_UI',
  offersUi: 'EKOEN_OFFERS_UI',
  ticketsUi: 'EKOEN_TICKETS_UI',
  clientsUi: 'EKOEN_CLIENTS_UI',
  stationsUi: 'EKOEN_STATIONS_UI',
  techniciansUi: 'EKOEN_TECHS_UI',
  storageUi: 'EKOEN_STORAGE_UI',
  billingsUi: 'EKOEN_BILLINGS_UI',
  clientsTabs: 'ekoen_clients_tabs',
  panelViews: 'ekoen_panel_views',
  uiMode: 'ekoen_ui_mode',
  scheduleUi: 'EKOEN_SCHEDULE_UI',
  scheduleLayout: 'ekoen_schedule_layout_mode',
  hiddenTechs: 'ekoen_hidden_techs',
  hiddenAreas: 'ekoen_hidden_areas',
  savedMeters: 'ekoen_saved_meters_v1'
}

export const useSettingsStore = defineStore('settings', {
  state: () => ({
    // 1. WYGLĄD I MOTYW
    theme: 'light', // 'light', 'dark', 'auto'
    autoThemeMode: 'system', // 'system' (przeglądarka/OS) | 'time' (pora dnia)
    nightStart: '19:00',
    nightEnd: '06:30',
    mainColor: '#58b347',
    accentIntensity: 100, // 40% - 180% (siła poświaty, obramowań i miękkich teł w UI)
    colorEffect: 'none', // 'none', 'pulse', 'breathe', 'rgb'
    
    // 2. WIDOKI MODUŁÓW (Wybór między wersją A i B)
    warehouseViewMode: 'v1', // 'v1' lub 'v2'
    ticketsViewMode: 'v1',   // 'v1' lub 'v2'
    
    // 3. NAWIGACJA
    defaultPage: 'dashboard',
    sidebarOrder: ['dashboard', 'tickets', 'schedule', 'warehouse', 'billings', 'crm', 'settings'],
    techShortcutMap: {}, // Osobiste bindowanie slotów { "1": "Imię Nazwisko", ... }
    
    // 4. POWIADOMIENIA I DŹWIĘKI
    soundEnabled: true,
    soundPreset: 'ekoen_chime',
    soundVolume: 80,
    slaAlertsEnabled: true,
    
    // 5. BEZPIECZEŃSTWO I SYNCHRONIZACJA MIĘDZY URZĄDZENIAMI
    autoLogoutMinutes: 30,
    cloudSyncVersion: 0,
    pendingMapJump: null,
    pendingLogisticsJump: null,
    offersActiveTab: 'ACTIVE',

    // 6. RUNTIME: CHANGELOG, CZAT FEEDBACKOWY I POWIADOMIENIA LIVE
    changelogEntries: [],
    myFeedbackMessages: [],
    feedbackThreads: [],
    isFeedbackLoading: false,
    feedbackReadMap: { initialized: false, myLastReadId: '', threadsLastReadId: {} },
    activeFeedbackViewTarget: '', // '' | 'USER_MODAL' | 'DEV:<emailLower>'
    feedbackPopup: null,
    pendingFeedbackJump: null
  }),

  getters: {
    unreadByThreadMap(state) {
      const map = {}
      const readThreads = state.feedbackReadMap?.threadsLastReadId || {}
      ;(state.feedbackThreads || []).forEach(th => {
        const key = String(th.userEmail || '').toLowerCase().trim()
        if (!key) return
        const msgs = Array.isArray(th.messages) ? th.messages : []
        const lastReadId = readThreads[key] || ''

        let startIdx = 0
        if (lastReadId) {
          const foundIdx = msgs.findIndex(m => m.id === lastReadId)
          startIdx = foundIdx > -1 ? foundIdx + 1 : (th.lastSenderRole === 'DEV' ? msgs.length : 0)
        }

        let unreadCount = 0
        for (let i = startIdx; i < msgs.length; i++) {
          if (msgs[i].senderRole === 'USER' && !String(msgs[i].id || '').startsWith('TEMP_')) {
            unreadCount++
          }
        }

        map[key] = {
          count: unreadCount,
          isNewThread: !lastReadId && unreadCount > 0 && !msgs.some(m => m.senderRole === 'DEV')
        }
      })
      return map
    },

    myUnreadFeedbackCount(state) {
      const msgs = Array.isArray(state.myFeedbackMessages) ? state.myFeedbackMessages : []
      if (msgs.length === 0) return 0
      const lastReadId = state.feedbackReadMap?.myLastReadId || ''

      let startIdx = 0
      if (lastReadId) {
        const foundIdx = msgs.findIndex(m => m.id === lastReadId)
        startIdx = foundIdx > -1 ? foundIdx + 1 : (msgs[msgs.length - 1]?.senderRole === 'USER' ? msgs.length : 0)
      }

      let count = 0
      for (let i = startIdx; i < msgs.length; i++) {
        if (msgs[i].senderRole === 'DEV' && !String(msgs[i].id || '').startsWith('TEMP_')) {
          count++
        }
      }
      return count
    },

    totalFeedbackUnread() {
      const auth = useAuthStore()
      if (auth.isDev) {
        return Object.values(this.unreadByThreadMap).reduce((sum, item) => sum + (item.count || 0), 0)
      }
      return this.myUnreadFeedbackCount
    }
  },

  actions: {
    getSerializablePreferences() {
      const copy = { ...this.$state }
      NON_SERIALIZABLE_STATE_KEYS.forEach(k => { delete copy[k] })
      return JSON.parse(JSON.stringify(copy))
    },

    setOffersTab(tabId) {
      this.offersActiveTab = tabId || 'ACTIVE'
    },

    playNotificationSound(overridePreset = '') {
      const preset = overridePreset || this.soundPreset || 'ekoen_chime'
      const volume = this.soundVolume !== undefined ? Number(this.soundVolume) : 80
      playSynthesizedSound(preset, volume)
    },

    loadSettings() {
      try {
        const saved = localStorage.getItem('EKOEN_USER_SETTINGS')
        if (saved) {
          const parsed = JSON.parse(saved)
          NON_SERIALIZABLE_STATE_KEYS.forEach(k => { delete parsed[k] })
          Object.assign(this.$state, parsed)
        }
        const { syncFromSettings } = useTheme()
        syncFromSettings(this.$state)
      } catch (e) {
        console.error('Błąd ładowania ustawień:', e)
      }
    },

    saveSettings() {
      try {
        const prefs = this.getSerializablePreferences()
        localStorage.setItem('EKOEN_USER_SETTINGS', JSON.stringify(prefs))
        const { syncFromSettings } = useTheme()
        syncFromSettings(prefs)
        this.queueCloudPatch({ userPreferences: prefs })
      } catch (e) {
        console.error('Błąd zapisu ustawień:', e)
      }
    },

    // Natychmiastowy zapis lokalny + zbuforowana (700ms) wysyłka do sys_users w tle
    syncModuleState(namespace, dataObj, localStorageKey = '') {
      if (localStorageKey) {
        try {
          const valStr = typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj)
          localStorage.setItem(localStorageKey, valStr)
        } catch (_) {}
      }
      if (isHydratingFromCloud) return
      this.queueCloudPatch({ [namespace]: JSON.parse(JSON.stringify(dataObj)) })
    },

    queueCloudPatch(patchObj) {
      if (isHydratingFromCloud) return
      Object.assign(pendingCloudPatch, patchObj)

      if (cloudSyncDebounceTimer) clearTimeout(cloudSyncDebounceTimer)
      cloudSyncDebounceTimer = setTimeout(() => {
        this.flushCloudSync()
      }, 700)
    },

    flushCloudSync() {
      if (typeof google === 'undefined' || !google.script || !google.script.run) return
      const auth = useAuthStore()
      const email = auth.user?.email || auth.user?.username || 'CURRENT_USER'

      // Dołączamy aktualny stan pozostałych paneli z localStorage, żeby profil w chmurze był kompletny
      const snapshot = { ...pendingCloudPatch, userPreferences: this.getSerializablePreferences() }
      Object.entries(LOCAL_MIRROR_KEYS).forEach(([cloudKey, lsKey]) => {
        if (snapshot[cloudKey] !== undefined) return
        const raw = localStorage.getItem(lsKey)
        if (raw !== null) {
          try { snapshot[cloudKey] = JSON.parse(raw) } catch (_) { snapshot[cloudKey] = raw }
        }
      })

      pendingCloudPatch = {}
      google.script.run
        .withFailureHandler((err) => console.warn('Błąd synchronizacji profilu UI:', err))
        .syncUserCloudSettings(email, snapshot)
    },

    // Odtworzenie kompletu ustawień, kolumn, filtrów i motywów po zalogowaniu na dowolnym komputerze
    hydrateAllFromCloud(cloudObj) {
      if (!cloudObj || typeof cloudObj !== 'object' || Object.keys(cloudObj).length === 0) return
      isHydratingFromCloud = true
      try {
        if (cloudObj.userPreferences && typeof cloudObj.userPreferences === 'object') {
          const prefs = { ...cloudObj.userPreferences }
          NON_SERIALIZABLE_STATE_KEYS.forEach(k => { delete prefs[k] })
          Object.assign(this.$state, prefs)
          localStorage.setItem('EKOEN_USER_SETTINGS', JSON.stringify(this.getSerializablePreferences()))
          const { syncFromSettings } = useTheme()
          syncFromSettings(this.$state)
        }

        Object.entries(LOCAL_MIRROR_KEYS).forEach(([cloudKey, lsKey]) => {
          if (cloudObj[cloudKey] !== undefined && cloudObj[cloudKey] !== null) {
            const val = cloudObj[cloudKey]
            localStorage.setItem(lsKey, typeof val === 'string' ? val : JSON.stringify(val))
          }
        })

        this.cloudSyncVersion++
      } catch (e) {
        console.warn('Błąd odtwarzania ustawień z chmury:', e)
      } finally {
        setTimeout(() => { isHydratingFromCloud = false }, 150)
      }
    },

    pullCloudSettings(userEmail) {
      const auth = useAuthStore()
      const role = String(auth.user?.role || '').toUpperCase()
      if (role && !['CLIENT', 'CLIENT VIP', 'CLIENT REGULAR'].includes(role)) {
        this.initFeedbackSync()
      }

      if (typeof google === 'undefined' || !google.script || !google.script.run) return
      const email = userEmail || 'CURRENT_USER'
      google.script.run
        .withSuccessHandler((resStr) => {
          try {
            const res = typeof resStr === 'string' ? JSON.parse(resStr) : resStr
            if (res && res.success && res.settings) {
              this.hydrateAllFromCloud(res.settings)
            }
          } catch (_) {}
        })
        .withFailureHandler(() => {})
        .fetchUserCloudSettings(email)
    },

    requestMapJump(stationObj) {
      if (!stationObj) return
      this.pendingMapJump = {
        id: stationObj.id,
        public_id: stationObj.public_id,
        lat: parseFloat(String(stationObj.gps_lat || '').replace(',', '.')),
        lng: parseFloat(String(stationObj.gps_lng || '').replace(',', '.')),
        ts: Date.now()
      }
    },

    // =====================================================================
    // SILNIK CHANGELOGU, CZATU 0 MS I GLOBALNYCH POWIADOMIEŃ LIVE (4.5s)
    // =====================================================================
    _fbKeys() {
      const auth = useAuthStore()
      const email = String(auth.user?.email || auth.user?.username || 'anon').trim().toLowerCase()
      return {
        email,
        isDev: Boolean(auth.isDev),
        cacheKey: `CACHE_FEEDBACK_HUB_${email}`,
        readKey: `EKOEN_FEEDBACK_READ_${email}`
      }
    },

    _persistFeedbackReadMap() {
      const { readKey } = this._fbKeys()
      try {
        localStorage.setItem(readKey, JSON.stringify(this.feedbackReadMap))
      } catch (_) {}
    },

    _persistFeedbackHubCache() {
      const { cacheKey } = this._fbKeys()
      const stripHeavyPreview = (m) => {
        if (!m) return null
        const { localPreviewUrl, ...rest } = m
        return {
          ...rest,
          imageUrl: String(rest.imageUrl || '').startsWith('data:') ? '' : (rest.imageUrl || ''),
          thumbUrl: String(rest.thumbUrl || '').startsWith('data:') ? '' : (rest.thumbUrl || '')
        }
      }

      try {
        localStorage.setItem(cacheKey, JSON.stringify({
          changelog: (this.changelogEntries || []).slice(0, 60),
          myMessages: (this.myFeedbackMessages || []).slice(-80).map(stripHeavyPreview).filter(Boolean),
          threads: (this.feedbackThreads || []).slice(0, 40).map(th => ({
            ...th,
            messages: (th.messages || []).slice(-50).map(stripHeavyPreview).filter(Boolean)
          }))
        }))
      } catch (_) {}
    },

    _runFeedbackGas(fnName, ...args) {
      return new Promise((resolve, reject) => {
        if (typeof google === 'undefined' || !google.script?.run || typeof google.script.run[fnName] !== 'function') {
          resolve({ success: true, __localSkip: true })
          return
        }
        let settled = false
        const safetyTimer = setTimeout(() => {
          if (!settled) {
            settled = true
            resolve({ success: false, __timeout: true })
          }
        }, 12000)

        google.script.run
          .withSuccessHandler((raw) => {
            if (settled) return
            settled = true
            clearTimeout(safetyTimer)
            try {
              resolve(typeof raw === 'string' ? JSON.parse(raw) : (raw || { success: false }))
            } catch (e) {
              reject(e)
            }
          })
          .withFailureHandler((err) => {
            if (settled) return
            settled = true
            clearTimeout(safetyTimer)
            reject(err)
          })
          [fnName](...args)
      })
    },

    setActiveFeedbackView(targetStr = '') {
      const prev = this.activeFeedbackViewTarget
      this.activeFeedbackViewTarget = targetStr
      if (targetStr === 'USER_MODAL') {
        this.markMyFeedbackRead()
      } else if (targetStr.startsWith('DEV:')) {
        this.markFeedbackThreadRead(targetStr.slice(4))
      }
      if (targetStr && targetStr !== prev && activeFeedbackSends === 0) {
        this.fetchFeedbackHub(true, false, false)
      }
      this._scheduleNextFeedbackBeat()
    },

    markMyFeedbackRead() {
      const msgs = this.myFeedbackMessages || []
      const lastReal = [...msgs].reverse().find(m => !String(m.id || '').startsWith('TEMP_'))
      if (lastReal && this.feedbackReadMap.myLastReadId !== lastReal.id) {
        this.feedbackReadMap = {
          ...this.feedbackReadMap,
          initialized: true,
          myLastReadId: lastReal.id
        }
        this._persistFeedbackReadMap()
      }
      if (this.feedbackPopup && this.feedbackPopup.senderRole === 'DEV') {
        this.feedbackPopup = null
      }
    },

    markFeedbackThreadRead(threadEmail) {
      const key = String(threadEmail || '').toLowerCase().trim()
      if (!key) return
      const th = (this.feedbackThreads || []).find(t => String(t.userEmail || '').toLowerCase() === key)
      if (!th || !Array.isArray(th.messages) || th.messages.length === 0) return

      const lastReal = [...th.messages].reverse().find(m => !String(m.id || '').startsWith('TEMP_'))
      if (!lastReal) return

      const prevId = this.feedbackReadMap.threadsLastReadId?.[key] || ''
      if (prevId !== lastReal.id) {
        this.feedbackReadMap = {
          ...this.feedbackReadMap,
          initialized: true,
          threadsLastReadId: {
            ...(this.feedbackReadMap.threadsLastReadId || {}),
            [key]: lastReal.id
          }
        }
        this._persistFeedbackReadMap()
      }
      if (this.feedbackPopup && String(this.feedbackPopup.threadEmail || '').toLowerCase() === key) {
        this.feedbackPopup = null
      }
    },

    dismissFeedbackPopup() {
      this.feedbackPopup = null
    },

    requestOpenFeedbackFromPopup() {
      const pop = this.feedbackPopup
      this.feedbackPopup = null
      const auth = useAuthStore()
      this.pendingFeedbackJump = {
        subTab: auth.isDev ? 'inbox' : 'user_modal',
        threadEmail: pop?.threadEmail || '',
        ts: Date.now()
      }
    },

    initFeedbackSync() {
      const { email, isDev, cacheKey, readKey } = this._fbKeys()
      if (!email || email === 'anon') return

      if (baselineLoadedForEmail !== email) {
        knownFeedbackMsgIds.clear()
        lastServerPulseVer = ''
        hasBaselineForEmail = false
        baselineLoadedForEmail = email

        try {
          const rawRead = localStorage.getItem(readKey)
          if (rawRead) {
            const parsedRead = JSON.parse(rawRead)
            this.feedbackReadMap = {
              initialized: Boolean(parsedRead?.initialized),
              myLastReadId: parsedRead?.myLastReadId || '',
              threadsLastReadId: parsedRead?.threadsLastReadId || {}
            }
          } else {
            this.feedbackReadMap = { initialized: false, myLastReadId: '', threadsLastReadId: {} }
          }
        } catch (_) {}

        try {
          const rawCache = localStorage.getItem(cacheKey)
          if (rawCache) {
            const parsed = JSON.parse(rawCache)
            if (Array.isArray(parsed?.changelog)) this.changelogEntries = parsed.changelog
            if (Array.isArray(parsed?.myMessages)) {
              this.myFeedbackMessages = parsed.myMessages
              parsed.myMessages.forEach(m => { if (m?.id) knownFeedbackMsgIds.add(m.id) })
            }
            if (isDev && Array.isArray(parsed?.threads)) {
              this.feedbackThreads = parsed.threads
              parsed.threads.forEach(th => {
                ;(th.messages || []).forEach(m => { if (m?.id) knownFeedbackMsgIds.add(m.id) })
              })
            }
            if (this.feedbackReadMap.initialized) {
              hasBaselineForEmail = true
            }
          }
        } catch (_) {}

        this.fetchFeedbackHub(true, !this.feedbackReadMap.initialized, true)
      }

      this._ensureFeedbackHeartbeat()
    },

    stopFeedbackSync() {
      if (feedbackPollTimer) {
        clearTimeout(feedbackPollTimer)
        feedbackPollTimer = null
      }
      if (typeof window !== 'undefined' && feedbackFocusHandler) {
        window.removeEventListener('focus', feedbackFocusHandler)
        document.removeEventListener('visibilitychange', feedbackFocusHandler)
        feedbackFocusHandler = null
      }
      this.activeFeedbackViewTarget = ''
      this.feedbackPopup = null
      baselineLoadedForEmail = ''
      lastServerPulseVer = ''
      lastFeedbackPollTs = 0
      hasBaselineForEmail = false
      knownFeedbackMsgIds.clear()
    },

    _scheduleNextFeedbackBeat() {
      if (feedbackPollTimer) {
        clearTimeout(feedbackPollTimer)
        feedbackPollTimer = null
      }
      const { email } = this._fbKeys()
      if (!email || email === 'anon') return

      const isChatOpen = Boolean(this.activeFeedbackViewTarget)
      const delayMs = isChatOpen ? 7000 : 35000

      feedbackPollTimer = setTimeout(async () => {
        feedbackPollTimer = null
        const cur = this._fbKeys()
        if (!cur.email || cur.email === 'anon') return

        const isHidden = typeof document !== 'undefined' && document.hidden
        if (!isHidden && activeFeedbackSends === 0) {
          lastFeedbackPollTs = Date.now()
          await this.fetchFeedbackHub(true, false, false)
        }
        this._scheduleNextFeedbackBeat()
      }, delayMs)
    },

    _ensureFeedbackHeartbeat() {
      if (!feedbackPollTimer) {
        this._scheduleNextFeedbackBeat()
      }

      if (typeof window !== 'undefined' && !feedbackFocusHandler) {
        feedbackFocusHandler = () => {
          if (typeof document !== 'undefined' && document.hidden) return
          const now = Date.now()
          if (activeFeedbackSends === 0 && now - lastFeedbackPollTs >= 6000) {
            lastFeedbackPollTs = now
            this.fetchFeedbackHub(true, false, false)
          }
          this._scheduleNextFeedbackBeat()
        }
        window.addEventListener('focus', feedbackFocusHandler)
        document.addEventListener('visibilitychange', feedbackFocusHandler)
      }
    },

    async fetchFeedbackHub(silent = true, isFirstEverSetup = false, forceFull = false) {
      const { email, isDev } = this._fbKeys()
      if (!email || email === 'anon') return
      if (feedbackInflightPromise) return feedbackInflightPromise

      if (!silent && this.changelogEntries.length === 0 && this.feedbackThreads.length === 0 && this.myFeedbackMessages.length === 0) {
        this.isFeedbackLoading = true
      }

      const wasBootstrapped = hasBaselineForEmail
      const verArg = forceFull ? '' : lastServerPulseVer

      feedbackInflightPromise = (async () => {
        try {
          const res = await this._runFeedbackGas('getChangelogAndFeedbackData', email, isDev, verArg)
          if (!res || res.success === false || res.__localSkip || res.__timeout) return

          if (res.unchanged) {
            hasBaselineForEmail = true
            return
          }
          if (res.ver) lastServerPulseVer = res.ver

          const attachLocalPreviews = (msgs = []) =>
            msgs.map(m => {
              const locUrl = localPreviewByMsgId.get(m.id)
              return locUrl ? { ...m, localPreviewUrl: locUrl } : m
            })

          const nextChangelog = Array.isArray(res.changelog) ? res.changelog : []
          const nextMyServer = attachLocalPreviews(Array.isArray(res.myMessages) ? res.myMessages : [])
          const nextThreadsServer = isDev
            ? (Array.isArray(res.threads) ? res.threads : []).map(th => ({
                ...th,
                messages: attachLocalPreviews(th.messages || [])
              }))
            : []

          const pendingMy = (this.myFeedbackMessages || []).filter(m => String(m.id || '').startsWith('TEMP_'))
          const mergedMy = [...nextMyServer, ...pendingMy]

          const pendingByThread = new Map()
          if (isDev) {
            ;(this.feedbackThreads || []).forEach(th => {
              const pend = (th.messages || []).filter(m => String(m.id || '').startsWith('TEMP_'))
              if (pend.length > 0) pendingByThread.set(th.userEmail.toLowerCase(), { userEmail: th.userEmail, pend })
            })
          }

          const mergedThreads = nextThreadsServer.map(th => {
            const pEntry = pendingByThread.get(th.userEmail.toLowerCase())
            if (!pEntry) return th
            pendingByThread.delete(th.userEmail.toLowerCase())
            const allMsgs = [...th.messages, ...pEntry.pend]
            const last = allMsgs[allMsgs.length - 1]
            return {
              ...th,
              messages: allMsgs,
              messageCount: allMsgs.length,
              lastMessageAt: last?.createdAt || th.lastMessageAt,
              lastSenderRole: last?.senderRole || th.lastSenderRole,
              lastPreview: last?.text || (last?.imageUrl ? '[Obrazek]' : th.lastPreview)
            }
          })

          pendingByThread.forEach(({ userEmail, pend }) => {
            const last = pend[pend.length - 1]
            mergedThreads.unshift({
              userEmail,
              messages: pend,
              messageCount: pend.length,
              lastMessageAt: last?.createdAt || '',
              lastSenderRole: last?.senderRole || 'DEV',
              lastPreview: last?.text || '[Obrazek]'
            })
          })

          let newestIncoming = null

          if (!this.feedbackReadMap.initialized) {
            const initThreadsRead = { ...(this.feedbackReadMap.threadsLastReadId || {}) }
            mergedThreads.forEach(th => {
              const last = th.messages?.[th.messages.length - 1]
              if (last && th.lastSenderRole === 'DEV') {
                initThreadsRead[th.userEmail.toLowerCase()] = last.id
              }
            })
            const lastMy = mergedMy[mergedMy.length - 1]
            this.feedbackReadMap = {
              initialized: true,
              myLastReadId: lastMy?.senderRole === 'USER' ? lastMy.id : (this.feedbackReadMap.myLastReadId || ''),
              threadsLastReadId: initThreadsRead
            }
            this._persistFeedbackReadMap()
          }

          if (isDev) {
            mergedThreads.forEach(th => {
              ;(th.messages || []).forEach(m => {
                if (!m?.id || String(m.id).startsWith('TEMP_')) return
                const isNew = !knownFeedbackMsgIds.has(m.id)
                knownFeedbackMsgIds.add(m.id)
                if (isNew && !isFirstEverSetup && wasBootstrapped && m.senderRole === 'USER') {
                  newestIncoming = { ...m, threadEmail: th.userEmail }
                }
              })
            })
          } else {
            mergedMy.forEach(m => {
              if (!m?.id || String(m.id).startsWith('TEMP_')) return
              const isNew = !knownFeedbackMsgIds.has(m.id)
              knownFeedbackMsgIds.add(m.id)
              if (isNew && !isFirstEverSetup && wasBootstrapped && m.senderRole === 'DEV') {
                newestIncoming = { ...m, threadEmail: email }
              }
            })
          }

          hasBaselineForEmail = true
          this.changelogEntries = nextChangelog
          this.myFeedbackMessages = mergedMy
          if (isDev) this.feedbackThreads = mergedThreads
          this._persistFeedbackHubCache()

          const isDocVisible = typeof document === 'undefined' || (!document.hidden && document.hasFocus?.() !== false)
          if (isDocVisible && this.activeFeedbackViewTarget === 'USER_MODAL') {
            this.markMyFeedbackRead()
          } else if (isDocVisible && this.activeFeedbackViewTarget.startsWith('DEV:')) {
            this.markFeedbackThreadRead(this.activeFeedbackViewTarget.slice(4))
          }

          if (newestIncoming) {
            const viewingSame =
              isDocVisible &&
              ((!isDev && this.activeFeedbackViewTarget === 'USER_MODAL') ||
                (isDev && this.activeFeedbackViewTarget === `DEV:${newestIncoming.threadEmail.toLowerCase()}`))

            if (!viewingSame) {
              const senderLabel = newestIncoming.senderRole === 'DEV'
                ? 'DEV / Administrator'
                : formatAccountName(newestIncoming.threadEmail)
              const bodyPreview = newestIncoming.text || (newestIncoming.imageUrl ? '📷 Przesłano zrzut ekranu' : 'Nowa wiadomość')

              this.feedbackPopup = {
                id: newestIncoming.id,
                senderName: senderLabel,
                senderRole: newestIncoming.senderRole,
                threadEmail: newestIncoming.threadEmail,
                text: bodyPreview,
                imageUrl: newestIncoming.thumbUrl || newestIncoming.imageUrl || '',
                createdAt: newestIncoming.createdAt || ''
              }
              if (this.soundEnabled !== false) {
                this.playNotificationSound()
              }
              if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && (typeof document !== 'undefined' && document.hidden)) {
                try {
                  new Notification(`EKOEN Czat — ${senderLabel}`, { body: bodyPreview })
                } catch (_) {}
              }
            }
          }
        } catch (err) {
          console.warn('[FeedbackSync] Błąd odświeżania w tle:', err)
        } finally {
          this.isFeedbackLoading = false
          feedbackInflightPromise = null
        }
      })()

      return feedbackInflightPromise
    },

    sendChatFeedbackOptimistic({ senderRole, targetEmail, text, imageObj, onError }) {
      const { email, isDev } = this._fbKeys()
      const cleanTarget = String(targetEmail || email).trim()
      const cleanText = String(text || '').trim()
      if (!cleanTarget || (!cleanText && !imageObj)) return

      const now = new Date()
      const pad = n => String(n).padStart(2, '0')
      const nowStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`
      const tempId = `TEMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`

      const optimisticMsg = {
        id: tempId,
        userEmail: cleanTarget,
        senderRole,
        text: cleanText,
        createdAt: nowStr,
        imageUrl: imageObj?.dataUrl || '',
        thumbUrl: imageObj?.dataUrl || '',
        localPreviewUrl: imageObj?.dataUrl || '',
        imageName: imageObj?.name || '',
        isPending: true
      }

      if (senderRole === 'USER' || cleanTarget.toLowerCase() === email) {
        this.myFeedbackMessages = [...this.myFeedbackMessages, optimisticMsg]
      }

      if (isDev) {
        const tIdx = this.feedbackThreads.findIndex(
          t => t.userEmail.toLowerCase() === cleanTarget.toLowerCase()
        )
        if (tIdx > -1) {
          const prev = this.feedbackThreads[tIdx]
          const nextMsgs = [...(prev.messages || []), optimisticMsg]
          this.feedbackThreads.splice(tIdx, 1, {
            ...prev,
            messages: nextMsgs,
            messageCount: nextMsgs.length,
            lastMessageAt: nowStr,
            lastSenderRole: senderRole,
            lastPreview: cleanText || '[Obrazek]'
          })
        } else {
          this.feedbackThreads.unshift({
            userEmail: cleanTarget,
            messages: [optimisticMsg],
            messageCount: 1,
            lastMessageAt: nowStr,
            lastSenderRole: senderRole,
            lastPreview: cleanText || '[Obrazek]'
          })
        }
      }

      const payload = {
        targetUserEmail: cleanTarget,
        userEmail: cleanTarget,
        authorEmail: email,
        actorLabel: formatAccountName(email),
        senderRole,
        text: cleanText,
        imageBase64: imageObj?.dataUrl || '',
        imageMimeType: imageObj?.mimeType || '',
        imageName: imageObj?.name || ''
      }

      activeFeedbackSends++
      this._runFeedbackGas('sendFeedbackMessage', payload)
        .then((res) => {
          if (!res || res.success === false) {
            throw new Error(res?.error || 'Nie udało się zapisać wiadomości.')
          }
          const saved = res.message || { ...optimisticMsg, id: 'FB_' + Date.now(), isPending: false }
          knownFeedbackMsgIds.add(saved.id)
          lastServerPulseVer = ''
          if (imageObj?.dataUrl) {
            localPreviewByMsgId.set(saved.id, imageObj.dataUrl)
          }

          const finalMsg = {
            ...saved,
            localPreviewUrl: imageObj?.dataUrl || '',
            isPending: false
          }

          this.myFeedbackMessages = this.myFeedbackMessages.map(m => m.id === tempId ? finalMsg : m)
          if (isDev) {
            const idx = this.feedbackThreads.findIndex(t => t.userEmail.toLowerCase() === cleanTarget.toLowerCase())
            if (idx > -1) {
              const th = this.feedbackThreads[idx]
              const replaced = (th.messages || []).map(m => m.id === tempId ? finalMsg : m)
              this.feedbackThreads.splice(idx, 1, { ...th, messages: replaced })
            }
          }

          if (senderRole === 'USER') {
            this.markMyFeedbackRead()
          } else {
            this.markFeedbackThreadRead(cleanTarget)
          }
          this._persistFeedbackHubCache()
        })
        .catch((err) => {
          this.myFeedbackMessages = this.myFeedbackMessages.filter(m => m.id !== tempId)
          if (isDev) {
            const idx = this.feedbackThreads.findIndex(t => t.userEmail.toLowerCase() === cleanTarget.toLowerCase())
            if (idx > -1) {
              const th = this.feedbackThreads[idx]
              const filtered = (th.messages || []).filter(m => m.id !== tempId)
              this.feedbackThreads.splice(idx, 1, { ...th, messages: filtered, messageCount: filtered.length })
            }
          }
          if (typeof onError === 'function') onError(err)
        })
        .finally(() => {
          activeFeedbackSends = Math.max(0, activeFeedbackSends - 1)
        })
    },

    async publishChangelogEntry(formPayload) {
      const { email } = this._fbKeys()
      const payload = {
        version: String(formPayload.version || '').trim() || new Date().toISOString().slice(0, 10),
        category: formPayload.category || 'NOWOŚĆ',
        title: String(formPayload.title || '').trim(),
        description: String(formPayload.description || '').trim(),
        author: formatAccountName(email)
      }
      const res = await this._runFeedbackGas('addChangelogEntry', payload)
      if (res && res.success !== false) {
        lastServerPulseVer = ''
        const created = res.entry || {
          id: 'CHG_' + Date.now(),
          ...payload,
          created_at: new Date().toISOString().slice(0, 16).replace('T', ' ')
        }
        this.changelogEntries = [created, ...this.changelogEntries]
        this._persistFeedbackHubCache()
      }
      return res
    }
  }
})