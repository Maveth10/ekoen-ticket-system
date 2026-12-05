<template>
  <Teleport to="body">
    <div
      v-if="show"
      :style="accentCssVars"
      class="fixed inset-0 z-[35000] bg-slate-950/70 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-5 font-sans animate-fadeIn"
      @click.self="emit('close')"
    >
      <div
        class="w-full max-w-[1160px] h-[94dvh] sm:h-[min(90vh,860px)] rounded-t-3xl sm:rounded-3xl border shadow-2xl overflow-hidden flex flex-col transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <!-- PASEK GÓRNY MODALA -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div class="min-w-0">
            <h3 class="text-xs sm:text-base font-black uppercase tracking-wider truncate">
              {{ editGroup ? `Edycja Akcji Grupowej ${editGroup.gt_number}` : 'Nowa Akcja Grupowa (GT-XXX)' }}
            </h3>
            <p class="hidden sm:block text-xs text-slate-400 font-medium mt-0.5 truncate">
              Wybierz klienta, model stacji lub adresy, wskaż zespół techników i określ planowany czas wykonania.
            </p>
          </div>
          <button
            type="button"
            @click="emit('close')"
            class="w-9 h-9 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer transition-colors shrink-0"
            :class="isDark ? 'border-slate-700 bg-[#0b1120]' : 'border-slate-200 bg-white'"
          >✕</button>
        </div>

        <!-- MOBILNY PRZEŁĄCZNIK 2 SEKCJI (< 1024px) -->
        <div
          class="lg:hidden px-4 py-2 border-b shrink-0"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div
            class="grid grid-cols-2 p-1 rounded-xl border gap-1"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="mobileGtTab = 'PARAMS'"
              class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="mobileGtTab === 'PARAMS'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              1. Parametry i Zespół
            </button>
            <button
              type="button"
              @click="mobileGtTab = 'STATIONS'"
              class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5"
              :class="mobileGtTab === 'STATIONS'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              <span class="truncate">{{ editGroup ? 'Dopisz stacje' : '2. Wybór stacji' }}</span>
              <span class="px-1.5 py-0.2 rounded-full bg-[var(--acc)] text-white text-[9.5px] font-mono">
                {{ selectedStationsMap.size }}
              </span>
            </button>
          </div>
        </div>

        <!-- WNĘTRZE FORMULARZA: LEWO (PARAMETRY, ZESPÓŁ, MIESIĄCE) | PRAWO (DOBÓR STACJI) -->
        <form @submit.prevent="handleSubmit" class="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div class="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 min-h-0">

            <!-- LEWA KOLUMNA (5/12) -->
            <div class="lg:col-span-5 space-y-4" :class="mobileGtTab !== 'PARAMS' ? 'hidden lg:block' : ''">
              <div
                class="p-4 rounded-2xl border space-y-3.5"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/80 border-slate-200'"
              >
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient *</label>
                    <input
                      v-model="form.client_name"
                      list="gtModalClientSuggestions"
                      @change="onClientChange"
                      type="text"
                      placeholder="np. ORLEN / EKOEN"
                      required
                      class="w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                    <datalist id="gtModalClientSuggestions">
                      <option v-for="cl in uniqueClientNames" :key="cl" :value="cl"></option>
                    </datalist>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Rodzaj akcji</label>
                    <select
                      v-model="form.action_type"
                      class="w-full h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="PRZEGLĄD">Przegląd okresowy</option>
                      <option value="POMIARY UDT">Pomiary UDT</option>
                      <option value="REWORK / HW">Kampania Rework / HW</option>
                      <option value="AKTUALIZACJA SW">Aktualizacja SW</option>
                      <option value="AUDYT / INNE">Audyt / Inna akcja</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa / Temat akcji *</label>
                  <input
                    v-model="form.title"
                    type="text"
                    placeholder="np. Przegląd roczny 100 stacji DC"
                    class="w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <!-- Horyzont czasowy (np. 5 miesięcy) -->
                <div
                  class="p-3.5 rounded-xl border space-y-2.5"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200'"
                >
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)]">
                      Planowany czas wykonania
                    </span>
                    <div class="flex items-center gap-1">
                      <button
                        v-for="mPreset in [1, 2, 3, 5, 6, 12]"
                        :key="mPreset"
                        type="button"
                        @click="setPlannedMonths(mPreset)"
                        class="px-2 py-0.5 rounded-md text-[10px] font-mono font-black border cursor-pointer transition-colors"
                        :class="Number(form.planned_months) === mPreset
                          ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
                          : (isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-600')"
                      >
                        {{ mPreset }}m
                      </button>
                    </div>
                  </div>

                  <div class="grid grid-cols-3 gap-2">
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Miesięcy</span>
                      <input
                        type="number"
                        min="0.5"
                        max="36"
                        step="0.5"
                        v-model.number="form.planned_months"
                        @input="recalcEndDateFromMonths"
                        class="w-full h-8 px-2.5 rounded-lg border font-mono text-xs font-black"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Data startu</span>
                      <input
                        type="date"
                        v-model="form.start_date"
                        @change="recalcEndDateFromMonths"
                        class="w-full h-8 px-2 rounded-lg border font-mono text-[11px] font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Planowany koniec</span>
                      <input
                        type="date"
                        v-model="form.end_date"
                        class="w-full h-8 px-2 rounded-lg border font-mono text-[11px] font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      />
                    </div>
                  </div>
                </div>

                <!-- Zespół techników zaangażowanych w kampanię -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Technicy biorący udział ({{ form.techs.length }})
                    </label>
                    <button
                      type="button"
                      @click="autoPickTechsFromStations"
                      class="text-[10px] font-extrabold text-[var(--acc)] hover:underline cursor-pointer"
                    >
                      + Pobierz opiekunów wybranych stacji
                    </button>
                  </div>

                  <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
                    <button
                      v-for="t in normalizedTechs"
                      :key="t.name"
                      type="button"
                      @click="toggleTech(t.name)"
                      class="px-2.5 py-1 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer transition-all"
                      :class="form.techs.includes(t.name)
                        ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
                        : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
                    >
                      <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: form.techs.includes(t.name) ? '#fff' : t.color }"></span>
                      <span>{{ t.name }}</span>
                    </button>
                  </div>

                  <label v-if="!editGroup" class="flex items-center gap-2 text-[11px] font-bold text-slate-400 cursor-pointer pt-1">
                    <input type="checkbox" v-model="form.autoAssignRegionalTech" class="rounded accent-[var(--acc)]" />
                    <span>Przypisz każdą stację do jej rejonowego technika z Bazy Stacji</span>
                  </label>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Instrukcja / Wytyczne dla serwisu</label>
                  <textarea
                    v-model="form.description"
                    rows="3"
                    placeholder="Zakres czynności wymaganych na każdej stacji w tej akcji..."
                    class="w-full p-2.5 rounded-xl border text-xs font-medium resize-y focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  ></textarea>
                </div>
              </div>
            </div>

            <!-- PRAWA KOLUMNA (7/12): WYBÓR STACJI Z BAZY LUB WKLEJANIE LISTY -->
            <div class="lg:col-span-7 flex-col gap-3 min-h-0" :class="mobileGtTab !== 'STATIONS' ? 'hidden lg:flex' : 'flex'">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="pickerTab = 'BASE'"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase border cursor-pointer transition-colors"
                    :class="pickerTab === 'BASE' ? 'bg-[var(--acc)] text-white border-[var(--acc)]' : (isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600')"
                  >
                    Wybierz z Bazy Stacji
                  </button>
                  <button
                    type="button"
                    @click="pickerTab = 'PASTE'"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase border cursor-pointer transition-colors"
                    :class="pickerTab === 'PASTE' ? 'bg-[var(--acc)] text-white border-[var(--acc)]' : (isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600')"
                  >
                    Wklej listę QP / Adresów
                  </button>
                </div>

                <span class="px-3 py-1 rounded-xl bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] font-mono text-xs font-black">
                  {{ editGroup ? `Nowe stacje do dopisania: ${selectedStationsMap.size}` : `Wybrano stacji: ${selectedStationsMap.size}` }}
                </span>
              </div>

              <!-- Tryb A: Wybór po Kliencie, Modelu i Adresie -->
              <div v-if="pickerTab === 'BASE'" class="flex-1 flex flex-col gap-2.5 min-h-0">
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    v-model="stFilter.client"
                    class="h-9 px-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    <option value="ALL">Wszyscy klienci</option>
                    <option v-for="cl in uniqueClientNames" :key="cl" :value="cl">{{ cl }}</option>
                  </select>

                  <select
                    v-model="stFilter.model"
                    class="h-9 px-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    <option value="ALL">Wszystkie modele stacji</option>
                    <option v-for="md in uniqueStationModels" :key="md" :value="md">{{ md }}</option>
                  </select>

                  <input
                    v-model="stFilter.q"
                    type="text"
                    placeholder="Filtruj po mieście, ulicy lub QP..."
                    class="h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-400 font-bold">Pasujących w bazie: {{ filteredStations.length }}</span>
                  <div class="flex gap-3">
                    <button type="button" @click="selectAllFiltered" class="font-black text-[var(--acc)] hover:underline cursor-pointer">
                      + Zaznacz wszystkie widoczne ({{ filteredStations.length }})
                    </button>
                    <button v-if="selectedStationsMap.size > 0" type="button" @click="selectedStationsMap = new Map()" class="font-bold text-rose-500 hover:underline cursor-pointer">
                      Wyczyść zaznaczenie
                    </button>
                  </div>
                </div>

                <div
                  class="flex-1 rounded-2xl border overflow-y-auto max-h-[380px] divide-y"
                  :class="isDark ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                >
                  <div v-if="filteredStations.length === 0" class="p-8 text-center text-xs font-bold text-slate-400">
                    Brak stacji spełniających kryteria — przełącz wyżej na „Wklej listę QP / Adresów”, aby dodać stacje ręcznie.
                  </div>

                  <label
                    v-for="st in filteredStations.slice(0, 350)"
                    :key="st.qp"
                    class="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs cursor-pointer hover:bg-[var(--acc-soft)] transition-colors"
                  >
                    <div class="flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        :checked="selectedStationsMap.has(st.qp)"
                        @change="togglePickStation(st)"
                        class="w-4 h-4 rounded accent-[var(--acc)]"
                      />
                      <span class="font-mono font-black text-[var(--acc)] shrink-0">{{ st.qp }}</span>
                      <span class="font-bold truncate">{{ st.client }}</span>
                      <span class="text-slate-400 truncate">{{ [st.city, st.street].filter(Boolean).join(', ') }}</span>
                    </div>
                    <span class="text-[10.5px] font-mono text-slate-400 shrink-0">{{ st.model }}</span>
                  </label>
                </div>
              </div>

              <!-- Tryb B: Masowe wklejanie z Excela / maila -->
              <div v-else class="flex-1 flex flex-col gap-3">
                <p class="text-xs text-slate-400 font-medium">
                  Wklej kody stacji <strong>QP</strong> (po jednym w wierszu) albo wiersze z adresem np. <code class="font-mono">QP-14991; Wrocław; ul. Legnicka 58</code>:
                </p>
                <textarea
                  v-model="pasteRawText"
                  rows="11"
                  placeholder="QP-10288&#10;QP-14991&#10;QP-20536; Warszawa; ul. Żelazna 51"
                  class="w-full flex-1 p-3.5 rounded-2xl border font-mono text-xs focus:outline-none focus:border-[var(--acc)]"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                ></textarea>
                <button
                  type="button"
                  @click="parsePastedStations"
                  class="self-start px-4 py-2 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer hover:brightness-95"
                >
                  + Rozpoznaj i dodaj stacje do wyboru
                </button>
              </div>
            </div>

          </div>

          <!-- PASEK DOLNY MODALA -->
          <div
            class="px-4 sm:px-6 py-3.5 sm:py-4 border-t flex items-center justify-between gap-2.5 shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
            style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
          >
            <span class="hidden sm:inline text-xs font-bold text-slate-400">
              {{ editGroup
                ? `Zapiszesz parametry akcji ${editGroup.gt_number}${selectedStationsMap.size ? ` + dopiszesz ${selectedStationsMap.size} stacji` : ''}`
                : `Zostanie utworzona główna akcja GT oraz ${selectedStationsMap.size} zleceń podrzędnych`
              }}
            </span>
            <div class="flex items-center gap-2.5 w-full sm:w-auto justify-end ml-auto">
              <button
                type="button"
                @click="emit('close')"
                class="px-4 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
              >
                Anuluj
              </button>
              <button
                type="submit"
                :disabled="isSubmitting || (!editGroup && selectedStationsMap.size === 0)"
                class="flex-1 sm:flex-initial px-5 sm:px-6 py-2.5 rounded-xl bg-[var(--acc)] hover:brightness-95 disabled:opacity-45 text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-md"
              >
                {{ isSubmitting ? 'Zapisywanie...' : (editGroup ? 'Zapisz zmiany' : `Utwórz Akcję GT (${selectedStationsMap.size})`) }}
              </button>
            </div>
          </div>
        </form>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useGroupTicketsStore } from '../stores/useGroupTicketsStore'
