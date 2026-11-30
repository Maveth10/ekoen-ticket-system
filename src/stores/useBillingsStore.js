import { defineStore } from 'pinia'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useOffersStore } from './useOffersStore'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'

const ICON_TICKETS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE4IiByeD0iMiIgcnk9IjIiLz48bGluZSB4MT0iMTYiIHkxPSIyIiB4Mj0iMTYiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIyIiB4Mj0iOCIgeTE9IjYiLz48bGluZSB4MT0iMyIgeTE9IjEwIiB4Mj0iMjEiIHkyPSIxMCIvPjwvc3ZnPg=="
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

const DATA_CACHE_KEY = 'CACHE_BILLINGS_DATA_V1'
export const BILLINGS_UI_KEY = 'EKOEN_BILLINGS_UI'

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (!isGasAvailable()) {
      resolve({ success: true, __mockSkipped: true })
      return
    }
    const runner = google.script.run
      .withSuccessHandler(res => {
        const parsed = typeof res === 'string'
          ? (() => { try { return JSON.parse(res) } catch (_) { return res } })()
          : res
        if (parsed && parsed.success === false) {
          reject(new Error(parsed.error || parsed.message || `Błąd GAS (${fnName})`))
          return
        }
        resolve(parsed)
      })
      .withFailureHandler(err => reject(err))

    const fnRef = runner[fnName]
    if (typeof fnRef !== 'function') {
      resolve({ success: true, __mockSkipped: true })
      return
    }
    fnRef(...args)
  })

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

let inflightFetch = null
let activeWrites = 0
let writeVersion = 0

