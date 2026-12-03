// Globalny silnik zamieniający systemowe <select> na nowoczesną pływającą kartę (w stylu UniversalSearch)

let enhancerBound = false
let activeSelectEl = null
let popoverEl = null
let focusedIdx = -1

const DANGER_OPTION_RE = /^(wyklucz|usuń|usun|anulowane|anuluj|negatywny|nie\s*[—-]\s*niesprawna)$/i

const isTouchDevice = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)')?.matches && window.innerWidth < 768)

export function closeCustomSelectPopover() {
  if (activeSelectEl) {
    activeSelectEl.removeAttribute('data-ekoen-open')
    activeSelectEl = null
  }
  if (popoverEl && popoverEl.parentNode) {
    popoverEl.parentNode.removeChild(popoverEl)
  }
  popoverEl = null
  focusedIdx = -1
}

const positionPopover = () => {
  if (!activeSelectEl || !popoverEl) return
  if (!document.body.contains(activeSelectEl)) {
    closeCustomSelectPopover()
    return
  }

  const rect = activeSelectEl.getBoundingClientRect()
  if (rect.width === 0 && rect.height === 0) {
    closeCustomSelectPopover()
    return
  }

  const vw = window.innerWidth
  const vh = window.innerHeight
  const minW = Math.max(Math.round(rect.width), 118)
  const maxW = Math.min(420, vw - 16)
  popoverEl.style.minWidth = `${Math.min(minW, maxW)}px`
  popoverEl.style.maxWidth = `${maxW}px`

  const popRect = popoverEl.getBoundingClientRect()
  let left = rect.left
  if (left + popRect.width > vw - 8) {
    left = Math.max(8, vw - popRect.width - 8)
  }

  let top = rect.bottom + 6
  if (top + popRect.height > vh - 10 && rect.top > vh - rect.bottom) {
    top = Math.max(8, rect.top - popRect.height - 6)
  }

  popoverEl.style.left = `${Math.round(left)}px`
  popoverEl.style.top = `${Math.round(top)}px`
}

const commitSelection = (selectEl, optionIndex) => {
  const opt = selectEl.options[optionIndex]
  if (!opt || opt.disabled) return

  const hasChanged = selectEl.selectedIndex !== optionIndex
  selectEl.selectedIndex = optionIndex
  Array.from(selectEl.options).forEach((o, i) => {
    o.selected = i === optionIndex
  })

  closeCustomSelectPopover()

  if (hasChanged) {
    selectEl.dispatchEvent(new Event('input', { bubbles: true }))
    selectEl.dispatchEvent(new Event('change', { bubbles: true }))
  }
}

