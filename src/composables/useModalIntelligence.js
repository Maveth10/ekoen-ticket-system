import { ref, computed } from 'vue'
import { useMapStore } from '../stores/useMapStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useClientsStore } from '../stores/useClientsStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useOffersStore } from '../stores/useOffersStore'

// Oficjalny katalog modeli ładowarek Ekoenergetyka
export const EKOENERGETYKA_MODELS = [
  'Axon Easy 60',
  'Axon Easy 120',
  'Axon Easy 180',
  'Axon Easy 240',
  'Axon Easy 400',
  'Axon Easy 1.0',
  'Axon Easy 1.2',
  'Axon Easy 1.3',
  'Axon Side DLBS',
  'Axon Side 360',
  'Axon Side 500',
  'SAT 400',
  'SAT 600',
  'SAT Box',
  'Axon City',
  'Axon Pole'
]

// ============================================================================
// 1. GLOBALNA KOLEJKA ZAPISU W TLE (FIFO PER KANAŁ — OCHRONA PRZED UTRATĄ DANYCH)
// ============================================================================
const channelChains = new Map()
const pendingSyncCount = ref(0)
const lastSyncError = ref('')
let unloadGuardBound = false

const bindBeforeUnloadGuard = () => {
  if (unloadGuardBound || typeof window === 'undefined') return
  unloadGuardBound = true
  window.addEventListener('beforeunload', (e) => {
    if (pendingSyncCount.value > 0) {
      e.preventDefault()
      e.returnValue = 'Trwa zapisywanie ostatnich zmian w chmurze...'
    }
  })
}

export function enqueueSyncTask(channel, taskFn, { onRollback, retries = 1 } = {}) {
  bindBeforeUnloadGuard()
  const key = channel || 'default'
  const prev = channelChains.get(key) || Promise.resolve()

  pendingSyncCount.value++

  const runWithRetry = async (attempt = 0) => {
    try {
      const res = await taskFn()
      if (res && res.success === false) {
        throw new Error(res.error || res.message || 'Błąd zapisu w bazie')
      }
      return res
    } catch (err) {
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 650))
        return runWithRetry(attempt + 1)
      }
      lastSyncError.value = err?.message || String(err)
      if (typeof onRollback === 'function') {
        try { onRollback(err) } catch (_) {}
      }
      throw err
    }
  }

  const next = prev
    .catch(() => {})
    .then(() => runWithRetry(0))
    .finally(() => {
      pendingSyncCount.value = Math.max(0, pendingSyncCount.value - 1)
    })

  channelChains.set(key, next)
  return next
}

// ============================================================================
// 2. INTELIGENTNE PODPOWIEDZI I ROZGŁASZANIE DANYCH MIĘDZY STORE'AMI (0 ms)
// ============================================================================
export const normalizeShortQp = (raw) => {
  const s = String(raw || '').trim()
  if (!s) return ''
  const parts = s.split('-')
  return parts.length >= 2 ? `${parts[0]}-${parts[1]}`.toUpperCase() : s.toUpperCase()
}

