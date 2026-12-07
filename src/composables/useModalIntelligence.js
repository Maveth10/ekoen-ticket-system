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
const externalChannelCounts = reactive({})
const pendingSyncCount = ref(0)
const lastSyncError = ref('')
let unloadGuardBound = false
let activeSyncTaskOpId = ''

const recomputeTotalPendingSync = () => {
  let sum = 0
  Object.values(channelActiveCounts).forEach(v => { sum += (Number(v) || 0) })
  Object.values(externalChannelCounts).forEach(v => { sum += (Number(v) || 0) })
  pendingSyncCount.value = Math.max(0, sum)
}

export function getCurrentSyncOpId() {
  return activeSyncTaskOpId
}

export function isChannelBusy(channel = 'default') {
  return ((channelActiveCounts[channel] || 0) + (externalChannelCounts[channel] || 0)) > 0
}

export function setExternalChannelBusyCount(channel, count) {
  bindBeforeUnloadGuard()
  const key = channel || 'default'
  externalChannelCounts[key] = Math.max(0, Number(count) || 0)
  recomputeTotalPendingSync()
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

export function enqueueSyncTask(channel, taskFn, { onRollback, retries = 1, rethrow = false } = {}) {
  bindBeforeUnloadGuard()
  const key = channel || 'default'
  const prev = channelChains.get(key) || Promise.resolve()
  const taskOpId = `OP_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`

  channelActiveCounts[key] = (channelActiveCounts[key] || 0) + 1
  recomputeTotalPendingSync()

  const runWithRetry = async (attempt = 0) => {
    activeSyncTaskOpId = taskOpId
    try {
      const promiseOrVal = taskFn(taskOpId)
      activeSyncTaskOpId = ''
      const res = await promiseOrVal
      if (res && typeof res === 'object' && res.success === false) {
        throw new Error(res.error || res.message || 'Błąd zapisu w bazie')
      }
      return res
    } catch (err) {
      activeSyncTaskOpId = ''
      if (attempt < retries) {
        await new Promise(r => setTimeout(r, 650))
        return runWithRetry(attempt + 1)
      }
      const errMsg = err?.message || String(err)
      lastSyncError.value = errMsg
      if (typeof onRollback === 'function') {
        try { onRollback(err) } catch (_) {}
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('ekoen:sync-error', {
          detail: { channel: key, error: errMsg, ts: Date.now() }
        }))
      }
      if (rethrow) throw err
      return { success: false, error: errMsg, __rolledBack: true }
    }
  }

  const next = prev
    .catch(() => {})
    .then(() => runWithRetry(0))
    .finally(() => {
      channelActiveCounts[key] = Math.max(0, (channelActiveCounts[key] || 1) - 1)
      recomputeTotalPendingSync()
    })

    channelChains.set(key, next)
    return next
  }
  
  // ============================================================================
  // 1B. GLOBALNY REJESTR I KOLEJKA FIFO TECZKI SPRAWY (0 ms UPLOAD + LIVE REFRESH)
  // ============================================================================
  export const caseFolderSyncVersion = ref(0)
  const optimisticCaseFilesByKey = reactive({})
  const knownCaseFolderUrlsByKey = reactive({})
  
  const normalizeCaseKeyToken = (raw) =>
    String(raw || '').replace(/^#/, '').trim().toLowerCase()
  
  const extractValidCaseKeys = (keysInput) => {
    const arr = Array.isArray(keysInput) ? keysInput : [keysInput]
    const out = []
    arr.forEach(k => {
      const clean = normalizeCaseKeyToken(k)
      if (clean && clean !== '-' && clean !== 'brak' && !out.includes(clean)) {
        out.push(clean)
      }
    })
    return out
  }
  
  export function inferSmartCaseCategoryTag(fileName, mimeType, sourceContext = 'TICKETS') {
    const up = String(fileName || '').toUpperCase()
    const mime = String(mimeType || '').toLowerCase()
    const isPdf = mime.includes('pdf') || /\.PDF$/i.test(up)
    const ctxUp = String(sourceContext || 'TICKETS').toUpperCase()
  
    if (ctxUp === 'OFFERS' && isPdf) return '[OFERTA]'
    if (up.includes('OFERTA') || up.includes('OES')) return '[OFERTA]'
    if (up.includes('RAPORT') || up.includes('REPORT') || up.includes('PROTOKOL') || up.includes('PROTOKÓŁ')) return '[RAPORT]'
    if (isPdf && ctxUp === 'TICKETS') return '[RAPORT]'
    if (mime.startsWith('image/') || up.includes('LOG') || up.includes('DIAGNOZ')) return '[DIAGNOZA]'
    return '[INNE]'
  }
  
  export function registerKnownCaseFolderUrl(keysInput, folderUrl) {
    const cleanUrl = String(folderUrl || '').trim()
    if (!cleanUrl) return
    const keys = extractValidCaseKeys(keysInput)
    keys.forEach(k => {
      knownCaseFolderUrlsByKey[k] = cleanUrl
    })
    caseFolderSyncVersion.value++
  }
  
  export function getKnownCaseFolderUrl(keysInput) {
    const keys = extractValidCaseKeys(keysInput)
    for (const k of keys) {
      if (knownCaseFolderUrlsByKey[k]) return knownCaseFolderUrlsByKey[k]
    }
    return ''
  }
  
  export function registerCaseFileInstant({ keys = [], fileObj, folderUrl = '', replaceTempId = '' } = {}) {
    const validKeys = extractValidCaseKeys(keys)
    if (validKeys.length === 0 || !fileObj) return null
  
    if (folderUrl) {
      validKeys.forEach(k => { knownCaseFolderUrlsByKey[k] = folderUrl })
    }
  
    const normalizedFile = {
      id: fileObj.id || `opt_cf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: fileObj.name || fileObj.fileName || 'Dokument',
      rawName: fileObj.rawName || String(fileObj.name || fileObj.fileName || '').replace(/^\[[^\]]+\]\s*/, '').trim(),
      mimeType: fileObj.mimeType || 'application/octet-stream',
      categoryTag: fileObj.categoryTag || inferSmartCaseCategoryTag(fileObj.name, fileObj.mimeType),
      url: fileObj.url || fileObj.pdfUrl || fileObj.previewUrl || '',
      previewUrl: fileObj.previewUrl || fileObj.url || '',
      thumbnailUrl: fileObj.thumbnailUrl || '',
      size: Number(fileObj.size) || 0,
      createdAt: fileObj.createdAt || new Date().toISOString(),
      registeredAtMs: Date.now(),
      isOptimistic: Boolean(fileObj.isOptimistic),
      uploadError: fileObj.uploadError || ''
    }
  
    validKeys.forEach(k => {
      const curList = Array.isArray(optimisticCaseFilesByKey[k]) ? [...optimisticCaseFilesByKey[k]] : []
      const matchIdx = curList.findIndex(item =>
        (replaceTempId && item.id === replaceTempId) ||
        item.id === normalizedFile.id ||
        (normalizedFile.rawName && item.rawName && item.rawName.toLowerCase() === normalizedFile.rawName.toLowerCase() && item.isOptimistic)
      )
      if (matchIdx > -1) {
        curList[matchIdx] = {
          ...curList[matchIdx],
          ...normalizedFile,
          previewUrl: normalizedFile.previewUrl || curList[matchIdx].previewUrl,
          thumbnailUrl: normalizedFile.thumbnailUrl || curList[matchIdx].thumbnailUrl
        }
      } else {
        curList.unshift(normalizedFile)
      }
      optimisticCaseFilesByKey[k] = curList
    })
  
    caseFolderSyncVersion.value++
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ekoen:case-folder-updated', {
        detail: { keys: validKeys, file: normalizedFile, folderUrl }
      }))
    }
    return normalizedFile
  }
  
  export function removeOptimisticCaseFile(keysInput, fileId) {
    const validKeys = extractValidCaseKeys(keysInput)
    if (!fileId) return
    validKeys.forEach(k => {
      if (Array.isArray(optimisticCaseFilesByKey[k])) {
        optimisticCaseFilesByKey[k] = optimisticCaseFilesByKey[k].filter(f => f.id !== fileId)
      }
    })
    caseFolderSyncVersion.value++
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('ekoen:case-folder-updated', {
        detail: { keys: validKeys, removedId: fileId }
      }))
    }
  }
  
  export function getOptimisticCaseFiles(keysInput) {
    const validKeys = extractValidCaseKeys(keysInput)
    const seen = new Set()
    const out = []
    const nowMs = Date.now()
  
    validKeys.forEach(k => {
      ;(optimisticCaseFilesByKey[k] || []).forEach(f => {
        // Wygaszamy nieoptymistyczne wpisy starsze niż 90 sekund (są już na stałe na liście z Google Drive)
        if (!f.isOptimistic && f.registeredAtMs && nowMs - f.registeredAtMs > 90000) return
        const dedupKey = `${f.id}|${(f.rawName || f.name || '').toLowerCase()}`
        if (seen.has(dedupKey)) return
        seen.add(dedupKey)
        out.push(f)
      })
    })
    return out
  }
  
  export function mergeServerAndOptimisticCaseFiles(keysInput, serverFiles = []) {
    const srv = Array.isArray(serverFiles) ? serverFiles : []
    const opt = getOptimisticCaseFiles(keysInput)
    if (opt.length === 0) return srv
  
    const srvIds = new Set(srv.map(s => String(s.id || '').trim()).filter(Boolean))
    const srvUrls = new Set(srv.map(s => String(s.url || s.viewUrl || '').trim()).filter(Boolean))
    const srvNamesLow = new Set(
      srv.map(s => String(s.name || '').replace(/^\[[^\]]+\]\s*/, '').trim().toLowerCase()).filter(Boolean)
    )
  
    const pendingToPrepend = opt.filter(o => {
      if (o.id && srvIds.has(String(o.id))) return false
      if (o.url && !o.url.startsWith('data:') && srvUrls.has(String(o.url))) return false
      if (!o.isOptimistic && o.rawName && srvNamesLow.has(o.rawName.toLowerCase())) return false
      return true
    })
  
    return [...pendingToPrepend, ...srv]
  }
  
  const readBrowserFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      if (typeof file?.dataUrl === 'string' && file.dataUrl.startsWith('data:')) {
        resolve(file.dataUrl)
        return
      }
      const reader = new FileReader()
      reader.onload = (ev) => resolve(String(ev.target?.result || ''))
      reader.onerror = (err) => reject(err)
      reader.readAsDataURL(file)
    })
  
    export async function enqueueCaseFilesUpload({
      keys = [],
      ticketId = '',
      internalId = '',
      offerId = '',
      qpId = '',
      attachmentsUrl = '',
      module = 'ekoen',
      sourceContext = 'TICKETS',
      categoryTag = '',
      explicitCategory = false,
      files = [],
      onOptimisticFileRegistered = null,
      onFileSynced = null
    } = {}) {
      const rawList = Array.from(files || []).filter(Boolean)
      if (rawList.length === 0) return []
    
      const allKeys = extractValidCaseKeys([...keys, ticketId, internalId, offerId])
      const effectiveMod = module === 'historia' ? 'axon' : (module || 'ekoen')
      const cleanQp = String(qpId || '').trim() === '-' ? '' : String(qpId || '').trim()
    
      const preparedItems = []
      for (let i = 0; i < rawList.length; i++) {
        const f = rawList[i]
        const fName = f.name || `Plik_${i + 1}`
        const fMime = f.type || f.mimeType || 'application/octet-stream'
        const isPdf = fMime.toLowerCase().includes('pdf') || /\.pdf$/i.test(fName)
        const tag = (explicitCategory && categoryTag && categoryTag !== '[AUTO]')
          ? categoryTag
          : ((isPdf || !categoryTag || categoryTag === '[AUTO]')
              ? inferSmartCaseCategoryTag(fName, fMime, sourceContext)
              : categoryTag)
        const cleanRaw = fName.replace(/^\[[^\]]+\]\s*/, '').trim() || fName
        const displayTagName = fName.startsWith('[') ? fName : `${tag} ${cleanRaw}`
        const dataUrl = await readBrowserFileAsDataUrl(f)
        const tempId = `opt_up_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 6)}`
    
        const optEntry = registerCaseFileInstant({
          keys: allKeys,
          folderUrl: attachmentsUrl || getKnownCaseFolderUrl(allKeys),
          fileObj: {
            id: tempId,
            name: displayTagName,
            rawName: cleanRaw,
            mimeType: fMime,
            categoryTag: tag,
            url: dataUrl,
            previewUrl: dataUrl,
            thumbnailUrl: fMime.startsWith('image/') ? dataUrl : '',
            size: f.size || 0,
            isOptimistic: true
          }
        })
    
        const metaItem = { fName, cleanRaw, fMime, tag, displayTagName, dataUrl, tempId, optEntry }
        preparedItems.push(metaItem)
        if (typeof onOptimisticFileRegistered === 'function') {
          try { onOptimisticFileRegistered(optEntry, metaItem) } catch (_) {}
        }
      }
    
      if (typeof google === 'undefined' || !google.script?.run?.uploadFileToCaseFolder) {
        return preparedItems.map(p => p.optEntry)
      }
    
      // Jedno wspólne zadanie w kanale 'case_files', przekazujące nowo utworzony folderUrl między plikami!
      enqueueSyncTask('case_files', async () => {
        let sharedFolderUrl = attachmentsUrl || getKnownCaseFolderUrl(allKeys) || ''
    
        for (const item of preparedItems) {
          const resRaw = await new Promise((resolve, reject) => {
            google.script.run
              .withSuccessHandler(resolve)
              .withFailureHandler(reject)
              .uploadFileToCaseFolder({
                ticketId: ticketId || internalId,
                internalId: internalId || ticketId,
                offerId: offerId || '',
                qpId: cleanQp,
                attachmentsUrl: sharedFolderUrl,
                module: effectiveMod,
                sourceContext,
                categoryTag: item.tag,
                explicitCategory: Boolean(explicitCategory),
                fileName: item.fName,
                mimeType: item.fMime,
                base64Data: item.dataUrl
              })
          })
  
        const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
        if (!res || res.success === false) {
          removeOptimisticCaseFile(allKeys, item.tempId)
          throw new Error(res?.error || res?.message || `Błąd wgrywania pliku ${item.fName}`)
        }
  
        if (res.folderUrl) {
          sharedFolderUrl = res.folderUrl
        }
  
        const committed = registerCaseFileInstant({
          keys: allKeys,
          folderUrl: sharedFolderUrl,
          replaceTempId: item.tempId,
          fileObj: {
            ...(res.file || {}),
            id: res.file?.id || res.fileId || item.tempId,
            name: res.file?.name || item.displayTagName,
            rawName: item.fName,
            mimeType: res.file?.mimeType || item.fMime,
            categoryTag: item.tag,
            url: res.file?.url || res.fileUrl || res.reportUrl || item.dataUrl,
            previewUrl: item.dataUrl,
            thumbnailUrl: res.file?.thumbnailUrl || (item.fMime.startsWith('image/') ? item.dataUrl : ''),
            isOptimistic: false
          }
        })
  
        if (typeof onFileSynced === 'function') {
          try { onFileSynced(res, committed, sharedFolderUrl) } catch (_) {}
        }
      }
  
      return { success: true, folderUrl: sharedFolderUrl }
    }, {
      onRollback: () => {
        preparedItems.forEach(it => removeOptimisticCaseFile(allKeys, it.tempId))
      }
    })
  
    return preparedItems.map(p => p.optEntry)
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

// ============================================================================
// DYNAMICZNE SŁOWNIKI Z ZAKŁADKI "SLOWNIKI" W GOOGLE SHEETS (0 ms CACHE + RAM)
// ============================================================================
const SYSTEM_DICTIONARIES_CACHE_KEY = 'CACHE_SYSTEM_DICTIONARIES_V1'

const FALLBACK_SYSTEM_DICTIONARIES = {
  tryb_obslugi: [
    'Umowa serwisowa EEP',
    'Dystrybucja EKOEN',
    'Operatorka EKOEN',
    'Stacja wynajęta',
    'Serwis komercyjny (pogwarancyjny)'
  ],
  wariant_rozliczenia: [
    'EEP pokrywa 100% (części + obsługa)',
    'EKOEN pokrywa koszt -> Refaktura na EEP',
    'EKOEN pokrywa koszt -> Refaktura na Klienta',
    'EKOEN pokrywa koszt (w cenie najmu / SLA)',
    'Klient płaci 100% (wg oferty OES)',
    'Mieszany: części EEP, robocizna Klient'
  ],
  sla_wariant: [
    'Brak SLA (standard)',
    'SLA: 4h zdalnie / 24h on-site',
    'SLA: 24h dni robocze',
    'SLA: 48h',
    'SLA: 72h',
    'Niestandardowy (patrz uwagi)'
  ],
  wyjatek_przy_zgloszeniu: [
    'Brak (zgodnie z kartą stacji)',
    'Express: EKOEN wykłada za części -> Refaktura na Klienta',
    'Express: EKOEN wykłada za części -> Refaktura na EEP',
    'Express: Klient płaci bezpośrednio za części',
    'Wina klienta / uszkodzenie mech. -> 100% Klient'
  ]
}

const loadInitialSystemDictionaries = () => {
  try {
    const raw = localStorage.getItem(SYSTEM_DICTIONARIES_CACHE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object') {
        return {
          tryb_obslugi: Array.isArray(parsed.tryb_obslugi) && parsed.tryb_obslugi.length ? parsed.tryb_obslugi : [...FALLBACK_SYSTEM_DICTIONARIES.tryb_obslugi],
          wariant_rozliczenia: Array.isArray(parsed.wariant_rozliczenia) && parsed.wariant_rozliczenia.length ? parsed.wariant_rozliczenia : [...FALLBACK_SYSTEM_DICTIONARIES.wariant_rozliczenia],
          sla_wariant: Array.isArray(parsed.sla_wariant) && parsed.sla_wariant.length ? parsed.sla_wariant : [...FALLBACK_SYSTEM_DICTIONARIES.sla_wariant],
          wyjatek_przy_zgloszeniu: Array.isArray(parsed.wyjatek_przy_zgloszeniu) && parsed.wyjatek_przy_zgloszeniu.length ? parsed.wyjatek_przy_zgloszeniu : [...FALLBACK_SYSTEM_DICTIONARIES.wyjatek_przy_zgloszeniu],
          ...parsed
        }
      }
    }
  } catch (_) {}
  return JSON.parse(JSON.stringify(FALLBACK_SYSTEM_DICTIONARIES))
}

export const systemDictionaries = ref(loadInitialSystemDictionaries())
export const systemDictionariesLoaded = ref(false)
let inflightDictsPromise = null

export function setSystemDictionaries(rawDicts) {
  if (!rawDicts || typeof rawDicts !== 'object') return
  const cleanList = (arr, fallbackArr) => {
    if (!Array.isArray(arr)) return fallbackArr
    const trimmed = arr.map(x => String(x || '').trim()).filter(Boolean)
    return trimmed.length > 0 ? trimmed : fallbackArr
  }

  const next = { ...systemDictionaries.value }
  Object.keys(rawDicts).forEach((k) => {
    if (Array.isArray(rawDicts[k])) {
      next[k] = cleanList(rawDicts[k], FALLBACK_SYSTEM_DICTIONARIES[k] || [])
    }
  })

  systemDictionaries.value = next
  systemDictionariesLoaded.value = true
  try {
    localStorage.setItem(SYSTEM_DICTIONARIES_CACHE_KEY, JSON.stringify(next))
  } catch (_) {}
}

export function fetchSystemDictionariesOnce() {
  if (systemDictionariesLoaded.value) return Promise.resolve(systemDictionaries.value)
  if (inflightDictsPromise) return inflightDictsPromise
  if (typeof google === 'undefined' || !google.script?.run?.getSystemDictionaries) {
    return Promise.resolve(systemDictionaries.value)
  }

  inflightDictsPromise = new Promise((resolve) => {
    google.script.run
      .withSuccessHandler((raw) => {
        try {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
          if (parsed?.success && parsed.dictionaries) {
            setSystemDictionaries(parsed.dictionaries)
          }
        } catch (_) {}
        resolve(systemDictionaries.value)
      })
      .withFailureHandler(() => resolve(systemDictionaries.value))
      .getSystemDictionaries()
  }).finally(() => {
    inflightDictsPromise = null
  })

  return inflightDictsPromise
}

// ============================================================================
// KALKULATORY UMÓW, GWARANCJI EEP, SLA I PRZEGLĄDÓW STACJI (YYYY-MM-DD)
// ============================================================================
export const normalizeStationDateIso = (rawVal) => {
  const s = String(rawVal ?? '').trim()
  if (!s || s === '-' || s.toUpperCase() === 'BRAK' || s === 'NULL' || s === 'UNDEFINED') return ''
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) {
    const d = new Date(s)
    if (!isNaN(d.getTime())) {
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }
  }
  const mIso = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})$/)
  if (mIso) return `${mIso[1]}-${String(mIso[2]).padStart(2, '0')}-${String(mIso[3]).padStart(2, '0')}`
  const mPl = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})$/)
  if (mPl) return `${mPl[3]}-${String(mPl[2]).padStart(2, '0')}-${String(mPl[1]).padStart(2, '0')}`
  return ''
}

export const computeDefaultNextInspectionIso = (inspectionDateRaw) => {
  const base = normalizeStationDateIso(inspectionDateRaw)
  if (!base) return ''
  const [y, m, d] = base.split('-').map(Number)
  const dt = new Date(y, (m || 1) - 1 + 12, d || 1, 12, 0, 0)
  if (isNaN(dt.getTime())) return ''
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`
}