const openPopoverForSelect = (selectEl) => {
  if (activeSelectEl === selectEl) {
    closeCustomSelectPopover()
    return
  }
  closeCustomSelectPopover()

  const rawOptions = Array.from(selectEl.options).map((opt, idx) => ({
    idx,
    label: String(opt.textContent || opt.label || '').trim(),
    value: opt.value,
    disabled: Boolean(opt.disabled),
    hidden: Boolean(opt.hidden || opt.style?.display === 'none'),
    selected: idx === selectEl.selectedIndex
  })).filter(o => !o.hidden)

  if (rawOptions.length === 0) return

  activeSelectEl = selectEl
  selectEl.setAttribute('data-ekoen-open', 'true')

  const rect = selectEl.getBoundingClientRect()
  const maxLen = rawOptions.reduce((m, o) => Math.max(m, o.label.length), 0)
  const isCompactMode = rect.width <= 170 && maxLen <= 18 && rawOptions.length <= 7
  const showSearch = rawOptions.length > 10

  const wrap = document.createElement('div')
  wrap.className = 'ekoen-select-popover'
  wrap.addEventListener('mousedown', (ev) => ev.stopPropagation())
  wrap.addEventListener('click', (ev) => ev.stopPropagation())

  let searchInput = null
  if (showSearch) {
    const sBox = document.createElement('div')
    sBox.className = 'ekoen-select-search-wrap'
    searchInput = document.createElement('input')
    searchInput.type = 'text'
    searchInput.placeholder = 'Szukaj na liście...'
    searchInput.className = 'ekoen-select-search-input'
    sBox.appendChild(searchInput)
    wrap.appendChild(sBox)
  }

  const listEl = document.createElement('div')
  listEl.className = 'ekoen-select-list'
  wrap.appendChild(listEl)

  const renderItems = (query = '') => {
    const q = query.trim().toLowerCase()
    listEl.innerHTML = ''
    const filtered = q ? rawOptions.filter(o => o.label.toLowerCase().includes(q)) : rawOptions

    if (filtered.length === 0) {
      const empty = document.createElement('div')
      empty.className = 'px-4 py-3 text-center text-xs font-bold text-slate-400'
      empty.textContent = 'Brak wyników'
      listEl.appendChild(empty)
      return
    }

    filtered.forEach((item, visIdx) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.disabled = item.disabled
      btn.dataset.optIdx = String(item.idx)

      const classes = ['ekoen-select-item']
      if (isCompactMode) classes.push('is-compact')
      if (item.selected) classes.push('is-selected')
      if (DANGER_OPTION_RE.test(item.label)) classes.push('is-danger')
      if (!item.value && /^--/.test(item.label)) classes.push('is-placeholder')
      if (visIdx === focusedIdx) classes.push('is-focused')
      btn.className = classes.join(' ')

      const spanTxt = document.createElement('span')
      spanTxt.className = 'truncate'
      spanTxt.textContent = item.label || '-'
      btn.appendChild(spanTxt)

      if (!isCompactMode && item.selected) {
        const chk = document.createElement('span')
        chk.textContent = '✓'
        chk.style.fontWeight = '900'
        chk.style.flexShrink = '0'
        btn.appendChild(chk)
      }

      btn.addEventListener('click', (ev) => {
        ev.preventDefault()
        ev.stopPropagation()
        commitSelection(selectEl, item.idx)
      })

      listEl.appendChild(btn)
    })
  }

  focusedIdx = Math.max(0, rawOptions.findIndex(o => o.selected))
  renderItems('')

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      focusedIdx = 0
      renderItems(searchInput.value)
      positionPopover()
    })
    searchInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault()
        closeCustomSelectPopover()
      } else if (ev.key === 'Enter') {
        const firstBtn = listEl.querySelector('.ekoen-select-item:not(:disabled)')
        if (firstBtn) {
          ev.preventDefault()
          commitSelection(selectEl, Number(firstBtn.dataset.optIdx))
        }
      }
    })
  }

  popoverEl = wrap
  document.body.appendChild(wrap)
  positionPopover()

  const activeBtn = listEl.querySelector('.ekoen-select-item.is-selected')
  if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
    activeBtn.scrollIntoView({ block: 'nearest' })
  }
  if (searchInput) {
    setTimeout(() => searchInput.focus({ preventScroll: true }), 10)
  }
}

export function installCustomSelectEnhancer() {
  if (enhancerBound || typeof window === 'undefined' || typeof document === 'undefined') return
  enhancerBound = true

  document.addEventListener('mousedown', (e) => {
    if (e.button !== 0 || isTouchDevice()) return
    if (popoverEl && popoverEl.contains(e.target)) return

    const selectEl = e.target?.closest?.('select')
    if (!selectEl) {
      if (popoverEl) closeCustomSelectPopover()
      return
    }

    if (selectEl.disabled || selectEl.multiple || Number(selectEl.size) > 1 || selectEl.dataset.nativeSelect === 'true') {
      closeCustomSelectPopover()
      return
    }

    e.preventDefault()
    selectEl.focus({ preventScroll: true })
    openPopoverForSelect(selectEl)
  }, true)

  document.addEventListener('keydown', (e) => {
    if (!popoverEl && e.target?.tagName === 'SELECT' && !isTouchDevice()) {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
        const sel = e.target
        if (!sel.disabled && !sel.multiple && Number(sel.size) <= 1) {
          e.preventDefault()
          openPopoverForSelect(sel)
          return
        }
      }
    }

    if (!popoverEl || !activeSelectEl) return
    if (e.key === 'Escape' || e.key === 'Tab') {
      closeCustomSelectPopover()
      return
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const items = Array.from(popoverEl.querySelectorAll('.ekoen-select-item:not(:disabled)'))
      if (!items.length) return
      focusedIdx = e.key === 'ArrowDown'
        ? (focusedIdx + 1) % items.length
        : (focusedIdx - 1 + items.length) % items.length
      items.forEach((el, i) => el.classList.toggle('is-focused', i === focusedIdx))
      items[focusedIdx]?.scrollIntoView?.({ block: 'nearest' })
    } else if (e.key === 'Enter' && e.target?.tagName !== 'INPUT') {
      const items = Array.from(popoverEl.querySelectorAll('.ekoen-select-item:not(:disabled)'))
      const picked = items[focusedIdx]
      if (picked) {
        e.preventDefault()
        commitSelection(activeSelectEl, Number(picked.dataset.optIdx))
      }
    }
  }, true)

  window.addEventListener('scroll', (e) => {
    if (!popoverEl) return
    if (e.target && popoverEl.contains(e.target)) return
    positionPopover()
  }, true)

  window.addEventListener('resize', () => {
    if (popoverEl) closeCustomSelectPopover()
  })
}