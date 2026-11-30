import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from './useTheme'

export const hexToRgba = (hex, alpha = 1) => {
  const clean = String(hex || '#58b347').replace('#', '').trim()
  const full = clean.length === 3 ? clean.split('').map(ch => ch + ch).join('') : clean
  if (full.length !== 6) return `rgba(88, 179, 71, ${alpha})`
  const num = parseInt(full, 16)
  if (isNaN(num)) return `rgba(88, 179, 71, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

export const hexWithAlpha = hexToRgba

// Identyczna logika jak w Bento: własny kolor odblokowany dla authStore.isDev, domyślnie #58b347
export const resolveUserAccentHex = (settingsStoreArg = null, themeObjArg = null, authStoreArg = null) => {
  try {
    const auth = authStoreArg || useAuthStore()
    if (!auth?.isDev) return '#58b347'

    const settings = settingsStoreArg || useSettingsStore()
    const theme = themeObjArg || useTheme()
    const rawPrimary = theme?.primaryColor
    const primaryVal = rawPrimary && typeof rawPrimary === 'object' && 'value' in rawPrimary
      ? rawPrimary.value
      : rawPrimary

    const candidate = String(primaryVal || settings?.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  } catch (_) {
    return '#58b347'
  }
}

export const CERT_PRESETS = [
  {
    category: 'SEP_E',
    shortLabel: 'SEP E',
    label: '+ SEP E (Eksploatacja)',
    defaultName: 'SEP E — Eksploatacja (Gr. 1)',
    placeholderNum: 'np. E1/4821/2025',
    defaultScope: 'Urządzenia i instalacje do i powyżej 1 kV + pomiary',
    lightBadge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    darkBadge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  {
    category: 'SEP_D',
    shortLabel: 'SEP D',
    label: '+ SEP D (Dozór)',
    defaultName: 'SEP D — Dozór (Gr. 1)',
    placeholderNum: 'np. D1/4822/2025',
    defaultScope: 'Urządzenia i instalacje do i powyżej 1 kV + pomiary',
    lightBadge: 'bg-teal-50 text-teal-800 border-teal-200',
    darkBadge: 'bg-teal-500/15 text-teal-300 border-teal-500/30'
  },
  {
    category: 'POMIARY',
    shortLabel: 'POMIARY / AIST',
    label: '+ Pomiary / AIST',
    defaultName: 'Uprawnienia pomiarowe / AIST',
    placeholderNum: 'np. AIST/092/2025',
    defaultScope: 'Pomiary ochronne stacji ładowania EV',
    lightBadge: 'bg-sky-50 text-sky-800 border-sky-200',
    darkBadge: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
  },
  {
    category: 'EEP',
    shortLabel: 'CERT. EEP',
    label: '+ Autoryzacja EEP',
    defaultName: 'Certyfikat serwisowy Ekoenergetyka',
    placeholderNum: 'np. EEP-AUTH-2026',
    defaultScope: 'Axon Easy / Side / SAT',
    lightBadge: 'bg-indigo-50 text-indigo-800 border-indigo-200',
    darkBadge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30'
  },
  {
    category: 'BADANIA',
    shortLabel: 'MEDYCYNA PRACY',
    label: '+ Badania lekarskie',
    defaultName: 'Badania lekarskie (Medycyna pracy)',
    placeholderNum: 'Orzeczenie lekarskie',
    defaultScope: 'Praca powyżej 3m + prowadzenie pojazdów',
    lightBadge: 'bg-rose-50 text-rose-800 border-rose-200',
    darkBadge: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  {
    category: 'BHP',
    shortLabel: 'BHP',
    label: '+ Szkolenie BHP',
    defaultName: 'Szkolenie okresowe BHP',
    placeholderNum: 'Zaświadczenie BHP',
    defaultScope: 'Stanowiska robotnicze / inżynieryjno-techniczne',
    lightBadge: 'bg-amber-50 text-amber-800 border-amber-200',
    darkBadge: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  {
    category: 'WYSOKOSC',
    shortLabel: 'WYSOKOŚCIOWE',
    label: '+ Praca na wysokości',
    defaultName: 'Uprawnienia do pracy na wysokości (pow. 3m)',
    placeholderNum: 'Zaświadczenie wys.',
    defaultScope: 'Praca powyżej 3 metrów',
    lightBadge: 'bg-orange-50 text-orange-800 border-orange-200',
    darkBadge: 'bg-orange-500/15 text-orange-300 border-orange-500/30'
  },
  {
    category: 'UDT',
    shortLabel: 'UDT / F-GAZY',
    label: '+ UDT / F-Gazy',
    defaultName: 'Uprawnienia UDT / F-Gazy',
    placeholderNum: 'np. UDT/2025/112',
    defaultScope: '',
    lightBadge: 'bg-purple-50 text-purple-800 border-purple-200',
    darkBadge: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  },
  {
    category: 'INNE',
    shortLabel: 'INNE',
    label: '+ Własne uprawnienie',
    defaultName: '',
    placeholderNum: 'Numer uprawnień / certyfikatu',
    defaultScope: '',
    lightBadge: 'bg-slate-100 text-slate-700 border-slate-200',
    darkBadge: 'bg-slate-800 text-slate-300 border-slate-700'
  }
]

export const getCategoryMeta = (cat, isDark = false) => {
  const found = CERT_PRESETS.find(p => p.category === cat) || CERT_PRESETS[CERT_PRESETS.length - 1]
  return {
    ...found,
    badgeClass: isDark ? found.darkBadge : found.lightBadge
  }
}

export const parseFlexibleDate = (raw) => {
  if (!raw) return null
  if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw
  const s = String(raw).trim()
  if (!s || s === '-') return null

  const isoMatch = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]), 23, 59, 59)
    return isNaN(d.getTime()) ? null : d
  }

  const plMatch = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})/)
  if (plMatch) {
    const d = new Date(Number(plMatch[3]), Number(plMatch[2]) - 1, Number(plMatch[1]), 23, 59, 59)
    return isNaN(d.getTime()) ? null : d
  }

  const d = new Date(s)
  return isNaN(d.getTime()) ? null : d
}

export const toIsoDateInput = (raw) => {
  const d = parseFlexibleDate(raw)
  if (!d) return ''
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const evaluateExpiry = (dateString, prefix = '', indefinite = false, isDark = false) => {
  const pfx = prefix ? `${prefix}: ` : ''

  if (indefinite) {
    return {
      status: 'INDEFINITE',
      text: `${pfx}BEZTERMINOWE`,
      badge: isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 border-emerald-200',
      isExpired: false,
      isExpiring: false,
      diffDays: 999999,
      timestamp: Number.MAX_SAFE_INTEGER - 1,
      formatted: 'Bezterminowe'
    }
  }

  const d = parseFlexibleDate(dateString)
  if (!d) {
    return {
      status: 'MISSING',
      text: prefix ? `${prefix}: BRAK` : 'BRAK DATY',
      badge: isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-50 text-slate-400 border-slate-200',
      isExpired: false,
      isExpiring: false,
      diffDays: null,
      timestamp: Number.MAX_SAFE_INTEGER,
      formatted: ''
    }
  }

  const diffDays = Math.ceil((d.getTime() - Date.now()) / 86400000)
  const formatted = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`

  if (diffDays < 0) {
    return {
      status: 'EXPIRED',
      text: `${pfx}WYGASŁO (${Math.abs(diffDays)}D)`,
      badge: isDark ? 'bg-red-500/20 text-red-300 border-red-500/40 animate-pulse' : 'bg-red-50 text-red-600 border-red-200 animate-pulse',
      isExpired: true,
      isExpiring: false,
      diffDays,
      timestamp: d.getTime(),
      formatted
    }
  }

  if (diffDays <= 30) {
    return {
      status: 'EXPIRING',
      text: `${pfx}WKRÓTCE (${diffDays}D)`,
      badge: isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-700 border-amber-200',
      isExpired: false,
      isExpiring: true,
      diffDays,
      timestamp: d.getTime(),
      formatted
    }
  }

  return {
    status: 'VALID',
    text: `${pfx}${formatted}`,
    badge: isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' : 'bg-emerald-50/70 text-emerald-800 border-emerald-200',
    isExpired: false,
    isExpiring: false,
    diffDays,
    timestamp: d.getTime(),
    formatted
  }
}

