// Globalna ochrona localStorage przed QuotaExceededError + szybki magazyn IndexedDB dla dużych buforów CACHE_*

const MAX_TOTAL_LS_BYTES = 2800 * 1024 // Maks. ~2.8 MB UTF-16 (ponad 7 MB bezpiecznego zapasu w przeglądarce)
const MAX_SINGLE_CACHE_BYTES = 850 * 1024 // Pojedynczy klucz CACHE_* w localStorage maks. 850 KB

const IDB_NAME = 'EkoenFastCacheDB'
const IDB_STORE = 'snapshots'
const IDB_VERSION = 1

const memoryFallbackMap = new Map()
let shieldInstalled = false
let idbPromise = null

const isTransientCacheKey = (key) => String(key || '').startsWith('CACHE_')

const getUtf16Bytes = (str) => (str ? String(str).length * 2 : 0)

export function installStorageShield() {
  if (shieldInstalled || typeof window === 'undefined' || !window.localStorage) return
  shieldInstalled = true

  try {
    const ls = window.localStorage
    const rawSetItem = Storage.prototype.setItem
    const rawGetItem = Storage.prototype.getItem
    const rawRemoveItem = Storage.prototype.removeItem
    const rawKey = Storage.prototype.key

    const measureSnapshot = (storage) => {
      let totalBytes = 0
      const cacheEntries = []
      const len = storage.length
      for (let i = 0; i < len; i++) {
        const k = rawKey.call(storage, i)
        if (!k) continue
        const val = rawGetItem.call(storage, k) || ''
        const bytes = getUtf16Bytes(k) + getUtf16Bytes(val)
        totalBytes += bytes
        if (isTransientCacheKey(k)) {
          // Uprawnienia rozszerzone techników zostawiamy na sam koniec kolejki czyszczenia
          const priorityPenalty = k === 'CACHE_TECH_EXT_CREDENTIALS_V1' ? -10000000 : 0
          cacheEntries.push({ key: k, bytes, sortWeight: bytes + priorityPenalty })
        }
      }
      cacheEntries.sort((a, b) => b.sortWeight - a.sortWeight)
      return { totalBytes, cacheEntries }
    }

    const evictCachesUntilUnder = (storage, targetMaxBytes, keepKey = '') => {
      try {
        let { totalBytes, cacheEntries } = measureSnapshot(storage)
        if (totalBytes <= targetMaxBytes) return
        for (let i = 0; i < cacheEntries.length; i++) {
          if (totalBytes <= targetMaxBytes) break
          const entry = cacheEntries[i]
          if (entry.key === keepKey) continue
          rawRemoveItem.call(storage, entry.key)
          totalBytes -= entry.bytes
        }
      } catch (_) {}
    }

    // 1. Natychmiastowe odetkanie już zapchanych przeglądarek przy starcie skryptu (przed logowaniem i OAuth)
    try {
      rawRemoveItem.call(ls, 'CACHE_BILLINGS_DATA_V1')
      rawRemoveItem.call(ls, 'CACHE_BILLINGS_DATA_V2')
      evictCachesUntilUnder(ls, MAX_TOTAL_LS_BYTES)
    } catch (_) {}

    // 2. Bezpieczne nadpisanie setItem / getItem / removeItem dla całej aplikacji
    Storage.prototype.setItem = function safePatchedSetItem(key, value) {
      const k = String(key ?? '')
      const v = String(value ?? '')

      if (this !== ls) {
        try {
          return rawSetItem.call(this, k, v)
        } catch (_) {
          return
        }
      }

      const itemBytes = getUtf16Bytes(k) + getUtf16Bytes(v)

      // Blokada ogromnych zrzutów CACHE_* lub surowych obrazków Base64 przed zapchaniem localStorage
      if (isTransientCacheKey(k)) {
        if (itemBytes > MAX_SINGLE_CACHE_BYTES || (v.length > 45000 && v.includes('data:image/'))) {
          try { rawRemoveItem.call(ls, k) } catch (_) {}
          return
        }
        try {
          const prevVal = rawGetItem.call(ls, k) || ''
          const prevBytes = prevVal ? (getUtf16Bytes(k) + getUtf16Bytes(prevVal)) : 0
          const { totalBytes } = measureSnapshot(ls)
          if (totalBytes - prevBytes + itemBytes > MAX_TOTAL_LS_BYTES) {
            evictCachesUntilUnder(ls, Math.max(512 * 1024, MAX_TOTAL_LS_BYTES - itemBytes), k)
          }
          rawSetItem.call(ls, k, v)
        } catch (_) {
          evictCachesUntilUnder(ls, 0)
        }
        return
      }

      // Klucze krytyczne (sesja logowania ekoen_user_session, ustawienia i układy tabel EKOEN_*_UI)
      try {
        memoryFallbackMap.delete(k)
        rawSetItem.call(ls, k, v)
      } catch (_) {
        evictCachesUntilUnder(ls, 0)
        try {
          rawSetItem.call(ls, k, v)
        } catch (err2) {
          memoryFallbackMap.set(k, v)
          console.warn('[storageShield] Zapisano w pamięci awaryjnej RAM (brak miejsca w localStorage):', k, err2)
        }
      }
    }

    Storage.prototype.getItem = function safePatchedGetItem(key) {
      const k = String(key ?? '')
      try {
        const val = rawGetItem.call(this, k)
        if (val !== null || this !== ls) return val
      } catch (_) {}
      return this === ls && memoryFallbackMap.has(k) ? memoryFallbackMap.get(k) : null
    }

    Storage.prototype.removeItem = function safePatchedRemoveItem(key) {
      const k = String(key ?? '')
      if (this === ls) memoryFallbackMap.delete(k)
      try {
        rawRemoveItem.call(this, k)
      } catch (_) {}
    }
  } catch (e) {
    console.warn('[storageShield] Nie udało się zainicjować osłony Storage:', e)
  }
}

