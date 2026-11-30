import { getActivePinia } from 'pinia'
import { useAuthStore } from '../stores/useAuthStore'

// Klucze techniczne UI/Map pomijane przy głębokim skanowaniu rekordu
const IGNORED_SCAN_KEYS = new Set([
  'marker', 'infowindow', 'polyline', 'bounds', 'computedstyle',
  'icon', 'iconpreviewbase64', 'svg', 'rawsvg', 'base64', 'base64data',
  'dataurl', 'thumburl', 'zone_geometry'
])

const BOOL_LABELS_MAP = {
  is_collective: 'zbiorcza faktura zbiorcza',
  is_flagged: 'flaga uwaga wymaga uwagi',
  is_muted: 'wyciszona wyciszone',
  mobile_muted: 'mobilna wyciszona',
  hasReport: 'raport posiada raport',
  isScheduled: 'zaplanowana w grafiku harmonogram',
  hasOpenTicket: 'awaria zgloszenie aktywne'
}

const plMap = { 'ą': 'a', 'ć': 'c', 'ę': 'e', 'ł': 'l', 'ń': 'n', 'ó': 'o', 'ś': 's', 'ź': 'z', 'ż': 'z' }

export function normalizePL(s) {
  if (s === null || s === undefined) return ''
  return String(s).toLowerCase().replace(/[ąćęłńóśźż]/g, m => plMap[m] || m)
}

const resolveCurrentUserNormalized = () => {
  try {
    if (getActivePinia()) {
      const auth = useAuthStore()
      const raw = auth.user?.username || auth.user?.email || ''
      if (raw) {
        return normalizePL(String(raw).split('@')[0].replace(/[._-]+/g, ' ').trim())
      }
    }
    const saved = localStorage.getItem('ekoen_user_session')
    if (saved) {
      const parsed = JSON.parse(saved)
      const raw = parsed?.username || parsed?.email || ''
      if (raw) return normalizePL(String(raw).split('@')[0].replace(/[._-]+/g, ' ').trim())
    }
  } catch (_) {}
  return normalizePL(String(window.CURRENT_USERNAME || '').replace(/[._-]+/g, ' '))
}

// Rekurencyjnie wyciąga tekst ze wszystkich pól obiektu, tablic podrzędnych i zapisanych JSON-ów
function collectAllRecordText(val, depth = 0, out = []) {
  if (val === null || val === undefined || depth > 4) return out

  const t = typeof val
  if (t === 'string') {
    const trimmed = val.trim()
    if (!trimmed) return out
    if (trimmed.length > 2000 && (trimmed.startsWith('data:') || !trimmed.includes(' '))) return out

    if ((trimmed.startsWith('{') && trimmed.endsWith('}')) || (trimmed.startsWith('[') && trimmed.endsWith(']'))) {
      try {
        collectAllRecordText(JSON.parse(trimmed), depth + 1, out)
        return out
      } catch (_) {}
    }
    out.push(trimmed)
    return out
  }

  if (t === 'number') {
    if (!isNaN(val)) out.push(String(val))
    return out
  }

  if (t === 'boolean') return out

  if (Array.isArray(val)) {
    for (let i = 0; i < val.length; i++) {
      collectAllRecordText(val[i], depth + 1, out)
    }
    return out
  }

  if (t === 'object') {
    const keys = Object.keys(val)
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i]
      const kLow = k.toLowerCase()
      if (IGNORED_SCAN_KEYS.has(kLow)) continue

      const child = val[k]
      if (typeof child === 'boolean') {
        if (child && BOOL_LABELS_MAP[k]) out.push(BOOL_LABELS_MAP[k])
        continue
      }
      collectAllRecordText(child, depth + 1, out)
    }
  }

  return out
}