const getDaysFromTodayLocal = (isoDateStr) => {
  const clean = normalizeStationDateIso(isoDateStr)
  if (!clean) return null
  const now = new Date()
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const [y, m, d] = clean.split('-').map(Number)
  const targetMs = new Date(y, (m || 1) - 1, d || 1).getTime()
  return Math.round((targetMs - todayMs) / 86400000)
}

export const isNoBillingExceptionSelected = (val) => {
  const s = String(val || '').trim().toLowerCase()
  return !s || s === '-' || s.startsWith('brak')
}

export const evaluateStationWarranty = (st) => {
  const eepFrom = normalizeStationDateIso(st?.gwarancja_eep_od)
  const eepUntil = normalizeStationDateIso(st?.gwarancja_eep_do)
  const ekoenUntil = normalizeStationDateIso(st?.gwarancja_ekoen_do)

  const eepDaysLeft = getDaysFromTodayLocal(eepUntil)
  const isOnEepWarranty = Boolean(eepUntil && eepDaysLeft !== null && eepDaysLeft >= 0)

  const ekoenDaysLeft = getDaysFromTodayLocal(ekoenUntil)
  const isOnEkoenWarranty = Boolean(ekoenUntil && ekoenDaysLeft !== null && ekoenDaysLeft >= 0)

  const badgeLabel = isOnEepWarranty
    ? `NA GWARANCJI EEP (do ${eepUntil})`
    : (eepUntil ? `PO GWARANCJI (do ${eepUntil})` : 'PO GWARANCJI')

  const shortLabel = isOnEepWarranty ? 'NA GWARANCJI EEP' : 'PO GWARANCJI'

  return {
    state: isOnEepWarranty ? 'ON_WARRANTY' : (eepUntil ? 'POST_WARRANTY' : 'NO_DATE'),
    isOnEepWarranty,
    hasEepDate: Boolean(eepUntil),
    eepFrom,
    eepUntil,
    eepDaysLeft,
    ekoenUntil,
    ekoenDaysLeft,
    isOnEkoenWarranty,
    badgeLabel,
    shortLabel
  }
}

