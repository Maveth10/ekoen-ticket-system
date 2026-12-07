import { defineStore } from 'pinia'
import { useSettingsStore } from './useSettingsStore'
import { useAuthStore } from './useAuthStore'
import { isChannelBusy, setExternalChannelBusyCount } from '../composables/useModalIntelligence'

const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="
const CALENDAR_SVG_ICON = '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
const ALERT_SVG_ICON = '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>'

export const SCHEDULE_UI_KEY = 'EKOEN_SCHEDULE_UI'

// Kolejka zapisów FIFO i tarcza anty-nadpisywania (chroni szybkie ruchy Drag & Drop przed wolnym GAS)
let tempIdSeq = 1
const makeTempId = () => `temp_${Date.now()}_${tempIdSeq++}`
const mutationQueue = []
let inFlightMutation = null
const tempToRealIdMap = new Map()
const localModifiedEvents = new Map() // id -> { ev, ts }
const deletedEventIds = new Set()
let cacheWriteTimer = null
let unloadGuardRegistered = false

const ensureBeforeUnloadGuard = () => {
  if (unloadGuardRegistered || typeof window === 'undefined') return
  unloadGuardRegistered = true
  window.addEventListener('beforeunload', (e) => {
    if (inFlightMutation || mutationQueue.length > 0) {
      e.preventDefault()
      e.returnValue = 'Trwa zapisywanie zmian w harmonogramie...'
    }
  })
}

const getStoreAccentColor = () => {
  try {
    const authStore = useAuthStore()
    if (!authStore?.isDev) return '#58b347'
    const settingsStore = useSettingsStore()
    const candidate = String(settingsStore?.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  } catch (_) {
    return '#58b347'
  }
}

const ABSENCE_PRIVILEGED_ROLES = ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD']

const ABSENCE_SUBTYPE_LABELS = {
  l4: 'L4',
  urlop: 'Urlop wypoczynkowy',
  'na zadanie': 'Urlop na żądanie',
  'urlop na zadanie': 'Urlop na żądanie',
  'urlop na żądanie': 'Urlop na żądanie',
  opieka: 'Opieka',
  bezplatny: 'Urlop bezpłatny',
  bezpłatny: 'Urlop bezpłatny',
  'urlop bezpłatny': 'Urlop bezpłatny'
}

export const normalizePersonIdentity = (raw) => {
  if (!raw) return ''
  const str = String(raw).trim()
  if (!str || str === '-' || str.toUpperCase() === 'BRAK') return ''
  const localPart = str.includes('@') ? str.split('@')[0] : str
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(localPart)) return ''
  return localPart
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'L')
    .replace(/[._-]+/g, ' ')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export const formatAbsenceSubtypeLabel = (rawSubtype) => {
  const s = String(rawSubtype || '').trim()
  if (!s) return 'Nieobecność'
  return ABSENCE_SUBTYPE_LABELS[s.toLowerCase()] || s
}

export const canViewTechAbsenceDetails = (techIdOrName, techList = [], resolvedTechName = '') => {
  try {
    const authStore = useAuthStore()
    const roleUpper = String(authStore?.user?.role || authStore?.userRole || '').trim().toUpperCase()
    if (authStore?.isDev || authStore?.isAdmin || ABSENCE_PRIVILEGED_ROLES.includes(roleUpper)) {
      return true
    }

    const userCandidates = [
      authStore?.user?.full_name,
      authStore?.user?.name,
      authStore?.user?.username,
      authStore?.user?.email
    ]
      .map(normalizePersonIdentity)
      .filter(Boolean)

    if (userCandidates.length === 0) return false

    const rawRefLow = String(techIdOrName || '').trim().toLowerCase()
    const resolvedLow = String(resolvedTechName || '').trim().toLowerCase()
    const matchedTech = (Array.isArray(techList) ? techList : []).find(t => {
      const tid = String(t?.id || '').trim().toLowerCase()
      const tnm = String(t?.name || '').trim().toLowerCase()
      return (rawRefLow && (tid === rawRefLow || tnm === rawRefLow)) || (resolvedLow && tnm === resolvedLow)
    })

    const techCandidates = [
      matchedTech?.name,
      matchedTech?.email,
      resolvedTechName,
      techIdOrName
    ]
      .map(normalizePersonIdentity)
      .filter(Boolean)

    if (techCandidates.length === 0) return false

    return userCandidates.some(uNorm =>
      techCandidates.some(tNorm => {
        if (uNorm === tNorm) return true
        const uParts = uNorm.split(' ')
        const tParts = tNorm.split(' ')
        if (uParts.length >= 2 && uParts.length === tParts.length) {
          return [...uParts].sort().join(' ') === [...tParts].sort().join(' ')
        }
        return false
      })
    )
  } catch (_) {
    return false
  }
}

