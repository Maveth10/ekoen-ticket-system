<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      class="fixed inset-0 z-[36400] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <!-- Nagłówek -->
        <div
          class="px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{
                backgroundColor: `${activeAccentHex}18`,
                borderColor: `${activeAccentHex}35`,
                color: activeAccentHex
              }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                {{ readonly ? 'Szczegóły prośby o ofertę' : 'Prośba o przygotowanie oferty' }}
              </h3>
              <p class="text-[11px] font-bold text-slate-400 mt-0.5 truncate">
                Zgłoszenie <span class="font-mono" :class="isDark ? 'text-slate-200' : 'text-slate-600'">#{{ meta.primaryId }}</span>
                <span v-if="meta.qp"> • <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ meta.qp }}</span></span>
                <span v-if="detectedStationModel" class="text-slate-400"> • {{ detectedStationModel }}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- Ciało formularza -->
        <form
          @submit.prevent="handleSubmit"
          class="p-6 space-y-4 overflow-y-auto req-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- Kontekst Klienta i Stacji z automatycznym dociągnięciem z bazy QP -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div
              class="p-3 rounded-2xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Klient / Operator</div>
              <div class="font-extrabold mt-0.5 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ resolvedClientLabel }}
              </div>
            </div>
            <div
              class="p-3 rounded-2xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Obiekt i Model Ładowarki</div>
              <div class="font-extrabold mt-0.5 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ [meta.qp || 'Bez numeru QP', detectedStationModel, resolvedLocation].filter(Boolean).join(' • ') }}
              </div>
            </div>
          </div>

          <!-- Szybkie szablony tematu (Ekoenergetyka) -->
          <div v-if="!readonly" class="space-y-1.5">
            <div class="text-[9.5px] font-black uppercase tracking-widest text-slate-400">Szybki wybór tematu wyceny</div>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="tag in QUICK_REASONS"
                :key="tag"
                type="button"
                @click="applyQuickReason(tag)"
                class="req-chip text-[10px] font-extrabold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
              >
                + {{ tag }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Temat / zakres do wyceny *</label>
            <input
              ref="subjectInputRef"
              v-model="form.project_name"
              :readonly="readonly"
              @keydown.ctrl.enter.prevent="handleSubmit"
              type="text"
              required
              placeholder="np. Wymiana przewodu CCS2 + pomiary — Axon Easy"
              class="req-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
              :class="[
                isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800',
                readonly ? 'opacity-80 cursor-default' : ''
              ]"
            />
          </div>

          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Szczegóły, diagnoza i potrzebne części *</label>
            </div>
            <textarea
              v-model="form.description"
              :readonly="readonly"
              @keydown.ctrl.enter.prevent="handleSubmit"
              rows="4"
              required
              placeholder="Opisz zakres do wyceny (części, roboczogodziny, dojazd, pomiary)..."
              class="req-input w-full p-3 rounded-xl border text-xs font-medium focus:outline-none resize-none transition-colors req-scrollbar"
              :class="[
                isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700',
                readonly ? 'opacity-80 cursor-default' : ''
              ]"
            ></textarea>

            <!-- Szybkie dopisywanie usług z Cennika Ofert -->
            <div v-if="!readonly && quickCatalogServices.length > 0" class="flex flex-wrap gap-1.5 mt-2">
              <button
                v-for="srv in quickCatalogServices"
                :key="srv.id"
                type="button"
                @click="appendServiceToDescription(srv)"
                class="text-[9.5px] font-bold px-2 py-0.5 rounded-md border transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-600' : 'bg-white border-slate-200/80 text-slate-500 hover:text-slate-800 hover:border-slate-300'"
                title="Dopisz pozycję z cennika do opisu wyceny"
              >
                + {{ srv.name }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1.5">Uwagi wewnętrzne dla biura (opcjonalnie)</label>
            <input
              v-model="form.internal_notes"
              :readonly="readonly"
              @keydown.ctrl.enter.prevent="handleSubmit"
              type="text"
              placeholder="np. Pilne — stacja wyłączona z użytku, klient prosi o wycenę dziś"
              class="req-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
              :class="[
                isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700',
                readonly ? 'opacity-80 cursor-default' : ''
              ]"
            />
          </div>
        </form>

        <!-- Stopka -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-t flex justify-end gap-2 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            type="button"
            @click="$emit('close')"
            class="px-5 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            {{ readonly ? 'Zamknij' : 'Anuluj' }}
          </button>

          <button
            v-if="!readonly"
            type="button"
            :disabled="isSubmitting || !form.project_name.trim()"
            @click="handleSubmit"
            class="px-6 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-45 hover:brightness-95 transition-all"
            :style="{ backgroundColor: activeAccentHex }"
          >
            {{ isSubmitting ? 'Wysyłanie...' : 'Wyślij prośbę do wyceny' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const QUICK_REASONS = [
  'Wymiana przewodu CCS2',
  'Uszkodzenie mechaniczne',
  'Serwis pogwarancyjny',
  'Moduł mocy / elektronika',
  'Przegląd roczny + pomiary',
  'Modernizacja stacji'
]

const props = defineProps({
  show: Boolean,
  readonly: Boolean,
  isSubmitting: Boolean,
  meta: { type: Object, default: () => ({}) },
  initialData: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['close', 'submit'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const offersStore = useOffersStore()
const { isDark, primaryColor } = useTheme()
const { ensureReferenceData, findStationByQp } = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({
  '--req-accent': activeAccentHex.value,
  '--req-accent-soft': `${activeAccentHex.value}16`
}))

const subjectInputRef = ref(null)
const form = ref({
  project_name: '',
  description: '',
  internal_notes: ''
})

// Automatyczne wzbogacenie danych z bazy stacji po numerze QP
const matchedStation = computed(() => findStationByQp(props.meta?.qp))

const detectedStationModel = computed(() => {
  const m = matchedStation.value?.model
  return (m && m !== '-') ? m : ''
})

const resolvedClientLabel = computed(() =>
  props.meta?.clientName || matchedStation.value?.clientName || 'EKOEN'
)

const resolvedLocation = computed(() =>
  props.meta?.location || matchedStation.value?.location || ''
)

const quickCatalogServices = computed(() =>
  (offersStore.catalog || []).slice(0, 5)
)

const applyQuickReason = (tag) => {
  const suffixParts = [props.meta?.qp, detectedStationModel.value].filter(Boolean)
  form.value.project_name = suffixParts.length ? `${tag} — ${suffixParts.join(' • ')}` : tag
}

const appendServiceToDescription = (srv) => {
  const line = `• ${srv.name}`
  if (form.value.description.includes(srv.name)) return
  form.value.description = form.value.description.trim()
    ? `${form.value.description.trim()}\n${line}`
    : line
}

watch(
  () => props.show,
  (isOpen) => {
    if (!isOpen) return
    ensureReferenceData()
    form.value = {
      project_name: props.initialData?.project_name || '',
      description: props.initialData?.description || '',
      internal_notes: props.initialData?.internal_notes || ''
    }
    if (!props.readonly) {
      nextTick(() => subjectInputRef.value?.focus())
    }
  }
)

const handleSubmit = () => {
  if (props.readonly || !form.value.project_name.trim()) return
  emit('submit', { ...form.value })
}

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}
const handleReqMobileBack = (e) => {
  if (props.show) {
    e.preventDefault()
    emit('close')
  }
}
onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleReqMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleReqMobileBack)
})
</script>

<style scoped>
.req-input:focus {
  border-color: var(--req-accent);
}
.req-chip:hover {
  border-color: var(--req-accent);
  background-color: var(--req-accent-soft);
  color: var(--req-accent);
}
.req-scrollbar::-webkit-scrollbar { width: 5px; }
.req-scrollbar::-webkit-scrollbar-track { background: transparent; }
.req-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>