import { idbClearAllCache } from '../composables/storageShield'
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// Domyślne poziomy dostępu (im niższy numer, tym wyższe uprawnienia; 0 = DEV)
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

// Kompletna matryca 10 modułów i ich uprawnień szczegółowych (używana w Kreatorze Ról DEV oraz w panelach)
export const SYSTEM_MODULES_SCHEMA = [
  {
    key: 'map',
    label: 'Mapa systemu i Trasy',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Dodawanie stacji' },
      { key: 'edit', label: 'Edycja stacji' },
      { key: 'editZones', label: 'Edytor Terytoriów' },
      { key: 'logistics', label: 'Planer Tras AI' }
    ]
  },
  {
    key: 'stations',
    label: 'Baza stacji ładowania',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Dodawanie stacji' },
      { key: 'edit', label: 'Edycja danych i SLA' },
      { key: 'delete', label: 'Usuwanie stacji' }
    ]
  },
  {
    key: 'technicians',
    label: 'Zasoby techniczne (Kadry)',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Dodawanie kadr' },
      { key: 'edit', label: 'Edycja wszystkich kart' },
      { key: 'delete', label: 'Usuwanie / dezaktywacja' }
    ]
  },
  {
    key: 'storage',
    label: 'Magazyn części i Flota',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Nowe indeksy SKU / Auta' },
      { key: 'edit', label: 'Przesunięcia i zużycia' },
      { key: 'deliveries', label: 'Dostawy zewnętrzne' },
      { key: 'delete', label: 'Usuwanie pozycji' }
    ]
  },
  {
    key: 'tickets',
    label: 'Centrum Zgłoszeń (Axon + EKOEN)',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Zakładanie zgłoszeń' },
      { key: 'directCreate', label: 'Zlecenia bez weryfikacji' },
      { key: 'verify', label: 'Weryfikacja zgłoszeń (Triage)' },
      { key: 'edit', label: 'Diagnoza i zmiana statusu' },
      { key: 'groupActions', label: 'Akcje Grupowe (GT)' },
      { key: 'delete', label: 'Usuwanie zleceń' }
    ]
  },
  {
    key: 'clients',
    label: 'Baza klientów (CRM)',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Dodawanie firm' },
      { key: 'edit', label: 'Edycja danych i NIP' },
      { key: 'delete', label: 'Usuwanie i scalanie' }
    ]
  },
  {
    key: 'schedule',
    label: 'Harmonogram serwisowy',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Planowanie wizyt' },
      { key: 'manageAll', label: 'Grafiki całego zespołu' },
      { key: 'viewAbsenceReasons', label: 'Powody nieobecności' },
      { key: 'delete', label: 'Usuwanie wpisów' }
    ]
  },
  {
    key: 'offers',
    label: 'Oferty i Wyceny (CPQ)',
    actions: [
      { key: 'view', label: 'Widok rejestru ofert' },
      { key: 'requestFromTicket', label: 'Prośba o ofertę ze zlecenia' },
      { key: 'create', label: 'Tworzenie szkiców i ofert' },
      { key: 'edit', label: 'Edycja wycen i scalanie' },
      { key: 'generatePdf', label: 'Generowanie PDF' },
      { key: 'manageBilling', label: 'Statusy FV / Zbiorcze' },
      { key: 'catalog', label: 'Edycja cennika CPQ' },
      { key: 'delete', label: 'Usuwanie ofert i wersji' }
    ]
  },
  {
    key: 'billings',
    label: 'Rozliczenia i Biling',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Dodawanie rozliczeń' },
      { key: 'edit', label: 'Edycja kwot i wizyt' },
      { key: 'approve', label: 'Zatwierdzanie i FV' },
      { key: 'delete', label: 'Usuwanie rozliczeń' }
    ]
  },
  {
    key: 'analytics',
    label: 'Analityka i Raporty (BI)',
    actions: [
      { key: 'view', label: 'Widok wykresów i tabel' },
      { key: 'create', label: 'Zapis własnych modeli' },
      { key: 'export', label: 'Eksport Sheets / CSV' },
      { key: 'delete', label: 'Usuwanie modeli' }
    ]
  }
]

