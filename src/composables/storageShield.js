// Globalna warstwa pamięci:
// - localStorage: tylko sesja użytkownika oraz lekkie ustawienia układu UI (EKOEN_*_UI)
// - IndexedDB + lustro RAM: wszystkie bufory danych operacyjnych (CACHE_*, *_CACHE, *_DRAFT)

const MAX_TOTAL_LS_CHARS = 900 * 1024
const MAX_SINGLE_LS_KEY_CHARS = 180 * 1024

const IDB_NAME = 'EkoenFastCacheDB'
const IDB_STORE = 'snapshots'
const IDB_VERSION = 1

const idbCacheMirror = new Map()
const memoryFallbackMap = new Map()
const pendingIdbWrites = new Map()

let shieldInstalled = false
let idbPromise = null
let preloadPromise = null
let flushListenersBound = false

export const isIdbBackedCacheKey = (key) => {
  const k = String(key || '')
  if (!k || k === 'ekoen_user_session') return false
  return /^cache[_-]/i.test(k) || /_cache$/i.test(k) || /_draft/i.test(k)
}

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
    const timer = setTimeout(() => finish(null), 1200)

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

const writeRawToIdb = async (key, serializedVal) => {
  try {
    const db = await openCacheDb()
    if (!db) return false
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).put(String(serializedVal), String(key))
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    })
  } catch (_) {
    return false
  }
}

const deleteRawFromIdb = async (key) => {
  try {
    const db = await openCacheDb()
    if (!db) return false
    return await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite')
      tx.objectStore(IDB_STORE).delete(String(key))
      tx.oncomplete = () => resolve(true)
      tx.onerror = () => resolve(false)
    })
  } catch (_) {
    return false
  }
}

const scheduleIdbPut = (key, serializedVal) => {
  const k = String(key)
  const prev = pendingIdbWrites.get(k)
  if (prev?.timer) clearTimeout(prev.timer)

  const timer = setTimeout(() => {
    pendingIdbWrites.delete(k)
    writeRawToIdb(k, serializedVal)
  }, 180)

  pendingIdbWrites.set(k, { timer, val: serializedVal })
}

export const flushPendingIdbWrites = async () => {
  if (pendingIdbWrites.size === 0) return
  const tasks = []
  pendingIdbWrites.forEach(({ timer, val }, k) => {
    if (timer) clearTimeout(timer)
    tasks.push(writeRawToIdb(k, val))
  })
  pendingIdbWrites.clear()
  await Promise.allSettled(tasks)
}

const bindPageFlushListeners = () => {
  if (flushListenersBound || typeof window === 'undefined') return
  flushListenersBound = true
  const onHide = () => { flushPendingIdbWrites() }
  window.addEventListener('pagehide', onHide)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushPendingIdbWrites()
  })
}