export const getTechCertifications = (tech) => {
  if (!tech) return []
  let parsed = []

  if (Array.isArray(tech.certifications) && tech.certifications.length > 0) {
    parsed = tech.certifications
  } else if (tech.certifications_json && typeof tech.certifications_json === 'string') {
    const trimmed = tech.certifications_json.trim()
    if (trimmed.startsWith('[')) {
      try { parsed = JSON.parse(trimmed) } catch (_) { parsed = [] }
    }
  }

  if (Array.isArray(parsed) && parsed.length > 0) {
    return parsed.map((c, idx) => ({
      uid: c.uid || `cert_${idx}_${Date.now()}`,
      category: c.category || 'INNE',
      name: String(c.name || '').trim() || getCategoryMeta(c.category).defaultName || 'Uprawnienie',
      number: String(c.number || '').trim(),
      scope: String(c.scope || '').trim(),
      expiry: toIsoDateInput(c.expiry),
      indefinite: Boolean(c.indefinite)
    }))
  }

  const legacy = []
  const legacyExp = toIsoDateInput(tech.sep_expiry)
  const legacySepE = String(tech.sep_e_number || '').trim()
  const legacySepD = String(tech.sep_d_number || '').trim()

  if (legacyExp || legacySepE) {
    legacy.push({
      uid: 'legacy_sep_e',
      category: 'SEP_E',
      name: 'SEP E — Eksploatacja (Gr. 1)',
      number: legacySepE,
      scope: '',
      expiry: legacyExp,
      indefinite: false
    })
  }
  if (legacySepD) {
    legacy.push({
      uid: 'legacy_sep_d',
      category: 'SEP_D',
      name: 'SEP D — Dozór (Gr. 1)',
      number: legacySepD,
      scope: '',
      expiry: legacyExp,
      indefinite: false
    })
  }

  return legacy
}

