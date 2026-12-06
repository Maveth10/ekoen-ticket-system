import { idbClearAllCache } from '../composables/storageShield'
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

// Domyślne poziomy dostępu (0 = DEV; 1 = Admin Działu; 2 = Manager; 3 = Dyspozytor/Koordynator...)
export const ROLE_LEVELS = {
  DEV: 0,
  ADMIN: 1,
  MANAGER: 2,
  DISPATCHER: 3,
  KOORDYNATOR: 3,
  AUDITOR: 4,
  HOTLINE: 5,
  CALL_CENTER: 5,
  TECHNICIAN: 5,
  SUBCONTRACTOR: 6,
  EMPLOYEE: 6,
  'CLIENT VIP': 10,
  'CLIENT REGULAR': 11,
  CLIENT: 12
}

export const DEFAULT_SYSTEM_DEPARTMENTS = [
  { dept_key: 'SYSTEM', name: 'System / Administracja DEV', color_hex: '#58b347', description: 'Nadrzędny nadzór techniczny i architektura aplikacji.', is_ticket_target: 'NIE', is_system: 'TAK' },
  { dept_key: 'INFOLINIA', name: 'Infolinia i Obsługa Zgłoszeń', color_hex: '#d97706', description: 'Call Center (przyjmowanie zgłoszeń) oraz Koordynator (rozdzielanie na działy).', is_ticket_target: 'TAK', is_system: 'TAK' },
  { dept_key: 'SERWIS', name: 'Dział Serwisu i Techniki', color_hex: '#10b981', description: 'Weryfikacja zgłoszeń serwisowych, zlecenia EKOEN / Axon, grafik, magazyn i biling.', is_ticket_target: 'TAK', is_system: 'TAK' },
  { dept_key: 'PORTAL_B2B', name: 'Portal Klienta B2B', color_hex: '#0284c7', description: 'Zewnętrzne konta klientów i operatorów stacji ładowania.', is_ticket_target: 'NIE', is_system: 'TAK' }
]

// Matryca 10 modułów i ich uprawnień szczegółowych
export const SYSTEM_MODULES_SCHEMA = [
  {
    key: 'hotline',
    label: 'Infolinia — Wątki Zgłoszeń (Forum)',
    actions: [
      { key: 'view', label: 'Wgląd w panel i wątki' },
      { key: 'create', label: 'Zakładanie nowych wątków' },
      { key: 'reply', label: 'Dodawanie podpisanych wpisów' },
      { key: 'dispatch', label: 'Przekazywanie na działy (Koordynator)' },
      { key: 'merge', label: 'Podpinanie pod inne zgłoszenie / zlecenie' }
    ]
  },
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
    label: 'Centrum Zgłoszeń i Zleceń',
    actions: [
      { key: 'view', label: 'Widok panelu' },
      { key: 'create', label: 'Zakładanie zgłoszeń (ZGL)' },
      { key: 'hotlineTriage', label: 'Koordynator Infolinii (Rozdział na działy)' },
      { key: 'verify', label: 'Weryfikacja działowa (Akceptacja → Zlecenie)' },
      { key: 'directCreate', label: 'Tworzenie zleceń bez weryfikacji' },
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
    perms.hotline.dispatch = false
    perms.tickets.groupActions = false
    perms.tickets.hotlineTriage = false
    perms.technicians.delete = false
    return perms
  }
  if (presetType === 'CALL_CENTER' || presetType === 'HOTLINE') {
    perms.hotline.view = true; perms.hotline.create = true; perms.hotline.reply = true
    perms.map.view = true
    perms.stations.view = true
    perms.tickets.view = true; perms.tickets.create = true
    perms.clients.view = true; perms.clients.create = true
    return perms
  }
  if (presetType === 'KOORDYNATOR') {
    SYSTEM_MODULES_SCHEMA[0].actions.forEach(a => { perms.hotline[a.key] = true })
    perms.map.view = true
    perms.stations.view = true; perms.stations.edit = true
    perms.tickets.view = true; perms.tickets.create = true; perms.tickets.hotlineTriage = true; perms.tickets.edit = true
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
    perms.hotline.view = true; perms.hotline.reply = true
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
    perms.hotline.view = true; perms.hotline.reply = true
    perms.map.view = true
    perms.stations.view = true
    perms.storage.view = true; perms.storage.edit = true
    perms.tickets.view = true; perms.tickets.edit = true
    perms.schedule.view = true; perms.schedule.create = true; perms.schedule.manageAll = false
    return perms
  }

  ;['hotline', 'map', 'stations', 'technicians', 'storage', 'tickets', 'clients', 'schedule'].forEach(k => {
    perms[k].view = true
  })
  perms.hotline.reply = true
  perms.tickets.create = true; perms.tickets.edit = true
  perms.offers.requestFromTicket = true
  return perms
}