export const evaluateStationContract = (st) => {
  const tryb = String(st?.tryb_obslugi || '').trim()
  const nr = String(st?.nr_umowy || '').trim()
  const fromIso = normalizeStationDateIso(st?.umowa_od)
  const untilIso = normalizeStationDateIso(st?.umowa_do)

  if (untilIso) {
    const daysLeft = getDaysFromTodayLocal(untilIso)
    if (daysLeft !== null && daysLeft < 0) {
      return {
        state: 'EXPIRED',
        isActiveContract: false,
        isIndefinite: false,
        fromIso,
        untilIso,
        daysLeft,
        shortLabel: 'WYGASŁA',
        label: `WYGASŁA (${untilIso})`
      }
    }
    if (daysLeft !== null && daysLeft < 30) {
      return {
        state: 'EXPIRING',
        isActiveContract: true,
        isIndefinite: false,
        fromIso,
        untilIso,
        daysLeft,
        shortLabel: 'WYGASA',
        label: `WYGASA (${daysLeft} dni • do ${untilIso})`
      }
    }
    return {
      state: 'ACTIVE',
      isActiveContract: true,
      isIndefinite: false,
      fromIso,
      untilIso,
      daysLeft,
      shortLabel: 'AKTYWNA',
      label: `AKTYWNA (do ${untilIso})`
    }
  }

  const isContractMode = Boolean(tryb && !/komercyjn|pogwarancyjn/i.test(tryb))
  if (nr || fromIso || isContractMode) {
    return {
      state: 'ACTIVE',
      isActiveContract: true,
      isIndefinite: true,
      fromIso,
      untilIso: '',
      daysLeft: null,
      shortLabel: 'AKTYWNA',
      label: fromIso ? `AKTYWNA (od ${fromIso} • bezterminowo)` : 'AKTYWNA (bezterminowo)'
    }
  }

  return {
    state: 'NONE',
    isActiveContract: false,
    isIndefinite: false,
    fromIso: '',
    untilIso: '',
    daysLeft: null,
    shortLabel: 'BRAK UMOWY',
    label: 'BRAK UMOWY'
  }
}

