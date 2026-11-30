import { defineStore } from 'pinia'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useOffersStore } from './useOffersStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const ICON_TICKETS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE4IiByeD0iMiIgcnk9IjIiLz48bGluZSB4MT0iMTYiIHkxPSIyIiB4Mj0iMTYiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIyIiB4Mj0iOCIgeTE9IjYiLz48bGluZSB4MT0iMyIgeTE9IjEwIiB4Mj0iMjEiIHkyPSIxMCIvPjwvc3ZnPg=="
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

const DATA_CACHE_KEY = 'CACHE_BILLINGS_DATA_V1'
const UI_STORAGE_KEY = 'EKOEN_BILLINGS_UI'

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    google.script.run
      .withSuccessHandler(res => resolve(typeof res === 'string' ? JSON.parse(res) : res))
      .withFailureHandler(err => reject(err))
      [fnName](...args)
  })

let inflightFetch = null
let activeWrites = 0

// Ujednolicenie pól pojedynczego wiersza bilingowego (obsługa EEP EUR + EKOEN PLN z saved_data)
const normalizeBillingItem = (b) => {
  if (!b) return null
  let sd = b.saved_data
  if (typeof sd === 'string') {
    try { sd = JSON.parse(sd) } catch (_) { sd = null }
  }

  const codeUp = String(b.ticket_id || b.id || '').toUpperCase()
  const mode = sd?.settlement_mode || ((codeUp.startsWith('EE_') || codeUp.startsWith('OES/')) ? 'EKOEN' : 'EEP')

  return {
    ...b,
    saved_data: sd,
    settlement_mode: mode,
    status: b.status || b.billing_status || b.billing_state || '',
    technician_id: b.technician || b.tech || sd?.tech || '',
    technician: b.technician || b.tech || sd?.tech || '',
    offer_number: b.offer_number || sd?.offer_number || '',
    total_eur: b.total_eur ?? (sd?.total_eur ? String(sd.total_eur) : '0.00'),
    total_pln: Number(b.total_pln ?? sd?.total_pln) || 0,
    internal_cost_pln: Number(b.internal_cost_pln ?? sd?.internal_cost_pln) || 0,
    labor_cost_pln: Number(b.labor_cost_pln ?? sd?.labor_cost_pln) || 0,
    order_cost_eur: Number(b.order_cost_eur ?? sd?.order_cost_eur) || 0,
    invoice_issued: b.invoice_issued || sd?.invoice_issued || 'NIE',
    route: b.route || sd?.route || '',
    km: Number(b.km ?? sd?.km) || 0,
    lodging: b.lodging || sd?.lodging || 'NIE',
    report_url: b.report_url || sd?.report_url || ''
  }
}