export const DEFAULT_SYSTEM_ROLES = [
  { role_key: 'DEV', label: 'Developer (L0)', department_key: 'SYSTEM', portal_type: 'INTERNAL', level: 0, color_hex: '#58b347', default_panels: '*', permissions: createPermissionsPreset('FULL'), is_system: 'TAK' },
  { role_key: 'CALL_CENTER', label: 'Call Center', department_key: 'INFOLINIA', portal_type: 'INTERNAL', level: 5, color_hex: '#f59e0b', default_panels: 'tickets,stations,clients,map', permissions: createPermissionsPreset('CALL_CENTER'), is_system: 'NIE' },
  { role_key: 'KOORDYNATOR', label: 'Koordynator Infolinii', department_key: 'INFOLINIA', portal_type: 'INTERNAL', level: 3, color_hex: '#d97706', default_panels: 'tickets,stations,clients,map,schedule,offers', permissions: createPermissionsPreset('KOORDYNATOR'), is_system: 'NIE' },
  { role_key: 'ADMIN', label: 'Admin Serwisu', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 1, color_hex: '#0284c7', default_panels: '*', permissions: createPermissionsPreset('FULL'), is_system: 'TAK' },
  { role_key: 'MANAGER', label: 'Manager Serwisu', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 2, color_hex: '#7c3aed', default_panels: '*', permissions: createPermissionsPreset('FULL'), is_system: 'NIE' },
  { role_key: 'DISPATCHER', label: 'Dyspozytor Serwisu', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 3, color_hex: '#2563eb', default_panels: '*', permissions: createPermissionsPreset('DISPATCHER'), is_system: 'NIE' },
  { role_key: 'AUDITOR', label: 'Audytor (Podgląd)', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 4, color_hex: '#64748b', default_panels: '*', permissions: createPermissionsPreset('AUDITOR'), is_system: 'NIE' },
  { role_key: 'TECHNICIAN', label: 'Inżynier Serwisu (Technik)', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 5, color_hex: '#10b981', default_panels: 'map,stations,technicians,storage,tickets,schedule,billings', permissions: createPermissionsPreset('TECHNICIAN'), is_system: 'NIE' },
  { role_key: 'SUBCONTRACTOR', label: 'Podwykonawca', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 6, color_hex: '#0d9488', default_panels: 'map,stations,storage,tickets,schedule', permissions: createPermissionsPreset('SUBCONTRACTOR'), is_system: 'NIE' },
  { role_key: 'EMPLOYEE', label: 'Pracownik Wewnętrzny', department_key: 'SERWIS', portal_type: 'INTERNAL', level: 6, color_hex: '#475569', default_panels: 'map,stations,technicians,storage,tickets,clients,schedule', permissions: createPermissionsPreset('EMPLOYEE'), is_system: 'NIE' },
  { role_key: 'HOTLINE', label: 'Infolinia (Legacy)', department_key: 'INFOLINIA', portal_type: 'INTERNAL', level: 5, color_hex: '#d97706', default_panels: 'tickets,stations,clients,map', permissions: createPermissionsPreset('CALL_CENTER'), is_system: 'NIE' },
  { role_key: 'CLIENT VIP', label: 'Klient B2B VIP', department_key: 'PORTAL_B2B', portal_type: 'CLIENT_PORTAL', level: 10, color_hex: '#eab308', default_panels: '', permissions: createPermissionsPreset('CLIENT'), is_system: 'NIE' },
  { role_key: 'CLIENT REGULAR', label: 'Klient B2B Stały', department_key: 'PORTAL_B2B', portal_type: 'CLIENT_PORTAL', level: 11, color_hex: '#38bdf8', default_panels: '', permissions: createPermissionsPreset('CLIENT'), is_system: 'NIE' },
  { role_key: 'CLIENT', label: 'Klient B2B', department_key: 'PORTAL_B2B', portal_type: 'CLIENT_PORTAL', level: 12, color_hex: '#94a3b8', default_panels: '', permissions: createPermissionsPreset('CLIENT'), is_system: 'TAK' }
]

