import { defineStore } from 'pinia'
import { ref } from 'vue'
import { useBillingsStore } from './useBillingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useOffersStore } from './useOffersStore'
import { useTechniciansStore } from './useTechniciansStore'
import { useMapStore } from './useMapStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const INIT_CACHE_KEY = 'CACHE_REPORTS_INIT_V1'

const FALLBACK_PRICELISTS = {
  'Cennik Axon Easy 1.3': [
    { num: '1.1', name: 'Diagnostyka i weryfikacja usterki stacji DC', price: 85, curr: 'EUR' },
    { num: '2.4', name: 'Wymiana przewodu ładowania CCS2 z testem izolacji', price: 140, curr: 'EUR' },
    { num: '3.2', name: 'Wymiana modułu mocy / kontrolera CLC', price: 110, curr: 'EUR' }
  ],
  'Cennik Axon Side DLBS': [
    { num: '1.1', name: 'Diagnostyka szafy mocy Power Unit / satelity SAT', price: 95, curr: 'EUR' }
  ]
}

const FALLBACK_PARTS = [
  { index: 'EEP-CCS2-250A', name: 'Przewód ładowania CCS2 250A 5m (Axon Easy)', source: 'MAGAZYN' },
  { index: 'EEP-FILTR-AXE', name: 'Komplet mat filtracyjnych Axon Easy', source: 'MAGAZYN' },
  { index: 'EEP-104920', name: 'Stycznik DC główny 500A', source: 'KATALOG' }
]

const parseGas = (res) => {
  if (typeof res === 'string') {
    try { return JSON.parse(res) } catch (_) { return { success: false, message: res } }
  }
  return res || { success: false, message: 'Pusta odpowiedź serwera' }
}

// Pamięć sesyjna zweryfikowanego PIN-u (tylko w RAM karty — przyspiesza seryjne generowanie protokołów do 0 ms)
const verifiedSessionPins = new Map()

