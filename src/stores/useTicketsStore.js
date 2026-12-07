import { defineStore } from 'pinia'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useScheduleStore } from './useScheduleStore'
import { useMapStore } from './useMapStore'
import {
  enqueueSyncTask,
  isChannelBusy,
  setSystemDictionaries,
  registerCaseFileInstant,
  registerKnownCaseFolderUrl
} from '../composables/useModalIntelligence'

const ICON_TICKETS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE4IiByeD0iMiIgcnk9IjIiLz48bGluZSB4MT0iMTYiIHkxPSIyIiB4Mj0iMTYiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIyIiB4Mj0iOCIgeTE9IjYiLz48bGluZSB4MT0iMyIgeTE9IjEwIiB4Mj0iMjEiIHkyPSIxMCIvPjwvc3ZnPg=="
const ICON_DUPLICATES = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iOSIgeT0iOSIgd2lkdGg9IjEzIiBoZWlnaHQ9IjEzIiByeD0iMiIgcnk9IjIiLz48cGF0aCBkPSJNNSAxNUg0YTIgMiAwIDAgMS0yLTJWNGEyIDIgMCAwIDEgMi0yaDlhMiAyIDAgMCAxIDIgMnYxIi8+PC9zdmc+"
const ICON_CLOCK = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PGNpcmNsZSBjeD0iMTIiIGN5PSIxMiIgcj0iMTAiLz48cG9seWxpbmUgcG9pbnRzPSIxMiA2IDEyIDEyIDE2IDE0Ii8+PC9zdmc+"
const ICON_PARTS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTIxIDE2VjhhMiAyIDAgMCAwLTEtMS43M2wtNy00YTIgMiAwIDAgMC0yIDBsLTcgNEEyIDIgMCAwIDAgMyA4djhhMiAyIDAgMCAwIDEgMS43M2w3IDRhMiAyIDAgMCAwIDIgMGw3LTRBMiAyIDAgMCAwIDIxIDE2eiIvPjxwb2x5bGluZSBwb2ludHM9IjMuMjcgNi45NiAxMiAxMi4wMSAyMC43MyA2Ljk2Ii8+PGxpbmUgeDE9IjEyIiB5MT0iMjIuMDgiIHgyPSIxMiIgeTI9IjEyIi8+PC9zdmc+"
const ICON_ALERT = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0ibTIxLjczIDE4LTgtMTRhMiAyIDAgMCAwLTMuNDggMGwtOCAxNEEyIDIgMCAwIDAgNCAyMWgxNmEyIDIgMCAwIDAgMS43My0zWiIvPjxsaW5lIHgxPSIxMiIgeTE9IjkiIHgyPSIxMiIgeTI9IjEzIi8+PGxpbmUgeDE9IjEyIiB5MT0iMTciIHgyPSIxMi4wMSIgeTI9IjE3Ii8+PC9zdmc+"
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

const OFFICE_ROLES = ['DEV', 'ADMIN', 'MANAGER', 'DISPATCHER', 'HOTLINE', 'AUDITOR']

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (!isGasAvailable()) {
      resolve({ success: true, __mockSkipped: true })
      return
    }
    google.script.run
      .withSuccessHandler(res => {
        const parsed = typeof res === 'string'
          ? (() => { try { return JSON.parse(res) } catch (_) { return res } })()
          : res
        if (parsed && typeof parsed === 'object' && parsed.success === false) {
          reject(new Error(parsed.error || parsed.message || `Błąd GAS (${fnName})`))
          return
        }
        resolve(parsed)
      })
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

let activeWriteCount = 0
let writeVersion = 0
const inflightFetchByModule = new Map()
let reconcileTimer = null
const healedTicketIdsInSession = new Set()

const isUuidFormat = (val) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || '').trim())

const hasValidIdentifier = (val) => {
  const s = String(val ?? '').trim()
  if (!s || s === '-') return false
  const up = s.toUpperCase()
  return up !== 'BRAK' && up !== 'BRAK ID' && up !== 'NULL' && up !== 'UNDEFINED'
}

const generateTicketUuid = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

const extractTicketYear = (rawDate) => {
  const s = String(rawDate || '').trim()
  const mIso = s.match(/^(\d{4})[-./]/)
  if (mIso) {
    const y = parseInt(mIso[1], 10)
    if (y >= 2020 && y <= 2100) return y
  }
  const mPl = s.match(/(\d{1,2})[-./](\d{1,2})[-./](\d{4})/)
  if (mPl) {
    const y2 = parseInt(mPl[3], 10)
    if (y2 >= 2020 && y <= 2100) return y2
  }
  return new Date().getFullYear()
}

