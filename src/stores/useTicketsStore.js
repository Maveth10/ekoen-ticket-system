import { defineStore } from 'pinia'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useScheduleStore } from './useScheduleStore'
import { useMapStore } from './useMapStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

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
    google.script.run
      .withSuccessHandler(res => resolve(typeof res === 'string' ? JSON.parse(res) : res))
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

let activeWriteCount = 0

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
    moduleMemory: { axon: null, ekoen: null, historia: null }
  }),

  actions: {
    hasElevatedOfficeRole() {
      try {
        const auth = useAuthStore()
        if (!auth.userRole) return true
        return OFFICE_ROLES.includes(auth.userRole)
      } catch (_) {
        return true
      }
    },

    getDefaultTabs() {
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
      try {
        const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
        let savedTabs = localStore[`tabs_${this.activeModule}`] || []

        if (savedTabs.length > 0) {
          const defaults = this.getDefaultTabs()
          savedTabs = savedTabs.map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && (defaultEquivalent.filter === 'SYSTEM' || defaultEquivalent.filter === 'ALL')) {
              tab.filter = defaultEquivalent.filter
              tab.customQueries = defaultEquivalent.customQueries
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

    saveTabsConfiguration() {
      try {
        const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
        localStore[`tabs_${this.activeModule}`] = this.kpiTabs
        localStorage.setItem('EKOEN_TICKETS_UI', JSON.stringify(localStore))

        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('ticketsUi', localStore, 'EKOEN_TICKETS_UI')
      } catch (_) {}
    },

    setupTechTabs() {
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

    hydrateModuleFromCache(mod) {
      if (Array.isArray(this.moduleMemory[mod]) && this.moduleMemory[mod].length > 0) {
        this.tickets = this.moduleMemory[mod]
        return true
      }
      try {
        const raw = localStorage.getItem(`CACHE_TICKETS_${mod}`)
        if (raw) {
          const parsed = JSON.parse(raw)
          if (Array.isArray(parsed.tickets) && parsed.tickets.length > 0) {
            this.tickets = parsed.tickets
            this.moduleMemory[mod] = parsed.tickets
            if (parsed.techList?.length && !this.techList.length) this.techList = parsed.techList
            if (parsed.stations?.length && !this.stations.length) this.stations = parsed.stations
            if (parsed.partsCatalog?.length && !this.partsCatalog.length) this.partsCatalog = parsed.partsCatalog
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
          tickets: ticketsArr.slice(0, 600),
          techList: this.techList,
          stations: this.stations.slice(0, 800),
          partsCatalog: this.partsCatalog
        }))
      } catch (_) {}
    },

    async fetchTicketsData(silent = false) {
      this.loadTabsConfiguration()
      const requestedModule = this.activeModule

      // Natychmiastowe wczytanie z RAM lub Cache (0 ms bez blokowania interfejsu)
      const hydrated = this.hydrateModuleFromCache(requestedModule)
      if (!hydrated && !silent) {
        this.isLoading = true
      } else {
        this.isLoading = false
      }

      if (!isGasAvailable()) {
        this.isLoading = false
        return
      }

      // Nie nadpisujemy świeżych zmian lokalnych, gdy w tle trwa jeszcze zapis w kolejce
      if (silent && activeWriteCount > 0) return

      try {
        let parsedTickets = []

        if (requestedModule === 'axon') {
          const res = await runGasCall('getAxonDataForFrontend')
          if (res?.stations) this.stations = res.stations
          if (res?.techs) this.techList = res.techs
          if (res?.parts) this.partsCatalog = res.parts
          parsedTickets = Array.isArray(res) ? res : (res?.tickets || [])
        } else if (requestedModule === 'ekoen') {
          const res = await runGasCall('getTicketsData')
          if (res?.stations) this.stations = res.stations
          if (res?.techs) this.techList = res.techs
          if (res?.parts) this.partsCatalog = res.parts
          parsedTickets = Array.isArray(res) ? res : (res?.tickets || [])
        } else if (requestedModule === 'historia') {
          const [axonRes, ekoRes] = await Promise.all([
            runGasCall('getTicketsFromSheet'),
            runGasCall('getTicketsData')
          ])
          if (ekoRes?.parts) this.partsCatalog = ekoRes.parts
          if (ekoRes?.techs) this.techList = ekoRes.techs
          if (ekoRes?.stations) this.stations = ekoRes.stations
          const axonList = Array.isArray(axonRes) ? axonRes : []
          const ekoList = Array.isArray(ekoRes) ? ekoRes : (ekoRes?.tickets || [])
          parsedTickets = [...axonList, ...ekoList]
        }

        if (activeWriteCount > 0) {
          this.isLoading = false
          return
        }

        this.setupTechTabs()
        const processed = this.processPingPongStatuses(parsedTickets.filter(Boolean))
        const enriched = this.applySessionLinks(this.applyCachedOffers(this.applyCachedAttentions(processed)))

        this.persistModuleCache(requestedModule, enriched)
        if (this.activeModule === requestedModule) {
          this.tickets = enriched
        }
      } catch (err) {
        console.error(`[useTicketsStore] Błąd pobierania (${requestedModule}):`, err)
      } finally {
        if (this.activeModule === requestedModule) {
          this.isLoading = false
        }
      }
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

      const isEkoenTicket =
        this.activeModule === 'ekoen' ||
        String(ticket.ticket_number || ticket.ekoen_code || '').toUpperCase().startsWith('EE_') ||
        (!ticket.ticket_code && this.activeModule !== 'axon')

      const lookupKey = ticket.id || ticket.ticket_code || ticket.ticket_number || ticket.ekoen_code || ''
      const existingIdx = this.findTicketIndexByKey(this.tickets, lookupKey)
      let optimisticRecord = { ...ticket }

      // 1. Natychmiastowa aktualizacja UI (0 ms)
      if (existingIdx > -1) {
        const prev = this.tickets[existingIdx]
        optimisticRecord = { ...prev, ...ticket }
        this.tickets.splice(existingIdx, 1, optimisticRecord)
      } else {
        const tempId = ticket.id || `TMP_TK_${Date.now()}`
        const nextEkoNum = isEkoenTicket && !ticket.ticket_number
          ? `EE_${String((this.moduleMemory.ekoen?.length || this.tickets.length) + 1).padStart(3, '0')}`
          : (ticket.ticket_number || '')

        optimisticRecord = {
          ...ticket,
          id: tempId,
          ticket_number: nextEkoNum || ticket.ticket_number,
          ekoen_code: nextEkoNum || ticket.ekoen_code,
          subject: ticket.subject || ticket.title || '',
          title: ticket.title || ticket.subject || '',
          created_at: ticket.created_at || new Date().toISOString()
        }

        if ((isEkoenTicket && this.activeModule === 'ekoen') || (!isEkoenTicket && this.activeModule === 'axon') || this.activeModule === 'historia') {
          this.tickets.unshift(optimisticRecord)
        }
        if (isEkoenTicket && Array.isArray(this.moduleMemory.ekoen) && this.activeModule !== 'ekoen') {
          this.moduleMemory.ekoen.unshift(optimisticRecord)
        }
      }

      this.persistModuleCache(this.activeModule, this.tickets)

      // Synchronizacja ze stacją na Mapie oraz listą zleceń w Harmonogramie (0 ms)
      try {
        const scheduleStore = useScheduleStore()
        if (Array.isArray(scheduleStore.tickets)) {
          const sIdx = this.findTicketIndexByKey(scheduleStore.tickets, lookupKey || optimisticRecord.id)
          if (sIdx > -1) scheduleStore.tickets[sIdx] = { ...scheduleStore.tickets[sIdx], ...optimisticRecord }
          else scheduleStore.tickets.unshift(optimisticRecord)
        }

        const mapStore = useMapStore()
        const qp = String(optimisticRecord.qp_id || optimisticRecord.station_id || '').toUpperCase().trim()
        if (qp && Array.isArray(mapStore.stations) && existingIdx === -1) {
          const stHit = mapStore.stations.find(s => String(s.public_id || '').toUpperCase().startsWith(qp))
          if (stHit && !stHit.active_ticket_id) {
            stHit.active_ticket_id = optimisticRecord.ekoen_code || optimisticRecord.ticket_code || optimisticRecord.id
            stHit.ticket_status = optimisticRecord.ticket_status || 'Nowe'
          }
        }
      } catch (_) {}

      if (!isGasAvailable()) return

      // 2. Zapis w kolejce FIFO w tle
      const payloadForGas = JSON.parse(JSON.stringify(optimisticRecord))
      if (String(payloadForGas.id || '').startsWith('TMP_TK_')) {
        delete payloadForGas.id
      }

      activeWriteCount++
      enqueueSyncTask('tickets', () =>
        runGasCall(isEkoenTicket ? 'createEkoenTicketInBase' : 'saveAxonTicketToBase', payloadForGas)
      ).finally(() => {
        activeWriteCount = Math.max(0, activeWriteCount - 1)
      })
    },

    deleteTicketFromBase(id) {
      const idx = this.findTicketIndexByKey(this.tickets, id)
      const backup = idx > -1 ? this.tickets[idx] : null
      if (idx > -1) this.tickets.splice(idx, 1)
      this.persistModuleCache(this.activeModule, this.tickets)

      try {
        const scheduleStore = useScheduleStore()
        if (Array.isArray(scheduleStore.tickets)) {
          scheduleStore.tickets = scheduleStore.tickets.filter(t => String(t.id) !== String(id))
        }
      } catch (_) {}

      if (this.activeModule === 'ekoen' && isGasAvailable()) {
        activeWriteCount++
        enqueueSyncTask('tickets', () => runGasCall('deleteEkoenTicketFromBase', id), {
          onRollback: () => {
            if (backup) this.tickets.splice(idx, 0, backup)
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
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
            if (prev && idx > -1) Object.assign(this.tickets[idx], prev)
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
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

      if (idx > -1) {
        this.tickets[idx].technician_id = payload.technician_id
        this.persistModuleCache(this.activeModule, this.tickets)
      }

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
            if (idx > -1) this.tickets[idx].technician_id = prevTech
          }
        }).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
        })
      }
    },

    updateEkoenAxonTransfer(payload) {
      const key = String(payload?.ticketId || '').trim()
      if (!key) return

      const idx = this.findTicketIndexByKey(this.tickets, key)
      if (idx > -1) {
        this.tickets[idx].forwarded_to_axon = payload.forwarded_to_axon
        this.tickets[idx].axon_ticket_id = payload.axon_ticket_id
      }

      if (payload.axon_ticket_id) {
        this.ekoenAxonLinks[key] = {
          ekoenCode: payload.ekoenCode,
          axon_ticket_id: String(payload.axon_ticket_id).trim()
        }
        // Natychmiastowe dopięcie relacji również w pamięci zakładki Axon (0 ms)
        if (Array.isArray(this.moduleMemory.axon)) {
          const axHit = this.moduleMemory.axon.find(
            a => String(a.ticket_code || a.id) === String(payload.axon_ticket_id).trim()
          )
          if (axHit) axHit.linked_ekoen_id = payload.ekoenCode
        }
      } else {
        delete this.ekoenAxonLinks[key]
      }

      if (isGasAvailable()) {
        activeWriteCount++
        enqueueSyncTask('tickets', () => runGasCall('saveEkoenAxonTransfer', payload)).finally(() => {
          activeWriteCount = Math.max(0, activeWriteCount - 1)
        })
      }
    }
  }
})