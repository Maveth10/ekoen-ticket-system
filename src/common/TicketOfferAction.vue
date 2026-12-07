<template>
  <div v-if="isEkoenOfferAllowed" :class="fullWidth ? 'w-full' : 'inline-flex'" :style="accentVars" @click.stop>
    <input
      ref="offerPdfFileInput"
      type="file"
      accept=".pdf,application/pdf"
      class="hidden"
      @change="handleOfferPdfSelected"
    />

    <div v-if="primaryOffer" class="flex items-center gap-1 w-full">
      <button
        type="button"
        @click.stop="handlePrimaryClick(primaryOffer)"
        class="flex-1 min-w-0 rounded-xl px-2 py-1 text-left border transition-all flex items-center justify-between gap-1"
        :class="[
          getOfferBadgeClass(primaryOffer),
          (auth.offerPermissions.canViewPanel || !hasOfferDocumentOrNumber(primaryOffer)) ? 'cursor-pointer' : 'cursor-default'
        ]"
        :title="getOfferTooltip(primaryOffer)"
      >
        <span class="flex items-center gap-1.5 min-w-0 text-[9px] font-black tracking-wider">
          <span
            v-if="!hasOfferDocumentOrNumber(primaryOffer) && primaryOffer.status_offer === 'PRZYGOTOWANIE'"
            class="w-1.5 h-1.5 rounded-full animate-ping shrink-0"
            :class="isDark ? 'bg-violet-400' : 'bg-violet-600'"
          ></span>
          <span class="truncate" :class="isCustomUploadedPdf(primaryOffer) ? '' : 'uppercase'">{{ getPrimaryLabel(primaryOffer) }}</span>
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
        @click.stop="openPdfUrlSafe(primaryOffer.pdf_url, $event)"
        class="px-1.5 h-[26px] rounded-xl border text-[8.5px] font-black uppercase tracking-wider flex items-center justify-center shrink-0 transition-colors"
        :class="isDark
          ? 'border-rose-500/35 bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
          : 'border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700'"
        :title="`Otwórz plik PDF oferty: ${getCleanOfferPdfName(primaryOffer) || primaryOffer.offer_number || 'Oferta.pdf'}`"
      >
        PDF
      </a>
      <button
        v-else-if="!primaryOffer.pdf_url && (auth.offerPermissions.canEdit || auth.offerPermissions.canGeneratePdf)"
        type="button"
        @click.stop="triggerOfferPdfUpload(primaryOffer.id, false)"
        class="px-1.5 h-[26px] rounded-xl border text-[8.5px] font-black uppercase tracking-wider flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        :class="isDark
          ? 'border-emerald-500/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300'
          : 'border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800'"
        title="Dodaj gotowy plik PDF oferty z dysku (0 ms)"
      >
        +PDF
      </button>

      <button
        v-if="auth.offerPermissions.canEdit"
        type="button"
        @click.stop="openLinkOfferModal"
        class="w-6 h-[26px] rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        :class="isDark
          ? 'border-slate-700 bg-slate-800/80 text-slate-300 hover:border-[var(--toa-accent)] hover:text-[var(--toa-accent)]'
          : 'border-slate-200 bg-white text-slate-600 hover:border-[var(--toa-accent)] hover:text-[var(--toa-accent)]'"
        title="Zarządzaj powiązaniem ofert (podepnij inną, wgraj PDF lub odepnij)"
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      </button>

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

    <div v-else-if="auth.offerPermissions.canGeneratePdf || auth.offerPermissions.canEdit" class="flex items-center gap-1 w-full">
      <button
        v-if="auth.offerPermissions.canGeneratePdf"
        type="button"
        @click.stop="handleCreateOfferInPanel"
        class="toa-create-btn flex-1 min-w-0 rounded-xl px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider border border-dashed transition-colors cursor-pointer text-center truncate"
        :class="isDark
          ? 'border-slate-700 text-slate-400 bg-slate-800/50'
          : 'border-slate-300 text-slate-400 bg-white/70'"
        title="Otwórz Kreator Oferty PDF z danymi tego zgłoszenia"
      >
        + Oferta
      </button>

      <button
        type="button"
        @click.stop="triggerOfferPdfUpload('', false)"
        class="toa-create-btn rounded-xl px-2 py-1 text-[9px] font-extrabold uppercase tracking-wider border border-dashed transition-colors cursor-pointer text-center truncate"
        :class="[
          auth.offerPermissions.canGeneratePdf ? 'shrink-0' : 'flex-1 min-w-0',
          isDark
            ? 'border-slate-700 text-slate-300 bg-slate-800/50'
            : 'border-slate-300 text-slate-600 bg-white/70'
        ]"
        title="Dodaj gotową ofertę PDF z dysku do tego zlecenia (0 ms)"
      >
        {{ auth.offerPermissions.canGeneratePdf ? '+ PDF' : '+ Dodaj ofertę' }}
      </button>

      <button
        v-if="auth.offerPermissions.canEdit"
        type="button"
        @click.stop="openLinkOfferModal"
        class="toa-create-btn w-6 h-[25px] rounded-xl border border-dashed flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        :class="isDark
          ? 'border-slate-700 text-slate-400 bg-slate-800/50'
          : 'border-slate-300 text-slate-500 bg-white/70'"
        title="Podepnij już istniejącą ofertę OES / szkic do tego zgłoszenia"
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      </button>
    </div>

    <div v-else-if="auth.offerPermissions.canRequestFromTicket" class="flex items-center gap-1 w-full">
      <button
        type="button"
        @click.stop="openRequestModal"
        class="flex-1 min-w-0 rounded-xl px-2 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed transition-colors cursor-pointer text-center truncate"
        :class="isDark
          ? 'border-slate-700 text-slate-400 bg-slate-800/50 hover:border-violet-400/70 hover:text-violet-300 hover:bg-violet-500/15'
          : 'border-slate-300 text-slate-500 bg-white/70 hover:border-violet-400 hover:text-violet-700 hover:bg-violet-50/50'"
        title="Wyślij prośbę o wycenę do biura (zapisuje w sys_offers)"
      >
        + Poproś o ofertę
      </button>

      <button
        v-if="auth.offerPermissions.canEdit"
        type="button"
        @click.stop="openLinkOfferModal"
        class="w-7 h-[25px] rounded-xl border border-dashed flex items-center justify-center shrink-0 cursor-pointer transition-colors"
        :class="isDark
          ? 'border-slate-700 text-slate-400 bg-slate-800/50 hover:text-white'
          : 'border-slate-300 text-slate-500 bg-white/70 hover:text-slate-800'"
        title="Podepnij istniejącą ofertę"
      >
        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
      </button>
    </div>

    <OfferRequestModal
      :show="showRequestModal"
      :readonly="Boolean(existingRequestOffer)"
      :isSubmitting="isSubmitting"
      :meta="normalizedMeta"
      :initialData="modalInitialData"
      @close="showRequestModal = false"
      @submit="submitOfferRequest"
    />

    <!-- MODAL PODPINANIA / ODPINANIA ISTNIEJĄCYCH OFERT DO ZGŁOSZENIA -->
    <Teleport to="body">
      <div
        v-if="showLinkModal"
        class="fixed inset-0 z-[37000] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
        :style="accentVars"
        @click.self="showLinkModal = false"
      >
        <div
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[88dvh] flex flex-col overflow-hidden"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          @click.stop
        >
          <div class="px-5 py-3.5 border-b flex items-center justify-between gap-3" :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'">
            <div class="min-w-0">
              <h3 class="text-xs font-black uppercase tracking-widest truncate">
                Powiązanie Ofert ze Zgłoszeniem <span class="font-mono" :style="{ color: activeAccentHex }">#{{ normalizedMeta.primaryId }}</span>
              </h3>
              <p class="text-[10.5px] text-slate-400 font-semibold truncate mt-0.5">
                {{ [normalizedMeta.qp, normalizedMeta.clientName, normalizedMeta.title].filter(Boolean).join(' • ') }}
              </p>
            </div>
            <button type="button" @click="showLinkModal = false" class="w-8 h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer" :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'">✕</button>
          </div>

          <div class="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
            <!-- Aktualnie podpięte oferty -->
            <div v-if="linkedOffers.length > 0" class="space-y-1.5">
              <div class="text-[10px] font-black uppercase tracking-widest text-slate-400">Aktualnie przypisane do tego zgłoszenia ({{ linkedOffers.length }})</div>
              <div
                v-for="lo in linkedOffers"
                :key="'linked_' + lo.id"
                class="p-2.5 rounded-xl border flex items-center justify-between gap-2"
                :class="isDark ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-200'"
              >
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-xs font-mono font-black" :class="isDark ? 'text-emerald-300' : 'text-emerald-800'">
                      {{ isPricedOffer(lo) ? lo.offer_number : 'SZKIC / WYCENA' }}
                    </span>
                    <span class="text-[10px] font-bold text-slate-400">{{ lo.status_offer }}</span>
                    <span v-if="Number(lo.total_netto) > 0" class="text-[10.5px] font-mono font-black" :style="{ color: activeAccentHex }">{{ lo.amountStr }}</span>
                  </div>
                  <div class="text-[10.5px] text-slate-500 truncate">
                    {{ [lo.client_name, lo.project_name || lo.description].filter(Boolean).join(' — ') }}
                  </div>
                </div>
                <button
                  type="button"
                  @click="handleUnlinkOffer(lo)"
                  class="px-2.5 py-1 rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
                >
                  Odepnij
                </button>
              </div>
            </div>

            <!-- Szukajka istniejących ofert -->
            <div class="space-y-2">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <label class="text-[10px] font-black uppercase tracking-widest text-slate-400">Podepnij istniejącą ofertę z rejestru</label>
                <div class="flex items-center gap-3">
                  <button
                    v-if="auth.offerPermissions.canEdit || auth.offerPermissions.canGeneratePdf"
                    type="button"
                    @click="showLinkModal = false; triggerOfferPdfUpload('', true)"
                    class="text-[10px] font-black uppercase tracking-wider hover:underline cursor-pointer"
                    :style="{ color: activeAccentHex }"
                  >
                    + Dodaj ofertę PDF z dysku
                  </button>
                  <button
                    v-if="auth.offerPermissions.canGeneratePdf"
                    type="button"
                    @click="showLinkModal = false; handleCreateOfferInPanel()"
                    class="text-[10px] font-black uppercase tracking-wider hover:underline cursor-pointer text-slate-400 hover:text-slate-200"
                  >
                    + Kreator CPQ
                  </button>
                </div>
              </div>

              <input
                v-model="linkSearchQuery"
                type="search"
                placeholder="Szukaj po numerze OES, kliencie, QP, tytule lub kwocie..."
                class="w-full h-9 px-3.5 rounded-xl border text-xs font-bold focus:outline-none"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-800'"
              />

              <div class="max-h-64 overflow-y-auto divide-y rounded-xl border" :class="isDark ? 'border-slate-800 divide-slate-800 bg-[#0b1120]/60' : 'border-slate-200 divide-slate-100 bg-slate-50/50'">
                <div v-if="candidateOffersForLinking.length === 0" class="p-6 text-center text-xs font-bold text-slate-400">
                  Brak pasujących ofert do podpięcia.
                </div>

                <div
                  v-for="cand in candidateOffersForLinking"
                  :key="'cand_' + cand.offer.id"
                  class="px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors"
                  :class="isDark ? 'hover:bg-slate-800/70' : 'hover:bg-white'"
                >
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span class="text-xs font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-900'">
                        {{ isPricedOffer(cand.offer) ? cand.offer.offer_number : `Szkic (${cand.offer.offer_date || 'roboczy'})` }}
                      </span>
                      <span
                        v-if="cand.matchesQp"
                        class="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                      >
                        Ta sama stacja {{ normalizedMeta.qp }}
                      </span>
                      <span
                        v-else-if="cand.matchesClient"
                        class="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-sky-500/15 text-sky-500 border border-sky-500/30"
                      >
                        Ten sam klient
                      </span>
                      <span v-if="Number(cand.offer.total_netto) > 0" class="text-[10.5px] font-mono font-bold" :style="{ color: activeAccentHex }">
                        {{ cand.offer.amountStr }}
                      </span>
                    </div>
                    <div class="text-[10.5px] text-slate-400 truncate mt-0.5">
                      {{ [cand.offer.client_name, cand.offer.station_qp ? String(cand.offer.station_qp).replace(/\n+/g, ', ') : '', cand.offer.project_name || cand.offer.description].filter(Boolean).join(' • ') }}
                    </div>
                  </div>

                  <button
                    type="button"
                    @click="handleLinkExistingOffer(cand.offer)"
                    class="px-3 py-1.5 rounded-xl text-white text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer hover:brightness-95 transition-all"
                    :style="{ backgroundColor: activeAccentHex }"
                  >
                    Podepnij
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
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
import { useTicketsStore } from '../stores/useTicketsStore'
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
const ticketsStore = useTicketsStore()
const { isDark, primaryColor } = useTheme()