export function installStorageShield() {
  if (shieldInstalled || typeof window === 'undefined') return
  shieldInstalled = true
  bindPageFlushListeners()

  try {
    const ls = window.localStorage
    if (!ls) return

    const rawSetItem = Storage.prototype.setItem
    const rawGetItem = Storage.prototype.getItem
    const rawRemoveItem = Storage.prototype.removeItem
    const rawKey = Storage.prototype.key

    // 1. Migracja dotychczasowych kluczy CACHE_* z localStorage do RAM + IndexedDB
    const keysToMigrate = []
    for (let i = 0; i < ls.length; i++) {
      const k = rawKey.call(ls, i)
      if (!k) continue
      if (isIdbBackedCacheKey(k)) {
        keysToMigrate.push(k)
      }
    }

    keysToMigrate.forEach((k) => {
      try {
        const val = rawGetItem.call(ls, k)
        if (val && k !== 'CACHE_BILLINGS_DATA_V1') {
          idbCacheMirror.set(k, val)
          scheduleIdbPut(k, val)
        }
        rawRemoveItem.call(ls, k)
      } catch (_) {}
    })

    // 2. Odchudzenie ewentualnej starej sesji z zagnieżdżonym obiektem settings
    try {
      const rawSess = rawGetItem.call(ls, 'ekoen_user_session')
      if (rawSess && rawSess.length > 2000) {
        const parsedSess = JSON.parse(rawSess)
        if (parsedSess && typeof parsedSess === 'object' && 'settings' in parsedSess) {
          delete parsedSess.settings
          rawSetItem.call(ls, 'ekoen_user_session', JSON.stringify(parsedSess))
        }
      }
    } catch (_) {}

    const measurePhysicalLs = () => {
      let totalChars = 0
      const entries = []
      for (let i = 0; i < ls.length; i++) {
        const k = rawKey.call(ls, i)
        if (!k) continue
        const val = rawGetItem.call(ls, k) || ''
        const chars = k.length + val.length
        totalChars += chars
        entries.push({ key: k, chars })
      }
      return { totalChars, entries }
    }

    const trimOversizedPhysicalLs = (keepKey = '') => {
      const { entries } = measurePhysicalLs()
      entries
        .filter(e => e.key !== 'ekoen_user_session' && e.key !== keepKey && e.chars > MAX_SINGLE_LS_KEY_CHARS)
        .forEach(e => {
          try { rawRemoveItem.call(ls, e.key) } catch (_) {}
        })
    }

    trimOversizedPhysicalLs()

    // 3. Przekierowanie CACHE_* do lustra RAM + IndexedDB oraz ochrona localStorage
    Storage.prototype.setItem = function safePatchedSetItem(key, value) {
      const k = String(key ?? '')
      const v = String(value ?? '')

      if (this !== ls) {
        try { return rawSetItem.call(this, k, v) } catch (_) { return }
      }

      if (isIdbBackedCacheKey(k)) {
        idbCacheMirror.set(k, v)
        try { rawRemoveItem.call(ls, k) } catch (_) {}
        scheduleIdbPut(k, v)
        return
      }

      const itemChars = k.length + v.length
      if (k !== 'ekoen_user_session' && (itemChars > MAX_SINGLE_LS_KEY_CHARS || (v.length > 35000 && v.includes('data:image/')))) {
        idbCacheMirror.set(k, v)
        try { rawRemoveItem.call(ls, k) } catch (_) {}
        scheduleIdbPut(k, v)
        return
      }

      try {
        const { totalChars } = measurePhysicalLs()
        if (totalChars + itemChars > MAX_TOTAL_LS_CHARS) {
          trimOversizedPhysicalLs(k)
        }
        memoryFallbackMap.delete(k)
        rawSetItem.call(ls, k, v)
      } catch (_) {
        trimOversizedPhysicalLs(k)
        try {
          rawSetItem.call(ls, k, v)
        } catch (err2) {
          memoryFallbackMap.set(k, v)
          console.warn('[storageShield] Przełączono klucz na pamięć awaryjną RAM:', k, err2)
        }
      }
    }

    Storage.prototype.getItem = function safePatchedGetItem(key) {
      const k = String(key ?? '')
      if (this === ls && isIdbBackedCacheKey(k)) {
        return idbCacheMirror.has(k) ? idbCacheMirror.get(k) : null
      }
      try {
        const val = rawGetItem.call(this, k)
        if (val !== null || this !== ls) return val
      } catch (_) {}
      if (this === ls) {
        if (memoryFallbackMap.has(k)) return memoryFallbackMap.get(k)
        if (idbCacheMirror.has(k)) return idbCacheMirror.get(k)
      }
      return null
    }

    Storage.prototype.removeItem = function safePatchedRemoveItem(key) {
      const k = String(key ?? '')
      if (this === ls) {
        memoryFallbackMap.delete(k)
        if (idbCacheMirror.has(k) || isIdbBackedCacheKey(k)) {
          idbCacheMirror.delete(k)
          const pending = pendingIdbWrites.get(k)
          if (pending?.timer) clearTimeout(pending.timer)
          pendingIdbWrites.delete(k)
          deleteRawFromIdb(k)
        }
      }
      try { rawRemoveItem.call(this, k) } catch (_) {}
    }

    const { totalChars } = measurePhysicalLs()
    console.info(`[storageShield] Aktywna warstwa LS + IDB — fizyczny localStorage: ${((totalChars * 2) / 1024).toFixed(1)} KB`)
  } catch (e) {
    console.warn('[storageShield] Błąd inicjalizacji osłony:', e)
  }
}

