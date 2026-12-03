import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'
import {
  parseOfferSnapshotSafe,
  normalizeOfferDateIso,
  isAlreadyInitializedOffer,
  computeOfferVersionDiff,
  buildArchivedVersionRecord,
  buildOfferVersionChain
} from '../composables/offerVersioning'

const DEV_OFFERS_KEY = 'ekoen_dev_sys_offers_v1'
const DEV_CATALOG_KEY = 'ekoen_dev_sys_offer_catalog_v1'
const VERSIONS_CACHE_KEY = 'CACHE_OFFER_VERSIONS_V1'
const PROD_OFFERS_CACHE_KEY = 'CACHE_OFFERS_SNAPSHOT_V1'
export const OFFERS_UI_STORAGE_KEY = 'EKOEN_OFFERS_UI'

const VERSIONED_INLINE_FIELDS = new Set(['client_name', 'station_qp', 'station_location', 'total_netto'])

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

const readCachedVersionsMap = () => {
  try {
    return JSON.parse(localStorage.getItem(VERSIONS_CACHE_KEY) || '{}') || {}
  } catch (_) {
    return {}
  }
}

const writeCachedVersionsMap = (mapObj) => {
  try {
    localStorage.setItem(VERSIONS_CACHE_KEY, JSON.stringify(mapObj || {}))
  } catch (_) {}
}