// Oferty EKOEN można wiązać wyłącznie ze zleceniami wewnętrznymi EKOEN oraz Akcjami Grupowymi GT (nigdy ze zleceniami zewnętrznymi Axon Connect)
const isEkoenOfferAllowed = vueComputed(() => {
  if (ticketsStore.activeModule === 'axon') return false
  const t = props.ticket || {}
  if (t.__isGtItem || t.gt_id || t.gt_number || t.ekoen_code || t.ticket_number) return true
  if (props.module === 'ekoen' || props.module === 'gt') return true
  const code = String(props.displayCode || t.id || '').replace(/^#/, '').trim()
  return /^(?:GT-\d+|(?:QP|ST)-\d+-\d{3}|BEZ-QP-\d+|ZGL-\d{4}-\d+|EKO-\d{4}-\d+|EE_\d+)/i.test(code)
})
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
  const clientName = String(t.client_name || t.client || t.contact_name || (isEkoen ? 'EKOEN' : '')).trim()
  const location = [t.city, t.address || t.street].filter(Boolean).join(', ').trim()
  const title = String(t.title || t.subject || '').trim()
  const eepOrder = isEkoen ? String(t.axon_ticket_id || '').trim() : String(t.ticket_code || '').trim()
  const rawPerson = String(t.contact_person || t.contact_name || '').trim()
  const cleanPerson = rawPerson && rawPerson.toLowerCase() !== clientName.toLowerCase() ? rawPerson : ''
  const clientContact = [cleanPerson, t.contact_email, t.contact_phone].filter(Boolean).join(', ')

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

const getCleanOfferPdfName = (off) =>
  String(off?.pdf_name || '').replace(/^\[[^\]]+\]\s*/, '').trim()