export const normalizeStationBaseQp = (rawQp) => {
  const first = String(rawQp || '').split(/[,;\n]+/)[0].trim()
  if (!first || first === '-' || first.toUpperCase() === 'BRAK') return 'BEZ-QP'
  if (/^\d+$/.test(first)) return `QP-${first}`
  const mQp = first.match(/(QP-\d+|ST-\d+)/i)
  if (mQp && mQp[1]) return mQp[1].toUpperCase()
  const cleaned = first.toUpperCase().replace(/[^A-Z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
  return cleaned ? cleaned.slice(0, 24) : 'BEZ-QP'
}

export const parseStationTicketCode = (codeStr) => {
  const clean = String(codeStr || '').trim().toUpperCase()
  const m = clean.match(/^(.+)-(\d{3,})$/)
  if (!m) return null
  const pref = m[1]
  if (pref === 'QP' || pref === 'ST' || pref === 'GT' || /^(EKO|AC|GT)-\d{4}$/.test(pref)) {
    return null
  }
  return {
    baseQp: pref,
    seq: parseInt(m[2], 10) || 0
  }
}

export const isSubmissionCode = (val) =>
  /^ZGL-\d{4}-\d{3,}$/i.test(String(val || '').replace(/^#/, '').trim())

export const parseSubmissionMeta = (t) => {
  if (!t) return {}
  if (t.submission_meta && typeof t.submission_meta === 'object') return t.submission_meta
  const raw = String(t.submission_meta_json || '').trim()
  if (raw && raw.startsWith('{')) {
    try { return JSON.parse(raw) || {} } catch (_) { return {} }
  }
  return {}
}

export const isHotlineTriageStage = (t) => {
  const vs = String(t?.verification_status || '').trim().toUpperCase()
  return vs === 'HOTLINE_TRIAGE' || vs === 'HOTLINE_INFO_REQ'
}

export const getSubmissionTargetDept = (t) => {
  if (!t) return 'SERWIS'
  const direct = String(t.target_department || '').trim().toUpperCase()
  if (direct) return direct
  const metaDept = String(parseSubmissionMeta(t)?.target_department || '').trim().toUpperCase()
  if (metaDept) return metaDept
  return isHotlineTriageStage(t) ? 'INFOLINIA' : 'SERWIS'
}

export const isTicketInVerification = (t) => {
  if (!t) return false
  const vs = String(t.verification_status || '').trim().toUpperCase()
  if (
    vs === 'HOTLINE_TRIAGE' ||
    vs === 'HOTLINE_INFO_REQ' ||
    vs === 'PENDING' ||
    vs === 'INFO_REQUESTED' ||
    vs === 'REJECTED'
  ) {
    return true
  }
  if (vs !== 'APPROVED' && isSubmissionCode(t.ticket_number || t.ekoen_code)) return true
  return false
}

const formatStationTicketCode = (rawQp, seq) =>
  `${normalizeStationBaseQp(rawQp)}-${String(Math.max(1, seq || 1)).padStart(3, '0')}`

const isEkoCodeString = (val) => {
  const s = String(val || '').trim()
  return isSubmissionCode(s) || Boolean(parseStationTicketCode(s)) || /^(EKO-\d{4}-\d+|EKO-|EE_\d+|EKOEN|BEZ-QP-|GT-)/i.test(s)
}

const upgradeLegacyEeTokens = (rawText) => String(rawText || '')

const OFFICE_SYSTEM_TAB_IDS = new Set([
  'GROUP_TECHS', 'ATTENTION', 'DUPLICATES', 'NEW', 'WAIT_EXEC', 'WAIT_PARTS', 'DONE'
])
const TECH_SYSTEM_TAB_IDS = new Set([
  'MY_ATTENTION', 'MY_TICKETS', 'MY_NEW', 'MY_WAIT_EXEC', 'MY_WAIT_PARTS', 'MY_DONE'
])

export const useTicketsStore = defineStore('tickets', {
  state: () => ({
    tickets: [],
    stations: [],
    techList: [],
    partsCatalog: [],
    isLoading: false,

    activeModule: 'axon',
    activeTabs: ['ALL'],
    kpiTabs: [],
    searchQueriesMain: [{ id: 'tq_m_' + Date.now(), logic: 'AND', text: '' }],
    ekoenAxonLinks: {},
    moduleMemory: { zgloszenia: null, axon: null, ekoen: null, historia: null },
    pendingTicketJump: null,
    activeJumpBanner: null
  }),

  actions: {
    hasElevatedOfficeRole() {
      try {
        const auth = useAuthStore()
        if (!auth.userRole) return false
        if (auth.isDev) return true
        if (auth.userDepartment === 'INFOLINIA') return true
        if (auth.can('tickets', 'verify') || auth.can('tickets', 'hotlineTriage')) return true
        return Number(auth.roleLevel ?? 6) <= 4
      } catch (_) {
        return true
      }
    },

    getDefaultTabs() {
      if (this.activeModule === 'zgloszenia') {
        const auth = useAuthStore()

        // 1. Widok globalny DEV (widzi jednocześnie Infolinię oraz wszystkie działy docelowe)
        if (auth.isDev) {
          return [
            { id: 'SUB_HOTLINE', name: 'INFOLINIA • KOORDYNATOR', filter: 'SYSTEM', color: '#d97706', icon: ICON_CLOCK, customQueries: [{ id: 'q_sh', logic: 'AND', text: 'VER_STATUS:HOTLINE_TRIAGE' }] },
            { id: 'SUB_PENDING', name: 'DZIAŁY • DO WERYFIKACJI', filter: 'SYSTEM', color: '#58b347', icon: ICON_TICKETS, customQueries: [{ id: 'q_sp', logic: 'AND', text: 'VER_STATUS:PENDING' }] },
            { id: 'SUB_SUPPLEMENTED', name: 'UZUPEŁNIONE!', filter: 'SYSTEM', color: '#0284c7', icon: ICON_CLOCK, customQueries: [{ id: 'q_ss', logic: 'AND', text: 'VER_STATUS:SUPPLEMENTED' }] },
            { id: 'SUB_INFO_REQ', name: 'DO UZUPEŁNIENIA', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_ALERT, customQueries: [{ id: 'q_si', logic: 'AND', text: 'VER_STATUS:ALL_INFO_REQ' }] },
            { id: 'SUB_REJECTED', name: 'ODRZUCONE', filter: 'SYSTEM', color: '#ef4444', icon: ICON_DUPLICATES, customQueries: [{ id: 'q_sr', logic: 'AND', text: 'VER_STATUS:REJECTED' }] },
            { id: 'ALL', name: 'WSZYSTKIE ZGŁOSZENIA', filter: 'ALL', color: '#64748b', icon: ICON_TICKETS, customQueries: [] }
          ]
        }

        // 2. Dział INFOLINIA: Koordynator (rozdzielnia na działy) vs Call Center
        if (auth.userDepartment === 'INFOLINIA' || auth.can('tickets', 'hotlineTriage')) {
          if (auth.can('tickets', 'hotlineTriage')) {
            return [
              { id: 'SUB_HOTLINE', name: 'DO ROZDZIELENIA (CC)', filter: 'SYSTEM', color: '#d97706', icon: ICON_TICKETS, customQueries: [{ id: 'q_sh', logic: 'AND', text: 'VER_STATUS:HOTLINE_TRIAGE' }] },
              { id: 'SUB_CC_INFO', name: 'ZWROT DO CALL CENTER', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_ALERT, customQueries: [{ id: 'q_sci', logic: 'AND', text: 'VER_STATUS:HOTLINE_INFO_REQ' }] },
              { id: 'SUB_INFO_REQ', name: 'PYTANIA Z DZIAŁÓW', filter: 'SYSTEM', color: '#eab308', icon: ICON_ALERT, customQueries: [{ id: 'q_si', logic: 'AND', text: 'VER_STATUS:INFO_REQUESTED' }] },
              { id: 'SUB_FORWARDED', name: 'PRZEKAZANE NA DZIAŁY', filter: 'SYSTEM', color: '#58b347', icon: ICON_CLOCK, customQueries: [{ id: 'q_sf', logic: 'AND', text: 'VER_STATUS:FORWARDED_FROM_HOTLINE' }] },
              { id: 'SUB_REJECTED', name: 'ODRZUCONE', filter: 'SYSTEM', color: '#ef4444', icon: ICON_DUPLICATES, customQueries: [{ id: 'q_sr', logic: 'AND', text: 'VER_STATUS:REJECTED' }] },
              { id: 'ALL', name: 'WSZYSTKIE Z INFOLINII', filter: 'ALL', color: '#64748b', icon: ICON_TICKETS, customQueries: [] }
            ]
          }

          return [
            { id: 'ALL', name: 'WSZYSTKIE ZGŁOSZENIA', filter: 'ALL', color: '#58b347', icon: ICON_TICKETS, customQueries: [] },
            { id: 'SUB_CC_INFO', name: 'DO UZUPEŁNIENIA!', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_ALERT, customQueries: [{ id: 'q_sci', logic: 'AND', text: 'VER_STATUS:ALL_INFO_REQ' }] },
            { id: 'SUB_HOTLINE', name: 'U KOORDYNATORA', filter: 'SYSTEM', color: '#d97706', icon: ICON_CLOCK, customQueries: [{ id: 'q_sh', logic: 'AND', text: 'VER_STATUS:HOTLINE_TRIAGE' }] },
            { id: 'SUB_FORWARDED', name: 'PRZEKAZANE NA DZIAŁY', filter: 'SYSTEM', color: '#0284c7', icon: ICON_TICKETS, customQueries: [{ id: 'q_sf', logic: 'AND', text: 'VER_STATUS:FORWARDED_FROM_HOTLINE' }] },
            { id: 'SUB_REJECTED', name: 'ODRZUCONE', filter: 'SYSTEM', color: '#ef4444', icon: ICON_DUPLICATES, customQueries: [{ id: 'q_sr', logic: 'AND', text: 'VER_STATUS:REJECTED' }] }
          ]
        }

        // 3. Dział docelowy (np. SERWIS oraz inne działy przyjmujące zgłoszenia)
        return [
          { id: 'SUB_PENDING', name: 'DO WERYFIKACJI', filter: 'SYSTEM', color: '#58b347', icon: ICON_TICKETS, customQueries: [{ id: 'q_sp', logic: 'AND', text: 'VER_STATUS:PENDING' }] },
          { id: 'SUB_SUPPLEMENTED', name: 'UZUPEŁNIONE!', filter: 'SYSTEM', color: '#0284c7', icon: ICON_CLOCK, customQueries: [{ id: 'q_ss', logic: 'AND', text: 'VER_STATUS:SUPPLEMENTED' }] },
          { id: 'SUB_INFO_REQ', name: 'CZEKA NA DANE', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_ALERT, customQueries: [{ id: 'q_si', logic: 'AND', text: 'VER_STATUS:INFO_REQUESTED' }] },
          { id: 'SUB_REJECTED', name: 'ODRZUCONE', filter: 'SYSTEM', color: '#ef4444', icon: ICON_DUPLICATES, customQueries: [{ id: 'q_sr', logic: 'AND', text: 'VER_STATUS:REJECTED' }] },
          { id: 'ALL', name: 'WSZYSTKIE ZGŁOSZENIA', filter: 'ALL', color: '#64748b', icon: ICON_TICKETS, customQueries: [] }
        ]
      }

      if (this.hasElevatedOfficeRole()) {
        return [
          { id: 'ALL', name: 'WSZYSTKIE', filter: 'ALL', color: '#58b347', icon: ICON_TICKETS, customQueries: [] },
          { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
          { id: 'ATTENTION', name: 'WYMAGA UWAGI', filter: 'SYSTEM', color: '#ef4444', icon: ICON_ALERT, customQueries: [{ id: 'q_attn', logic: 'AND', text: 'ATTENTION:OPEN' }] },
          { id: 'DUPLICATES', name: 'ZDUBLOWANE', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_DUPLICATES, customQueries: [{ id: 'q_dup', logic: 'AND', text: 'status:dubel' }] },
          { id: 'NEW', name: 'NOWE ZGŁOSZENIA', filter: 'SYSTEM', color: '#ec4899', icon: ICON_TICKETS, customQueries: [{ id: 'q_new', logic: 'AND', text: 'STATUS_EXACT:Nowe' }] },
          { id: 'WAIT_EXEC', name: 'DO REALIZACJI', filter: 'SYSTEM', color: '#3b82f6', icon: ICON_CLOCK, customQueries: [{ id: 'q_we', logic: 'AND', text: 'STATUS_EXACT:Oczekuje na realizację' }] },
          { id: 'WAIT_PARTS', name: 'OCZEKUJE NA CZĘŚCI', filter: 'SYSTEM', color: '#8b5cf6', icon: ICON_PARTS, customQueries: [{ id: 'q_wp', logic: 'AND', text: 'STATUS_EXACT:Oczekuje na części' }] },
          { id: 'DONE', name: 'WYKONANE', filter: 'SYSTEM', color: '#10b981', icon: ICON_TICKETS, customQueries: [{ id: 'q_done', logic: 'AND', text: 'STATUS_EXACT:Wykonano|raport for approval' }] }
        ]
      }

      // Jednolite kafelki osobiste dla Technika zarówno w Axon Connect, jak i w Ekoen!
      return [
        { id: 'ALL', name: 'WSZYSTKIE', filter: 'ALL', color: '#58b347', icon: ICON_TICKETS, customQueries: [] },
        { id: 'MY_ATTENTION', name: 'MOJE - UWAGI', filter: 'SYSTEM', color: '#ef4444', icon: ICON_ALERT, customQueries: [{ id: 'q_ma1', logic: 'AND', text: 'TECH_EXACT:@ME' }, { id: 'q_ma2', logic: 'AND', text: 'ATTENTION:OPEN' }] },
        { id: 'MY_TICKETS', name: 'MOJE ZGŁOSZENIA', filter: 'SYSTEM', color: '#3b82f6', icon: ICON_TICKETS, customQueries: [{ id: 'q_me', logic: 'AND', text: 'TECH_EXACT:@ME' }] },
        { id: 'MY_NEW', name: 'MOJE - NOWE', filter: 'SYSTEM', color: '#ec4899', icon: ICON_TICKETS, customQueries: [{ id: 'tq_mynew_1', logic: 'AND', text: 'TECH_EXACT:@ME' }, { id: 'tq_mynew_2', logic: 'AND', text: 'STATUS_EXACT:Nowe' }] },
        { id: 'MY_WAIT_EXEC', name: 'MOJE - DO REALIZACJI', filter: 'SYSTEM', color: '#f59e0b', icon: ICON_CLOCK, customQueries: [{ id: 'q_me1', logic: 'AND', text: 'TECH_EXACT:@ME' }, { id: 'q_me2', logic: 'AND', text: 'STATUS_EXACT:Oczekuje na realizację' }] },
        { id: 'MY_WAIT_PARTS', name: 'MOJE - BRAK CZĘŚCI', filter: 'SYSTEM', color: '#8b5cf6', icon: ICON_PARTS, customQueries: [{ id: 'q_mwp1', logic: 'AND', text: 'TECH_EXACT:@ME' }, { id: 'q_mwp2', logic: 'AND', text: 'STATUS_EXACT:Oczekuje na części' }] },
        { id: 'MY_DONE', name: 'MOJE - WYKONANE', filter: 'SYSTEM', color: '#10b981', icon: ICON_TICKETS, customQueries: [{ id: 'q_md1', logic: 'AND', text: 'TECH_EXACT:@ME' }, { id: 'q_md2', logic: 'AND', text: 'STATUS_EXACT:Wykonano|raport for approval' }] }
      ]
    },

    loadTabsConfiguration() {
      if (this.activeModule === 'zgloszenia') {
        const auth = useAuthStore()
        this.kpiTabs = this.getDefaultTabs()
        const validSubIds = new Set(this.kpiTabs.map(t => t.id))
        const filteredAct = (this.activeTabs || []).filter(id => validSubIds.has(id))

        let defaultSubTab = 'SUB_PENDING'
        if (auth.isDev) defaultSubTab = 'ALL'
        else if (auth.can('tickets', 'hotlineTriage')) defaultSubTab = 'SUB_HOTLINE'
        else if (auth.userDepartment === 'INFOLINIA') defaultSubTab = 'ALL'

        if (filteredAct.length === 0) {
          this.activeTabs = validSubIds.has(defaultSubTab) ? [defaultSubTab] : ['ALL']
        } else {
          this.activeTabs = filteredAct
        }
        return
      }

      const isOffice = this.hasElevatedOfficeRole()
      const storageProp = isOffice ? `tabs_${this.activeModule}` : `tabs_tech_${this.activeModule}`

      try {
        const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
        let savedTabs = Array.isArray(localStore[storageProp]) ? [...localStore[storageProp]] : []

        // Usuwamy kafelki systemowe z przeciwnej grupy ról (żeby Technik w Axon Connect nigdy nie miał ogólnych kafelków biura)
        savedTabs = savedTabs.filter(tab => {
          if (!tab?.id) return false
          if (!isOffice && (OFFICE_SYSTEM_TAB_IDS.has(tab.id) || String(tab.id).startsWith('TECH_'))) return false
          if (isOffice && TECH_SYSTEM_TAB_IDS.has(tab.id)) return false
          if (String(tab.id).startsWith('SUB_')) return false
          return true
        })

        const defaults = this.getDefaultTabs()
        if (savedTabs.length > 0) {
          savedTabs = savedTabs.map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && (defaultEquivalent.filter === 'SYSTEM' || defaultEquivalent.filter === 'ALL')) {
              tab.filter = defaultEquivalent.filter
              tab.customQueries = defaultEquivalent.customQueries
              tab.name = defaultEquivalent.name
            }
            return tab
          })
          defaults.forEach(dTab => {
            if (!savedTabs.find(sTab => sTab.id === dTab.id)) savedTabs.push(dTab)
          })
          this.kpiTabs = savedTabs
        } else {
          this.kpiTabs = defaults
        }

        const validIds = new Set(this.kpiTabs.map(t => t.id))
        const cleanActive = (this.activeTabs || []).filter(id => validIds.has(id))
        this.activeTabs = cleanActive.length > 0
          ? cleanActive
          : (!isOffice && validIds.has('MY_TICKETS') ? ['MY_TICKETS'] : ['ALL'])
      } catch (_) {
        this.kpiTabs = this.getDefaultTabs()
      }
    },

    saveTabsConfiguration() {
      if (this.activeModule === 'zgloszenia') return
      try {
        const auth = useAuthStore()
        const isOffice = this.hasElevatedOfficeRole()
        const storageProp = isOffice ? `tabs_${this.activeModule}` : `tabs_tech_${this.activeModule}`
        const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
        localStore[storageProp] = this.kpiTabs
        localStorage.setItem('EKOEN_TICKETS_UI', JSON.stringify(localStore))

        // Nie nadpisuj chmury DEV-a podczas testowego podglądu innej roli
        if (!auth.isSimulatingRole) {
          const settingsStore = useSettingsStore()
          settingsStore.syncModuleState('ticketsUi', localStore, 'EKOEN_TICKETS_UI')
        }
      } catch (_) {}
    },

    setupTechTabs() {
      if (this.activeModule === 'zgloszenia') return
      if (!this.techList || this.techList.length === 0 || !this.hasElevatedOfficeRole()) return

      // Spójny identyfikator oparty na nazwie serwisanta — zachowuje zapisaną widoczność kafelków
      const toSafeTechTabId = (tech) =>
        'TECH_' + String(tech?.name || tech || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '_')

      const validTechIds = this.techList
        .map(toSafeTechTabId)
        .filter(id => id !== 'TECH_')

      this.kpiTabs = this.kpiTabs.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))

      if (!this.kpiTabs.find(t => t.id === 'GROUP_TECHS')) {
        this.kpiTabs.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
      }

      this.techList.forEach(tech => {
        const techName = String(tech?.name || tech || '').trim()
        if (!techName) return
        const techColor = tech?.zone_color || tech?.color || '#0ea5e9'
        const safeId = toSafeTechTabId(tech)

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

    processPingPongStatuses(ticketsList) {
      if (this.activeModule !== 'axon') return ticketsList

      ticketsList.forEach(t => {
        const axStat = String(t.status || '').toUpperCase()
        const intStat = String(t.ticket_status || '').toUpperCase()

        if (axStat.includes('ZAMKNIĘT') || axStat.includes('CLOSED') || axStat.includes('ANULOWAN') || axStat.includes('CANCEL')) {
          t.status = 'Zakończone'
        } else if (axStat.includes('FAKTUROWANIE') || axStat.includes('INVOICING')) {
          t.ticket_status = 'Rozliczone'
        } else if (axStat.includes('RAPORT ZATWIERDZONY') || axStat.includes('REPORT_APPROVED')) {
          if (intStat !== 'ROZLICZONE') t.ticket_status = 'Wstępnie rozliczone'
        } else if (axStat.includes('RAPORT DO ZATWIERDZENIA') || axStat.includes('REPORT_FOR_APPROVAL')) {
          if (intStat !== 'WSTĘPNIE ROZLICZONE' && intStat !== 'WSTEPNIE ROZLICZONE' && intStat !== 'ROZLICZONE') {
            t.ticket_status = 'Wykonano'
          }
        } else if (axStat.includes('WYKONANIE') || axStat.includes('ZAPLANOWANA') || axStat.includes('NA RAPORT') || axStat.includes('PLANNED') || axStat.includes('PENDING')) {
          if (intStat !== 'OCZEKUJE NA CZĘŚCI' && intStat !== 'WYKONANO' && !intStat.includes('ROZLICZ')) {
            t.ticket_status = 'Oczekuje na realizację'
          }
        } else if (axStat.includes('WYSŁANE') || axStat.includes('ZAAKCEPTOWANE') || axStat.includes('REQUEST_')) {
          if (!intStat || intStat === 'BRAK STATUSU' || intStat === 'NOWE') {
            t.ticket_status = 'Nowe'
          }
        }
      })
      return ticketsList
    },

    computeNextStationTicketNumber(rawQp, extraPool = []) {
      const targetBase = normalizeStationBaseQp(rawQp)
      let maxSeq = 0
      const pools = [
        ...(Array.isArray(this.moduleMemory.ekoen) ? this.moduleMemory.ekoen : []),
        ...(Array.isArray(this.tickets) ? this.tickets : []),
        ...(Array.isArray(extraPool) ? extraPool : [])
      ]

      pools.forEach(t => {
        if (!t) return
        const raw = String(t.ekoen_code || t.ticket_number || '').trim()
        const parsed = parseStationTicketCode(raw)
        if (parsed && parsed.baseQp === targetBase) {
          maxSeq = Math.max(maxSeq, parsed.seq)
        }
      })

      return formatStationTicketCode(targetBase, maxSeq + 1)
    },

    computeNextSubmissionNumber(year = new Date().getFullYear()) {
      const prefix = `ZGL-${year}-`
      let maxSeq = 0
      const pools = [
        ...(Array.isArray(this.moduleMemory.zgloszenia) ? this.moduleMemory.zgloszenia : []),
        ...(Array.isArray(this.moduleMemory.ekoen) ? this.moduleMemory.ekoen : []),
        ...(Array.isArray(this.tickets) ? this.tickets : [])
      ]
      pools.forEach(t => {
        const code = String(t?.ticket_number || t?.ekoen_code || '').toUpperCase().trim()
        if (code.startsWith(prefix)) {
          const n = parseInt(code.slice(prefix.length), 10)
          if (!isNaN(n) && n > maxSeq) maxSeq = n
        }
      })
      return `${prefix}${String(maxSeq + 1).padStart(4, '0')}`
    },

    computeNextEkoenNumber(rawQpOrYear = '', extraPool = []) {
      const qpStr = typeof rawQpOrYear === 'string' ? rawQpOrYear : ''
      return this.computeNextStationTicketNumber(qpStr, extraPool)
    },

    normalizeAndHealTickets(list, mod = this.activeModule) {
      if (!Array.isArray(list) || list.length === 0) return []

      const maxSeqByStation = {}
      const usedCodes = new Set()
      let maxZglSeq = 0
      const curYr = new Date().getFullYear()

      ;[...(this.moduleMemory.ekoen || []), ...(this.moduleMemory.zgloszenia || []), ...list].forEach(t => {
        if (!t) return
        const code = String(t.ticket_number || t.ekoen_code || '').trim()
        if (isSubmissionCode(code)) {
          usedCodes.add(code.toUpperCase())
          const mZgl = code.toUpperCase().match(/^ZGL-(\d{4})-(\d+)$/)
          if (mZgl && parseInt(mZgl[1], 10) === curYr) {
            maxZglSeq = Math.max(maxZglSeq, parseInt(mZgl[2], 10) || 0)
          }
          return
        }
        const parsed = parseStationTicketCode(code)
        if (parsed) {
          maxSeqByStation[parsed.baseQp] = Math.max(maxSeqByStation[parsed.baseQp] || 0, parsed.seq)
          usedCodes.add(code.toUpperCase())
        }
      })

      return list.map((orig, idx) => {
        const t = { ...orig }
        const yr = extractTicketYear(t.created_at)
        const isSubRow = isTicketInVerification(t)
        const isEkoRow =
          isSubRow ||
          mod === 'ekoen' ||
          mod === 'zgloszenia' ||
          Boolean(t.ekoen_code) ||
          isEkoCodeString(t.ticket_number) ||
          (!hasValidIdentifier(t.ticket_code) && Boolean(t.station_id || t.subject))

        if (!hasValidIdentifier(t.id)) {
          t.id = isEkoRow
            ? generateTicketUuid()
            : (hasValidIdentifier(t.ticket_code) ? String(t.ticket_code).trim() : `AC-${yr}-${String(idx + 1).padStart(3, '0')}`)
        }

        if (isSubRow) {
          const rawNum = String(t.ticket_number || t.ekoen_code || '').trim()
          if (isSubmissionCode(rawNum)) {
            t.ticket_number = rawNum.toUpperCase()
            t.ekoen_code = rawNum.toUpperCase()
          } else {
            maxZglSeq++
            const assignedZgl = `ZGL-${yr}-${String(maxZglSeq).padStart(4, '0')}`
            t.ticket_number = assignedZgl
            t.ekoen_code = assignedZgl
          }
          t.submission_meta = parseSubmissionMeta(t)
        } else if (isEkoRow) {
          const rawNum = String(t.ticket_number || t.ekoen_code || '').trim()
          const parsedCur = parseStationTicketCode(rawNum)
          if (!parsedCur) {
            const baseQp = normalizeStationBaseQp(t.qp_id || t.station_id)
            let nextSeq = (maxSeqByStation[baseQp] || 0) + 1
            while (usedCodes.has(formatStationTicketCode(baseQp, nextSeq).toUpperCase())) {
              nextSeq++
            }
            maxSeqByStation[baseQp] = nextSeq
            const assigned = formatStationTicketCode(baseQp, nextSeq)
            usedCodes.add(assigned.toUpperCase())
            t.ticket_number = assigned
            t.ekoen_code = assigned
          } else {
            usedCodes.add(rawNum.toUpperCase())
            t.ticket_number = rawNum.toUpperCase()
            t.ekoen_code = rawNum.toUpperCase()
          }
          if (t.submission_meta_json) t.submission_meta = parseSubmissionMeta(t)
        } else if (!hasValidIdentifier(t.ticket_code)) {
          t.ticket_code = !isUuidFormat(t.id) ? String(t.id).trim() : `AC-${yr}-${String(idx + 1).padStart(3, '0')}`
        }

        if (isEkoRow) {
          const metaObj = parseSubmissionMeta(t)
          const resolvedClient = String(t.client_name || t.client || metaObj?.company_name || t.contact_name || '').trim()
          const rawContact = String(t.contact_person || metaObj?.contact_person || t.contact_name || '').trim()
          t.client_name = resolvedClient
          t.client = resolvedClient
          t.contact_person = rawContact && rawContact.toLowerCase() !== resolvedClient.toLowerCase() ? rawContact : ''
          if (!t.address && t.street) t.address = t.street
          if (!t.postcode && t.zip) t.postcode = t.zip
          if (!t.product && t.manufacturer) t.product = t.manufacturer
          if (!t.title && t.subject) t.title = t.subject
          if (!t.category && t.priority) t.category = t.priority
        }

        return t
      })
    },

    hydrateModuleFromCache(mod) {
      if (Array.isArray(this.moduleMemory[mod]) && this.moduleMemory[mod].length > 0) {
        this.tickets = this.moduleMemory[mod]
        return true
      }
      try {
        if (!this.stations.length || !this.techList.length || !this.partsCatalog.length) {
          const sharedRaw = localStorage.getItem('CACHE_TICKETS_SHARED_REFS')
          if (sharedRaw) {
            const shared = JSON.parse(sharedRaw)
            if (shared?.techList?.length && !this.techList.length) this.techList = shared.techList
            if (shared?.stations?.length && !this.stations.length) this.stations = shared.stations
            if (shared?.partsCatalog?.length && !this.partsCatalog.length) this.partsCatalog = shared.partsCatalog
          }
        }

        const raw = localStorage.getItem(`CACHE_TICKETS_${mod}`)
        if (raw) {
          const parsed = JSON.parse(raw)
          const rawTickets = Array.isArray(parsed) ? parsed : parsed?.tickets
          if (Array.isArray(rawTickets) && rawTickets.length > 0) {
            const normalized = this.normalizeAndHealTickets(rawTickets, mod, false)
            this.tickets = normalized
            this.moduleMemory[mod] = normalized
            if (parsed?.techList?.length && !this.techList.length) this.techList = parsed.techList
            if (parsed?.stations?.length && !this.stations.length) this.stations = parsed.stations
            if (parsed?.partsCatalog?.length && !this.partsCatalog.length) this.partsCatalog = parsed.partsCatalog
            this.setupTechTabs()
            return true
          }
        }
      } catch (_) {}
      return false
    },

    persistModuleCache(mod, ticketsArr) {
      this.moduleMemory[mod] = ticketsArr
      try {
        localStorage.setItem(`CACHE_TICKETS_${mod}`, JSON.stringify({
          tickets: ticketsArr
        }))
        if (this.techList?.length || this.stations?.length || this.partsCatalog?.length) {
          localStorage.setItem('CACHE_TICKETS_SHARED_REFS', JSON.stringify({
            techList: this.techList,
            stations: this.stations,
            partsCatalog: this.partsCatalog
          }))
        }
      } catch (_) {}
    },

    scheduleSilentReconcile(delayMs = 1500) {
      if (!isGasAvailable()) return
      clearTimeout(reconcileTimer)
      reconcileTimer = setTimeout(() => {
        if (activeWriteCount === 0 && !isChannelBusy('tickets')) {
          this.fetchTicketsData(true)
        }
      }, delayMs)
    },

    async fetchTicketsData(silent = false) {
      this.loadTabsConfiguration()
      const requestedModule = this.activeModule
      if (requestedModule === 'gt') {
        this.hydrateModuleFromCache('ekoen')
        this.isLoading = false
        return
      }

      // Natychmiastowe wczytanie z RAM lub Cache (0 ms bez blokowania interfejsu)
      const hydrated = this.hydrateModuleFromCache(requestedModule)
      this.isLoading = !hydrated && !silent

      if (!isGasAvailable()) {
        this.isLoading = false
        return
      }

      // Nie nadpisujemy świeżych zmian lokalnych, gdy w tle trwa zapis w kolejce FIFO
      if (silent && (activeWriteCount > 0 || isChannelBusy('tickets'))) {
        this.isLoading = false
        return
      }

      if (inflightFetchByModule.has(requestedModule)) {
        return inflightFetchByModule.get(requestedModule)
      }

      const fetchStartVer = writeVersion

      const promise = (async () => {
        try {
          let parsedTickets = []

          if (requestedModule === 'axon') {
            const res = await runGasCall('getAxonDataForFrontend')
            if (res?.stations) this.stations = res.stations
            if (res?.techs) this.techList = res.techs
            if (res?.parts) this.partsCatalog = res.parts
            parsedTickets = Array.isArray(res) ? res : (res?.tickets || [])
          } else if (requestedModule === 'ekoen' || requestedModule === 'zgloszenia') {
            const res = await runGasCall('getTicketsData')
            if (res?.dictionaries) setSystemDictionaries(res.dictionaries)
            if (res?.stations) this.stations = res.stations
            if (res?.techs) this.techList = res.techs
            if (res?.parts) this.partsCatalog = res.parts
            parsedTickets = Array.isArray(res) ? res : (res?.tickets || [])
          } else if (requestedModule === 'historia') {
            const [axonRes, ekoRes] = await Promise.all([
              runGasCall('getTicketsFromSheet'),
              runGasCall('getTicketsData')
            ])
            if (ekoRes?.dictionaries) setSystemDictionaries(ekoRes.dictionaries)
            if (ekoRes?.parts) this.partsCatalog = ekoRes.parts
            if (ekoRes?.techs) this.techList = ekoRes.techs
            if (ekoRes?.stations) this.stations = ekoRes.stations
            const axonList = Array.isArray(axonRes) ? axonRes : []
            const ekoList = Array.isArray(ekoRes) ? ekoRes : (ekoRes?.tickets || [])
            parsedTickets = [...axonList, ...ekoList]
          }

          // Ochrona przed nadpisaniem lokalnej edycji 0 ms wykonanej podczas lotu zapytania
          if (activeWriteCount > 0 || isChannelBusy('tickets') || writeVersion !== fetchStartVer) {
            return
          }

          this.setupTechTabs()
          const normalized = this.normalizeAndHealTickets(parsedTickets.filter(Boolean), requestedModule, false)
          const processed = this.processPingPongStatuses(normalized)
          const enriched = this.applySessionLinks(this.applyCachedOffers(this.applyCachedAttentions(processed)))

          this.persistModuleCache(requestedModule, enriched)
          if (requestedModule === 'ekoen') this.persistModuleCache('zgloszenia', enriched)
          else if (requestedModule === 'zgloszenia') this.persistModuleCache('ekoen', enriched)
          if (this.activeModule === requestedModule) {
            this.tickets = enriched
          }
        } catch (err) {
          console.error(`[useTicketsStore] Błąd pobierania (${requestedModule}):`, err)
        } finally {
          inflightFetchByModule.delete(requestedModule)
          if (this.activeModule === requestedModule) {
            this.isLoading = false
          }
        }
      })()

      inflightFetchByModule.set(requestedModule, promise)
      return promise
    },

    async ensureAllTicketPoolsLoaded() {
      ;['axon', 'ekoen', 'historia'].forEach((mod) => {
        if (!Array.isArray(this.moduleMemory[mod])) {
          try {
            const raw = localStorage.getItem(`CACHE_TICKETS_${mod}`)
            if (raw) {
              const parsed = JSON.parse(raw)
              const arr = Array.isArray(parsed) ? parsed : parsed?.tickets
              if (Array.isArray(arr) && arr.length > 0) {
                this.moduleMemory[mod] = this.normalizeAndHealTickets(arr, mod)
              }
            }
          } catch (_) {}
        }
      })

      if (!isGasAvailable()) return

      try {
        const tasks = []
        if (!Array.isArray(this.moduleMemory.axon) || this.moduleMemory.axon.length === 0) {
          tasks.push(
            runGasCall('getAxonDataForFrontend')
              .then((res) => {
                const list = Array.isArray(res) ? res : (res?.tickets || [])
                const norm = this.applySessionLinks(this.applyCachedOffers(this.applyCachedAttentions(this.processPingPongStatuses(this.normalizeAndHealTickets(list.filter(Boolean), 'axon')))))
                this.persistModuleCache('axon', norm)
              })
              .catch(() => {})
          )
        }
        if (!Array.isArray(this.moduleMemory.ekoen) || this.moduleMemory.ekoen.length === 0) {
          tasks.push(
            runGasCall('getTicketsData')
              .then((res) => {
                const list = Array.isArray(res) ? res : (res?.tickets || [])
                const norm = this.applySessionLinks(this.applyCachedOffers(this.applyCachedAttentions(this.normalizeAndHealTickets(list.filter(Boolean), 'ekoen'))))
                this.persistModuleCache('ekoen', norm)
              })
              .catch(() => {})
          )
        }
        if (!Array.isArray(this.moduleMemory.historia) || this.moduleMemory.historia.length === 0) {
          tasks.push(
            Promise.all([
              runGasCall('getTicketsFromSheet').catch(() => []),
              runGasCall('getTicketsData').catch(() => [])
            ])
              .then(([axRes, ekRes]) => {
                const axList = Array.isArray(axRes) ? axRes : []
                const ekList = Array.isArray(ekRes) ? ekRes : (ekRes?.tickets || [])
                const norm = this.normalizeAndHealTickets([...axList, ...ekList].filter(Boolean), 'historia')
                this.persistModuleCache('historia', norm)
              })
              .catch(() => {})
          )
        }
        if (tasks.length > 0) await Promise.all(tasks)
      } catch (_) {}
    },

    findTicketIndexByKey(list, rawKey) {
      const k = String(rawKey || '').replace(/^#/, '').trim().toLowerCase()
      if (!k || !Array.isArray(list)) return -1
      return list.findIndex(t =>
        [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
          .filter(Boolean)
          .some(v => String(v).replace(/^#/, '').trim().toLowerCase() === k)
      )
    },

    saveTicketToBase(ticket) {
      if (!ticket) return

      const prevTicketsSnapshot = [...this.tickets]
      writeVersion++
      const explicitSource = String(ticket.__sourceType || '').toUpperCase()
      const actionMode = String(ticket.__actionMode || '').toUpperCase()
      const isEditOrReopen = actionMode === 'EDIT' || actionMode === 'REOPEN'

      const codeCandidate = String(ticket.ticket_number || ticket.ekoen_code || '').trim()
      const isEkoenTicket = explicitSource === 'AXON' || ticket.module === 'axon'
        ? false
        : (
            explicitSource === 'EKOEN' ||
            ticket.module === 'ekoen' ||
            isEkoCodeString(codeCandidate) ||
            Boolean(ticket.ekoen_code) ||
            (!hasValidIdentifier(ticket.ticket_code) &&
              (this.activeModule === 'ekoen' || Boolean(ticket.station_id || ticket.subject || !hasValidIdentifier(ticket.id))))
          )

      const targetModuleKey = isEkoenTicket ? 'ekoen' : 'axon'
      const lookupKey = ticket.id || ticket.ticket_code || ticket.ticket_number || ticket.ekoen_code || ''
      const existingIdx = lookupKey ? this.findTicketIndexByKey(this.tickets, lookupKey) : -1
      const nowIso = ticket.created_at || new Date().toISOString()

      const rawAttachments = Array.isArray(ticket.attachments) ? ticket.attachments : []
      const cleanInput = { ...ticket }
      delete cleanInput.__sourceType
      delete cleanInput.__actionMode
      delete cleanInput.__displayCode
      delete cleanInput.__handledGt
      delete cleanInput.attachments

      let optimisticRecord = { ...cleanInput }

      // 1. Natychmiastowa aktualizacja UI (0 ms) bez nadpisywania istniejących numerów
      if (existingIdx > -1) {
        const prev = this.tickets[existingIdx]
        const merged = { ...prev, ...cleanInput }
        if (!hasValidIdentifier(merged.id)) {
          merged.id = generateTicketUuid()
        }
        if (isEkoenTicket) {
          const curNum = String(merged.ticket_number || merged.ekoen_code || '').trim()
          if (!curNum && !isEditOrReopen) {
            const fixedCode = this.computeNextStationTicketNumber(merged.qp_id || merged.station_id)
            merged.ticket_number = fixedCode
            merged.ekoen_code = fixedCode
          } else if (curNum) {
            merged.ticket_number = merged.ticket_number || curNum
            merged.ekoen_code = merged.ekoen_code || curNum
          }
        }
        optimisticRecord = merged
        this.tickets.splice(existingIdx, 1, optimisticRecord)
      } else {
        const stableId = hasValidIdentifier(cleanInput.id) && !String(cleanInput.id).startsWith('TMP_TK_')
          ? String(cleanInput.id).trim()
          : generateTicketUuid()

          const isPendingSub = isTicketInVerification(cleanInput)
          let nextEkoNum = ''
          if (isEkoenTicket) {
            const incomingNum = String(cleanInput.ticket_number || cleanInput.ekoen_code || '').trim()
            if (isPendingSub) {
              nextEkoNum = isSubmissionCode(incomingNum) ? incomingNum.toUpperCase() : this.computeNextSubmissionNumber()
            } else if (incomingNum && (isEditOrReopen || parseStationTicketCode(incomingNum) || isEkoCodeString(incomingNum))) {
              nextEkoNum = incomingNum
            } else {
              nextEkoNum = this.computeNextStationTicketNumber(cleanInput.qp_id || cleanInput.station_id)
            }
          }

          const resolvedClientVal = String(cleanInput.client_name ?? cleanInput.client ?? '').trim()
          optimisticRecord = {
            ...cleanInput,
            id: stableId,
            client_name: resolvedClientVal,
            client: resolvedClientVal,
            ticket_code: !isEkoenTicket ? (cleanInput.ticket_code || stableId) : (cleanInput.ticket_code || ''),
            ticket_number: isEkoenTicket ? nextEkoNum : (cleanInput.ticket_number || ''),
            ekoen_code: isEkoenTicket ? nextEkoNum : (cleanInput.ekoen_code || ''),
            subject: cleanInput.subject || cleanInput.title || '',
            title: cleanInput.title || cleanInput.subject || '',
            created_at: nowIso
          }

        if (this.activeModule === targetModuleKey || this.activeModule === 'zgloszenia' || this.activeModule === 'historia') {
          this.tickets.unshift(optimisticRecord)
        }
      }

      const upsertInPool = (modName) => {
        if (!Array.isArray(this.moduleMemory[modName])) return
        const pIdx = this.findTicketIndexByKey(this.moduleMemory[modName], lookupKey || optimisticRecord.id)
        const nextArr = [...this.moduleMemory[modName]]
        if (pIdx > -1) nextArr.splice(pIdx, 1, { ...nextArr[pIdx], ...optimisticRecord })
        else nextArr.unshift(optimisticRecord)
        this.persistModuleCache(modName, nextArr)
      }

      this.persistModuleCache(this.activeModule, this.tickets)
      if (isEkoenTicket) {
        if (this.activeModule !== 'ekoen') upsertInPool('ekoen')
        if (this.activeModule !== 'zgloszenia') upsertInPool('zgloszenia')
      } else if (this.activeModule !== 'axon') {
        upsertInPool('axon')
      }
      if (Array.isArray(this.moduleMemory.historia) && this.activeModule !== 'historia') {
        const hIdx = this.findTicketIndexByKey(this.moduleMemory.historia, lookupKey || optimisticRecord.id)
        if (hIdx > -1) {
          const nextHist = [...this.moduleMemory.historia]
          nextHist.splice(hIdx, 1, { ...nextHist[hIdx], ...optimisticRecord })
          this.persistModuleCache('historia', nextHist)
        }
      }

      // Synchronizacja ze stacją na Mapie oraz Harmonogramem wyłącznie dla zaakceptowanych zleceń!
      if (!isTicketInVerification(optimisticRecord)) try {
        const scheduleStore = useScheduleStore()
        if (Array.isArray(scheduleStore.tickets)) {
          const sIdx = this.findTicketIndexByKey(scheduleStore.tickets, lookupKey || optimisticRecord.id)
          if (sIdx > -1) scheduleStore.tickets[sIdx] = { ...scheduleStore.tickets[sIdx], ...optimisticRecord }
          else scheduleStore.tickets.unshift(optimisticRecord)
        }

        const mapStore = useMapStore()
        const qp = String(optimisticRecord.qp_id || optimisticRecord.station_id || '').toUpperCase().trim()
        if (qp && Array.isArray(mapStore.stations)) {
          const stHit = mapStore.stations.find(s => String(s.public_id || '').toUpperCase().startsWith(qp))
          if (stHit && (!stHit.active_ticket_id || actionMode === 'REOPEN')) {
            stHit.active_ticket_id = optimisticRecord.ekoen_code || optimisticRecord.ticket_code || optimisticRecord.id
            stHit.ticket_status = optimisticRecord.ticket_status || 'Nowe'
          }
        }
      } catch (_) {}

      if (!isGasAvailable()) return

      // 2. Zapis w kolejce FIFO w tle
      const payloadForGas = JSON.parse(JSON.stringify(optimisticRecord))
      if (rawAttachments.length > 0) {
        payloadForGas.attachments = rawAttachments
      }
      if (payloadForGas.from_diagnose && !payloadForGas.diagnose_op_id) {
        payloadForGas.diagnose_op_id = `DIAG_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
      }
      healedTicketIdsInSession.add(payloadForGas.id)

      const caseKeys = [
        optimisticRecord.id,
        optimisticRecord.ticket_code,
        optimisticRecord.ticket_number,
        optimisticRecord.ekoen_code
      ].filter(Boolean)

      if (rawAttachments.length > 0) {
        rawAttachments.forEach((att, aIdx) => {
          const dUrl = att.data?.startsWith('data:')
            ? att.data
            : (att.data ? `data:${att.mimeType || 'application/octet-stream'};base64,${att.data}` : '')
          registerCaseFileInstant({
            keys: caseKeys,
            fileObj: {
              id: `opt_tk_att_${Date.now()}_${aIdx}`,
              name: `[DIAGNOZA] ${att.name || 'Zalacznik'}`,
              rawName: att.name || 'Zalacznik',
              mimeType: att.mimeType || 'application/octet-stream',
              categoryTag: '[DIAGNOZA]',
              url: dUrl,
              previewUrl: dUrl,
              thumbnailUrl: String(att.mimeType || '').startsWith('image/') ? dUrl : '',
              isOptimistic: true
            }
          })
        })
      }

      const patchAttachmentsUrlEverywhere = (folderUrl) => {
        if (!folderUrl) return
        registerKnownCaseFolderUrl(caseKeys, folderUrl)
        ;[this.tickets, this.moduleMemory.ekoen, this.moduleMemory.zgloszenia, this.moduleMemory.axon].forEach(arr => {
          if (!Array.isArray(arr)) return
          const hIdx = this.findTicketIndexByKey(arr, payloadForGas.id)
          if (hIdx > -1) arr[hIdx].attachments_url = folderUrl
        })
        this.persistModuleCache(this.activeModule, this.tickets)
      }

      activeWriteCount++
      enqueueSyncTask('tickets', async () => {
        const res = await runGasCall(isEkoenTicket ? 'createEkoenTicketInBase' : 'saveAxonTicketToBase', payloadForGas)
        if (isEkoenTicket && !isEditOrReopen && res && typeof res === 'object' && res.ticket_number) {
          caseKeys.push(res.ticket_number)
          const patchCode = (arr) => {
            if (!Array.isArray(arr)) return
            const hIdx = this.findTicketIndexByKey(arr, payloadForGas.id)
            if (hIdx > -1 && arr[hIdx].ticket_number !== res.ticket_number) {
              arr[hIdx].ticket_number = res.ticket_number
              arr[hIdx].ekoen_code = res.ticket_number
            }
          }
          patchCode(this.tickets)
          patchCode(this.moduleMemory.ekoen)
          patchCode(this.moduleMemory.zgloszenia)
          this.persistModuleCache(this.activeModule, this.tickets)
        }

        if (res?.attachments_url || res?.folderUrl) {
          patchAttachmentsUrlEverywhere(res.attachments_url || res.folderUrl)
        }

        // Dla zlecenia Axon z nowo dodanymi załącznikami wgraj je do wspólnego folderu Teczki Sprawy
        if (!isEkoenTicket && rawAttachments.length > 0 && google.script?.run?.uploadFileToCaseFolder) {
          const shortQp = normalizeStationBaseQp(optimisticRecord.qp_id || optimisticRecord.station_id)
          let currentFolderUrl = optimisticRecord.attachments_url || ''
          for (const att of rawAttachments) {
            const upRes = await runGasCall('uploadFileToCaseFolder', {
              ticketId: optimisticRecord.ticket_code || optimisticRecord.id,
              internalId: optimisticRecord.id,
              qpId: shortQp === 'BEZ-QP' ? '' : shortQp,
              attachmentsUrl: currentFolderUrl,
              module: 'axon',
              categoryTag: '[DIAGNOZA]',
              fileName: att.name,
              mimeType: att.mimeType || 'application/octet-stream',
              base64Data: att.data?.startsWith('data:') ? att.data : `data:${att.mimeType || 'application/octet-stream'};base64,${att.data}`
            }).catch(() => null)
            if (upRes?.folderUrl) {
              currentFolderUrl = upRes.folderUrl
              patchAttachmentsUrlEverywhere(currentFolderUrl)
            }
            if (upRes?.file || upRes?.fileUrl) {
              registerCaseFileInstant({
                keys: caseKeys,
                folderUrl: currentFolderUrl,
                fileObj: {
                  ...(upRes.file || {}),
                  id: upRes.file?.id || upRes.fileId || `drv_${Date.now()}`,
                  name: upRes.file?.name || `[DIAGNOZA] ${att.name}`,
                  rawName: att.name,
                  url: upRes.file?.url || upRes.fileUrl || '',
                  isOptimistic: false
                }
              })
            }
          }
        }
        return res
      }, {
        onRollback: () => {
          writeVersion++
          this.tickets = prevTicketsSnapshot
          this.persistModuleCache(this.activeModule, this.tickets)
        }
      }).finally(() => {
        activeWriteCount = Math.max(0, activeWriteCount - 1)
        this.scheduleSilentReconcile()
      })
    },

    deleteTicketFromBase(id) {
      const idx = this.findTicketIndexByKey(this.tickets, id)
      const backup = idx > -1 ? { ...this.tickets[idx] } : null
      writeVersion++
      if (idx > -1) this.tickets.splice(idx, 1)
      this.persistModuleCache(this.activeModule, this.tickets)

      ;['ekoen', 'zgloszenia'].forEach(mod => {
        if (mod !== this.activeModule && Array.isArray(this.moduleMemory[mod])) {
          const mIdx = this.findTicketIndexByKey(this.moduleMemory[mod], id)
          if (mIdx > -1) {
            const copy = [...this.moduleMemory[mod]]
            copy.splice(mIdx, 1)
            this.persistModuleCache(mod, copy)
          }
        }
      })

      try {
        const scheduleStore = useScheduleStore()
        if (Array.isArray(scheduleStore.tickets)) {
          scheduleStore.tickets = scheduleStore.tickets.filter(t => String(t.id) !== String(id))
        }
      } catch (_) {}

      const isEkoRecord = this.activeModule === 'ekoen' || this.activeModule === 'zgloszenia' || Boolean(backup?.ekoen_code || backup?.ticket_number)
      if (isEkoRecord && isGasAvailable()) {
        activeWriteCount++
        enqueueSyncTask('tickets', () => runGasCall('deleteEkoenTicketFromBase', id), {
          onRollback: () => {
            writeVersion++
            if (backup) {
              this.tickets.splice(Math.min(idx, this.tickets.length), 0, backup)
              this.persistModuleCache(this.activeModule, this.tickets)
            }
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
          this.scheduleSilentReconcile()
        })
      }
    },

    applyCachedAttentions(list) {
      try {
        const cache = JSON.parse(localStorage.getItem('EKOEN_TICKETS_ATTENTION') || '{}')
        list.forEach(t => {
          const key = String(t.id || t.ticket_code || t.ticket_number || '').trim()
          if (key && t.attention_status === undefined && cache[key]) {
            t.attention_status = cache[key].attention_status
            t.attention_note = cache[key].attention_note
            t.attention_by = cache[key].attention_by
          }
        })
      } catch (_) {}
      return list
    },

    updateTicketAttention(payload) {
      const key = String(payload?.ticketId || '').trim()
      if (!key) return

      const idx = this.findTicketIndexByKey(this.tickets, key)
      const prev = idx > -1 ? { ...this.tickets[idx] } : null
      writeVersion++

      if (idx > -1) {
        this.tickets[idx].attention_status = payload.attention_status
        this.tickets[idx].attention_note = payload.attention_note
        this.tickets[idx].attention_by = payload.attention_by
        this.persistModuleCache(this.activeModule, this.tickets)
      }

      try {
        const cache = JSON.parse(localStorage.getItem('EKOEN_TICKETS_ATTENTION') || '{}')
        if (!payload.attention_status) delete cache[key]
        else {
          cache[key] = {
            attention_status: payload.attention_status,
            attention_note: payload.attention_note,
            attention_by: payload.attention_by
          }
        }
        localStorage.setItem('EKOEN_TICKETS_ATTENTION', JSON.stringify(cache))
      } catch (_) {}

      if (isGasAvailable()) {
        activeWriteCount++
        enqueueSyncTask('tickets', () =>
          runGasCall('saveTicketAttention', { ...payload, module: this.activeModule }),
        {
          onRollback: () => {
            writeVersion++
            const rIdx = this.findTicketIndexByKey(this.tickets, key)
            if (prev && rIdx > -1) {
              Object.assign(this.tickets[rIdx], prev)
              this.persistModuleCache(this.activeModule, this.tickets)
            }
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
          this.scheduleSilentReconcile()
        })
      }
    },

    applySessionLinks(list) {
      const links = Object.values(this.ekoenAxonLinks || {})
      if (links.length === 0) return list

      list.forEach(t => {
        const tAxonCode = String(t.ticket_code || t.id || '').trim()
        const matchForAxon = links.find(l => l.axon_ticket_id && l.axon_ticket_id === tAxonCode)
        if (matchForAxon && !t.linked_ekoen_id) {
          t.linked_ekoen_id = matchForAxon.ekoenCode
        }
      })
      return list
    },

    applyCachedOffers(list) {
      try {
        const cache = JSON.parse(localStorage.getItem('EKOEN_TICKETS_OFFERS') || '{}')
        list.forEach(t => {
          const key = String(t.id || t.ticket_code || t.ticket_number || '').trim()
          if (key && !t.offer_status && cache[key]) {
            t.offer_status = cache[key].offer_status
            t.offer_number = cache[key].offer_number
            t.offer_note = cache[key].offer_note
            t.offer_by = cache[key].offer_by
          }
        })
      } catch (_) {}
      return list
    },

    updateTicketOffer(payload) {
      const key = String(payload?.ticketId || '').trim()
      if (!key) return

      const idx = this.findTicketIndexByKey(this.tickets, key)
      if (idx > -1) {
        this.tickets[idx].offer_status = payload.offer_status
        this.tickets[idx].offer_number = payload.offer_number
        this.tickets[idx].offer_note = payload.offer_note
        this.tickets[idx].offer_by = payload.offer_by
      }

      try {
        const cache = JSON.parse(localStorage.getItem('EKOEN_TICKETS_OFFERS') || '{}')
        if (!payload.offer_status) delete cache[key]
        else {
          cache[key] = {
            offer_status: payload.offer_status,
            offer_number: payload.offer_number,
            offer_note: payload.offer_note,
            offer_by: payload.offer_by
          }
        }
        localStorage.setItem('EKOEN_TICKETS_OFFERS', JSON.stringify(cache))
      } catch (_) {}
    },

    updateTicketTechnician(payload) {
      const key = String(payload?.ticketId || '').trim()
      if (!key) return

      const idx = this.findTicketIndexByKey(this.tickets, key)
      const prevTech = idx > -1 ? this.tickets[idx].technician_id : ''
      writeVersion++

      if (idx > -1) {
        this.tickets[idx].technician_id = payload.technician_id
        this.persistModuleCache(this.activeModule, this.tickets)
      }

      try {
        const scheduleStore = useScheduleStore()
        if (Array.isArray(scheduleStore.tickets)) {
          const sIdx = this.findTicketIndexByKey(scheduleStore.tickets, key)
          if (sIdx > -1) {
            scheduleStore.tickets[sIdx].technician_id = payload.technician_id || ''
            scheduleStore.tickets[sIdx].techName = payload.technician_id || 'BRAK PRZYPISANIA'
          }
        }
      } catch (_) {}

      if (isGasAvailable()) {
        activeWriteCount++
        enqueueSyncTask('tickets', () =>
          runGasCall('saveTicketTechnician', {
            ticketId: key,
            technician_id: payload.technician_id || '',
            module: payload.module || this.activeModule
          }),
        {
          onRollback: () => {
            writeVersion++
            const rIdx = this.findTicketIndexByKey(this.tickets, key)
            if (rIdx > -1) {
              this.tickets[rIdx].technician_id = prevTech
              this.persistModuleCache(this.activeModule, this.tickets)
            }
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
          this.scheduleSilentReconcile()
        })
      }
    },

    updateEkoenAxonTransfer(payload) {
      const key = String(payload?.ticketId || '').trim()
      if (!key) return

      const idx = this.findTicketIndexByKey(this.tickets, key)
      const prevFwd = idx > -1 ? this.tickets[idx].forwarded_to_axon : ''
      const prevAxId = idx > -1 ? this.tickets[idx].axon_ticket_id : ''
      writeVersion++

      if (idx > -1) {
        this.tickets[idx].forwarded_to_axon = payload.forwarded_to_axon
        this.tickets[idx].axon_ticket_id = payload.axon_ticket_id
        this.persistModuleCache(this.activeModule, this.tickets)
      }

      if (payload.axon_ticket_id) {
        const cleanEkoCode = upgradeLegacyEeTokens(payload.ekoenCode)
        this.ekoenAxonLinks[key] = {
          ekoenCode: cleanEkoCode,
          axon_ticket_id: String(payload.axon_ticket_id).trim()
        }
        if (Array.isArray(this.moduleMemory.axon)) {
          const axHit = this.moduleMemory.axon.find(
            a => String(a.ticket_code || a.id) === String(payload.axon_ticket_id).trim()
          )
          if (axHit) axHit.linked_ekoen_id = cleanEkoCode
        }
      } else {
        delete this.ekoenAxonLinks[key]
      }

      if (isGasAvailable()) {
        activeWriteCount++
        enqueueSyncTask('tickets', () => runGasCall('saveEkoenAxonTransfer', payload), {
          onRollback: () => {
            writeVersion++
            const rIdx = this.findTicketIndexByKey(this.tickets, key)
            if (rIdx > -1) {
              this.tickets[rIdx].forwarded_to_axon = prevFwd
              this.tickets[rIdx].axon_ticket_id = prevAxId
              this.persistModuleCache(this.activeModule, this.tickets)
            }
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
          this.scheduleSilentReconcile()
        })
      }
    },

    requestTicketJump(jumpPayload) {
      if (!jumpPayload) return
      const cleanCode = String(jumpPayload.ticketCode || '').replace(/^#/, '').trim()
      const cleanQp = String(jumpPayload.qp || '').trim().toUpperCase()
      const searchStr = cleanCode ? `#${cleanCode}` : cleanQp
      if (!searchStr) return

      const targetModule = jumpPayload.targetModule || 'axon'
      this.activeModule = targetModule
      this.activeTabs = ['ALL']
      this.searchQueriesMain = [{ id: 'tq_jmp_' + Date.now(), logic: 'AND', text: searchStr }]

      try {
        const existing = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
        localStorage.setItem('EKOEN_TICKETS_UI', JSON.stringify({
          ...existing,
          active_module: targetModule,
          active_tabs: ['ALL']
        }))
      } catch (_) {}

      const jumpMeta = {
        ticketCode: cleanCode,
        qp: cleanQp,
        searchStr,
        targetModule,
        fromView: jumpPayload.fromView || '',
        returnOfferId: jumpPayload.returnOfferId || '',
        returnOfferLabel: jumpPayload.returnOfferLabel || '',
        returnScheduleDate: jumpPayload.returnScheduleDate || '',
        returnScheduleView: jumpPayload.returnScheduleView || '',
        returnScheduleLabel: jumpPayload.returnScheduleLabel || '',
        ts: Date.now()
      }
      this.pendingTicketJump = jumpMeta
      this.activeJumpBanner = jumpMeta
    },

    clearJumpBanner() {
      this.activeJumpBanner = null
      this.searchQueriesMain = [{ id: 'tq_m_' + Date.now(), logic: 'AND', text: '' }]
    },

    async reviewSubmission({ ticketId, action, targetDepartment = '', note = '', overrides = {} }) {
      const auth = useAuthStore()
      const idx = this.findTicketIndexByKey(this.tickets, ticketId)
      const prevCopy = idx > -1 ? JSON.parse(JSON.stringify(this.tickets[idx])) : null
      const nowIso = new Date().toISOString()
      const nowStamp = nowIso.slice(0, 16).replace('T', ' ')
      const actor = auth.user?.email || 'Koordynator EKOEN'

      let assignedOrderCode = ''

      if (idx > -1) {
        const cur = { ...this.tickets[idx] }
        const meta = { ...parseSubmissionMeta(cur) }
        meta.history = Array.isArray(meta.history) ? [...meta.history] : []

        if (action === 'DISPATCH_DEPT') {
          const cleanDept = String(targetDepartment || 'SERWIS').toUpperCase()
          meta.target_department = cleanDept
          meta.dispatched_by = actor
          meta.dispatched_at = nowStamp
          meta.history.push({
            at: nowStamp,
            type: 'DISPATCHED',
            actor,
            text: `Koordynator przekazał zgłoszenie do działu: ${cleanDept}${note ? ' — ' + note : ''}`
          })

          if (overrides.client_name !== undefined || overrides.client !== undefined) {
            meta.company_name = overrides.client_name ?? overrides.client
          }
          Object.assign(cur, overrides, {
            ...(overrides.qp_id !== undefined ? { qp_id: overrides.qp_id, station_id: overrides.qp_id } : {}),
            ...(overrides.title !== undefined ? { title: overrides.title, subject: overrides.title } : {}),
            ...(overrides.client_name !== undefined || overrides.client !== undefined
              ? { client_name: overrides.client_name ?? overrides.client, client: overrides.client_name ?? overrides.client }
              : {}),
            target_department: cleanDept,
            status: 'DO_WERYFIKACJI',
            ticket_status: 'Do weryfikacji',
            verification_status: 'PENDING',
            verification_note: note,
            verified_by: actor,
            verified_at: nowIso,
            submission_meta: meta,
            submission_meta_json: JSON.stringify(meta)
          })
        } else if (action === 'REQUEST_HOTLINE_INFO') {
          meta.history.push({ at: nowStamp, type: 'HOTLINE_INFO_REQ', actor, text: `Zwrot do Call Center: ${note}` })
          Object.assign(cur, {
            target_department: 'INFOLINIA',
            status: 'DO_UZUPELNIENIA_CC',
            ticket_status: 'Do uzupełnienia (CC)',
            verification_status: 'HOTLINE_INFO_REQ',
            verification_note: note,
            verified_by: actor,
            verified_at: nowIso,
            submission_meta: meta,
            submission_meta_json: JSON.stringify(meta)
          })
        } else if (action === 'APPROVE') {
          const finalQp = overrides.qp_id !== undefined ? overrides.qp_id : (cur.qp_id || cur.station_id || '')
          assignedOrderCode = this.computeNextStationTicketNumber(finalQp)
          if (!meta.original_zgl_number) meta.original_zgl_number = cur.ticket_number || cur.ekoen_code || ''
          meta.history.push({
            at: nowStamp,
            type: 'APPROVED',
            actor,
            text: `Zaakceptowano zgłoszenie → Zlecenie #${assignedOrderCode}${note ? ' — ' + note : ''}`
          })

          const nextTech = overrides.technician_id !== undefined ? overrides.technician_id : (cur.technician_id || '')
          const finalClient = overrides.client_name !== undefined
            ? overrides.client_name
            : (overrides.client !== undefined ? overrides.client : (cur.client_name || cur.client || meta.company_name || ''))
          if (finalClient) meta.company_name = finalClient
          Object.assign(cur, overrides, {
            qp_id: finalQp,
            station_id: finalQp,
            client_name: finalClient,
            client: finalClient,
            technician_id: nextTech,
            ticket_number: assignedOrderCode,
            ekoen_code: assignedOrderCode,
            status: 'NOWE',
            ticket_status: nextTech ? 'Oczekuje na realizację' : 'Nowe',
            closed_at: '',
            verification_status: 'APPROVED',
            verification_note: note,
            verified_by: actor,
            verified_at: nowIso,
            submission_meta: meta,
            submission_meta_json: JSON.stringify(meta)
          })
        } else if (action === 'REQUEST_INFO') {
          meta.history.push({ at: nowStamp, type: 'INFO_REQUESTED', actor, text: note })
          Object.assign(cur, {
            status: 'DO_UZUPELNIENIA',
            ticket_status: 'Do uzupełnienia',
            verification_status: 'INFO_REQUESTED',
            verification_note: note,
            verified_by: actor,
            verified_at: nowIso,
            submission_meta: meta,
            submission_meta_json: JSON.stringify(meta)
          })
        } else if (action === 'REJECT') {
          meta.history.push({ at: nowStamp, type: 'REJECTED', actor, text: note })
          Object.assign(cur, {
            status: 'ODRZUCONE',
            ticket_status: 'Odrzucone',
            closed_at: nowIso,
            verification_status: 'REJECTED',
            verification_note: note,
            verified_by: actor,
            verified_at: nowIso,
            submission_meta: meta,
            submission_meta_json: JSON.stringify(meta)
          })
        }

        writeVersion++
        this.tickets.splice(idx, 1, cur)
        this.persistModuleCache('zgloszenia', this.tickets)
        this.persistModuleCache('ekoen', this.tickets)

        if (action === 'APPROVE') {
          try {
            const scheduleStore = useScheduleStore()
            if (Array.isArray(scheduleStore.tickets)) {
              scheduleStore.tickets.unshift({ ...cur })
            }
          } catch (_) {}
        }
      }

      const optimisticResponse = {
        success: true,
        id: prevCopy?.id || ticketId,
        ticketNumber: assignedOrderCode || prevCopy?.ticket_number || ''
      }

      if (!isGasAvailable()) {
        return optimisticResponse
      }

      activeWriteCount++
      enqueueSyncTask('tickets', async () => {
        const res = await runGasCall('reviewTicketSubmission', {
          ticketId,
          action,
          targetDepartment,
          note,
          overrides
        })
        if (res?.success && res.ticketNumber && action === 'APPROVE') {
          const patchApprovedCode = (arr) => {
            if (!Array.isArray(arr)) return
            const hIdx = this.findTicketIndexByKey(arr, res.id || ticketId)
            if (hIdx > -1) {
              arr[hIdx].ticket_number = res.ticketNumber
              arr[hIdx].ekoen_code = res.ticketNumber
            }
          }
          patchApprovedCode(this.tickets)
          patchApprovedCode(this.moduleMemory.ekoen)
          patchApprovedCode(this.moduleMemory.zgloszenia)
          this.persistModuleCache('zgloszenia', this.tickets)
          this.persistModuleCache('ekoen', this.tickets)
        }
        return res
      }, {
        onRollback: () => {
          writeVersion++
          const rIdx = this.findTicketIndexByKey(this.tickets, prevCopy?.id || ticketId)
          if (prevCopy && rIdx > -1) {
            this.tickets.splice(rIdx, 1, prevCopy)
            this.persistModuleCache('zgloszenia', this.tickets)
            this.persistModuleCache('ekoen', this.tickets)
          }
        }
      }).finally(() => {
        activeWriteCount = Math.max(0, activeWriteCount - 1)
        this.scheduleSilentReconcile()
      })

      return optimisticResponse
    },

    async supplementSubmission(payload) {
      const auth = useAuthStore()
      const idx = this.findTicketIndexByKey(this.tickets, payload?.ticketId || payload?.id)
      const prevCopy = idx > -1 ? JSON.parse(JSON.stringify(this.tickets[idx])) : null
      const nowStamp = new Date().toISOString().slice(0, 16).replace('T', ' ')
      const actor = auth.user?.email || 'Infolinia'

      if (idx > -1) {
        const cur = { ...this.tickets[idx] }
        const prevVs = String(cur.verification_status || '').toUpperCase()
        const backToKoordynator = prevVs === 'HOTLINE_INFO_REQ' || prevVs === 'HOTLINE_TRIAGE'

        const meta = { ...parseSubmissionMeta(cur) }
        meta.history = Array.isArray(meta.history) ? [...meta.history] : []
        meta.supplement_count = (Number(meta.supplement_count) || 0) + 1
        meta.history.push({
          at: nowStamp,
          type: 'SUPPLEMENTED',
          actor,
          text: payload.replyText || 'Uzupełniono dane zgłoszenia'
        })

        let nextDesc = payload.description !== undefined ? payload.description : (cur.description || '')
        if (payload.replyText) {
          nextDesc = [nextDesc, `[UZUPEŁNIENIE ${nowStamp} • ${actor}]:\n${payload.replyText}`].filter(Boolean).join('\n\n')
        }

        if (payload.client_name !== undefined || payload.client !== undefined) {
          meta.company_name = payload.client_name ?? payload.client
        }
        if (payload.contact_name !== undefined) {
          meta.contact_person = payload.contact_name
        }
        const nextClient = (payload.client_name !== undefined || payload.client !== undefined)
          ? (payload.client_name ?? payload.client)
          : (cur.client_name || cur.client || '')
        Object.assign(cur, {
          qp_id: payload.qp !== undefined ? payload.qp : cur.qp_id,
          station_id: payload.qp !== undefined ? payload.qp : cur.station_id,
          city: payload.city !== undefined ? payload.city : cur.city,
          street: payload.street !== undefined ? payload.street : cur.street,
          manufacturer: payload.manufacturer !== undefined ? payload.manufacturer : cur.manufacturer,
          title: payload.title !== undefined ? payload.title : cur.title,
          subject: payload.title !== undefined ? payload.title : cur.subject,
          client_name: nextClient,
          client: nextClient,
          contact_person: payload.contact_name !== undefined ? payload.contact_name : (cur.contact_person || ''),
          contact_name: payload.contact_name !== undefined ? payload.contact_name : cur.contact_name,
          contact_phone: payload.contact_phone !== undefined ? payload.contact_phone : cur.contact_phone,
          contact_email: payload.contact_email !== undefined ? payload.contact_email : cur.contact_email,
          description: nextDesc,
          status: backToKoordynator ? 'WERYFIKACJA_INFOLINIA' : 'DO_WERYFIKACJI',
          ticket_status: backToKoordynator ? 'Uzupełniono — Koordynator' : 'Uzupełniono — do weryfikacji',
          verification_status: backToKoordynator ? 'HOTLINE_TRIAGE' : 'PENDING',
          submission_meta: meta,
          submission_meta_json: JSON.stringify(meta)
        })

        writeVersion++
        this.tickets.splice(idx, 1, cur)
        this.persistModuleCache('zgloszenia', this.tickets)
        this.persistModuleCache('ekoen', this.tickets)
      }

      if (!isGasAvailable()) return { success: true }

      activeWriteCount++
      enqueueSyncTask('tickets', () => runGasCall('supplementTicketSubmission', payload), {
        onRollback: () => {
          writeVersion++
          const rIdx = this.findTicketIndexByKey(this.tickets, prevCopy?.id || payload?.ticketId || payload?.id)
          if (prevCopy && rIdx > -1) {
            this.tickets.splice(rIdx, 1, prevCopy)
            this.persistModuleCache('zgloszenia', this.tickets)
            this.persistModuleCache('ekoen', this.tickets)
          }
        }
      }).finally(() => {
        activeWriteCount = Math.max(0, activeWriteCount - 1)
        this.scheduleSilentReconcile()
      })

      return { success: true }
    }
  }
})