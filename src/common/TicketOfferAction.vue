<template>
  <div :class="fullWidth ? 'w-full' : 'inline-flex'" @click.stop>
    <div v-if="primaryOffer" class="flex items-center gap-1 w-full">
      <button
        type="button"
        @click.stop="handlePrimaryClick(primaryOffer)"
        class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-left border transition-all flex items-center justify-between gap-1.5 text-slate-700"
        :class="[
          getOfferBadgeClass(primaryOffer),
          (auth.offerPermissions.canViewPanel || !isPricedOffer(primaryOffer)) ? 'cursor-pointer' : 'cursor-default'
        ]"
        :title="getOfferTooltip(primaryOffer)"
      >
        <span class="flex items-center gap-1.5 min-w-0 text-[9px] font-black uppercase tracking-wider">
          <span
            v-if="!isPricedOffer(primaryOffer) && primaryOffer.status_offer === 'PRZYGOTOWANIE'"
            class="w-1.5 h-1.5 rounded-full bg-violet-600 animate-ping shrink-0"
          ></span>
          <span class="truncate">{{ getPrimaryLabel(primaryOffer) }}</span>
        </span>

        <span
          v-if="linkedOffers.length > 1"
          class="px-1 py-0.2 rounded bg-black/10 text-[8px] font-black shrink-0"
        >
          +{{ linkedOffers.length - 1 }}
        </span>
      </button>

      <a
        v-if="primaryOffer.pdf_url && auth.offerPermissions.canViewPanel"
        :href="primaryOffer.pdf_url"
        target="_blank"
        rel="noopener noreferrer"
        @click.stop
        class="px-2 py-1 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[9px] font-black uppercase tracking-wider shrink-0 transition-colors"
        title="Otwórz wygenerowany plik PDF oferty"
      >
        PDF
      </a>
    </div>

    <button
      v-else-if="auth.offerPermissions.canGeneratePdf"
      type="button"
      @click.stop="handleCreateOfferInPanel"
      class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed border-slate-300 text-slate-400 bg-white/70 hover:border-[#58b347] hover:text-[#499b3a] hover:bg-[#f0f7f1]/70 transition-colors cursor-pointer text-center truncate"
      title="Otwórz Kreator Oferty PDF z danymi tego zgłoszenia"
    >
      + Przygotuj ofertę
    </button>

    <button
      v-else-if="auth.offerPermissions.canRequestFromTicket"
      type="button"
      @click.stop="openRequestModal"
      class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed border-slate-300 text-slate-500 bg-white/70 hover:border-violet-400 hover:text-violet-700 hover:bg-violet-50/50 transition-colors cursor-pointer text-center truncate"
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
import { ref, computed as vueComputed, onMounted } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import OfferRequestModal from '../modals/OfferRequestModal.vue'

const props = defineProps({
  ticket: { type: Object, required: true },
  module: { type: String, default: 'axon' },
  displayCode: { type: String, default: '' },
  fullWidth: { type: Boolean, default: false }
})

const offersStore = useOffersStore()
const auth = useAuthStore()
const tokenIndex = getSharedTokenIndex(offersStore)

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

// Błyskawiczny odczyt O(1) ze wspólnej mapy zamiast wielokrotnego filtrowania tablicy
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
  if (!isPricedOffer(off) && st === 'PRZYGOTOWANIE') {
    return 'bg-violet-50 border-violet-300 hover:bg-violet-100 shadow-2xs'
  }
  if (st === 'ZAAKCEPTOWANA') return 'bg-emerald-50 border-emerald-300 hover:bg-emerald-100'
  if (st === 'OCZEKUJE NA AKCEPTACJE') return 'bg-indigo-50 border-indigo-300 hover:bg-indigo-100'
  if (st === 'ANULOWANE') return 'bg-slate-100 text-slate-400 border-slate-200 line-through'
  return 'bg-sky-50 border-sky-300 hover:bg-sky-100'
}

const getOfferTooltip = (off) => {
  if (auth.offerPermissions.canViewPanel) {
    const num = isPricedOffer(off) ? off.offer_number : 'Szkic / Prośba z serwisu'
    const price = Number(off.total_netto) > 0 ? ` • ${off.amountStr || (off.total_netto + ' zł netto')}` : ''
    const note = off.project_name ? `\nZakres: ${off.project_name}` : ''
    return `${num} (${off.status_offer})${price}${note}\nKliknij, aby otworzyć w panelu Ofert`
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

const handlePrimaryClick = (off) => {
  if (auth.offerPermissions.canViewPanel) {
    offersStore.openOfferInPanel(off.id)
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
  offersStore.openNewOfferFromTicket(buildPrefillPayload())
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
    sharedOffersBootstrapPromise = offersStore.fetchOffersData().finally(() => {
      setTimeout(() => { sharedOffersBootstrapPromise = null }, 5000)
    })
  }
})
</script>