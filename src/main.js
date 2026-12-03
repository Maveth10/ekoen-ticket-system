import { installStorageShield, preloadCachesFromIdb } from './composables/storageShield'
import { installCustomSelectEnhancer } from './composables/selectEnhancer'
installStorageShield()
installCustomSelectEnhancer()
import './gasMock.js'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './assets/main.css'

// Wklej tutaj pełny adres URL wdrożenia (/exec) skopiowany przyciskiem "Kopiuj" z GAS
import { getCurrentSyncOpId } from './composables/useModalIntelligence'

// Pełny adres URL wdrożenia (/exec)
const GAS_WEBAPP_URL = import.meta.env.VITE_GAS_API_URL || 'https://script.google.com/macros/s/AKfycbyMqe87OuhNHgqI4OScTPc4RSJ3fDF3QhhC1S3-OFTC6ho7mphyS_Q8nE0gvDluybU8ww/exec'

const isInsideGasIframe =
  typeof window !== 'undefined' &&
  window.location.hostname.includes('googleusercontent.com')

const hasRealGasUrl =
  GAS_WEBAPP_URL && !GAS_WEBAPP_URL.includes('TWOJE_PELNE_ID_WDROZENIA')

const LOGIN_RPC_NAMES = new Set(['verifySystemLogin', 'setNewUserPassword', 'exchangeGoogleCode'])

const captureAuthTokenIfPresent = (fnName, payload) => {
  if (!LOGIN_RPC_NAMES.has(fnName) || !payload) return
  try {
    const obj = typeof payload === 'string' ? JSON.parse(payload) : payload
    if (obj?.success && obj?.token) {
      localStorage.setItem('ekoen_auth_token', String(obj.token))
    }
  } catch (_) {}
}

const notifyIfSessionRejected = (errLike) => {
  const msg = String(errLike?.message || errLike || '')
  if (msg.includes('AUTH_REQUIRED') || msg.includes('AUTH_INVALID')) {
    window.dispatchEvent(new CustomEvent('ekoen:auth-expired'))
  }
}

if (typeof window !== 'undefined') {
  const nativeIframeRun = isInsideGasIframe ? window.google?.script?.run : null

  if (isInsideGasIframe && nativeIframeRun) {
    // Bezpieczny mostek dla ramki GAS (przepuszcza wywołania przez ekoenRpcGateway z tokenem HMAC i opId)
    const createIframeSecuredRunner = (onSuccess = null, onFailure = null, userObj = null) =>
      new Proxy({}, {
        get(_, prop) {
          if (prop === 'withSuccessHandler') return (fn) => createIframeSecuredRunner(fn, onFailure, userObj)
          if (prop === 'withFailureHandler') return (fn) => createIframeSecuredRunner(onSuccess, fn, userObj)
          if (prop === 'withUserObject') return (obj) => createIframeSecuredRunner(onSuccess, onFailure, obj)

          return (...args) => {
            const fnName = String(prop)
            const token = localStorage.getItem('ekoen_auth_token') || ''
            const opId = getCurrentSyncOpId() || `RPC_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

            let runner = nativeIframeRun
            runner = runner.withSuccessHandler((res) => {
              captureAuthTokenIfPresent(fnName, res)
              if (typeof onSuccess === 'function') onSuccess(res, userObj)
            })
            runner = runner.withFailureHandler((err) => {
              notifyIfSessionRejected(err)
              if (typeof onFailure === 'function') onFailure(err, userObj)
            })
            if (userObj !== null && typeof runner.withUserObject === 'function') {
              runner = runner.withUserObject(userObj)
            }

            if (typeof nativeIframeRun.ekoenRpcGateway === 'function') {
              runner.ekoenRpcGateway({ fn: fnName, args, token, opId })
            } else if (typeof runner[fnName] === 'function') {
              runner[fnName](...args)
            } else if (typeof onFailure === 'function') {
              onFailure(new Error(`Nieznana funkcja GAS: ${fnName}`), userObj)
            }
          }
        }
      })

    window.google.script.run = createIframeSecuredRunner()
  } else if (!isInsideGasIframe && hasRealGasUrl) {
    // Zewnętrzny konektor API (Cloudflare Pages / Netlify / localhost)
    const createExternalGasRunner = (onSuccess = null, onFailure = null, userObj = null) =>
      new Proxy({}, {
        get(_, prop) {
          if (prop === 'withSuccessHandler') return (fn) => createExternalGasRunner(fn, onFailure, userObj)
          if (prop === 'withFailureHandler') return (fn) => createExternalGasRunner(onSuccess, fn, userObj)
          if (prop === 'withUserObject') return (obj) => createExternalGasRunner(onSuccess, onFailure, obj)

          return (...args) => {
            const fnName = String(prop)
            const token = localStorage.getItem('ekoen_auth_token') || ''
            const opId = getCurrentSyncOpId() || `RPC_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`

            fetch(GAS_WEBAPP_URL, {
              method: 'POST',
              credentials: 'omit',
              redirect: 'follow',
              body: JSON.stringify({ fn: fnName, args, token, opId })
            })
              .then(r => r.json())
              .then(data => {
                if (data && data.__gasError) {
                  const errObj = new Error(data.__gasError)
                  notifyIfSessionRejected(errObj)
                  if (typeof onFailure === 'function') onFailure(errObj, userObj)
                } else {
                  const payload = data && data.__gasOk ? data.result : data
                  captureAuthTokenIfPresent(fnName, payload)
                  if (typeof onSuccess === 'function') onSuccess(payload, userObj)
                }
              })
              .catch(err => {
                if (typeof onFailure === 'function') onFailure(err, userObj)
              })
          }
        }
      })

    window.google = window.google || {}
    window.google.script = window.google.script || {}
    window.google.script.run = createExternalGasRunner()
  }
}

const bootstrapApp = async () => {
  await preloadCachesFromIdb(450)
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  app.mount('#app-root')
}

bootstrapApp()