import { defineStore } from 'pinia'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useTicketsStore } from './useTicketsStore'
import { useOffersStore } from './useOffersStore'
import { enqueueSyncTask, isChannelBusy } from '../composables/useModalIntelligence'
import { idbGetCache, idbSetCache } from '../composables/storageShield'

const ICON_TICKETS = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHJlY3QgeD0iMyIgeT0iNCIgd2lkdGg9IjE4IiBoZWlnaHQ9IjE4IiByeD0iMiIgcnk9IjIiLz48bGluZSB4MT0iMTYiIHkxPSIyIiB4Mj0iMTYiIHkyPSI2Ii8+PGxpbmUgeDE9IjgiIHkxPSIyIiB4Mj0iOCIgeTE9IjYiLz48bGluZSB4MT0iMyIgeTE9IjEwIiB4Mj0iMjEiIHkyPSIxMCIvPjwvc3ZnPg=="
const ICON_USER = "PHN2ZyBjbGFzcz0idy02IGgtNiIgdmlld0JveD0iMCAwIDI0IDI0IiBmaWxsPSJub25lIiBzdHJva2U9ImN1cnJlbnRDb2xvciIgc3Ryb2tlLXdpZHRoPSIyLjUiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCI+PHBhdGggZD0iTTE5IDIxdi0yYTQgNCAwIDAgMC00LTRIOWE0IDQgMCAwIDAtNCA0djIiLz48Y2lyY2xlIGN4PSIxMiIgY3k9IjciIHI9IjQiLz48L3N2Zz4="

const DATA_CACHE_KEY = 'CACHE_BILLINGS_DATA_V2'
export const BILLINGS_UI_KEY = 'EKOEN_BILLINGS_UI'

const isGasAvailable = () => typeof google !== 'undefined' && Boolean(google.script?.run)

const runGasCall = (fnName, ...args) =>
  new Promise((resolve, reject) => {
    if (!isGasAvailable()) {
      resolve({ success: true, __mockSkipped: true })
      return
    }
    const runner = google.script.run
      .withSuccessHandler(res => {
        const parsed = typeof res === 'string'
          ? (() => { try { return JSON.parse(res) } catch (_) { return res } })()
          : res
        if (parsed && parsed.success === false) {
          reject(new Error(parsed.error || parsed.message || `Błąd GAS (${fnName})`))
          return
        }
        resolve(parsed)
      })
      .withFailureHandler(err => reject(err))

    const fnRef = runner[fnName]
    if (typeof fnRef !== 'function') {
      resolve({ success: true, __mockSkipped: true })
      return
    }
    fnRef(...args)
  })

const getStoreAccentColor = () => {
  try {
    const authStore = useAuthStore()
    if (!authStore?.isDev) return '#58b347'
    const settingsStore = useSettingsStore()
    const candidate = String(settingsStore?.mainColor || '#58b347').trim()
    return /^#[0-9A-Fa-f]{6}$/.test(candidate) ? candidate : '#58b347'
  } catch (_) {
    return '#58b347'
  }
}

let inflightFetch = null
let activeWrites = 0
let writeVersion = 0

export const BILLING_ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

export const toRomanVisitLabel = (rawLabel, fallbackIdx = 0) => {
  const clean = String(rawLabel ?? '').trim().toUpperCase()
  if (/^\d+$/.test(clean)) {
    const num = parseInt(clean, 10)
    if (num >= 1 && num <= BILLING_ROMAN_NUMERALS.length) return BILLING_ROMAN_NUMERALS[num - 1]
    if (num > 0) return String(num)
  }
  if (/^[IVX]+$/.test(clean)) return clean
  return BILLING_ROMAN_NUMERALS[fallbackIdx] || String(fallbackIdx + 1)
}

const formatCleanBillingNum = (val) => {
  const n = Math.round((Number(val) || 0) * 100) / 100
  return Number.isInteger(n) ? String(n) : n.toFixed(2)
}

export const normalizeBillingIsoDate = (rawVal) => {
  if (!rawVal) return ''
  const pad = n => String(n).padStart(2, '0')
  if (rawVal instanceof Date && !isNaN(rawVal.getTime())) {
    return `${rawVal.getFullYear()}-${pad(rawVal.getMonth() + 1)}-${pad(rawVal.getDate())}`
  }
  const clean = String(rawVal).replace(/\([^)]*\)/g, '').split(/[,;\n|]+/)[0].trim()
  if (!clean || clean === '-' || clean.toLowerCase() === 'brak daty') return ''
  const mIso = clean.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
  if (mIso) return `${mIso[1]}-${pad(mIso[2])}-${pad(mIso[3])}`
  const mPl = clean.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/)
  if (mPl) return `${mPl[3]}-${pad(mPl[2])}-${pad(mPl[1])}`
  const d = new Date(clean)
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }
  return ''
}

export const shortPricelistCode = (plName) => {
  const raw = String(plName || '').replace(/^cennik\s+/i, '').trim()
  if (!raw) return 'Inne'
  if (/^dodatkowe$/i.test(raw)) return 'Dodatkowe'
  const mEasy = raw.match(/^(?:axon\s*easy|axe)\s*([0-9]+(?:[.,][0-9]+)?)/i)
  if (mEasy) return `AXE ${mEasy[1].replace(',', '.')}`
  if (/^(?:axon\s*side\s*dlbs|ax\s*side\s*dlbs|axs\s*dlbs|dlbs)$/i.test(raw)) return 'AXS DLBS'
  if (/^(?:axon\s*side|ax\s*side|axs)\b/i.test(raw)) {
    return raw.replace(/^(?:axon\s*side|ax\s*side)/i, 'AXS').replace(/\s+/g, ' ').trim()
  }
  if (/^sat\s*1500/i.test(raw) || /^mcs$/i.test(raw)) {
    return /mcs/i.test(raw) ? 'SAT 1500 MCS' : 'SAT 1500'
  }
  const mSat = raw.match(/^sat\s*(\d+|box)/i)
  if (mSat) return `SAT ${mSat[1].toUpperCase()}`
  return raw
}

export const resolveCanonicalPricelistName = (rawAlias, availableNames = []) => {
  const clean = String(rawAlias || '')
    .replace(/^cennik\s+/i, '')
    .replace(/\b(axe|easy)\s*(\d),(\d)\b/gi, '$1 $2.$3')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return ''

  const low = clean.toLowerCase()
  const names = Array.isArray(availableNames) ? availableNames : []
  const direct = names.find(n => n.toLowerCase() === low || shortPricelistCode(n).toLowerCase() === low)
  if (direct) return direct

  let targetHint = ''
  const mAxe = low.match(/^(?:axe|axon\s*easy|easy)\s*(\d+(?:\.\d+)?)/i)
  if (mAxe) targetHint = `axon easy ${mAxe[1]}`
  else if (/^(?:axs\s*dlbs|ax\s*side\s*dlbs|axon\s*side\s*dlbs|dlbs|axon\s*side|axs)$/i.test(low)) targetHint = 'dlbs'
  else if (/^(?:sat\s*1500(?:\s*mcs)?|mcs)$/i.test(low)) targetHint = '1500'
  else if (/^sat\s*600$/i.test(low)) targetHint = 'sat 600'
  else if (/^sat\s*400$/i.test(low)) targetHint = 'sat 400'
  else if (/^sat\s*box$/i.test(low)) targetHint = 'sat box'

  if (targetHint && names.length > 0) {
    const fuzzy = names.find(n => n.toLowerCase().includes(targetHint))
    if (fuzzy) return fuzzy
  }

  if (mAxe) return `Axon Easy ${mAxe[1]}`
  if (targetHint === 'dlbs') return 'Axon Side DLBS'
  if (targetHint === '1500') return 'SAT 1500 MCS'
  if (targetHint === 'sat 600') return 'SAT 600'
  if (targetHint === 'sat 400') return 'SAT 400'
  if (targetHint === 'sat box') return 'SAT Box'
  return clean
}