export const useOffersStore = defineStore('offers', () => {
  const auth = useAuthStore()
  const settingsStore = useSettingsStore()

  const readInitialExpandedIds = () => {
    try {
      const saved = JSON.parse(localStorage.getItem(OFFERS_UI_STORAGE_KEY) || '{}') || {}
      return Array.isArray(saved.expanded_offer_ids) ? saved.expanded_offer_ids : []
    } catch (_) {
      return []
    }
  }

  const offers = ref([])
  const catalog = ref([])
  const clients = ref([])
  const warehouseParts = ref([])
  const expandedOfferIds = ref(readInitialExpandedIds())

  // Reaktywny stan inspekcji wersji (przekazywany do OfferCreatorModal w Etapie 3)
  const activeVersionInspection = ref(null)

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
  let writeVersion = 0
  let reconcileTimer = null
  const idAliasMap = new Map()
  const lastInlineSnapshotTsByOffer = new Map()

  const resolveOfferId = (id) => idAliasMap.get(id) || id

  const pendingOpenOfferId = ref(null)
  const pendingDraftFromTicket = ref(null)

  const toggleOfferVersionsAccordion = (offerId) => {
    const idStr = String(offerId || '')
    if (!idStr) return
    const next = [...expandedOfferIds.value]
    const idx = next.indexOf(idStr)
    if (idx > -1) next.splice(idx, 1)
    else next.push(idStr)
    expandedOfferIds.value = next

    try {
      const existing = JSON.parse(localStorage.getItem(OFFERS_UI_STORAGE_KEY) || '{}') || {}
      const updated = { ...existing, expanded_offer_ids: next }
      localStorage.setItem(OFFERS_UI_STORAGE_KEY, JSON.stringify(updated))
      settingsStore.syncModuleState('offersUi', updated, OFFERS_UI_STORAGE_KEY)
    } catch (_) {}
  }

  // Zwraca pełny łańcuch wersji oferty wraz z obliczonym diffem każdego kroku
  const getOfferVersionChain = (offer) => buildOfferVersionChain(offer)

  // Scalanie historii wersji z chmury i lokalnej pamięci podręcznej z listą ofert
  const attachVersionsToOffers = (rawOffersList = [], cloudVersionsArray = null) => {
    const localMap = readCachedVersionsMap()
    const mergedByOfferKey = new Map()

    const pushVer = (key, verObj) => {
      if (!key || !verObj) return
      const hydratedVer = {
        ...verObj,
        version_no: Number(verObj.version_no) || 1,
        data: verObj.data || parseOfferSnapshotSafe(verObj.snapshot_payload_json) || {}
      }
      if (!mergedByOfferKey.has(key)) mergedByOfferKey.set(key, new Map())
      const inner = mergedByOfferKey.get(key)
      const dedupKey = hydratedVer.version_id || `v_${hydratedVer.version_no}`
      inner.set(dedupKey, hydratedVer)
    }

    Object.entries(localMap).forEach(([oId, arr]) => {
      if (Array.isArray(arr)) arr.forEach(v => pushVer(String(oId), v))
    })

    if (Array.isArray(cloudVersionsArray)) {
      cloudVersionsArray.forEach(cv => {
        if (cv?.offer_id) pushVer(String(cv.offer_id), cv)
      })
    }

    const updatedLocalCache = {}
    const enrichedOffers = (rawOffersList || []).map(o => {
      const oid = String(o.id || '')
      const inlineVers = Array.isArray(o.versions) ? o.versions : []
      inlineVers.forEach(iv => pushVer(oid, iv))

      const verMap = mergedByOfferKey.get(oid)
      const versionsDesc = verMap
        ? Array.from(verMap.values())
            .map(v => ({ ...v, author: formatAccountName(v.author) || v.author }))
            .sort((a, b) => (Number(b.version_no) || 0) - (Number(a.version_no) || 0))
        : []

      if (versionsDesc.length > 0) {
        updatedLocalCache[oid] = versionsDesc
      }

      const cleanDate = normalizeOfferDateIso(o.offer_date)
      return {
        ...o,
        author: formatAccountName(o.author) || o.author,
        requested_by: formatAccountName(o.requested_by) || o.requested_by,
        offer_date: cleanDate,
        monthKey: cleanDate ? cleanDate.slice(0, 7) : (o.monthKey || ''),
        versions: versionsDesc,
        current_version_no: versionsDesc.length > 0
          ? Math.max(...versionsDesc.map(v => Number(v.version_no) || 1)) + 1
          : 1
      }
    })

    if (Object.keys(updatedLocalCache).length > 0) {
      writeCachedVersionsMap({ ...localMap, ...updatedLocalCache })
    }

    return enrichedOffers
  }

  const persistSingleOfferVersionsLocal = (offerId, versionsList) => {
    if (!offerId) return
    const currentCache = readCachedVersionsMap()
    currentCache[String(offerId)] = versionsList || []
    writeCachedVersionsMap(currentCache)
  }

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

  const isGasEnv = () => typeof google !== 'undefined' && Boolean(google.script?.run)

  const runGas = (fnName, ...args) => {
    return new Promise((resolve, reject) => {
      if (!isGasEnv()) {
        resolve({ success: true, __mockSkipped: true })
        return
      }
      const runner = google.script.run
        .withSuccessHandler(res => resolve(parseGasResponse(res)))
        .withFailureHandler(err => reject(err))

      const fnRef = runner[fnName]
      if (typeof fnRef !== 'function') {
        resolve({ success: true, __mockSkipped: true })
        return
      }
      fnRef(...args)
    })
  }

  const persistDevCache = () => {
    try {
      localStorage.setItem(DEV_OFFERS_KEY, JSON.stringify(offers.value))
      localStorage.setItem(DEV_CATALOG_KEY, JSON.stringify(catalog.value))
    } catch (_) {}
  }

  const persistProdSnapshot = () => {
    try {
      localStorage.setItem(PROD_OFFERS_CACHE_KEY, JSON.stringify({
        offers: offers.value,
        catalog: catalog.value,
        clients: clients.value,
        warehouseParts: warehouseParts.value,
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
      if (Array.isArray(snap.offers)) offers.value = attachVersionsToOffers(snap.offers, null)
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

  const scheduleSilentReconcile = () => {
    if (!isGasEnv()) return
    clearTimeout(reconcileTimer)
    reconcileTimer = setTimeout(() => {
      if (activeWriteJobs === 0 && !isChannelBusy('offers')) {
        fetchOffersData(true)
      }
    }, 1400)
  }

  const fetchOffersData = async (silent = false) => {
    const hadInstantCache = hydrateProdSnapshot()
    if (silent && (activeWriteJobs > 0 || isChannelBusy('offers'))) return Promise.resolve()
    if (inflightFetchPromise) return inflightFetchPromise

    if (!silent && !hasLoaded.value && !hadInstantCache) isLoading.value = true
    if (!silent) error.value = ''

    const fetchStartVer = writeVersion

    inflightFetchPromise = (async () => {
      try {
        if (isGasEnv()) {
          const [res, verRes] = await Promise.all([
            runGas('getOffersData'),
            runGas('getOfferVersionsExt').catch(() => null)
          ])

          if (!res.success) throw new Error(res.error || 'Błąd pobierania ofert')

          if (activeWriteJobs === 0 && writeVersion === fetchStartVer) {
            const cloudVers = (verRes && verRes.success && Array.isArray(verRes.versions)) ? verRes.versions : null
            offers.value = attachVersionsToOffers(res.offers || [], cloudVers)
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
              if (activeWriteJobs === 0 && writeVersion === fetchStartVer) {
                offers.value = attachVersionsToOffers(res.offers || [], null)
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
          offers.value = attachVersionsToOffers(savedOff ? JSON.parse(savedOff) : [], null)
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

    writeVersion++
    const tempId = `OFF_TMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const fullPayload = {
      ...payload,
      client_req_id: tempId,
      requested_by: formatAccountName(payload.requested_by || auth.user?.username || auth.user?.email) || 'Serwis'
    }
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
      versions: [],
      current_version_no: 1,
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
    persistProdSnapshot()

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
        if (hit) {
          hit.id = res.id
          persistProdSnapshot()
        }
      }
      return res
    }, {
      onRollback: () => {
        writeVersion++
        offers.value = offers.value.filter(o => o.id !== tempId)
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return { success: true, id: tempId }
  }

  // Konstruktor rekordu optymistycznego z automatycznym odkładaniem poprzedniej wersji do akordeonu
  const upsertOptimisticOffer = (enriched) => {
    writeVersion++
    const recId = resolveOfferId(enriched.id) || `OFF_${Date.now()}_${Math.floor(Math.random() * 1000)}`
    const existingIdx = offers.value.findIndex(o => o.id === recId || (enriched.id && o.id === enriched.id))
    const prevSnapshotCopy = existingIdx > -1 ? JSON.parse(JSON.stringify(offers.value[existingIdx])) : null

    let parsedSnap = prevSnapshotCopy?.snapshot || null
    if (enriched.snapshot_json !== undefined) {
      parsedSnap = parseOfferSnapshotSafe(enriched.snapshot_json)
    } else if (enriched.snapshot !== undefined) {
      parsedSnap = parseOfferSnapshotSafe(enriched.snapshot)
    }

    const amt = Number(enriched.total_netto) || 0
    const offerDate = normalizeOfferDateIso(enriched.offer_date) || today.value
    const isDraftSave = Boolean(enriched.saveAsDraft)
    const offerNum = isDraftSave
      ? '-'
      : (enriched.offer_number || prevSnapshotCopy?.offer_number || baseOfferNumber.value)

    if (!isDraftSave && enriched.assignNewNumber) {
      bumpLocalSequence()
    }

    const nextCandidate = {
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

    // WERSJONOWANIE: jeśli edytujemy istniejącą już wycenę i zmieniły się jakiekolwiek dane merytoryczne -> odkładamy poprzednią wersję!
    let newlyArchivedVersion = null
    const existingVersions = Array.isArray(prevSnapshotCopy?.versions) ? [...prevSnapshotCopy.versions] : []

    if (prevSnapshotCopy && isAlreadyInitializedOffer(prevSnapshotCopy)) {
      const diffCheck = computeOfferVersionDiff(nextCandidate, prevSnapshotCopy)
      if (diffCheck.hasDiff) {
        const nextVerNo = existingVersions.length > 0
          ? Math.max(...existingVersions.map(v => Number(v.version_no) || 1)) + 1
          : 1
        newlyArchivedVersion = buildArchivedVersionRecord(
          prevSnapshotCopy,
          nextVerNo,
          enriched.author,
          nextCandidate
        )
        existingVersions.unshift(newlyArchivedVersion)
      }
    }

    nextCandidate.versions = existingVersions
    nextCandidate.current_version_no = existingVersions.length > 0
      ? Math.max(...existingVersions.map(v => Number(v.version_no) || 1)) + 1
      : 1

    if (existingIdx > -1) offers.value[existingIdx] = nextCandidate
    else offers.value.unshift(nextCandidate)

    if (existingVersions.length > 0) {
      persistSingleOfferVersionsLocal(recId, existingVersions)
    }
    persistProdSnapshot()

    return {
      recId,
      merged: nextCandidate,
      prevSnapshotCopy,
      wasExisting: existingIdx > -1,
      newlyArchivedVersion
    }
  }

  // 2. ZAPIS OFERTY BEZ PDF (0 ms UI + WERSJONOWANIE + KOLEJKA FIFO)
  const saveOffer = async (payload) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do zapisu oferty.' }
    }

    const enriched = {
      ...payload,
      author: formatAccountName(payload.author || auth.user?.username || auth.user?.email) || 'Biuro EKOEN'
    }

    const { recId, merged, prevSnapshotCopy, wasExisting, newlyArchivedVersion } = upsertOptimisticOffer(enriched)

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, id: recId, offer_number: merged.offer_number }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const res = await runGas('saveOfferRecord', { ...enriched, id: resolveOfferId(recId) })
      if (res?.success) {
        const finalId = res.id || resolveOfferId(recId)
        const target = offers.value.find(o => o.id === recId || o.id === finalId)
        if (target) {
          if (res.id && res.id !== recId) {
            idAliasMap.set(recId, res.id)
            target.id = res.id
            persistSingleOfferVersionsLocal(res.id, target.versions)
          }
          if (res.offer_number) target.offer_number = res.offer_number
          if (res.seq_num) target.seq_num = res.seq_num
          persistProdSnapshot()
        }
        if (newlyArchivedVersion) {
          await runGas('appendOfferVersionExt', {
            ...newlyArchivedVersion,
            offer_id: finalId
          })
        }
      }
      return res
    }, {
      onRollback: () => {
        writeVersion++
        if (wasExisting && prevSnapshotCopy) {
          const idx = offers.value.findIndex(o => o.id === recId || o.id === resolveOfferId(recId))
          if (idx > -1) offers.value[idx] = prevSnapshotCopy
          persistSingleOfferVersionsLocal(recId, prevSnapshotCopy.versions || [])
        } else {
          offers.value = offers.value.filter(o => o.id !== recId)
        }
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return { success: true, id: recId, offer_number: merged.offer_number }
  }

  // 3. EDYCJA KOMÓRKI W TABELI (0 ms UI + WERSJONOWANIE ZMIAN KWOT/DANYCH + KOLEJKA FIFO)
  const updateOfferField = async (offerId, fieldName, value) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do edycji oferty.' }
    }

    const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
    if (!target) return { success: false, error: 'Nie znaleziono oferty.' }

    const prevFullCopy = JSON.parse(JSON.stringify(target))
    const prevValue = target[fieldName]

    // Sprawdzenie czy wartość faktycznie się zmieniła
    if (fieldName === 'total_netto') {
      const nextNum = parseFloat(String(value).replace(/\s/g, '').replace(',', '.')) || 0
      if (nextNum === (Number(prevValue) || 0)) return { success: true }
    } else if (fieldName !== 'is_collective' && fieldName !== 'is_flagged') {
      if (String(value ?? '').trim() === String(prevValue ?? '').trim()) return { success: true }
    }

    writeVersion++

    if (fieldName === 'is_collective') {
      target.is_collective = (value === 'TAK' || value === true)
    } else if (fieldName === 'is_flagged') {
      target.is_flagged = (value === 'TAK' || value === true)
    } else if (fieldName === 'total_netto') {
      const num = parseFloat(String(value).replace(/\s/g, '').replace(',', '.')) || 0
      target.total_netto = num
      target.amountStr = formatPlnStr(num)
    } else {
      target[fieldName] = value
    }

    // Jeśli w tabeli zmieniono kwotę netto, klienta lub stację na istniejącej ofercie -> zapisujemy poprzednią wersję (z grupowaniem szybkich edycji 25s)
    let inlineArchivedVersion = null
    if (VERSIONED_INLINE_FIELDS.has(fieldName) && isAlreadyInitializedOffer(prevFullCopy)) {
      const nowMs = Date.now()
      const lastInlineMs = lastInlineSnapshotTsByOffer.get(target.id) || 0
      if (nowMs - lastInlineMs > 25000) {
        const existingVersions = Array.isArray(prevFullCopy.versions) ? [...prevFullCopy.versions] : []
        const nextVerNo = existingVersions.length > 0
          ? Math.max(...existingVersions.map(v => Number(v.version_no) || 1)) + 1
          : 1
          inlineArchivedVersion = buildArchivedVersionRecord(
            prevFullCopy,
            nextVerNo,
            formatAccountName(auth.user?.username || auth.user?.email) || 'Biuro EKOEN',
            target
          )
        existingVersions.unshift(inlineArchivedVersion)
        target.versions = existingVersions
        target.current_version_no = nextVerNo + 1
        lastInlineSnapshotTsByOffer.set(target.id, nowMs)
        persistSingleOfferVersionsLocal(target.id, existingVersions)
      }
      target.updated_at = new Date().toISOString()
    }

    persistProdSnapshot()

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const resolvedId = resolveOfferId(offerId)
      const res = await runGas('updateOfferCell', resolvedId, fieldName, value)
      if (res?.success && inlineArchivedVersion) {
        await runGas('appendOfferVersionExt', {
          ...inlineArchivedVersion,
          offer_id: resolvedId
        })
      }
      return res
    }, {
      onRollback: () => {
        writeVersion++
        Object.assign(target, prevFullCopy)
        persistSingleOfferVersionsLocal(target.id, prevFullCopy.versions || [])
        persistProdSnapshot()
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
    persistProdSnapshot()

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
        persistProdSnapshot()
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
    persistProdSnapshot()

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true }
    }

    activeWriteJobs++
    enqueueSyncTask('offers_catalog', () => runGas('deleteOfferCatalogItem', itemId), {
      onRollback: () => {
        catalog.value = prevList
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
    })

    return { success: true }
  }

  // 5. PODGLĄD I GENEROWANIE OFICJALNEGO PDF NA DYSKU GOOGLE (+ WERSJONOWANIE POPRZEDNIEGO PDF)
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
        author: formatAccountName(formData.author || auth.user?.username || auth.user?.email) || 'Biuro EKOEN'
      }

      if (!isGasEnv()) {
        const saved = await saveOffer(enriched)
        return { ...saved, pdfUrl: '', note: 'Zapisano lokalnie.' }
      }

      const { recId, prevSnapshotCopy, wasExisting, newlyArchivedVersion } = upsertOptimisticOffer(enriched)
      activeWriteJobs++

      try {
        const res = await enqueueSyncTask('offers', async () => {
          const pdfRes = await runGas('generateOfferPdf', { ...enriched, id: resolveOfferId(recId) })
          if (pdfRes?.success && newlyArchivedVersion) {
            const finalId = pdfRes.id || resolveOfferId(recId)
            await runGas('appendOfferVersionExt', {
              ...newlyArchivedVersion,
              offer_id: finalId
            })
          }
          return pdfRes
        }, {
          onRollback: () => {
            writeVersion++
            if (wasExisting && prevSnapshotCopy) {
              const idx = offers.value.findIndex(o => o.id === recId || o.id === resolveOfferId(recId))
              if (idx > -1) offers.value[idx] = prevSnapshotCopy
              persistSingleOfferVersionsLocal(recId, prevSnapshotCopy.versions || [])
            } else {
              offers.value = offers.value.filter(o => o.id !== recId)
            }
            persistProdSnapshot()
          }
        })

        if (res?.success) {
          const hit = offers.value.find(o => o.id === recId || o.id === res.id)
          if (hit) {
            if (res.id && res.id !== recId) {
              idAliasMap.set(recId, res.id)
              hit.id = res.id
              persistSingleOfferVersionsLocal(res.id, hit.versions)
            }
            if (res.offer_number) hit.offer_number = res.offer_number
            if (res.pdfUrl) hit.pdf_url = res.pdfUrl
            persistProdSnapshot()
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

  // 6. SCALENIE SZKICU DO ISTNIEJĄCEJ OFERTY OES (0 ms UI + WERSJONOWANIE CELU + KOLEJKA FIFO)
  const mergeOfferIntoExisting = async (draftOfferId, targetOfferId) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do scalania ofert.' }
    }

    const draft = offers.value.find(o => o.id === draftOfferId || o.id === resolveOfferId(draftOfferId))
    const target = offers.value.find(o => o.id === targetOfferId || o.id === resolveOfferId(targetOfferId))
    if (!draft || !target) return { success: false, error: 'Nie znaleziono ofert do scalenia.' }

    writeVersion++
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

    // Zapis wersji sprzed dołączenia nowego zgłoszenia/stacji do oferty OES
    let mergeArchivedVersion = null
    if (isAlreadyInitializedOffer(prevTarget)) {
      const diff = computeOfferVersionDiff(target, prevTarget)
      if (diff.hasDiff) {
        const existingVersions = Array.isArray(prevTarget.versions) ? [...prevTarget.versions] : []
        const nextVerNo = existingVersions.length > 0
          ? Math.max(...existingVersions.map(v => Number(v.version_no) || 1)) + 1
          : 1
          mergeArchivedVersion = buildArchivedVersionRecord(
            prevTarget,
            nextVerNo,
            formatAccountName(auth.user?.username || auth.user?.email) || 'Biuro EKOEN',
            target
          )
        existingVersions.unshift(mergeArchivedVersion)
        target.versions = existingVersions
        target.current_version_no = nextVerNo + 1
        persistSingleOfferVersionsLocal(target.id, existingVersions)
      }
    }

    draft.status_offer = 'ANULOWANE'
    draft.status_exec = 'ANULOWANE'
    draft.internal_notes = [`Włączono do oferty: ${target.offer_number}`, draft.internal_notes].filter(Boolean).join(' | ')
    persistProdSnapshot()

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, targetOfferNumber: target.offer_number }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const resolvedTargetId = resolveOfferId(targetOfferId)
      const res = await runGas('mergeDraftOfferIntoExisting', resolveOfferId(draftOfferId), resolvedTargetId)
      if (res?.success && mergeArchivedVersion) {
        await runGas('appendOfferVersionExt', {
          ...mergeArchivedVersion,
          offer_id: resolvedTargetId
        })
      }
      return res
    }, {
      onRollback: () => {
        writeVersion++
        Object.assign(draft, prevDraft)
        Object.assign(target, prevTarget)
        persistSingleOfferVersionsLocal(target.id, prevTarget.versions || [])
        persistProdSnapshot()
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
        const firstQp = String(target.station_qp || '').split(/[\n,;]+/)[0]?.trim().toUpperCase() || 'BEZ-QP'
        const fakeCode = `${firstQp}-001`
        target.ticket_ids = [target.ticket_ids, fakeCode].filter(Boolean).join(', ')
        persistDevCache()
        return { success: true, ticketNumber: fakeCode, message: `Przypisano zgłoszenie ${fakeCode}` }
      }

      activeWriteJobs++
      try {
        const res = await enqueueSyncTask('offers', () => runGas('sendOfferToTickets', resolveOfferId(offerId)))
        if (res?.success && res.ticketNumber && target) {
          target.ticket_ids = [target.ticket_ids, res.ticketNumber].filter(Boolean).join(', ')
          persistProdSnapshot()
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

  // USUWANIE CAŁEJ OFERTY (0 ms UI + KOLEJKA FIFO + ROLLBACK)
  const deleteOffer = async (offerId) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do usuwania ofert.' }
    }

    const resolvedId = resolveOfferId(offerId)
    const idx = offers.value.findIndex(o => o.id === offerId || o.id === resolvedId)
    if (idx === -1) return { success: false, error: 'Nie znaleziono oferty.' }

    writeVersion++
    const removedOffer = JSON.parse(JSON.stringify(offers.value[idx]))
    const prevVersionsCache = readCachedVersionsMap()[String(removedOffer.id)] || []

    offers.value.splice(idx, 1)
    expandedOfferIds.value = expandedOfferIds.value.filter(id => id !== String(offerId) && id !== String(resolvedId))
    if (activeVersionInspection.value?.parentOfferId === offerId || activeVersionInspection.value?.parentOfferId === resolvedId) {
      activeVersionInspection.value = null
    }

    const cacheMap = readCachedVersionsMap()
    delete cacheMap[String(offerId)]
    delete cacheMap[String(resolvedId)]
    writeCachedVersionsMap(cacheMap)
    persistProdSnapshot()

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', () => runGas('deleteOfferRecord', resolvedId), {
      onRollback: () => {
        writeVersion++
        offers.value.splice(Math.min(idx, offers.value.length), 0, removedOffer)
        persistSingleOfferVersionsLocal(removedOffer.id, prevVersionsCache)
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
    })

    return { success: true }
  }

  // USUWANIE POJEDYNCZEJ WERSJI HISTORYCZNEJ OFERTY (0 ms UI + KOLEJKA FIFO + ROLLBACK)
  const deleteOfferVersion = async (offerId, versionId) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do usuwania wersji oferty.' }
    }

    const resolvedId = resolveOfferId(offerId)
    const target = offers.value.find(o => o.id === offerId || o.id === resolvedId)
    if (!target || !Array.isArray(target.versions)) {
      return { success: false, error: 'Nie znaleziono wersji oferty.' }
    }

    const prevVersions = JSON.parse(JSON.stringify(target.versions))
    const prevVerNo = target.current_version_no
    const verToDelete = prevVersions.find(v => v.version_id === versionId)
    if (!verToDelete) return { success: false, error: 'Wersja została już usunięta.' }

    writeVersion++
    const remaining = target.versions.filter(v => v.version_id !== versionId)
    target.versions = remaining
    target.current_version_no = remaining.length > 0
      ? Math.max(...remaining.map(v => Number(v.version_no) || 1)) + 1
      : 1

    if (remaining.length === 0) {
      expandedOfferIds.value = expandedOfferIds.value.filter(id => id !== String(target.id))
    }

    persistSingleOfferVersionsLocal(target.id, remaining)
    persistProdSnapshot()

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', () =>
      runGas('deleteOfferVersionExt', versionId, resolvedId, verToDelete.pdf_url || ''),
    {
      onRollback: () => {
        writeVersion++
        target.versions = prevVersions
        target.current_version_no = prevVerNo
        persistSingleOfferVersionsLocal(target.id, prevVersions)
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
    })

    return { success: true }
  }

  return {
    offers,
    catalog,
    warehouseParts,
    clients,
    expandedOfferIds,
    activeVersionInspection,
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
    toggleOfferVersionsAccordion,
    getOfferVersionChain,
    fetchOffersData,
    requestOfferFromTicket,
    saveOffer,
    deleteOffer,
    deleteOfferVersion,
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