export function useModalIntelligence() {
  const mapStore = useMapStore()
  const stationsStore = useStationsStore()
  const clientsStore = useClientsStore()
  const ticketsStore = useTicketsStore()
  const scheduleStore = useScheduleStore()
  const offersStore = useOffersStore()

  // Ciche dociągnięcie słowników w tle, jeśli użytkownik otworzył modal od razu po starcie
  const ensureReferenceData = () => {
    if (!mapStore.stations?.length && !stationsStore.stations?.length && !mapStore.isLoading) {
      mapStore.fetchMapData?.(true)
    }
    if (!ticketsStore.tickets?.length && !ticketsStore.isLoading) {
      ticketsStore.fetchTicketsData?.()
    }
    if (!offersStore.hasLoaded && !offersStore.isLoading) {
      offersStore.fetchOffersData?.(true)
    }
  }

  const allStations = computed(() => {
    const primary = stationsStore.stations?.length ? stationsStore.stations : (mapStore.stations || [])
    return Array.isArray(primary) ? primary : []
  })

  // Zunifikowany słownik klientów (sys_clients + klienci z mapy + dane NIP/adres z ofert + operatorzy ze stacji)
  const unifiedClients = computed(() => {
    const byName = new Map()
    const byId = new Map()

    const upsert = (entry) => {
      const name = String(entry?.name || '').trim()
      if (!name || name === '-' || name.toLowerCase() === 'brak danych') return
      const key = name.toLowerCase()
      const existing = byName.get(key) || {
        id: '',
        name,
        nip: '',
        address: '',
        contact_person: '',
        phone: '',
        email: '',
        contactSummary: '',
        sla_hours: '48H',
        mrr: 0,
        color_hex: '#58b347',
        notes: '',
        stationsCount: 0,
        inCrm: false
      }

      if (entry.id && !existing.id) existing.id = String(entry.id)
      if (entry.nip && !existing.nip) existing.nip = String(entry.nip)
      if (entry.address && !existing.address) existing.address = String(entry.address)
      if (entry.contact_person && !existing.contact_person) existing.contact_person = String(entry.contact_person)
      if (entry.phone && !existing.phone) existing.phone = String(entry.phone)
      if (entry.email && !existing.email) existing.email = String(entry.email)
      if (entry.sla_hours) existing.sla_hours = entry.sla_hours
      if (entry.mrr !== undefined && entry.mrr !== '') existing.mrr = Number(entry.mrr) || 0
      if (entry.color_hex || entry.color) existing.color_hex = entry.color_hex || entry.color
      if (entry.notes && !existing.notes) existing.notes = String(entry.notes)
      if (entry.inCrm) existing.inCrm = true

      const summaryParts = [existing.contact_person, existing.email, existing.phone].filter(Boolean)
      existing.contactSummary = entry.contactSummary || summaryParts.join(', ')

      byName.set(key, existing)
      if (existing.id) byId.set(existing.id.toLowerCase(), existing)
    }

    ;(clientsStore.clients || []).forEach(c => upsert({ ...c, inCrm: true }))
    ;(mapStore.clients || []).forEach(c => upsert({ ...c, inCrm: true }))
    ;(offersStore.clients || []).forEach(c => upsert({ ...c, inCrm: true }))

    ;(offersStore.offers || []).forEach(o => {
      if (!o?.client_name) return
      upsert({
        id: o.client_id || '',
        name: o.client_name,
        nip: o.client_nip || '',
        address: o.client_address || '',
        contactSummary: o.client_contact || ''
      })
    })

    // Zliczanie stacji przypisanych do klienta + wykrywanie nowych operatorów z sys_stations
    allStations.value.forEach(s => {
      const rawCid = String(s.client_id || s.client_name || s.client || '').trim()
      if (!rawCid) return
      const matchedById = byId.get(rawCid.toLowerCase())
      if (matchedById) {
        matchedById.stationsCount++
      } else {
        const matchedByName = byName.get(rawCid.toLowerCase())
        if (matchedByName) {
          matchedByName.stationsCount++
        } else if (!/^[0-9a-f-]{24,}$/i.test(rawCid)) {
          upsert({ name: rawCid, inCrm: false })
          const created = byName.get(rawCid.toLowerCase())
          if (created) created.stationsCount++
        }
      }
    })

    return {
      list: Array.from(byName.values()).sort((a, b) => a.name.localeCompare(b.name, 'pl')),
      byName,
      byId
    }
  })

  const resolveClientName = (idOrName) => {
    const raw = String(idOrName || '').trim()
    if (!raw) return ''
    const byIdHit = unifiedClients.value.byId.get(raw.toLowerCase())
    if (byIdHit) return byIdHit.name
    return raw
  }

  // Indeks stacji po kodzie QP (O(1))
  const stationsIndex = computed(() => {
    const byQp = new Map()
    const list = []

    allStations.value.forEach(s => {
      const shortQp = normalizeShortQp(s.public_id || s.name || s.id)
      if (!shortQp) return
      const clientName = resolveClientName(s.client_name || s.client_id || s.client)
      const city = String(s.city || '').trim()
      const street = String(s.street_number || s.street || '').trim()
      const location = [city, street].filter(Boolean).join(', ')
      const model = String(s.model || s.station_model || '').trim()

      const item = {
        id: s.id,
        qp: shortQp,
        fullId: s.public_id || shortQp,
        clientName,
        clientId: s.client_id || '',
        city,
        street,
        location,
        model: model || '-',
        techName: s.technician_id || s.technician || '',
        activeTicketId: s.active_ticket_id || '',
        lat: s.gps_lat,
        lng: s.gps_lng,
        raw: s
      }
      if (!byQp.has(shortQp)) byQp.set(shortQp, item)
      list.push(item)
    })

    return { list, byQp }
  })

  // Katalog modeli ładowarek (modele Ekoenergetyka + unikalne modele wpisane już w bazie stacji)
  const chargerModelSuggestions = computed(() => {
    const set = new Set(EKOENERGETYKA_MODELS)
    allStations.value.forEach(s => {
      const m = String(s.model || '').trim()
      if (m && m !== '-' && !m.toLowerCase().includes('alpitronic')) {
        set.add(m)
      }
    })
    return Array.from(set)
  })

  // Połączony indeks zgłoszeń (Axon Connect + Ekoen EE_XXX)
  const unifiedTickets = computed(() => {
    const byCode = new Map()
    const list = []

    const pushTicket = (t, fallbackMod = 'axon') => {
      if (!t) return
      const isEko = Boolean(t.ekoen_code || String(t.ticket_number || '').startsWith('EE_') || fallbackMod === 'ekoen')
      const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.t_code || t.id || '').replace(/^#/, '').trim()
      if (!code) return

      const qp = normalizeShortQp(t.qp_id || t.station_id || t.t_qp)
      const stFallback = qp ? stationsIndex.value.byQp.get(qp) : null
      const clientName = resolveClientName(t.client || t.contact_name || t.t_client || stFallback?.clientName || '')
      const location = [t.city, t.address || t.street].filter(Boolean).join(', ') || stFallback?.location || ''

      const entry = {
        id: t.id || code,
        code,
        module: isEko ? 'ekoen' : 'axon',
        qp,
        clientName,
        location,
        model: t.product || stFallback?.model || '',
        title: String(t.title || t.subject || t.t_title || '').trim(),
        description: String(t.description || t.t_desc || '').trim(),
        diagnosis: String(t.raw_diagnoza || '').trim(),
        partsStr: String(t.parts_str || '').trim(),
        eepOrder: isEko ? String(t.axon_ticket_id || '').trim() : code,
        status: String(t.ticket_status || t.status || t.t_status || '').trim(),
        raw: t
      }

      const low = code.toLowerCase()
      if (!byCode.has(low)) {
        byCode.set(low, entry)
        list.push(entry)
      }
      if (t.id) byCode.set(String(t.id).toLowerCase(), entry)
    }

    ;(ticketsStore.tickets || []).forEach(t => pushTicket(t, 'axon'))
    ;(scheduleStore.tickets || []).forEach(t => pushTicket(t, 'ekoen'))

    return { list, byCode }
  })

  const findStationByQp = (rawQp) => {
    const norm = normalizeShortQp(rawQp)
    if (!norm) return null
    if (stationsIndex.value.byQp.has(norm)) return stationsIndex.value.byQp.get(norm)
    const numeric = norm.replace(/^QP-?/i, '')
    if (numeric.length >= 3) {
      return stationsIndex.value.byQp.get(`QP-${numeric}`) || null
    }
    return null
  }

  const suggestStations = (query = '', clientFilter = '', limit = 10) => {
    const q = String(query || '').toLowerCase().trim()
    const cLow = String(clientFilter || '').toLowerCase().trim()
    let pool = stationsIndex.value.list

    if (!q && cLow) {
      const forClient = pool.filter(s => s.clientName.toLowerCase() === cLow)
      if (forClient.length > 0) pool = forClient
    }

    if (!q) return pool.slice(0, limit)

    return pool
      .filter(s => `${s.qp} ${s.city} ${s.street} ${s.clientName} ${s.model}`.toLowerCase().includes(q))
      .slice(0, limit)
  }

  const findTicketByCode = (rawCode) => {
    const firstToken = String(rawCode || '').split(/[,;\s]+/)[0]?.replace(/^#/, '').trim().toLowerCase()
    if (!firstToken) return null
    return unifiedTickets.value.byCode.get(firstToken) || null
  }

  const suggestTickets = (query = '', qpFilter = '', limit = 10) => {
    const q = String(query || '').toLowerCase().trim()
    const qpNorm = normalizeShortQp(qpFilter)
    let pool = unifiedTickets.value.list

    if (qpNorm && !q) {
      const forStation = pool.filter(t => t.qp === qpNorm)
      if (forStation.length > 0) return forStation.slice(0, limit)
    }

    if (!q) return pool.slice(0, limit)

    return pool
      .filter(t => `${t.code} ${t.qp} ${t.clientName} ${t.title} ${t.location}`.toLowerCase().includes(q))
      .slice(0, limit)
  }

  const findClientByName = (nameInput) => {
    const key = String(nameInput || '').trim().toLowerCase()
    if (!key) return null
    return unifiedClients.value.byName.get(key) || null
  }

  const suggestClients = (query = '', limit = 12) => {
    const q = String(query || '').toLowerCase().trim()
    const list = unifiedClients.value.list
    if (!q) return list.slice(0, limit)
    return list
      .filter(c => `${c.name} ${c.nip} ${c.contact_person} ${c.email}`.toLowerCase().includes(q))
      .slice(0, limit)
  }

  // Natychmiastowe rozpropagowanie nowego/zaktualizowanego klienta do wszystkich otwartych store'ów (0 ms)
  const broadcastClientUpdate = (clientPayload) => {
    if (!clientPayload?.name) return
    const normalized = {
      ...clientPayload,
      id: clientPayload.id || `CLI_TMP_${Date.now()}`,
      color_hex: clientPayload.color_hex || clientPayload.color || '#58b347',
      color: clientPayload.color || clientPayload.color_hex || '#58b347'
    }

    const patchArray = (arr) => {
      if (!Array.isArray(arr)) return
      const idx = arr.findIndex(c =>
        (c.id && String(c.id) === String(normalized.id)) ||
        String(c.name || '').trim().toLowerCase() === String(normalized.name).trim().toLowerCase()
      )
      if (idx > -1) arr[idx] = { ...arr[idx], ...normalized }
      else arr.unshift(normalized)
    }

    patchArray(clientsStore.clients)
    patchArray(mapStore.clients)
    patchArray(offersStore.clients)
  }

  return {
    pendingSyncCount,
    lastSyncError,
    ensureReferenceData,
    unifiedClients,
    stationsIndex,
    unifiedTickets,
    chargerModelSuggestions,
    findStationByQp,
    suggestStations,
    findTicketByCode,
    suggestTickets,
    findClientByName,
    suggestClients,
    broadcastClientUpdate
  }
}