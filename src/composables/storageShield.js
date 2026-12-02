// Globalna osłona localStorage przed QuotaExceededError + magazyn IndexedDB dla dużych buforów

const MAX_TOTAL_LS_CHARS = 900 * 1024   // Maks. ~900 tys. znaków (ponad 4 MB wolnego zapasu w Firefox/Chrome)
const MAX_SINGLE_KEY_CHARS = 200 * 1024 // Maks. ~200 tys. znaków na pojedynczy klucz w localStorage

const IDB_NAME = 'EkoenFastCacheDB'
const IDB_STORE = 'snapshots'
const IDB_VERSION = 1

const memoryFallbackMap = new Map()
let shieldInstalled = false
let idbPromise = null

const isEvictableCacheKey = (key) => {
  const k = String(key || '')
  return (
    /^cache[_-]/i.test(k) ||
    /_cache/i.test(k) ||
    /_draft/i.test(k)
  )
}

export function installStorageShield() {
  if (shieldInstalled || typeof window === 'undefined') return
  shieldInstalled = true

  try {
    const ls = window.localStorage
    if (!ls) return

    const rawSetItem = Storage.prototype.setItem
    const rawGetItem = Storage.prototype.getItem
    const rawRemoveItem = Storage.prototype.removeItem
    const rawKey = Storage.prototype.key

    const scanStorage = (storage) => {
      let totalChars = 0
      const allEntries = []
      const len = storage.length
      for (let i = 0; i < len; i++) {
        const k = rawKey.call(storage, i)
        if (!k) continue
        const val = rawGetItem.call(storage, k) || ''
        const chars = k.length + val.length
        totalChars += chars
        allEntries.push({
          key: k,
          chars,
          isCache: isEvictableCacheKey(k)
        })
      }
      return { totalChars, allEntries }
    }

    const freeSpaceInLocalStorage = (targetMaxChars, keepKey = '') => {
      try {
        let { totalChars, allEntries } = scanStorage(ls)

        // 1. Zawsze usuń pojedyncze giganty > 200 tys. znaków (poza sesją użytkownika)
        for (let i = 0; i < allEntries.length; i++) {
          const item = allEntries[i]
          if (item.key === 'ekoen_user_session' || item.key === keepKey) continue
          if (item.chars > MAX_SINGLE_KEY_CHARS || item.key === 'CACHE_BILLINGS_DATA_V1' || item.key === 'CACHE_BILLINGS_DATA_V2') {
            rawRemoveItem.call(ls, item.key)
            totalChars -= item.chars
            item.removed = true
          }
        }

        if (totalChars <= targetMaxChars) return totalChars

        // 2. Jeśli nadal powyżej limitu -> usuń pozostałe klucze CACHE_* / _DRAFT od największego
        const candidates = allEntries
          .filter(x => !x.removed && x.key !== 'ekoen_user_session' && x.key !== keepKey && x.isCache)
          .sort((a, b) => {
            const pA = a.key === 'CACHE_TECH_EXT_CREDENTIALS_V1' ? -1000000 : a.chars
            const pB = b.key === 'CACHE_TECH_EXT_CREDENTIALS_V1' ? -1000000 : b.chars
            return pB - pA
          })

        for (let i = 0; i < candidates.length; i++) {
          if (totalChars <= targetMaxChars) break
          rawRemoveItem.call(ls, candidates[i].key)
          totalChars -= candidates[i].chars
        }
        return totalChars
      } catch (_) {
        return 0
      }
    }

    // Natychmiastowe oczyszczenie przepełnionej przeglądarki na starcie (zanim ruszy Vue i google.script.run)
    let currentChars = freeSpaceInLocalStorage(MAX_TOTAL_LS_CHARS)

    // Odchudzenie ewentualnej starej sesji logowania z zagnieżdżonym obiektem settings
    try {
      const rawSess = rawGetItem.call(ls, 'ekoen_user_session')
      if (rawSess && rawSess.length > 2000) {
        const parsedSess = JSON.parse(rawSess)
        if (parsedSess && typeof parsedSess === 'object' && 'settings' in parsedSess) {
          delete parsedSess.settings
          rawSetItem.call(ls, 'ekoen_user_session', JSON.stringify(parsedSess))
          currentChars = scanStorage(ls).totalChars
        }
      }
    } catch (_) {}

    console.info(`[storageShield] Aktywna osłona pamięci — zajęte: ${(currentChars / 1024).toFixed(1)} KB`)

    // Globalna osłona każdego wywołania localStorage.setItem / sessionStorage.setItem
    Storage.prototype.setItem = function safePatchedSetItem(key, value) {
      const k = String(key ?? '')
      const v = String(value ?? '')

      if (this !== ls) {
        try { return rawSetItem.call(this, k, v) } catch (_) { return }
      }

      const itemChars = k.length + v.length

      // Blokada zapisywania ciężkich zrzutów > 200 KB lub obrazków Base64 w localStorage
      if (k !== 'ekoen_user_session' && (itemChars > MAX_SINGLE_KEY_CHARS || (v.length > 35000 && v.includes('data:image/')))) {
        try { rawRemoveItem.call(ls, k) } catch (_) {}
        if (isEvictableCacheKey(k)) {
          idbSetCache(k, v)
        }
        return
      }

      try {
        const prevVal = rawGetItem.call(ls, k) || ''
        const prevChars = prevVal ? (k.length + prevVal.length) : 0
        const { totalChars } = scanStorage(ls)
        if (totalChars - prevChars + itemChars > MAX_TOTAL_LS_CHARS) {
          freeSpaceInLocalStorage(Math.max(300 * 1024, MAX_TOTAL_LS_CHARS - itemChars), k)
        }
        memoryFallbackMap.delete(k)
        rawSetItem.call(ls, k, v)
      } catch (_) {
        freeSpaceInLocalStorage(0, k)
        try {
          rawSetItem.call(ls, k, v)
        } catch (err2) {
          if (!isEvictableCacheKey(k)) {
            memoryFallbackMap.set(k, v)
          }
          console.warn('[storageShield] Przełączono klucz na pamięć RAM (limit przeglądarki):', k, err2)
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
      try { rawRemoveItem.call(this, k) } catch (_) {}
    }
  } catch (e) {
    console.warn('[storageShield] Błąd inicjalizacji osłony:', e)
  }
}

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
      let chars = 0
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).openCursor()
      req.onsuccess = (ev) => {
        const cursor = ev.target?.result
        if (cursor) {
          chars += String(cursor.key || '').length + String(cursor.value || '').length
          cursor.continue()
        } else {
          resolve(Math.round(((chars * 2) / 1024) * 10) / 10)
        }
      }
      req.onerror = () => resolve(0)
    })
  } catch (_) {
    return 0
  }
}