import { useModalIntelligence, normalizeShortQp } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const props = defineProps({
  show: { type: Boolean, default: false },
  editGroup: { type: Object, default: null },
  stationsPool: { type: Array, default: () => [] },
  clientsPool: { type: Array, default: () => [] },
  techsPool: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'saved'])

const gtStore = useGroupTicketsStore()
const { isDark, accentCssVars } = useModalIntelligence()

const isSubmitting = ref(false)
const mobileGtTab = ref('PARAMS')
const pickerTab = ref('BASE')
const pasteRawText = ref('')
const selectedStationsMap = ref(new Map())
const stFilter = reactive({ client: 'ALL', model: 'ALL', q: '' })

const todayIso = () => new Date().toISOString().slice(0, 10)
const calcEndIso = (startIso, months) => {
  const d = new Date(`${startIso || todayIso()}T12:00:00`)
  d.setMonth(d.getMonth() + Math.max(1, Math.round(Number(months) || 1)))
  return d.toISOString().slice(0, 10)
}

const form = reactive({
  client_name: '',
  action_type: 'PRZEGLĄD',
  title: '',
  planned_months: 3,
  start_date: todayIso(),
  end_date: calcEndIso(todayIso(), 3),
  techs: [],
  autoAssignRegionalTech: true,
  description: ''
})