// Automatyczna aktywacja przy pierwszym zaimportowaniu modułu
installStorageShield()

// ============================================================================
// SZYBKI MAGAZYN INDEXEDDB DLA DUŻYCH TABEL (0 KB W LOCALSTORAGE)
// ============================================================================
const openCacheDb = () => {
  if (typeof window === 'undefined' || !window.indexedDB) return Promise.resolve(null)
  if (idbPromise) return idbPromise

  idbPromise = new Promise((resolve) => {
    let settled = false
    const finish = (db) => {
      if (!settled) {
        settled = true
        resolve(db)
      }
    }
    const timer = setTimeout(() => finish(null), 1500)

    try {
      const req = window.indexedDB.open(IDB_NAME, IDB_VERSION)
      req.onupgradeneeded = (ev) => {
        const db = ev.target?.result
        if (db && !db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE)
        }
      }
      req.onsuccess = () => {
        clearTimeout(timer)
        finish(req.result)
      }
      req.onerror = () => {
        clearTimeout(timer)
        idbPromise = null
        finish(null)
      }
    } catch (_) {
      clearTimeout(timer)
      idbPromise = null
      finish(null)
    }
  })

  return idbPromise
}

export const idbSetCache = async (key, dataObj) => {
  try {
    const db = await openCacheDb()
    if (!db) return false
    const serialized = typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj)
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(serialized, String(key))
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    })
  } catch (_) {
    return false
  }
}

export const idbGetCache = async (key) => {
  try {
    const db = await openCacheDb()
    if (!db) return null
    const raw = await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(String(key))
      req.onsuccess = () => resolve(req.result ?? null)
      req.onerror = () => resolve(null)
    })
    if (!raw) return null
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (_) {
    return null
  }
}

export const idbClearAllCache = async () => {
  try {
    const db = await openCacheDb()
    if (!db) return false
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).clear()
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    })
  } catch (_) {
    return false
  }
}

export const idbEstimateSizeKb = async () => {
  try {
    const db = await openCacheDb()
    if (!db) return 0
    return await new Promise((resolve) => {
      let bytes = 0
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).openCursor()
      req.onsuccess = (ev) => {
        const cursor = ev.target?.result
        if (cursor) {
          bytes += getUtf16Bytes(cursor.key) + getUtf16Bytes(cursor.value)
          cursor.continue()
        } else {
          resolve(Math.round((bytes / 1024) * 10) / 10)
        }
      }
      req.onerror = () => resolve(0)
    })
  } catch (_) {
    return 0
  }
}