export const formatVisitScopeSummary = (v, defaultMode = 'EEP') => {
  const mode = String(v?.settlement_mode || defaultMode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
  if (mode === 'EKOEN') {
    const vPln = Number(v?.total_pln) || 0
    const vInt = Number(v?.internal_cost_pln) || 0
    const vKm = Number(v?.km) || 0
    const parts = [
      `Oferta: ${v?.offer_number || '-'}`,
      `Netto FV: ${vPln.toFixed(2)} PLN`
    ]
    if (vInt > 0) parts.push(`Wew. bez FV: ${vInt.toFixed(2)} PLN`)
    if (v?.route) parts.push(`Trasa: ${v.route}${vKm > 0 ? ` (${formatCleanBillingNum(vKm)} km)` : ''}`)
    else if (vKm > 0) parts.push(`Dystans: ${formatCleanBillingNum(vKm)} km`)
    return { mode, scopeText: parts.join(' | '), visitEur: 0, visitPln: vPln }
  }

  let svcEur = 0
  const plGroups = new Map()
  const customParts = []

  ;(v?.selected_services || []).forEach(svc => {
    const price = Number(svc?.price) || 0
    svcEur += price
    const qty = Math.max(1, Number(svc?.qty) || 1)
    const lp = String(svc?.lp || '').trim()
    const pl = String(svc?.plname || 'Dodatkowe').trim()
    const rawName = String(svc?.name || 'Usługa').trim()

    // Zachowanie czytelności starych wpisów zaimportowanych jako pojedynczy ciąg w Dodatkowych
    if (String(svc?.id || '').startsWith('mas_chk_HIST_') && !lp) {
      if (rawName) customParts.push(rawName)
      return
    }

    if (pl !== 'Dodatkowe' && lp) {
      const sCode = shortPricelistCode(pl)
      if (!plGroups.has(sCode)) plGroups.set(sCode, new Map())
      const lpMap = plGroups.get(sCode)
      lpMap.set(lp, (lpMap.get(lp) || 0) + qty)
    } else {
      const cleanCustom = rawName.replace(/^\[\s*[^\]]+\]\s*/, '').trim()
      customParts.push(qty > 1 && !/\(x\d+\)/i.test(cleanCustom) ? `${cleanCustom} (x${qty})` : cleanCustom)
    }
  })

  const serviceSegments = []
  plGroups.forEach((lpMap, sCode) => {
    const tokens = []
    lpMap.forEach((totalQty, lp) => {
      tokens.push(totalQty > 1 ? `${lp} (x${totalQty})` : lp)
    })
    if (tokens.length > 0) serviceSegments.push(`${sCode}: ${tokens.join(', ')}`)
  })
  customParts.forEach(cp => { if (cp) serviceSegments.push(cp) })

  const servicesStr = serviceSegments.join(' | ')

  const rbhQty = Number(v?.rbg_qty) || 0
  const rbhEur = rbhQty * (Number(v?.rbg_rate) || 0)
  const trEur = v?.travel_type === 'km'
    ? (Number(v?.travel_km) || 0) * (Number(v?.travel_rate) || 0)
    : (Number(v?.travel_flat) || 0)

  const extras = []
  if (rbhQty > 0) extras.push(`+ ${formatCleanBillingNum(rbhQty)} RBH`)
  if (trEur > 0) {
    if (v?.travel_type === 'km' && (Number(v?.travel_km) || 0) > 0) {
      extras.push(`+ Dojazd ${formatCleanBillingNum(v.travel_km)} km (${formatCleanBillingNum(trEur)} €)`)
    } else {
      extras.push(`+ Dojazd (${formatCleanBillingNum(trEur)} €)`)
    }
  }

  let visitEur = Math.round((svcEur + rbhEur + trEur) * 100) / 100
  if (visitEur === 0 && Number(v?._explicitVisitEur) > 0) {
    visitEur = Math.round(Number(v._explicitVisitEur) * 100) / 100
  }

  let scopeText = ''
  if (servicesStr && extras.length > 0) {
    scopeText = `${servicesStr} | ${extras.join(' ')}`
  } else if (servicesStr) {
    scopeText = servicesStr
  } else if (extras.length > 0) {
    scopeText = extras.join(' ').replace(/^\+\s*/, '')
  } else {
    scopeText = 'Rozliczenie wizyty'
  }

  return { mode: 'EEP', scopeText, visitEur, visitPln: 0 }
}

export const formatVisitCanonicalLine = (v, idx = 0, defaultMode = 'EEP') => {
  const roman = toRomanVisitLabel(v?.label, idx)
  const isoDate = normalizeBillingIsoDate(v?.date)
  const tech = String(v?.tech || '').trim()
  const metaParts = [isoDate, tech].filter(Boolean)
  const header = metaParts.length > 0
    ? `[Wizyta ${roman} (${metaParts.join(' - ')})]: `
    : `[Wizyta ${roman}]: `

  const { mode, scopeText, visitEur } = formatVisitScopeSummary(v, defaultMode)
  if (mode === 'EKOEN') {
    return `${header}${scopeText}`
  }
  return `${header}${scopeText} (${formatCleanBillingNum(visitEur)} €)`
}

const KNOWN_PRICELIST_NO_COLON_RE = /^(AXE\s*\d+(?:[.,]\d+)?|Axon\s*Easy\s*\d+(?:[.,]\d+)?|AXS\s*DLBS|AX\s*Side\s*DLBS|Axon\s*Side(?:\s*DLBS)?|DLBS|SAT\s*1500(?:\s*MCS)?|SAT\s*400|SAT\s*600|SAT\s*Box|MCS)\b\s*:?\s*(.+)$/i

