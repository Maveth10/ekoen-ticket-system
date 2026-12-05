<template>
  <Teleport to="body">
    <div
      v-if="show && group"
      :style="accentCssVars"
      class="fixed inset-0 z-[35500] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      @click.self="emit('close')"
    >
      <div
        class="w-full max-w-[540px] max-h-[92dvh] rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden flex flex-col transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div class="min-w-0">
            <h3 class="text-xs sm:text-sm font-black uppercase tracking-wider truncate">
              Edycja masowa stacji — {{ group.gt_number }}
            </h3>
            <p class="text-[10.5px] sm:text-[11px] text-slate-400 font-semibold mt-0.5 truncate">
              Wprowadź zmiany dla wybranych stacji lub całej akcji.
            </p>
          </div>
          <button type="button" @click="emit('close')" class="w-9 h-9 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer shrink-0" :class="isDark ? 'border-slate-700 bg-slate-900' : 'border-slate-200 bg-white'">✕</button>
        </div>

        <form
          @submit.prevent="submitBulk"
          class="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1"
          style="padding-bottom: max(1rem, env(safe-area-inset-bottom, 0px));"
        >
          <!-- Zakres masowej operacji -->
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              :disabled="selectedItemIds.length === 0"
              @click="applyToAll = false"
              class="p-2.5 rounded-xl border text-xs font-extrabold cursor-pointer disabled:opacity-40 transition-all"
              :class="!applyToAll
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (isDark ? 'border-slate-800 bg-[#0b1120] text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-600')"
            >
              Zaznaczone stacje ({{ selectedItemIds.length }})
            </button>
            <button
              type="button"
              @click="applyToAll = true"
              class="p-2.5 rounded-xl border text-xs font-extrabold cursor-pointer transition-all"
              :class="applyToAll
                ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)]'
                : (isDark ? 'border-slate-800 bg-[#0b1120] text-slate-400' : 'border-slate-200 bg-slate-50 text-slate-600')"
            >
              Cała akcja ({{ (group.items || []).length }} stacji)
            </button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status stacji</label>
              <select
                v-model="draft.status"
                class="w-full h-10 px-3 rounded-xl border text-xs font-bold cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="">— Bez zmian —</option>
                <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                <option value="Oczekuje na części">Oczekuje na części</option>
                <option value="Wykonano">Wykonano</option>
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Przypisz serwisanta</label>
              <select
                v-model="draft.tech"
                class="w-full h-10 px-3 rounded-xl border text-xs font-bold cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="__KEEP__">— Bez zmian —</option>
                <option value="">Wyczyść technika</option>
                <option v-for="t in techNames" :key="t" :value="t">{{ t }}</option>
              </select>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between mb-1">
              <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">Wspólna notatka / komentarz</label>
              <select
                v-model="draft.noteMode"
                class="text-[10px] font-bold bg-transparent border-0 outline-none text-[var(--acc)] cursor-pointer"
              >
                <option value="APPEND">Dopisz do istniejących</option>
                <option value="REPLACE">Zastąp notatkę</option>
              </select>
            </div>
            <textarea
              v-model="draft.note"
              rows="3"
              placeholder="Wpisz treść notatki dla zaznaczonych stacji..."
              class="w-full p-3 rounded-xl border text-xs font-medium resize-y focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
            ></textarea>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Flaga: Wymaga uwagi (★)</label>
            <select
              v-model="draft.attention"
              class="w-full h-10 px-3 rounded-xl border text-xs font-bold cursor-pointer"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            >
              <option value="__KEEP__">— Bez zmian —</option>
              <option value="ACTIVE">★ Oznacz: Wymaga uwagi</option>
              <option value="">Wyczyść flagę uwagi</option>
            </select>
          </div>

          <div class="pt-3 border-t flex justify-end gap-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
            <button type="button" @click="emit('close')" class="px-4 py-2.5 rounded-xl border text-xs font-extrabold uppercase cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">
              Anuluj
            </button>
            <button type="submit" class="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-sm">
              Zapisz dla {{ applyToAll ? (group.items || []).length : selectedItemIds.length }} stacji
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useGroupTicketsStore } from '../stores/useGroupTicketsStore'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const props = defineProps({
  show: { type: Boolean, default: false },
  group: { type: Object, default: null },
  selectedItemIds: { type: Array, default: () => [] },
  techNames: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'saved'])

const gtStore = useGroupTicketsStore()
const { isDark, accentCssVars } = useModalIntelligence()

const applyToAll = ref(false)
const draft = reactive({
  status: '',
  tech: '__KEEP__',
  note: '',
  noteMode: 'APPEND',
  attention: '__KEEP__'
})

watch(() => props.show, (open) => {
  if (!open) return
  applyToAll.value = props.selectedItemIds.length === 0
  draft.status = ''
  draft.tech = '__KEEP__'
  draft.note = ''
  draft.noteMode = 'APPEND'
  draft.attention = '__KEEP__'
})

const submitBulk = async () => {
  if (!props.group) return
  const count = applyToAll.value ? (props.group.items || []).length : props.selectedItemIds.length
  await gtStore.bulkUpdateMaluchy({
    gt_id: props.group.id,
    apply_to_all: applyToAll.value,
    item_ids: props.selectedItemIds,
    ticket_status: draft.status || undefined,
    technician_id: draft.tech,
    note_text: draft.note.trim() || undefined,
    note_mode: draft.noteMode,
    attention_status: draft.attention,
    attention_note: draft.attention === 'ACTIVE' ? (draft.note.trim() || 'Wymaga weryfikacji') : (draft.attention === '' ? '' : undefined)
  })
  emit('saved', count)
  emit('close')
}
</script>