<template>
  <Teleport to="body">
    <!-- ========================================================== -->
    <!-- 1. MODAL: SZYBKIE ZLECENIE ROBOCZE / SZKIC                 -->
    <!-- ========================================================== -->
    <div
      v-if="showDraft"
      @click.self="$emit('close-draft')"
      class="fixed inset-0 z-[2000] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-sans"
    >
      <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-800">
            Szybkie zlecenie robocze (Do wyceny)
          </h3>
          <button type="button" @click="$emit('close-draft')" class="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <form @submit.prevent="submitDraftForm" class="p-6 space-y-4 overflow-y-auto modal-scrollbar bg-slate-50/40">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Klient *</label>
            <input
              v-model="draftForm.client_name"
              list="offersClientsDatalist"
              required
              placeholder="Wybierz z bazy klientów lub wpisz..."
              class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#58b347]"
            />
            <datalist id="offersClientsDatalist">
              <option v-for="c in store.clients" :key="c.id || c.name" :value="c.name" />
            </datalist>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Stacja (QP)</label>
              <input v-model="draftForm.station_qp" type="text" placeholder="np. QP-20536" class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold font-mono focus:outline-none focus:border-[#58b347]" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Lokalizacja</label>
              <input v-model="draftForm.station_location" type="text" placeholder="Miasto, ulica" class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-[#58b347]" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Powiązane zgłoszenie (ID)</label>
              <input v-model="draftForm.ticket_ids" type="text" placeholder="np. 83340 lub EE_014" class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold font-mono focus:outline-none focus:border-[#58b347]" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Zamówienie EEP / AC</label>
              <input v-model="draftForm.eep_order" type="text" placeholder="Opcjonalnie" class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold font-mono focus:outline-none focus:border-[#58b347]" />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Tytuł / Przedmiot prac</label>
            <input v-model="draftForm.project_name" type="text" placeholder="np. Wymiana przewodu CCS" class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-[#58b347]" />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Opis zakresu prac</label>
            <textarea v-model="draftForm.description" rows="2" placeholder="Opis usterki, potrzebnych części..." class="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-[#58b347] resize-none"></textarea>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">Notatka wewnętrzna</label>
            <input v-model="draftForm.internal_notes" type="text" placeholder="Uwagi robocze..." class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold focus:outline-none focus:border-[#58b347]" />
          </div>

          <label class="flex items-center gap-2 text-xs font-extrabold text-violet-700 cursor-pointer">
            <input type="checkbox" v-model="draftForm.is_collective" class="rounded accent-violet-600" />
            <span>Rozliczenie w fakturze zbiorczej</span>
          </label>
        </form>

        <div class="px-6 py-4 border-t border-slate-100 bg-white flex justify-end gap-2.5">
          <button type="button" @click="$emit('close-draft')" class="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
            Anuluj
          </button>
          <button
            type="button"
            :disabled="store.isSaving || !draftForm.client_name.trim()"
            @click="submitDraftForm"
            class="px-5 py-2.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {{ store.isSaving ? 'Zapisywanie...' : 'Zapisz szkic' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- 2. MODAL: WŁĄCZENIE SZKICU DO ISTNIEJĄCEJ OFERTY OES       -->
    <!-- ========================================================== -->
    <div
      v-if="showMerge"
      @click.self="$emit('close-merge')"
      class="fixed inset-0 z-[2120] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 font-sans"
    >
      <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <h3 class="text-xs font-black uppercase tracking-widest">
            Włącz zlecenie robocze do istniejącej oferty OES
          </h3>
          <button type="button" @click="$emit('close-merge')" class="text-slate-400 hover:text-white cursor-pointer">✕</button>
        </div>

        <div class="p-6 space-y-4 overflow-y-auto modal-scrollbar">
          <div v-if="mergeDraftOffer" class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
            <span class="text-slate-400 font-bold uppercase text-[10px] block mb-0.5">Łączona pozycja robocza:</span>
            <span class="font-black text-slate-800">{{ mergeDraftOffer.client_name || 'Brak klienta' }}</span>
            <span v-if="mergeDraftOffer.station_qp" class="ml-2 font-mono font-black text-[#499b3a]">{{ mergeDraftOffer.station_qp }}</span>
            <span v-if="mergeDraftOffer.ticket_ids" class="ml-2 font-mono font-bold text-sky-700">#{{ mergeDraftOffer.ticket_ids }}</span>
          </div>

          <input
            v-model="mergeSearchQuery"
            type="text"
            placeholder="Filtruj oferty docelowe po numerze OES, kliencie lub QP..."
            class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#58b347]"
          />

          <div class="border border-slate-200 rounded-2xl divide-y divide-slate-100 max-h-72 overflow-y-auto modal-scrollbar">
            <div v-if="mergeCandidates.length === 0" class="py-8 text-center text-xs font-bold text-slate-400">
              Brak aktywnych ofert z nadanym numerem OES.
            </div>
            <label
              v-for="cand in mergeCandidates"
              :key="cand.id"
              class="p-3 flex items-center justify-between gap-3 cursor-pointer transition-colors"
              :class="selectedMergeTargetId === cand.id ? 'bg-[#f0f7f1]' : 'hover:bg-slate-50'"
            >
              <div class="flex items-start gap-2.5 min-w-0">
                <input
                  type="radio"
                  name="mergeTargetRadio"
                  :value="cand.id"
                  v-model="selectedMergeTargetId"
                  class="mt-1 accent-[#58b347]"
                />
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-black font-mono text-xs text-slate-800">{{ cand.offer_number }}</span>
                    <span
                      v-if="isSameMergeClient(cand)"
                      class="px-2 py-0.2 rounded-full bg-sky-100 text-sky-800 text-[9.5px] font-black uppercase"
                    >
                      Ten sam klient
                    </span>
                  </div>
                  <div class="text-[11px] text-slate-500 font-semibold truncate mt-0.5">
                    {{ cand.client_name }} • <span class="font-mono text-[#499b3a]">{{ cand.station_qp || '-' }}</span> • {{ cand.offer_date || '-' }}
                  </div>
                </div>
              </div>
              <div class="font-mono font-black text-xs text-emerald-700 shrink-0">
                {{ formatMoney(cand.total_netto) }}
              </div>
            </label>
          </div>
        </div>

        <div class="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2.5">
          <button type="button" @click="$emit('close-merge')" class="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 cursor-pointer">
            Anuluj
          </button>
          <button
            type="button"
            :disabled="!selectedMergeTargetId || store.isSaving"
            @click="confirmMergeOffer"
            class="px-5 py-2 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {{ store.isSaving ? 'Łączenie...' : 'Połącz z wybraną ofertą' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- 3. MODAL: TECZKA SPRAWY Z POZIOMU OFERT                    -->
    <!-- ========================================================== -->
    <div
      v-if="showCaseFolder"
      @click.self="$emit('close-case-folder')"
      class="fixed inset-0 z-[2120] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 font-sans"
    >
      <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div class="px-6 py-4 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div class="min-w-0">
            <h3 class="text-xs font-black uppercase tracking-widest truncate">
              Teczka Sprawy: {{ caseOffer?.offer_number && caseOffer?.offer_number !== '-' ? caseOffer.offer_number : (caseOffer?.client_name || 'Szkic') }}
            </h3>
            <div class="text-[11px] font-mono text-slate-400 truncate mt-0.5">
              {{ caseState.folderName || 'Ładowanie ścieżki na Dysku Google...' }}
            </div>
          </div>
          <button type="button" @click="$emit('close-case-folder')" class="text-slate-400 hover:text-white cursor-pointer shrink-0">✕</button>
        </div>

        <div class="px-6 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between flex-wrap gap-2">
          <input
            ref="caseFileInputRef"
            type="file"
            class="hidden"
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx"
            @change="onCaseFileSelected"
          />
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              :disabled="caseState.uploading"
              @click="triggerCaseUpload('[RAPORT]')"
              class="px-3 py-1.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              + Wgraj Raport
            </button>
            <button
              type="button"
              :disabled="caseState.uploading"
              @click="triggerCaseUpload('[DIAGNOZA]')"
              class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              + Wgraj Załącznik / Zdjęcie
            </button>
          </div>

          <div class="flex items-center gap-2">
            <a
              v-if="caseState.ofertyFolderUrl"
              :href="caseState.ofertyFolderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider"
            >
              Folder Ofert QP
            </a>
            <a
              v-if="caseState.folderUrl"
              :href="caseState.folderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-black uppercase tracking-wider"
            >
              Dysk Google ↗
            </a>
          </div>
        </div>

        <div class="p-6 flex-1 overflow-y-auto modal-scrollbar space-y-2">
          <div v-if="caseState.loading || caseState.uploading" class="py-12 text-center text-xs font-bold text-slate-400 animate-pulse">
            {{ caseState.uploading ? 'Przesyłanie pliku do Teczki Sprawy na Dysku Google...' : 'Pobieranie zawartości teczki z Dysku Google...' }}
          </div>

          <div v-else-if="caseState.error" class="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
            {{ caseState.error }}
          </div>

          <div v-else-if="caseState.files.length === 0" class="py-12 text-center text-xs font-bold text-slate-400">
            Teczka sprawy jest jeszcze pusta.
          </div>

          <div
            v-else
            v-for="f in caseState.files"
            :key="f.id"
            class="p-3 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 flex items-center justify-between gap-3"
          >
            <div class="flex items-center gap-3 min-w-0">
              <img
                v-if="f.thumbUrl"
                :src="f.thumbUrl"
                alt=""
                class="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
              />
              <div
                v-else
                class="w-10 h-10 rounded-lg flex items-center justify-center text-[10px] font-black shrink-0"
                :class="f.category === 'OFERTA' ? 'bg-rose-50 text-rose-700 border border-rose-200' : (f.category === 'RAPORT' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600')"
              >
                {{ f.category }}
              </div>

              <div class="min-w-0">
                <a :href="f.url" target="_blank" rel="noopener noreferrer" class="font-extrabold text-xs text-slate-800 hover:text-[#58b347] truncate block">
                  {{ f.name }}
                </a>
                <div class="text-[10px] font-semibold text-slate-400 mt-0.5">
                  {{ f.category }} • {{ f.updated || '-' }}
                </div>
              </div>
            </div>

            <a
              :href="f.url"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#58b347] text-slate-700 hover:text-[#499b3a] text-[10px] font-black uppercase shrink-0"
            >
              Otwórz
            </a>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useOffersStore } from '../stores/useOffersStore'

const props = defineProps({
  showDraft: Boolean,
  draftPrefill: { type: Object, default: null },
  showMerge: Boolean,
  mergeDraftOffer: { type: Object, default: null },
  showCaseFolder: Boolean,
  caseOffer: { type: Object, default: null }
})

const emit = defineEmits([
  'close-draft', 'draft-saved',
  'close-merge', 'merge-saved',
  'close-case-folder', 'notify'
])

const store = useOffersStore()

const formatMoney = (val) => {
  const num = Number(val) || 0
  return num.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'
}

// 1. Szkic roboczy
const draftForm = ref({
  client_name: '',
  station_qp: '',
  station_location: '',
  ticket_ids: '',
  eep_order: '',
  project_name: '',
  description: '',
  internal_notes: '',
  is_collective: false
})

watch(
  () => props.showDraft,
  (isOpen) => {
    if (!isOpen) return
    const p = props.draftPrefill || {}
    draftForm.value = {
      client_name: p.client_name || '',
      station_qp: p.station_qp || '',
      station_location: p.station_location || '',
      ticket_ids: p.ticket_ids || '',
      eep_order: p.eep_order || '',
      project_name: p.project_name || '',
      description: p.description || '',
      internal_notes: p.internal_notes || '',
      is_collective: false
    }
  }
)

const submitDraftForm = async () => {
  if (!draftForm.value.client_name.trim()) return
  const res = await store.requestOfferFromTicket(draftForm.value)
  if (res && res.success) {
    emit('draft-saved')
    emit('close-draft')
  } else {
    alert(res?.error || 'Nie udało się zapisać szkicu.')
  }
}

// 2. Włączenie szkicu do OES
const mergeSearchQuery = ref('')
const selectedMergeTargetId = ref('')

watch(
  () => props.showMerge,
  (isOpen) => {
    if (!isOpen) return
    mergeSearchQuery.value = ''
    selectedMergeTargetId.value = ''
  }
)

const isSameMergeClient = (cand) => {
  const srcClient = String(props.mergeDraftOffer?.client_name || '').trim().toLowerCase()
  if (!srcClient) return false
  return String(cand.client_name || '').trim().toLowerCase() === srcClient
}

const mergeCandidates = computed(() => {
  const q = mergeSearchQuery.value.toLowerCase().trim()
  const draftId = props.mergeDraftOffer?.id

  const list = (store.offers || []).filter(x =>
    x.id !== draftId &&
    x.offer_number &&
    x.offer_number !== '-' &&
    x.status_offer !== 'ANULOWANE'
  )

  const filtered = q
    ? list.filter(x => `${x.offer_number} ${x.client_name} ${x.station_qp} ${x.offer_date}`.toLowerCase().includes(q))
    : list

  return [...filtered].sort((a, b) => (isSameMergeClient(b) ? 1 : 0) - (isSameMergeClient(a) ? 1 : 0))
})

const confirmMergeOffer = async () => {
  if (!props.mergeDraftOffer || !selectedMergeTargetId.value) return
  const res = await store.mergeOfferIntoExisting(props.mergeDraftOffer.id, selectedMergeTargetId.value)
  if (res && res.success) {
    emit('merge-saved')
    emit('close-merge')
  } else {
    alert(res?.error || 'Nie udało się połączyć ofert.')
  }
}

// 3. Teczka Sprawy Oferty
const caseFileInputRef = ref(null)
const pendingUploadTag = ref('[DIAGNOZA]')
const caseState = ref({
  loading: false,
  uploading: false,
  error: '',
  folderName: '',
  folderUrl: '',
  ofertyFolderUrl: '',
  files: []
})

watch(
  () => [props.showCaseFolder, props.caseOffer?.id],
  async ([isOpen, offId]) => {
    if (!isOpen || !offId) return
    caseState.value = {
      loading: true,
      uploading: false,
      error: '',
      folderName: '',
      folderUrl: '',
      ofertyFolderUrl: '',
      files: []
    }
    const res = await store.fetchOfferCaseFolder(offId)
    caseState.value.loading = false
    if (res && res.success) {
      caseState.value.folderName = res.folderName || ''
      caseState.value.folderUrl = res.folderUrl || ''
      caseState.value.ofertyFolderUrl = res.ofertyFolderUrl || ''
      caseState.value.files = res.files || []
    } else {
      caseState.value.error = res?.error || 'Nie udało się pobrać zawartości teczki.'
    }
  }
)

const triggerCaseUpload = (tag) => {
  pendingUploadTag.value = tag
  if (caseFileInputRef.value) {
    caseFileInputRef.value.value = ''
    caseFileInputRef.value.click()
  }
}

const onCaseFileSelected = (e) => {
  const file = e.target.files?.[0]
  if (!file || !props.caseOffer) return

  caseState.value.uploading = true
  caseState.value.error = ''

  const reader = new FileReader()
  reader.onload = async (ev) => {
    const res = await store.uploadFileToOfferFolder({
      offerId: props.caseOffer.id,
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      base64Data: ev.target.result,
      categoryTag: pendingUploadTag.value
    })
    caseState.value.uploading = false
    if (res && res.success) {
      caseState.value.folderName = res.folderName || caseState.value.folderName
      caseState.value.folderUrl = res.folderUrl || caseState.value.folderUrl
      caseState.value.ofertyFolderUrl = res.ofertyFolderUrl || caseState.value.ofertyFolderUrl
      caseState.value.files = res.files || []
      emit('notify', 'Wgrano plik do Teczki Sprawy!')
    } else {
      caseState.value.error = res?.error || 'Błąd podczas zapisywania pliku na Dysku Google.'
    }
  }
  reader.readAsDataURL(file)
}
</script>

<style scoped>
.modal-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>