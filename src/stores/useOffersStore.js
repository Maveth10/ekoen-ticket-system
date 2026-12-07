import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useGroupTicketsStore } from './useGroupTicketsStore'
import { useScheduleStore } from './useScheduleStore'
import { useStationsStore } from './useStationsStore'
import {
  enqueueSyncTask,
  isChannelBusy,
  setSystemDictionaries,
  registerCaseFileInstant,
  removeOptimisticCaseFile,
  inferSmartCaseCategoryTag
} from '../composables/useModalIntelligence'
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

export const OFFER_SCOPE_TYPES = [
  { id: 'STATION', label: 'Stacje QP', shortBadge: 'QP', col1Label: 'Numer QP', col2Label: 'Lokalizacja stacji', col3Label: 'Model ładowarki' },
  { id: 'CLIENT_LOCATION', label: 'Lokalizacja klienta', shortBadge: 'Lokalizacja', col1Label: 'Obiekt / Miejscowość', col2Label: 'Adres / Miejsce prac', col3Label: 'Szczegóły' },
  { id: 'MODEL', label: 'Model / Sprzęt', shortBadge: 'Model', col1Label: 'Model / Urządzenie', col2Label: 'Lokalizacja / Dostawa', col3Label: 'Ilość / Wersja' },
  { id: 'BULK_ACTION', label: 'Masowa akcja', shortBadge: 'Masowa akcja', col1Label: 'Etap / Zakres akcji', col2Label: 'Obszar / Region', col3Label: 'Model / Szczegóły' },
  { id: 'OTHER', label: 'Inne / Części', shortBadge: 'Inne', col1Label: 'Dotyczy (np. Części)', col2Label: 'Miejsce dostawy / Opis', col3Label: 'Uwagi' }
]

const VALID_SCOPE_TYPE_IDS = new Set(OFFER_SCOPE_TYPES.map(t => t.id))

// Rozpoznaje jawny scope_type lub inteligentnie klasyfikuje starsze wpisy (np. "CZEŚCI LISTOPAD", "etap I - 4 stacje", "GRUCZNO")
export const resolveOfferScopeType = (o) => {
  if (!o) return 'STATION'
  const snap = parseOfferSnapshotSafe(o.snapshot || o.snapshot_json)
  const explicit = String(o.scope_type || snap?.scopeType || '').trim().toUpperCase()
  if (VALID_SCOPE_TYPE_IDS.has(explicit)) return explicit

  const rawQp = String(o.station_qp || '').trim()
  if (!rawQp || rawQp === '-') return 'STATION'
  if (/(?:QP|ST)-\d+/i.test(rawQp) || /^\d{3,6}$/.test(rawQp.split(/[\n,;]+/)[0].trim())) {
    return 'STATION'
  }

  const low = rawQp.toLowerCase()
  if (/(etap|masow|akcj|pakiet|\d+\s*stacj|wszystk|sieć|siec)/i.test(low)) return 'BULK_ACTION'
  if (/(częśc|czesc|moduł|modul|kabel|przewód|przewod|wtycz|ramk|disp|wysyłk|wysylk|transport|usług|uslug)/i.test(low)) return 'OTHER'
  if (/(axon|sat\s*\d|panto|side|mobilk|rambutan|spm|all-in-one|ładowark|ladowark)/i.test(low)) return 'MODEL'
  return 'CLIENT_LOCATION'
}

export const hasOfficialOesNumber = (o) => {
  const num = String(o?.offer_number || '').trim()
  return Boolean(num && num !== '-')
}

// Jednoznaczne odróżnienie Szkicu/Prośby do wyceny od zaakceptowanego zlecenia bez nr OES oraz gotowej oferty OES
export const isOfferDraft = (o) => {
  if (!o) return false
  const stOff = String(o.status_offer || '').trim().toUpperCase()
  const stEx = String(o.status_exec || '').trim().toUpperCase()
  if (stOff === 'ANULOWANE' || stEx === 'ANULOWANE') return false
  if (stOff === 'PRZYGOTOWANIE') return true
  if (o.pdf_url || o.pdf_name) return false
  if (!hasOfficialOesNumber(o) && (Number(o.total_netto) || 0) <= 0 && stOff !== 'ZAAKCEPTOWANA' && stOff !== 'OCZEKUJE NA AKCEPTACJE') {
    return true
  }
  return false
}