export const evaluateStationInspection = (st) => {
  const lastDateIso = normalizeStationDateIso(st?.inspection_date)
  const explicitNext = normalizeStationDateIso(st?.kolejny_przeglad)
  const nextDateIso = explicitNext || computeDefaultNextInspectionIso(lastDateIso)

  if (!nextDateIso) {
    return {
      state: 'NONE',
      lastDateIso,
      nextDateIso: '',
      isAutoCalculated: false,
      daysLeft: null,
      shortLabel: 'BRAK DATY',
      label: 'BRAK DATY'
    }
  }

  const daysLeft = getDaysFromTodayLocal(nextDateIso)
  if (daysLeft !== null && daysLeft < 0) {
    return {
      state: 'OVERDUE',
      lastDateIso,
      nextDateIso,
      isAutoCalculated: !explicitNext,
      daysLeft,
      shortLabel: 'PRZETERMINOWANY',
      label: `PRZETERMINOWANY (${nextDateIso})`
    }
  }
  if (daysLeft !== null && daysLeft < 30) {
    return {
      state: 'PLAN_SOON',
      lastDateIso,
      nextDateIso,
      isAutoCalculated: !explicitNext,
      daysLeft,
      shortLabel: 'ZAPLANUJ',
      label: `ZAPLANUJ (${daysLeft}d • ${nextDateIso})`
    }
  }
  return {
    state: 'CURRENT',
    lastDateIso,
    nextDateIso,
    isAutoCalculated: !explicitNext,
    daysLeft,
    shortLabel: 'AKTUALNY',
    label: `AKTUALNY (${nextDateIso})`
  }
}

