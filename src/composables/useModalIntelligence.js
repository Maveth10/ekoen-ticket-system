import { ref, reactive, computed } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useMapStore } from '../stores/useMapStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useClientsStore } from '../stores/useClientsStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useTheme } from './useTheme'
import { resolveUserAccentHex, hexToRgba } from './techCredentials'
import { formatAccountName } from './userFormat'

export { hexToRgba }
export const hexWithAlpha = hexToRgba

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
const channelActiveCounts = reactive({})
const pendingSyncCount = ref(0)
const lastSyncError = ref('')
let unloadGuardBound = false
let activeSyncTaskOpId = ''

export function getCurrentSyncOpId() {
  return activeSyncTaskOpId
}

export function isChannelBusy(channel = 'default') {
  return (channelActiveCounts[channel] || 0) > 0
}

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
  const taskOpId = `OP_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

  pendingSyncCount.value++
  channelActiveCounts[key] = (channelActiveCounts[key] || 0) + 1

  const runWithRetry = async (attempt = 0) => {
    activeSyncTaskOpId = taskOpId
    try {
      const res = await taskFn()
      activeSyncTaskOpId = ''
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
      channelActiveCounts[key] = Math.max(0, (channelActiveCounts[key] || 1) - 1)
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

const ELEVATED_APP_ROLES = ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER', 'KOORDYNATOR', 'DISPATCHER', 'DYSPOZYTOR', '*']

export const normalizeTechIdentityKey = (val) =>
  String(val || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export function useModalIntelligence() {
  const authStore = useAuthStore()
  const settingsStore = useSettingsStore()
  const storageStore = useStorageStore()
  const mapStore = useMapStore()
  const stationsStore = useStationsStore()
  const clientsStore = useClientsStore()
  const ticketsStore = useTicketsStore()
  const scheduleStore = useScheduleStore()
  const offersStore = useOffersStore()
  const techniciansStore = useTechniciansStore()
  const themeObj = useTheme()
  const { isDark } = themeObj

  const userRole = computed(() => String(authStore.user?.role || '').toUpperCase().trim())
  const isDev = computed(() => Boolean(authStore.isDev || userRole.value === 'DEV'))
  const isTechnician = computed(() => ['TECHNICIAN', 'SUBCONTRACTOR'].includes(userRole.value))
  const canManage = computed(() => !userRole.value || isDev.value || ELEVATED_APP_ROLES.includes(userRole.value))
  const canDeleteRecords = computed(() => canManage.value)
  const canOperateTickets = computed(() => canManage.value || isTechnician.value)

  // Jeśli zalogowany jest technik, cicho dociągnij bazę kadr do powiązania tożsamości
  if (isTechnician.value && !techniciansStore.technicians?.length && !techniciansStore.isLoading) {
    techniciansStore.fetchTechniciansData?.(true)
  }

  const allKnownTechsPool = computed(() => {
    const out = []
    const seen = new Set()
    const pushList = (arr) => {
      ;(arr || []).forEach(t => {
        if (!t || typeof t !== 'object') return
        const key = String(t.id || t.name || '').trim().toLowerCase()
        if (!key || seen.has(key)) return
        seen.add(key)
        out.push(t)
      })
    }
    pushList(techniciansStore.technicians)
    pushList(scheduleStore.techList)
    pushList(storageStore.techs)
    pushList(mapStore.techs)
    return out
  })

  const myTechRecord = computed(() => {
    const rawLogin = String(authStore.user?.email || authStore.user?.username || '').trim()
    if (!rawLogin) return null

    const loginLow = rawLogin.toLowerCase()
    const localRaw = loginLow.split('@')[0]
    const localSpaced = normalizeTechIdentityKey(localRaw.replace(/[._-]+/g, ' '))
    const localCompact = localSpaced.replace(/\s+/g, '')
    const formattedKey = normalizeTechIdentityKey(formatAccountName(rawLogin))
    const localTokens = localSpaced.split(' ').filter(Boolean)

    const pool = allKnownTechsPool.value
    if (pool.length === 0) return null

    // 1. Dopasowanie po e-mailu, pełnym imieniu i nazwisku lub inicjale + nazwisku
    for (let i = 0; i < pool.length; i++) {
      const t = pool[i]
      const tMail = String(t.email || '').trim().toLowerCase()
      if (tMail && tMail === loginLow) return t

      const tNameNorm = normalizeTechIdentityKey(t.name)
      if (!tNameNorm) continue
      if (tNameNorm === localSpaced || tNameNorm === formattedKey) return t

      const tTokens = tNameNorm.split(' ').filter(Boolean)
      if (tTokens.length >= 2) {
        const tFirst = tTokens[0]
        const tLast = tTokens[tTokens.length - 1]
        if (`${tLast} ${tFirst}` === localSpaced) return t
        if (`${tFirst}${tLast}` === localCompact || `${tFirst[0]}${tLast}` === localCompact) return t
        if (localTokens.length === 2 && localTokens[0].length === 1 && tFirst.startsWith(localTokens[0]) && tLast === localTokens[1]) {
          return t
        }
      }
    }

    // 2. Fallback dla loginu z samym unikalnym nazwiskiem (np. sagajdakow@...)
    if (localTokens.length === 1 && localTokens[0].length >= 3) {
      const needle = localTokens[0]
      const surnameHits = pool.filter(t => {
        const toks = normalizeTechIdentityKey(t.name).split(' ').filter(Boolean)
        return toks.length > 0 && toks[toks.length - 1] === needle
      })
      if (surnameHits.length === 1) return surnameHits[0]
    }

    return null
  })

  const myTechId = computed(() => String(myTechRecord.value?.id || '').trim())
  const myTechName = computed(() => String(myTechRecord.value?.name || '').trim())

  const isMyTechRecord = (target) => {
    if (!target) return false
    const rawLogin = String(authStore.user?.email || authStore.user?.username || '').trim().toLowerCase()
    const myIdLow = myTechId.value.toLowerCase()
    const myNameNorm = normalizeTechIdentityKey(myTechName.value || formatAccountName(rawLogin))

    if (typeof target === 'object') {
      const tId = String(target.id || '').trim().toLowerCase()
      const tMail = String(target.email || '').trim().toLowerCase()
      const tName = normalizeTechIdentityKey(target.name)
      if (myIdLow && tId && tId === myIdLow) return true
      if (rawLogin && tMail && tMail === rawLogin) return true
      if (myNameNorm && tName && tName === myNameNorm) return true
      return false
    }

    const parts = String(target).split(/[,;/]+/).map(s => s.trim()).filter(Boolean)
    return parts.some(part => {
      const pLow = part.toLowerCase()
      if (myIdLow && pLow === myIdLow) return true
      if (rawLogin && pLow === rawLogin) return true
      const pNorm = normalizeTechIdentityKey(part)
      return Boolean(myNameNorm && pNorm && pNorm === myNameNorm)
    })
  }

  const canEditTechRecord = (target) =>
    Boolean(canManage.value || (isTechnician.value && isMyTechRecord(target)))

  // Kolor główny i efekty wizualne (pełna obsługa dowolnego koloru Full RGB oraz żywej fali RGB)
  const activeAccentHex = computed(() => {
    if (!isDev.value) return '#58b347'
    const live = themeObj.liveAccentHex?.value || settingsStore.mainColor || '#58b347'
    return /^#[0-9A-Fa-f]{6}$/.test(live) ? live : '#58b347'
  })

  const effectWrapperClass = computed(() => {
    if (!isDev.value) return ''
    if (settingsStore.colorEffect === 'pulse') return 'fx-pulse'
    if (settingsStore.colorEffect === 'breathe') return 'fx-breathe'
    return ''
  })

  const accentCssVars = computed(() => ({
    '--acc': activeAccentHex.value,
    '--acc-soft': hexToRgba(activeAccentHex.value, isDark.value ? 0.18 : 0.10),
    '--acc-border': hexToRgba(activeAccentHex.value, isDark.value ? 0.48 : 0.38),
    '--acc-glow': hexToRgba(activeAccentHex.value, 0.45)
  }))

  // Ciche dociągnięcie słowników w tle bez blokowania interfejsu
  const ensureReferenceData = () => {
    if (!mapStore.stations?.length && !stationsStore.stations?.length && !mapStore.isLoading) {
      mapStore.fetchMapData?.(true)
    }
    if (!ticketsStore.tickets?.length && !ticketsStore.isLoading) {
      ticketsStore.fetchTicketsData?.(true)
    }
    if (!offersStore.hasLoaded && !offersStore.isLoading) {
      offersStore.fetchOffersData?.(true)
    }
    if (!storageStore.parts?.length && !storageStore.isLoading) {
      storageStore.fetchStorageData?.(true)
    }
    if (!techniciansStore.technicians?.length && !techniciansStore.isLoading) {
      techniciansStore.fetchTechniciansData?.(true)
    }
  }

  const allStations = computed(() => {
    const primary = stationsStore.stations?.length ? stationsStore.stations : (mapStore.stations || [])
    return Array.isArray(primary) ? primary : []
  })

  // Zunifikowany słownik klientów O(1)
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
        color_hex: activeAccentHex.value,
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
    return byIdHit ? byIdHit.name : raw
  }

  // Indeks stacji po kodzie QP O(1)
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

  // Połączony indeks zgłoszeń O(1) (Axon Connect + Ekoen EKO-XXXX / EE_XXX)
  const unifiedTickets = computed(() => {
    const byCode = new Map()
    const list = []

    const pushTicket = (t, fallbackMod = 'axon') => {
      if (!t) return
      const isEko = Boolean(
        t.ekoen_code ||
        /^(EE_|EKO-)/i.test(String(t.ticket_number || '')) ||
        fallbackMod === 'ekoen'
      )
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

  // Indeks części magazynowych O(1)
  const partsIndex = computed(() => {
    const bySku = new Map()
    const list = []
    ;(storageStore.parts || []).forEach(p => {
      if (!p) return
      const sku = String(p.id_sku || p.sku || p.id || '').trim()
      if (!sku) return
      const entry = {
        sku,
        name: String(p.name || '').trim() || sku,
        category: String(p.category || 'Inne').trim(),
        zgStock: parseInt(p.zg_stock, 10) || 0,
        wawStock: parseInt(p.warsaw_stock, 10) || 0,
        unit: p.unit || 'szt.',
        raw: p
      }
      bySku.set(sku.toLowerCase(), entry)
      list.push(entry)
    })
    return { list, bySku }
  })

  const findStationByQp = (rawQp) => {
    const norm = normalizeShortQp(rawQp)
    if (!norm) return null
    if (stationsIndex.value.byQp.has(norm)) return stationsIndex.value.byQp.get(norm)
    const numeric = norm.replace(/^QP-?/i, '')
    return numeric.length >= 3 ? (stationsIndex.value.byQp.get(`QP-${numeric}`) || null) : null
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
    return firstToken ? (unifiedTickets.value.byCode.get(firstToken) || null) : null
  }

  const suggestTickets = (query = '', qpFilter = '', limit = 10) => {
    const q = String(query || '').toLowerCase().trim()
    const qpNorm = normalizeShortQp(qpFilter)
    const pool = unifiedTickets.value.list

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
    return key ? (unifiedClients.value.byName.get(key) || null) : null
  }

  const suggestClients = (query = '', limit = 12) => {
    const q = String(query || '').toLowerCase().trim()
    const list = unifiedClients.value.list
    if (!q) return list.slice(0, limit)
    return list
      .filter(c => `${c.name} ${c.nip} ${c.contact_person} ${c.email}`.toLowerCase().includes(q))
      .slice(0, limit)
  }

  const suggestParts = (query = '', limit = 12) => {
    const q = String(query || '').toLowerCase().trim()
    const list = partsIndex.value.list
    if (!q) return list.slice(0, limit)
    return list
      .filter(p => `${p.sku} ${p.name} ${p.category}`.toLowerCase().includes(q))
      .slice(0, limit)
  }

  // Natychmiastowe rozpropagowanie nowego/zaktualizowanego klienta w 0 ms
  const broadcastClientUpdate = (clientPayload) => {
    if (!clientPayload?.name) return
    const fallbackCol = activeAccentHex.value
    const normalized = {
      ...clientPayload,
      id: clientPayload.id || `CLI_TMP_${Date.now()}`,
      color_hex: clientPayload.color_hex || clientPayload.color || fallbackCol,
      color: clientPayload.color || clientPayload.color_hex || fallbackCol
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

  // Natychmiastowe rozpropagowanie nowej/zaktualizowanej części w 0 ms
  const broadcastPartUpdate = (partPayload) => {
    const sku = String(partPayload?.id_sku || partPayload?.sku || '').trim()
    if (!sku) return
    const nextList = [...(storageStore.parts || [])]
    const idx = nextList.findIndex(p =>
      String(p.id_sku || p.sku || '').trim().toLowerCase() === sku.toLowerCase()
    )
    if (idx > -1) {
      nextList[idx] = { ...nextList[idx], ...partPayload }
    } else {
      nextList.unshift({
        id: partPayload.id || `part_${Date.now()}`,
        id_sku: sku,
        zg_stock: 0,
        warsaw_stock: 0,
        used_stock: 0,
        ...partPayload
      })
    }
    storageStore.parts = nextList
  }

  return {
    isDark,
    userRole,
    isDev,
    isTechnician,
    canManage,
    canDeleteRecords,
    canOperateTickets,
    myTechRecord,
    myTechId,
    myTechName,
    isMyTechRecord,
    canEditTechRecord,
    activeAccentHex,
    accentCssVars,
    effectWrapperClass,
    hexToRgba,
    hexWithAlpha,
    pendingSyncCount,
    lastSyncError,
    isChannelBusy,
    ensureReferenceData,
    unifiedClients,
    stationsIndex,
    unifiedTickets,
    partsIndex,
    chargerModelSuggestions,
    findStationByQp,
    suggestStations,
    findTicketByCode,
    suggestTickets,
    findClientByName,
    suggestClients,
    suggestParts,
    broadcastClientUpdate,
    broadcastPartUpdate
  }
}