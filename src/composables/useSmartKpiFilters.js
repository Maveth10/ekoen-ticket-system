import { computed } from 'vue'

export function useSmartKpiFilters(store, checkSearchFunction) {
  const evaluateQueries = (item, queries) => {
    const validSearch = (queries || []).filter(q => String(q?.text || '').trim() !== '')
    if (validSearch.length === 0) return true

    let match = checkSearchFunction(item, validSearch[0].text)
    if (validSearch[0].logic === 'NOT') match = !match

    for (let i = 1; i < validSearch.length; i++) {
      const cMet = checkSearchFunction(item, validSearch[i].text)
      if (validSearch[i].logic === 'AND') match = match && cMet
      else if (validSearch[i].logic === 'OR') match = match || cMet
      else if (validSearch[i].logic === 'NOT') match = match && !cMet
    }
    return match
  }

  const evaluateTab = (item, tab) => {
    if (!tab) return true
    if (typeof tab.predicate === 'function') return Boolean(tab.predicate(item))
    if (Array.isArray(tab.customQueries) && tab.customQueries.length > 0) {
      return evaluateQueries(item, tab.customQueries)
    }
    return true
  }

  const classifyTabRole = (tab) => {
    const tid = String(tab?.id || '')
    let isTechTab = tid.startsWith('TECH_') || tid === 'MY_TICKETS'
    let isStatusTab =
      tid.includes('WAIT_') ||
      ['DONE', 'MY_WAIT_PARTS', 'MY_WAIT_EXEC', 'MY_DONE', 'NEW', 'MY_NEW'].includes(tid)

    if (!isTechTab && !isStatusTab) {
      const qTexts = (tab?.customQueries || []).map(q => String(q?.text || '').toUpperCase())
      if (qTexts.some(text => text.includes('TECH_EXACT:'))) isTechTab = true
      if (qTexts.some(text => text.includes('STATUS_EXACT:') || text.includes('OCZEKUJE NA'))) isStatusTab = true
    }

    return { isTechTab, isStatusTab }
  }

  const isDuplicateMatch = (item) => {
    if (!Array.isArray(store.duplicateIds) || store.duplicateIds.length === 0) return false
    const rawQp = String(item?.qp_id || item?.station_id || item?.public_id || '').trim()
    const shortQp = rawQp.includes('-') ? rawQp.split('-').slice(0, 2).join('-') : rawQp
    const candidates = [rawQp, shortQp, item?.qp_id_full, item?.id].filter(Boolean)
    return candidates.some(c => store.duplicateIds.includes(c))
  }

  const getGroupedActiveTabs = (activeTabIds) => {
    const techTabs = []
    const statusTabs = []
    const otherTabs = []

    const activeTabObjs = (activeTabIds || [])
      .filter(id => id !== 'ALL' && id !== 'DUPLICATES')
      .map(id => (store.kpiTabs || []).find(c => c.id === id))
      .filter(Boolean)

    activeTabObjs.forEach(tab => {
      const { isTechTab, isStatusTab } = classifyTabRole(tab)
      if (isTechTab) techTabs.push(tab)
      else if (isStatusTab) statusTabs.push(tab)
      else otherTabs.push(tab)
    })

    return { techTabs, statusTabs, otherTabs }
  }

  const applyKpiFilters = (baseList, groupedTabs, checkDuplicates = false, activeTabIds = []) => {
    const { techTabs, statusTabs, otherTabs } = groupedTabs
    const needDupCheck = checkDuplicates && activeTabIds.includes('DUPLICATES')

    return baseList.filter(item => {
      if (needDupCheck && !isDuplicateMatch(item)) return false

      const passTech = techTabs.length === 0 || techTabs.some(tab => evaluateTab(item, tab))
      const passStatus = statusTabs.length === 0 || statusTabs.some(tab => evaluateTab(item, tab))
      const passOther = otherTabs.length === 0 || otherTabs.every(tab => evaluateTab(item, tab))

      return passTech && passStatus && passOther
    })
  }

  const filteredBaseList = computed(() => {
    let base = store.getBaseList ? (store.getBaseList() || []) : []
    const activeTabIds = store.activeTabs || ['ALL']

    if (!activeTabIds.includes('ALL')) {
      const grouped = getGroupedActiveTabs(activeTabIds)
      base = applyKpiFilters(base, grouped, true, activeTabIds)
    } else if (activeTabIds.includes('DUPLICATES')) {
      base = base.filter(isDuplicateMatch)
    }

    const mainQueries = store.searchQueriesMain || []
    if (mainQueries.some(q => String(q?.text || '').trim() !== '')) {
      base = base.filter(item => evaluateQueries(item, mainQueries))
    }
    return base
  })

  const tabCounts = computed(() => {
    const counts = {}
    if (!Array.isArray(store.kpiTabs)) return counts

    let searchFilteredBase = store.getBaseList ? (store.getBaseList() || []) : []
    const mainQueries = store.searchQueriesMain || []
    if (mainQueries.some(q => String(q?.text || '').trim() !== '')) {
      searchFilteredBase = searchFilteredBase.filter(item => evaluateQueries(item, mainQueries))
    }

    const activeTabIds = store.activeTabs || ['ALL']
    const currentGroupedActive = getGroupedActiveTabs(activeTabIds)
    const isDuplicatesActive = activeTabIds.includes('DUPLICATES')

    store.kpiTabs.forEach(tab => {
      if (tab.isHidden) return

      if (tab.filter === 'ALL') {
        counts[tab.id] = searchFilteredBase.length
      } else if (tab.id === 'DUPLICATES') {
        counts[tab.id] = searchFilteredBase.filter(isDuplicateMatch).length
      } else if (tab.customQueries || typeof tab.predicate === 'function') {
        const { isTechTab, isStatusTab } = classifyTabRole(tab)
        const nextOther = (!isTechTab && !isStatusTab)
          ? (currentGroupedActive.otherTabs.some(t => t.id === tab.id)
              ? currentGroupedActive.otherTabs
              : [...currentGroupedActive.otherTabs, tab])
          : currentGroupedActive.otherTabs

        const simulatedGroup = {
          techTabs: isTechTab ? [tab] : currentGroupedActive.techTabs,
          statusTabs: isStatusTab ? [tab] : currentGroupedActive.statusTabs,
          otherTabs: nextOther
        }

        counts[tab.id] = applyKpiFilters(searchFilteredBase, simulatedGroup, isDuplicatesActive, activeTabIds).length
      } else {
        counts[tab.id] = 0
      }
    })

    return counts
  })

  return { filteredBaseList, tabCounts, evaluateQueries }
}