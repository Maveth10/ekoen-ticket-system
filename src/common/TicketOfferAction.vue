<template>
  <div :class="fullWidth ? 'w-full' : 'inline-flex'" :style="accentVars" @click.stop>
    <div v-if="primaryOffer" class="flex items-center gap-1 w-full">
      <button
        type="button"
        @click.stop="handlePrimaryClick(primaryOffer)"
        class="flex-1 min-w-0 rounded-xl px-2 py-1 text-left border transition-all flex items-center justify-between gap-1"
        :class="[
          getOfferBadgeClass(primaryOffer),
          (auth.offerPermissions.canViewPanel || !isPricedOffer(primaryOffer)) ? 'cursor-pointer' : 'cursor-default'
        ]"
        :title="getOfferTooltip(primaryOffer)"
      >
        <span class="flex items-center gap-1.5 min-w-0 text-[9px] font-black uppercase tracking-wider">
          <span
            v-if="!isPricedOffer(primaryOffer) && primaryOffer.status_offer === 'PRZYGOTOWANIE'"
            class="w-1.5 h-1.5 rounded-full animate-ping shrink-0"
            :class="isDark ? 'bg-violet-400' : 'bg-violet-600'"
          ></span>
          <span class="truncate">{{ getPrimaryLabel(primaryOffer) }}</span>
        </span>

        <span
          v-if="linkedOffers.length > 1"
          class="px-1 py-0.2 rounded text-[8px] font-black shrink-0"
          :class="isDark ? 'bg-white/10 text-slate-200' : 'bg-black/10 text-slate-700'"
        >
          +{{ linkedOffers.length - 1 }}
        </span>
        <svg
          v-else-if="auth.offerPermissions.canEdit"
          class="w-2.5 h-2.5 shrink-0 opacity-70"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2.4"
        >
          <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
        </svg>
      </button>

      <a
        v-if="primaryOffer.pdf_url && auth.offerPermissions.canViewPanel"
        :href="primaryOffer.pdf_url"
        target="_blank"
        rel="noopener noreferrer"
        @click.stop
        class="px-1.5 h-[26px] rounded-xl border text-[8.5px] font-black uppercase tracking-wider flex items-center justify-center shrink-0 transition-colors"
        :class="isDark
          ? 'border-rose-500/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
          : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'"
        title="Otwórz wygenerowany plik PDF oferty"
      >
        PDF
      </a>

      <button
        v-if="auth.offerPermissions.canViewPanel"
        type="button"
        @click.stop="handleJumpToOfferClick(primaryOffer)"
        class="w-7 h-[26px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        :class="getOfferJumpBtnClass(primaryOffer)"
        title="Przejdź do tej pozycji w odfiltrowanym module Oferty i Wyceny"
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
      </button>
    </div>

    <button
      v-else-if="auth.offerPermissions.canGeneratePdf"
      type="button"
      @click.stop="handleCreateOfferInPanel"
      class="toa-create-btn w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed transition-colors cursor-pointer text-center truncate"
      :class="isDark
        ? 'border-slate-700 text-slate-400 bg-slate-800/50'
        : 'border-slate-300 text-slate-400 bg-white/70'"
      title="Otwórz Kreator Oferty PDF z danymi tego zgłoszenia"
    >
      + Przygotuj ofertę
    </button>

    <button
      v-else-if="auth.offerPermissions.canRequestFromTicket"
      type="button"
      @click.stop="openRequestModal"
      class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed transition-colors cursor-pointer text-center truncate"
      :class="isDark
        ? 'border-slate-700 text-slate-400 bg-slate-800/50 hover:border-violet-400/70 hover:text-violet-300 hover:bg-violet-500/15'
        : 'border-slate-300 text-slate-500 bg-white/70 hover:border-violet-400 hover:text-violet-700 hover:bg-violet-50/50'"
      title="Wyślij prośbę o wycenę do biura (zapisuje w sys_offers)"
    >
      + Poproś o ofertę
    </button>

    <OfferRequestModal
      :show="showRequestModal"
      :readonly="Boolean(existingRequestOffer)"
      :isSubmitting="isSubmitting"
      :meta="normalizedMeta"
      :initialData="modalInitialData"
      @close="showRequestModal = false"
      @submit="submitOfferRequest"
    />
  </div>
</template>

<script>
import { computed } from 'vue'
import { useOffersStore } from '../stores/useOffersStore'

