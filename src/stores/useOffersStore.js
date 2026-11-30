import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { enqueueSyncTask } from '../composables/useModalIntelligence'

const DEV_OFFERS_KEY = 'ekoen_dev_sys_offers_v1'
const DEV_CATALOG_KEY = 'ekoen_dev_sys_offer_catalog_v1'

const DEFAULT_DEV_CATALOG = [
  { id: 'SRV_001', item_type: 'SERVICE', code: 'SRV-001', name: 'Usługa logistyczna', unit_price_pln: 350 },
  { id: 'SRV_002', item_type: 'SERVICE', code: 'SRV-002', name: 'Diagnoza zdalna', unit_price_pln: 300 },
  { id: 'SRV_003', item_type: 'SERVICE', code: 'SRV-003', name: 'Diagnoza i naprawa na miejscu*', unit_price_pln: 900 },
  { id: 'SRV_004', item_type: 'SERVICE', code: 'SRV-004', name: 'Naprawa po diagnozie / kontynuacja zlecenia', unit_price_pln: 300 },
  { id: 'SRV_005', item_type: 'SERVICE', code: 'SRV-005', name: 'Wymiana/Instalacja CCS z zarobieniem przewodu', unit_price_pln: 450 },
  { id: 'SRV_006', item_type: 'SERVICE', code: 'SRV-006', name: 'Wymiana/Instalacja CCS złożenie (gotowy do instalacji)', unit_price_pln: 450 },
  { id: 'SRV_007', item_type: 'SERVICE', code: 'SRV-007', name: 'Modernizacja Chademo na CCS', unit_price_pln: 26750 },
  { id: 'SRV_008', item_type: 'SERVICE', code: 'SRV-008', name: 'Dołożenie kompensatora mocy biernej', unit_price_pln: 27000 },
  { id: 'SRV_009', item_type: 'SERVICE', code: 'SRV-009', name: 'Instalacja: Ładowarka DC All-in-one (1.0/1.2/1.3)', unit_price_pln: 4200 },
  { id: 'SRV_010', item_type: 'SERVICE', code: 'SRV-010', name: 'Instalacja: Ładowarka Power Unit (SIDE)', unit_price_pln: 4600 },
  { id: 'SRV_011', item_type: 'SERVICE', code: 'SRV-011', name: 'Instalacja: User Unit', unit_price_pln: 2000 },
  { id: 'SRV_012', item_type: 'SERVICE', code: 'SRV-012', name: 'Pomiary UDT', unit_price_pln: 1200 },
  { id: 'SRV_013', item_type: 'SERVICE', code: 'SRV-013', name: 'Uruchomienie stacji', unit_price_pln: 1600 },
  { id: 'SRV_014', item_type: 'SERVICE', code: 'SRV-014', name: 'Uruchomienie: DC All-in-One (1.0/1.2/1.3) / Side + UserUnit', unit_price_pln: 1600 },
  { id: 'SRV_015', item_type: 'SERVICE', code: 'SRV-015', name: 'Uruchomienie: Dodatkowy UserUnit', unit_price_pln: 200 },
  { id: 'SRV_016', item_type: 'SERVICE', code: 'SRV-016', name: 'Instalacja (pomiary+uruch.): Ładowarka DC All-in-One (1.0/1.2/1.3)', unit_price_pln: 5600 },
  { id: 'SRV_017', item_type: 'SERVICE', code: 'SRV-017', name: 'Instalacja (pomiary+uruch.): Ładowarka Power Unit (SIDE)', unit_price_pln: 6000 },
  { id: 'SRV_018', item_type: 'SERVICE', code: 'SRV-018', name: 'Instalacja (pomiary+uruch.): User Unit', unit_price_pln: 2850 },
  { id: 'SRV_019', item_type: 'SERVICE', code: 'SRV-019', name: 'Przegląd roczny 1-20 stacji (DC All-in-One/PANTO)', unit_price_pln: 2500 },
  { id: 'SRV_020', item_type: 'SERVICE', code: 'SRV-020', name: 'Przegląd roczny 21+ stacji (DC All-in-One/PANTO)', unit_price_pln: 2300 }
]