export const createPermissionsPreset = (presetType = 'EMPLOYEE') => {
  const perms = {}
  SYSTEM_MODULES_SCHEMA.forEach(mod => {
    perms[mod.key] = {}
    mod.actions.forEach(act => {
      perms[mod.key][act.key] = presetType === 'FULL'
    })
  })
  if (presetType === 'FULL' || presetType === 'CLIENT') return perms

  if (presetType === 'DISPATCHER') {
    SYSTEM_MODULES_SCHEMA.forEach(mod => {
      mod.actions.forEach(act => { perms[mod.key][act.key] = true })
    })
    perms.tickets.groupActions = false
    perms.technicians.delete = false
    return perms
  }
  if (presetType === 'HOTLINE') {
    perms.map.view = true
    perms.stations.view = true
    perms.tickets.view = true; perms.tickets.create = true; perms.tickets.directCreate = false; perms.tickets.edit = true
    perms.clients.view = true; perms.clients.create = true; perms.clients.edit = true
    perms.schedule.view = true
    perms.offers.view = true; perms.offers.requestFromTicket = true
    return perms
  }
  if (presetType === 'AUDITOR') {
    SYSTEM_MODULES_SCHEMA.forEach(mod => { perms[mod.key].view = true })
    perms.analytics.export = true
    return perms
  }
  if (presetType === 'TECHNICIAN') {
    perms.map.view = true; perms.map.logistics = true
    perms.stations.view = true
    perms.technicians.view = true
    perms.storage.view = true; perms.storage.edit = true
    perms.tickets.view = true; perms.tickets.create = true; perms.tickets.directCreate = true; perms.tickets.edit = true
    perms.schedule.view = true; perms.schedule.create = true; perms.schedule.manageAll = false
    perms.offers.requestFromTicket = true
    perms.billings.view = true; perms.billings.create = true; perms.billings.edit = true
    return perms
  }
  if (presetType === 'SUBCONTRACTOR') {
    perms.map.view = true
    perms.stations.view = true
    perms.storage.view = true; perms.storage.edit = true
    perms.tickets.view = true; perms.tickets.edit = true
    perms.schedule.view = true; perms.schedule.create = true; perms.schedule.manageAll = false
    return perms
  }

  ;['map', 'stations', 'technicians', 'storage', 'tickets', 'clients', 'schedule'].forEach(k => {
    perms[k].view = true
  })
  perms.tickets.create = true; perms.tickets.edit = true
  perms.offers.requestFromTicket = true
  return perms
}

