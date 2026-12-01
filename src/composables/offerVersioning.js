export const TRACKED_HEADER_FIELDS = [
    { key: 'offer_number', label: 'Numer oferty' },
    { key: 'offer_date', label: 'Data oferty' },
    { key: 'valid_until', label: 'Termin ważności' },
    { key: 'client_name', label: 'Klient' },
    { key: 'client_nip', label: 'NIP klienta' },
    { key: 'client_address', label: 'Adres klienta' },
    { key: 'client_contact', label: 'Kontakt klienta' },
    { key: 'station_qp', label: 'Stacje QP' },
    { key: 'station_location', label: 'Lokalizacja stacji' },
    { key: 'ticket_ids', label: 'Powiązane zgłoszenia' },
    { key: 'eep_order', label: 'Zlecenie EEP / AC' },
    { key: 'project_name', label: 'Nazwa projektu / zadania' },
    { key: 'description', label: 'Zakres prac / Opis' },
    { key: 'total_netto', label: 'Kwota łączna netto', isMoney: true }
  ]
  
  const SNAPSHOT_SCALAR_LABELS = {
    executionTerm: 'Termin realizacji',
    paymentTerms: 'Warunki płatności',
    flatRateTerms: 'Klauzula ryczałtu',
    extraNotes: 'Uwagi na PDF',
    isCollectiveInvoice: 'Faktura zbiorcza',
    warranty: 'Gwarancja',
    discount: 'Rabat',
    discountPct: 'Rabat (%)',
    transportCost: 'Koszt dojazdu / logistyki'
  }
  
  const ITEM_ARRAY_KEYS = ['items', 'rows', 'positions', 'services', 'parts']
  
  const IGNORED_SNAPSHOT_KEYS = new Set([
    'updated_at',
    'created_at',
    'versions',
    '_revisions',
    'stations',
    'offerNumber',
    'offerDate',
    'validUntil',
    'author',
    'clientName',
    'clientNip',
    'clientAddress',
    'clientContact',
    'projectName',
    'eepOrder',
    'offerDescription',
    'internalNotes',
    'totalNetto',
    ...ITEM_ARRAY_KEYS
  ])
  
  export const parseOfferSnapshotSafe = (raw) => {
    if (!raw) return null
    if (typeof raw === 'object') return JSON.parse(JSON.stringify(raw))
    if (typeof raw === 'string') {
      const trimmed = raw.trim()
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try { return JSON.parse(trimmed) } catch (_) { return null }
      }
    }
    return null
  }
  
  export const formatMoneyPln = (val) => {
    const num = Number(val) || 0
    return num.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'
  }
  
  export const normalizeOfferDateIso = (raw) => {
    if (!raw || raw === '-') return ''
    const str = String(raw).trim()
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str
    const plMatch = str.match(/^(\d{2})\.(\d{2})\.(\d{4})$/)
    if (plMatch) return `${plMatch[3]}-${plMatch[2]}-${plMatch[1]}`
  
    const d = new Date(str)
    if (!isNaN(d.getTime())) {
      try {
        const parts = new Intl.DateTimeFormat('pl-PL', {
          timeZone: 'Europe/Warsaw',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit'
        }).formatToParts(d)
        const y = parts.find(p => p.type === 'year')?.value
        const m = parts.find(p => p.type === 'month')?.value
        const day = parts.find(p => p.type === 'day')?.value
        if (y && m && day) return `${y}-${m}-${day}`
      } catch (_) {}
      const pad = n => String(n).padStart(2, '0')
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    }
    return str.slice(0, 10)
  }
  
  export const formatOfferDatePl = (raw) => {
    const iso = normalizeOfferDateIso(raw)
    if (!iso) return ''
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    return m ? `${m[3]}.${m[2]}.${m[1]}` : iso
  }
  
  const normalizeComparableStr = (val) =>
    String(val === null || val === undefined ? '' : val)
      .replace(/\r\n/g, '\n')
      .trim()
  
  const formatDisplayValue = (val, isMoney = false) => {
    if (isMoney) return formatMoneyPln(val)
    const clean = normalizeComparableStr(val)
    return clean !== '' && clean !== '-' ? clean : 'Brak (puste)'
  }
  
  // Wyciąga czysty, lekki obiekt stanu oferty do zapisania jako historyczna wersja
  export const extractCleanOfferState = (offer) => {
    if (!offer) return {}
    const snap = parseOfferSnapshotSafe(offer.snapshot || offer.snapshot_json)
    return {
      id: offer.id || '',
      offer_number: offer.offer_number || '-',
      seq_num: offer.seq_num || 0,
      offer_date: normalizeOfferDateIso(offer.offer_date),
      valid_until: offer.valid_until || '',
      status_offer: offer.status_offer || '',
      client_id: offer.client_id || '',
      client_name: offer.client_name || '',
      client_nip: offer.client_nip || '',
      client_address: offer.client_address || '',
      client_contact: offer.client_contact || '',
      station_qp: offer.station_qp || '',
      station_location: offer.station_location || '',
      ticket_ids: offer.ticket_ids || '',
      ticket_module: offer.ticket_module || 'axon',
      eep_order: offer.eep_order || '',
      project_name: offer.project_name || '',
      description: offer.description || '',
      internal_notes: offer.internal_notes || '',
      total_netto: Number(offer.total_netto) || 0,
      pdf_url: offer.pdf_url || '',
      folder_id: offer.folder_id || '',
      author: offer.author || offer.requested_by || '',
      updated_at: offer.updated_at || offer.created_at || '',
      snapshot: snap
    }
  }
  
  // Sprawdza czy obiekt był już rzeczywistą ofertą / wyceną (a nie pustą, niewycenioną prośbą z biletu 0 zł)
  export const isAlreadyInitializedOffer = (offer) => {
    if (!offer) return false
    const hasNumber = Boolean(offer.offer_number && offer.offer_number !== '-')
    const hasSnapshot = Boolean(parseOfferSnapshotSafe(offer.snapshot || offer.snapshot_json))
    const hasPositiveAmount = (Number(offer.total_netto) || 0) > 0
    return hasNumber || hasSnapshot || hasPositiveAmount
  }
  
  const getLineItemSignature = (item, idx) => {
    if (!item || typeof item !== 'object') return `idx_${idx}`
    if (item.uid || item.id) return `id:${String(item.uid || item.id)}`
    const code = normalizeComparableStr(item.code || item.sku).toLowerCase()
    const name = normalizeComparableStr(item.name || item.nazwa || item.title).toLowerCase()
    if (code || name) return `cn:${code}|${name}`
    return `idx_${idx}`
  }
  
  const readItemField = (item, candidates, fallback = '') => {
    if (!item || typeof item !== 'object') return fallback
    for (const k of candidates) {
      if (item[k] !== undefined && item[k] !== null && item[k] !== '') return item[k]
    }
    return fallback
  }
  
  const computeItemNetto = (item) => {
    const explicit = readItemField(item, ['totalPln', 'total_netto', 'netto', 'total', 'wartosc_netto', 'amount'], null)
    if (explicit !== null) return Number(explicit) || 0
    const qty = Number(readItemField(item, ['qty', 'quantity', 'ilosc', 'count'], 1)) || 0
    const price = Number(readItemField(item, ['unitPln', 'unit_price_pln', 'unit_price', 'unitPrice', 'price', 'cena'], 0)) || 0
    const disc = Number(readItemField(item, ['discount', 'discount_pct', 'discountPct', 'rabat'], 0)) || 0
    return Math.round(qty * price * (1 - disc / 100) * 100) / 100
  }
  
  // Głębokie porównanie dwóch wersji oferty (zwraca dokładną mapę pod zielone podświetlenia i tooltipy hover)
  export const computeOfferVersionDiff = (currentOffer, previousOffer) => {
    const emptyResult = {
      hasDiff: false,
      comparedVersionNo: null,
      changedCount: 0,
      changedLabels: [],
      fields: {},
      snapshotFields: {},
      stations: { byIndex: {}, removed: [], changed: false },
      items: { byArrayKey: {}, anyChanged: false }
    }
  
    if (!currentOffer || !previousOffer) return emptyResult
  
    const cur = currentOffer.data ? currentOffer.data : currentOffer
    const prev = previousOffer.data ? previousOffer.data : previousOffer
    const prevVerLabel = previousOffer.version_no ? `v${previousOffer.version_no}` : 'poprz.'
  
    const fields = {}
    const snapshotFields = {}
    const changedLabelsSet = new Set()
    let changedCount = 0
  
    const makeTooltip = (beforeStr) => `Poprzednia wersja (${prevVerLabel}): ${beforeStr}`
  
    // 1. Porównanie pól nagłówkowych oferty
    TRACKED_HEADER_FIELDS.forEach(({ key, label, isMoney }) => {
      if (isMoney) {
        const curNum = Math.round((Number(cur[key]) || 0) * 100) / 100
        const prevNum = Math.round((Number(prev[key]) || 0) * 100) / 100
        if (curNum !== prevNum) {
          const beforeFmt = formatMoneyPln(prevNum)
          const afterFmt = formatMoneyPln(curNum)
          fields[key] = {
            changed: true,
            label,
            before: beforeFmt,
            after: afterFmt,
            delta: Math.round((curNum - prevNum) * 100) / 100,
            tooltip: makeTooltip(beforeFmt)
          }
          changedLabelsSet.add(label)
          changedCount++
        }
        return
      }
  
      const curStr = key === 'offer_date' ? normalizeOfferDateIso(cur[key]) : normalizeComparableStr(cur[key])
      const prevStr = key === 'offer_date' ? normalizeOfferDateIso(prev[key]) : normalizeComparableStr(prev[key])
        if (curStr !== prevStr) {
      const beforeFmt = key === 'offer_date' ? (formatOfferDatePl(prevStr) || 'Brak (puste)') : formatDisplayValue(prevStr, false)
      const afterFmt = key === 'offer_date' ? (formatOfferDatePl(curStr) || 'Brak (puste)') : formatDisplayValue(curStr, false)
        fields[key] = {
          changed: true,
          label,
          before: beforeFmt,
          after: afterFmt,
          tooltip: makeTooltip(beforeFmt)
        }
        changedLabelsSet.add(label)
        changedCount++
      }
    })
  
    const curSnap = parseOfferSnapshotSafe(cur.snapshot || cur.snapshot_json) || {}
    const prevSnap = parseOfferSnapshotSafe(prev.snapshot || prev.snapshot_json) || {}
  
    // 2. Porównanie pól skalarnych wewnątrz snapshotu kreatora
    const allSnapKeys = new Set([...Object.keys(curSnap), ...Object.keys(prevSnap)])
    allSnapKeys.forEach(sKey => {
      if (IGNORED_SNAPSHOT_KEYS.has(sKey)) return
      const cVal = curSnap[sKey]
      const pVal = prevSnap[sKey]
      if (Array.isArray(cVal) || Array.isArray(pVal)) return
      if ((cVal && typeof cVal === 'object') || (pVal && typeof pVal === 'object')) return
  
      const cNorm = normalizeComparableStr(cVal)
      const pNorm = normalizeComparableStr(pVal)
      if (cNorm !== pNorm) {
        const label = SNAPSHOT_SCALAR_LABELS[sKey] || sKey
        const beforeFmt = formatDisplayValue(pNorm, false)
        const afterFmt = formatDisplayValue(cNorm, false)
        snapshotFields[sKey] = {
          changed: true,
          label,
          before: beforeFmt,
          after: afterFmt,
          tooltip: makeTooltip(beforeFmt)
        }
        changedLabelsSet.add(label)
        changedCount++
      }
    })
  
    // 3. Porównanie tablicy stacji w snapshot.stations
    const stationsDiff = { byIndex: {}, removed: [], changed: false }
    const curStations = Array.isArray(curSnap.stations) ? curSnap.stations : []
    const prevStations = Array.isArray(prevSnap.stations) ? prevSnap.stations : []
  
    if (curStations.length > 0 || prevStations.length > 0) {
      const usedPrevStIdx = new Set()
      curStations.forEach((st, idx) => {
        const curQp = normalizeComparableStr(st?.qp).toUpperCase()
        let matchIdx = prevStations.findIndex((ps, pIdx) =>
          !usedPrevStIdx.has(pIdx) && curQp && normalizeComparableStr(ps?.qp).toUpperCase() === curQp
        )
        if (matchIdx === -1 && idx < prevStations.length && !usedPrevStIdx.has(idx)) {
          matchIdx = idx
        }
  
        if (matchIdx === -1) {
          stationsDiff.byIndex[idx] = {
            status: 'ADDED',
            tooltip: `Nowa stacja dodana w tej wersji (brak w ${prevVerLabel})`,
            fields: {
              qp: { changed: true, before: 'Brak', after: st?.qp || '-', tooltip: `Dodano nową stację (brak w ${prevVerLabel})` },
              location: { changed: true, before: 'Brak', after: st?.location || '-', tooltip: `Dodano nową stację (brak w ${prevVerLabel})` },
              model: { changed: true, before: 'Brak', after: st?.model || '-', tooltip: `Dodano nową stację (brak w ${prevVerLabel})` }
            }
          }
          stationsDiff.changed = true
        } else {
          usedPrevStIdx.add(matchIdx)
          const pSt = prevStations[matchIdx] || {}
          const rowFields = {}
          ;['qp', 'location', 'model'].forEach(f => {
            const cv = normalizeComparableStr(st?.[f])
            const pv = normalizeComparableStr(pSt?.[f])
            if (cv !== pv) {
              rowFields[f] = {
                changed: true,
                before: formatDisplayValue(pv),
                after: formatDisplayValue(cv),
                tooltip: makeTooltip(formatDisplayValue(pv))
              }
            }
          })
          if (Object.keys(rowFields).length > 0) {
            stationsDiff.byIndex[idx] = { status: 'MODIFIED', fields: rowFields }
            stationsDiff.changed = true
          }
        }
      })
  
      prevStations.forEach((ps, pIdx) => {
        if (!usedPrevStIdx.has(pIdx)) {
          stationsDiff.removed.push(ps)
          stationsDiff.changed = true
        }
      })
  
      if (stationsDiff.changed) {
        changedLabelsSet.add('Lista stacji QP')
        changedCount++
      }
    }
  
    // 4. Porównanie pozycji kosztorysowych (usługi / części / wiersze wyceny)
    const itemsByArrayKey = {}
    let anyItemsChanged = false
  
    const candidateArrayKeys = new Set([
      ...ITEM_ARRAY_KEYS,
      ...Object.keys(curSnap).filter(k => k !== 'stations' && Array.isArray(curSnap[k])),
      ...Object.keys(prevSnap).filter(k => k !== 'stations' && Array.isArray(prevSnap[k]))
    ])
  
    candidateArrayKeys.forEach(arrKey => {
      const curArr = Array.isArray(curSnap[arrKey]) ? curSnap[arrKey] : []
      const prevArr = Array.isArray(prevSnap[arrKey]) ? prevSnap[arrKey] : []
      if (curArr.length === 0 && prevArr.length === 0) return
  
      const byIndex = {}
      const removed = []
      const usedPrevIndices = new Set()
      let arrModifiedCount = 0
  
      curArr.forEach((cItem, cIdx) => {
        const cSig = getLineItemSignature(cItem, cIdx)
        let pIdx = prevArr.findIndex((pIt, idx) => !usedPrevIndices.has(idx) && getLineItemSignature(pIt, idx) === cSig)
        if (pIdx === -1 && cIdx < prevArr.length && !usedPrevIndices.has(cIdx)) {
          const candName = normalizeComparableStr(readItemField(prevArr[cIdx], ['name', 'nazwa', 'title']))
          const curName = normalizeComparableStr(readItemField(cItem, ['name', 'nazwa', 'title']))
          if (candName && curName && candName.toLowerCase() === curName.toLowerCase()) {
            pIdx = cIdx
          }
        }
  
        if (pIdx === -1) {
          const addedTip = `Pozycja dodana w tej wersji (nie występowała w ${prevVerLabel})`
          byIndex[cIdx] = {
            status: 'ADDED',
            tooltip: addedTip,
            fields: {
              code: { changed: true, before: 'Brak', tooltip: addedTip },
              name: { changed: true, before: 'Brak', tooltip: addedTip },
              qty: { changed: true, before: '0', tooltip: addedTip },
              unit_price: { changed: true, before: '0,00 zł', tooltip: addedTip },
              discount: { changed: true, before: '0%', tooltip: addedTip },
              netto: { changed: true, before: '0,00 zł', tooltip: addedTip }
            }
          }
          arrModifiedCount++
          return
        }
  
        usedPrevIndices.add(pIdx)
        const pItem = prevArr[pIdx]
        const itemFields = {}
  
        const cCode = normalizeComparableStr(readItemField(cItem, ['code', 'sku']))
        const pCode = normalizeComparableStr(readItemField(pItem, ['code', 'sku']))
        if (cCode !== pCode) {
          const bf = formatDisplayValue(pCode)
          itemFields.code = { changed: true, before: bf, after: formatDisplayValue(cCode), tooltip: makeTooltip(bf) }
        }
  
        const cName = normalizeComparableStr(readItemField(cItem, ['name', 'nazwa', 'title', 'description']))
        const pName = normalizeComparableStr(readItemField(pItem, ['name', 'nazwa', 'title', 'description']))
        if (cName !== pName) {
          const bf = formatDisplayValue(pName)
          itemFields.name = { changed: true, before: bf, after: formatDisplayValue(cName), tooltip: makeTooltip(bf) }
        }
  
        const cQty = Number(readItemField(cItem, ['qty', 'quantity', 'ilosc', 'count'], 1)) || 0
        const pQty = Number(readItemField(pItem, ['qty', 'quantity', 'ilosc', 'count'], 1)) || 0
        if (cQty !== pQty) {
          const bf = `${pQty} ${readItemField(pItem, ['unit', 'jm'], 'szt.')}`
          itemFields.qty = { changed: true, before: bf, after: `${cQty}`, tooltip: makeTooltip(bf) }
        }
  
        const cPrice = Math.round((Number(readItemField(cItem, ['unitPln', 'unit_price_pln', 'unit_price', 'unitPrice', 'price', 'cena'], 0)) || 0) * 100) / 100
        const pPrice = Math.round((Number(readItemField(pItem, ['unitPln', 'unit_price_pln', 'unit_price', 'unitPrice', 'price', 'cena'], 0)) || 0) * 100) / 100
        if (cPrice !== pPrice) {
          const bf = formatMoneyPln(pPrice)
          itemFields.unit_price = { changed: true, before: bf, after: formatMoneyPln(cPrice), tooltip: makeTooltip(bf) }
        }
  
        const cDisc = Number(readItemField(cItem, ['discount', 'discount_pct', 'discountPct', 'rabat'], 0)) || 0
        const pDisc = Number(readItemField(pItem, ['discount', 'discount_pct', 'discountPct', 'rabat'], 0)) || 0
        if (cDisc !== pDisc) {
          const bf = `${pDisc}%`
          itemFields.discount = { changed: true, before: bf, after: `${cDisc}%`, tooltip: makeTooltip(bf) }
        }
  
        const cNetto = computeItemNetto(cItem)
        const pNetto = computeItemNetto(pItem)
        if (cNetto !== pNetto) {
          const bf = formatMoneyPln(pNetto)
          itemFields.netto = { changed: true, before: bf, after: formatMoneyPln(cNetto), tooltip: makeTooltip(bf) }
        }
  
        if (Object.keys(itemFields).length > 0) {
          byIndex[cIdx] = {
            status: 'MODIFIED',
            tooltip: `Zmodyfikowano pozycję względem ${prevVerLabel}`,
            fields: itemFields
          }
          arrModifiedCount++
        }
      })
  
      prevArr.forEach((pIt, idx) => {
        if (!usedPrevIndices.has(idx)) {
          removed.push({
            name: readItemField(pIt, ['name', 'nazwa', 'title'], 'Pozycja'),
            code: readItemField(pIt, ['code', 'sku'], ''),
            qty: Number(readItemField(pIt, ['qty', 'quantity', 'ilosc', 'count'], 1)) || 1,
            netto: formatMoneyPln(computeItemNetto(pIt))
          })
          arrModifiedCount++
        }
      })
  
      if (arrModifiedCount > 0) {
        anyItemsChanged = true
        itemsByArrayKey[arrKey] = { byIndex, removed, changedCount: arrModifiedCount }
      }
    })
  
    if (anyItemsChanged) {
      changedLabelsSet.add('Pozycje kosztorysu')
      changedCount++
    }
  
    return {
      hasDiff: changedCount > 0,
      comparedVersionNo: previousOffer.version_no || 1,
      changedCount,
      changedLabels: Array.from(changedLabelsSet),
      fields,
      snapshotFields,
      stations: stationsDiff,
      items: {
        byArrayKey: itemsByArrayKey,
        anyChanged: anyItemsChanged
      }
    }
  }
  
  // Tworzy rekord archiwalnej wersji ze stanu oferty tuż sprzed jej edycji
  export const buildArchivedVersionRecord = (prevOffer, versionNo, editAuthor, nextOfferForSummary = null) => {
    const cleanData = extractCleanOfferState(prevOffer)
    let changedSummary = ''
  
    if (nextOfferForSummary) {
      const diff = computeOfferVersionDiff(
        { data: extractCleanOfferState(nextOfferForSummary) },
        { version_no: versionNo, data: cleanData }
      )
      changedSummary = diff.changedLabels.slice(0, 4).join(', ')
    }
  
    return {
      version_id: `over_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      offer_id: String(prevOffer.id || ''),
      offer_number: String(prevOffer.offer_number || '-'),
      version_no: versionNo,
      saved_at: prevOffer.updated_at || prevOffer.created_at || new Date().toISOString(),
      author: String(prevOffer.author || editAuthor || 'Biuro EKOEN'),
      total_netto: Number(prevOffer.total_netto) || 0,
      pdf_url: String(prevOffer.pdf_url || ''),
      changed_summary: changedSummary,
      data: cleanData,
      snapshot_payload_json: JSON.stringify(cleanData)
    }
  }
  
  // Buduje pełny łańcuch wersji dla oferty: [Aktualna (vN), v(N-1), ..., v1] wraz z wyliczonym diffem każdego kroku
  export const buildOfferVersionChain = (offer) => {
    if (!offer) return []
    const rawHistory = Array.isArray(offer.versions) ? offer.versions : []
  
    const sortedAsc = [...rawHistory]
      .map(v => {
        const parsedData = v.data || parseOfferSnapshotSafe(v.snapshot_payload_json) || {}
        return {
          ...v,
          version_no: Number(v.version_no) || 1,
          data: parsedData
        }
      })
      .sort((a, b) => a.version_no - b.version_no)
  
    const currentVersionNo = sortedAsc.length > 0
      ? Math.max(...sortedAsc.map(x => x.version_no)) + 1
      : 1
  
    const currentNode = {
      version_id: `CURRENT_${offer.id}`,
      offer_id: offer.id,
      offer_number: offer.offer_number || '-',
      version_no: currentVersionNo,
      is_current: true,
      saved_at: offer.updated_at || offer.created_at || '',
      author: offer.author || offer.requested_by || '',
      total_netto: Number(offer.total_netto) || 0,
      pdf_url: offer.pdf_url || '',
      data: extractCleanOfferState(offer)
    }
  
    const allAsc = [...sortedAsc, currentNode]
    const enrichedAsc = allAsc.map((node, idx) => {
      const prevNode = idx > 0 ? allAsc[idx - 1] : null
      const diff = prevNode ? computeOfferVersionDiff(node, prevNode) : null
      return {
        ...node,
        previousVersionNo: prevNode ? prevNode.version_no : null,
        diff
      }
    })
  
    // Zwracamy od najnowszej (Aktualnej) na górze do najstarszej (v1) na dole
    return enrichedAsc.reverse()
  }