export const useBillingsStore = defineStore('billings', {
  state: () => ({
    billings: [],
    techList: [],
    techMap: {},
    pricelists: {},
    isLoading: false,

    nbpRate: 4.30,
    groupCurrency: {},

    activeTabs: ['ALL'],
    kpiTabs: [],
    searchQueriesMain: [{ id: 'bq_m_' + Date.now(), logic: 'AND', text: '' }]
  }),

  actions: {
    getDefaultTabs() {
      return [
        { id: 'ALL', name: 'DO ROZLICZENIA', filter: 'ALL', color: '#58b347', icon: ICON_TICKETS, customQueries: [] },
        { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
        {
          id: 'SETTLED_ONLY',
          name: 'ROZLICZONE',
          filter: 'SYSTEM',
          color: '#3b82f6',
          icon: ICON_TICKETS,
          customQueries: [
            { id: 'tq_set_1', logic: 'AND', text: 'STATUS_EXACT:SETTLED|CORRECTED|Rozliczone|Poprawione' },
            { id: 'tq_set_2', logic: 'NOT', text: 'STATUS_EXACT:PRE_SETTLED|Wstępn' }
          ]
        }
      ]
    },

    loadTabsConfiguration() {
      try {
        const localStore = JSON.parse(localStorage.getItem(UI_STORAGE_KEY)) || {}
        if (Array.isArray(localStore.techList) && localStore.techList.length > 0) {
          this.techList = localStore.techList
        }
        if (localStore.techMap && typeof localStore.techMap === 'object') {
          this.techMap = localStore.techMap
        }
        if (localStore.nbpRate && Number(localStore.nbpRate) > 0) {
          this.nbpRate = Number(localStore.nbpRate)
        }

        let savedTabs = localStore.billings_tabs || []
        if (savedTabs.length > 0) {
          const defaults = this.getDefaultTabs()
          savedTabs = savedTabs.map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && ['SYSTEM', 'ALL', 'GROUP'].includes(defaultEquivalent.filter)) {
              tab.filter = defaultEquivalent.filter
              tab.customQueries = defaultEquivalent.customQueries
            }
            return tab
          })

          defaults.forEach(dTab => {
            if (!savedTabs.find(sTab => sTab.id === dTab.id)) {
              savedTabs.push(dTab)
            }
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
        const localStore = JSON.parse(localStorage.getItem(UI_STORAGE_KEY)) || {}
        localStore.billings_tabs = this.kpiTabs
        localStore.techList = this.techList
        localStore.techMap = this.techMap
        localStore.nbpRate = this.nbpRate
        localStorage.setItem(UI_STORAGE_KEY, JSON.stringify(localStore))

        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('billingsUi', localStore, UI_STORAGE_KEY)
      } catch (_) {}
    },

    setupTechTabs() {
      if (!this.techList || this.techList.length === 0) return

      const toSafeTechId = (tech) =>
        'TECH_' + String(tech || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '_')

      const validTechIds = this.techList.map(toSafeTechId).filter(id => id !== 'TECH_')
      this.kpiTabs = this.kpiTabs.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))

      if (!this.kpiTabs.find(t => t.id === 'GROUP_TECHS')) {
        this.kpiTabs.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
      }

      this.techList.forEach(tech => {
        const cleanName = String(tech || '').trim()
        if (!cleanName) return
        const safeId = toSafeTechId(cleanName)
        const techColor = this.techMap[cleanName] || '#0ea5e9'

        const exists = this.kpiTabs.find(t => t.id === safeId)
        if (!exists) {
          this.kpiTabs.push({
            id: safeId,
            name: cleanName.toUpperCase(),
            filter: 'SYSTEM',
            color: techColor,
            icon: ICON_USER,
            customQueries: [{ id: 'tq_tech_' + safeId, logic: 'AND', text: 'TECH_EXACT:' + cleanName }],
            isHidden: true
          })
        } else {
          exists.color = techColor
          exists.icon = ICON_USER
        }
      })
      this.saveTabsConfiguration()
    },

    hydrateFromQuickCache() {
      try {
        const raw = localStorage.getItem(DATA_CACHE_KEY)
        if (!raw) return false
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed.billings) && parsed.billings.length > 0 && this.billings.length === 0) {
          this.billings = parsed.billings
        }
        if (parsed.pricelists && Object.keys(parsed.pricelists).length > 0 && Object.keys(this.pricelists).length === 0) {
          this.pricelists = parsed.pricelists
        }
        if (Array.isArray(parsed.techList) && parsed.techList.length > 0 && this.techList.length === 0) {
          this.techList = parsed.techList
        }
        if (parsed.techMap && Object.keys(this.techMap).length === 0) {
          this.techMap = parsed.techMap
        }
        if (parsed.nbpRate) this.nbpRate = Number(parsed.nbpRate) || 4.30
        return this.billings.length > 0
      } catch (_) {
        return false
      }
    },

    persistQuickCache() {
      try {
        localStorage.setItem(DATA_CACHE_KEY, JSON.stringify({
          billings: this.billings.slice(0, 700),
          pricelists: this.pricelists,
          techList: this.techList,
          techMap: this.techMap,
          nbpRate: this.nbpRate
        }))
      } catch (_) {}
    },

    refreshNbpRateInBackground() {
      fetch('https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json')
        .then(res => res.json())
        .then(nbpData => {
          const mid = Number(nbpData?.rates?.[0]?.mid)
          if (!isNaN(mid) && mid > 0) {
            this.nbpRate = mid
            this.persistQuickCache()
          }
        })
        .catch(() => {})
    },

    async fetchBillingsData(silent = false) {
      this.loadTabsConfiguration()
      const hadCache = this.hydrateFromQuickCache()
      this.setupTechTabs()
      this.refreshNbpRateInBackground()

      // Nigdy nie zerujemy this.billings przed nadejściem nowych danych (brak migotania tabeli!)
      if (!hadCache && this.billings.length === 0 && !silent) {
        this.isLoading = true
      } else {
        this.isLoading = false
      }

      if (!isGasAvailable()) {
        this.isLoading = false
        return
      }

      if (silent && activeWrites > 0) return
      if (inflightFetch) return inflightFetch

      inflightFetch = (async () => {
        try {
          const res = await runGasCall('getBillingsDataForFrontend')
          if (res && res.success) {
            if (res.pricelists) this.pricelists = res.pricelists

            if (Array.isArray(res.techs) && res.techs.length > 0) {
              this.techList = res.techs.map(t => (typeof t === 'string' ? t : t?.name)).filter(Boolean)
              const nextMap = {}
              res.techs.forEach(t => {
                if (t && typeof t === 'object' && t.name) {
                  nextMap[t.name] = t.color || t.zone_color || '#0ea5e9'
                }
              })
              this.techMap = nextMap
            }

            if (activeWrites === 0) {
              this.billings = (res.tickets || []).map(normalizeBillingItem).filter(Boolean)
            }

            this.setupTechTabs()
            this.persistQuickCache()
          }
        } catch (err) {
          console.error('[useBillingsStore] Błąd pobierania rozliczeń:', err)
        } finally {
          this.isLoading = false
          inflightFetch = null
        }
      })()

      return inflightFetch
    },

    // Optymistyczny zapis lub usunięcie rozliczenia (0 ms UI + kolejka FIFO -> saveUnifiedSettlement)
    saveSettlementToCloud(payload, onSuccess, onFailure) {
      if (!payload) return
      const plain = JSON.parse(JSON.stringify(payload))
      const keyLow = String(plain.ticket_id || plain.raw_id || '').replace(/^#/, '').trim().toLowerCase()
      const prevBillings = [...this.billings]

      if (plain.is_deleted) {
        const idx = this.billings.findIndex(b =>
          [b.id, b.ticket_id, b.ticket_code].filter(Boolean).some(k => String(k).replace(/^#/, '').toLowerCase() === keyLow)
        )
        if (idx > -1) {
          this.billings[idx] = {
            ...this.billings[idx],
            billing_state: '',
            status: 'Zamknięte',
            ticket_status: 'Wykonano',
            total_eur: '0.00',
            total_pln: 0,
            items_str: '',
            saved_data: null
          }
        }
      } else {
        const normalizedRecord = normalizeBillingItem({
          id: plain.raw_id || plain.ticket_id,
          ticket_id: plain.ticket_id,
          qp: plain.qp,
          client: plain.client,
          technician: plain.tech,
          closed_date: plain.date,
          status: plain.status_rozliczenia,
          ticket_status: plain.ticket_status,
          billing_state: plain.billing_state,
          total_eur: plain.total_eur,
          items_str: plain.items_str,
          saved_data: plain
        })

        const idx = this.billings.findIndex(b =>
          [b.id, b.ticket_id, b.ticket_code].filter(Boolean).some(k => String(k).replace(/^#/, '').toLowerCase() === keyLow)
        )
        if (idx > -1) {
          this.billings[idx] = { ...this.billings[idx], ...normalizedRecord }
        } else {
          this.billings.unshift(normalizedRecord)
        }
      }

      this.persistQuickCache()

      // Rozgłoszenie do Zgłoszeń oraz Ofert CPQ w 0 ms
      try {
        const ticketsStore = useTicketsStore()
        const tIdx = ticketsStore.findTicketIndexByKey?.(ticketsStore.tickets, keyLow) ?? -1
        if (tIdx > -1) {
          ticketsStore.tickets[tIdx].ticket_status = plain.is_deleted ? 'Wykonano' : plain.ticket_status
          ticketsStore.tickets[tIdx].saved_data = plain.is_deleted ? null : plain
        }

        const offersStore = useOffersStore()
        if (Array.isArray(offersStore.offers) && keyLow) {
          const amtText = plain.settlement_mode === 'EKOEN'
            ? `${Number(plain.total_pln || 0).toFixed(2)} PLN`
            : `${Number(plain.total_eur || 0).toFixed(2)} €`
          offersStore.offers.forEach(o => {
            const toks = String(o.ticket_ids || '').toLowerCase().split(/[,;\s]+/)
            if (toks.includes(keyLow)) {
              o.settlementText = plain.is_deleted ? '' : `W rozliczeniach (${plain.status_rozliczenia}) • ${amtText}`
            }
          })
        }
      } catch (_) {}

      if (onSuccess) onSuccess()
      if (!isGasAvailable()) return

      activeWrites++
      enqueueSyncTask('billings', () => runGasCall('saveUnifiedSettlement', plain), {
        onRollback: (err) => {
          this.billings = prevBillings
          this.persistQuickCache()
          if (onFailure) onFailure(err)
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    },

    deleteBilling(id) {
      const target = this.billings.find(b => String(b.id) === String(id) || String(b.ticket_id) === String(id))
      if (!target) return

      this.saveSettlementToCloud({
        ticket_id: target.ticket_id || target.id,
        raw_id: target.id,
        client: target.client || '',
        qp: target.qp || '',
        status_rozliczenia: 'Wykonano',
        ticket_status: 'Wykonano',
        billing_state: 'NEW',
        is_deleted: true
      })
    }
  }
})