export const DEFAULT_SYSTEM_ROLES = [
  { role_key: 'DEV', label: 'Developer (L0)', portal_type: 'INTERNAL', level: 0, color_hex: '#58b347', default_panels: '*', permissions: createPermissionsPreset('FULL'), is_system: 'TAK' },
  { role_key: 'ADMIN', label: 'Administrator (L1)', portal_type: 'INTERNAL', level: 1, color_hex: '#0284c7', default_panels: '*', permissions: createPermissionsPreset('FULL'), is_system: 'TAK' },
  { role_key: 'MANAGER', label: 'Manager Serwisu', portal_type: 'INTERNAL', level: 2, color_hex: '#7c3aed', default_panels: '*', permissions: createPermissionsPreset('FULL'), is_system: 'TAK' },
  { role_key: 'DISPATCHER', label: 'Dyspozytor / Koordynator', portal_type: 'INTERNAL', level: 3, color_hex: '#2563eb', default_panels: '*', permissions: createPermissionsPreset('DISPATCHER'), is_system: 'TAK' },
  { role_key: 'HOTLINE', label: 'Infolinia / Helpdesk', portal_type: 'INTERNAL', level: 4, color_hex: '#d97706', default_panels: 'map,stations,tickets,clients,schedule,offers', permissions: createPermissionsPreset('HOTLINE'), is_system: 'TAK' },
  { role_key: 'AUDITOR', label: 'Audytor (Podgląd)', portal_type: 'INTERNAL', level: 4, color_hex: '#64748b', default_panels: '*', permissions: createPermissionsPreset('AUDITOR'), is_system: 'TAK' },
  { role_key: 'TECHNICIAN', label: 'Inżynier Serwisu (Technik)', portal_type: 'INTERNAL', level: 5, color_hex: '#10b981', default_panels: 'map,stations,technicians,storage,tickets,schedule,billings', permissions: createPermissionsPreset('TECHNICIAN'), is_system: 'TAK' },
  { role_key: 'SUBCONTRACTOR', label: 'Podwykonawca', portal_type: 'INTERNAL', level: 6, color_hex: '#0d9488', default_panels: 'map,stations,storage,tickets,schedule', permissions: createPermissionsPreset('SUBCONTRACTOR'), is_system: 'TAK' },
  { role_key: 'EMPLOYEE', label: 'Pracownik Wewnętrzny', portal_type: 'INTERNAL', level: 6, color_hex: '#475569', default_panels: 'map,stations,technicians,storage,tickets,clients,schedule', permissions: createPermissionsPreset('EMPLOYEE'), is_system: 'TAK' },
  { role_key: 'CLIENT VIP', label: 'Klient B2B VIP', portal_type: 'CLIENT_PORTAL', level: 10, color_hex: '#eab308', default_panels: '', permissions: createPermissionsPreset('CLIENT'), is_system: 'TAK' },
  { role_key: 'CLIENT REGULAR', label: 'Klient B2B Stały', portal_type: 'CLIENT_PORTAL', level: 11, color_hex: '#38bdf8', default_panels: '', permissions: createPermissionsPreset('CLIENT'), is_system: 'TAK' },
  { role_key: 'CLIENT', label: 'Klient B2B', portal_type: 'CLIENT_PORTAL', level: 12, color_hex: '#94a3b8', default_panels: '', permissions: createPermissionsPreset('CLIENT'), is_system: 'TAK' }
]

const ROLES_CACHE_KEY = 'EKOEN_ROLES_DEFS_V1'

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

const buildInitialRolesMap = () => {
  const map = {}
  DEFAULT_SYSTEM_ROLES.forEach(r => { map[r.role_key] = JSON.parse(JSON.stringify(r)) })
  try {
    const cached = JSON.parse(localStorage.getItem(ROLES_CACHE_KEY) || 'null')
    if (cached && typeof cached === 'object') {
      Object.entries(cached).forEach(([k, val]) => {
        if (val && typeof val === 'object') map[k.toUpperCase()] = val
      })
    }
  } catch (_) {}
  return map
}

const PREVIEW_SESSION_KEY = 'ekoen_dev_role_preview'