installStorageShield()

// ============================================================================
// PRE-HYDRACJA PRZED STARTEM VUE ORAZ HELPERY INDEXEDDB
// ============================================================================
export const preloadCachesFromIdb = (timeoutMs = 450) => {
  if (preloadPromise) return preloadPromise

  const loadTask = (async () => {
    try {
      const db = await openCacheDb()
      if (!db) return false

      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly')
        const store = tx.objectStore(IDB_STORE)

        if (typeof store.getAllKeys === 'function' && typeof store.getAll === 'function') {
          const keysReq = store.getAllKeys()
          const valsReq = store.getAll()
          tx.oncomplete = () => {
            const keys = keysReq.result || []
            const vals = valsReq.result || []
            for (let i = 0; i < keys.length; i++) {
              const k = String(keys[i] ?? '')
              if (k && !idbCacheMirror.has(k) && vals[i] !== undefined && vals[i] !== null) {
                idbCacheMirror.set(k, typeof vals[i] === 'string' ? vals[i] : JSON.stringify(vals[i]))
              }
            }
            resolve(true)
          }
          tx.onerror = () => resolve(false)
        } else {
          const cursorReq = store.openCursor()
          cursorReq.onsuccess = (ev) => {
            const cursor = ev.target?.result
            if (cursor) {
              const k = String(cursor.key ?? '')
              if (k && !idbCacheMirror.has(k) && cursor.value !== undefined && cursor.value !== null) {
                idbCacheMirror.set(k, typeof cursor.value === 'string' ? cursor.value : JSON.stringify(cursor.value))
              }
              cursor.continue()
            } else {
              resolve(true)
            }
          }
          cursorReq.onerror = () => resolve(false)
        }
      })
      return true
    } catch (_) {
      return false
    }
  })()

  preloadPromise = Promise.race([
    loadTask,
    new Promise((resolve) => setTimeout(() => resolve(false), timeoutMs))
  ])

  return preloadPromise
}

export const idbSetCache = async (key, dataObj) => {
  const k = String(key)
  const serialized = typeof dataObj === 'string' ? dataObj : JSON.stringify(dataObj)
  idbCacheMirror.set(k, serialized)
  const pending = pendingIdbWrites.get(k)
  if (pending?.timer) clearTimeout(pending.timer)
  pendingIdbWrites.delete(k)
  return writeRawToIdb(k, serialized)
}

export const idbGetCache = async (key) => {
  const k = String(key)
  if (idbCacheMirror.has(k)) {
    try {
      const cached = idbCacheMirror.get(k)
      return typeof cached === 'string' ? JSON.parse(cached) : cached
    } catch (_) {}
  }

  try {
    const db = await openCacheDb()
    if (!db) return null
    const raw = await new Promise((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly')
      const req = tx.objectStore(IDB_STORE).get(k)
      req.onsuccess = () => resolve(req.result ?? null)
      req.onerror = () => resolve(null)
    })
    if (!raw) return null
    const str = typeof raw === 'string' ? raw : JSON.stringify(raw)
    idbCacheMirror.set(k, str)
    return typeof raw === 'string' ? JSON.parse(raw) : raw
  } catch (_) {
    return null
  }
}

export const idbClearAllCache = async () => {
  pendingIdbWrites.forEach(({ timer }) => { if (timer) clearTimeout(timer) })
  pendingIdbWrites.clear()
  idbCacheMirror.clear()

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
  await flushPendingIdbWrites()
  try {
    const db = await openCacheDb()
    if (db) {
      const kb = await new Promise((resolve) => {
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
        req.onerror = () => resolve(-1)
      })
      if (kb >= 0) return kb
    }
  } catch (_) {}

  let memChars = 0
  idbCacheMirror.forEach((v, k) => {
    memChars += String(k).length + String(v || '').length
  })
  return Math.round(((memChars * 2) / 1024) * 10) / 10
}