const parseGasResponse = (res) => {
  if (typeof res === 'string') {
    try { return JSON.parse(res) } catch (_) { return { success: false, error: res } }
  }
  return res || { success: false, error: 'Pusta odpowiedź serwera' }
}

const isOfferArchived = (o) => {
  if (!o) return false
  const stOff = String(o.status_offer || '').toUpperCase()
  const stEx = String(o.status_exec || '').toUpperCase()
  const stBill = String(o.status_billing || '').toUpperCase()
  if (stOff === 'ANULOWANE' || stEx === 'ANULOWANE') return true
  if (stEx === 'ZREALIZOWANO' && stBill === 'ROZLICZONE') return true
  return false
}

const formatPlnStr = (num) =>
  (Number(num) || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'

export const useOffersStore = defineStore('offers', () => {
  const auth = useAuthStore()

  const offers = ref([])
  const catalog = ref([])
  const clients = ref([])
  const warehouseParts = ref([])

  const nextSeq = ref(1)
  const currentYear = ref(new Date().getFullYear())
  const baseOfferNumber = ref(`OES/001/${new Date().getFullYear()}`)
  const today = ref(new Date().toISOString().split('T')[0])

  const isLoading = ref(false)
  const isSaving = ref(false)
  const error = ref('')
  const hasLoaded = ref(false)

  let inflightFetchPromise = null
  let activeWriteJobs = 0
  let reconcileTimer = null
  const idAliasMap = new Map() // mapuje tymczasowe ID szkiców na docelowe ID z GAS

  const resolveOfferId = (id) => idAliasMap.get(id) || id

  const pendingOpenOfferId = ref(null)
  const pendingDraftFromTicket = ref(null)

  const kpiStats = computed(() => {
    let billedSum = 0
    let acceptedSum = 0
    let activeCount = 0
    let draftsCount = 0
    let collectiveCount = 0
    let flaggedCount = 0
    let archiveCount = 0
    let readyToBillCount = 0
    let missingReportCount = 0

    offers.value.forEach(o => {
      const archived = isOfferArchived(o)
      if (archived) {
        archiveCount++
      } else {
        activeCount++
        if (!o.offer_number || o.offer_number === '-' || o.status_offer === 'PRZYGOTOWANIE') {
          draftsCount++
        }
      }
      if (o.is_flagged) flaggedCount++

      if (o.status_offer === 'ANULOWANE' || o.status_exec === 'ANULOWANE') return

      const hasRep = Boolean(o.hasReport || (o.visitReports && o.visitReports.length > 0))
      if (o.status_billing === 'NIEROZLICZONE' && hasRep) readyToBillCount++
      if (o.status_exec === 'ZREALIZOWANO' && !hasRep) missingReportCount++
      if (o.is_collective && o.status_billing !== 'ROZLICZONE') collectiveCount++

      const amt = Number(o.total_netto) || 0
      if (o.status_billing === 'PRZEKAZANE DO FV' || o.status_billing === 'ROZLICZONE') {
        billedSum += amt
      } else if (o.status_offer === 'ZAAKCEPTOWANA') {
        acceptedSum += amt
      }
    })

    return {
      billedSum,
      acceptedSum,
      activeCount,
      draftsCount,
      collectiveCount,
      flaggedCount,
      archiveCount,
      readyToBillCount,
      missingReportCount
    }
  })

  const isGasEnv = () => typeof google !== 'undefined' && google.script && google.script.run

  const runGas = (fnName, ...args) => {
    return new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(res => resolve(parseGasResponse(res)))
        .withFailureHandler(err => reject(err))
        [fnName](...args)
    })
  }

  const PROD_OFFERS_CACHE_KEY = 'CACHE_OFFERS_SNAPSHOT_V1'

  const persistDevCache = () => {
    try {
      localStorage.setItem(DEV_OFFERS_KEY, JSON.stringify(offers.value))
      localStorage.setItem(DEV_CATALOG_KEY, JSON.stringify(catalog.value))
    } catch (_) {}
  }

  const persistProdSnapshot = () => {
    try {
      localStorage.setItem(PROD_OFFERS_CACHE_KEY, JSON.stringify({
        offers: offers.value.slice(0, 600),
        catalog: catalog.value,
        clients: clients.value.slice(0, 500),
        warehouseParts: warehouseParts.value.slice(0, 800),
        nextSeq: nextSeq.value,
        currentYear: currentYear.value,
        baseOfferNumber: baseOfferNumber.value
      }))
    } catch (_) {}
  }

  const hydrateProdSnapshot = () => {
    if (hasLoaded.value || offers.value.length > 0) return false
    try {
      const raw = localStorage.getItem(PROD_OFFERS_CACHE_KEY)
      if (!raw) return false
      const snap = JSON.parse(raw)
      if (Array.isArray(snap.offers)) offers.value = snap.offers
      if (Array.isArray(snap.catalog) && snap.catalog.length) catalog.value = snap.catalog
      if (Array.isArray(snap.clients)) clients.value = snap.clients
      if (Array.isArray(snap.warehouseParts)) warehouseParts.value = snap.warehouseParts
      if (snap.nextSeq) nextSeq.value = snap.nextSeq
      if (snap.currentYear) currentYear.value = snap.currentYear
      if (snap.baseOfferNumber) baseOfferNumber.value = snap.baseOfferNumber
      return offers.value.length > 0
    } catch (_) {
      return false
    }
  }

  const bumpLocalSequence = () => {
    nextSeq.value = (Number(nextSeq.value) || 1) + 1
    baseOfferNumber.value = `OES/${String(nextSeq.value).padStart(3, '0')}/${currentYear.value}`
  }

  // Cicha synchronizacja wzbogaconych relacji (wizyty/zgłoszenia) dopiero gdy kolejka zapisu jest pusta
  const scheduleSilentReconcile = () => {
    if (!isGasEnv()) return
    clearTimeout(reconcileTimer)
    reconcileTimer = setTimeout(() => {
      if (activeWriteJobs === 0) {
        fetchOffersData(true)
      }
    }, 1200)
  }

  const fetchOffersData = async (silent = false) => {
    const hadInstantCache = hydrateProdSnapshot()
    if (silent && activeWriteJobs > 0) return Promise.resolve()
    if (inflightFetchPromise) return inflightFetchPromise

    if (!silent && !hasLoaded.value && !hadInstantCache) isLoading.value = true
    if (!silent) error.value = ''

    inflightFetchPromise = (async () => {
      try {
        if (isGasEnv()) {
          const res = await runGas('getOffersData')
          if (!res.success) throw new Error(res.error || 'Błąd pobierania ofert')

          if (activeWriteJobs === 0) {
            offers.value = res.offers || []
            catalog.value = res.catalog || []
          }
          warehouseParts.value = res.warehouseParts || []
          clients.value = res.clients || []
          nextSeq.value = res.nextSeq || 1
          currentYear.value = res.currentYear || new Date().getFullYear()
          baseOfferNumber.value = res.baseOfferNumber || `OES/001/${currentYear.value}`
          today.value = res.today || new Date().toISOString().split('T')[0]
          hasLoaded.value = true
          persistProdSnapshot()
        } else {
          const apiUrl = import.meta.env?.VITE_GAS_API_URL || ''
          if (apiUrl) {
            const resp = await fetch(`${apiUrl}?action=getOffersData`)
            const res = await resp.json()
            if (res.success) {
              if (activeWriteJobs === 0) {
                offers.value = res.offers || []
                catalog.value = res.catalog || []
              }
              warehouseParts.value = res.warehouseParts || []
              clients.value = res.clients || []
              nextSeq.value = res.nextSeq || 1
              currentYear.value = res.currentYear || new Date().getFullYear()
              baseOfferNumber.value = res.baseOfferNumber || `OES/001/${currentYear.value}`
              today.value = res.today || new Date().toISOString().split('T')[0]
              hasLoaded.value = true
              return
            }
          }

          const savedOff = localStorage.getItem(DEV_OFFERS_KEY)
          const savedCat = localStorage.getItem(DEV_CATALOG_KEY)
          offers.value = savedOff ? JSON.parse(savedOff) : []
          catalog.value = savedCat ? JSON.parse(savedCat) : [...DEFAULT_DEV_CATALOG]
          nextSeq.value = offers.value.length + 1
          baseOfferNumber.value = `OES/${String(nextSeq.value).padStart(3, '0')}/${currentYear.value}`
          hasLoaded.value = true
        }
      } catch (err) {
        if (!silent) error.value = err?.message || String(err)
        console.error('fetchOffersData error:', err)
      } finally {
        isLoading.value = false
        inflightFetchPromise = null
      }
    })()

    return inflightFetchPromise
  }

  const ensureOffersLoaded = () => {
    if (hasLoaded.value) return Promise.resolve()
    return fetchOffersData(true)
  }

  // 1. SZYBKA PROŚBA / SZKIC ROBOCZY (0 ms UI + KOLEJKA FIFO)
  const requestOfferFromTicket = async (payload) => {
    if (!auth.offerPermissions.canRequestFromTicket) {
      return { success: false, error: 'Brak uprawnień do zgłaszania prośby o ofertę.' }
    }

    const fullPayload = {
      ...payload,
      requested_by: payload.requested_by || auth.user?.username || 'Serwis'
    }

    const tempId = `OFF_TMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const nowIso = new Date().toISOString()

    const optimisticRec = {
      id: tempId,
      offer_number: '-',
      seq_num: 0,
      offer_date: today.value,
      monthKey: today.value.slice(0, 7),
      valid_until: '14 dni',
      status_offer: 'PRZYGOTOWANIE',
      status_exec: 'OCZEKUJE',
      status_billing: 'NIEROZLICZONE',
      is_collective: Boolean(fullPayload.is_collective),
      is_flagged: false,
      client_id: fullPayload.client_id || '',
      client_name: fullPayload.client_name || 'EKOEN',
      client_nip: fullPayload.client_nip || '',
      client_address: fullPayload.client_address || '',
      client_contact: fullPayload.client_contact || '',
      station_qp: fullPayload.station_qp || '',
      station_location: fullPayload.station_location || '',
      ticket_ids: fullPayload.ticket_ids || fullPayload.ticket_id || '',
      ticket_module: fullPayload.ticket_module || 'axon',
      eep_order: fullPayload.eep_order || '',
      project_name: fullPayload.project_name || fullPayload.subject || '',
      description: fullPayload.description || '',
      internal_notes: fullPayload.internal_notes || '',
      total_netto: 0,
      amountStr: '0,00 zł',
      snapshot: null,
      pdf_url: '',
      folder_id: '',
      requested_by: fullPayload.requested_by,
      author: fullPayload.author || fullPayload.requested_by,
      created_at: nowIso,
      updated_at: nowIso,
      linkedTickets: [],
      scheduledVisits: [],
      visitReports: [],
      hasReport: false,
      settlementText: ''
    }

    offers.value.unshift(optimisticRec)

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, id: tempId }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const res = await runGas('requestOfferFromTicket', fullPayload)
      if (res?.success && res.id) {
        idAliasMap.set(tempId, res.id)
        const hit = offers.value.find(o => o.id === tempId)
        if (hit) hit.id = res.id
      }
      return res
    }, {
      onRollback: () => {
        offers.value = offers.value.filter(o => o.id !== tempId)
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return { success: true, id: tempId }
  }

  // Pomocniczy konstruktor rekordu optymistycznego dla saveOffer i generatePdf
  const upsertOptimisticOffer = (enriched) => {
    const recId = resolveOfferId(enriched.id) || `OFF_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const existingIdx = offers.value.findIndex(o => o.id === recId || (enriched.id && o.id === enriched.id))
    const prevSnapshotCopy = existingIdx > -1 ? JSON.parse(JSON.stringify(offers.value[existingIdx])) : null

    let parsedSnap = prevSnapshotCopy?.snapshot || null
    if (enriched.snapshot_json) {
      if (typeof enriched.snapshot_json === 'string') {
        try { parsedSnap = JSON.parse(enriched.snapshot_json) } catch (_) {}
      } else if (typeof enriched.snapshot_json === 'object') {
        parsedSnap = enriched.snapshot_json
      }
    }

    const amt = Number(enriched.total_netto) || 0
    const offerDate = enriched.offer_date || today.value
    const isDraftSave = Boolean(enriched.saveAsDraft)
    const offerNum = isDraftSave
      ? '-'
      : (enriched.offer_number || prevSnapshotCopy?.offer_number || baseOfferNumber.value)

    if (!isDraftSave && enriched.assignNewNumber) {
      bumpLocalSequence()
    }

    const merged = {
      ...(prevSnapshotCopy || {
        status_exec: 'OCZEKUJE',
        status_billing: 'NIEROZLICZONE',
        is_flagged: false,
        pdf_url: '',
        folder_id: '',
        linkedTickets: [],
        scheduledVisits: [],
        visitReports: [],
        hasReport: false,
        settlementText: ''
      }),
      ...enriched,
      id: recId,
      offer_number: offerNum,
      offer_date: offerDate,
      monthKey: String(offerDate).slice(0, 7),
      status_offer: String(enriched.status_offer || prevSnapshotCopy?.status_offer || 'OCZEKUJE NA AKCEPTACJE').toUpperCase(),
      is_collective: Boolean(enriched.is_collective),
      total_netto: amt,
      amountStr: formatPlnStr(amt),
      snapshot: parsedSnap,
      updated_at: new Date().toISOString()
    }

    if (existingIdx > -1) offers.value[existingIdx] = merged
    else offers.value.unshift(merged)

    return { recId, merged, prevSnapshotCopy, wasExisting: existingIdx > -1 }
  }

  // 2. ZAPIS OFERTY BEZ PDF (0 ms UI + KOLEJKA FIFO)
  const saveOffer = async (payload) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do zapisu oferty.' }
    }

    const enriched = {
      ...payload,
      author: payload.author || auth.user?.username || 'Biuro EKOEN'
    }

    const { recId, merged, prevSnapshotCopy, wasExisting } = upsertOptimisticOffer(enriched)

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, id: recId, offer_number: merged.offer_number }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const res = await runGas('saveOfferRecord', { ...enriched, id: resolveOfferId(recId) })
      if (res?.success) {
        const target = offers.value.find(o => o.id === recId || o.id === res.id)
        if (target) {
          if (res.id && res.id !== recId) {
            idAliasMap.set(recId, res.id)
            target.id = res.id
          }
          if (res.offer_number) target.offer_number = res.offer_number
          if (res.seq_num) target.seq_num = res.seq_num
        }
      }
      return res
    }, {
      onRollback: () => {
        if (wasExisting && prevSnapshotCopy) {
          const idx = offers.value.findIndex(o => o.id === recId)
          if (idx > -1) offers.value[idx] = prevSnapshotCopy
        } else {
          offers.value = offers.value.filter(o => o.id !== recId)
        }
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return { success: true, id: recId, offer_number: merged.offer_number }
  }

  // 3. EDYCJA KOMÓRKI W TABELI (0 ms UI + KOLEJKA FIFO)
  const updateOfferField = async (offerId, fieldName, value) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do edycji oferty.' }
    }

    const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
    const prevValue = target ? target[fieldName] : undefined
    const prevAmountStr = target ? target.amountStr : undefined

    if (target) {
      if (fieldName === 'is_collective') target.is_collective = (value === 'TAK' || value === true)
      else if (fieldName === 'is_flagged') target.is_flagged = (value === 'TAK' || value === true)
      else if (fieldName === 'total_netto') {
        const num = parseFloat(String(value).replace(/\s/g, '').replace(',', '.')) || 0
        target.total_netto = num
        target.amountStr = formatPlnStr(num)
      } else {
        target[fieldName] = value
      }
    }

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', () => runGas('updateOfferCell', resolveOfferId(offerId), fieldName, value), {
      onRollback: () => {
        if (target && prevValue !== undefined) {
          target[fieldName] = prevValue
          if (prevAmountStr !== undefined) target.amountStr = prevAmountStr
        }
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
    })

    return { success: true }
  }

  const toggleCollective = (offerId) => {
    const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
    if (!target) return
    return updateOfferField(target.id, 'is_collective', !target.is_collective ? 'TAK' : 'NIE')
  }

  const toggleFlag = (offerId) => {
    const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
    if (!target) return
    return updateOfferField(target.id, 'is_flagged', !target.is_flagged ? 'TAK' : 'NIE')
  }

  // 4. CENNIK USŁUG I CZĘŚCI (0 ms UI + KOLEJKA FIFO)
  const saveCatalogItem = async (item) => {
    if (!auth.offerPermissions.canEditCatalog) {
      return { success: false, error: 'Brak uprawnień do edycji katalogu.' }
    }
    const id = item.id || ((item.item_type === 'PART' ? 'PRT_' : 'SRV_') + Date.now())
    const idx = catalog.value.findIndex(c => c.id === id)
    const prevItem = idx > -1 ? { ...catalog.value[idx] } : null
    const entry = {
      id,
      item_type: String(item.item_type || 'SERVICE').toUpperCase(),
      code: item.code || '',
      name: item.name || '',
      unit_price_pln: Number(item.unit_price_pln) || 0
    }

    if (idx > -1) catalog.value[idx] = entry
    else catalog.value.push(entry)

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, id }
    }

    activeWriteJobs++
    enqueueSyncTask('offers_catalog', () => runGas('saveOfferCatalogItem', entry), {
      onRollback: () => {
        if (prevItem) {
          const rIdx = catalog.value.findIndex(c => c.id === id)
          if (rIdx > -1) catalog.value[rIdx] = prevItem
        } else {
          catalog.value = catalog.value.filter(c => c.id !== id)
        }
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
    })

    return { success: true, id }
  }

  const deleteCatalogItem = async (itemId) => {
    if (!auth.offerPermissions.canEditCatalog) {
      return { success: false, error: 'Brak uprawnień do edycji katalogu.' }
    }
    const prevList = [...catalog.value]
    catalog.value = catalog.value.filter(c => c.id !== itemId)

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true }
    }

    activeWriteJobs++
    enqueueSyncTask('offers_catalog', () => runGas('deleteOfferCatalogItem', itemId), {
      onRollback: () => { catalog.value = prevList }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
    })

    return { success: true }
  }

  // 5. PODGLĄD I GENEROWANIE OFICJALNEGO PDF NA DYSKU GOOGLE
  const previewPdf = async (formData) => {
    if (!auth.offerPermissions.canGeneratePdf) {
      return { success: false, error: 'Brak uprawnień do generowania podglądu PDF.' }
    }
    if (!isGasEnv()) {
      return { success: false, error: 'Podgląd PDF działa bezpośrednio w środowisku Google Apps Script.' }
    }
    return await runGas('previewOfferPdf', formData)
  }

  const generatePdf = async (formData) => {
    if (!auth.offerPermissions.canGeneratePdf) {
      return { success: false, error: 'Brak uprawnień do generowania oferty PDF.' }
    }
    isSaving.value = true
    try {
      const enriched = {
        ...formData,
        author: formData.author || auth.user?.username || 'Biuro EKOEN'
      }

      if (!isGasEnv()) {
        const saved = await saveOffer(enriched)
        return { ...saved, pdfUrl: '', note: 'Zapisano lokalnie.' }
      }

      const { recId, prevSnapshotCopy, wasExisting } = upsertOptimisticOffer(enriched)
      activeWriteJobs++

      try {
        const res = await enqueueSyncTask('offers', () =>
          runGas('generateOfferPdf', { ...enriched, id: resolveOfferId(recId) }),
        {
          onRollback: () => {
            if (wasExisting && prevSnapshotCopy) {
              const idx = offers.value.findIndex(o => o.id === recId)
              if (idx > -1) offers.value[idx] = prevSnapshotCopy
            } else {
              offers.value = offers.value.filter(o => o.id !== recId)
            }
          }
        })

        if (res?.success) {
          const hit = offers.value.find(o => o.id === recId || o.id === res.id)
          if (hit) {
            if (res.id) hit.id = res.id
            if (res.offer_number) hit.offer_number = res.offer_number
            if (res.pdfUrl) hit.pdf_url = res.pdfUrl
          }
        }
        return res
      } finally {
        activeWriteJobs = Math.max(0, activeWriteJobs - 1)
        scheduleSilentReconcile()
      }
    } catch (err) {
      return { success: false, error: err?.message || String(err) }
    } finally {
      isSaving.value = false
    }
  }

  // 6. SCALENIE SZKICU DO ISTNIEJĄCEJ OFERTY OES (0 ms UI + KOLEJKA FIFO)
  const mergeOfferIntoExisting = async (draftOfferId, targetOfferId) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do scalania ofert.' }
    }

    const draft = offers.value.find(o => o.id === draftOfferId || o.id === resolveOfferId(draftOfferId))
    const target = offers.value.find(o => o.id === targetOfferId || o.id === resolveOfferId(targetOfferId))
    if (!draft || !target) return { success: false, error: 'Nie znaleziono ofert do scalenia.' }

    const prevDraft = JSON.parse(JSON.stringify(draft))
    const prevTarget = JSON.parse(JSON.stringify(target))

    const tSet = new Set(
      `${target.ticket_ids || ''},${draft.ticket_ids || ''}`
        .split(/[,;\s]+/)
        .map(s => s.trim())
        .filter(Boolean)
    )
    target.ticket_ids = Array.from(tSet).join(', ')

    const curQps = String(target.station_qp || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean)
    const curLocs = String(target.station_location || '').split(/\n+/).map(s => s.trim())
    const draftQps = String(draft.station_qp || '').split(/[\n,;]+/).map(s => s.trim()).filter(Boolean)
    const draftLocs = String(draft.station_location || '').split(/\n+/).map(s => s.trim())

    draftQps.forEach((dq, idx) => {
      if (!curQps.some(cq => cq.toLowerCase() === dq.toLowerCase())) {
        curQps.push(dq)
        const dLoc = draftLocs[idx] || draftLocs[0] || '-'
        curLocs.push(dLoc)
        if (target.snapshot && Array.isArray(target.snapshot.stations)) {
          target.snapshot.stations.push({ qp: dq, location: dLoc, model: '-' })
        }
      }
    })

    if (curQps.length > 0) {
      target.station_qp = curQps.join('\n')
      target.station_location = curLocs.filter(Boolean).join('\n')
    }

    draft.status_offer = 'ANULOWANE'
    draft.status_exec = 'ANULOWANE'
    draft.internal_notes = [`Włączono do oferty: ${target.offer_number}`, draft.internal_notes].filter(Boolean).join(' | ')

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, targetOfferNumber: target.offer_number }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', () =>
      runGas('mergeDraftOfferIntoExisting', resolveOfferId(draftOfferId), resolveOfferId(targetOfferId)),
    {
      onRollback: () => {
        Object.assign(draft, prevDraft)
        Object.assign(target, prevTarget)
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return { success: true, targetOfferNumber: target.offer_number }
  }

  const sendOfferToTickets = async (offerId) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do wysyłania zleceń.' }
    }
    isSaving.value = true
    try {
      const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
      if (!isGasEnv()) {
        if (!target) return { success: false, error: 'Nie znaleziono oferty.' }
        const fakeCode = 'EE_' + String(Math.floor(Math.random() * 900) + 100)
        target.ticket_ids = [target.ticket_ids, fakeCode].filter(Boolean).join(', ')
        persistDevCache()
        return { success: true, ticketNumber: fakeCode, message: `Przypisano zgłoszenie ${fakeCode}` }
      }

      activeWriteJobs++
      try {
        const res = await enqueueSyncTask('offers', () => runGas('sendOfferToTickets', resolveOfferId(offerId)))
        if (res?.success && res.ticketNumber && target) {
          target.ticket_ids = [target.ticket_ids, res.ticketNumber].filter(Boolean).join(', ')
        }
        return res
      } finally {
        activeWriteJobs = Math.max(0, activeWriteJobs - 1)
        scheduleSilentReconcile()
      }
    } catch (err) {
      return { success: false, error: err?.message || String(err) }
    } finally {
      isSaving.value = false
    }
  }

  const getOffersForTicket = (ticketIdOrList) => {
    const rawList = Array.isArray(ticketIdOrList) ? ticketIdOrList : [ticketIdOrList]
    const needles = rawList
      .map(x => String(x || '').replace(/^#/, '').trim().toLowerCase())
      .filter(Boolean)
    if (needles.length === 0) return []

    return offers.value.filter(o => {
      const tokens = String(o.ticket_ids || '')
        .toLowerCase()
        .split(/[,;\s]+/)
        .map(t => t.replace(/^#/, '').trim())
        .filter(Boolean)
      return needles.some(n => tokens.includes(n))
    })
  }

  const fetchOfferCaseFolder = async (offerId) => {
    if (!isGasEnv()) {
      return {
        success: true,
        folderName: 'Podgląd lokalny (Dysk Google dostępny po wdrożeniu)',
        folderUrl: '',
        ofertyFolderUrl: '',
        files: []
      }
    }
    return await runGas('getOfferCaseFolderContents', resolveOfferId(offerId))
  }

  const uploadFileToOfferFolder = async (payload) => {
    if (!isGasEnv()) {
      return { success: false, error: 'Wgrywanie plików na Dysk Google działa w środowisku chmurowym.' }
    }
    const res = await runGas('uploadOfferCaseFile', {
      ...payload,
      offerId: resolveOfferId(payload.offerId)
    })
    if (res && res.success) scheduleSilentReconcile()
    return res
  }

  const openOfferInPanel = (offerId) => {
    pendingOpenOfferId.value = offerId
  }

  const openNewOfferFromTicket = (ticketData) => {
    pendingDraftFromTicket.value = ticketData
  }

  return {
    offers,
    catalog,
    warehouseParts,
    clients,
    nextSeq,
    currentYear,
    baseOfferNumber,
    today,
    isLoading,
    isSaving,
    error,
    kpiStats,
    pendingOpenOfferId,
    pendingDraftFromTicket,
    isOfferArchived,
    fetchOffersData,
    requestOfferFromTicket,
    saveOffer,
    updateOfferField,
    toggleCollective,
    toggleFlag,
    saveCatalogItem,
    deleteCatalogItem,
    mergeOfferIntoExisting,
    sendOfferToTickets,
    fetchOfferCaseFolder,
    uploadFileToOfferFolder,
    previewPdf,
    generatePdf,
    getOffersForTicket,
    openOfferInPanel,
    openNewOfferFromTicket,
    hasLoaded,
    ensureOffersLoaded
  }
})