export const useAuthStore = defineStore('auth', () => {
  const realUser = ref(null)
  const user = ref(null)
  const previewState = ref(null)
  const isLoading = ref(false)
  const error = ref('')

  const rolesMap = ref(buildInitialRolesMap())
  const iamUsers = ref([])
  const isIamLoading = ref(false)

  const persistRolesCache = () => {
    try { localStorage.setItem(ROLES_CACHE_KEY, JSON.stringify(rolesMap.value)) } catch (_) {}
  }

  const upsertRoleInMemory = (roleDef) => {
    if (!roleDef?.role_key) return
    const key = String(roleDef.role_key).trim().toUpperCase()
    rolesMap.value = {
      ...rolesMap.value,
      [key]: {
        ...(rolesMap.value[key] || {}),
        ...roleDef,
        role_key: key
      }
    }
    persistRolesCache()
  }

  const syncEffectiveUser = () => {
    if (!realUser.value) {
      user.value = null
      return
    }
    const trueRole = String(realUser.value.role || '').trim().toUpperCase()
    if (trueRole === 'DEV' && previewState.value?.role) {
      const simRole = String(previewState.value.role).trim().toUpperCase()
      const simMail = String(previewState.value.targetEmail || '').trim().toLowerCase() || realUser.value.email
      user.value = {
        ...realUser.value,
        username: simMail,
        email: simMail,
        role: simRole,
        panels: previewState.value.panels !== undefined ? previewState.value.panels : '@ROLE',
        _isPreview: true
      }
      return
    }
    user.value = { ...realUser.value }
  }

  try {
    const savedPrev = JSON.parse(sessionStorage.getItem(PREVIEW_SESSION_KEY) || 'null')
    if (savedPrev?.role) previewState.value = savedPrev
  } catch (_) {}

  // Przywracanie sesji wyłącznie z ważnym, podpisanym tokenem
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
        if (parsed?.roleDef?.role_key) upsertRoleInMemory(parsed.roleDef)
        realUser.value = {
          ...parsed,
          username: tokenClaims.u,
          email: parsed.email || tokenClaims.u,
          role: String(tokenClaims.r || 'EMPLOYEE').trim().toUpperCase(),
          panels: tokenClaims.p ?? parsed.panels ?? ''
        }
        syncEffectiveUser()
      } else if (isPureOfflineMock) {
        realUser.value = parsed
        syncEffectiveUser()
      } else {
        localStorage.removeItem('ekoen_user_session')
        localStorage.removeItem('ekoen_auth_token')
      }
    } catch (_) {
      localStorage.removeItem('ekoen_user_session')
      localStorage.removeItem('ekoen_auth_token')
    }
  }

  const rolesList = computed(() =>
    Object.values(rolesMap.value).sort((a, b) => (Number(a.level ?? 6) - Number(b.level ?? 6)) || String(a.label).localeCompare(String(b.label), 'pl'))
  )

  const userRole = computed(() => String(user.value?.role || '').trim().toUpperCase())

  const activeRoleDef = computed(() => {
    const rKey = userRole.value
    if (!rKey) return null
    if (rolesMap.value[rKey]) return rolesMap.value[rKey]
    if (rKey.startsWith('CLIENT')) return rolesMap.value.CLIENT
    return {
      role_key: rKey,
      label: rKey,
      portal_type: 'INTERNAL',
      level: ROLE_LEVELS[rKey] ?? 6,
      color_hex: '#58b347',
      default_panels: 'map,stations,tickets,schedule',
      permissions: createPermissionsPreset('EMPLOYEE')
    }
  })

  const roleLevel = computed(() => {
    if (userRole.value === 'DEV') return 0
    if (activeRoleDef.value && typeof activeRoleDef.value.level === 'number') {
      return activeRoleDef.value.level
    }
    return ROLE_LEVELS[userRole.value] ?? 6
  })

  const isRealDev = computed(() => String(realUser.value?.role || '').trim().toUpperCase() === 'DEV')
  const isSimulatingRole = computed(() => Boolean(isRealDev.value && previewState.value?.role))

  // Podczas podglądu innej roli isDev zwraca false, żeby wiernie ukryć wszystkie narzędzia DEV w widokach!
  const isDev = computed(() => !isSimulatingRole.value && userRole.value === 'DEV')
  const isAdmin = computed(() => userRole.value === 'DEV' || userRole.value === 'ADMIN' || roleLevel.value <= 1)

  const startRolePreview = (roleOrPayload, returnView = '') => {
    if (!isRealDev.value) return
    const payload = typeof roleOrPayload === 'string'
      ? { role: roleOrPayload, panels: '@ROLE', targetEmail: '' }
      : (roleOrPayload || {})

    const cleanRole = String(payload.role || '').trim().toUpperCase()
    if (!cleanRole || (cleanRole === 'DEV' && !payload.targetEmail)) {
      stopRolePreview()
      return
    }

    previewState.value = {
      role: cleanRole,
      panels: payload.panels !== undefined && payload.panels !== '' ? String(payload.panels) : '@ROLE',
      targetEmail: String(payload.targetEmail || '').trim().toLowerCase(),
      returnView: returnView || previewState.value?.returnView || ''
    }
    try { sessionStorage.setItem(PREVIEW_SESSION_KEY, JSON.stringify(previewState.value)) } catch (_) {}
    syncEffectiveUser()
  }

  const stopRolePreview = () => {
    const prevReturnView = previewState.value?.returnView || ''
    previewState.value = null
    try { sessionStorage.removeItem(PREVIEW_SESSION_KEY) } catch (_) {}
    syncEffectiveUser()
    return prevReturnView
  }

  const isClientPortalRole = computed(() => {
    if (!userRole.value) return false
    if (activeRoleDef.value?.portal_type === 'CLIENT_PORTAL') return true
    return userRole.value.startsWith('CLIENT')
  })

  // Uniwersalny sprawdzacz uprawnień z matrycy roli: authStore.can('tickets', 'verify')
  const can = (moduleKey, actionKey = 'view') => {
    if (!user.value) return false
    if (isDev.value) return true
    const mKey = String(moduleKey || '').trim().toLowerCase()
    const aKey = String(actionKey || 'view').trim()
    const perms = activeRoleDef.value?.permissions
    if (perms && perms[mKey] && typeof perms[mKey][aKey] === 'boolean') {
      return perms[mKey][aKey]
    }
    return isAdmin.value
  }

  const allowedPanelsList = computed(() => {
    const raw = String(user.value?.panels || '').trim()
    if (!raw || raw.toUpperCase() === '@ROLE') return ['@ROLE']
    if (raw.toUpperCase() === '@ALL') return ['*']
    if (raw === '*') return ['*']
    return raw.split(',').map(p => p.trim().toLowerCase()).filter(Boolean)
  })

  const hasPanelAccess = (panelKey) => {
    if (!user.value) return false
    if (isDev.value || userRole.value === 'ADMIN') return true
    const pKey = String(panelKey || '').trim().toLowerCase()
    const rawPanels = String(user.value?.panels || '').trim()

    if (rawPanels.toUpperCase() === '@ALL') return true
    // Gdy użytkownik ma indywidualną listę paneli (np. "map,tickets,schedule"), respektuj ją 1:1
    if (rawPanels && rawPanels !== '*' && rawPanels.toUpperCase() !== '@ROLE') {
      return allowedPanelsList.value.includes(pKey)
    }
    // Dla '@ROLE', pustego wpisu lub ogólnego '*' decyduje matryca aktywnej roli!
    return can(pKey, 'view')
  }

  // Uprawnienia modułu Ofertowania (CPQ) zintegrowane z matrycą ról
  const offerPermissions = computed(() => {
    if (isDev.value || userRole.value === 'ADMIN') {
      return {
        canViewPanel: true,
        canCreate: true,
        canEdit: true,
        canGeneratePdf: true,
        canManageBilling: true,
        canEditCatalog: true,
        canRequestFromTicket: true
      }
    }
    const panelAllowed = hasPanelAccess('offers')
    return {
      canViewPanel: panelAllowed && can('offers', 'view'),
      canCreate: panelAllowed && can('offers', 'create'),
      canEdit: panelAllowed && can('offers', 'edit'),
      canGeneratePdf: panelAllowed && can('offers', 'generatePdf'),
      canManageBilling: panelAllowed && can('offers', 'manageBilling'),
      canEditCatalog: panelAllowed && can('offers', 'catalog'),
      canRequestFromTicket: !isClientPortalRole.value && can('offers', 'requestFromTicket')
    }
  })

  const runAuthGas = (fnName, ...args) =>
    new Promise((resolve, reject) => {
      if (typeof google === 'undefined' || !google.script?.run || typeof google.script.run[fnName] !== 'function') {
        resolve({ __offlineMock: true })
        return
      }
      google.script.run
        .withSuccessHandler(raw => {
          const parsed = typeof raw === 'string' ? (() => { try { return JSON.parse(raw) } catch (_) { return { success: false, error: raw } } })() : (raw || {})
          if (parsed && parsed.success === false) {
            reject(new Error(parsed.error || parsed.message || `Błąd serwera (${fnName})`))
            return
          }
          resolve(parsed)
        })
        .withFailureHandler(err => reject(err))
        [fnName](...args)
    })

  const applyExternalLoginSession = (userData) => {
    if (userData?.roleDef?.role_key) {
      upsertRoleInMemory(userData.roleDef)
    }
    const normalizedRole = String(userData?.role || 'EMPLOYEE').trim().toUpperCase()
    const resolvedEmail = userData?.email || userData?.username || ''
    const resolvedPanels = userData?.panels !== undefined ? String(userData.panels) : '@ROLE'

    realUser.value = {
      username: resolvedEmail,
      email: resolvedEmail,
      role: normalizedRole,
      panels: resolvedPanels,
      settings: userData?.settings || {}
    }
    if (normalizedRole !== 'DEV') {
      previewState.value = null
      try { sessionStorage.removeItem(PREVIEW_SESSION_KEY) } catch (_) {}
    }
    syncEffectiveUser()

    try {
      localStorage.setItem('ekoen_user_session', JSON.stringify({
        username: resolvedEmail,
        email: resolvedEmail,
        role: normalizedRole,
        panels: resolvedPanels,
        roleDef: userData?.roleDef || rolesMap.value[normalizedRole] || null
      }))
      sessionStorage.setItem('user_panels', resolvedPanels)
    } catch (_) {}
  }

  // Cicha aktualizacja roli i matrycy uprawnień zalogowanego użytkownika
  const refreshMyPermissions = async () => {
    if (!realUser.value) return
    try {
      const res = await runAuthGas('getMyRolePermissions')
      if (res && !res.__offlineMock && res.success) {
        if (res.roleDef?.role_key) upsertRoleInMemory(res.roleDef)
        if (res.role) realUser.value.role = String(res.role).trim().toUpperCase()
        if (res.panels !== undefined) realUser.value.panels = String(res.panels)
        syncEffectiveUser()
        try {
          localStorage.setItem('ekoen_user_session', JSON.stringify({
            username: realUser.value.username,
            email: realUser.value.email,
            role: realUser.value.role,
            panels: realUser.value.panels,
            roleDef: res.roleDef || null
          }))
        } catch (_) {}
      }
    } catch (_) {}
  }

  // --- AKCJE ZARZĄDZANIA UŻYTKOWNIKAMI I ROLAMI (DOSTĘPNE DLA REALNEGO DEV) ---
  const fetchIamData = async (silent = false) => {
    if (!isRealDev.value) return
    if (!silent) isIamLoading.value = true
    try {
      const res = await runAuthGas('getIamManagementData')
      if (res?.__offlineMock) {
        if (iamUsers.value.length === 0) {
          iamUsers.value = [
            { id: 'u_dev', email: 'dev@ekoen.pl', hasPassword: true, role: 'DEV', status: 'ACTIVE', allowed_panels: '*', last_login: new Date().toISOString() },
            { id: 'u_adm', email: 'test@ekoen.pl', hasPassword: true, role: 'ADMIN', status: 'ACTIVE', allowed_panels: '@ROLE', last_login: '' }
          ]
        }
        return
      }
      if (Array.isArray(res?.roles)) {
        const nextMap = { ...rolesMap.value }
        res.roles.forEach(r => {
          if (r?.role_key) nextMap[String(r.role_key).toUpperCase()] = r
        })
        rolesMap.value = nextMap
        persistRolesCache()
      }
      if (Array.isArray(res?.users)) {
        iamUsers.value = res.users
      }
    } finally {
      isIamLoading.value = false
    }
  }

  const saveRole = async (rolePayload) => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    const res = await runAuthGas('saveRoleDefinition', rolePayload)
    if (res?.__offlineMock) {
      const mockKey = String(rolePayload.role_key || rolePayload.label || '').toUpperCase().trim()
      const savedRole = { ...rolePayload, role_key: mockKey, is_system: rolesMap.value[mockKey]?.is_system || 'NIE' }
      upsertRoleInMemory(savedRole)
      syncEffectiveUser()
      return savedRole
    }
    if (res?.role) {
      upsertRoleInMemory(res.role)
      syncEffectiveUser()
    }
    return res?.role
  }

  const deleteRole = async (roleKey, fallbackRole = 'EMPLOYEE') => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    const cleanKey = String(roleKey || '').toUpperCase()
    await runAuthGas('deleteRoleDefinition', cleanKey, fallbackRole)
    const next = { ...rolesMap.value }
    delete next[cleanKey]
    rolesMap.value = next
    iamUsers.value = iamUsers.value.map(u => u.role === cleanKey ? { ...u, role: fallbackRole } : u)
    if (previewState.value?.role === cleanKey) stopRolePreview()
    persistRolesCache()
  }

  const saveUserAccount = async (userPayload) => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    const res = await runAuthGas('saveManagedUserAccount', userPayload)
    const savedUser = res?.__offlineMock
      ? {
          id: userPayload.id || `u_${Date.now()}`,
          email: String(userPayload.email || '').toLowerCase().trim(),
          hasPassword: Boolean(userPayload.new_password || userPayload.hasPassword),
          role: String(userPayload.role || 'EMPLOYEE').toUpperCase(),
          status: userPayload.status || 'ACTIVE',
          allowed_panels: userPayload.allowed_panels || '@ROLE',
          last_login: userPayload.last_login || ''
        }
      : res?.user

    if (savedUser) {
      const idx = iamUsers.value.findIndex(u => u.id === savedUser.id || u.email === savedUser.email)
      if (idx > -1) iamUsers.value[idx] = savedUser
      else iamUsers.value.unshift(savedUser)
    }
    return savedUser
  }

  const resetUserPassword = async (emailOrId) => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    await runAuthGas('resetManagedUserPassword', emailOrId)
    const needle = String(emailOrId || '').toLowerCase()
    iamUsers.value = iamUsers.value.map(u =>
      (String(u.id).toLowerCase() === needle || String(u.email).toLowerCase() === needle)
        ? { ...u, hasPassword: false }
        : u
    )
  }

  const deleteUserAccount = async (emailOrId) => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    await runAuthGas('deleteManagedUserAccount', emailOrId)
    const needle = String(emailOrId || '').toLowerCase()
    iamUsers.value = iamUsers.value.filter(u => String(u.id).toLowerCase() !== needle && String(u.email).toLowerCase() !== needle)
  }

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
        if (issuedToken) {
          try { localStorage.setItem('ekoen_auth_token', String(issuedToken)) } catch (_) {}
        }

        applyExternalLoginSession({
          username: verifiedClaims?.u || result.username,
          email: result.email || verifiedClaims?.u || result.username,
          role: String(verifiedClaims?.r || result.role || '').trim().toUpperCase(),
          panels: verifiedClaims?.p ?? result.panels,
          roleDef: result.roleDef || null,
          settings: parsedSettings
        })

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
    realUser.value = null
    user.value = null
    previewState.value = null
    try { sessionStorage.removeItem(PREVIEW_SESSION_KEY) } catch (_) {}
    localStorage.removeItem('ekoen_user_session')
    localStorage.removeItem('ekoen_auth_token')
    idbClearAllCache()
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('ekoen:auth-expired', () => {
      if (realUser.value) logout()
    })
  }

  return {
    realUser,
    user,
    previewState,
    isLoading,
    error,
    rolesMap,
    rolesList,
    iamUsers,
    isIamLoading,
    userRole,
    activeRoleDef,
    roleLevel,
    isRealDev,
    isSimulatingRole,
    isDev,
    isAdmin,
    isClientPortalRole,
    can,
    allowedPanelsList,
    hasPanelAccess,
    offerPermissions,
    startRolePreview,
    stopRolePreview,
    applyExternalLoginSession,
    refreshMyPermissions,
    fetchIamData,
    saveRole,
    deleteRole,
    saveUserAccount,
    resetUserPassword,
    deleteUserAccount,
    login,
    logout
  }
})