// Dynamiczne wyszukiwanie wartości po nazwie klucza w obiekcie (gdy użyto dowolnego prefiksu POLE:wartość)
function extractValuesByKeyHint(obj, normKeyHint, depth = 0, acc = []) {
  if (!obj || typeof obj !== 'object' || depth > 3) return acc

  if (Array.isArray(obj)) {
    obj.forEach(el => extractValuesByKeyHint(el, normKeyHint, depth + 1, acc))
    return acc
  }

  Object.keys(obj).forEach(k => {
    const kLow = k.toLowerCase()
    if (IGNORED_SCAN_KEYS.has(kLow)) return
    const kNorm = normalizePL(kLow.replace(/_/g, ' '))
    const val = obj[k]

    if (kLow.includes(normKeyHint) || kNorm.includes(normKeyHint)) {
      collectAllRecordText(val, depth + 1, acc)
    } else if (val && typeof val === 'object') {
      extractValuesByKeyHint(val, normKeyHint, depth + 1, acc)
    }
  })

  return acc
}

// Obsługa porównań liczbowych (np. KWOTA:>1000, STAN:<=3) oraz zwykłego dopasowania tekstu
function matchesFieldValues(targetRaw, searchValues) {
  const normTarget = normalizePL(targetRaw)
  const numInTarget = parseFloat(String(targetRaw ?? '').replace(/\s/g, '').replace(',', '.'))

  return searchValues.some(sv => {
    if (!sv) return true
    const numOpMatch = sv.match(/^(>=|<=|>|<|=)\s*(-?\d+(?:[.,]\d+)?)$/)
    if (numOpMatch && !isNaN(numInTarget)) {
      const op = numOpMatch[1]
      const cmpVal = parseFloat(numOpMatch[2].replace(',', '.'))
      if (op === '>') return numInTarget > cmpVal
      if (op === '>=') return numInTarget >= cmpVal
      if (op === '<') return numInTarget < cmpVal
      if (op === '<=') return numInTarget <= cmpVal
      if (op === '=') return numInTarget === cmpVal
    }
    return normTarget.includes(sv)
  })
}

const queryCache = new Map()

function parseQueryCached(qText) {
  const rawKey = String(qText ?? '')
  if (!rawKey.includes('@me') && !rawKey.includes('@ME') && queryCache.has(rawKey)) {
    return queryCache.get(rawKey)
  }

  const rawText = rawKey.trim()
  const query = normalizePL(rawText)
  const tokens = query.split(/\s+/).filter(Boolean)
  const parsed = { rawText, query, tokens, prefix: null, prefixNorm: '', searchValues: [] }

  const colonIdx = rawText.indexOf(':')
  if (colonIdx > 0) {
    parsed.prefix = rawText.slice(0, colonIdx).trim().toUpperCase()
    parsed.prefixNorm = normalizePL(parsed.prefix.toLowerCase().replace(/_/g, ' '))
    const valStr = rawText.slice(colonIdx + 1).trim()
    parsed.searchValues = valStr.split('|').map(s => normalizePL(s.trim())).filter(Boolean)

    if (
      ['TECH_EXACT', 'TECHNIK', 'SERWISANT', 'TECH', 'AUTOR', 'OPIEKUN'].includes(parsed.prefix) &&
      valStr.toUpperCase() === '@ME'
    ) {
      parsed.searchValues = [resolveCurrentUserNormalized()]
    }
  }

  if (queryCache.size > 600) queryCache.clear()
  if (!rawKey.toUpperCase().includes('@ME')) {
    queryCache.set(rawKey, parsed)
  }
  return parsed
}

// Dopasowanie pełnotekstowe: pojedyncza fraza oraz wielowyrazowe zapytania rozproszone po różnych kolumnach rekordu
function matchesFullRecordText(record, extraText, q) {
  const fullDump = normalizePL(collectAllRecordText(record).join(' ') + (extraText ? ' ' + extraText : ''))
  if (fullDump.includes(q.query)) return true
  if (q.tokens.length > 1) {
    return q.tokens.every(tok => fullDump.includes(tok))
  }
  return false
}

