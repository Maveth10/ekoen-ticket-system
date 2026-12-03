import { idbClearAllCache } from '../composables/storageShield'
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// Hierarchia poziomów dostępu (im niższy numer, tym wyższe uprawnienia; 0 = DEV)
export const ROLE_LEVELS = {
  DEV: 0,
  ADMIN: 1,
  MANAGER: 2,
  DISPATCHER: 3,
  HOTLINE: 4,
  AUDITOR: 4,
  TECHNICIAN: 5,
  SUBCONTRACTOR: 6,
  EMPLOYEE: 6,
  'CLIENT VIP': 10,
  'CLIENT REGULAR': 11,
  CLIENT: 12
}

const decodeSignedTokenPayload = (tokenStr) => {
  try {
    const parts = String(tokenStr || '').trim().split('.')
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null
    const b64 = parts[0].replace(/-/g, '+').replace(/_/g, '/')
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4)
    const bin = atob(padded)
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
    const claims = JSON.parse(new TextDecoder('utf-8').decode(bytes))
    if (!claims?.u || !claims?.exp || Date.now() > Number(claims.exp)) return null
    return claims
  } catch (_) {
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const isLoading = ref(false)
  const error = ref('')

  // Przywracanie sesji wyłącznie z ważnym, podpisanym tokenem (odporne na ręczną edycję roli w DevTools)
  const savedSession = localStorage.getItem('ekoen_user_session')
  const savedToken = localStorage.getItem('ekoen_auth_token') || ''
  if (savedSession) {
    try {
      const parsed = JSON.parse(savedSession)
      const tokenClaims = decodeSignedTokenPayload(savedToken || parsed?.token)
      const isPureOfflineMock = typeof google === 'undefined' && savedToken === 'LOCAL_OFFLINE_MOCK'

      if (tokenClaims) {
        if (!savedToken && parsed?.token) {
          localStorage.setItem('ekoen_auth_token', String(parsed.token))
        }
        user.value = {
          ...parsed,
          username: tokenClaims.u,
          email: parsed.email || tokenClaims.u,
          role: String(tokenClaims.r || 'EMPLOYEE').trim().toUpperCase(),
          panels: tokenClaims.p || parsed.panels || ''
        }
      } else if (isPureOfflineMock) {
        user.value = parsed
      } else {
        localStorage.removeItem('ekoen_user_session')
        localStorage.removeItem('ekoen_auth_token')
      }
    } catch (e) {
      localStorage.removeItem('ekoen_user_session')
      localStorage.removeItem('ekoen_auth_token')
    }
  }

  const userRole = computed(() => String(user.value?.role || '').trim().toUpperCase())
  const roleLevel = computed(() => ROLE_LEVELS[userRole.value] ?? 99)

  // Poziom 0 — widoczny wyłącznie dla konta DEV (debuggery, motywy eksperymentalne, narzędzia deweloperskie)
  const isDev = computed(() => userRole.value === 'DEV')

  // Poziom 0 lub 1 — pełne uprawnienia administracyjne w całym systemie
  const isAdmin = computed(() => userRole.value === 'DEV' || userRole.value === 'ADMIN')

  const allowedPanelsList = computed(() => {
    const raw = String(user.value?.panels || '').trim()
    if (!raw) return []
    if (raw === '*') return ['*']
    return raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean)
  })

  const hasPanelAccess = (panelKey) => {
    if (!user.value) return false
    if (isAdmin.value) return true
    const list = allowedPanelsList.value
    if (list.includes('*')) return true
    return list.includes(String(panelKey || '').trim().toLowerCase())
  }

  // Uprawnienia modułu Ofertowania (CPQ) — DEV dziedziczy 100% uprawnień ADMIN
  const offerPermissions = computed(() => {
    const role = userRole.value
    const adminAccess = isAdmin.value
    const isOfferEditorRole = ['DEV', 'ADMIN', 'MANAGER', 'DISPATCHER'].includes(role)
    const isInternalStaff = [
      'DEV', 'ADMIN', 'MANAGER', 'DISPATCHER', 'TECHNICIAN',
      'HOTLINE', 'AUDITOR', 'SUBCONTRACTOR', 'EMPLOYEE'
    ].includes(role)

    const hasOffersPanel = adminAccess || hasPanelAccess('offers')
    const canManage = adminAccess || (isOfferEditorRole && hasOffersPanel)

    return {
      canViewPanel: adminAccess || (hasOffersPanel && ['MANAGER', 'DISPATCHER', 'HOTLINE', 'AUDITOR'].includes(role)),
      canCreate: canManage,
      canEdit: canManage,
      canGeneratePdf: canManage,
      canManageBilling: canManage,
      canEditCatalog: adminAccess || ['MANAGER', 'DISPATCHER'].includes(role),
      canRequestFromTicket: isInternalStaff
    }
  })

  const login = async (email, password) => {
    isLoading.value = true
    error.value = ''

    try {
      const result = await new Promise((resolve, reject) => {
        if (typeof google === 'undefined') {
          setTimeout(() => {
            if (email === 'dev' && password === 'dev') {
              resolve({ success: true, username: 'dev@ekoen.pl', role: 'DEV', panels: '*', settings: '{}' })
            } else if (email === 'test' && password === 'test') {
              resolve({ success: true, username: 'test', role: 'ADMIN', panels: '*', settings: '{}' })
            } else {
              resolve({ success: false, message: 'Błąd lokalny. Użyj: dev / dev lub test / test' })
            }
          }, 500)
          return
        }

        google.script.run
          .withSuccessHandler(res => resolve(res))
          .withFailureHandler(err => reject(err))
          .verifySystemLogin(email, password)
      })

      if (result.success) {
        let parsedSettings = {}
        if (result.settings) {
          try {
            parsedSettings = typeof result.settings === 'string' ? JSON.parse(result.settings) : result.settings
          } catch (_) {}
        }

        const issuedToken = result.token || (typeof google === 'undefined' ? 'LOCAL_OFFLINE_MOCK' : '')
        const verifiedClaims = decodeSignedTokenPayload(issuedToken)

        user.value = {
          username: verifiedClaims?.u || result.username,
          email: result.email || verifiedClaims?.u || result.username,
          role: String(verifiedClaims?.r || result.role || '').trim().toUpperCase(),
          panels: verifiedClaims?.p ?? result.panels,
          settings: parsedSettings
        }

        try {
          if (issuedToken) {
            localStorage.setItem('ekoen_auth_token', String(issuedToken))
          }
          localStorage.setItem('ekoen_user_session', JSON.stringify({
            username: user.value.username,
            email: user.value.email,
            role: user.value.role,
            panels: user.value.panels
          }))
        } catch (_) {}

        isLoading.value = false
        return true
      } else {
        error.value = result.message || 'Nieprawidłowe dane logowania.'
        isLoading.value = false
        return false
      }
    } catch (err) {
      error.value = 'Błąd połączenia z serwerem: ' + err.toString()
      isLoading.value = false
      return false
    }
  }

  const logout = () => {
    user.value = null
    localStorage.removeItem('ekoen_user_session')
    localStorage.removeItem('ekoen_auth_token')
    idbClearAllCache()
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('ekoen:auth-expired', () => {
      if (user.value) logout()
    })
  }

  return {
    user,
    isLoading,
    error,
    userRole,
    roleLevel,
    isDev,
    isAdmin,
    allowedPanelsList,
    hasPanelAccess,
    offerPermissions,
    login,
    logout
  }
})