const normalizedStations = computed(() => {
  const map = new Map()
  ;(props.stationsPool || []).forEach((s) => {
    const qp = normalizeShortQp(s.public_id || s.id)
    if (!qp) return
    map.set(qp, {
      qp,
      station_qp: qp,
      client: String(s.client_name || s.client_id || 'EKOEN').trim(),
      client_name: String(s.client_name || s.client_id || 'EKOEN').trim(),
      city: String(s.city || '').trim(),
      street: [s.street, s.street_number].filter(Boolean).join(' ').trim(),
      model: String(s.model || '').trim(),
      technician_id: formatAccountName(s.technician_id || '')
    })
  })
  return Array.from(map.values())
})

const normalizedTechs = computed(() => {
  const map = new Map()
  ;(props.techsPool || []).forEach((t) => {
    const nm = formatAccountName(t?.name || t)
    if (!nm) return
    map.set(nm.toLowerCase(), { name: nm, color: t?.zone_color || t?.color || '#58b347' })
  })
  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'pl'))
})

const uniqueClientNames = computed(() => {
  const s = new Set()
  normalizedStations.value.forEach(x => { if (x.client) s.add(x.client) })
  ;(props.clientsPool || []).forEach(c => { if (c?.name) s.add(c.name) })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const uniqueStationModels = computed(() => {
  const s = new Set()
  normalizedStations.value.forEach((x) => {
    if (stFilter.client !== 'ALL' && x.client !== stFilter.client) return
    if (x.model && x.model !== '-') s.add(x.model)
  })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const filteredStations = computed(() => {
  const q = stFilter.q.trim().toLowerCase()
  const existingInEdit = new Set((props.editGroup?.items || []).map(i => String(i.station_qp || '').toUpperCase()))
  return normalizedStations.value.filter((x) => {
    if (props.editGroup && existingInEdit.has(x.qp.toUpperCase())) return false
    if (stFilter.client !== 'ALL' && x.client !== stFilter.client) return false
    if (stFilter.model !== 'ALL' && x.model !== stFilter.model) return false
    if (q && !`${x.qp} ${x.city} ${x.street} ${x.model} ${x.client}`.toLowerCase().includes(q)) return false
    return true
  })
})

watch(() => props.show, (open) => {
  if (!open) return
  mobileGtTab.value = 'PARAMS'
  selectedStationsMap.value = new Map()
  pasteRawText.value = ''
  pickerTab.value = 'BASE'

  if (props.editGroup) {
    const g = props.editGroup
    form.client_name = g.client_name || ''
    form.action_type = g.action_type || 'PRZEGLĄD'
    form.title = g.title || ''
    form.planned_months = Number(g.planned_months) || 3
    form.start_date = g.start_date || todayIso()
    form.end_date = g.end_date || calcEndIso(form.start_date, form.planned_months)
    form.techs = [...(g.techs || [])]
    form.description = g.description || ''
    stFilter.client = g.client_name && uniqueClientNames.value.includes(g.client_name) ? g.client_name : 'ALL'
  } else {
    form.client_name = ''
    form.action_type = 'PRZEGLĄD'
    form.title = ''
    form.planned_months = 3
    form.start_date = todayIso()
    form.end_date = calcEndIso(todayIso(), 3)
    form.techs = []
    form.autoAssignRegionalTech = true
    form.description = ''
    stFilter.client = 'ALL'
    stFilter.model = 'ALL'
    stFilter.q = ''
  }
})

const recalcEndDateFromMonths = () => {
  form.end_date = calcEndIso(form.start_date, form.planned_months)
}

const setPlannedMonths = (m) => {
  form.planned_months = m
  recalcEndDateFromMonths()
}

const onClientChange = () => {
  if (form.client_name && uniqueClientNames.value.includes(form.client_name)) {
    stFilter.client = form.client_name
  }
}

const toggleTech = (name) => {
  const idx = form.techs.indexOf(name)
  if (idx > -1) form.techs.splice(idx, 1)
  else form.techs.push(name)
}

const togglePickStation = (st) => {
  const next = new Map(selectedStationsMap.value)
  if (next.has(st.qp)) next.delete(st.qp)
  else next.set(st.qp, st)
  selectedStationsMap.value = next
}

const selectAllFiltered = () => {
  const next = new Map(selectedStationsMap.value)
  filteredStations.value.forEach(st => next.set(st.qp, st))
  selectedStationsMap.value = next
}

const autoPickTechsFromStations = () => {
  const set = new Set(form.techs)
  selectedStationsMap.value.forEach((st) => {
    if (st.technician_id) {
      st.technician_id.split(',').map(x => x.trim()).filter(Boolean).forEach(nm => set.add(nm))
    }
  })
  form.techs = Array.from(set)
}

const parsePastedStations = () => {
  const lines = pasteRawText.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (!lines.length) return
  const byQp = new Map(normalizedStations.value.map(s => [s.qp.toUpperCase(), s]))
  const next = new Map(selectedStationsMap.value)

  lines.forEach((line) => {
    const parts = line.split(/[;|\t]+/).map(s => s.trim())
    const qpMatch = parts[0].match(/(QP-\d+|ST-\d+|\b\d{3,6}\b)/i)
    const qp = qpMatch
      ? (/^\d+$/.test(qpMatch[1]) ? `QP-${qpMatch[1]}` : qpMatch[1].toUpperCase())
      : parts[0].toUpperCase().slice(0, 24)
    if (!qp) return

    const baseHit = byQp.get(qp)
    if (baseHit) {
      next.set(qp, baseHit)
    } else {
      next.set(qp, {
        qp,
        station_qp: qp,
        client: form.client_name || 'EKOEN',
        client_name: form.client_name || 'EKOEN',
        city: parts[1] || '',
        street: parts[2] || '',
        model: '',
        technician_id: ''
      })
    }
  })

  selectedStationsMap.value = next
  pasteRawText.value = ''
  pickerTab.value = 'BASE'
}

const handleSubmit = async () => {
  if (isSubmitting.value) return
  isSubmitting.value = true
  try {
    const pickedList = Array.from(selectedStationsMap.value.values()).map(st => ({
      ...st,
      technician_id: form.autoAssignRegionalTech ? (st.technician_id || '').split(',')[0].trim() : ''
    }))

    if (props.editGroup) {
      await gtStore.updateGroupHeader({
        id: props.editGroup.id,
        client_name: form.client_name || 'EKOEN',
        action_type: form.action_type,
        title: form.title || `Akcja serwisowa ${props.editGroup.gt_number}`,
        planned_months: form.planned_months,
        start_date: form.start_date,
        end_date: form.end_date,
        techs: form.techs,
        description: form.description,
        extra_stations: pickedList
      })
      emit('saved', { mode: 'edit', gtNumber: props.editGroup.gt_number, id: props.editGroup.id })
      emit('close')
      return
    }

    if (pickedList.length === 0) return
    if (form.techs.length === 0 && form.autoAssignRegionalTech) {
      autoPickTechsFromStations()
    }

    const res = await gtStore.createGroupAction({
      client_name: form.client_name || pickedList[0]?.client_name || 'EKOEN',
      action_type: form.action_type,
      title: form.title || `${form.action_type} — ${form.client_name || 'Sieć stacji'} (${pickedList.length} stacji)`,
      planned_months: form.planned_months,
      start_date: form.start_date,
      end_date: form.end_date,
      techs: form.techs,
      description: form.description,
      stations: pickedList
    })

    emit('saved', { mode: 'create', gtNumber: res?.group?.gt_number || 'GT', id: res?.group?.id || '', count: pickedList.length })
    emit('close')
  } finally {
    isSubmitting.value = false
  }
}
</script>