export const useReportsStore = defineStore('reports', () => {
  const technicians = ref([])
  const priceLists = ref({})
  const eurRate = ref(4.30)
  const partsCatalog = ref([])
  const reportsByTicket = ref({})
  const today = ref(new Date().toISOString().split('T')[0])

  const isInitialized = ref(false)
  const isLoadingInit = ref(false)
  const isFetchingOrder = ref(false)
  const isGeneratingPreview = ref(false)
  const isCommitting = ref(false)
  const isSavingSettlement = ref(false)

  let inflightInit = null
  let inflightIndex = null

  const isGasEnv = () => typeof google !== 'undefined' && Boolean(google.script?.run)

  const runGas = (fnName, ...args) =>
    new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(res => resolve(parseGas(res)))
        .withFailureHandler(err => reject(err))
        [fnName](...args)
    })

    const REPORT_DRAFTS_STORAGE_KEY = 'CACHE_REPORT_DRAFTS_V1'
    const reportDraftsByTicket = ref((() => {
      try { return JSON.parse(localStorage.getItem(REPORT_DRAFTS_STORAGE_KEY) || '{}') } catch (_) { return {} }
    })())
  
    const saveReportDraftForTicket = (keys = [], draftData = {}) => {
      const validKeys = keys
        .filter(Boolean)
        .map(k => String(k).replace(/^#/, '').trim().toLowerCase())
        .filter(k => k && k !== '-')
      if (validKeys.length === 0) return
  
      const next = { ...reportDraftsByTicket.value }
      const snapshot = JSON.parse(JSON.stringify({ ...draftData, savedAt: Date.now() }))
      validKeys.forEach(k => { next[k] = snapshot })
      reportDraftsByTicket.value = next
      try { localStorage.setItem(REPORT_DRAFTS_STORAGE_KEY, JSON.stringify(next)) } catch (_) {}
    }
  
    const getReportDraftForTicket = (keys = []) => {
      const list = Array.isArray(keys) ? keys : [keys]
      for (const raw of list) {
        const k = String(raw || '').replace(/^#/, '').trim().toLowerCase()
        if (k && reportDraftsByTicket.value[k]) {
          return reportDraftsByTicket.value[k]
        }
      }
      return null
    }
  
    const hydrateFromLocalCache = () => {
      try {
        const raw = localStorage.getItem(INIT_CACHE_KEY)
        if (!raw) return false
        const parsed = JSON.parse(raw)
        if (parsed.technicians?.length) technicians.value = parsed.technicians
        if (parsed.priceLists && Object.keys(parsed.priceLists).length) priceLists.value = parsed.priceLists
        if (parsed.eurRate) eurRate.value = Number(parsed.eurRate) || 4.30
        if (parsed.partsCatalog?.length) partsCatalog.value = parsed.partsCatalog
        // Zwracamy true TYLKO gdy w cache są niepuste cenniki (eliminuje zablokowanie na "Wpis ręczny")
        return Boolean(technicians.value.length && Object.keys(priceLists.value).length > 0)
      } catch (_) {
        return false
      }
    }

  const persistInitCache = () => {
    try {
      localStorage.setItem(INIT_CACHE_KEY, JSON.stringify({
        technicians: technicians.value,
        priceLists: priceLists.value,
        eurRate: eurRate.value,
        partsCatalog: partsCatalog.value.slice(0, 1200)
      }))
    } catch (_) {}
  }

  const ensureInitialized = async () => {
    if (isInitialized.value) return
    const hydrated = hydrateFromLocalCache()
    if (hydrated) {
      isInitialized.value = true
    }

    if (inflightInit) return hydrated ? Promise.resolve() : inflightInit

    if (!hydrated) isLoadingInit.value = true

    inflightInit = (async () => {
      try {
        if (isGasEnv()) {
          const res = await runGas('getReportGeneratorInitData')
          if (res && res.success) {
            technicians.value = res.technicians || []
            priceLists.value = res.priceLists || {}
            eurRate.value = Number(res.eurRate) || 4.30
            partsCatalog.value = res.partsCatalog || []
            if (res.today) today.value = res.today
            isInitialized.value = true
            persistInitCache()
          }
        } else {
          const techStore = useTechniciansStore()
          const fromStore = (techStore.technicians || []).map(t => t?.name).filter(Boolean)
          technicians.value = fromStore.length > 0
            ? fromStore
            : ['Andrzej Kusoski', 'Bartosz Poprawski', 'Jakub Fugiel', 'Michał Stępień', 'Paweł Borowiecki']
          priceLists.value = FALLBACK_PRICELISTS
          partsCatalog.value = FALLBACK_PARTS
          isInitialized.value = true
        }
      } catch (e) {
        console.error('[useReportsStore] Błąd inicjalizacji danych generatora raportów:', e)
      } finally {
        isLoadingInit.value = false
        inflightInit = null
      }
    })()

    return hydrated ? Promise.resolve() : inflightInit
  }

  // Pobranie indeksu wygenerowanych protokołów PDF dla wierszy w tabelach zgłoszeń
  const fetchTicketReportsIndex = async (force = false) => {
    if (!force && Object.keys(reportsByTicket.value).length > 0) return reportsByTicket.value
    if (!isGasEnv()) return reportsByTicket.value
    if (inflightIndex) return inflightIndex

    inflightIndex = (async () => {
      try {
        const res = await runGas('getTicketReportsIndex')
        if (res && res.success && res.byKey) {
          reportsByTicket.value = res.byKey
        }
      } catch (_) {} finally {
        inflightIndex = null
      }
      return reportsByTicket.value
    })()

    return inflightIndex
  }

  const registerLocalReportEntry = (keys = [], entry = {}) => {
    if (!entry.pdfUrl) return
    const nextMap = { ...reportsByTicket.value }
    keys.forEach(rawKey => {
      const k = String(rawKey || '').replace(/^#/, '').trim().toLowerCase()
      if (!k || k === '-') return
      const existing = Array.isArray(nextMap[k]) ? [...nextMap[k]] : []
      if (!existing.some(x => x.pdfUrl === entry.pdfUrl)) {
        existing.unshift(entry)
        nextMap[k] = existing
      }
    })
    reportsByTicket.value = nextMap
  }

  const fetchOrderContext = async (queryPayload) => {
    isFetchingOrder.value = true
    try {
      if (isGasEnv()) {
        return await runGas('getReportOrderContext', queryPayload)
      }

      // Czysty fallback oparty na otwartych danych z pamięci aplikacji
      const q = String(typeof queryPayload === 'object' ? (queryPayload.query || queryPayload.ticketId || queryPayload.qpId) : queryPayload || '').replace(/^#/, '').trim()
      const qLow = q.toLowerCase()
      const ticketsStore = useTicketsStore()
      const mapStore = useMapStore()

      const matchedTicket = (ticketsStore.tickets || []).find(t =>
        [t.id, t.ticket_code, t.ticket_number, t.ekoen_code, t.qp_id].filter(Boolean).some(v => String(v).toLowerCase() === qLow)
      )
      const qpCandidate = matchedTicket?.qp_id || matchedTicket?.station_id || (q.toUpperCase().startsWith('QP') ? q.toUpperCase() : '')
      const matchedStation = (mapStore.stations || []).find(s =>
        qpCandidate && String(s.public_id || '').toUpperCase().startsWith(qpCandidate.toUpperCase())
      )

      if (!matchedTicket && !matchedStation) {
        return { success: false, message: `Nie odnaleziono zlecenia ani stacji: ${q}` }
      }

      const isEko = String(matchedTicket?.ekoen_code || matchedTicket?.ticket_number || q).toUpperCase().startsWith('EE_')
      return {
        success: true,
        isEkoenOrder: isEko,
        orderId: matchedTicket?.ticket_code || matchedTicket?.ticket_number || q,
        ekoId: isEko ? (matchedTicket?.ekoen_code || matchedTicket?.ticket_number || q) : '',
        qpNumber: qpCandidate || matchedStation?.public_id || '',
        client: matchedTicket?.client || matchedStation?.client_id || 'EKOEN',
        operator: matchedTicket?.client || matchedStation?.client_id || 'EKOEN',
        location: [matchedStation?.city || matchedTicket?.city, matchedStation?.street || matchedTicket?.address].filter(Boolean).join(', '),
        stationModel: matchedStation?.model || matchedTicket?.product || 'Axon Easy 180',
        power: '',
        prodYear: '',
        connectors: '2x CCS Combo 2',
        description: matchedTicket?.description || '',
        diagnosis: matchedTicket?.raw_diagnoza || '',
        visitDate: today.value,
        visitType: 'Pierwsza wizyta',
        prefilledParts: [],
        settlementHistory: { found: false }
      }
    } catch (err) {
      return { success: false, message: err?.message || String(err) }
    } finally {
      isFetchingOrder.value = false
    }
  }

  const verifyTechPin = async (techName, pin) => {
    const cacheKey = `${String(techName || '').trim().toLowerCase()}|${String(pin || '').trim()}`
    if (verifiedSessionPins.has(cacheKey)) {
      return verifiedSessionPins.get(cacheKey)
    }

    if (!isGasEnv()) {
      if (String(pin).trim().length === 4) {
        const okRes = {
          success: true,
          hasSignature: true,
          uprE: 'E1/0412/24',
          uprD: 'D1/0413/24',
          certNumber: 'AIST-EKO-01'
        }
        verifiedSessionPins.set(cacheKey, okRes)
        return okRes
      }
      return { success: false, message: 'Nieprawidłowy kod PIN' }
    }

    const res = await runGas('verifyReportTechPin', techName, pin)
    if (res && res.success) {
      verifiedSessionPins.set(cacheKey, res)
    }
    return res
  }

  const previewReportPdf = async (formData) => {
    isGeneratingPreview.value = true
    try {
      if (!isGasEnv()) {
        return {
          success: false,
          isDevLocal: true,
          fileName: `${formData.docType || 'Raport'}_${formData.qpNumber || 'QP'}.pdf`
        }
      }
      return await runGas('previewServiceReportPdf', formData)
    } catch (err) {
      return { success: false, message: err?.message || String(err) }
    } finally {
      isGeneratingPreview.value = false
    }
  }

  const commitReportPdf = async (formData) => {
    isCommitting.value = true
    try {
      if (!isGasEnv()) {
        const localName = `[RAPORT_1]_${formData.orderId || formData.qpNumber || 'EKOEN'}.pdf`
        return {
          success: true,
          visitNr: 1,
          fileName: localName,
          pdfUrl: '',
          message: `Przygotowano raport (${localName}).`
        }
      }

      const res = await runGas('commitServiceReportPdf', formData)
      if (res && res.success && res.pdfUrl) {
        registerLocalReportEntry(
          [formData.orderId, formData.ekoId, formData.internalTicketId],
          {
            id: res.reportId || `REP_${Date.now()}`,
            docType: formData.docType || 'STANDARD',
            visitNr: res.visitNr || 1,
            date: formData.date || today.value,
            fileName: res.fileName || 'Raport.pdf',
            pdfUrl: res.pdfUrl,
            folderUrl: res.folderUrl || ''
          }
        )
      }
      return res
    } catch (err) {
      return { success: false, message: err?.message || String(err) }
    } finally {
      isCommitting.value = false
    }
  }

  // Natychmiastowy (0 ms) zapis rozliczenia z kolejką FIFO w tle (brak blokady po wygenerowaniu PDF)
  const saveReportSettlement = async (settlementPayload) => {
    const mode = String(settlementPayload.settlementMode || 'EEP').toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
    const isFinal = Boolean(settlementPayload.markAsFinalSettled)
    const finalStatus = isFinal ? 'Rozliczone' : 'Wstępnie rozliczone'
    const finalState = isFinal ? 'SETTLED' : 'PRE_SETTLED'

    let calcEur = 0
    if (mode === 'EEP') {
      ;(settlementPayload.selectedActions || []).forEach(a => {
        calcEur += (Number(a.itemPrice) || 0) * Math.max(1, Number(a.qty) || 1)
      })
      if (settlementPayload.travelType === 'FIXED_EEP') calcEur += 120
      else if (settlementPayload.travelType === 'MANUAL') calcEur += Number(settlementPayload.manualTravelEur) || 0
      else if (settlementPayload.travelType === 'KM') {
        calcEur += (Number(settlementPayload.travelKm) || 0) * (Number(settlementPayload.travelRate) || 0)
      }
      calcEur += (Number(settlementPayload.rbhHours) || 0) * (Number(settlementPayload.rbhRate) || 0)
    }

    const calcPln = Number(settlementPayload.totalPln) || 0
    const amountLabel = mode === 'EKOEN' ? `${calcPln.toFixed(2)} PLN` : `${calcEur.toFixed(2)} €`

    // 1. Natychmiastowa aktualizacja powiązanych store'ów w pamięci (0 ms)
    try {
      const billingsStore = useBillingsStore()
      const offersStore = useOffersStore()
      const refId = String(settlementPayload.orderId || settlementPayload.ekoId || '').replace(/^#/, '').trim()

      if (refId && Array.isArray(billingsStore.billings)) {
        const bIdx = billingsStore.billings.findIndex(b =>
          [b.id, b.ticket_id, b.ticket_code].filter(Boolean).some(k => String(k).replace(/^#/, '').toLowerCase() === refId.toLowerCase())
        )
        if (bIdx > -1) {
          billingsStore.billings[bIdx] = {
            ...billingsStore.billings[bIdx],
            ticket_status: finalStatus,
            billing_state: finalState,
            total_eur: mode === 'EEP' ? calcEur.toFixed(2) : '0.00',
            report_url: settlementPayload.reportUrl || billingsStore.billings[bIdx].report_url || ''
          }
        }
      }

      if (refId && Array.isArray(offersStore.offers)) {
        offersStore.offers.forEach(o => {
          const toks = String(o.ticket_ids || '').toLowerCase().split(/[,;\s]+/)
          if (toks.includes(refId.toLowerCase())) {
            o.settlementText = `W rozliczeniach (${finalStatus}) • ${amountLabel}`
            if (settlementPayload.reportUrl) o.hasReport = true
          }
        })
      }
    } catch (_) {}

    const optimisticResult = {
      success: true,
      visitLabel: 'I',
      ticket_status: finalStatus,
      billing_state: finalState,
      amountLabel,
      message: `Zapisano rozliczenie (${finalStatus} • ${amountLabel})`
    }

    if (!isGasEnv()) {
      return optimisticResult
    }

    // 2. Zapis do Arkusza Google w kolejce 'billings' w tle
    const plain = JSON.parse(JSON.stringify(settlementPayload))
    enqueueSyncTask('billings', () => runGas('saveSettlementFromReportGenerator', plain)).catch(err => {
      console.error('[useReportsStore] Błąd zapisu rozliczenia w tle:', err)
    })

    return optimisticResult
  }

  return {
    technicians,
    priceLists,
    eurRate,
    partsCatalog,
    reportsByTicket,
    today,
    isInitialized,
    isLoadingInit,
    isFetchingOrder,
    isGeneratingPreview,
    isCommitting,
    isSavingSettlement,
    reportDraftsByTicket,
    saveReportDraftForTicket,
    getReportDraftForTicket,
    ensureInitialized,
    fetchTicketReportsIndex,
    registerLocalReportEntry,
    fetchOrderContext,
    verifyTechPin,
    previewReportPdf,
    commitReportPdf,
    saveReportSettlement
  }
})