export const resolveAbsenceDisplayMeta = (ev, techList = [], resolvedTechName = '') => {
  const techRef = ev?.technician_id || ev?.extendedProps?.technicianId || ev?.extendedProps?.technicianName || ''
  const tName = resolvedTechName || ev?.extendedProps?.technicianName || ''
  const canSee = canViewTechAbsenceDetails(techRef, techList, tName)

  if (!canSee) {
    return {
      canSeeDetails: false,
      isMasked: true,
      subtype: 'Nieobecność',
      title: 'Nieobecność',
      description: ''
    }
  }

  const rawSub = ev?.event_subtype || ev?.extendedProps?.event_subtype || ''
  const niceSub = formatAbsenceSubtypeLabel(rawSub)
  const rawTitle = String(ev?.title || '').trim()
  const niceTitle = (!rawTitle || rawTitle.toLowerCase() === String(rawSub).trim().toLowerCase())
    ? niceSub
    : rawTitle

  return {
    canSeeDetails: true,
    isMasked: false,
    subtype: niceSub,
    title: niceTitle,
    description: String(ev?.description || ev?.extendedProps?.description || '')
  }
}

export const useScheduleStore = defineStore('schedule', {
  state: () => ({
    tickets: [],
    events: [],
    techList: [],
    stations: [],
    clients: [],

    currentView: 'week',
    activeTabs: ['ALL'],
    selectedTechId: 'ALL',
    previousTechFilterState: null,

    kpiTabs: [],
    searchQueriesMain: [{ id: 'm_' + Date.now(), logic: 'AND', text: '' }],
    isLoading: false,
    pendingSyncCount: 0,
    lastSyncSavedAt: 0,
    lastSyncError: '',

    usersMap: {}
  }),

  actions: {
    getDefaultTabs() {
      const userAccent = getStoreAccentColor()
      return [
        { id: 'ALL', name: 'WSZYSTKIE', filter: 'ALL', color: userAccent, icon: CALENDAR_SVG_ICON, customQueries: [] },
        { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
        { id: 'URGENT', name: 'PILNE SLA (< 24H)', filter: 'URGENT', color: '#ef4444', icon: ALERT_SVG_ICON, customQueries: [] },
        { id: 'TODAY', name: 'ZAPLANOWANE DZIŚ', filter: 'TODAY', color: '#3b82f6', icon: CALENDAR_SVG_ICON, customQueries: [] }
      ]
    },

    syncAccentColorOnTabs() {
      const allTab = (this.kpiTabs || []).find(t => t.id === 'ALL')
      if (allTab) {
        allTab.color = getStoreAccentColor()
      }
    },

    loadTabsConfiguration() {
      try {
        const localStore = JSON.parse(localStorage.getItem(SCHEDULE_UI_KEY)) || {}
        if (localStore.current_view && ['month', 'week', 'day'].includes(localStore.current_view)) {
          this.currentView = localStore.current_view
        }
        if (localStore.selected_tech_id) {
          this.selectedTechId = localStore.selected_tech_id
        }
        if (Array.isArray(localStore.active_tabs) && localStore.active_tabs.length > 0) {
          this.activeTabs = localStore.active_tabs
        }

        let savedTabs = localStore.tabs || []
        if (savedTabs.length > 0) {
          const defaults = this.getDefaultTabs()
          savedTabs = savedTabs.map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && ['SYSTEM', 'ALL', 'URGENT', 'TODAY', 'GROUP'].includes(defaultEquivalent.filter)) {
              tab.filter = defaultEquivalent.filter
              if (tab.id === 'ALL') tab.color = defaultEquivalent.color
              if (defaultEquivalent.icon) tab.icon = defaultEquivalent.icon
            }
            return tab
          })
          defaults.forEach(dTab => {
            if (!savedTabs.find(sTab => sTab.id === dTab.id)) savedTabs.push(dTab)
          })
          this.kpiTabs = savedTabs
        } else {
          this.kpiTabs = this.getDefaultTabs()
        }
      } catch (_) {
        this.kpiTabs = this.getDefaultTabs()
      }
    },

    saveTabsConfiguration(extraUiPatch = {}) {
      try {
        const localStore = JSON.parse(localStorage.getItem(SCHEDULE_UI_KEY)) || {}
        const updated = {
          ...localStore,
          tabs: this.kpiTabs,
          active_tabs: this.activeTabs || ['ALL'],
          current_view: this.currentView || 'week',
          selected_tech_id: this.selectedTechId || 'ALL',
          ...extraUiPatch
        }
        localStorage.setItem(SCHEDULE_UI_KEY, JSON.stringify(updated))
        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('scheduleUi', updated, SCHEDULE_UI_KEY)
      } catch (_) {}
    },

    getTechTabId(tech) {
      if (!tech) return ''
      return 'TECH_' + String(tech.id || tech.name || '').toUpperCase().replace(/[^A-Z0-9]/g, '_')
    },

    findTechByAnyRef(rawRef) {
      if (!rawRef || !Array.isArray(this.techList) || this.techList.length === 0) return null
      if (typeof rawRef === 'object') {
        return this.findTechByAnyRef(rawRef.id || rawRef.name || rawRef.shortcut_key)
      }
      const needle = String(rawRef).trim()
      if (!needle || needle.toUpperCase() === 'ALL') return null
      const needleLow = needle.toLowerCase()
      const needleUp = needle.toUpperCase()
      const needleNorm = normalizePersonIdentity(needle)

      return this.techList.find(t => {
        if (!t) return false
        const tId = String(t.id || '').trim()
        const tName = String(t.name || '').trim()
        const tShortcut = String(t.shortcut_key || '').trim().toUpperCase()
        const tabById = this.getTechTabId(t)
        const tabByName = 'TECH_' + tName.toUpperCase().replace(/[^A-Z0-9]/g, '_')

        return (
          (tId && tId.toLowerCase() === needleLow) ||
          (tName && tName.toLowerCase() === needleLow) ||
          (needleNorm && normalizePersonIdentity(tName) === needleNorm) ||
          (tShortcut && tShortcut === needleUp) ||
          tabById === needleUp ||
          tabByName === needleUp
        )
      }) || null
    },

    toggleTechShortcutFocus(rawRef, forceEnable = null) {
      const tech = this.findTechByAnyRef(rawRef)
      if (!tech) return { active: false, tech: null }

      const isCurrentlyFocused = String(this.selectedTechId || '') === String(tech.id)
      const shouldDisable = forceEnable === false || (forceEnable === null && isCurrentlyFocused)

      if (shouldDisable) {
        const prev = this.previousTechFilterState
        const restoredTechId = (prev && prev.selectedTechId && String(prev.selectedTechId) !== String(tech.id))
          ? prev.selectedTechId
          : 'ALL'
        const restoredTabs = (prev && Array.isArray(prev.activeTabs) && prev.activeTabs.length > 0)
          ? prev.activeTabs.filter(id => id !== this.getTechTabId(tech))
          : ['ALL']

        this.selectedTechId = restoredTechId
        this.activeTabs = restoredTabs.length > 0 ? restoredTabs : ['ALL']
        this.previousTechFilterState = null
        this.saveTabsConfiguration()
        return { active: false, tech, restoredTechId: this.selectedTechId }
      }

      if (!this.previousTechFilterState) {
        this.previousTechFilterState = {
          selectedTechId: this.selectedTechId || 'ALL',
          activeTabs: Array.isArray(this.activeTabs) && this.activeTabs.length > 0 ? [...this.activeTabs] : ['ALL']
        }
      }

      this.selectedTechId = tech.id
      const tabId = this.getTechTabId(tech)
      const nonTechTabs = (this.activeTabs || []).filter(id => id !== 'ALL' && !String(id).startsWith('TECH_'))
      const hasMatchingTab = (this.kpiTabs || []).some(t => t.id === tabId)
      this.activeTabs = hasMatchingTab ? [...nonTechTabs, tabId] : (nonTechTabs.length > 0 ? nonTechTabs : ['ALL'])
      this.saveTabsConfiguration()
      return { active: true, tech }
    },

    clearTechShortcutFocus() {
      if (this.previousTechFilterState) {
        this.selectedTechId = this.previousTechFilterState.selectedTechId || 'ALL'
        this.activeTabs = Array.isArray(this.previousTechFilterState.activeTabs) && this.previousTechFilterState.activeTabs.length > 0
          ? [...this.previousTechFilterState.activeTabs]
          : ['ALL']
        this.previousTechFilterState = null
      } else {
        this.selectedTechId = 'ALL'
        const nonTech = (this.activeTabs || []).filter(id => !String(id).startsWith('TECH_'))
        this.activeTabs = nonTech.length > 0 ? nonTech : ['ALL']
      }
      this.saveTabsConfiguration()
    },

    setupTechTabs() {
      if (!this.techList || this.techList.length === 0) return

      const validTechIds = this.techList.map(t => this.getTechTabId(t))
      this.kpiTabs = this.kpiTabs.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))

      if (!this.kpiTabs.find(t => t.id === 'GROUP_TECHS')) {
        this.kpiTabs.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
      }

      this.techList.forEach(tech => {
        if (!tech) return
        const safeId = this.getTechTabId(tech)
        const techColor = tech.zone_color || tech.color || '#0ea5e9'
        const techName = tech.name || tech.id || 'NN'

        const exists = this.kpiTabs.find(t => t.id === safeId)
        if (!exists) {
          this.kpiTabs.push({
            id: safeId,
            name: techName.toUpperCase(),
            filter: 'SYSTEM',
            color: techColor,
            icon: ICON_USER,
            customQueries: [{ id: 'tq_tech_' + safeId, logic: 'AND', text: 'TECH_EXACT:' + techName }],
            isHidden: true
          })
        } else {
          exists.color = techColor
          exists.icon = ICON_USER
        }
      })
      this.saveTabsConfiguration()
    },

    // Szybkie mapowanie O(1) ze słownikami techników, stacji i klientów + szczelna detekcja zamknięcia zlecenia
    extractTicketDataWithMaps(t, techFastMap, stationByQpMap, clientByIdMap) {
      if (!t) return null
      try {
        let t_id = '', t_code = '', t_qp_full = '', t_title = '', t_desc = '', t_type = '', t_status = '', t_created = '', t_techRaw = '', t_category = '', t_client = ''
        let t_city = '', t_street = '', t_post = ''
        let status_g = '', status_v = ''
        let hasClosedDates = false

        if (Array.isArray(t)) {
          t_id = String(t[0] || '').trim()
          if (!t_id || t_id.toLowerCase() === 'id') return null
          t_code = String(t[0] || '').trim()
          t_qp_full = String(t[1] || '').trim()
          t_title = String(t[2] || 'Brak tytułu')
          t_type = String(t[4] || 'Zgłoszenie')
          t_category = String(t[5] || '')
          status_g = String(t[6] || '').trim()
          t_street = String(t[13] || '').trim()
          t_post = String(t[14] || '').trim()
          t_city = String(t[15] || '').trim()
          status_v = String(t[21] || '').trim()
          t_desc = String(t[8] || '')
          t_techRaw = String(t[12] || '').trim()
          t_created = String(t[16] || new Date().toISOString())
          hasClosedDates = Boolean(
            (t[17] && String(t[17]).trim() !== '' && String(t[17]).trim() !== '-') ||
            (t[18] && String(t[18]).trim() !== '' && String(t[18]).trim() !== '-') ||
            (t[19] && String(t[19]).trim() !== '' && String(t[19]).trim() !== '-')
          )
        } else {
          t_id = String(t.id || t.ID || t.ticket_id || '').trim()
          if (!t_id || t_id.toLowerCase() === 'id') return null
          t_code = String(t.ekoen_code || t.ticket_number || t.ticket_code || t.id || '').trim()
          t_qp_full = String(t.station_id || t['Numer QP'] || t.qp_id || t.QP || '').trim()
          t_title = String(t.subject || t['Tytuł'] || t.title || 'Brak tytułu')
          t_desc = String(t.description || t['Opis'] || '')
          t_category = String(t.priority || t['Kategoria'] || t.category || '')
          status_g = String(t.status || t.Status || t['Status'] || '').trim()
          status_v = String(t.ticket_status || t['Status Zlecenia'] || t.status_zlecenia || '').trim()
          t_street = String(t.street || t['Adres'] || t.address || t.Ulica || '').trim()
          t_post = String(t.zip || t['Kod pocztowy'] || t.postcode || t.Kod || '').trim()
          t_city = String(t.city || t['Miasto'] || '').trim()
          t_type = String(t.ticket_type || t['Typ serwisu'] || 'Zgłoszenie')
          t_created = String(t.created_at || t['Utworzono'] || new Date().toISOString())
          t_techRaw = String(t.technician_id || t['Przypisany technik'] || t.Technician || t.technician || '').trim()
          t_client = String(t.client || t.contact_name || t['Klient'] || '').trim()
          hasClosedDates = [t.completed_at, t.closed_at, t.cancelled_at, t['Zakończono'], t['Zamknięto'], t['Anulowano']]
            .some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')
        }

        if (!t_code) t_code = t_id

        const dashIdx = t_qp_full.indexOf('-', t_qp_full.indexOf('-') + 1)
        const t_qp = (dashIdx !== -1 ? t_qp_full.substring(0, dashIdx) : t_qp_full).toUpperCase()
        const stObj = (t_qp && stationByQpMap) ? stationByQpMap.get(t_qp) : null

        if (['undefined', 'null'].includes(t_city.toLowerCase())) t_city = ''
        if (['undefined', 'null'].includes(t_street.toLowerCase())) t_street = ''
        if (['undefined', 'null'].includes(t_post.toLowerCase())) t_post = ''

        if (!t_city && stObj?.city) t_city = String(stObj.city).trim()
        if (!t_street && (stObj?.street || stObj?.street_number)) {
          t_street = [stObj.street, stObj.street_number].filter(Boolean).join(' ').trim()
        }
        if ((!t_client || t_client === 'Brak danych') && stObj?.client_id) {
          const rawCid = String(stObj.client_id).trim()
          t_client = (clientByIdMap && clientByIdMap.get(rawCid.toLowerCase())) || rawCid
        } else if (t_client && clientByIdMap && clientByIdMap.has(t_client.toLowerCase())) {
          t_client = clientByIdMap.get(t_client.toLowerCase())
        }

        const isStatusClosed = (rawStr) => {
          const s = String(rawStr || '').toLowerCase().trim()
          if (!s) return false
          return (
            s.includes('close') || s.includes('complete') || s.includes('cancel') ||
            s.includes('done') || s.includes('finish') || s.includes('archiv') ||
            s.includes('reject') || s.includes('resolv') || s.includes('zakończ') ||
            s.includes('zrealizowan') || s.includes('zamknięt') || s.includes('anulow') ||
            s.includes('wykonano') ||
            (s.includes('rozliczone') && !s.includes('nierozliczone') && !s.includes('wstępn') && !s.includes('wstepn'))
          )
        }

        const isReopenedActive = !Array.isArray(t) &&
          (t.is_reopened === 'TAK' || t.is_reopened === true) &&
          !isStatusClosed(status_v)
        const t_is_closed = isReopenedActive ? false : (hasClosedDates || isStatusClosed(status_g) || isStatusClosed(status_v))

        let final_status = status_v
        if (!final_status || ['undefined', 'null'].includes(final_status.toLowerCase())) final_status = status_g
        if (!final_status || ['undefined', 'null'].includes(final_status.toLowerCase())) final_status = ''
        t_status = final_status || 'Nowe'

        const addrParts = [t_city, t_street, t_post].filter(Boolean)
        const finalAddressString = addrParts.length > 0 ? addrParts.join(', ') : 'Brak lokalizacji'

        const techKey = t_techRaw.toLowerCase()
        const tech = techFastMap
          ? techFastMap.get(techKey)
          : this.techList.find(techObj => techObj.id === t_techRaw || techObj.name === t_techRaw)

        const actualTechId = tech ? tech.id : ''
        const techColor = tech ? (tech.zone_color || tech.color) : '#94a3b8'
        const techName = tech ? tech.name : (t_techRaw || 'BRAK PRZYPISANIA')

        let parsedDate = new Date(t_created)
        if (isNaN(parsedDate.getTime())) parsedDate = new Date()
        const slaLeft = Math.round(((parsedDate.getTime() + (48 * 3600000)) - Date.now()) / 3600000)

        const isObj = !Array.isArray(t)
        const isEkoCode = /^(EE_|EKO-|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(String(t_code))
        return {
          t_id,
          t_code,
          t_qp,
          t_title,
          t_desc,
          t_address: finalAddressString,
          t_client,
          t_category,
          t_type,
          t_status,
          t_created,
          actualTechId,
          techColor,
          techName,
          slaLeft,
          t_is_closed,

          id: t_id,
          ticket_code: t_code,
          ticket_number: t_code,
          ekoen_code: isObj && isEkoCode ? t_code : (isObj ? (t.ekoen_code || '') : ''),
          qp_id: t_qp,
          station_id: t_qp,
          client: t_client,
          city: t_city,
          street: t_street,
          product: (isObj && t.product) || stObj?.model || '',
          status: status_g,
          ticket_status: status_v,
          req_status: isObj ? (t.req_status || '') : '',
          raw_diagnoza: isObj ? (t.raw_diagnoza || '') : '',
          notes: isObj ? (t.notes || '') : '',
          parts_str: isObj ? (t.parts_str || '') : '',
          report_url: isObj ? (t.report_url || '') : '',
          axon_ticket_id: isObj ? (t.axon_ticket_id || '') : '',
          linked_ekoen_id: isObj ? (t.linked_ekoen_id || '') : '',
          technician_id: tech ? tech.name : t_techRaw
        }
      } catch (_) {
        return null
      }
    },

    extractTicketData(t) {
      return this.extractTicketDataWithMaps(t, null, null, null)
    },

    scheduleDebouncedCacheWrite() {
      if (cacheWriteTimer) clearTimeout(cacheWriteTimer)
      cacheWriteTimer = setTimeout(() => {
        try {
          localStorage.setItem('CACHE_SCHEDULE_DATA', JSON.stringify({
            events: this.events,
            techList: this.techList,
            stations: this.stations.slice(0, 1000),
            tickets: this.tickets.slice(0, 800)
          }))
        } catch (_) {}
      }, 400)
    },

    async fetchScheduleData(silent = false) {
      ensureBeforeUnloadGuard()
      if (!silent) this.loadTabsConfiguration()

      if (this.events.length === 0 && this.tickets.length === 0) {
        const cachedData = localStorage.getItem('CACHE_SCHEDULE_DATA')
        if (cachedData) {
          try {
            const parsedCache = JSON.parse(cachedData)
            this.events = parsedCache.events || []
            this.techList = parsedCache.techList || []
            this.stations = parsedCache.stations || []
            this.tickets = parsedCache.tickets || []
            if (this.events.length > 0 || this.tickets.length > 0) {
              this.setupTechTabs()
              this.isLoading = false
            }
          } catch (_) {}
        } else if (!silent) {
          this.isLoading = true
        }
      }

      if (typeof google === 'undefined' || !google.script?.run?.getScheduleData) {
        this.isLoading = false
        return
      }

      const fetchStartedAt = Date.now()

      google.script.run
        .withSuccessHandler((response) => {
          try {
            const res = typeof response === 'string' ? JSON.parse(response) : response
            if (res && res.success !== false) {
              const rawTechList = Array.isArray(res.technicians) ? res.technicians : []
              const rawStations = Array.isArray(res.stations) ? res.stations : []
              const rawClients = Array.isArray(res.clients) ? res.clients : []

              const techFastMap = new Map()
              rawTechList.forEach(t => {
                if (t?.id) techFastMap.set(String(t.id).trim().toLowerCase(), t)
                if (t?.name) techFastMap.set(String(t.name).trim().toLowerCase(), t)
              })

              const stationByQpMap = new Map()
              rawStations.forEach(s => {
                const rawPub = String(s?.public_id || s?.id || '').trim().toUpperCase()
                if (!rawPub) return
                const shortQp = rawPub.includes('-') ? rawPub.split('-').slice(0, 2).join('-') : rawPub
                stationByQpMap.set(shortQp, s)
              })

              const clientByIdMap = new Map()
              rawClients.forEach(c => {
                if (c?.id && c?.name) clientByIdMap.set(String(c.id).trim().toLowerCase(), String(c.name).trim())
              })

              const serverEvents = Array.isArray(res.events) ? res.events.map(ev => {
                let mappedEv = null
                if (Array.isArray(ev)) {
                  if (String(ev[0] || '').toLowerCase() === 'id') return null
                  mappedEv = {
                    id: String(ev[0] || ''), ticket_id: String(ev[1] || ''), technician_id: String(ev[2] || ''),
                    title: String(ev[3] || ''), start_time: String(ev[4] || ''), end_time: String(ev[5] || ''),
                    event_type: String(ev[6] || 'service'), event_subtype: String(ev[7] || ''),
                    description: String(ev[8] || ''), all_day: String(ev[9] || 'NIE'), created_at: String(ev[10] || '')
                  }
                } else {
                  if (String(ev.id || '').toLowerCase() === 'id') return null
                  mappedEv = {
                    id: String(ev.id || ev.ID || ''), ticket_id: String(ev.ticket_id || ''), technician_id: String(ev.technician_id || ''),
                    title: String(ev.title || ''), start_time: String(ev.start_time || ''), end_time: String(ev.end_time || ''),
                    event_type: String(ev.event_type || 'service'), event_subtype: String(ev.event_subtype || ''),
                    description: String(ev.description || ''), all_day: String(ev.all_day || 'NIE'), created_at: String(ev.created_at || '')
                  }
                }

                if (mappedEv && mappedEv.id) {
                  const tech = techFastMap.get(String(mappedEv.technician_id || '').trim().toLowerCase())
                  mappedEv.extendedProps = {
                    technicianName: tech ? tech.name : (mappedEv.technician_id || 'BRAK'),
                    techColor: tech ? (tech.zone_color || tech.color) : '#94a3b8',
                    event_type: mappedEv.event_type,
                    event_subtype: mappedEv.event_subtype,
                    all_day: mappedEv.all_day === 'TAK'
                  }
                  return mappedEv
                }
                return null
              }).filter(Boolean) : []

              // TARCZA OPTYMISTYCZNA: Scalamy odpowiedź serwera z lokalnymi zmianami w locie
              const nowTs = Date.now()
              const hasActiveQueue = Boolean(inFlightMutation || mutationQueue.length > 0)
              const mergedEvents = []
              const seenIds = new Set()

              serverEvents.forEach(srvEv => {
                const sid = String(srvEv.id)
                if (deletedEventIds.has(sid)) return
                seenIds.add(sid)

                const localEntry = localModifiedEvents.get(sid)
                if (localEntry && (hasActiveQueue || localEntry.ts >= fetchStartedAt - 8000)) {
                  mergedEvents.push(localEntry.ev)
                } else {
                  if (localEntry && nowTs - localEntry.ts > 45000) {
                    localModifiedEvents.delete(sid)
                  }
                  mergedEvents.push(srvEv)
                }
              })

              this.events.forEach(localEv => {
                const lid = String(localEv.id)
                const aliasedId = tempToRealIdMap.get(lid)
                if (deletedEventIds.has(lid) || (aliasedId && deletedEventIds.has(aliasedId))) return
                if (seenIds.has(lid) || (aliasedId && seenIds.has(aliasedId))) return

                const isTemp = lid.startsWith('temp_')
                const recentMod = localModifiedEvents.get(lid)
                if (isTemp || hasActiveQueue || (recentMod && nowTs - recentMod.ts < 45000)) {
                  mergedEvents.push(localEv)
                  seenIds.add(lid)
                }
              })

              this.events = mergedEvents
              this.techList = rawTechList
              this.stations = rawStations
              this.clients = rawClients
              this.setupTechTabs()

              const rawTickets = Array.isArray(res.tickets) ? res.tickets : []
              let ekoSeqCounter = 1
              rawTickets.forEach(rt => {
                if (rt && !Array.isArray(rt) && !rt.ticket_code && !rt.ekoen_code) {
                  const rawNum = String(rt.ticket_number || '').trim()
                  const isRawUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(rawNum)
                  if (rawNum && !isRawUuid) {
                    rt.ekoen_code = rawNum
                  } else {
                    const baseQp = String(rt.station_id || rt.qp_id || '').split(/[,;\s]+/)[0].trim().toUpperCase()
                    const cleanPref = /^(QP|ST)-\d+/i.test(baseQp) ? baseQp.split('-').slice(0, 2).join('-') : 'BEZ-QP'
                    rt.ekoen_code = `${cleanPref}-${String(ekoSeqCounter++).padStart(3, '0')}`
                  }
                }
              })

              if (!isChannelBusy('tickets') || this.tickets.length === 0) {
                this.tickets = rawTickets
                  .map(rt => this.extractTicketDataWithMaps(rt, techFastMap, stationByQpMap, clientByIdMap))
                  .filter(Boolean)
              }

              this.usersMap = {}
              this.techList.forEach(t => {
                if (t.name) this.usersMap[t.name.toUpperCase()] = t
              })

              this.scheduleDebouncedCacheWrite()
            }
          } catch (e) {
            console.warn('[useScheduleStore] Błąd aktualizacji Harmonogramu:', e)
          }
          this.isLoading = false
        })
        .withFailureHandler(() => {
          this.isLoading = false
        })
        .getScheduleData()
    },

    processMutationQueue() {
      this.pendingSyncCount = mutationQueue.length + (inFlightMutation ? 1 : 0)
      setExternalChannelBusyCount('schedule', this.pendingSyncCount)
      if (inFlightMutation || mutationQueue.length === 0) return

      if (typeof google === 'undefined' || !google.script?.run) {
        mutationQueue.length = 0
        this.pendingSyncCount = 0
        setExternalChannelBusyCount('schedule', 0)
        return
      }

      const item = mutationQueue.shift()
      if (tempToRealIdMap.has(item.eventId)) {
        const mapped = tempToRealIdMap.get(item.eventId)
        item.eventId = mapped
        if (item.payload) item.payload.id = mapped
      }

      if (item.type === 'delete' && String(item.eventId).startsWith('temp_')) {
        this.processMutationQueue()
        return
      }

      inFlightMutation = item
      this.pendingSyncCount = mutationQueue.length + 1
      setExternalChannelBusyCount('schedule', this.pendingSyncCount)

      if (item.type === 'delete') {
        if (typeof google.script.run.deleteCalendarEvent !== 'function') {
          inFlightMutation = null
          this.processMutationQueue()
          return
        }
        google.script.run
          .withSuccessHandler((rawRes) => {
            const parsed = typeof rawRes === 'string' ? (() => { try { return JSON.parse(rawRes) } catch (_) { return rawRes } })() : rawRes
            if (parsed && parsed.success === false && item.backupEvent) {
              deletedEventIds.delete(String(item.eventId))
              this.events = [...this.events, item.backupEvent]
              this.scheduleDebouncedCacheWrite()
            }
            inFlightMutation = null
            this.lastSyncSavedAt = Date.now()
            this.processMutationQueue()
          })
          .withFailureHandler(() => {
            if ((item.retries || 0) < 1) {
              item.retries = (item.retries || 0) + 1
              mutationQueue.unshift(item)
              setTimeout(() => {
                inFlightMutation = null
                this.processMutationQueue()
              }, 750)
              return
            }
            if (item.backupEvent) {
              deletedEventIds.delete(String(item.eventId))
              this.events = [...this.events, item.backupEvent]
              this.scheduleDebouncedCacheWrite()
            }
            inFlightMutation = null
            this.processMutationQueue()
          })
          .deleteCalendarEvent(item.eventId)
        return
      }

      if (typeof google.script.run.saveCalendarEvent !== 'function') {
        inFlightMutation = null
        this.processMutationQueue()
        return
      }

      google.script.run
        .withSuccessHandler((rawRes) => {
          try {
            const res = typeof rawRes === 'string' ? JSON.parse(rawRes) : rawRes
            if (res && res.success === false) {
              this.lastSyncError = res.error || 'Błąd zapisu wizyty'
              if (item.rollbackEvents) {
                this.events = item.rollbackEvents
                localModifiedEvents.delete(String(item.eventId))
                this.scheduleDebouncedCacheWrite()
              }
            } else {
              this.lastSyncError = ''
              const realId = res?.newId || res?.id || res?.eventId
              if (realId && String(realId) !== String(item.eventId)) {
                const oldIdStr = String(item.eventId)
                const newIdStr = String(realId)
                tempToRealIdMap.set(oldIdStr, newIdStr)

                const idx = this.events.findIndex(x => String(x.id) === oldIdStr)
                if (idx > -1) {
                  const nextEvents = [...this.events]
                  const updatedEv = { ...nextEvents[idx], id: newIdStr }
                  nextEvents[idx] = updatedEv
                  this.events = nextEvents
                  localModifiedEvents.set(newIdStr, { ev: updatedEv, ts: Date.now() })
                }
                localModifiedEvents.delete(oldIdStr)

                mutationQueue.forEach(q => {
                  if (String(q.eventId) === oldIdStr) {
                    q.eventId = newIdStr
                    if (q.payload) q.payload.id = newIdStr
                  }
                })
                this.scheduleDebouncedCacheWrite()
              }
            }
          } catch (e) {
            console.error('Błąd parsowania odpowiedzi saveCalendarEvent:', e)
          } finally {
            inFlightMutation = null
            this.lastSyncSavedAt = Date.now()
            this.processMutationQueue()
          }
        })
        .withFailureHandler((err) => {
          if ((item.retries || 0) < 2) {
            item.retries = (item.retries || 0) + 1
            mutationQueue.unshift(item)
            setTimeout(() => {
              inFlightMutation = null
              this.processMutationQueue()
            }, 900)
          } else {
            if (item.rollbackEvents) {
              this.events = item.rollbackEvents
              localModifiedEvents.delete(String(item.eventId))
              this.scheduleDebouncedCacheWrite()
            }
            inFlightMutation = null
            this.lastSyncError = err?.message || String(err)
            this.processMutationQueue()
          }
        })
        .saveCalendarEvent(item.payload)
    },

    saveEventToCloud(evData) {
      ensureBeforeUnloadGuard()
      const rollbackEvents = [...this.events]

      const activeTechRaw = String(evData.technician_id || evData.tech_id || evData.techName || '').trim()
      const activeTechLow = activeTechRaw.toLowerCase()
      const techObj = this.techList.find(t =>
        String(t.id || '').trim() === activeTechRaw ||
        String(t.name || '').toLowerCase().trim() === activeTechLow
      )
      const finalTechId = techObj ? techObj.id : activeTechRaw

      let rawId = String(evData.id || '').trim()
      if (rawId && tempToRealIdMap.has(rawId)) {
        rawId = tempToRealIdMap.get(rawId)
      }

      const existingIdx = rawId ? this.events.findIndex(e => String(e.id) === rawId) : -1
      if (existingIdx === -1 && (!rawId || !rawId.startsWith('temp_'))) {
        rawId = makeTempId()
      }

      deletedEventIds.delete(rawId)

      const fullEvData = {
        ...evData,
        id: rawId,
        technician_id: finalTechId,
        created_at: evData.created_at || new Date().toISOString(),
        extendedProps: {
          ...(evData.extendedProps || {}),
          technicianName: techObj ? techObj.name : (activeTechRaw || 'BRAK'),
          techColor: techObj ? (techObj.zone_color || techObj.color) : '#94a3b8',
          event_type: evData.event_type || evData.extendedProps?.event_type || 'service',
          event_subtype: evData.event_subtype || evData.extendedProps?.event_subtype || 'Awaria',
          all_day: evData.all_day === 'TAK' || evData.is_all_day === true || Boolean(evData.extendedProps?.all_day)
        }
      }

      const nextEvents = [...this.events]
      if (existingIdx !== -1) {
        nextEvents[existingIdx] = { ...nextEvents[existingIdx], ...fullEvData }
      } else {
        nextEvents.push(fullEvData)
      }
      this.events = nextEvents

      localModifiedEvents.set(rawId, { ev: fullEvData, ts: Date.now() })
      this.scheduleDebouncedCacheWrite()

      let currentAuthor = ''
      try {
        const authStore = useAuthStore()
        currentAuthor = authStore.user?.username || ''
      } catch (_) {}

      const payload = {
        id: String(fullEvData.id || ''),
        ticket_id: String(fullEvData.ticket_id || ''),
        technician_id: String(fullEvData.technician_id || ''),
        title: String(fullEvData.title || ''),
        description: String(fullEvData.description || ''),
        start_time: String(fullEvData.start_time || ''),
        end_time: String(fullEvData.end_time || fullEvData.start_time || ''),
        event_type: String(fullEvData.extendedProps.event_type || 'service'),
        event_subtype: String(fullEvData.extendedProps.event_subtype || 'Awaria'),
        all_day: fullEvData.extendedProps.all_day ? 'TAK' : 'NIE',
        created_by: currentAuthor
      }

      const queuedIdx = mutationQueue.findIndex(q => q.type === 'save' && String(q.eventId) === rawId)
      if (queuedIdx > -1) {
        mutationQueue[queuedIdx].payload = payload
      } else {
        mutationQueue.push({ type: 'save', eventId: rawId, payload, rollbackEvents, retries: 0 })
      }

      this.processMutationQueue()
    },

    deleteEventFromCloud(eventId) {
      ensureBeforeUnloadGuard()
      const rawId = String(eventId || '').trim()
      if (!rawId) return
      const resolvedId = tempToRealIdMap.get(rawId) || rawId
      const backupEvent = this.events.find(e => String(e.id) === rawId || String(e.id) === resolvedId) || null

      deletedEventIds.add(rawId)
      deletedEventIds.add(resolvedId)
      localModifiedEvents.delete(rawId)
      localModifiedEvents.delete(resolvedId)

      this.events = this.events.filter(e => String(e.id) !== rawId && String(e.id) !== resolvedId)
      this.scheduleDebouncedCacheWrite()

      for (let i = mutationQueue.length - 1; i >= 0; i--) {
        if (String(mutationQueue[i].eventId) === rawId || String(mutationQueue[i].eventId) === resolvedId) {
          mutationQueue.splice(i, 1)
        }
      }

      const isCurrentlyInFlight = inFlightMutation && (String(inFlightMutation.eventId) === rawId || String(inFlightMutation.eventId) === resolvedId)
      if (resolvedId.startsWith('temp_') && !isCurrentlyInFlight) {
        this.pendingSyncCount = mutationQueue.length + (inFlightMutation ? 1 : 0)
        return
      }

      mutationQueue.push({ type: 'delete', eventId: resolvedId, backupEvent, retries: 0 })
      this.processMutationQueue()
    }
  }
})