// Ujednolicenie pól pojedynczego wiersza bilingowego (obsługa EEP EUR + EKOEN PLN z saved_data)
export const normalizeBillingItem = (b) => {
  if (!b) return null
  let sd = b.saved_data
  if (typeof sd === 'string') {
    try { sd = JSON.parse(sd) } catch (_) { sd = null }
  }

  const codeUp = String(b.ticket_id || b.id || '').toUpperCase().trim()
  const isEkoCode = /^(EE_|EKO-|OES\/)/.test(codeUp)
  const mode = sd?.settlement_mode || (isEkoCode ? 'EKOEN' : 'EEP')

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
      const accent = getStoreAccentColor()
      return [
        { id: 'ALL', name: 'DO ROZLICZENIA', filter: 'ALL', color: accent, icon: ICON_TICKETS, customQueries: [] },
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

    syncAccentColorOnTabs() {
      const allTab = (this.kpiTabs || []).find(t => t.id === 'ALL')
      if (allTab) {
        allTab.color = getStoreAccentColor()
      }
    },

    loadTabsConfiguration() {
      try {
        const localStore = JSON.parse(localStorage.getItem(BILLINGS_UI_KEY) || '{}') || {}
        if (Array.isArray(localStore.techList) && localStore.techList.length > 0) {
          this.techList = localStore.techList
        }
        if (localStore.techMap && typeof localStore.techMap === 'object') {
          this.techMap = localStore.techMap
        }
        if (localStore.nbpRate && Number(localStore.nbpRate) > 0) {
          this.nbpRate = Number(localStore.nbpRate)
        }
        if (localStore.group_currency && typeof localStore.group_currency === 'object') {
          this.groupCurrency = { ...this.groupCurrency, ...localStore.group_currency }
        }
        if (Array.isArray(localStore.active_tabs) && localStore.active_tabs.length > 0) {
          this.activeTabs = localStore.active_tabs
        }

        let savedTabs = localStore.billings_tabs || []
        const defaults = this.getDefaultTabs()

        if (savedTabs.length > 0) {
          savedTabs = savedTabs.map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && ['SYSTEM', 'ALL', 'GROUP'].includes(defaultEquivalent.filter)) {
              tab.filter = defaultEquivalent.filter
              tab.customQueries = defaultEquivalent.customQueries
              if (tab.id === 'ALL') tab.color = defaultEquivalent.color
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
          this.kpiTabs = defaults
        }
      } catch (_) {
        this.kpiTabs = this.getDefaultTabs()
      }
    },

    saveTabsConfiguration(extraUiPatch = {}) {
      try {
        const localStore = JSON.parse(localStorage.getItem(BILLINGS_UI_KEY) || '{}') || {}
        const updated = {
          ...localStore,
          ...extraUiPatch,
          active_tabs: this.activeTabs || ['ALL'],
          group_currency: this.groupCurrency || {},
          billings_tabs: this.kpiTabs,
          techList: this.techList,
          techMap: this.techMap,
          nbpRate: this.nbpRate
        }
        localStorage.setItem(BILLINGS_UI_KEY, JSON.stringify(updated))

        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('billingsUi', updated, BILLINGS_UI_KEY)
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
      if (!silent) this.loadTabsConfiguration()
      const hadCache = this.hydrateFromQuickCache()
      this.setupTechTabs()
      this.refreshNbpRateInBackground()

      this.isLoading = !hadCache && this.billings.length === 0 && !silent

      if (!isGasAvailable()) {
        this.isLoading = false
        return
      }

      if (activeWrites > 0 || isChannelBusy('billings')) {
        this.isLoading = false
        return
      }
      if (inflightFetch) return inflightFetch

      const fetchStartVer = writeVersion

      inflightFetch = (async () => {
        try {
          const res = await runGasCall('getBillingsDataForFrontend')
          if (res && !res.__mockSkipped && res.success !== false) {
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

            // Ochrona przed nadpisaniem lokalnego rozliczenia wykonanego w trakcie lotu zapytania
            if (activeWrites === 0 && writeVersion === fetchStartVer) {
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
      writeVersion++

      const nextList = [...this.billings]
      const idx = nextList.findIndex(b =>
        [b.id, b.ticket_id, b.ticket_code]
          .filter(Boolean)
          .some(k => String(k).replace(/^#/, '').trim().toLowerCase() === keyLow)
      )

      if (plain.is_deleted) {
        if (idx > -1) {
          // Jeśli usuwamy rekord z listy bilingowej (billing_state === 'NEW' lub remove_from_list), zdejmujemy go od razu z widoku
          if (plain.remove_from_list || plain.billing_state === 'NEW') {
            nextList.splice(idx, 1)
          } else {
            nextList[idx] = {
              ...nextList[idx],
              billing_state: 'UNSETTLED',
              status: 'Do rozliczenia',
              ticket_status: 'Wykonano',
              total_eur: '0.00',
              total_pln: 0,
              items_str: '',
              saved_data: null
            }
          }
        }
      } else {
        const fallbackDate = plain.date || (idx > -1 ? nextList[idx].closed_date : '') || new Date().toISOString().slice(0, 10)
        const normalizedRecord = normalizeBillingItem({
          id: plain.raw_id || plain.ticket_id,
          ticket_id: plain.ticket_id,
          qp: plain.qp,
          client: plain.client,
          technician: plain.tech,
          closed_date: fallbackDate,
          date: fallbackDate,
          status: plain.status_rozliczenia || plain.ticket_status,
          ticket_status: plain.ticket_status,
          billing_state: plain.billing_state,
          total_eur: plain.total_eur,
          total_pln: plain.total_pln,
          settlement_mode: plain.settlement_mode,
          report_url: plain.report_url || '',
          items_str: plain.items_str,
          saved_data: plain
        })

        if (idx > -1) {
          nextList[idx] = { ...nextList[idx], ...normalizedRecord }
        } else {
          nextList.unshift(normalizedRecord)
        }
      }

      this.billings = nextList
      this.persistQuickCache()

      // Rozgłoszenie do Zgłoszeń oraz Ofert CPQ w 0 ms (bez czekania na Axon Connect)
      try {
        const ticketsStore = useTicketsStore()
        if (Array.isArray(ticketsStore.tickets)) {
          const tIdx = ticketsStore.tickets.findIndex(tk =>
            [tk.id, tk.ticket_code, tk.ticket_number, tk.ekoen_code]
              .filter(Boolean)
              .some(k => String(k).replace(/^#/, '').trim().toLowerCase() === keyLow)
          )
          if (tIdx > -1) {
            if (plain.is_deleted) {
              ticketsStore.tickets[tIdx].ticket_status = 'Wykonano'
              ticketsStore.tickets[tIdx].settlement_status = ''
              ticketsStore.tickets[tIdx].saved_data = null
            } else {
              ticketsStore.tickets[tIdx].ticket_status = plain.ticket_status
              ticketsStore.tickets[tIdx].saved_data = plain
              const amtStr = plain.settlement_mode === 'EKOEN'
                ? `${Number(plain.total_pln || 0).toFixed(2)} PLN`
                : `${Number(plain.total_eur || 0).toFixed(2)} €`
              ticketsStore.tickets[tIdx].settlement_status = plain.billing_state === 'PRE_SETTLED'
                ? 'Wstępnie rozliczone'
                : `Rozliczone (${amtStr})`
            }
          }
        }

        const offersStore = useOffersStore()
        if (Array.isArray(offersStore.offers) && keyLow) {
          const amtText = plain.settlement_mode === 'EKOEN'
            ? `${Number(plain.total_pln || 0).toFixed(2)} PLN`
            : `${Number(plain.total_eur || 0).toFixed(2)} €`
          offersStore.offers.forEach(o => {
            const toks = String(o.ticket_ids || '').toLowerCase().split(/[,;\s]+/).map(x => x.replace(/^#/, '').trim())
            if (toks.includes(keyLow)) {
              o.settlementText = plain.is_deleted
                ? ''
                : `W rozliczeniach (${plain.status_rozliczenia || plain.ticket_status}) • ${amtText}`
            }
          })
        }
      } catch (_) {}

      if (onSuccess) onSuccess()
      if (!isGasAvailable()) return

      activeWrites++
      enqueueSyncTask('billings', () => runGasCall('saveUnifiedSettlement', plain), {
        onRollback: (err) => {
          writeVersion++
          this.billings = prevBillings
          this.persistQuickCache()
          if (onFailure) onFailure(err)
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    },

    deleteBilling(id, onRollbackNotify) {
      const target = this.billings.find(b => String(b.id) === String(id) || String(b.ticket_id) === String(id))
      if (!target) return

      this.saveSettlementToCloud(
        {
          ticket_id: target.ticket_id || target.id,
          raw_id: target.id,
          client: target.client || '',
          qp: target.qp || '',
          status_rozliczenia: 'Wykonano',
          ticket_status: 'Wykonano',
          billing_state: 'NEW',
          is_deleted: true,
          remove_from_list: true
        },
        null,
        onRollbackNotify
      )
    }
  }
})