export const getTechMeters = (tech) => {
  if (!tech) return []
  let parsed = []

  if (Array.isArray(tech.meters) && tech.meters.length > 0) {
    parsed = tech.meters
  } else if (tech.meters_json && typeof tech.meters_json === 'string') {
    const trimmed = tech.meters_json.trim()
    if (trimmed.startsWith('[')) {
      try { parsed = JSON.parse(trimmed) } catch (_) { parsed = [] }
    }
  }

  if (!Array.isArray(parsed)) return []
  return parsed.map((m, idx) => ({
    uid: m.uid || `mtr_${idx}_${Date.now()}`,
    name: String(m.name || '').trim(),
    serial: String(m.serial || '').trim(),
    cert_number: String(m.cert_number || '').trim(),
    calibration_expiry: toIsoDateInput(m.calibration_expiry)
  }))
}

export const summarizeTechCredentials = (tech, isDark = false) => {
  const certs = getTechCertifications(tech)
  const meters = getTechMeters(tech)

  let expiredCount = 0
  let expiringCount = 0
  let validCount = 0
  let earliestTimestamp = Number.MAX_SAFE_INTEGER
  const urgentBadges = []

  certs.forEach(c => {
    const meta = getCategoryMeta(c.category, isDark)
    const shortTag = meta.category === 'INNE' ? (c.name.slice(0, 12) || 'UPR.') : meta.shortLabel
    const ev = evaluateExpiry(c.expiry, shortTag, c.indefinite, isDark)
    if (ev.timestamp < earliestTimestamp) earliestTimestamp = ev.timestamp

    if (ev.isExpired) {
      expiredCount++
      urgentBadges.push({ key: c.uid, text: ev.text, badge: ev.badge, priority: 1 })
    } else if (ev.isExpiring) {
      expiringCount++
      urgentBadges.push({ key: c.uid, text: ev.text, badge: ev.badge, priority: 2 })
    } else if (ev.status === 'VALID' || ev.status === 'INDEFINITE') {
      validCount++
    }
  })

  meters.forEach(m => {
    if (!m.calibration_expiry) return
    const ev = evaluateExpiry(m.calibration_expiry, `WZORC. ${m.name.split(' ')[0] || 'MIERNIK'}`, false, isDark)
    if (ev.timestamp < earliestTimestamp) earliestTimestamp = ev.timestamp
    if (ev.isExpired) {
      expiredCount++
      urgentBadges.push({ key: m.uid, text: ev.text, badge: ev.badge, priority: 1 })
    } else if (ev.isExpiring) {
      expiringCount++
      urgentBadges.push({ key: m.uid, text: ev.text, badge: ev.badge, priority: 2 })
    }
  })

  urgentBadges.sort((a, b) => a.priority - b.priority)

  return {
    certs,
    meters,
    totalCerts: certs.length,
    totalMeters: meters.length,
    expiredCount,
    expiringCount,
    validCount,
    hasAlerts: expiredCount > 0 || expiringCount > 0,
    earliestTimestamp,
    urgentBadges: urgentBadges.slice(0, 2)
  }
}