const parsePricelistBodyDetails = (rawBody, regionIdx = 2, pricelistsMap = {}) => {
  let body = String(rawBody || '').trim()
  let explicitVisitEur = null

  const trailMatch = body.match(/^(.*?)\((\d+(?:[.,]\d+)?)\s*(?:€|EUR)\)\s*$/i)
  if (trailMatch) {
    const before = trailMatch[1].trim()
    if (!/(?:dojazd|ryczałt|ryczalt|koszt[y]?|dod\.?|zakupy|materiały)\s*:?\s*$/i.test(before)) {
      explicitVisitEur = parseFloat(trailMatch[2].replace(',', '.')) || 0
      body = before
    }
  }

  // Naprawa przecinka w modelu (np. AXE1,3 -> AXE 1.3)
  body = body.replace(/\b(AXE|Axon\s*Easy)\s*(\d),(\d)\b/gi, '$1 $2.$3')

  let rbgQty = 0
  body = body.replace(/[+|;]?\s*\+?\s*(\d+(?:[.,]\d+)?)\s*RBH\b/gi, (_, q) => {
    rbgQty += parseFloat(String(q).replace(',', '.')) || 0
    return ' '
  })

  let travelType = 'ryczalt'
  let travelFlat = 0
  let travelKm = 0
  let hasExplicitTravel = false

  body = body.replace(/[+|;]?\s*\+?\s*Dojazd\s*:?\s*(\d+(?:[.,]\d+)?)\s*km(?:\s*\((\d+(?:[.,]\d+)?)\s*(?:€|EUR)?\))?/gi, (_, km, eur) => {
    hasExplicitTravel = true
    travelType = 'km'
    travelKm = parseFloat(String(km).replace(',', '.')) || 0
    if (eur !== undefined) travelFlat = parseFloat(String(eur).replace(',', '.')) || 0
    return ' '
  })

  body = body.replace(/[+|;]?\s*\+?\s*Dojazd\s*:?\s*\(?\s*€?\s*(\d+(?:[.,]\d+)?)\s*(?:€|EUR)?\s*\)?/gi, (_, eur) => {
    hasExplicitTravel = true
    travelFlat += parseFloat(String(eur).replace(',', '.')) || 0
    return ' '
  })

  const extraCosts = []
  body = body.replace(/[+|;]?\s*\+?\s*(zakupy|koszt[y]?\s*(?:dod\.?|dodatkow[ey])?|materiały)\s*:?\s*\(?\s*(\d+(?:[.,]\d+)?)\s*(?:€|EUR)\s*\)?/gi, (_, lbl, amt) => {
    const val = parseFloat(String(amt).replace(',', '.')) || 0
    if (val > 0) extraCosts.push({ label: lbl.trim(), amount: val })
    return ' '
  })

  const availNames = Object.keys(pricelistsMap || {})
  const parsedItems = []
  const extraNotes = []

  const segments = body
    .split(/[|;\n]+/)
    .map(s => s.replace(/^[+\s|;,-]+|[+\s|;,-]+$/g, '').trim())
    .filter(Boolean)

  segments.forEach(seg => {
    let plAlias = ''
    let itemsPart = ''

    const colonIdx = seg.indexOf(':')
    if (colonIdx > 0) {
      plAlias = seg.slice(0, colonIdx).trim()
      itemsPart = seg.slice(colonIdx + 1).trim()
    } else {
      const mNoColon = seg.match(KNOWN_PRICELIST_NO_COLON_RE)
      if (mNoColon) {
        plAlias = mNoColon[1].trim()
        itemsPart = mNoColon[2].trim()
      }
    }

    if (!plAlias || !itemsPart) {
      if (seg && !/^rozliczenie\s+(?:wizyty|dojazdu)/i.test(seg)) {
        parsedItems.push({ isCustomText: true, text: seg })
      }
      return
    }

    const canonicalPl = resolveCanonicalPricelistName(plAlias, availNames)
    itemsPart.split(',').map(t => t.trim()).filter(Boolean).forEach(tok => {
      const mTok = tok.match(/^([0-9]+[A-Za-z]?|D-\d+)\s*(?:\(\s*(?:x\s*(\d+)|(\d+)\s*x)\s*\)|x\s*(\d+))?\s*(.*)$/i)
      if (mTok) {
        const lp = mTok[1].trim()
        const qty = parseInt(mTok[2] || mTok[3] || mTok[4] || '1', 10) || 1
        const tailNote = String(mTok[5] || '').replace(/^[+-]\s*/, '').trim()
        parsedItems.push({ isCustomText: false, plname: canonicalPl, rawAlias: plAlias, lp, qty })
        if (tailNote) extraNotes.push(tailNote)
      } else {
        extraNotes.push(tok)
      }
    })
  })

  const checkboxes = []
  const pricelists = []
  const selectedServices = []
  let matchedServicesEur = 0

  parsedItems.forEach((pi, idx) => {
    if (!pi.isCustomText && availNames.length > 0 && pricelistsMap[pi.plname]) {
      const plArr = pricelistsMap[pi.plname] || []
      const itemIdx = plArr.findIndex(it => String(it.lp || '').trim().toLowerCase() === pi.lp.toLowerCase())
      if (itemIdx > -1) {
        const orig = plArr[itemIdx]
        const chkId = `mas_chk_${pi.plname.replace(/[^a-zA-Z0-9]/g, '_')}_${itemIdx}`
        const unitPrice = Number(orig.prices && orig.prices.length >= regionIdx ? orig.prices[regionIdx - 1] : (orig.price || 0))
        const dispName = orig.lp ? `[${orig.lp}] ${orig.name}` : orig.name

        if (!pricelists.includes(pi.plname)) pricelists.push(pi.plname)
        const existingSvc = selectedServices.find(s => s.id === chkId)
        if (existingSvc) {
          existingSvc.qty = (Number(existingSvc.qty) || 1) + pi.qty
          existingSvc.price = Math.round(unitPrice * existingSvc.qty * 100) / 100
        } else {
          checkboxes.push(chkId)
          selectedServices.push({
            id: chkId,
            plname: pi.plname,
            lp: String(orig.lp || pi.lp).trim(),
            name: dispName,
            unitPrice,
            qty: pi.qty,
            price: Math.round(unitPrice * pi.qty * 100) / 100
          })
        }
        matchedServicesEur += unitPrice * pi.qty
        return
      }
    }

    // Gdy cenniki nie są jeszcze załadowane albo pozycja jest spoza cennika — zachowujemy strukturę bez utraty danych
    if (!pi.isCustomText) {
      const stubId = `mas_chk_STUB_${pi.plname.replace(/[^a-zA-Z0-9]/g, '_')}_${pi.lp}_${idx}`
      if (!pricelists.includes(pi.plname)) pricelists.push(pi.plname)
      checkboxes.push(stubId)
      selectedServices.push({
        id: stubId,
        plname: pi.plname,
        lp: pi.lp,
        name: `[${pi.lp}] Pozycja #${pi.lp}`,
        unitPrice: 0,
        qty: pi.qty,
        price: 0
      })
    } else if (pi.text) {
      const custId = `mas_chk_CUSTOM_HIST_${Date.now()}_${idx}`
      if (!pricelists.includes('Dodatkowe')) pricelists.push('Dodatkowe')
      checkboxes.push(custId)
      selectedServices.push({
        id: custId,
        plname: 'Dodatkowe',
        lp: '',
        name: pi.text,
        unitPrice: 0,
        qty: 1,
        price: 0
      })
    }
  })

  return {
    explicitVisitEur,
    rbgQty,
    hasExplicitTravel,
    travelType,
    travelFlat,
    travelKm,
    extraCosts,
    extraNotes,
    checkboxes,
    pricelists,
    selectedServices,
    matchedServicesEur
  }
}

