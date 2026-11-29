<template>
  <Teleport to="body">
    <div
      v-if="show"
      @click.self="$emit('close')"
      class="fixed inset-0 z-[2100] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 font-sans"
    >
      <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden flex flex-col">
        <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 class="text-sm font-black uppercase tracking-widest text-slate-800">
              {{ readonly ? 'Szczegóły prośby o ofertę' : 'Prośba o przygotowanie oferty' }}
            </h3>
            <p class="text-[11px] font-bold text-slate-400 mt-0.5">
              Zgłoszenie <span class="font-mono text-slate-600">#{{ meta.primaryId }}</span>
              <span v-if="meta.qp"> • <span class="font-mono text-[#58b347]">{{ meta.qp }}</span></span>
            </p>
          </div>
          <button type="button" @click="$emit('close')" class="p-1.5 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <form @submit.prevent="handleSubmit" class="p-6 space-y-4 bg-slate-50/40">
          <div class="grid grid-cols-2 gap-3 text-xs">
            <div class="p-3 rounded-xl bg-white border border-slate-200">
              <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Klient</div>
              <div class="font-extrabold text-slate-800 mt-0.5 truncate">{{ meta.clientName || 'Brak danych' }}</div>
            </div>
            <div class="p-3 rounded-xl bg-white border border-slate-200">
              <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Stacja / Lokalizacja</div>
              <div class="font-extrabold text-slate-800 mt-0.5 truncate">{{ meta.qp || '-' }} {{ meta.location ? '• ' + meta.location : '' }}</div>
            </div>
          </div>

          <div v-if="!readonly" class="flex flex-wrap gap-1.5">
            <button
              v-for="tag in QUICK_REASONS"
              :key="tag"
              type="button"
              @click="form.project_name = meta.qp ? `${tag} — ${meta.qp}` : tag"
              class="text-[10px] font-extrabold px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-violet-300 hover:bg-violet-50 text-slate-600 hover:text-violet-700 transition-colors cursor-pointer"
            >
              + {{ tag }}
            </button>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Temat / zakres do wyceny *</label>
            <input
              v-model="form.project_name"
              :readonly="readonly"
              type="text"
              required
              placeholder="np. Wymiana wtyczki CCS2 + pomiary"
              class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#58b347] read-only:bg-slate-100"
            />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-500 mb-1">Szczegóły, diagnoza i potrzebne części *</label>
            <textarea
              v-model="form.description"
              :readonly="readonly"
              rows="4"
              required
              placeholder="Opisz co trzeba wycenić (części, roboczogodziny, podnośnik, ponowny dojazd)..."
              class="w-full p-3 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:border-[#58b347] resize-none read-only:bg-slate-100"
            ></textarea>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">Uwagi dla biura (opcjonalnie)</label>
            <input
              v-model="form.internal_notes"
              :readonly="readonly"
              type="text"
              placeholder="np. Pilne — stacja całkowicie wyłączona"
              class="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:border-[#58b347] read-only:bg-slate-100"
            />
          </div>
        </form>

        <div class="px-6 py-4 border-t border-slate-100 bg-white flex justify-end gap-2.5">
          <button type="button" @click="$emit('close')" class="px-5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer">
            {{ readonly ? 'Zamknij' : 'Anuluj' }}
          </button>
          <button
            v-if="!readonly"
            type="button"
            :disabled="isSubmitting || !form.project_name.trim()"
            @click="handleSubmit"
            class="px-5 py-2.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {{ isSubmitting ? 'Wysyłanie...' : 'Wyślij prośbę do wyceny' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch } from 'vue'

const QUICK_REASONS = ['Uszkodzenie mech.', 'Kabel / wtyczka', 'Pogwarancyjne', 'Modernizacja']

const props = defineProps({
  show: Boolean,
  readonly: Boolean,
  isSubmitting: Boolean,
  meta: { type: Object, default: () => ({}) },
  initialData: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['close', 'submit'])

const form = ref({
  project_name: '',
  description: '',
  internal_notes: ''
})

watch(
  () => props.show,
  (isOpen) => {
    if (isOpen) {
      form.value = {
        project_name: props.initialData?.project_name || '',
        description: props.initialData?.description || '',
        internal_notes: props.initialData?.internal_notes || ''
      }
    }
  }
)

const handleSubmit = () => {
  if (props.readonly || !form.value.project_name.trim()) return
  emit('submit', { ...form.value })
}
</script>