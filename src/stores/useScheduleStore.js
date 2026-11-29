import { defineStore } from 'pinia'
import { useSettingsStore } from './useSettingsStore'

const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

// Kolejka zapisów w tle i tarcza anty-nadpisywania (chroni szybkie ruchy przed wolnym GAS)
let tempIdSeq = 1
const makeTempId = () => `temp_${Date.now()}_${tempIdSeq++}`
const mutationQueue = []
let inFlightMutation = null
const tempToRealIdMap = new Map()
const localModifiedEvents = new Map() // id -> { ev, ts }
const deletedEventIds = new Set()
let cacheWriteTimer = null

export const useScheduleStore = defineStore('schedule', {
  state: () => ({
    tickets: [],
    events: [],
    techList: [],
    stations: [],
    
    currentView: 'week',
    activeTabs: ['ALL'],
    selectedTechId: 'ALL',
    
    kpiTabs: [],
    searchQueriesMain: [{ id: 'm_' + Date.now(), logic: 'AND', text: '' }],
    isLoading: false,
    pendingSyncCount: 0,
    lastSyncSavedAt: 0,
    
    usersMap: {}
  }),
  actions: {
    getDefaultTabs() {
      return [
        { id: 'ALL', name: 'WSZYSTKIE', filter: 'ALL', color: '#58b347', icon: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>', customQueries: [] },
        { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
        { id: 'URGENT', name: 'PILNE SLA (< 24H)', filter: 'URGENT', color: '#ef4444', icon: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg>', customQueries: [] },
        { id: 'TODAY', name: 'ZAPLANOWANE DZIŚ', filter: 'TODAY', color: '#3b82f6', icon: '<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>', customQueries: [] }
      ]
    },
    loadTabsConfiguration() {
      try {
        const localStore = JSON.parse(localStorage.getItem('EKOEN_SCHEDULE_UI')) || {}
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
            if (defaultEquivalent && (defaultEquivalent.filter === 'SYSTEM' || defaultEquivalent.filter === 'ALL' || defaultEquivalent.filter === 'URGENT' || defaultEquivalent.filter === 'TODAY' || defaultEquivalent.filter === 'GROUP')) {
              tab.filter = defaultEquivalent.filter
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
      } catch (e) {
        this.kpiTabs = this.getDefaultTabs()
      }
    },
    saveTabsConfiguration(extraUiPatch = {}) {
      try {
        const localStore = JSON.parse(localStorage.getItem('EKOEN_SCHEDULE_UI')) || {}
        const updated = {
          ...localStore,
          tabs: this.kpiTabs,
          active_tabs: this.activeTabs || ['ALL'],
          current_view: this.currentView || 'week',
          selected_tech_id: this.selectedTechId || 'ALL',
          ...extraUiPatch
        }
        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('scheduleUi', updated, 'EKOEN_SCHEDULE_UI')
      } catch (e) {}
    },
    setupTechTabs() {
      if (!this.techList || this.techList.length === 0) return
      
      let validTechIds = this.techList.map(tech => 'TECH_' + String(tech.id || tech.name).toUpperCase().replace(/[^A-Z0-9]/g, '_'))
      
      this.kpiTabs = this.kpiTabs.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))
      
      if (!this.kpiTabs.find(t => t.id === 'GROUP_TECHS')) {
        this.kpiTabs.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
      }

      this.techList.forEach(tech => {
        if (!tech) return
        let safeId = 'TECH_' + String(tech.id || tech.name).toUpperCase().replace(/[^A-Z0-9]/g, '_')
        let techColor = tech.zone_color || tech.color || '#0ea5e9'
        let techName = tech.name || tech.id || 'NN'
        
        let exists = this.kpiTabs.find(t => t.id === safeId)
        if (!exists) {
          this.kpiTabs.push({
            id: safeId, 
            name: techName.toUpperCase(), 
            filter: 'SYSTEM', 
            color: techColor, 
            icon: ICON_USER,
            customQueries: [{ id: 'tq_tech_' + Date.now(), logic: 'AND', text: 'TECH_EXACT:' + techName }],
            isHidden: true 
          })
        } else {
          exists.color = techColor
          exists.icon = ICON_USER
        }
      })
      this.saveTabsConfiguration()
    },
    extractTicketData(t) {
      if (!t) return null
      try {
        let t_id='', t_code='', t_qp_full='', t_title='', t_desc='', t_type='', t_status='', t_created='', t_techRaw='', t_category='', t_client=''
        let t_city = '', t_street = '', t_post = ''
        let status_g = '', status_v = ''
        
        if (Array.isArray(t)) {
          t_id = String(t[0] || '').trim(); if(!t_id || t_id.toLowerCase() === 'id') return null; 
          t_code = String(t[0] || '').trim(); t_qp_full = String(t[1] || '').trim(); t_title = String(t[2] || 'Brak tytułu'); t_type = String(t[4] || 'Zgłoszenie'); t_category = String(t[5] || ''); status_g = String(t[6] || '').trim(); 
          t_street = String(t[13] || '').trim(); t_post = String(t[14] || '').trim(); t_city = String(t[15] || '').trim(); 
          status_v = String(t[21] || '').trim(); 
          t_desc = String(t[8] || ''); t_techRaw = String(t[12] || '').trim(); t_created = String(t[16] || new Date().toISOString()); 
        } else {
          t_id = String(t.id || t.ID || t.ticket_id || '').trim(); if(!t_id || t_id.toLowerCase() === 'id') return null;
          t_code = String(t.ticket_number || t.ticket_code || t.id || '')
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
          t_client = (t.client || t['Klient'] || '')
        }
        
        if(!t_code) t_code = t_id
        const st_check = (status_g + ' ' + status_v).toLowerCase()
        let t_is_closed = false
        if (st_check.includes('ticket_closed') || st_check.includes('cancelled') || st_check.includes('zakończ') || st_check.includes('anulow') || st_check.includes('closed') || st_check.includes('zamknięt') || st_check.includes('wykonano') || st_check.includes('rozliczone')) {
          t_is_closed = true
        }
        let final_status = status_v
        if (!final_status || final_status.toLowerCase() === 'undefined' || final_status.toLowerCase() === 'null') final_status = status_g
        if (!final_status || final_status.toLowerCase() === 'undefined' || final_status.toLowerCase() === 'null') final_status = ''
        t_status = final_status ? final_status : 'BRAK STATUSU ZLECENIA'

        const dashIdx = t_qp_full.indexOf('-', t_qp_full.indexOf('-') + 1)
        const t_qp = dashIdx !== -1 ? t_qp_full.substring(0, dashIdx) : t_qp_full
        if (t_city.toLowerCase() === 'undefined' || t_city.toLowerCase() === 'null') t_city = ''
        if (t_street.toLowerCase() === 'undefined' || t_street.toLowerCase() === 'null') t_street = ''
        if (t_post.toLowerCase() === 'undefined' || t_post.toLowerCase() === 'null') t_post = ''
        
        let addrParts = []
        if (t_city) addrParts.push(t_city); if (t_street) addrParts.push(t_street); if (t_post) addrParts.push(t_post)
        let finalAddressString = addrParts.length > 0 ? addrParts.join(', ') : 'Brak lokalizacji'
        
        const tech = this.techList.find(techObj => techObj.id === t_techRaw || techObj.name === t_techRaw)
        const actualTechId = tech ? tech.id : ''
        const techColor = tech ? (tech.zone_color || tech.color) : '#cbd5e1'
        const techName = tech ? tech.name : (t_techRaw || 'BRAK PRZYPISANIA')

        let parsedDate = new Date(t_created)
        if(isNaN(parsedDate.getTime())) parsedDate = new Date() 
        const slaLeft = Math.round(((parsedDate.getTime() + (48 * 3600000)) - Date.now()) / 3600000)
        
        return { 
          t_id, t_code, t_qp, t_title, t_desc, t_address: finalAddressString, 
          t_client, t_category, t_type, t_status, t_created, 
          actualTechId, techColor, techName, slaLeft, t_is_closed,
          
          ticket_code: t_code,
          ticket_number: t_code,
          id: t_id,
          status: status_g,
          ticket_status: status_v,
          req_status: '', 
          technician_id: t_techRaw
        }
      } catch (err) { return null }
    },
    scheduleDebouncedCacheWrite() {
      if (cacheWriteTimer) clearTimeout(cacheWriteTimer)
      cacheWriteTimer = setTimeout(() => {
        try {
          localStorage.setItem('CACHE_SCHEDULE_DATA', JSON.stringify({
            events: this.events,
            techList: this.techList,
            tickets: this.tickets
          }))
        } catch (e) {}
      }, 400)
    },

    async fetchScheduleData(silent = false) {
      if (!silent) this.loadTabsConfiguration()

      // Wczytujemy lokalny cache TYLKO przy zimnym starcie (nigdy nie nadpisujemy żywych zmian użytkownika!)
      if (this.events.length === 0 && this.tickets.length === 0) {
        const cachedData = localStorage.getItem('CACHE_SCHEDULE_DATA')
        if (cachedData) {
          try {
            const parsedCache = JSON.parse(cachedData)
            this.events = parsedCache.events || []
            this.techList = parsedCache.techList || []
            this.tickets = parsedCache.tickets || []
            if (this.events.length > 0 || this.tickets.length > 0) {
              this.setupTechTabs()
              this.isLoading = false
            }
          } catch (e) {}
        } else if (!silent) {
          this.isLoading = true
        }
      }

      if (typeof google === 'undefined' || !google.script || !google.script.run) {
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
              const techFastMap = new Map()
              rawTechList.forEach(t => {
                if (t?.id) techFastMap.set(String(t.id).trim().toLowerCase(), t)
                if (t?.name) techFastMap.set(String(t.name).trim().toLowerCase(), t)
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
                    techColor: tech ? (tech.zone_color || tech.color) : '#cbd5e1',
                    event_type: mappedEv.event_type,
                    event_subtype: mappedEv.event_subtype,
                    all_day: mappedEv.all_day === 'TAK'
                  }
                  return mappedEv
                }
                return null
              }).filter(Boolean) : []

              // TARCZA OPTYMISTYCZNA: Scalamy odpowiedź serwera z lokalnymi zmianami w locie (zero znikających wizyt!)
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

              // Zachowujemy nowe wizyty (temp_ oraz świeżo zapisane, których nie było jeszcze w cache GAS)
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
              this.setupTechTabs()

              const rawTickets = Array.isArray(res.tickets) ? res.tickets : []
              this.tickets = rawTickets.map(this.extractTicketData).filter(Boolean)

              this.usersMap = {}
              this.techList.forEach(t => {
                if (t.name) this.usersMap[t.name.toUpperCase()] = t
              })

              this.scheduleDebouncedCacheWrite()
            }
          } catch (e) {
            console.warn('Błąd aktualizacji Harmonogramu:', e)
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
      if (inFlightMutation || mutationQueue.length === 0) return

      if (typeof google === 'undefined' || !google.script || !google.script.run) {
        mutationQueue.length = 0
        this.pendingSyncCount = 0
        return
      }

      const item = mutationQueue.shift()
      // Podmiana tymczasowego ID na docelowe ID z Arkusza, jeśli poprzedni krok kolejki już je utworzył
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

      if (item.type === 'delete') {
        google.script.run
          .withSuccessHandler(() => {
            inFlightMutation = null
            this.lastSyncSavedAt = Date.now()
            this.processMutationQueue()
          })
          .withFailureHandler(() => {
            inFlightMutation = null
            this.processMutationQueue()
          })
          .deleteCalendarEvent(item.eventId)
        return
      }

      // Zapis / aktualizacja wizyty (wykonywane ściśle pojedynczo bez kolizji wierszy w Google Sheets)
      google.script.run
        .withSuccessHandler((rawRes) => {
          try {
            const res = typeof rawRes === 'string' ? JSON.parse(rawRes) : rawRes
            if (res && res.success === false) {
              console.error('Błąd saveCalendarEvent:', res.error)
            } else {
              const realId = res?.newId || res?.id || res?.eventId
              if (realId && String(realId) !== String(item.eventId)) {
                const oldIdStr = String(item.eventId)
                const newIdStr = String(realId)
                tempToRealIdMap.set(oldIdStr, newIdStr)

                // Aktualizujemy samo ID w tablicy (nie nadpisujemy pozycji, jeśli użytkownik zdążył przesunąć kafelek dalej!)
                const idx = this.events.findIndex(x => String(x.id) === oldIdStr)
                if (idx > -1) {
                  const nextEvents = [...this.events]
                  const updatedEv = { ...nextEvents[idx], id: newIdStr }
                  nextEvents[idx] = updatedEv
                  this.events = nextEvents
                  localModifiedEvents.set(newIdStr, { ev: updatedEv, ts: Date.now() })
                }
                localModifiedEvents.delete(oldIdStr)

                // Przepinamy oczekujące w kolejce ruchy dla tego kafelka na nowe ID z bazy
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
          if ((item.retries || 0) < 1) {
            item.retries = (item.retries || 0) + 1
            mutationQueue.unshift(item)
            setTimeout(() => {
              inFlightMutation = null
              this.processMutationQueue()
            }, 1200)
          } else {
            inFlightMutation = null
            console.error('Wywołanie saveCalendarEvent nie powiodło się:', err)
            alert('Nie udało się zapisać wizyty w Arkuszu Google: ' + (err?.message || err))
            this.processMutationQueue()
          }
        })
        .saveCalendarEvent(item.payload)
    },

    saveEventToCloud(evData) {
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
      // GWARANCJA ZAPISU: każdy nowy wpis (nieobecny jeszcze w store.events, nawet z prefiksem EV_) dostaje 'temp_...'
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
          techColor: techObj ? (techObj.zone_color || techObj.color) : '#cbd5e1',
          event_type: evData.event_type || evData.extendedProps?.event_type || 'service',
          event_subtype: evData.event_subtype || evData.extendedProps?.event_subtype || 'Awaria',
          all_day: evData.all_day === 'TAK' || evData.is_all_day === true || Boolean(evData.extendedProps?.all_day)
        }
      }

      // Natychmiastowa, niemutująca aktualizacja tablicy dla Vue (0ms opóźnienia!)
      const nextEvents = [...this.events]
      if (existingIdx !== -1) {
        nextEvents[existingIdx] = { ...nextEvents[existingIdx], ...fullEvData }
      } else {
        nextEvents.push(fullEvData)
      }
      this.events = nextEvents

      localModifiedEvents.set(rawId, { ev: fullEvData, ts: Date.now() })
      this.scheduleDebouncedCacheWrite()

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
        created_by: window.CURRENT_USERNAME || ''
      }

      // Koalescencja: jeśli ta sama wizyta czeka już w kolejce (np. szybkie klikanie ← →), podmieniamy jej docelową datę
      const queuedIdx = mutationQueue.findIndex(q => q.type === 'save' && String(q.eventId) === rawId)
      if (queuedIdx > -1) {
        mutationQueue[queuedIdx].payload = payload
      } else {
        mutationQueue.push({ type: 'save', eventId: rawId, payload, retries: 0 })
      }

      this.processMutationQueue()
    },

    deleteEventFromCloud(eventId) {
      const rawId = String(eventId || '').trim()
      if (!rawId) return
      const resolvedId = tempToRealIdMap.get(rawId) || rawId

      deletedEventIds.add(rawId)
      deletedEventIds.add(resolvedId)
      localModifiedEvents.delete(rawId)
      localModifiedEvents.delete(resolvedId)

      this.events = this.events.filter(e => String(e.id) !== rawId && String(e.id) !== resolvedId)
      this.scheduleDebouncedCacheWrite()

      // Usuń oczekujące zapisy dla kasowanej wizyty
      for (let i = mutationQueue.length - 1; i >= 0; i--) {
        if (String(mutationQueue[i].eventId) === rawId || String(mutationQueue[i].eventId) === resolvedId) {
          mutationQueue.splice(i, 1)
        }
      }

      // Jeśli wizyta była tylko lokalna (temp_) i nie jest obecnie wysyłana -> nie trzeba nawet odpytywać GAS
      const isCurrentlyInFlight = inFlightMutation && (String(inFlightMutation.eventId) === rawId || String(inFlightMutation.eventId) === resolvedId)
      if (resolvedId.startsWith('temp_') && !isCurrentlyInFlight) {
        this.pendingSyncCount = mutationQueue.length + (inFlightMutation ? 1 : 0)
        return
      }

      mutationQueue.push({ type: 'delete', eventId: resolvedId, retries: 0 })
      this.processMutationQueue()
    }
  }
})