const hasOfferDocumentOrNumber = (off) =>
  Boolean(isPricedOffer(off) || off?.pdf_url || getCleanOfferPdfName(off))

const isCustomUploadedPdf = (off) => {
  const fn = getCleanOfferPdfName(off)
  if (!fn) return false
  if (!isPricedOffer(off)) return true
  const numSafe = String(off.offer_number || '').replace(/[\/\\?%*:|"<>]+/g, '_').toLowerCase()
  const fnBase = fn.replace(/\.pdf$/i, '').toLowerCase()
  return fnBase !== numSafe
}

const shortOfferNum = (num) => {
  const parts = String(num || '').split('/')
  return parts.length >= 3 ? `${parts[0]}/${parts[1]}/${parts[2]}` : String(num || '')
}

const offerPdfFileInput = ref(null)
const pendingUploadOfferId = ref('')
const pendingForceNewOffer = ref(false)

const triggerOfferPdfUpload = (offerId = '', forceNew = false) => {
  pendingUploadOfferId.value = offerId
  pendingForceNewOffer.value = Boolean(forceNew)
  if (offerPdfFileInput.value) {
    offerPdfFileInput.value.value = ''
    offerPdfFileInput.value.click()
  }
}

const handleOfferPdfSelected = async (e) => {
  const file = e.target?.files?.[0]
  if (e.target) e.target.value = ''
  if (!file) return

  await offersStore.attachOfferPdfFromFile({
    file,
    offerId: pendingUploadOfferId.value,
    ticket: props.ticket,
    displayCode: normalizedMeta.value.primaryId,
    prefill: buildPrefillPayload(),
    forceNewOffer: pendingForceNewOffer.value
  })
}

const openPdfUrlSafe = (url, event) => {
  const raw = String(url || '').trim()
  if (!raw.startsWith('data:')) return
  if (event) event.preventDefault()
  try {
    const parts = raw.split(',')
    const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'application/pdf'
    const bin = atob(parts[1] || '')
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    const blobUrl = URL.createObjectURL(new Blob([bytes], { type: mime }))
    window.open(blobUrl, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
  } catch (_) {}
}

const getPrimaryLabel = (off) => {
  const st = String(off.status_offer || '').toUpperCase()
  const hasNum = isPricedOffer(off)
  const sNum = hasNum ? shortOfferNum(off.offer_number) : ''
  const pdfName = getCleanOfferPdfName(off)
  const customPdf = isCustomUploadedPdf(off)
  const refLabel = customPdf ? pdfName : (sNum || pdfName)

  if (auth.offerPermissions.canViewPanel) {
    if (!refLabel && st === 'PRZYGOTOWANIE') return 'Prośba o ofertę!'
    if (st === 'ZAAKCEPTOWANA') return refLabel ? `✓ ${refLabel}` : 'Oferta zaakcept.'
    if (st === 'OCZEKUJE NA AKCEPTACJE') {
      if (customPdf) return `📄 ${pdfName}`
      return refLabel ? `Oferta: ${refLabel}` : 'Oferta wysłana'
    }
    if (st === 'ANULOWANE') return refLabel ? `✕ ${refLabel}` : 'Oferta anulowana'
    if (customPdf) return `📄 ${pdfName}`
    return refLabel ? `Szkic: ${refLabel}` : 'Oferta w toku'
  }

  if (st === 'ZAAKCEPTOWANA') return refLabel ? `✓ ${refLabel}` : '✓ Oferta zaakcept.'
  if (st === 'OCZEKUJE NA AKCEPTACJE') return refLabel ? `📄 ${refLabel}` : 'Oferta wysłana'
  if (st === 'ANULOWANE') return '✕ Oferta anulowana'
  if (refLabel) return `📄 ${refLabel}`
  return 'W wycenie (prośba)'
}

const getOfferBadgeClass = (off) => {
  const st = String(off.status_offer || '').toUpperCase()
  const dark = isDark.value

  if (!hasOfferDocumentOrNumber(off) && st === 'PRZYGOTOWANIE') {
    return dark
      ? 'bg-violet-500/15 border-violet-500/40 text-violet-200 hover:bg-violet-500/25 shadow-2xs'
      : 'bg-violet-50 border-violet-300 text-slate-700 hover:bg-violet-100 shadow-2xs'
  }
  if (st === 'ZAAKCEPTOWANA') {
    return dark
      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25'
      : 'bg-emerald-50 border-emerald-300 text-slate-700 hover:bg-emerald-100'
  }
  if (st === 'OCZEKUJE NA AKCEPTACJE' || off.pdf_url) {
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
  if (!hasOfferDocumentOrNumber(off) && st === 'PRZYGOTOWANIE') {
    return dark
      ? 'border-violet-500/40 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25'
      : 'border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100'
  }
  if (st === 'ZAAKCEPTOWANA') {
    return dark
      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
      : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
  }
  if (st === 'OCZEKUJE NA AKCEPTACJE' || off?.pdf_url) {
    return dark
      ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-300 hover:bg-indigo-500/25'
      : 'border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
  }
  return dark
    ? 'border-sky-500/40 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
    : 'border-sky-300 bg-sky-50 text-sky-700 hover:bg-sky-100'
}

const getOfferTooltip = (off) => {
  const pdfName = getCleanOfferPdfName(off)
  if (auth.offerPermissions.canViewPanel) {
    const num = isPricedOffer(off) ? off.offer_number : (pdfName ? `Dodana oferta PDF: ${pdfName}` : 'Szkic / Prośba z serwisu')
    const fileLine = (isPricedOffer(off) && pdfName) ? `\nPlik PDF: ${pdfName}` : ''
    const price = Number(off.total_netto) > 0 ? ` • ${off.amountStr || (off.total_netto + ' zł netto')}` : ''
    const note = off.project_name ? `\nZakres: ${off.project_name}` : ''
    const actionHint = auth.offerPermissions.canEdit
      ? '\nKliknij pigułkę, aby edytować wycenę • ↗ przełącza do tabeli Ofert'
      : '\nKliknij, aby przejść do tej pozycji w module Ofert'
    return `${num} (${off.status_offer})${price}${fileLine}${note}${actionHint}`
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

const showLinkModal = ref(false)
const linkSearchQuery = ref('')

const openLinkOfferModal = async () => {
  linkSearchQuery.value = ''
  showLinkModal.value = true
  if (offersStore.offers.length === 0) {
    await offersStore.fetchOffersData(true)
  }
}

const candidateOffersForLinking = vueComputed(() => {
  const linkedIds = new Set(linkedOffers.value.map(o => String(o.id)))
  const qLow = linkSearchQuery.value.trim().toLowerCase()
  const myQpLow = String(normalizedMeta.value.qp || '').trim().toLowerCase()
  const myClientLow = String(normalizedMeta.value.clientName || '').trim().toLowerCase()

  return (offersStore.offers || [])
    .filter(o => {
      if (!o || linkedIds.has(String(o.id))) return false
      if (String(o.status_offer || '').toUpperCase() === 'ANULOWANE') return false
      if (!qLow) return true
      const hay = `${o.offer_number || ''} ${o.client_name || ''} ${o.station_qp || ''} ${o.project_name || ''} ${o.description || ''} ${o.amountStr || ''}`.toLowerCase()
      return hay.includes(qLow)
    })
    .map(o => {
      const oQpLow = String(o.station_qp || '').toLowerCase()
      const oClientLow = String(o.client_name || '').trim().toLowerCase()
      const matchesQp = Boolean(myQpLow && myQpLow !== '-' && oQpLow.includes(myQpLow))
      const matchesClient = Boolean(myClientLow && myClientLow !== 'ekoen' && oClientLow && oClientLow === myClientLow)
      return { offer: o, matchesQp, matchesClient }
    })
    .sort((a, b) => {
      if (a.matchesQp !== b.matchesQp) return a.matchesQp ? -1 : 1
      if (a.matchesClient !== b.matchesClient) return a.matchesClient ? -1 : 1
      return (Number(b.offer.seq_num) || 0) - (Number(a.offer.seq_num) || 0)
    })
    .slice(0, 35)
})

const handleLinkExistingOffer = async (offerObj) => {
  if (!offerObj || !normalizedMeta.value.primaryId) return
  await offersStore.linkTicketToOffer({
    offerId: offerObj.id,
    ticketCode: normalizedMeta.value.primaryId,
    ticketModule: props.module,
    mode: 'LINK',
    stationQp: normalizedMeta.value.qp,
    stationLocation: normalizedMeta.value.location
  })
  showLinkModal.value = false
}

const handleUnlinkOffer = async (offerObj) => {
  if (!offerObj) return
  for (const candId of normalizedMeta.value.matchIds) {
    const clean = String(candId || '').replace(/^#/, '').trim()
    if (!clean) continue
    const hasTok = String(offerObj.ticket_ids || '')
      .toLowerCase()
      .split(/[,;\s]+/)
      .map(s => s.replace(/^#/, '').trim())
      .includes(clean.toLowerCase())
    if (hasTok) {
      await offersStore.linkTicketToOffer({
        offerId: offerObj.id,
        ticketCode: clean,
        ticketModule: props.module,
        mode: 'UNLINK'
      })
    }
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