let sharedOffersBootstrapPromise = null
let sharedOffersTokenIndex = null

const getSharedTokenIndex = (offersStore) => {
  if (!sharedOffersTokenIndex) {
    sharedOffersTokenIndex = computed(() => {
      const map = new Map()
      ;(offersStore.offers || []).forEach(o => {
        String(o.ticket_ids || '')
          .toLowerCase()
          .split(/[,;\s]+/)
          .map(tok => tok.replace(/^#/, '').trim())
          .filter(Boolean)
          .forEach(tok => {
            if (!map.has(tok)) map.set(tok, [])
            map.get(tok).push(o)
          })
      })
      return map
    })
  }
  return sharedOffersTokenIndex
}
</script>

<script setup>
import { ref, computed as vueComputed, onMounted, getCurrentInstance } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import OfferRequestModal from '../modals/OfferRequestModal.vue'

const props = defineProps({
  ticket: { type: Object, required: true },
  module: { type: String, default: 'axon' },
  displayCode: { type: String, default: '' },
  fullWidth: { type: Boolean, default: false }
})

const emit = defineEmits(['open-offer-editor', 'jump-to-offer'])
const instance = getCurrentInstance()

const offersStore = useOffersStore()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const tokenIndex = getSharedTokenIndex(offersStore)

const activeAccentHex = vueComputed(() => {
  if (!auth.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const hexToRgba = (hex, alpha) => {
  const clean = String(hex || '#58b347').replace('#', '')
  const num = parseInt(clean.length === 3 ? clean.split('').map(x => x + x).join('') : clean, 16)
  if (isNaN(num)) return `rgba(88, 179, 71, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const accentVars = vueComputed(() => ({
  '--toa-accent': activeAccentHex.value,
  '--toa-accent-soft': hexToRgba(activeAccentHex.value, isDark.value ? 0.16 : 0.10)
}))

const showRequestModal = ref(false)
const existingRequestOffer = ref(null)
const isSubmitting = ref(false)
const modalInitialData = ref({})

const getShortQp = (rawQp) => {
  if (!rawQp) return ''
  const str = String(rawQp).trim()
  const firstDash = str.indexOf('-')
  if (firstDash === -1) return str
  const secondDash = str.indexOf('-', firstDash + 1)
  return secondDash !== -1 ? str.substring(0, secondDash) : str
}

const normalizedMeta = vueComputed(() => {
  const t = props.ticket || {}
  const isEkoen = props.module === 'ekoen'

  const primaryId = String(
    props.displayCode ||
    (isEkoen ? (t.ekoen_code || t.ticket_number || t.id) : (t.ticket_code || t.id)) ||
    ''
  ).trim()

  const extraLinked = String(t.linked_ekoen_id || '')
    .split(/[,;\s]+/)
    .map(s => s.trim())
    .filter(Boolean)

  const matchIds = [
    primaryId,
    t.ticket_code,
    t.ekoen_code,
    t.ticket_number,
    t.id,
    t.axon_ticket_id,
    ...extraLinked
  ].filter(Boolean)

  const qp = getShortQp(t.qp_id || t.station_id)
  const clientName = String(t.client || t.contact_name || (isEkoen ? 'EKOEN' : '')).trim()
  const location = [t.city, t.address || t.street].filter(Boolean).join(', ').trim()
  const title = String(t.title || t.subject || '').trim()
  const eepOrder = isEkoen ? String(t.axon_ticket_id || '').trim() : String(t.ticket_code || '').trim()
  const clientContact = [t.contact_person || t.contact_name, t.contact_email, t.contact_phone].filter(Boolean).join(', ')

  const descParts = []
  if (t.description) descParts.push(String(t.description).trim())
  if (t.raw_diagnoza) descParts.push(`Diagnoza: ${String(t.raw_diagnoza).trim()}`)
  if (t.parts_str) descParts.push(`Części: ${String(t.parts_str).trim()}`)

  return {
    primaryId,
    matchIds,
    qp,
    clientName,
    clientContact,
    location,
    title,
    eepOrder,
    fullDesc: descParts.join('\n')
  }
})

const linkedOffers = vueComputed(() => {
  const seen = new Set()
  const out = []
  normalizedMeta.value.matchIds.forEach(raw => {
    const key = String(raw || '').replace(/^#/, '').trim().toLowerCase()
    if (!key) return
    const hits = tokenIndex.value.get(key)
    if (hits) {
      hits.forEach(o => {
        if (!seen.has(o.id)) {
          seen.add(o.id)
          out.push(o)
        }
      })
    }
  })
  return out
})

const primaryOffer = vueComputed(() => {
  if (linkedOffers.value.length === 0) return null
  return linkedOffers.value.find(o => o.status_offer !== 'ANULOWANE') || linkedOffers.value[0]
})

const isPricedOffer = (off) => Boolean(off && off.offer_number && off.offer_number !== '-')

const shortOfferNum = (num) => {
  const parts = String(num || '').split('/')
  return parts.length >= 3 ? `${parts[0]}/${parts[1]}/${parts[2]}` : String(num || '')
}

const getPrimaryLabel = (off) => {
  const st = String(off.status_offer || '').toUpperCase()
  const hasNum = isPricedOffer(off)
  const sNum = hasNum ? shortOfferNum(off.offer_number) : ''

  if (auth.offerPermissions.canViewPanel) {
    if (!hasNum && st === 'PRZYGOTOWANIE') return 'Prośba o ofertę!'
    if (st === 'ZAAKCEPTOWANA') return sNum ? `✓ ${sNum}` : 'Oferta zaakcept.'
    if (st === 'OCZEKUJE NA AKCEPTACJE') return sNum ? `Oferta: ${sNum}` : 'Oferta wysłana'
    if (st === 'ANULOWANE') return sNum ? `✕ ${sNum}` : 'Oferta anulowana'
    return sNum ? `Szkic: ${sNum}` : 'Oferta w toku'
  }

  if (st === 'ZAAKCEPTOWANA') return '✓ Oferta zaakcept.'
  if (st === 'OCZEKUJE NA AKCEPTACJE') return 'Oferta wysłana'
  if (st === 'ANULOWANE') return '✕ Oferta anulowana'
  return 'W wycenie (prośba)'
}

const getOfferBadgeClass = (off) => {
  const st = String(off.status_offer || '').toUpperCase()
  const dark = isDark.value

  if (!isPricedOffer(off) && st === 'PRZYGOTOWANIE') {
    return dark
      ? 'bg-violet-500/15 border-violet-500/40 text-violet-200 hover:bg-violet-500/25 shadow-2xs'
      : 'bg-violet-50 border-violet-300 text-slate-700 hover:bg-violet-100 shadow-2xs'
  }
  if (st === 'ZAAKCEPTOWANA') {
    return dark
      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25'
      : 'bg-emerald-50 border-emerald-300 text-slate-700 hover:bg-emerald-100'
  }
  if (st === 'OCZEKUJE NA AKCEPTACJE') {
    return dark
      ? 'bg-indigo-500/15 border-indigo-500/40 text-indigo-200 hover:bg-indigo-500/25'
      : 'bg-indigo-50 border-indigo-300 text-slate-700 hover:bg-indigo-100'
  }
  if (st === 'ANULOWANE') {
    return dark
      ? 'bg-slate-800/70 text-slate-500 border-slate-700 line-through'
      : 'bg-slate-100 text-slate-400 border-slate-200 line-through'
  }
  return dark
    ? 'bg-sky-500/15 border-sky-500/40 text-sky-200 hover:bg-sky-500/25'
    : 'bg-sky-50 border-sky-300 text-slate-700 hover:bg-sky-100'
}

const getOfferJumpBtnClass = (off) => {
  const st = String(off?.status_offer || '').toUpperCase()
  const dark = isDark.value
  if (!isPricedOffer(off) && st === 'PRZYGOTOWANIE') {
    return dark
      ? 'border-violet-500/40 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25'
      : 'border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100'
  }
  if (st === 'ZAAKCEPTOWANA') {
    return dark
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
      : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
  }
  if (st === 'OCZEKUJE NA AKCEPTACJE') {
    return dark
      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25'
      : 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
  }
  return dark
    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
    : 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'
}

const getOfferTooltip = (off) => {
  if (auth.offerPermissions.canViewPanel) {
    const num = isPricedOffer(off) ? off.offer_number : 'Szkic / Prośba z serwisu'
    const price = Number(off.total_netto) > 0 ? ` • ${off.amountStr || (off.total_netto + ' zł netto')}` : ''
    const note = off.project_name ? `\nZakres: ${off.project_name}` : ''
    const actionHint = auth.offerPermissions.canEdit
      ? '\nKliknij pigułkę, aby edytować wycenę • ↗ przełącza do tabeli Ofert'
      : '\nKliknij, aby przejść do tej pozycji w module Ofert'
    return `${num} (${off.status_offer})${price}${note}${actionHint}`
  }
  return `${getPrimaryLabel(off)}${off.project_name ? ' — ' + off.project_name : ''}`
}

const buildPrefillPayload = () => {
  const m = normalizedMeta.value
  return {
    client_name: m.clientName,
    client_contact: m.clientContact,
    station_qp: m.qp,
    station_location: m.location,
    ticket_ids: m.primaryId,
    ticket_module: props.module,
    eep_order: m.eepOrder,
    project_name: m.title,
    description: m.fullDesc,
    internal_notes: ''
  }
}

const handleJumpToOfferClick = (off) => {
  if (!auth.offerPermissions.canViewPanel || !off) return
  const payload = {
    offer: off,
    ticket: props.ticket,
    displayCode: normalizedMeta.value.primaryId,
    module: props.module
  }
  if (instance?.vnode?.props?.onJumpToOffer) {
    emit('jump-to-offer', payload)
    return
  }
  try {
    localStorage.setItem('EKOEN_OFFERS_JUMP', JSON.stringify({
      offerId: off.id,
      offerNumber: isPricedOffer(off) ? off.offer_number : '',
      returnTicketCode: normalizedMeta.value.primaryId,
      returnModule: props.module,
      openEditor: false,
      ts: Date.now()
    }))
  } catch (_) {}
  offersStore.openOfferInPanel(off.id)
}

const handlePrimaryClick = (off) => {
  if (auth.offerPermissions.canEdit) {
    if (instance?.vnode?.props?.onOpenOfferEditor) {
      emit('open-offer-editor', {
        offer: off,
        ticket: props.ticket,
        displayCode: normalizedMeta.value.primaryId,
        module: props.module
      })
      return
    }
    try {
      localStorage.setItem('EKOEN_OFFERS_JUMP', JSON.stringify({
        offerId: off.id,
        offerNumber: isPricedOffer(off) ? off.offer_number : '',
        returnTicketCode: normalizedMeta.value.primaryId,
        returnModule: props.module,
        openEditor: true,
        ts: Date.now()
      }))
    } catch (_) {}
    offersStore.openOfferInPanel(off.id)
    return
  }

  if (auth.offerPermissions.canViewPanel) {
    handleJumpToOfferClick(off)
    return
  }

  if (!isPricedOffer(off)) {
    existingRequestOffer.value = off
    modalInitialData.value = {
      project_name: off.project_name || '',
      description: off.description || '',
      internal_notes: off.internal_notes || ''
    }
    showRequestModal.value = true
  }
}

const handleCreateOfferInPanel = () => {
  const prefill = buildPrefillPayload()
  if (instance?.vnode?.props?.onOpenOfferEditor) {
    emit('open-offer-editor', {
      offer: null,
      ticket: props.ticket,
      displayCode: normalizedMeta.value.primaryId,
      module: props.module,
      prefillTicket: prefill
    })
    return
  }
  offersStore.openNewOfferFromTicket(prefill)
}

const openRequestModal = () => {
  existingRequestOffer.value = null
  const m = normalizedMeta.value
  modalInitialData.value = {
    project_name: m.title || (m.qp ? `Wycena prac serwisowych — ${m.qp}` : 'Wycena prac serwisowych'),
    description: m.fullDesc,
    internal_notes: ''
  }
  showRequestModal.value = true
}

const submitOfferRequest = async (formVals) => {
  isSubmitting.value = true
  try {
    const res = await offersStore.requestOfferFromTicket({
      ...buildPrefillPayload(),
      project_name: formVals.project_name.trim(),
      description: formVals.description.trim(),
      internal_notes: formVals.internal_notes.trim()
    })
    if (res && res.success) {
      showRequestModal.value = false
    } else {
      alert(res?.error || 'Nie udało się wysłać prośby o ofertę.')
    }
  } finally {
    isSubmitting.value = false
  }
}

onMounted(() => {
  if (offersStore.offers.length === 0 && !sharedOffersBootstrapPromise) {
    sharedOffersBootstrapPromise = offersStore.fetchOffersData(true).finally(() => {
      setTimeout(() => { sharedOffersBootstrapPromise = null }, 5000)
    })
  }
})
</script>

<style scoped>
.toa-create-btn:hover {
  border-color: var(--toa-accent);
  color: var(--toa-accent);
  background-color: var(--toa-accent-soft);
}
</style>