import { defineStore } from 'pinia'
import { useTheme } from '../composables/useTheme'
import { useAuthStore } from './useAuthStore'

let cloudSyncDebounceTimer = null
let pendingCloudPatch = {}
let isHydratingFromCloud = false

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
    colorEffect: 'none', // 'none', 'pulse', 'breathe', 'rgb'
    
    // 2. WIDOKI MODUŁÓW (Wybór między wersją A i B)
    warehouseViewMode: 'v1', // 'v1' lub 'v2'
    ticketsViewMode: 'v1',   // 'v1' lub 'v2'
    
    // 3. NAWIGACJA
    defaultPage: 'dashboard',
    sidebarOrder: ['dashboard', 'tickets', 'schedule', 'warehouse', 'billings', 'crm', 'settings'],
    
    // 4. POWIADOMIENIA I DŹWIĘKI
    soundEnabled: true,
    slaAlertsEnabled: true,
    
    // 5. BEZPIECZEŃSTWO I SYNCHRONIZACJA MIĘDZY URZĄDZENIAMI
    autoLogoutMinutes: 30,
    cloudSyncVersion: 0,
    pendingMapJump: null,
    offersActiveTab: 'ACTIVE'
  }),

  actions: {
    getSerializablePreferences() {
      const copy = { ...this.$state }
      delete copy.cloudSyncVersion
      delete copy.pendingMapJump
      delete copy.offersActiveTab
      return JSON.parse(JSON.stringify(copy))
    },

    setOffersTab(tabId) {
      this.offersActiveTab = tabId || 'ACTIVE'
    },

    loadSettings() {
      try {
        const saved = localStorage.getItem('EKOEN_USER_SETTINGS')
        if (saved) {
          const parsed = JSON.parse(saved)
          delete parsed.cloudSyncVersion
          delete parsed.pendingMapJump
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
          delete prefs.cloudSyncVersion
          delete prefs.pendingMapJump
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
    }
  }
})