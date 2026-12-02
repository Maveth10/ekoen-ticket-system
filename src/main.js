import { installStorageShield, preloadCachesFromIdb } from './composables/storageShield'
installStorageShield()
import './gasMock.js'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './assets/main.css'

// Wklej tutaj pełny adres URL wdrożenia (/exec) skopiowany przyciskiem "Kopiuj" z GAS
const GAS_WEBAPP_URL = import.meta.env.VITE_GAS_API_URL || 'https://script.google.com/macros/s/AKfycbyMqe87OuhNHgqI4OScTPc4RSJ3fDF3QhhC1S3-OFTC6ho7mphyS_Q8nE0gvDluybU8ww/exec'

const isInsideGasIframe =
  typeof window !== 'undefined' &&
  window.location.hostname.includes('googleusercontent.com')

const hasRealGasUrl =
  GAS_WEBAPP_URL && !GAS_WEBAPP_URL.includes('TWOJE_PELNE_ID_WDROZENIA')

// Poza ramką GAS (Cloudflare Pages / Netlify / localhost) nadpisujemy gasMock.js
// prawdziwym wywołaniem API bez wysyłania ciasteczek kont Google
if (typeof window !== 'undefined' && !isInsideGasIframe && hasRealGasUrl) {
  const createGasRunner = (onSuccess = null, onFailure = null, userObj = null) => {
    return new Proxy({}, {
      get(_, prop) {
        if (prop === 'withSuccessHandler') return (fn) => createGasRunner(fn, onFailure, userObj)
        if (prop === 'withFailureHandler') return (fn) => createGasRunner(onSuccess, fn, userObj)
        if (prop === 'withUserObject') return (obj) => createGasRunner(onSuccess, onFailure, obj)

        return (...args) => {
          fetch(GAS_WEBAPP_URL, {
            method: 'POST',
            credentials: 'omit',
            redirect: 'follow',
            body: JSON.stringify({ fn: String(prop), args })
          })
            .then(r => r.json())
            .then(data => {
              if (data && data.__gasError) {
                if (typeof onFailure === 'function') onFailure(new Error(data.__gasError), userObj)
              } else {
                const payload = data && data.__gasOk ? data.result : data
                if (typeof onSuccess === 'function') onSuccess(payload, userObj)
              }
            })
            .catch(err => {
              if (typeof onFailure === 'function') onFailure(err, userObj)
            })
        }
      }
    })
  }

  window.google = window.google || {}
  window.google.script = window.google.script || {}
  window.google.script.run = createGasRunner()
}

const bootstrapApp = async () => {
  await preloadCachesFromIdb(450)
  const app = createApp(App)
  const pinia = createPinia()
  app.use(pinia)
  app.mount('#app-root')
}

bootstrapApp()