export const buildEnrichedTechPayload = (baseFields, rawCerts = [], rawMeters = []) => {
  const cleanCerts = (rawCerts || [])
    .filter(c => String(c.name || '').trim() || String(c.number || '').trim() || String(c.expiry || '').trim())
    .map((c, idx) => ({
      uid: c.uid || `cert_${Date.now()}_${idx}`,
      category: c.category || 'INNE',
      name: String(c.name || '').trim() || getCategoryMeta(c.category).defaultName || 'Uprawnienie',
      number: String(c.number || '').trim(),
      scope: String(c.scope || '').trim(),
      expiry: c.indefinite ? '' : toIsoDateInput(c.expiry),
      indefinite: Boolean(c.indefinite)
    }))

  const cleanMeters = (rawMeters || [])
    .filter(m => String(m.name || '').trim() || String(m.serial || '').trim() || String(m.calibration_expiry || '').trim())
    .map((m, idx) => ({
      uid: m.uid || `mtr_${Date.now()}_${idx}`,
      name: String(m.name || '').trim() || 'Miernik serwisowy',
      serial: String(m.serial || '').trim(),
      cert_number: String(m.cert_number || '').trim(),
      calibration_expiry: toIsoDateInput(m.calibration_expiry)
    }))

  const sepEEntry = cleanCerts.find(c => c.category === 'SEP_E' && c.number)
  const sepDEntry = cleanCerts.find(c => c.category === 'SEP_D' && c.number)

  const datedCerts = cleanCerts
    .filter(c => !c.indefinite && c.expiry)
    .map(c => ({ expiry: c.expiry, ts: parseFlexibleDate(c.expiry)?.getTime() || Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => a.ts - b.ts)

  const sepDated = cleanCerts
    .filter(c => (c.category === 'SEP_E' || c.category === 'SEP_D') && !c.indefinite && c.expiry)
    .map(c => ({ expiry: c.expiry, ts: parseFlexibleDate(c.expiry)?.getTime() || Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => a.ts - b.ts)

  const resolvedSepExpiry = sepDated[0]?.expiry || datedCerts[0]?.expiry || toIsoDateInput(baseFields.sep_expiry) || ''

  return {
    ...baseFields,
    sep_expiry: resolvedSepExpiry,
    sep_e_number: sepEEntry ? sepEEntry.number : (baseFields.sep_e_number || ''),
    sep_d_number: sepDEntry ? sepDEntry.number : (baseFields.sep_d_number || ''),
    certifications: cleanCerts,
    certifications_json: JSON.stringify(cleanCerts),
    meters: cleanMeters,
    meters_json: JSON.stringify(cleanMeters)
  }
}

export const formatClearanceCardText = (tech) => {
  if (!tech) return ''
  const certs = getTechCertifications(tech)
  const lines = [
    `Serwisant: ${tech.name || '-'} (EKOEN Sp. z o.o.)`,
    `Telefon: ${tech.phone || '-'}${tech.email ? ` | E-mail: ${tech.email}` : ''}`,
    `Pojazd serwisowy: ${tech.car_plate || 'Brak danych'}${tech.car_category ? ` (${tech.car_category})` : ''}`
  ]

  if (certs.length > 0) {
    lines.push('Uprawnienia i kwalifikacje:')
    certs.forEach(c => {
      const ev = evaluateExpiry(c.expiry, '', c.indefinite)
      const numPart = c.number ? ` — nr: ${c.number}` : ''
      const expPart = c.indefinite ? ' (bezterminowe)' : (ev.formatted ? ` (ważne do: ${ev.formatted})` : '')
      const scopePart = c.scope ? ` [${c.scope}]` : ''
      lines.push(`• ${c.name}${numPart}${expPart}${scopePart}`)
    })
  }
  return lines.join('\n')
}