export const evaluateStationServiceProfile = (rawStation) => {
  const st = rawStation || {}
  const trybObslugi = String(st.tryb_obslugi || '').trim()
  const nrUmowy = String(st.nr_umowy || '').trim()
  const wariantRozliczenia = String(st.wariant_rozliczenia || '').trim()
  const slaAktywne = st.sla_aktywne === true || String(st.sla_aktywne || '').trim().toUpperCase() === 'TAK'
  const slaWariant = String(st.sla_wariant || '').trim()
  const slaUwagi = String(st.sla_uwagi || '').trim()

  const warranty = evaluateStationWarranty(st)
  const contract = evaluateStationContract(st)
  const inspection = evaluateStationInspection(st)

  const hasAnyTermsConfigured = Boolean(
    trybObslugi ||
    wariantRozliczenia ||
    nrUmowy ||
    warranty.hasEepDate ||
    warranty.ekoenUntil ||
    contract.state !== 'NONE' ||
    slaAktywne ||
    (slaWariant && !slaWariant.toLowerCase().startsWith('brak'))
  )

  const requiresCommercialOfferWarning = Boolean(
    warranty.isOnEepWarranty || contract.isActiveContract
  )

  return {
    hasAnyTermsConfigured,
    trybObslugi,
    nrUmowy,
    wariantRozliczenia,
    slaAktywne,
    slaWariant,
    slaUwagi,
    warranty,
    contract,
    inspection,
    requiresCommercialOfferWarning
  }
}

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
    if (!systemDictionariesLoaded.value) {
      fetchSystemDictionariesOnce()
    }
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

  // Indeks stacji po kodzie QP O(1) wraz z profilem umowy, gwarancji EEP, SLA i przeglądu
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
      const serviceProfile = evaluateStationServiceProfile(s)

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
        tryb_obslugi: serviceProfile.trybObslugi,
        nr_umowy: serviceProfile.nrUmowy,
        umowa_od: serviceProfile.contract.fromIso,
        umowa_do: serviceProfile.contract.untilIso,
        gwarancja_eep_od: serviceProfile.warranty.eepFrom,
        gwarancja_eep_do: serviceProfile.warranty.eepUntil,
        gwarancja_ekoen_do: serviceProfile.warranty.ekoenUntil,
        wariant_rozliczenia: serviceProfile.wariantRozliczenia,
        sla_aktywne: serviceProfile.slaAktywne ? 'TAK' : 'NIE',
        sla_wariant: serviceProfile.slaWariant,
        sla_uwagi: serviceProfile.slaUwagi,
        kolejny_przeglad: serviceProfile.inspection.nextDateIso,
        serviceProfile,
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

  // Połączony indeks zgłoszeń O(1) (Axon Connect + Ekoen QP-XXX-001 / BEZ-QP-001)
  const unifiedTickets = computed(() => {
    const byCode = new Map()
    const list = []

    const pushTicket = (t, fallbackMod = 'axon') => {
      if (!t) return
      const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.t_code || t.id || '').replace(/^#/, '').trim()
      if (!code) return
      const isEko = Boolean(
        t.ekoen_code ||
        t.ticket_number ||
        t.gt_id ||
        /^(?:GT-\d+|(?:QP|ST)-\d+-\d{3}|BEZ-QP-\d+|ZGL-\d{4}-\d+|EE_\d+|EKO-\d{4}-\d+)/i.test(code) ||
        (!t.ticket_code && fallbackMod === 'ekoen')
      )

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

    ;(ticketsStore.tickets || []).forEach(t => pushTicket(t, ticketsStore.activeModule === 'ekoen' ? 'ekoen' : 'axon'))
    ;(ticketsStore.moduleMemory?.ekoen || []).forEach(t => pushTicket(t, 'ekoen'))
    ;(ticketsStore.moduleMemory?.axon || []).forEach(t => pushTicket(t, 'axon'))
    ;(scheduleStore.tickets || []).forEach(t => pushTicket(t, 'axon'))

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
    broadcastPartUpdate,
    systemDictionaries,
    systemDictionariesLoaded,
    setSystemDictionaries,
    fetchSystemDictionariesOnce,
    evaluateStationWarranty,
    evaluateStationContract,
    evaluateStationInspection,
    evaluateStationServiceProfile,
    caseFolderSyncVersion,
    getKnownCaseFolderUrl,
    registerKnownCaseFolderUrl,
    registerCaseFileInstant,
    removeOptimisticCaseFile,
    getOptimisticCaseFiles,
    mergeServerAndOptimisticCaseFiles,
    enqueueCaseFilesUpload
  }
}