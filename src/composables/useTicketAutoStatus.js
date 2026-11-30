import { computed } from 'vue'
import { useBillingsStore } from '../stores/useBillingsStore'
import { useReportsStore } from '../stores/useReportsStore'

export function useTicketAutoStatus(externalReportsMapRef = null) {
  const billingsStore = useBillingsStore()
  const reportsStore = useReportsStore()

  // Indeks O(1) faktycznych rozliczeń z sys_billings (ignoruje puste rekordy kolejki "Do rozliczenia")
  const billingEvalMap = computed(() => {
    const map = new Map()
    ;(billingsStore.billings || []).forEach(b => {
      let sd = b.saved_data
      if (typeof sd === 'string') {
        try { sd = JSON.parse(sd) } catch (_) { sd = null }
      }

      const rawState = String(b.billing_state || b.status_rozliczenia || '').toUpperCase().trim()
      const visitsArr = Array.isArray(sd?.visits_array) ? sd.visits_array : []
      const eurVal = parseFloat(sd?.total_eur ?? b.total_eur) || 0
      const plnVal = parseFloat(sd?.total_pln ?? b.total_pln) || 0
      const intPlnVal = parseFloat(sd?.internal_cost_pln ?? b.internal_cost_pln) || 0

      const isExplicitBillingState =
        rawState === 'PRE_SETTLED' ||
        rawState === 'SETTLED' ||
        rawState.includes('WSTĘPN') ||
        rawState.includes('WSTEPN') ||
        (rawState.includes('ROZLICZ') && !rawState.includes('NIEROZLICZ') && !rawState.includes('DO ROZLICZ'))

      const hasRealSettlement = isExplicitBillingState || visitsArr.length > 0 || eurVal > 0 || plnVal > 0 || intPlnVal > 0
      if (!hasRealSettlement) return

      const lastVisit = visitsArr.length > 0 ? visitsArr[visitsArr.length - 1] : null
      const revisitRequired =
        Boolean(lastVisit?.status_revisit) ||
        String(sd?.status_revisit || b.status_revisit || '').toUpperCase() === 'TAK'

      const isPrelimState =
        rawState === 'PRE_SETTLED' ||
        rawState.includes('WSTĘPN') ||
        rawState.includes('WSTEPN')

      const isApproved = !isPrelimState && !revisitRequired && (
        rawState === 'SETTLED' ||
        (rawState.includes('ROZLICZ') && !rawState.includes('NIEROZLICZ') && !rawState.includes('DO ROZLICZ')) ||
        (String(b.ticket_status || '').toLowerCase() === 'rozliczone')
      )

      const isHistoricalImport =
        String(b.id || '').includes('HIST_') ||
        visitsArr.some(v => Array.isArray(v.checkboxes) && v.checkboxes.some(c => String(c).includes('HIST_')))

      const settledVisitsCount = visitsArr.length > 0 ? visitsArr.length : 1

      ;[b.id, b.ticket_id, b.ticket_code, sd?.eko_id, sd?.raw_id].forEach(k => {
        const clean = String(k || '').replace(/^#/, '').trim().toLowerCase()
        if (clean) {
          map.set(clean, {
            hasBilling: true,
            settledVisitsCount,
            isApproved,
            revisitRequired,
            isHistoricalImport
          })
        }
      })
    })
    return map
  })

  // Zwraca bazowy status roboczy ustawiany przez technika
  const getOperationalStatus = (t) => {
    const raw = String(t?.work_status || t?.ticket_status || '').trim()
    const low = raw.toLowerCase()
    if (low.includes('części') || low.includes('czesci')) return 'Oczekuje na części'
    if (low.includes('realizacj')) return 'Oczekuje na realizację'
    if (low.includes('wykonano') || low === 'rozliczone' || low.includes('zakończ') || low.includes('zrealizowan')) {
      return 'Wykonano'
    }
    return 'Nowe'
  }

  // Zlicza unikalne pliki PDF raportów oraz unikalne wizyty raportowe (np. Raport + Protokół Pomiarów tego samego dnia = 1 wizyta, 2 pliki)
  const getTicketReportsStats = (t) => {
    const keys = [t?.ticket_code, t?.ticket_number, t?.ekoen_code, t?.axon_ticket_id, t?.linked_ekoen_id, t?.id]
      .filter(Boolean)
      .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

    const seenUrls = new Set()
    const uniqueDates = new Set()
    let undatedCount = 0

    const extMap = externalReportsMapRef?.value || {}
    const storeMap = reportsStore.reportsByTicket || {}

    keys.forEach(k => {
      ;[extMap[k], storeMap[k]].forEach(arr => {
        if (!Array.isArray(arr)) return
        arr.forEach(item => {
          if (item?.pdfUrl && !seenUrls.has(item.pdfUrl)) {
            seenUrls.add(item.pdfUrl)
            const dt = String(item.date || '').slice(0, 10).trim()
            if (dt && dt !== '-') uniqueDates.add(dt)
            else undatedCount++
          }
        })
      })
    })

    const directUrl = t?.report_url || t?.raport_url || ''
    if (directUrl && !seenUrls.has(directUrl)) {
      seenUrls.add(directUrl)
      undatedCount++
    }

    const totalFiles = seenUrls.size
    const reportVisits = totalFiles === 0 ? 0 : Math.max(1, uniqueDates.size + undatedCount)
    return { totalFiles, reportVisits }
  }

  const countDiagnosisVisits = (rawDiag) => {
    const matches = String(rawDiag || '').match(/---\s*WIZYTA\s*\d+/gi)
    return matches ? matches.length : 0
  }

  const getAutoTicketStatusInfo = (t) => {
    if (!t) {
      return { effectiveStatus: 'Nowe', operationalStatus: 'Nowe', isAuto: true, reasons: [] }
    }

    const operationalStatus = getOperationalStatus(t)
    const rawTicketStLow = String(t.ticket_status || '').trim().toLowerCase()
    const axonStLow = String(t.status || '').trim().toLowerCase()

    const isAxonSystemClosed =
      axonStLow.includes('close') ||
      axonStLow.includes('done') ||
      axonStLow.includes('zakończ') ||
      axonStLow.includes('zrealizowan') ||
      axonStLow.includes('zamknięt') ||
      axonStLow.includes('anulowan') ||
      axonStLow.includes('cancel')

    const keys = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
      .filter(Boolean)
      .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

    let billingHit = null
    for (const k of keys) {
      if (billingEvalMap.value.has(k)) {
        billingHit = billingEvalMap.value.get(k)
        break
      }
    }

    const settTextLow = String(t.settlement_status || '').trim().toLowerCase()
    const hasLegacySettlementFlag = Boolean(
      settTextLow && !settTextLow.includes('nierozlicz') && !settTextLow.includes('do rozlicz')
    )

    // Ochrona zaimportowanych rekordów historycznych sprzed wdrożenia generatora PDF
    if ((billingHit?.isHistoricalImport || isAxonSystemClosed) && rawTicketStLow === 'rozliczone') {
      return { effectiveStatus: 'Rozliczone', operationalStatus: 'Wykonano', isAuto: true, reasons: [] }
    }

    const hasAnyBilling = Boolean(billingHit?.hasBilling || hasLegacySettlementFlag)

    if (hasAnyBilling) {
      const { totalFiles, reportVisits } = getTicketReportsStats(t)
      const diagVisits = countDiagnosisVisits(t.raw_diagnoza)
      const settledVisits = billingHit ? billingHit.settledVisitsCount : 1
      const requiredVisits = Math.max(1, reportVisits, settledVisits, diagVisits)

      const isWorkDone = operationalStatus === 'Wykonano' && !(rawTicketStLow.includes('wstępnie') || rawTicketStLow.includes('wstepnie'))
      const hasAllReports = totalFiles >= requiredVisits
      const isBillingApproved = billingHit ? billingHit.isApproved : !settTextLow.includes('wstępnie')
      const hasAllSettlements = isBillingApproved && settledVisits >= requiredVisits

      if (isWorkDone && hasAllReports && hasAllSettlements) {
        return {
          effectiveStatus: 'Rozliczone',
          operationalStatus: 'Wykonano',
          isAuto: true,
          reasons: []
        }
      }

      const reasons = []
      if (!isWorkDone) reasons.push(`Status roboczy: ${operationalStatus} (wymagane: Wykonano)`)
      if (!hasAllReports) reasons.push(`Raporty PDF z wizyt: ${totalFiles}/${requiredVisits}`)
      if (settledVisits < requiredVisits) reasons.push(`Rozliczone wizyty: ${settledVisits}/${requiredVisits}`)
      else if (billingHit?.revisitRequired) reasons.push('Zaznaczona ponowna wizyta')
      else if (!isBillingApproved) reasons.push('Oczekuje na weryfikację rozliczenia')

      return {
        effectiveStatus: 'Wstępnie rozliczone',
        operationalStatus,
        isAuto: true,
        reasons
      }
    }

    if (rawTicketStLow.includes('wstępnie') || rawTicketStLow.includes('wstepnie')) {
      return {
        effectiveStatus: 'Wstępnie rozliczone',
        operationalStatus,
        isAuto: true,
        reasons: ['Oczekuje na komplet dokumentów']
      }
    }

    return {
      effectiveStatus: operationalStatus,
      operationalStatus,
      isAuto: operationalStatus === 'Nowe',
      reasons: []
    }
  }

  return {
    getOperationalStatus,
    getAutoTicketStatusInfo
  }
}