export const parseUniversalItemsStrToVisits = (rawItemsStr, opts = {}) => {
  const raw = String(rawItemsStr || '').trim().replace(/^"+|"+$/g, '').trim()
  if (!raw || raw === '-' || /^do weryfikacji cennikowej$/i.test(raw)) return []

  const defaultMode = String(opts.mode || 'EEP').toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
  const fallbackDate = normalizeBillingIsoDate(opts.date || '')
  const fallbackTech = String(opts.tech || '').trim()
  const fallbackClient = String(opts.client || 'EKOEN').trim()
  const regionIdx = Number(opts.region) || 2
  const rbgRate = regionIdx === 1 ? 90 : (regionIdx === 3 ? 125 : (regionIdx === 4 ? 100 : 60))
  const travelRate = regionIdx === 1 ? 0.80 : (regionIdx === 3 ? 1.20 : (regionIdx === 4 ? 0.90 : 0.60))
  const pricelistsMap = opts.pricelists || {}

  // Rozklejenie złączonych wpisów (np. "...Trasa: Szałsza[Wizyta 1 (2026-10-30 - ...)]")
  const normalizedText = raw
    .replace(/([^\n])\s*(?=\[\s*Wizyta\s+[IVX0-9]+)/gi, '$1\n')
    .replace(/([^\n])\s*(?=---\s*WIZYTA\s+[IVX0-9]+)/gi, '$1\n')

  const hasExplicitVisitHeaders = /\[\s*Wizyta\s+[IVX0-9]+/i.test(normalizedText) || /---\s*WIZYTA\s+[IVX0-9]+/i.test(normalizedText)
  const lines = normalizedText.split(/\r?\n/)
  const rawBlocks = []
  let currentBlock = null
  let strayRouteHint = ''

  lines.forEach(rawLn => {
    const ln = rawLn.trim()
    if (!ln) return

    const mBracket = ln.match(/^\[\s*Wizyta\s+([IVX0-9]+)(?:\s*\(([^)]*)\))?\s*\]\s*:?\s*(.*)$/i)
    if (mBracket) {
      currentBlock = { rawLabel: mBracket[1], headerMeta: mBracket[2] || '', bodyLines: [mBracket[3] || ''] }
      rawBlocks.push(currentBlock)
      return
    }

    const mDash = ln.match(/^---\s*WIZYTA\s+([IVX0-9]+)(?:\s*\(([^)]*)\))?\s*---\s*$/i)
    if (mDash) {
      currentBlock = { rawLabel: mDash[1], headerMeta: mDash[2] || '', bodyLines: [] }
      rawBlocks.push(currentBlock)
      return
    }

    // Sklejony artefakt "Oferta: - | ... | Trasa: X" przed właściwymi wizytami EEP
    if (/^Oferta\s*:/i.test(ln) && hasExplicitVisitHeaders && defaultMode === 'EEP') {
      const mTr = ln.match(/Trasa\s*:\s*([^|]+)/i)
      if (mTr) strayRouteHint = mTr[1].trim()
      return
    }

    if (currentBlock) {
      currentBlock.bodyLines.push(ln)
    } else {
      currentBlock = { rawLabel: 'I', headerMeta: '', bodyLines: [ln] }
      rawBlocks.push(currentBlock)
    }
  })

  if (rawBlocks.length === 0) return []

  const totalRecordEur = Number(opts.totalEur) || 0
  const totalRecordPln = Number(opts.totalPln) || 0

  return rawBlocks.map((blk, idx) => {
    const label = toRomanVisitLabel(blk.rawLabel, idx)
    let vDate = fallbackDate
    let vTech = fallbackTech

    if (blk.headerMeta && !/^ekoen\s*pln$/i.test(blk.headerMeta.trim())) {
      const metaStr = blk.headerMeta.trim()
      const dtMatch = metaStr.match(/(\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{1,2}[-./]\d{1,2}[-./]\d{4})/)
      if (dtMatch) vDate = normalizeBillingIsoDate(dtMatch[1]) || vDate
      const restTech = metaStr
        .replace(dtMatch ? dtMatch[0] : '', '')
        .replace(/^[\s\-•|]+|[\s\-•|]+$/g, '')
        .trim()
      if (restTech && !/^ekoen/i.test(restTech)) vTech = restTech
    }

    const bodyJoined = blk.bodyLines.join(' | ').trim()
    const isEkoBlock = defaultMode === 'EKOEN' || /^Oferta\s*:/i.test(bodyJoined) || /Netto\s*FV\s*:/i.test(bodyJoined)

    if (isEkoBlock && defaultMode === 'EKOEN') {
      const mOff = bodyJoined.match(/Oferta\s*:\s*([^|]+)/i)
      const mNet = bodyJoined.match(/Netto(?:\s*FV)?\s*:\s*(\d+(?:[.,]\d+)?)/i)
      const mInt = bodyJoined.match(/Wew[^:]*:\s*(\d+(?:[.,]\d+)?)/i)
      const mTr = bodyJoined.match(/Trasa\s*:\s*([^|(]+)/i)
      const mKm = bodyJoined.match(/\((\d+(?:[.,]\d+)?)\s*km\)/i)

      const offerNum = mOff ? mOff[1].trim() : (opts.offerNumber || '')
      const vPln = mNet
        ? (parseFloat(mNet[1].replace(',', '.')) || 0)
        : (rawBlocks.length === 1 ? totalRecordPln : 0)
      const vInt = mInt ? (parseFloat(mInt[1].replace(',', '.')) || 0) : 0

      return {
        id: Date.now() + idx * 17,
        label,
        settlement_mode: 'EKOEN',
        client: fallbackClient,
        tech: vTech,
        date: vDate,
        type: 'Planowane',
        status_fixed: 'TAK',
        status_revisit: false,
        notes: idx === 0 ? (opts.notes || '') : '',
        region: regionIdx,
        travel_type: 'ryczalt',
        travel_flat: 0,
        travel_km: 0,
        travel_rate: travelRate,
        rbg_qty: 0,
        rbg_rate: rbgRate,
        order_cost_eur: 0,
        checkboxes: [],
        pricelists: [],
        selected_services: [],
        offer_number: offerNum === '-' ? '' : offerNum,
        total_pln: vPln,
        internal_cost_pln: vInt,
        labor_cost_pln: 0,
        invoice_issued: opts.invoiceIssued || 'NIE',
        route: mTr ? mTr[1].trim() : (opts.route || strayRouteHint || ''),
        km: mKm ? (parseFloat(mKm[1].replace(',', '.')) || 0) : 0,
        lodging: opts.lodging || 'NIE',
        report_url: opts.reportUrl || ''
      }
    }

    const parsed = parsePricelistBodyDetails(bodyJoined, regionIdx, pricelistsMap)
    const targetVisitEur = parsed.explicitVisitEur !== null
      ? parsed.explicitVisitEur
      : (rawBlocks.length === 1 ? totalRecordEur : 0)

    const rbhEur = parsed.rbgQty * rbgRate
    const trEur = parsed.travelType === 'km'
      ? (parsed.travelKm && !parsed.travelFlat ? parsed.travelKm * travelRate : parsed.travelFlat)
      : parsed.travelFlat

    let orderCostEur = 0
    parsed.extraCosts.forEach(ec => {
      const sumWithExtra = parsed.matchedServicesEur + rbhEur + trEur + ec.amount
      if (targetVisitEur > 0 && Math.abs(sumWithExtra - targetVisitEur) <= 1) {
        const ecId = `mas_chk_CUSTOM_EC_${Date.now()}_${idx}`
        if (!parsed.pricelists.includes('Dodatkowe')) parsed.pricelists.push('Dodatkowe')
        parsed.checkboxes.push(ecId)
        parsed.selectedServices.push({
          id: ecId,
          plname: 'Dodatkowe',
          lp: '',
          name: ec.label.charAt(0).toUpperCase() + ec.label.slice(1),
          unitPrice: ec.amount,
          qty: 1,
          price: ec.amount
        })
      } else {
        orderCostEur += ec.amount
      }
    })

    // Jeśli jedyną pozycją był opis tekstowy w Dodatkowych i znamy kwotę wizyty -> przypisz różnicę
    const customZeroSvc = parsed.selectedServices.find(s => s.plname === 'Dodatkowe' && s.price === 0)
    if (customZeroSvc && targetVisitEur > 0) {
      const rem = Math.round((targetVisitEur - (parsed.matchedServicesEur + rbhEur + trEur)) * 100) / 100
      if (rem > 0) {
        customZeroSvc.unitPrice = rem
        customZeroSvc.price = rem
      }
    }

    const combinedVisitNotes = [
      ...parsed.extraNotes,
      idx === 0 ? (opts.notes || '') : ''
    ].filter(Boolean).join(' | ')

    return {
      id: Date.now() + idx * 17,
      label,
      settlement_mode: 'EEP',
      client: fallbackClient,
      tech: vTech,
      date: vDate,
      type: parsed.extraNotes.some(n => /interwencj|awari/i.test(n)) ? 'Awaryjne' : 'Planowane',
      status_fixed: 'TAK',
      status_revisit: false,
      notes: combinedVisitNotes,
      region: regionIdx,
      travel_type: parsed.travelType,
      travel_flat: parsed.hasExplicitTravel ? parsed.travelFlat : 0,
      travel_km: parsed.travelKm,
      travel_rate: travelRate,
      rbg_qty: parsed.rbgQty,
      rbg_rate: rbgRate,
      order_cost_eur: orderCostEur,
      _explicitVisitEur: targetVisitEur,
      checkboxes: parsed.checkboxes,
      pricelists: parsed.pricelists,
      selected_services: parsed.selectedServices,
      offer_number: '',
      total_pln: 0,
      internal_cost_pln: 0,
      labor_cost_pln: 0,
      invoice_issued: 'NIE',
      route: strayRouteHint || '',
      km: 0,
      lodging: 'NIE',
      report_url: opts.reportUrl || ''
    }
  })
}

export const upgradeHistoricalVisitsWithPricelists = (visitsArr, pricelistsMap = {}, fallbackItemsStr = '', opts = {}) => {
  const hasPricelists = Object.keys(pricelistsMap || {}).length > 0
  let list = Array.isArray(visitsArr) && visitsArr.length > 0
    ? JSON.parse(JSON.stringify(visitsArr))
    : []

  if (list.length === 0 && fallbackItemsStr) {
    return parseUniversalItemsStrToVisits(fallbackItemsStr, { ...opts, pricelists: pricelistsMap })
  }

  return list.map((v, idx) => {
    v.label = toRomanVisitLabel(v.label, idx)
    if (v.date) v.date = normalizeBillingIsoDate(v.date) || v.date

    const svcs = Array.isArray(v.selected_services) ? v.selected_services : []
    const hasLegacyStub = svcs.some(s =>
      String(s?.id || '').startsWith('mas_chk_HIST_') ||
      String(s?.id || '').startsWith('mas_chk_STUB_') ||
      (s?.plname === 'Dodatkowe' && !s?.lp && KNOWN_PRICELIST_NO_COLON_RE.test(String(s?.name || '')))
    )

    if (hasLegacyStub && hasPricelists) {
      const regionIdx = Number(v.region || opts.region) || 2
      const keptCustom = []
      const rebuiltCheckboxes = []
      const rebuiltPricelists = []
      const rebuiltServices = []

      svcs.forEach(s => {
        const isHistText =
          String(s?.id || '').startsWith('mas_chk_HIST_') ||
          (s?.plname === 'Dodatkowe' && !s?.lp && KNOWN_PRICELIST_NO_COLON_RE.test(String(s?.name || '')))
        const isStub = String(s?.id || '').startsWith('mas_chk_STUB_')

        if (!isHistText && !isStub) {
          keptCustom.push(s)
          return
        }

        const expr = isStub ? `${s.plname}: ${s.lp}${Number(s.qty) > 1 ? ` (x${s.qty})` : ''}` : String(s.name || '')
        const reparsed = parsePricelistBodyDetails(expr, regionIdx, pricelistsMap)

        if (reparsed.selectedServices.length > 0 && reparsed.selectedServices.some(rs => rs.plname !== 'Dodatkowe')) {
          reparsed.pricelists.forEach(pl => {
            if (!rebuiltPricelists.includes(pl)) rebuiltPricelists.push(pl)
          })
          reparsed.checkboxes.forEach(chk => {
            if (!rebuiltCheckboxes.includes(chk)) rebuiltCheckboxes.push(chk)
          })
          reparsed.selectedServices.forEach(rs => {
            const ex = rebuiltServices.find(x => x.id === rs.id)
            if (ex) {
              ex.qty = (Number(ex.qty) || 1) + (Number(rs.qty) || 1)
              ex.price = Math.round((Number(ex.unitPrice) || 0) * ex.qty * 100) / 100
            } else {
              rebuiltServices.push(rs)
            }
          })
          if (reparsed.extraCosts.length > 0 && !v.order_cost_eur) {
            v.order_cost_eur = reparsed.extraCosts.reduce((a, c) => a + c.amount, 0)
          }
          if (reparsed.extraNotes.length > 0 && !v.notes) {
            v.notes = reparsed.extraNotes.join(' | ')
          }
        } else {
          keptCustom.push(s)
        }
      })

      keptCustom.forEach(ks => {
        const pl = ks.plname || 'Dodatkowe'
        if (!rebuiltPricelists.includes(pl)) rebuiltPricelists.push(pl)
        if (ks.id && !rebuiltCheckboxes.includes(ks.id)) rebuiltCheckboxes.push(ks.id)
        rebuiltServices.push({
          ...ks,
          qty: Math.max(1, Number(ks.qty) || 1),
          unitPrice: Number(ks.unitPrice ?? ks.price) || 0
        })
      })

      v.pricelists = rebuiltPricelists
      v.checkboxes = rebuiltCheckboxes
      v.selected_services = rebuiltServices
    } else {
      v.selected_services = svcs.map(s => {
        const qty = Math.max(1, Number(s?.qty) || 1)
        const price = Number(s?.price) || 0
        const unitPrice = s?.unitPrice !== undefined ? (Number(s.unitPrice) || 0) : Math.round((price / qty) * 100) / 100
        return { ...s, qty, unitPrice, price }
      })
    }

    return v
  })
}

export const parseSafeBillingMoney = (val) => {
  if (val === null || val === undefined || val === '') return 0
  if (typeof val === 'number') return isNaN(val) ? 0 : val
  const clean = String(val).replace(/\s/g, '').replace(/[€złPLN]/gi, '').replace(',', '.')
  return parseFloat(clean) || 0
}

// Ujednolicenie pól pojedynczego wiersza bilingowego (obsługa EEP EUR + EKOEN PLN + rekonstrukcja starych items_str)
export const normalizeBillingItem = (b, pricelistsMap = {}) => {
  if (!b) return null
  let sd = b.saved_data
  if (typeof sd === 'string') {
    try { sd = JSON.parse(sd) } catch (_) { sd = null }
  }

  const codeUp = String(b.ticket_id || b.id || '').toUpperCase().trim()
  const isEkoCode = /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/.test(codeUp)
  const eurVal = parseSafeBillingMoney(b.total_eur !== undefined && b.total_eur !== '' ? b.total_eur : sd?.total_eur)
  const plnVal = parseSafeBillingMoney(b.total_pln !== undefined && b.total_pln !== '' ? b.total_pln : sd?.total_pln)
  const intPlnVal = parseSafeBillingMoney(b.internal_cost_pln !== undefined && b.internal_cost_pln !== '' ? b.internal_cost_pln : sd?.internal_cost_pln)
  const labPlnVal = parseSafeBillingMoney(b.labor_cost_pln !== undefined && b.labor_cost_pln !== '' ? b.labor_cost_pln : sd?.labor_cost_pln)
  const ordCostEurVal = parseSafeBillingMoney(b.order_cost_eur !== undefined && b.order_cost_eur !== '' ? b.order_cost_eur : sd?.order_cost_eur)

  const rawMode = String(b.settlement_mode || sd?.settlement_mode || '').toUpperCase()
  const mode = rawMode === 'EKOEN' || (eurVal === 0 && (plnVal > 0 || intPlnVal > 0)) || (!rawMode && isEkoCode)
    ? 'EKOEN'
    : 'EEP'
  const rawItemsStr = String(b.items_str || sd?.items_str || '').trim()

  if (sd && Array.isArray(sd.visits_array) && sd.visits_array.length > 0) {
    sd.visits_array.forEach((v, idx) => {
      v.label = toRomanVisitLabel(v.label, idx)
      if (v.date) v.date = normalizeBillingIsoDate(v.date) || v.date
    })
  } else if (rawItemsStr && rawItemsStr !== '-' && !/^do weryfikacji cennikowej$/i.test(rawItemsStr)) {
    const reconstructed = parseUniversalItemsStrToVisits(rawItemsStr, {
      mode,
      date: sd?.date || b.closed_date || b.date || '',
      tech: sd?.tech || b.technician || b.tech || '',
      client: sd?.client || b.client || 'EKOEN',
      totalEur: parseFloat(sd?.total_eur ?? b.total_eur) || 0,
      totalPln: parseFloat(sd?.total_pln ?? b.total_pln) || 0,
      offerNumber: sd?.offer_number || b.offer_number || '',
      notes: sd?.notes || b.notes || '',
      pricelists: pricelistsMap
    })
    if (reconstructed.length > 0) {
      sd = {
        ...(sd || {}),
        settlement_mode: mode,
        items_str: rawItemsStr,
        visits_array: reconstructed
      }
    }
  }

  const visits = Array.isArray(sd?.visits_array) ? sd.visits_array : []
  const lastVisit = visits.length > 0 ? visits[visits.length - 1] : null
  const resolvedTech = lastVisit?.tech || b.technician || b.tech || sd?.tech || ''
  const resolvedDate = normalizeBillingIsoDate(lastVisit?.date || sd?.date || b.closed_date || b.date) || b.closed_date || ''

  if (sd && typeof sd === 'object') {
    sd.settlement_mode = mode
    sd.total_eur = eurVal.toFixed(2)
    sd.total_pln = plnVal
    sd.internal_cost_pln = intPlnVal
    sd.labor_cost_pln = labPlnVal
    sd.order_cost_eur = ordCostEurVal
  }

  return {
    ...b,
    closed_date: resolvedDate,
    saved_data: sd,
    items_str: rawItemsStr || b.items_str || '',
    settlement_mode: mode,
    status: b.status || b.billing_status || b.billing_state || '',
    technician_id: resolvedTech,
    technician: resolvedTech,
    offer_number: b.offer_number || sd?.offer_number || lastVisit?.offer_number || '',
    total_eur: eurVal.toFixed(2),
    total_pln: plnVal,
    internal_cost_pln: intPlnVal,
    labor_cost_pln: labPlnVal,
    order_cost_eur: ordCostEurVal,
    invoice_issued: b.invoice_issued || sd?.invoice_issued || 'NIE',
    route: b.route || sd?.route || lastVisit?.route || '',
    km: parseSafeBillingMoney(b.km ?? sd?.km),
    lodging: b.lodging || sd?.lodging || 'NIE',
    report_url: b.report_url || sd?.report_url || ''
  }
}

export const useBillingsStore = defineStore('billings', {
  state: () => ({
    billings: [],
    techList: [],
    techMap: {},
    pricelists: {},
    isLoading: false,

    nbpRate: 4.30,
    groupCurrency: {},

    activeTabs: ['ALL'],
    kpiTabs: [],
    searchQueriesMain: [{ id: 'bq_m_' + Date.now(), logic: 'AND', text: '' }]
  }),

  actions: {
    getDefaultTabs() {
      const accent = getStoreAccentColor()
      return [
        { id: 'ALL', name: 'DO ROZLICZENIA', filter: 'ALL', color: accent, icon: ICON_TICKETS, customQueries: [] },
        { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] },
        {
          id: 'SETTLED_ONLY',
          name: 'ROZLICZONE',
          filter: 'SYSTEM',
          color: '#3b82f6',
          icon: ICON_TICKETS,
          customQueries: [
            { id: 'tq_set_1', logic: 'AND', text: 'STATUS_EXACT:SETTLED|CORRECTED|Rozliczone|Poprawione' },
            { id: 'tq_set_2', logic: 'NOT', text: 'STATUS_EXACT:PRE_SETTLED|Wstępn' }
          ]
        }
      ]
    },

    syncAccentColorOnTabs() {
      const allTab = (this.kpiTabs || []).find(t => t.id === 'ALL')
      if (allTab) {
        allTab.color = getStoreAccentColor()
      }
    },

    loadTabsConfiguration() {
      try {
        const localStore = JSON.parse(localStorage.getItem(BILLINGS_UI_KEY) || '{}') || {}
        if (Array.isArray(localStore.techList) && localStore.techList.length > 0) {
          this.techList = localStore.techList
        }
        if (localStore.techMap && typeof localStore.techMap === 'object') {
          this.techMap = localStore.techMap
        }
        if (localStore.nbpRate && Number(localStore.nbpRate) > 0) {
          this.nbpRate = Number(localStore.nbpRate)
        }
        if (localStore.group_currency && typeof localStore.group_currency === 'object') {
          this.groupCurrency = { ...this.groupCurrency, ...localStore.group_currency }
        }
        if (Array.isArray(localStore.active_tabs) && localStore.active_tabs.length > 0) {
          this.activeTabs = localStore.active_tabs
        }

        let savedTabs = localStore.billings_tabs || []
        const defaults = this.getDefaultTabs()

        if (savedTabs.length > 0) {
          savedTabs = savedTabs.map(tab => {
            const defaultEquivalent = defaults.find(d => d.id === tab.id)
            if (defaultEquivalent && ['SYSTEM', 'ALL', 'GROUP'].includes(defaultEquivalent.filter)) {
              tab.filter = defaultEquivalent.filter
              tab.customQueries = defaultEquivalent.customQueries
              if (tab.id === 'ALL') tab.color = defaultEquivalent.color
            }
            return tab
          })

          defaults.forEach(dTab => {
            if (!savedTabs.find(sTab => sTab.id === dTab.id)) {
              savedTabs.push(dTab)
            }
          })
          this.kpiTabs = savedTabs
        } else {
          this.kpiTabs = defaults
        }
      } catch (_) {
        this.kpiTabs = this.getDefaultTabs()
      }
    },

    saveTabsConfiguration(extraUiPatch = {}) {
      try {
        const localStore = JSON.parse(localStorage.getItem(BILLINGS_UI_KEY) || '{}') || {}
        const updated = {
          ...localStore,
          ...extraUiPatch,
          active_tabs: this.activeTabs || ['ALL'],
          group_currency: this.groupCurrency || {},
          billings_tabs: this.kpiTabs,
          techList: this.techList,
          techMap: this.techMap,
          nbpRate: this.nbpRate
        }
        localStorage.setItem(BILLINGS_UI_KEY, JSON.stringify(updated))

        const settingsStore = useSettingsStore()
        settingsStore.syncModuleState('billingsUi', updated, BILLINGS_UI_KEY)
      } catch (_) {}
    },

    setupTechTabs() {
      if (!this.techList || this.techList.length === 0) return

      const toSafeTechId = (tech) =>
        'TECH_' + String(tech || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '_')

      const validTechIds = this.techList.map(toSafeTechId).filter(id => id !== 'TECH_')
      this.kpiTabs = this.kpiTabs.filter(t => !t.id.startsWith('TECH_') || validTechIds.includes(t.id))

      if (!this.kpiTabs.find(t => t.id === 'GROUP_TECHS')) {
        this.kpiTabs.splice(1, 0, { id: 'GROUP_TECHS', name: 'TECHNICY', filter: 'GROUP', color: '#0ea5e9', icon: '', customQueries: [] })
      }

      this.techList.forEach(tech => {
        const cleanName = String(tech || '').trim()
        if (!cleanName) return
        const safeId = toSafeTechId(cleanName)
        const techColor = this.techMap[cleanName] || '#0ea5e9'

        const exists = this.kpiTabs.find(t => t.id === safeId)
        if (!exists) {
          this.kpiTabs.push({
            id: safeId,
            name: cleanName.toUpperCase(),
            filter: 'SYSTEM',
            color: techColor,
            icon: ICON_USER,
            customQueries: [{ id: 'tq_tech_' + safeId, logic: 'AND', text: 'TECH_EXACT:' + cleanName }],
            isHidden: true
          })
        } else {
          exists.color = techColor
          exists.icon = ICON_USER
        }
      })
      this.saveTabsConfiguration()
    },

    async hydrateFromQuickCache() {
      if (this.billings.length > 0) return true
      try {
        let parsed = await idbGetCache(DATA_CACHE_KEY)
        if (!parsed) {
          const legacyRaw = localStorage.getItem(DATA_CACHE_KEY)
          if (legacyRaw) {
            parsed = JSON.parse(legacyRaw)
            try { localStorage.removeItem(DATA_CACHE_KEY) } catch (_) {}
          }
        }
        if (!parsed) return false

        if (parsed.pricelists && Object.keys(parsed.pricelists).length > 0 && Object.keys(this.pricelists).length === 0) {
          this.pricelists = parsed.pricelists
        }
        if (Array.isArray(parsed.billings) && parsed.billings.length > 0 && this.billings.length === 0) {
          this.billings = parsed.billings.map(b => normalizeBillingItem(b, this.pricelists)).filter(Boolean)
        }
        if (Array.isArray(parsed.techList) && parsed.techList.length > 0 && this.techList.length === 0) {
          this.techList = parsed.techList
        }
        if (parsed.techMap && Object.keys(this.techMap).length === 0) {
          this.techMap = parsed.techMap
        }
        if (parsed.nbpRate) this.nbpRate = Number(parsed.nbpRate) || 4.30
        return this.billings.length > 0
      } catch (_) {
        return false
      }
    },

    persistQuickCache() {
      try {
        localStorage.removeItem('CACHE_BILLINGS_DATA_V1')
        localStorage.removeItem(DATA_CACHE_KEY)
      } catch (_) {}
      idbSetCache(DATA_CACHE_KEY, {
        billings: this.billings,
        pricelists: this.pricelists,
        techList: this.techList,
        techMap: this.techMap,
        nbpRate: this.nbpRate
      })
    },

    refreshNbpRateInBackground() {
      fetch('https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json')
        .then(res => res.json())
        .then(nbpData => {
          const mid = Number(nbpData?.rates?.[0]?.mid)
          if (!isNaN(mid) && mid > 0) {
            this.nbpRate = mid
            this.persistQuickCache()
          }
        })
        .catch(() => {})
    },

    async fetchBillingsData(silent = false) {
      if (!silent) this.loadTabsConfiguration()
      const hadCache = await this.hydrateFromQuickCache()
      this.setupTechTabs()
      this.refreshNbpRateInBackground()

      this.isLoading = !hadCache && this.billings.length === 0 && !silent

      if (!isGasAvailable()) {
        this.isLoading = false
        return
      }

      if (activeWrites > 0 || isChannelBusy('billings')) {
        this.isLoading = false
        return
      }
      if (inflightFetch) return inflightFetch

      const fetchStartVer = writeVersion

      inflightFetch = (async () => {
        try {
          const res = await runGasCall('getBillingsDataForFrontend')
          if (res && !res.__mockSkipped && res.success !== false) {
            if (res.pricelists) this.pricelists = res.pricelists

            if (Array.isArray(res.techs) && res.techs.length > 0) {
              this.techList = res.techs
                .filter(t => typeof t === 'string' || String(t?.is_active ?? 'TAK').toUpperCase() !== 'NIE')
                .map(t => (typeof t === 'string' ? t : t?.name))
                .filter(Boolean)
              const nextMap = {}
              res.techs.forEach(t => {
                if (t && typeof t === 'object' && t.name) {
                  nextMap[t.name] = t.color || t.zone_color || '#0ea5e9'
                }
              })
              this.techMap = nextMap
            }

            // Ochrona przed nadpisaniem lokalnego rozliczenia wykonanego w trakcie lotu zapytania
            if (activeWrites === 0 && writeVersion === fetchStartVer) {
              this.billings = (res.tickets || []).map(b => normalizeBillingItem(b, this.pricelists)).filter(Boolean)
            }

            this.setupTechTabs()
            this.persistQuickCache()
          }
        } catch (err) {
          console.error('[useBillingsStore] Błąd pobierania rozliczeń:', err)
        } finally {
          this.isLoading = false
          inflightFetch = null
        }
      })()

      return inflightFetch
    },

    // Optymistyczny zapis lub usunięcie rozliczenia (0 ms UI + kolejka FIFO -> saveUnifiedSettlement)
    saveSettlementToCloud(payload, onSuccess, onFailure) {
      if (!payload) return
      const plain = JSON.parse(JSON.stringify(payload))
      const keyLow = String(plain.ticket_id || plain.raw_id || '').replace(/^#/, '').trim().toLowerCase()
      const prevBillings = [...this.billings]
      writeVersion++

      const nextList = [...this.billings]
      const idx = nextList.findIndex(b =>
        [b.id, b.ticket_id, b.ticket_code]
          .filter(Boolean)
          .some(k => String(k).replace(/^#/, '').trim().toLowerCase() === keyLow)
      )

      if (plain.is_deleted) {
        if (idx > -1) {
          // Jeśli usuwamy rekord z listy bilingowej (billing_state === 'NEW' lub remove_from_list), zdejmujemy go od razu z widoku
          if (plain.remove_from_list || plain.billing_state === 'NEW') {
            nextList.splice(idx, 1)
          } else {
            nextList[idx] = {
              ...nextList[idx],
              billing_state: 'UNSETTLED',
              status: 'Do rozliczenia',
              ticket_status: 'Wykonano',
              total_eur: '0.00',
              total_pln: 0,
              items_str: '',
              saved_data: null
            }
          }
        }
      } else {
        const fallbackDate = plain.date || (idx > -1 ? nextList[idx].closed_date : '') || new Date().toISOString().slice(0, 10)
        const normalizedRecord = normalizeBillingItem({
          id: plain.raw_id || plain.ticket_id,
          ticket_id: plain.ticket_id,
          qp: plain.qp,
          client: plain.client,
          technician: plain.tech,
          closed_date: fallbackDate,
          date: fallbackDate,
          status: plain.status_rozliczenia || plain.ticket_status,
          ticket_status: plain.ticket_status,
          billing_state: plain.billing_state,
          total_eur: plain.total_eur,
          total_pln: plain.total_pln,
          settlement_mode: plain.settlement_mode,
          report_url: plain.report_url || '',
          items_str: plain.items_str,
          saved_data: plain
        })

        if (idx > -1) {
          nextList[idx] = { ...nextList[idx], ...normalizedRecord }
        } else {
          nextList.unshift(normalizedRecord)
        }
      }

      this.billings = nextList
      this.persistQuickCache()

      // Rozgłoszenie do Zgłoszeń oraz Ofert CPQ w 0 ms z pełnym śladem do rollbacku
      let prevTicketFields = null
      const prevOfferTexts = []
      try {
        const ticketsStore = useTicketsStore()
        if (Array.isArray(ticketsStore.tickets)) {
          const tIdx = ticketsStore.tickets.findIndex(tk =>
            [tk.id, tk.ticket_code, tk.ticket_number, tk.ekoen_code]
              .filter(Boolean)
              .some(k => String(k).replace(/^#/, '').trim().toLowerCase() === keyLow)
          )
          if (tIdx > -1) {
            prevTicketFields = {
              id: ticketsStore.tickets[tIdx].id,
              ticket_status: ticketsStore.tickets[tIdx].ticket_status,
              settlement_status: ticketsStore.tickets[tIdx].settlement_status,
              saved_data: ticketsStore.tickets[tIdx].saved_data
            }
            if (plain.is_deleted) {
              ticketsStore.tickets[tIdx].ticket_status = 'Wykonano'
              ticketsStore.tickets[tIdx].settlement_status = ''
              ticketsStore.tickets[tIdx].saved_data = null
            } else {
              ticketsStore.tickets[tIdx].ticket_status = plain.ticket_status
              ticketsStore.tickets[tIdx].saved_data = plain
              const amtStr = plain.settlement_mode === 'EKOEN'
                ? `${Number(plain.total_pln || 0).toFixed(2)} PLN`
                : `${Number(plain.total_eur || 0).toFixed(2)} €`
              ticketsStore.tickets[tIdx].settlement_status = plain.billing_state === 'PRE_SETTLED'
                ? 'Wstępnie rozliczone'
                : `Rozliczone (${amtStr})`
            }
            ticketsStore.persistModuleCache?.(ticketsStore.activeModule, ticketsStore.tickets)
          }
        }

        const offersStore = useOffersStore()
        if (Array.isArray(offersStore.offers) && keyLow) {
          const amtText = plain.settlement_mode === 'EKOEN'
            ? `${Number(plain.total_pln || 0).toFixed(2)} PLN`
            : `${Number(plain.total_eur || 0).toFixed(2)} €`
          offersStore.offers.forEach(o => {
            const toks = String(o.ticket_ids || '').toLowerCase().split(/[,;\s]+/).map(x => x.replace(/^#/, '').trim())
            if (toks.includes(keyLow)) {
              prevOfferTexts.push({ id: o.id, text: o.settlementText })
              o.settlementText = plain.is_deleted
                ? ''
                : `W rozliczeniach (${plain.status_rozliczenia || plain.ticket_status}) • ${amtText}`
            }
          })
        }
      } catch (_) {}

      if (onSuccess) onSuccess()
      if (!isGasAvailable()) return

      activeWrites++
      enqueueSyncTask('billings', () => runGasCall('saveUnifiedSettlement', plain), {
        onRollback: (err) => {
          writeVersion++
          this.billings = prevBillings
          this.persistQuickCache()
          try {
            if (prevTicketFields) {
              const ticketsStore = useTicketsStore()
              const rIdx = ticketsStore.tickets.findIndex(tk => tk.id === prevTicketFields.id)
              if (rIdx > -1) {
                Object.assign(ticketsStore.tickets[rIdx], prevTicketFields)
                ticketsStore.persistModuleCache?.(ticketsStore.activeModule, ticketsStore.tickets)
              }
            }
            if (prevOfferTexts.length > 0) {
              const offersStore = useOffersStore()
              prevOfferTexts.forEach(({ id, text }) => {
                const hit = (offersStore.offers || []).find(o => o.id === id)
                if (hit) hit.settlementText = text
              })
            }
          } catch (_) {}
          if (onFailure) onFailure(err)
        }
      }).finally(() => {
        activeWrites = Math.max(0, activeWrites - 1)
      })
    },

    deleteBilling(id, onRollbackNotify) {
      const target = this.billings.find(b => String(b.id) === String(id) || String(b.ticket_id) === String(id))
      if (!target) return

      this.saveSettlementToCloud(
        {
          ticket_id: target.ticket_id || target.id,
          raw_id: target.id,
          client: target.client || '',
          qp: target.qp || '',
          status_rozliczenia: 'Wykonano',
          ticket_status: 'Wykonano',
          billing_state: 'NEW',
          is_deleted: true,
          remove_from_list: true
        },
        null,
        onRollbackNotify
      )
    }
  }
})