export function useSearchFilters() {

  // ==========================================
  // 1. ZGŁOSZENIA (AXON CONNECT + EKOEN + HISTORIA)
  // ==========================================
  const checkTicketSearch = (d, qText) => {
    if (!d) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'TECH_EXACT':
        case 'TECHNIK':
        case 'SERWISANT':
        case 'TECH':
          targetField = [d.technician_id, d.techName, d.diagnose_tech].filter(Boolean).join(' ') || 'brak przypisania'
          break
        case 'STATUS_EXACT':
        case 'STATUS':
        case 'STATUS_AXON':
        case 'STATUS_WEW':
          targetField = [d.status, d.ticket_status, d.t_status, d.req_status, d.settlement_status].filter(Boolean).join(' ')
          break
        case 'ID':
        case 'NUMER':
        case 'ZGLOSZENIE':
        case 'KOD':
          targetField = [d.ekoen_code, d.ticket_code, d.ticket_number, d.id, d.t_code, d.axon_ticket_id, d.linked_ekoen_id].filter(Boolean).join(' ')
          break
        case 'QP':
        case 'STACJA':
          targetField = [d.qp_id, d.qp_id_full, d.station_id, d.t_qp].filter(Boolean).join(' ')
          break
        case 'KLIENT':
        case 'FIRMA':
          targetField = [d.client, d.t_client, d.contact_name].filter(Boolean).join(' ')
          break
        case 'TYTUL':
        case 'TEMAT':
          targetField = [d.title, d.subject, d.t_title].filter(Boolean).join(' ')
          break
        case 'PRIORYTET':
          targetField = d.priority || ''
          break
        case 'KATEGORIA':
        case 'TYP':
        case 'KAT':
          targetField = [d.category, d.t_category, d.priority].filter(Boolean).join(' ')
          break
        case 'PRODUKT':
        case 'MODEL':
          targetField = [d.product, d.manufacturer, d.station_model].filter(Boolean).join(' ')
          break
        case 'OPIS':
          targetField = d.description || d.t_desc || ''
          break
        case 'OSOBA':
        case 'KONTAKT':
          targetField = [d.contact_person, d.contact_name].filter(Boolean).join(' ')
          break
        case 'TEL':
        case 'TELEFON':
          targetField = d.contact_phone || ''
          break
        case 'MAIL':
        case 'EMAIL':
          targetField = d.contact_email || ''
          break
        case 'ADRES':
        case 'ULICA':
          targetField = [d.address, d.street, d.t_address].filter(Boolean).join(' ')
          break
        case 'ZIP':
        case 'KOD_POCZTOWY':
          targetField = [d.postcode, d.zip].filter(Boolean).join(' ')
          break
        case 'MIASTO':
          targetField = d.city || ''
          break
        case 'DATA':
        case 'UTWORZONO':
          targetField = [d.created_at, d.date_finished, d.date_closed, d.closed_at].filter(Boolean).join(' ')
          break
        case 'ZAPOTRZEBOWANIE':
        case 'UZUPELNIENIA':
          targetField = d.raw_info || ''
          break
        case 'STATUS_ZAPOTRZEBOWANIA':
        case 'STATUS_CZESCI':
          targetField = d.req_status || ''
          break
        case 'DIAGNOZA':
          targetField = d.raw_diagnoza || ''
          break
        case 'NOTATKA':
        case 'UWAGI':
        case 'UWAGA':
          targetField = [d.notes, d.attention_note, d.attention_status, d.attention_by].filter(Boolean).join(' ')
          break
        case 'CZESCI':
        case 'UZYTE_CZESCI':
          targetField = d.parts_str || ''
          break
        case 'ROZLICZENIE':
          targetField = [d.settlement_status, d.saved_data ? collectAllRecordText(d.saved_data).join(' ') : ''].join(' ')
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(d, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    const unassignedHint = (!d.techName && !d.technician_id) ? 'brak przypisania nieprzypisane' : ''
    return matchesFullRecordText(d, unassignedHint, q)
  }

  // ==========================================
  // 2. KLIENCI CRM (WSZYSTKIE DANE KLIENTA + POWIĄZANE STACJE)
  // ==========================================
  const checkClientSearch = (c, qText, allStations = []) => {
    if (!c) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    const clientStations = (allStations || []).filter(s => {
      const sid = String(s.client_id || s.clientId || s.client_name || '').trim()
      return sid === String(c.id).trim() || sid.toLowerCase() === String(c.name || '').trim().toLowerCase()
    })

    const stationsDump = clientStations.map(s => collectAllRecordText(s).join(' ')).join(' ')

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'FIRMA':
        case 'KLIENT':
        case 'NAZWA':
          targetField = c.name || ''
          break
        case 'NIP':
          targetField = c.nip || ''
          break
        case 'MIASTO':
        case 'ADRES':
        case 'LOKALIZACJA':
          targetField = [c.address, c.city, stationsDump].filter(Boolean).join(' ')
          break
        case 'OSOBA':
        case 'KONTAKT':
          targetField = c.contact_person || c.contactPerson || ''
          break
        case 'TEL':
        case 'TELEFON':
          targetField = c.phone || ''
          break
        case 'MAIL':
        case 'EMAIL':
          targetField = c.email || ''
          break
        case 'SLA':
          targetField = c.sla_hours ?? ''
          break
        case 'MRR':
          targetField = c.mrr ?? ''
          break
        case 'NOTATKA':
        case 'UWAGI':
          targetField = c.notes || ''
          break
        case 'STACJA':
        case 'QP':
        case 'TECHNIK':
        case 'REJON':
        case 'MODEL':
        case 'ZGLOSZENIE':
        case 'TICKET':
          targetField = stationsDump
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(c, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    return matchesFullRecordText(c, stationsDump, q)
  }

  // ==========================================
  // 3. ROZLICZENIA I BILING (EEP EUR + EKOEN PLN + WSZYSTKIE WIZYTY)
  // ==========================================
  const checkBillingSearch = (item, qText) => {
    if (!item) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    const sd = item.saved_data || {}

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'NUMER':
        case 'ID':
        case 'ZGLOSZENIE':
          targetField = [item.ticket_id, item.id, item.raw_id, item.eko_id, sd.eko_id].filter(Boolean).join(' ')
          break
        case 'OFERTA':
        case 'OES':
          targetField = [item.offer_number, sd.offer_number].filter(Boolean).join(' ')
          break
        case 'TRYB':
          targetField = [item.settlement_mode, sd.settlement_mode].filter(Boolean).join(' ') || 'EEP'
          break
        case 'KLIENT':
        case 'FIRMA':
          targetField = [item.client, sd.client].filter(Boolean).join(' ')
          break
        case 'QP':
        case 'STACJA':
          targetField = [item.qp, item.station_id, sd.qp].filter(Boolean).join(' ')
          break
        case 'DATA':
        case 'REALIZACJA':
          targetField = [item.closed_date, item.created_date, item.date, sd.date].filter(Boolean).join(' ')
          break
        case 'TECHNIK':
        case 'SERWISANT':
        case 'TECH_EXACT':
        case 'TECH':
          targetField = [
            item.technician, item.tech, sd.tech,
            ...(Array.isArray(sd.visits_array) ? sd.visits_array.map(v => v.tech) : [])
          ].filter(Boolean).join(' ')
          break
        case 'TYP':
          targetField = [item.category, item.type, sd.type].filter(Boolean).join(' ')
          break
        case 'POZYCJE':
        case 'CENNIK':
          targetField = [item.items_str, item.raw_info, sd.items_str].filter(Boolean).join(' ')
          break
        case 'KWOTA':
        case 'EUR':
          targetField = item.total_eur ?? sd.total_eur ?? ''
          break
        case 'PLN':
        case 'NETTO':
          targetField = item.total_pln ?? sd.total_pln ?? ''
          break
        case 'FV':
        case 'FAKTURA':
          targetField = [item.invoice_issued, sd.invoice_issued].filter(Boolean).join(' ')
          break
        case 'TRASA':
        case 'KM':
          targetField = [item.route, sd.route, item.km, sd.km].filter(Boolean).join(' ')
          break
        case 'NOCLEG':
          targetField = [item.lodging, sd.lodging].filter(Boolean).join(' ')
          break
        case 'STATUS':
        case 'STATUS_EXACT':
          targetField = [item.status, item.ticket_status, item.billing_status, item.billing_state, sd.status_rozliczenia].filter(Boolean).join(' ')
          break
        case 'KOMENTARZ':
        case 'UWAGI':
          targetField = [item.notes, sd.notes].filter(Boolean).join(' ')
          break
        case 'RBH':
        case 'ROBOCZOGODZINY':
          targetField = item.rbh ?? sd.rbh ?? ''
          break
        case 'DOJAZD':
          targetField = item.travel ?? sd.travel ?? ''
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(item, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    return matchesFullRecordText(item, '', q)
  }

  // ==========================================
  // 4. BAZA STACJI (INFRASTRUKTURA QP)
  // ==========================================
  const checkStationSearch = (s, qText, extraContextText = '') => {
    if (!s) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'QP':
        case 'STACJA':
        case 'ID':
          targetField = [s.public_id, s.name, s.id, s.shortQp].filter(Boolean).join(' ')
          break
        case 'KLIENT':
        case 'FIRMA':
          targetField = [s.client_name, s.client_id, s.client, extraContextText].filter(Boolean).join(' ')
          break
        case 'MODEL':
        case 'PRODUKT':
          targetField = [s.model, s.station_model, s.product].filter(Boolean).join(' ')
          break
        case 'MIASTO':
          targetField = s.city || ''
          break
        case 'ADRES':
        case 'ULICA':
          targetField = [s.street, s.street_number, s.address].filter(Boolean).join(' ')
          break
        case 'KRAJ':
        case 'REGION':
        case 'REJON':
          targetField = [s.country, s.region, s.geo_region].filter(Boolean).join(' ')
          break
        case 'UDT':
        case 'PRZEGLAD':
          targetField = s.inspection_date || ''
          break
        case 'TECHNIK':
        case 'TECH':
        case 'TECH_EXACT':
        case 'OPIEKUN':
          targetField = [s.technician_id, s.technician, s.ticket_technician, extraContextText].filter(Boolean).join(' ')
          break
        case 'STATUS':
        case 'STATUS_EXACT':
          targetField = [s.status, s.ticket_status].filter(Boolean).join(' ')
          break
        case 'ZGLOSZENIE':
        case 'TICKET':
          targetField = [s.active_ticket_id, s.ticket_category, s.ticket_status].filter(Boolean).join(' ')
          break
        case 'GPS':
          targetField = [s.gps_lat, s.gps_lng].filter(Boolean).join(', ')
          break
        case 'INFO':
        case 'LOGISTYKA':
        case 'NOTATKA':
          targetField = [s.logistics_info, s.notes, s.additional_info].filter(Boolean).join(' ')
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(s, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    return matchesFullRecordText(s, extraContextText, q)
  }

  // ==========================================
  // 5. OFERTY I WYCENY CPQ (sys_offers + snapshot pozycji)
  // ==========================================
  const checkOfferSearch = (o, qText) => {
    if (!o) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'OFERTA':
        case 'OES':
        case 'NUMER':
        case 'ID':
          targetField = [o.offer_number, o.id, o.eep_order].filter(Boolean).join(' ')
          break
        case 'KLIENT':
        case 'FIRMA':
          targetField = [o.client_name, o.client_nip, o.client_contact, o.client_address].filter(Boolean).join(' ')
          break
        case 'NIP':
          targetField = o.client_nip || ''
          break
        case 'QP':
        case 'STACJA':
          targetField = [o.station_qp, o.station_location].filter(Boolean).join(' ')
          break
        case 'ZGLOSZENIE':
        case 'TICKET':
          targetField = [o.ticket_ids, o.eep_order].filter(Boolean).join(' ')
          break
        case 'STATUS':
        case 'STATUS_EXACT':
          targetField = [o.status_offer, o.status_exec, o.status_billing].filter(Boolean).join(' ')
          break
        case 'KWOTA':
        case 'NETTO':
        case 'PLN':
          targetField = o.total_netto ?? ''
          break
        case 'AUTOR':
        case 'ZGLASZAJACY':
        case 'TECH':
          targetField = [o.author, o.requested_by].filter(Boolean).join(' ')
          break
        case 'OPIS':
        case 'TEMAT':
        case 'NOTATKA':
          targetField = [o.project_name, o.description, o.internal_notes].filter(Boolean).join(' ')
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(o, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    return matchesFullRecordText(o, '', q)
  }

  // ==========================================
  // 6. MAGAZYN CZĘŚCI, LOGI I FLOTA (sys_parts + sys_inventory_logs)
  // ==========================================
  const checkStorageSearch = (p, qText) => {
    if (!p) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'SKU':
        case 'KOD':
        case 'INDEKS':
        case 'ID':
          targetField = [p.id_sku, p.sku, p.part_sku, p.id, p.serial_number].filter(Boolean).join(' ')
          break
        case 'NAZWA':
        case 'CZESC':
          targetField = p.name || p.part_name || ''
          break
        case 'KATEGORIA':
        case 'KAT':
        case 'TYP':
          targetField = [p.category, p.vehicle_type, p.operation_type].filter(Boolean).join(' ')
          break
        case 'STAN':
        case 'ZG':
          targetField = p.zg_stock ?? p.quantity ?? ''
          break
        case 'WAW':
        case 'WARSZAWA':
          targetField = p.warsaw_stock ?? ''
          break
        case 'CENA':
        case 'KWOTA':
          targetField = p.price ?? ''
          break
        case 'FV':
        case 'FAKTURA':
        case 'POCHODZENIE':
          targetField = [p.invoice, p.origin].filter(Boolean).join(' ')
          break
        case 'AUTO':
        case 'REJESTRACJA':
        case 'POJAZD':
          targetField = [p.vehicle_plate, p.vehicle_type, p.service_status, p.inspection_date, p.insurance_date].filter(Boolean).join(' ')
          break
        case 'ZLECENIE':
        case 'TICKET':
          targetField = p.ticket_id || ''
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(p, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    return matchesFullRecordText(p, '', q)
  }

  // ==========================================
  // 7. ZASOBY TECHNICZNE / KADRY (sys_technicians)
  // ==========================================
  const checkTechnicianSearch = (t, qText) => {
    if (!t) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    if (q.prefix && q.searchValues.length > 0) {
      let targetField = null

      switch (q.prefix) {
        case 'IMIE':
        case 'NAZWISKO':
        case 'TECHNIK':
        case 'TECH':
          targetField = t.name || ''
          break
        case 'TEL':
        case 'TELEFON':
          targetField = t.phone || ''
          break
        case 'AUTO':
        case 'REJESTRACJA':
          targetField = [t.car_plate, t.car_category].filter(Boolean).join(' ')
          break
        case 'SEP':
        case 'UPRAWNIENIA':
          targetField = t.sep_expiry || ''
          break
        case 'UMOWA':
          targetField = t.contract_expiry || ''
          break
        default: {
          const dynamicHits = extractValuesByKeyHint(t, q.prefixNorm)
          if (dynamicHits.length > 0) targetField = dynamicHits.join(' ')
        }
      }

      if (targetField !== null) {
        return matchesFieldValues(targetField, q.searchValues)
      }
    }

    return matchesFullRecordText(t, '', q)
  }

  // ==========================================
  // 8. HARMONOGRAM I UNIWERSALNY SKANER DOWOLNEGO REKORDU
  // ==========================================
  const checkUniversalSearch = (record, qText, extraContextText = '') => {
    if (!record) return false
    const q = parseQueryCached(qText)
    if (!q.query) return true

    if (q.prefix && q.searchValues.length > 0) {
      const dynamicHits = extractValuesByKeyHint(record, q.prefixNorm)
      if (dynamicHits.length > 0) {
        return matchesFieldValues(dynamicHits.join(' '), q.searchValues)
      }
    }

    return matchesFullRecordText(record, extraContextText, q)
  }

  return {
    normalizePL,
    checkTicketSearch,
    checkClientSearch,
    checkBillingSearch,
    checkStationSearch,
    checkOfferSearch,
    checkStorageSearch,
    checkTechnicianSearch,
    checkScheduleSearch: checkUniversalSearch,
    checkUniversalSearch
  }
}