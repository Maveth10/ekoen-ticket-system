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

export const useAuthStore = defineStore('auth', () => {
  const user = ref(null)
  const isLoading = ref(false)
  const error = ref('')

  // Przywracanie sesji z LocalStorage po odświeżeniu
  const savedSession = localStorage.getItem('ekoen_user_session')
  if (savedSession) {
    try {
      user.value = JSON.parse(savedSession)
    } catch (e) {
      localStorage.removeItem('ekoen_user_session')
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

        user.value = {
          username: result.username,
          role: String(result.role || '').trim().toUpperCase(),
          panels: result.panels,
          settings: parsedSettings
        }

        try {
          // W localStorage trzymamy lekką sesję konta bez duplikowania ciężkiego obiektu settings
          localStorage.setItem('ekoen_user_session', JSON.stringify({
            username: user.value.username,
            email: result.email || user.value.username,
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
    idbClearAllCache()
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