const ROLES_CACHE_KEY = 'EKOEN_ROLES_DEFS_V2'
const DEPTS_CACHE_KEY = 'EKOEN_DEPTS_DEFS_V1'
const PREVIEW_SESSION_KEY = 'ekoen_dev_role_preview'

const inferDepartmentForRole = (roleKey, portalType = 'INTERNAL') => {
  const rk = String(roleKey || '').toUpperCase().trim()
  if (rk === 'DEV') return 'SYSTEM'
  if (portalType === 'CLIENT_PORTAL' || rk.startsWith('CLIENT')) return 'PORTAL_B2B'
  if (rk === 'CALL_CENTER' || rk === 'KOORDYNATOR' || rk === 'HOTLINE' || rk.startsWith('INFOLINIA')) return 'INFOLINIA'
  return 'SERWIS'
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

const buildInitialDepartmentsMap = () => {
  const map = {}
  DEFAULT_SYSTEM_DEPARTMENTS.forEach(d => { map[d.dept_key] = { ...d } })
  try {
    const cached = JSON.parse(localStorage.getItem(DEPTS_CACHE_KEY) || 'null')
    if (cached && typeof cached === 'object') {
      Object.entries(cached).forEach(([k, v]) => {
        if (v && typeof v === 'object') map[k.toUpperCase()] = v
      })
    }
  } catch (_) {}
  return map
}

const buildInitialRolesMap = () => {
  const map = {}
  DEFAULT_SYSTEM_ROLES.forEach(r => { map[r.role_key] = JSON.parse(JSON.stringify(r)) })
  try {
    const cached = JSON.parse(localStorage.getItem(ROLES_CACHE_KEY) || 'null')
    if (cached && typeof cached === 'object') {
      Object.entries(cached).forEach(([k, val]) => {
        if (val && typeof val === 'object') {
          const rk = k.toUpperCase()
          map[rk] = {
            ...val,
            role_key: rk,
            department_key: val.department_key || inferDepartmentForRole(rk, val.portal_type)
          }
        }
      })
    }
  } catch (_) {}
  return map
}

export const useAuthStore = defineStore('auth', () => {
  const realUser = ref(null)
  const user = ref(null)
  const previewState = ref(null)
  const isLoading = ref(false)
  const error = ref('')

  const departmentsMap = ref(buildInitialDepartmentsMap())
  const rolesMap = ref(buildInitialRolesMap())
  const iamUsers = ref([])
  const isIamLoading = ref(false)

  const persistDeptsCache = () => {
    try { localStorage.setItem(DEPTS_CACHE_KEY, JSON.stringify(departmentsMap.value)) } catch (_) {}
  }

  const persistRolesCache = () => {
    try { localStorage.setItem(ROLES_CACHE_KEY, JSON.stringify(rolesMap.value)) } catch (_) {}
  }

  const upsertRoleInMemory = (roleDef) => {
    if (!roleDef?.role_key) return
    const key = String(roleDef.role_key).trim().toUpperCase()
    const deptKey = roleDef.department_key || rolesMap.value[key]?.department_key || inferDepartmentForRole(key, roleDef.portal_type)
    rolesMap.value = {
      ...rolesMap.value,
      [key]: {
        ...(rolesMap.value[key] || {}),
        ...roleDef,
        role_key: key,
        department_key: key === 'DEV' ? 'SYSTEM' : String(deptKey).toUpperCase()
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

  const departmentsList = computed(() => {
    const orderWeight = { SYSTEM: 0, INFOLINIA: 1, SERWIS: 2, PORTAL_B2B: 99 }
    return Object.values(departmentsMap.value).sort((a, b) => {
      const wA = orderWeight[a.dept_key] ?? 10
      const wB = orderWeight[b.dept_key] ?? 10
      if (wA !== wB) return wA - wB
      return String(a.name).localeCompare(String(b.name), 'pl')
    })
  })

  // Działy przyjmujące zgłoszenia z sys_departments (bez SYSTEM i PORTAL_B2B — pełne nazwy z kolumny B)
  const ticketTargetDepartments = computed(() =>
    departmentsList.value
      .filter(d =>
        String(d.is_ticket_target || 'TAK').toUpperCase() !== 'NIE' &&
        d.dept_key !== 'SYSTEM' &&
        d.dept_key !== 'PORTAL_B2B'
      )
      .sort((a, b) => {
        if (a.dept_key === 'SERWIS') return -1
        if (b.dept_key === 'SERWIS') return 1
        if (a.dept_key === 'INFOLINIA') return -1
        if (b.dept_key === 'INFOLINIA') return 1
        return String(a.name).localeCompare(String(b.name), 'pl')
      })
  )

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
      department_key: inferDepartmentForRole(rKey, 'INTERNAL'),
      portal_type: 'INTERNAL',
      level: ROLE_LEVELS[rKey] ?? 6,
      color_hex: '#58b347',
      default_panels: 'map,stations,tickets,schedule',
      permissions: createPermissionsPreset('EMPLOYEE')
    }
  })

  const userDepartment = computed(() => {
    if (!user.value) return ''
    if (userRole.value === 'DEV') return 'SYSTEM'
    return String(activeRoleDef.value?.department_key || inferDepartmentForRole(userRole.value, activeRoleDef.value?.portal_type)).toUpperCase()
  })

  const activeDepartmentDef = computed(() =>
    departmentsMap.value[userDepartment.value] || null
  )

  const roleLevel = computed(() => {
    if (userRole.value === 'DEV') return 0
    if (activeRoleDef.value && typeof activeRoleDef.value.level === 'number') {
      return activeRoleDef.value.level
    }
    return ROLE_LEVELS[userRole.value] ?? 6
  })

  const isRealDev = computed(() => String(realUser.value?.role || '').trim().toUpperCase() === 'DEV')
  const isSimulatingRole = computed(() => Boolean(isRealDev.value && previewState.value?.role))

  const isDev = computed(() => !isSimulatingRole.value && userRole.value === 'DEV')
  // isAdmin oznacza Admina swojego działu (level <= 1), ale widoczność paneli i akcji zawsze wynika z matrycy tej roli!
  const isAdmin = computed(() => isDev.value || roleLevel.value <= 1)

  const isClientPortalRole = computed(() => {
    if (!userRole.value) return false
    if (activeRoleDef.value?.portal_type === 'CLIENT_PORTAL') return true
    return userRole.value.startsWith('CLIENT')
  })

  // Lista docelowych ról / kolejek dla przekazywania zgłoszeń w Infolinii (bez osobnych działów)
  const ticketTargetRoles = computed(() => {
    const out = [
      {
        dept_key: 'SERWIS',
        role_key: 'SERWIS',
        name: 'Serwis (Weryfikacja i Zlecenia)',
        color_hex: '#10b981',
        description: 'Przekazuje zgłoszenie do zakładki Zgłoszenia w Zleceniach Serwisu'
      }
    ]
    rolesList.value.forEach(r => {
      if (!r || r.role_key === 'DEV' || r.portal_type === 'CLIENT_PORTAL') return
      if (['CALL_CENTER', 'HOTLINE', 'KOORDYNATOR', 'DISPATCHER', 'TECHNICIAN', 'SUBCONTRACTOR', 'ADMIN', 'MANAGER'].includes(r.role_key)) {
        return
      }
      out.push({
        dept_key: r.role_key,
        role_key: r.role_key,
        name: r.label,
        color_hex: r.color_hex || '#58b347',
        description: `Przekazuje wątek bezpośrednio do roli: ${r.label}`
      })
    })
    return out
  })

  // Uniwersalny sprawdzacz uprawnień z matrycy roli: tylko DEV omija matrycę!
  const can = (moduleKey, actionKey = 'view') => {
    if (!user.value) return false
    if (isDev.value) return true
    const mKey = String(moduleKey || '').trim().toLowerCase()
    const aKey = String(actionKey || 'view').trim()
    const perms = activeRoleDef.value?.permissions

    if (perms && typeof perms === 'object' && Object.keys(perms).length > 0) {
      const modPerms = perms[mKey]
      if (!modPerms || typeof modPerms !== 'object') return false
      if (aKey !== 'view' && modPerms.view === false) {
        if (mKey === 'offers' && aKey === 'requestFromTicket') return Boolean(modPerms.requestFromTicket)
        return false
      }
      return Boolean(modPerms[aKey])
    }
    return false
  }

  const allowedPanelsList = computed(() => {
    const raw = String(user.value?.panels || '').trim()
    if (raw.toUpperCase() === '@ALL') return ['*']
    if (raw.toUpperCase().startsWith('@CUSTOM:')) {
      return raw.slice(8).split(',').map(p => p.trim().toLowerCase()).filter(Boolean)
    }
    return ['@ROLE']
  })

  // Widoczność paneli — stare ciągi w sys_users nigdy nie nadpisują wyłączonego panelu w matrycy Roli!
  const hasPanelAccess = (panelKey) => {
    if (!user.value) return false
    if (isDev.value) return true
    const pKey = String(panelKey || '').trim().toLowerCase()
    const rawPanels = String(user.value?.panels || '').trim().toUpperCase()

    if (rawPanels === '@ALL') return true
    if (rawPanels === '@NONE') return false
    if (rawPanels.startsWith('@CUSTOM:')) {
      return allowedPanelsList.value.includes(pKey)
    }
    return can(pKey, 'view')
  }

  const offerPermissions = computed(() => {
    if (isDev.value) {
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

    const rawP = String(payload.panels || '').trim()
    const effectivePanels = (rawP.toUpperCase() === '@ALL' || rawP.toUpperCase().startsWith('@CUSTOM:'))
      ? rawP
      : '@ROLE'

    previewState.value = {
      role: cleanRole,
      panels: effectivePanels,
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

  const runAuthGas = (fnName, ...args) =>
    new Promise((resolve, reject) => {
      if (typeof google === 'undefined') {
        resolve({ __offlineMock: true })
        return
      }
      if (!google.script?.run || typeof google.script.run[fnName] !== 'function') {
        reject(new Error(`Funkcja ${fnName} nie jest jeszcze aktywna w tej karcie GAS — wdróż skrypt i odśwież stronę (F5).`))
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

  const refreshMyPermissions = async () => {
    if (!realUser.value) return
    try {
      const res = await runAuthGas('getMyRolePermissions')
      if (res && !res.__offlineMock && res.success) {
        if (Array.isArray(res.departments) && res.departments.length > 0) {
          const dMap = {}
          res.departments.forEach(d => { if (d?.dept_key) dMap[String(d.dept_key).toUpperCase()] = d })
          departmentsMap.value = dMap
          persistDeptsCache()
        }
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

  // --- AKCJE ZARZĄDZANIA DZIAŁAMI, ROLAMI I KONTAMI (DOSTĘPNE DLA REALNEGO DEV) ---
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
      if (Array.isArray(res?.departments) && res.departments.length > 0) {
        const nextDepts = {}
        res.departments.forEach(d => {
          if (d?.dept_key) nextDepts[String(d.dept_key).toUpperCase()] = d
        })
        departmentsMap.value = nextDepts
        persistDeptsCache()
      }
      if (Array.isArray(res?.roles) && res.roles.length > 0) {
        const nextRoles = {}
        res.roles.forEach(r => {
          if (r?.role_key) nextRoles[String(r.role_key).toUpperCase()] = r
        })
        rolesMap.value = nextRoles
        persistRolesCache()
      }
      if (Array.isArray(res?.users)) {
        iamUsers.value = res.users
      }
    } finally {
      isIamLoading.value = false
    }
  }

  const saveDepartment = async (deptPayload) => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    const res = await runAuthGas('saveDepartmentDefinition', deptPayload)
    const saved = res?.__offlineMock
      ? {
          dept_key: String(deptPayload.dept_key || deptPayload.name || '').toUpperCase().replace(/[^A-Z0-9_]/g, '_'),
          name: deptPayload.name,
          color_hex: deptPayload.color_hex || '#58b347',
          description: deptPayload.description || '',
          is_ticket_target: deptPayload.is_ticket_target === 'NIE' ? 'NIE' : 'TAK',
          is_system: departmentsMap.value[deptPayload.dept_key]?.is_system || 'NIE'
        }
      : res?.department

    if (saved?.dept_key) {
      departmentsMap.value = {
        ...departmentsMap.value,
        [saved.dept_key.toUpperCase()]: saved
      }
      persistDeptsCache()
    }
    return saved
  }

  const deleteDepartment = async (deptKey, fallbackDept = 'SERWIS') => {
    if (!isRealDev.value) throw new Error('Brak uprawnień DEV.')
    const cleanKey = String(deptKey || '').toUpperCase()
    await runAuthGas('deleteDepartmentDefinition', cleanKey, fallbackDept)
    const nextDepts = { ...departmentsMap.value }
    delete nextDepts[cleanKey]
    departmentsMap.value = nextDepts
    persistDeptsCache()

    const nextRoles = { ...rolesMap.value }
    Object.keys(nextRoles).forEach(rk => {
      if (nextRoles[rk]?.department_key === cleanKey) {
        nextRoles[rk] = { ...nextRoles[rk], department_key: fallbackDept }
      }
    })
    rolesMap.value = nextRoles
    persistRolesCache()
  }

  // Ścisła kolejka FIFO dla zmian IAM — nic nie ginie nawet przy szybkiej serii kliknięć i wyjściu z zakładki
  let iamFifoChain = Promise.resolve()
  const enqueueIamFifo = (taskFn) => {
    const next = iamFifoChain.then(() => taskFn())
    iamFifoChain = next.catch(() => {})
    return next
  }

  const saveRole = (rolePayload) => {
    if (!isRealDev.value) return Promise.reject(new Error('Brak uprawnień DEV.'))
    const snapshot = JSON.parse(JSON.stringify(rolePayload || {}))
    const cleanKey = String(snapshot.role_key || snapshot.label || '')
      .replace(/[łŁ]/g, 'L')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9_ ]/g, '')
      .replace(/\s+/g, ' ')
      .trim()

    const enabledPanels = Object.keys(snapshot.permissions || {}).filter(
      mKey => Boolean(snapshot.permissions?.[mKey]?.view)
    )
    const optimisticRole = {
      ...(rolesMap.value[cleanKey] || {}),
      ...snapshot,
      role_key: cleanKey,
      default_panels: snapshot.portal_type === 'CLIENT_PORTAL'
        ? ''
        : (enabledPanels.length > 0 ? enabledPanels.join(',') : '@NONE')
    }

    // 1. Natychmiastowa aktualizacja w pamięci i localStorage (0 ms)
    if (cleanKey && cleanKey !== 'DEV') {
      upsertRoleInMemory(optimisticRole)
      syncEffectiveUser()
    }

    // 2. Cichy zapis w kolejce FIFO w tle
    return enqueueIamFifo(async () => {
      const res = await runAuthGas('saveRoleDefinition', snapshot)
      if (!res?.__offlineMock && res?.role) {
        upsertRoleInMemory(res.role)
        syncEffectiveUser()
        return res.role
      }
      return optimisticRole
    })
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
              resolve({ success: true, username: 'test', role: 'ADMIN', panels: '@ROLE', settings: '{}' })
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
    departmentsMap,
    departmentsList,
    ticketTargetDepartments,
    rolesMap,
    rolesList,
    iamUsers,
    isIamLoading,
    userRole,
    activeRoleDef,
    userDepartment,
    activeDepartmentDef,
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
    saveDepartment,
    deleteDepartment,
    saveRole,
    deleteRole,
    saveUserAccount,
    resetUserPassword,
    deleteUserAccount,
    login,
    logout
  }
})