const cleanInlineStationLine = (val) => {
  const s = String(val ?? '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/^[,\s]+|[,\s]+$/g, '')
    .trim()
  if (!s || s === '-' || /^brak(\s+stacji|\s+lokalizacji|\s+adresu)?$/i.test(s) || /^qp-$/i.test(s)) return ''
  return s
}

// Scalanie rozbitych wieloliniowych adresów (np. "ul. Bukowiecka 92,\nWarszawa,") do oczekiwanej liczby stacji
const reconcileMultilineLocations = (rawLocStr, targetCount) => {
  const rawLines = String(rawLocStr || '').replace(/\r/g, '').split('\n').map(s => s.trim())
  if (targetCount <= 0) {
    const single = cleanInlineStationLine(rawLines.filter(Boolean).join(', '))
    return single ? [single] : []
  }
  if (rawLines.length <= targetCount) {
    return Array.from({ length: targetCount }, (_, i) => cleanInlineStationLine(rawLines[i] || ''))
  }

  // Jeśli wklejony adres złamał się po przecinku lub przed kodem pocztowym -> sklej sąsiednie linie
  const merged = [...rawLines]
  while (merged.length > targetCount) {
    const commaIdx = merged.findIndex((ln, idx) =>
      idx < merged.length - 1 && (ln.endsWith(',') || /^\d{2}-\d{3}\b/.test(merged[idx + 1]) || merged[idx + 1].length < 22)
    )
    const joinAt = commaIdx !== -1 ? commaIdx : merged.length - 2
    merged.splice(joinAt, 2, `${merged[joinAt]} ${merged[joinAt + 1]}`.replace(/,\s*,/g, ',').trim())
  }
  return merged.map(cleanInlineStationLine)
}

// Zwraca zawsze spójną tablicę par [{ qp, isCode, location, model }] 1:1 bez rozjeżdżania adresów
export const extractOfferStationsPairs = (offer, stationLookupFn = null) => {
  if (!offer) return []
  const snap = parseOfferSnapshotSafe(offer.snapshot || offer.snapshot_json)

  const resolveFromDb = (qpVal) => {
    if (!qpVal || typeof stationLookupFn !== 'function') return null
    try { return stationLookupFn(qpVal) } catch (_) { return null }
  }

  // 1. Jeśli oferta została zapisana w kreatorze (snapshot.stations), mamy strukturę obiektową 1:1
  if (snap && Array.isArray(snap.stations) && snap.stations.length > 0) {
    // Sprawdź czy w tabeli nie dopisano później pojedynczego QP do pustego szkicu
    const snapHasAnyQp = snap.stations.some(s => cleanInlineStationLine(s?.qp))
    const topQpSingle = !String(offer.station_qp || '').includes('\n') ? cleanInlineStationLine(offer.station_qp) : ''

    const list = snap.stations.map((s, idx) => {
      const qp = cleanInlineStationLine((idx === 0 && !snapHasAnyQp && topQpSingle) ? topQpSingle : s?.qp)
      const dbHit = resolveFromDb(qp)
      const loc = cleanInlineStationLine(s?.location) || cleanInlineStationLine(dbHit?.location) || ''
      const mdl = cleanInlineStationLine(s?.model) || cleanInlineStationLine(dbHit?.model) || ''
      return {
        qp,
        isCode: /^(?:QP|ST)-\d+/i.test(qp),
        location: loc,
        model: mdl
      }
    }).filter(row => row.qp || row.location || row.model)

    if (list.length > 0) return list
  }

  // 2. Rekonstrukcja z pól tekstowych station_qp oraz station_location z naprawą złamanych linii
  const rawQpLines = String(offer.station_qp || '')
    .replace(/\r/g, '')
    .split('\n')
    .map(cleanInlineStationLine)

  const nonEmptyQps = rawQpLines.some(Boolean) ? rawQpLines : []
  const alignedLocs = reconcileMultilineLocations(offer.station_location, nonEmptyQps.length)
  const count = Math.max(nonEmptyQps.length, alignedLocs.length)

  const pairs = []
  for (let i = 0; i < count; i++) {
    const qp = nonEmptyQps[i] || ''
    const dbHit = resolveFromDb(qp)
    const loc = alignedLocs[i] || cleanInlineStationLine(dbHit?.location) || ''
    const mdl = cleanInlineStationLine(dbHit?.model) || ''
    if (qp || loc) {
      pairs.push({
        qp,
        isCode: /^(?:QP|ST)-\d+/i.test(qp),
        location: loc,
        model: mdl
      })
    }
  }
  return pairs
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

// Jedno źródło prawdy dla kolejek bocznego menu (PC) i dolnego menu (Mobile) — licznik = wynik tabeli 1:1
export const matchesOfferQueue = (o, queueId = 'ACTIVE') => {
  if (!o) return false
  const q = String(queueId || 'ACTIVE').toUpperCase()
  const archived = isOfferArchived(o)

  if (q === 'ARCHIVE') return archived
  if (archived) return false
  if (q === 'ACTIVE' || q === 'ALL') return true

  const stOff = String(o.status_offer || '').toUpperCase()
  const stEx = String(o.status_exec || '').toUpperCase()
  const stBill = String(o.status_billing || '').toUpperCase()
  const hasRep = Boolean(o.hasReport || (Array.isArray(o.visitReports) && o.visitReports.length > 0))
  const hasVisits = Array.isArray(o.scheduledVisits) && o.scheduledVisits.length > 0
  const draft = isOfferDraft(o)

  if (q === 'DRAFTS') {
    return draft
  }
  if (q === 'UNSCHEDULED') {
    const isInRealization =
      stOff === 'ZAAKCEPTOWANA' ||
      stEx === 'W TOKU' ||
      stEx === 'OCZEKUJE NA CZĘŚCI' ||
      Boolean(String(o.ticket_ids || '').trim() && !draft && stOff !== 'OCZEKUJE NA AKCEPTACJE')
    return isInRealization && stEx !== 'ZREALIZOWANO' && !hasVisits
  }
  if (q === 'READY_TO_BILL') {
    return stBill === 'PRZEKAZANE DO FV' || (stBill === 'NIEROZLICZONE' && (stEx === 'ZREALIZOWANO' || stOff === 'ZAAKCEPTOWANA') && hasRep)
  }
  if (q === 'MISSING_REPORT') {
    return stEx === 'ZREALIZOWANO' && !hasRep
  }
  if (q === 'COLLECTIVE') {
    return Boolean(o.is_collective)
  }
  if (q === 'FLAGGED') {
    return Boolean(o.is_flagged)
  }
  return true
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
  const isSyncingBackground = ref(false)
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
      const cleanEep = String(o.eep_order || '').trim() === '-' ? '' : String(o.eep_order || '').trim()
      return {
        ...o,
        scope_type: resolveOfferScopeType(o),
        eep_order: cleanEep,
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

    // Żywe spięcie z lokalnym Harmonogramem i Zgłoszeniami + stabilny porządek (zero przeskakiwania wierszy po sekundach)
    let eventsByTicket = new Map()
    let reportsByTicket = new Map()
    try {
      const schedStore = useScheduleStore()
      ;(schedStore.events || []).forEach(ev => {
        if (String(ev?.event_type || '').toLowerCase() === 'absence') return
        const tid = String(ev?.ticket_id || '').replace(/^#/, '').trim().toLowerCase()
        if (!tid) return
        if (!eventsByTicket.has(tid)) eventsByTicket.set(tid, [])
        eventsByTicket.get(tid).push({
          id: ev.id,
          start_time: ev.start_time,
          title: ev.title || 'Wizyta serwisowa'
        })
      })

      const tickStore = useTicketsStore()
      ;(tickStore.tickets || []).forEach(t => {
        const repUrl = t?.report_url || t?.raport_url || ''
        if (!repUrl) return
        ;[t.id, t.ticket_code, t.ekoen_code, t.ticket_number]
          .filter(Boolean)
          .forEach(k => reportsByTicket.set(String(k).replace(/^#/, '').trim().toLowerCase(), repUrl))
      })

      const gtStore = useGroupTicketsStore()
      ;(gtStore.groups || []).forEach(g => {
        const gCodeLow = String(g.gt_number || '').trim().toLowerCase()
        ;(g.items || []).forEach(it => {
          if (!it?.report_url) return
          if (it.item_code) reportsByTicket.set(String(it.item_code).toLowerCase(), it.report_url)
          if (gCodeLow && !reportsByTicket.has(gCodeLow)) reportsByTicket.set(gCodeLow, it.report_url)
        })
      })
    } catch (_) {}

    const liveLinked = enrichedOffers.map(o => {
      const tTokens = String(o.ticket_ids || '')
        .split(/[,;\s]+/)
        .map(s => s.replace(/^#/, '').trim())
        .filter(Boolean)

      let visits = Array.isArray(o.scheduledVisits) ? o.scheduledVisits : []
      if (visits.length === 0 && tTokens.length > 0 && eventsByTicket.size > 0) {
        const foundVisits = []
        tTokens.forEach(tok => {
          const hitEvs = eventsByTicket.get(tok.toLowerCase())
          if (hitEvs) foundVisits.push(...hitEvs)
        })
        if (foundVisits.length > 0) visits = foundVisits
      }

      let reports = Array.isArray(o.visitReports) ? [...o.visitReports] : []
      if (reports.length === 0 && tTokens.length > 0 && reportsByTicket.size > 0) {
        tTokens.forEach((tok, idx) => {
          const rUrl = reportsByTicket.get(tok.toLowerCase())
          if (rUrl && !reports.some(r => r.url === rUrl)) {
            reports.push({ label: tok || String(idx + 1), url: rUrl })
          }
        })
      }

      return {
        ...o,
        scheduledVisits: visits,
        visitReports: reports,
        hasReport: Boolean(o.hasReport || reports.length > 0)
      }
    })

    return liveLinked.sort((a, b) => {
      const archDiff = Number(isOfferArchived(a)) - Number(isOfferArchived(b))
      if (archDiff !== 0) return archDiff
      const draftDiff = Number(isOfferDraft(b)) - Number(isOfferDraft(a))
      if (draftDiff !== 0) return draftDiff
      const seqDiff = (Number(b.seq_num) || 0) - (Number(a.seq_num) || 0)
      if (seqDiff !== 0) return seqDiff
      const dDiff = String(b.offer_date || b.created_at || '').localeCompare(String(a.offer_date || a.created_at || ''))
      if (dDiff !== 0) return dDiff
      return String(b.id || '').localeCompare(String(a.id || ''), 'pl', { numeric: true })
    })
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
    let unscheduledCount = 0
    let collectiveCount = 0
    let flaggedCount = 0
    let archiveCount = 0
    let readyToBillCount = 0
    let missingReportCount = 0

    offers.value.forEach(o => {
      if (matchesOfferQueue(o, 'ARCHIVE')) {
        archiveCount++
      } else {
        activeCount++
        if (matchesOfferQueue(o, 'DRAFTS')) draftsCount++
        if (matchesOfferQueue(o, 'UNSCHEDULED')) unscheduledCount++
        if (matchesOfferQueue(o, 'READY_TO_BILL')) readyToBillCount++
        if (matchesOfferQueue(o, 'MISSING_REPORT')) missingReportCount++
        if (matchesOfferQueue(o, 'COLLECTIVE')) collectiveCount++
        if (matchesOfferQueue(o, 'FLAGGED')) flaggedCount++
      }

      if (o.status_offer === 'ANULOWANE' || o.status_exec === 'ANULOWANE') return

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
      unscheduledCount,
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

    if (!silent && !hasLoaded.value && !hadInstantCache) {
      isLoading.value = true
    } else {
      isSyncingBackground.value = true
    }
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
          if (res.dictionaries) setSystemDictionaries(res.dictionaries)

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
        isSyncingBackground.value = false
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
      scope_type: String(fullPayload.scope_type || 'STATION').toUpperCase(),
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
      pdf_url: fullPayload.pdf_url || '',
      pdf_name: fullPayload.pdf_name || '',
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
        pdf_name: '',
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
      scope_type: String(enriched.scope_type || enriched.scopeType || prevSnapshotCopy?.scope_type || 'STATION').toUpperCase(),
      status_offer: String(enriched.status_offer || prevSnapshotCopy?.status_offer || 'OCZEKUJE NA AKCEPTACJE').toUpperCase(),
      is_collective: Boolean(enriched.is_collective),
      total_netto: amt,
      amountStr: formatPlnStr(amt),
      snapshot: parsedSnap,
      updated_at: new Date().toISOString()
    }

    // WERSJONOWANIE NA ŻĄDANIE: nową wersję tworzymy wyłącznie wtedy, gdy użytkownik jawnie włączył "+ Nowa wersja" (createNewVersion === true)
    let newlyArchivedVersion = null
    const existingVersions = Array.isArray(prevSnapshotCopy?.versions) ? [...prevSnapshotCopy.versions] : []

    if (Boolean(enriched.createNewVersion) && prevSnapshotCopy && isAlreadyInitializedOffer(prevSnapshotCopy)) {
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

  // 2. ZAPIS OFERTY BEZ PDF (0 ms UI + WERSJONOWANIE NA ŻĄDANIE + KOLEJKA FIFO)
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
      return { success: true, id: recId, offer_number: merged.offer_number, versionCreated: Boolean(newlyArchivedVersion) }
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

    return { success: true, id: recId, offer_number: merged.offer_number, versionCreated: Boolean(newlyArchivedVersion) }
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

    // Synchronizacja snapshotu przy edycji klienta, stacji QP lub lokalizacji prosto z tabeli
    if (target.snapshot && typeof target.snapshot === 'object') {
      if (fieldName === 'client_name') target.snapshot.clientName = String(value || '').trim()
      if (fieldName === 'station_qp' && !String(value || '').includes('\n')) {
        const cleanQp = cleanInlineStationLine(value)
        if (!Array.isArray(target.snapshot.stations) || target.snapshot.stations.length === 0) {
          target.snapshot.stations = [{ qp: cleanQp, location: cleanInlineStationLine(target.station_location), model: '-' }]
        } else if (target.snapshot.stations.length === 1) {
          target.snapshot.stations[0].qp = cleanQp
        }
      }
      if (fieldName === 'station_location' && !String(value || '').includes('\n')) {
        const cleanLoc = cleanInlineStationLine(value)
        if (Array.isArray(target.snapshot.stations) && target.snapshot.stations.length === 1) {
          target.snapshot.stations[0].location = cleanLoc
        }
      }
    }

    // Szybkie poprawki w komórkach tabeli nadpisują bieżący rekord bez cichego tworzenia nowych wersji
    let inlineArchivedVersion = null
    target.updated_at = new Date().toISOString()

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
            hit.pdf_name = res.pdfName || hit.pdf_name || (
              hit.offer_number && hit.offer_number !== '-'
                ? `${String(hit.offer_number).replace(/[\/\\?%*:|"<>]+/g, '_')}.pdf`
                : 'Oferta.pdf'
            )
            const tKeys = String(hit.ticket_ids || '').split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim()).filter(Boolean)
            registerCaseFileInstant({
              keys: [hit.id, recId, ...tKeys],
              folderUrl: res.folderUrl || '',
              fileObj: {
                id: `pdf_gen_${hit.id}`,
                name: `[OFERTA] ${hit.pdf_name}`,
                rawName: hit.pdf_name,
                mimeType: 'application/pdf',
                categoryTag: '[OFERTA]',
                url: res.pdfUrl || hit.pdf_url,
                previewUrl: res.pdfUrl || hit.pdf_url,
                isOptimistic: false
              }
            })
            persistProdSnapshot()
          }
        }
        return res ? { ...res, versionCreated: Boolean(newlyArchivedVersion) } : res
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

    const curPairs = extractOfferStationsPairs(target)
    const draftPairs = extractOfferStationsPairs(draft)

    draftPairs.forEach(dp => {
      const exists = dp.qp
        ? curPairs.some(cp => cp.qp.toLowerCase() === dp.qp.toLowerCase())
        : curPairs.some(cp => !cp.qp && cp.location.toLowerCase() === dp.location.toLowerCase())

      if (!exists && (dp.qp || dp.location)) {
        curPairs.push({ ...dp })
      }
    })

    if (curPairs.length > 0) {
      target.station_qp = curPairs.map(p => p.qp || '-').join('\n')
      target.station_location = curPairs.map(p => p.location || '-').join('\n')
      if (target.snapshot && typeof target.snapshot === 'object') {
        target.snapshot.stations = curPairs.map(p => ({
          qp: p.qp || '-',
          location: p.location || '-',
          model: p.model || '-'
        }))
      }
    }

    // Dołączenie szkicu/zgłoszenia aktualizuje zakres oferty bez wymuszania nowej wersji
    let mergeArchivedVersion = null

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
    const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
    if (!target) return { success: false, error: 'Nie znaleziono oferty.' }

    const gtStore = useGroupTicketsStore()
    const tickStore = useTicketsStore()
    const schedStore = useScheduleStore()
    const prevOfferCopy = JSON.parse(JSON.stringify(target))
    const pairs = extractOfferStationsPairs(target)
    const isMulti = pairs.length > 1
    const nowIso = new Date().toISOString()

    writeVersion++
    let predictedCode = ''
    let tempEntityId = ''

    if (isMulti) {
      let maxGt = 0
      ;(gtStore.groups || []).forEach(g => {
        const m = String(g.gt_number || '').match(/^GT-(\d+)/i)
        if (m) maxGt = Math.max(maxGt, parseInt(m[1], 10) || 0)
      })
      predictedCode = `GT-${String(maxGt + 1).padStart(3, '0')}`
      tempEntityId = `GT_OPT_${Date.now()}`

      const startIso = nowIso.slice(0, 10)
      const endDt = new Date()
      endDt.setMonth(endDt.getMonth() + 1)
      const endIso = endDt.toISOString().slice(0, 10)

      const optItems = pairs.map((p, idx) => ({
        id: `GTI_OPT_${Date.now()}_${idx}`,
        gt_id: tempEntityId,
        gt_number: predictedCode,
        item_code: `${predictedCode}/${String(idx + 1).padStart(3, '0')}`,
        station_qp: (p.qp || `OBIEKT-${idx + 1}`).toUpperCase(),
        client_name: target.client_name || 'EKOEN',
        city: p.location || '',
        street: '',
        model: p.model || '',
        technician_id: '',
        ticket_status: 'Oczekuje na realizację',
        raw_diagnoza: '',
        notes: target.internal_notes || '',
        parts_str: '',
        attention_status: '',
        attention_note: '',
        report_url: '',
        attachments_url: '',
        completed_at: '',
        updated_at: nowIso
      }))

      gtStore.groups.unshift({
        id: tempEntityId,
        gt_number: predictedCode,
        title: target.project_name || `Realizacja oferty ${target.offer_number !== '-' ? target.offer_number : target.client_name}`,
        action_type: 'OFERTA',
        client_name: target.client_name || 'EKOEN',
        status: 'W REALIZACJI',
        techs: [],
        planned_months: 1,
        start_date: startIso,
        end_date: endIso,
        description: target.description || '',
        notes: target.internal_notes || '',
        folder_url: '',
        summary_url: '',
        author: formatAccountName(auth.user?.email || auth.user?.username) || 'Biuro EKOEN',
        created_at: nowIso,
        updated_at: nowIso,
        items: optItems
      })
      target.ticket_module = 'gt'
    } else {
      const scopeType = resolveOfferScopeType(target)
      const firstPair = pairs[0] || { qp: target.station_qp, location: target.station_location, model: '' }
      const rawQp = scopeType === 'STATION' ? cleanInlineStationLine(firstPair.qp) : ''
      predictedCode = tickStore.computeNextStationTicketNumber(rawQp || 'BEZ-QP')
      tempEntityId = `TK_OPT_${Date.now()}`

      const optimisticSingle = {
        id: tempEntityId,
        ticket_number: predictedCode,
        ekoen_code: predictedCode,
        qp_id: rawQp.toUpperCase(),
        station_id: rawQp.toUpperCase(),
        technician_id: '',
        status: 'NOWE',
        ticket_status: 'Oczekuje na realizację',
        category: 'OFERTA',
        priority: 'OFERTA',
        title: target.project_name || `Realizacja oferty ${target.offer_number !== '-' ? target.offer_number : target.client_name}`,
        subject: target.project_name || `Realizacja oferty ${target.offer_number !== '-' ? target.offer_number : target.client_name}`,
        description: target.description || '',
        manufacturer: firstPair.model || '',
        city: firstPair.location || '',
        street: '',
        client_name: target.client_name || 'EKOEN',
        client: target.client_name || 'EKOEN',
        notes: target.internal_notes || '',
        wyjatek_przy_zgloszeniu: target.wyjatek_przy_zgloszeniu || '',
        axon_ticket_id: target.eep_order || '',
        forwarded_to_axon: target.eep_order ? 'TAK' : '',
        created_at: nowIso
      }

      if (tickStore.activeModule === 'ekoen') tickStore.tickets.unshift(optimisticSingle)
      if (Array.isArray(tickStore.moduleMemory.ekoen)) tickStore.moduleMemory.ekoen.unshift(optimisticSingle)
      if (Array.isArray(schedStore.tickets)) schedStore.tickets.unshift(optimisticSingle)
      if (!target.ticket_module) target.ticket_module = 'ekoen'
    }

    const curToks = String(target.ticket_ids || '').split(/[,;\s]+/).map(s => s.trim()).filter(Boolean)
    if (!curToks.some(t => t.toLowerCase() === predictedCode.toLowerCase())) {
      curToks.push(predictedCode)
    }
    target.ticket_ids = curToks.join(', ')
    if (target.status_exec === 'OCZEKUJE') target.status_exec = 'W TOKU'
    target.updated_at = nowIso
    persistProdSnapshot()

    const optimisticMsg = isMulti
      ? `Utworzono Akcję Grupową ${predictedCode} (${pairs.length} stacji)!`
      : `Utworzono zlecenie ${predictedCode}!`

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, isGroupTicket: isMulti, ticketNumber: predictedCode, gtNumber: isMulti ? predictedCode : '', message: optimisticMsg }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const res = await runGas('sendOfferToTickets', resolveOfferId(offerId))
      if (res?.success && res.ticketNumber) {
        if (res.ticketNumber !== predictedCode) {
          target.ticket_ids = String(target.ticket_ids || '')
            .split(/[,;\s]+/)
            .map(tok => tok.toLowerCase() === predictedCode.toLowerCase() ? res.ticketNumber : tok)
            .filter(Boolean)
            .join(', ')
        }
        if (res.isGroupTicket && res.group) {
          const gIdx = gtStore.groups.findIndex(g => g.id === tempEntityId)
          if (gIdx > -1) gtStore.groups.splice(gIdx, 1, res.group)
          else if (!gtStore.groups.some(g => g.id === res.group.id)) gtStore.groups.unshift(res.group)
          gtStore.fetchGroupTickets(true)
        } else {
          tickStore.fetchTicketsData(true)
          schedStore.fetchScheduleData?.(true)
        }
        persistProdSnapshot()
      }
      return res
    }, {
      onRollback: () => {
        writeVersion++
        Object.assign(target, prevOfferCopy)
        if (isMulti) {
          gtStore.groups = gtStore.groups.filter(g => g.id !== tempEntityId)
        } else {
          tickStore.tickets = tickStore.tickets.filter(t => t.id !== tempEntityId)
          if (Array.isArray(tickStore.moduleMemory.ekoen)) {
            tickStore.moduleMemory.ekoen = tickStore.moduleMemory.ekoen.filter(t => t.id !== tempEntityId)
          }
          if (Array.isArray(schedStore.tickets)) {
            schedStore.tickets = schedStore.tickets.filter(t => t.id !== tempEntityId)
          }
        }
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return {
      success: true,
      isGroupTicket: isMulti,
      ticketNumber: predictedCode,
      gtNumber: isMulti ? predictedCode : '',
      message: optimisticMsg
    }
  }

  // Dwukierunkowe podpinanie / odpinanie istniejącej oferty do zgłoszenia / zlecenia / akcji GT (0 ms UI)
  const linkTicketToOffer = async ({
    offerId,
    ticketCode,
    ticketModule = 'ekoen',
    mode = 'LINK',
    stationQp = '',
    stationLocation = ''
  } = {}) => {
    const cleanCode = String(ticketCode || '').replace(/^#/, '').trim()
    if (!offerId || !cleanCode) {
      return { success: false, error: 'Brak oferty lub numeru zgłoszenia.' }
    }

    const resolvedId = resolveOfferId(offerId)
    const target = offers.value.find(o => o.id === offerId || o.id === resolvedId)
    if (!target) return { success: false, error: 'Nie znaleziono oferty.' }

    const prevCopy = JSON.parse(JSON.stringify(target))
    const curTokens = String(target.ticket_ids || '')
      .split(/[,;\s]+/)
      .map(s => s.replace(/^#/, '').trim())
      .filter(Boolean)

    const isUnlink = String(mode || 'LINK').toUpperCase() === 'UNLINK'
    const needleLow = cleanCode.toLowerCase()
    let nextTokens = []

    if (isUnlink) {
      nextTokens = curTokens.filter(t => t.toLowerCase() !== needleLow)
    } else {
      nextTokens = [...curTokens]
      if (!nextTokens.some(t => t.toLowerCase() === needleLow)) {
        nextTokens.push(cleanCode)
      }
    }

    writeVersion++
    target.ticket_ids = nextTokens.join(', ')
    if (!isUnlink) {
      if (!target.ticket_module && ticketModule) target.ticket_module = ticketModule
      const cleanQpIn = cleanInlineStationLine(stationQp)
      const cleanLocIn = cleanInlineStationLine(stationLocation)
      if (cleanQpIn && !cleanInlineStationLine(target.station_qp)) {
        target.station_qp = cleanQpIn
        if (cleanLocIn && !cleanInlineStationLine(target.station_location)) {
          target.station_location = cleanLocIn
        }
      }
    }
    target.updated_at = new Date().toISOString()
    persistProdSnapshot()

    if (!isGasEnv()) {
      persistDevCache()
      return { success: true, ticket_ids: target.ticket_ids }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', () => runGas('linkOfferWithTicketRecord', {
      offerId: resolvedId,
      ticketCode: cleanCode,
      ticketModule,
      mode: isUnlink ? 'UNLINK' : 'LINK',
      stationQp,
      stationLocation
    }), {
      onRollback: () => {
        writeVersion++
        Object.assign(target, prevCopy)
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return { success: true, ticket_ids: target.ticket_ids }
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

  const readOfferFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      if (typeof file?.base64Data === 'string' && file.base64Data) {
        resolve(file.base64Data.startsWith('data:') ? file.base64Data : `data:${file.mimeType || 'application/pdf'};base64,${file.base64Data}`)
        return
      }
      const reader = new FileReader()
      reader.onload = (ev) => resolve(String(ev.target?.result || ''))
      reader.onerror = (err) => reject(err)
      reader.readAsDataURL(file)
    })

  // 0 ms + FIFO: wgrywanie pliku do Teczki Oferty (PDF w Teczce Oferty jest automatycznie rozpoznawany jako [OFERTA]!)
  const uploadFileToOfferFolder = async (payload = {}) => {
    const fName = String(payload.fileName || 'Dokument.pdf').trim()
    const fMime = String(payload.mimeType || 'application/octet-stream').trim()
    const isPdf = fMime.toLowerCase().includes('pdf') || /\.pdf$/i.test(fName)
    const explicitCat = Boolean(payload.explicitCategory)
    const effectiveTag = (explicitCat && payload.categoryTag && payload.categoryTag !== '[AUTO]')
      ? payload.categoryTag
      : ((isPdf || !payload.categoryTag || payload.categoryTag === '[AUTO]')
          ? inferSmartCaseCategoryTag(fName, fMime, 'OFFERS')
          : payload.categoryTag)

    const cleanRawName = fName.replace(/^\[[^\]]+\]\s*/, '').trim() || fName
    const displayTagName = fName.startsWith('[') ? fName : `${effectiveTag} ${cleanRawName}`
    const dataUrl = String(payload.base64Data || '').startsWith('data:')
      ? String(payload.base64Data)
      : `data:${fMime};base64,${String(payload.base64Data || '')}`

    let target = offers.value.find(o => o.id === payload.offerId || o.id === resolveOfferId(payload.offerId)) || null
    let wasAutoCreated = false
    let recId = target ? target.id : (payload.offerId || `OFF_TMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`)
    const prevTargetCopy = target ? JSON.parse(JSON.stringify(target)) : null
    const nowIso = new Date().toISOString()

    writeVersion++

    if (!target && payload.autoCreateOffer) {
      wasAutoCreated = true
      const authorLabel = formatAccountName(payload.author || auth.user?.username || auth.user?.email) || 'Biuro EKOEN'
      target = {
        id: recId,
        offer_number: payload.offer_number || '-',
        seq_num: 0,
        offer_date: today.value,
        monthKey: today.value.slice(0, 7),
        valid_until: '14 dni',
        status_offer: 'OCZEKUJE NA AKCEPTACJE',
        status_exec: 'OCZEKUJE',
        status_billing: 'NIEROZLICZONE',
        is_collective: Boolean(payload.is_collective),
        is_flagged: false,
        client_id: payload.client_id || '',
        client_name: payload.client_name || 'EKOEN',
        client_nip: payload.client_nip || '',
        client_address: payload.client_address || '',
        client_contact: payload.client_contact || '',
        scope_type: String(payload.scope_type || 'STATION').toUpperCase(),
        wyjatek_przy_zgloszeniu: payload.wyjatek_przy_zgloszeniu || '',
        station_qp: payload.station_qp || '',
        station_location: payload.station_location || '',
        ticket_ids: payload.ticket_ids || '',
        ticket_module: payload.ticket_module || 'ekoen',
        eep_order: payload.eep_order || '',
        project_name: payload.project_name || cleanRawName.replace(/\.pdf$/i, ''),
        description: payload.description || '',
        internal_notes: payload.internal_notes || '',
        total_netto: Number(payload.total_netto) || 0,
        amountStr: formatPlnStr(Number(payload.total_netto) || 0),
        snapshot: null,
        versions: [],
        current_version_no: 1,
        pdf_url: '',
        pdf_name: '',
        folder_id: '',
        requested_by: authorLabel,
        author: authorLabel,
        created_at: nowIso,
        updated_at: nowIso,
        linkedTickets: [],
        scheduledVisits: [],
        visitReports: [],
        hasReport: false,
        settlementText: ''
      }
      offers.value.unshift(target)
    }

    if (target && effectiveTag === '[OFERTA]' && isPdf && payload.setAsOfferPdf !== false) {
      target.pdf_url = dataUrl
      target.pdf_name = cleanRawName
      if ((!target.status_offer || target.status_offer === 'PRZYGOTOWANIE') && !payload.keepDraftStatus) {
        target.status_offer = 'OCZEKUJE NA AKCEPTACJE'
      }
      target.updated_at = nowIso
    }
    persistProdSnapshot()

    const ticketTokens = String(target?.ticket_ids || payload.ticket_ids || '')
      .split(/[,;\s]+/)
      .map(s => s.replace(/^#/, '').trim())
      .filter(Boolean)
    const caseKeys = [recId, resolveOfferId(recId), ...ticketTokens].filter(Boolean)
    const tempFileId = `opt_off_f_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`

    const optFileEntry = registerCaseFileInstant({
      keys: caseKeys,
      fileObj: {
        id: tempFileId,
        name: displayTagName,
        rawName: cleanRawName,
        mimeType: fMime,
        categoryTag: effectiveTag,
        url: dataUrl,
        previewUrl: dataUrl,
        thumbnailUrl: fMime.startsWith('image/') ? dataUrl : '',
        isOptimistic: true
      }
    })

    if (!isGasEnv()) {
      persistDevCache()
      return {
        success: true,
        offerId: recId,
        pdfUrl: target?.pdf_url || dataUrl,
        pdfName: cleanRawName,
        uploadedFile: optFileEntry
      }
    }

    activeWriteJobs++
    enqueueSyncTask('offers', async () => {
      const res = await runGas('uploadOfferCaseFile', {
        ...payload,
        offerId: resolveOfferId(recId),
        autoCreateOffer: wasAutoCreated || Boolean(payload.autoCreateOffer),
        categoryTag: effectiveTag,
        explicitCategory: explicitCat,
        fileName: fName,
        mimeType: fMime,
        base64Data: dataUrl
      })

      if (res?.success) {
        const finalOfferId = res.offerId || resolveOfferId(recId)
        const hit = offers.value.find(o => o.id === recId || o.id === finalOfferId)
        if (hit) {
          if (finalOfferId && finalOfferId !== recId) {
            idAliasMap.set(recId, finalOfferId)
            hit.id = finalOfferId
            caseKeys.push(finalOfferId)
          }
          if (res.pdfUrl && effectiveTag === '[OFERTA]') hit.pdf_url = res.pdfUrl
          if (res.pdfName && effectiveTag === '[OFERTA]') hit.pdf_name = res.pdfName
          if (res.statusOffer) hit.status_offer = res.statusOffer
          persistProdSnapshot()
        }

        registerCaseFileInstant({
          keys: caseKeys,
          folderUrl: res.ofertyFolderUrl || res.folderUrl || '',
          replaceTempId: tempFileId,
          fileObj: {
            ...(res.uploadedFile || {}),
            id: res.uploadedFile?.id || tempFileId,
            name: res.uploadedFile?.name || displayTagName,
            rawName: cleanRawName,
            mimeType: fMime,
            categoryTag: effectiveTag,
            url: res.pdfUrl || res.uploadedFile?.url || dataUrl,
            previewUrl: dataUrl,
            isOptimistic: false
          }
        })
      }
      return res
    }, {
      onRollback: () => {
        writeVersion++
        removeOptimisticCaseFile(caseKeys, tempFileId)
        if (wasAutoCreated) {
          offers.value = offers.value.filter(o => o.id !== recId)
        } else if (prevTargetCopy) {
          const idx = offers.value.findIndex(o => o.id === recId || o.id === resolveOfferId(recId))
          if (idx > -1) offers.value[idx] = prevTargetCopy
        }
        persistProdSnapshot()
      }
    }).finally(() => {
      activeWriteJobs = Math.max(0, activeWriteJobs - 1)
      scheduleSilentReconcile()
    })

    return {
      success: true,
      offerId: recId,
      pdfUrl: dataUrl,
      pdfName: cleanRawName,
      uploadedFile: optFileEntry
    }
  }

  // Błyskawiczne "+ Dodaj ofertę (PDF)" z dysku — działa dla istniejącej oferty, szkicu lub bezpośrednio na zleceniu EKOEN / Akcji GT
  const attachOfferPdfFromFile = async ({
    file,
    offerId = '',
    ticket = null,
    displayCode = '',
    prefill = null,
    forceNewOffer = false
  } = {}) => {
    if (!file) return { success: false, error: 'Wybierz plik PDF oferty.' }
    const dataUrl = await readOfferFileAsDataUrl(file)

    let targetOfferId = offerId
    let autoCreate = false
    let meta = { ...(prefill || {}) }

    if (!targetOfferId && ticket && !forceNewOffer) {
      const tKeys = [
        displayCode,
        ticket.ekoen_code,
        ticket.ticket_number,
        ticket.gt_number,
        ticket.item_code,
        ticket.id
      ].filter(Boolean)
      const existingForTicket = getOffersForTicket(tKeys).filter(o => o.status_offer !== 'ANULOWANE')
      const draftOrFirst = existingForTicket.find(o => isOfferDraft(o) || !o.pdf_url) || existingForTicket[0]
      if (draftOrFirst) {
        targetOfferId = draftOrFirst.id
      }
    }

    if (!targetOfferId) {
      autoCreate = true
      targetOfferId = `OFF_TMP_${Date.now()}_${Math.floor(Math.random() * 1000)}`
      if (ticket) {
        const cleanTicketCode = String(
          displayCode || ticket.gt_number || ticket.ekoen_code || ticket.ticket_number || ticket.id || ''
        ).replace(/^#/, '').trim()
        const isGt = Boolean(ticket.gt_number || /^GT-\d+/i.test(cleanTicketCode))
        const qpVal = isGt
          ? (Array.isArray(ticket.items) ? ticket.items.map(i => i.station_qp).filter(Boolean).join('\n') : '')
          : String(ticket.qp_id || ticket.station_id || '').trim()
        const locVal = isGt
          ? (Array.isArray(ticket.items) ? ticket.items.map(i => i.city || '-').join('\n') : '')
          : [ticket.city, ticket.address || ticket.street].filter(Boolean).join(', ')

        meta = {
          client_name: ticket.client_name || ticket.client || 'EKOEN',
          station_qp: qpVal,
          station_location: locVal,
          ticket_ids: cleanTicketCode,
          ticket_module: isGt ? 'gt' : 'ekoen',
          project_name: ticket.title || ticket.subject || String(file.name || '').replace(/\.pdf$/i, ''),
          description: ticket.description || '',
          wyjatek_przy_zgloszeniu: ticket.wyjatek_przy_zgloszeniu || '',
          ...meta
        }
      }
    }

    return await uploadFileToOfferFolder({
      ...meta,
      offerId: targetOfferId,
      autoCreateOffer: autoCreate,
      categoryTag: '[OFERTA]',
      setAsOfferPdf: true,
      fileName: file.name || 'Oferta.pdf',
      mimeType: file.type || 'application/pdf',
      base64Data: dataUrl
    })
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

  // Szybkie dopisanie stacji QP do oferty utworzonej bez numeru QP (aktualizuje kolumny arkusza ORAZ snapshot_json!)
  const assignStationToOffer = async (offerId, { qp = '', location = '', model = '' } = {}) => {
    if (!auth.offerPermissions.canEdit) {
      return { success: false, error: 'Brak uprawnień do edycji oferty.' }
    }
    const target = offers.value.find(o => o.id === offerId || o.id === resolveOfferId(offerId))
    if (!target) return { success: false, error: 'Nie znaleziono oferty.' }

    let cleanQp = cleanInlineStationLine(qp).toUpperCase()
    let cleanLoc = cleanInlineStationLine(location)
    let cleanMod = cleanInlineStationLine(model) || '-'

    if (cleanQp && (!cleanLoc || cleanMod === '-')) {
      try {
        const stStore = useStationsStore()
        const hit = (stStore.stations || []).find(s => {
          const pub = String(s.public_id || s.name || s.id || '').toUpperCase()
          const shortPub = pub.includes('-') ? pub.split('-').slice(0, 2).join('-') : pub
          return shortPub === cleanQp || pub === cleanQp
        })
        if (hit) {
          if (!cleanLoc) {
            cleanLoc = cleanInlineStationLine([hit.city, hit.street_number || hit.street || hit.address].filter(Boolean).join(', '))
          }
          if (cleanMod === '-' && hit.model) cleanMod = cleanInlineStationLine(hit.model) || '-'
        }
      } catch (_) {}
    }

    const pairs = extractOfferStationsPairs(target)
    const emptyIdx = pairs.findIndex(p => !p.qp)
    if (emptyIdx !== -1) {
      pairs[emptyIdx] = {
        qp: cleanQp,
        isCode: /^(?:QP|ST)-\d+/i.test(cleanQp),
        location: cleanLoc || pairs[emptyIdx].location || '',
        model: cleanMod !== '-' ? cleanMod : (pairs[emptyIdx].model || '-')
      }
    } else if (!pairs.some(p => p.qp.toLowerCase() === cleanQp.toLowerCase())) {
      pairs.push({
        qp: cleanQp,
        isCode: /^(?:QP|ST)-\d+/i.test(cleanQp),
        location: cleanLoc,
        model: cleanMod
      })
    }

    const qpJoined = pairs.map(p => p.qp || '-').join('\n')
    const locJoined = pairs.map(p => p.location || '-').join('\n')

    if (target.snapshot && typeof target.snapshot === 'object') {
      const nextSnap = {
        ...JSON.parse(JSON.stringify(target.snapshot)),
        stations: pairs.map(p => ({
          qp: p.qp || '-',
          location: p.location || '-',
          model: p.model || '-'
        }))
      }
      return await saveOffer({
        ...target,
        scope_type: 'STATION',
        station_qp: qpJoined,
        station_location: locJoined,
        snapshot: nextSnap,
        snapshot_json: JSON.stringify(nextSnap),
        saveAsDraft: !hasOfficialOesNumber(target),
        assignNewNumber: false
      })
    }

    target.scope_type = 'STATION'
    await updateOfferField(target.id, 'scope_type', 'STATION')
    await updateOfferField(target.id, 'station_qp', qpJoined)
    if (cleanLoc) await updateOfferField(target.id, 'station_location', locJoined)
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
    isSyncingBackground,
    isSaving,
    error,
    kpiStats,
    pendingOpenOfferId,
    pendingDraftFromTicket,
    OFFER_SCOPE_TYPES,
    resolveOfferScopeType,
    hasOfficialOesNumber,
    isOfferDraft,
    extractOfferStationsPairs,
    matchesOfferQueue,
    isOfferArchived,
    toggleOfferVersionsAccordion,
    getOfferVersionChain,
    fetchOffersData,
    requestOfferFromTicket,
    saveOffer,
    assignStationToOffer,
    deleteOffer,
    deleteOfferVersion,
    updateOfferField,
    toggleCollective,
    toggleFlag,
    saveCatalogItem,
    deleteCatalogItem,
    mergeOfferIntoExisting,
    sendOfferToTickets,
    linkTicketToOffer,
    fetchOfferCaseFolder,
    uploadFileToOfferFolder,
    attachOfferPdfFromFile,
    previewPdf,
    generatePdf,
    getOffersForTicket,
    openOfferInPanel,
    openNewOfferFromTicket,
    hasLoaded,
    ensureOffersLoaded
  }
})