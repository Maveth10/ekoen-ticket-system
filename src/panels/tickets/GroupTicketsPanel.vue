<template>
  <div v-if="groups.length > 0" class="px-4 sm:px-6 lg:px-8 pt-2 pb-3 space-y-3">

    <!-- LISTA AKCJI GRUPOWYCH (GT-001...) W ZAKŁADCE EKOEN -->
    <div class="space-y-3">
      <div
        v-for="grp in groups"
        :key="grp.id"
        class="rounded-2xl border shadow-sm overflow-hidden transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
      >
        <!-- NAGŁÓWEK AKCJI GRUPOWEJ -->
        <div
          @click="toggleExpandGroup(grp.id)"
          class="p-5 cursor-pointer transition-colors hover:bg-[var(--acc-soft)]"
          :class="expandedGroupIds.includes(grp.id) ? (isDark ? 'border-b border-slate-800 bg-[#0b1120]/60' : 'border-b border-slate-200 bg-slate-50/80') : ''"
        >
          <div class="flex flex-wrap items-start justify-between gap-4">

            <div class="space-y-2 min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  @click.stop="emit('copy', grp.gt_number)"
                  class="px-2.5 py-1 rounded-lg bg-[var(--acc)] text-white font-mono text-xs font-black tracking-wider shadow-2xs hover:brightness-95"
                  title="Kopiuj kod akcji GT"
                >
                  {{ grp.gt_number }}
                </span>

                <span class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase border" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                  {{ grp.action_type }}
                </span>

                <span class="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                  {{ grp.client_name || 'EKOEN' }}
                </span>

                <span
                  class="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-black border"
                  :class="isDark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-800 border-violet-200'"
                >
                  ⏳ {{ grp.planned_months }} mies. ({{ formatDateShort(grp.start_date) }} → {{ formatDateShort(grp.end_date) }})
                </span>

                <select
                  v-if="canManageCampaigns"
                  :value="grp.status"
                  @click.stop
                  @change="changeGroupStatus(grp, $event.target.value)"
                  class="h-7 px-2.5 rounded-lg border text-[10px] font-black uppercase cursor-pointer"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  <option value="W REALIZACJI">W realizacji</option>
                  <option value="WSTRZYMANA">Wstrzymana</option>
                  <option value="ZAKOŃCZONA">Zakończona</option>
                </select>
              </div>

              <h3 class="text-sm sm:text-base font-black leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-900'">
                {{ grp.title }}
              </h3>

              <!-- Zaangażowani technicy -->
              <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span class="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">Zespół:</span>
                <span
                  v-for="tName in getGroupParticipatingTechs(grp)"
                  :key="tName"
                  class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border flex items-center gap-1.5"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                >
                  <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: getTechColor(tName) }"></span>
                  <span>{{ tName }}</span>
                </span>
                <span v-if="getGroupParticipatingTechs(grp).length === 0" class="text-[10.5px] italic text-slate-400">
                  Brak przypisanych techników
                </span>
              </div>
            </div>

            <!-- Postęp i przyciski akcji Grubaska -->
            <div class="flex flex-col sm:items-end gap-2.5 shrink-0 w-full sm:w-auto" @click.stop>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2.5 py-1 rounded-xl border text-[11px] font-mono font-black" :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'">
                  📦 {{ getGroupStats(grp).done }} / {{ getGroupStats(grp).total }} stacji ({{ getGroupStats(grp).pct }}%)
                  <span v-if="getGroupStats(grp).isFiltered" class="text-[var(--acc)] ml-1">• z {{ getGroupStats(grp).fullTotal }}</span>
                </span>

                <span
                  v-if="getGroupStats(grp).attn > 0"
                  class="px-2.5 py-1 rounded-xl bg-rose-500/15 text-rose-500 border border-rose-500/35 text-[10.5px] font-mono font-black"
                >
                  ★ {{ getGroupStats(grp).attn }} uwag
                </span>

                <span class="px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/35 text-[10.5px] font-mono font-black">
                  📄 {{ getGroupStats(grp).pdfs }} PDF
                </span>
              </div>

              <div class="w-full sm:w-64 h-2 rounded-full overflow-hidden" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'">
                <div class="h-full bg-[var(--acc)] transition-all duration-300" :style="{ width: `${getGroupStats(grp).pct}%` }"></div>
              </div>

              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  v-if="canManageCampaigns"
                  type="button"
                  @click="openBulkModal(grp)"
                  class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  :class="getSelectedIdsInGroup(grp.id).length > 0
                    ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
                    : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200 hover:border-[var(--acc)]' : 'bg-white border-slate-200 text-slate-700 hover:border-[var(--acc)]')"
                >
                  ✎ Edycja masowa{{ getSelectedIdsInGroup(grp.id).length ? ` (${getSelectedIdsInGroup(grp.id).length})` : '' }}
                </button>

                <a
                  v-if="grp.folder_url"
                  :href="grp.folder_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1 transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-amber-300 hover:border-amber-400' : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'"
                >
                  📁 Teczka GT ↗
                </a>

                <button
                  type="button"
                  :disabled="generatingSummaryId === grp.id"
                  @click="handleBuildSummaryReport(grp)"
                  class="h-8 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all disabled:opacity-50"
                >
                  {{ generatingSummaryId === grp.id ? 'Generowanie...' : (grp.summary_url ? '📊 Odśwież Zbiorczy ↗' : '📊 Raport Zbiorczy') }}
                </button>

                <button
                  v-if="canManageCampaigns"
                  type="button"
                  @click="emit('open-edit', grp)"
                  class="h-8 px-2.5 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-[var(--acc)]' : 'bg-white border-slate-200 text-slate-700 hover:border-[var(--acc)]'"
                  title="Edytuj akcję lub dopisz kolejne stacje w modalu"
                >
                  + Stacje / Ustawienia
                </button>

                <button
                  v-if="canDeleteRecords"
                  type="button"
                  @click="emit('request-delete-gt', grp)"
                  class="h-8 px-2.5 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/15 text-[10.5px] font-black cursor-pointer transition-colors"
                >
                  Usuń
                </button>

                <button
                  type="button"
                  @click="toggleExpandGroup(grp.id)"
                  class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                >
                  {{ expandedGroupIds.includes(grp.id) ? 'Zwiń ▲' : `Stacje (${(grp.items || []).length}) ▼` }}
                </button>
              </div>
            </div>

          </div>
        </div>

        <!-- ROZWINIĘTA LISTA STACJI W AKCJI -->
        <div v-if="expandedGroupIds.includes(grp.id)" class="p-4 space-y-3" :class="isDark ? 'bg-[#0b1120]/40' : 'bg-slate-50/60'">

          <div v-if="grp.description" class="p-3 rounded-xl border text-xs whitespace-pre-wrap" :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'">
            <strong class="text-[10px] uppercase tracking-wider text-[var(--acc)] block mb-0.5">Wytyczne akcji:</strong>
            {{ grp.description }}
          </div>

          <!-- Pigułki szybkiego przełączania widoku stacji w akordeonie + przycisk modala Edycji Masowej -->
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-for="pill in getSubFilterPills(grp)"
                :key="pill.id"
                type="button"
                @click="setSubFilter(grp.id, pill.id)"
                class="px-3 py-1 rounded-xl border text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                :class="getSubFilter(grp.id) === pill.id
                  ? 'bg-[var(--acc)] text-white border-[var(--acc)]'
                  : (isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900')"
              >
                {{ pill.label }} ({{ pill.count }})
              </button>
            </div>

            <div class="flex items-center gap-2">
              <button
                v-if="getSelectedIdsInGroup(grp.id).length > 0"
                type="button"
                @click="openBulkModal(grp)"
                class="px-3.5 py-1.5 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer shadow-xs"
              >
                ✎ Edytuj zaznaczone w modalu ({{ getSelectedIdsInGroup(grp.id).length }})
              </button>
              <button
                type="button"
                @click="toggleSelectAllVisibleInGroup(grp)"
                class="px-3 py-1.5 rounded-xl border text-[10.5px] font-extrabold cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
              >
                Zaznacz widoczne ({{ getVisibleItems(grp).length }})
              </button>
            </div>
          </div>

          <!-- Tabela stacji objętych akcją -->
          <div class="rounded-2xl border overflow-x-auto max-h-[540px] overflow-y-auto" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">
            <table class="w-full min-w-[980px] text-left border-collapse text-xs">
              <thead
                class="sticky top-0 z-20 text-[10px] font-black uppercase tracking-widest border-b"
                :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
              >
                <tr>
                  <th class="py-3 px-3 w-10 text-center">✓</th>
                  <th class="py-3 px-3 w-36">Kod / Stacja QP</th>
                  <th class="py-3 px-3 w-44">Klient</th>
                  <th class="py-3 px-3 w-52">Lokalizacja i Model</th>
                  <th class="py-3 px-3 w-44">Serwisant</th>
                  <th class="py-3 px-3 w-44">Status stacji</th>
                  <th class="py-3 px-3">Diagnoza, Części i Notatka</th>
                  <th class="py-3 px-3 w-48 text-right">Raport PDF i Akcje</th>
                </tr>
              </thead>

              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="getVisibleItems(grp).length === 0">
                  <td colspan="8" class="p-6 text-center text-slate-400 font-bold">Brak stacji w tym widoku.</td>
                </tr>

                <tr
                  v-for="(it, idx) in getVisibleItems(grp)"
                  :key="it.id"
                  class="transition-colors hover:bg-[var(--acc-soft)] align-top"
                  :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/80') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                >
                  <td class="py-2.5 px-3 text-center align-middle">
                    <input
                      type="checkbox"
                      :checked="getSelectedIdsInGroup(grp.id).includes(it.id)"
                      @change="toggleSelectSingleItem(grp.id, it.id)"
                      class="w-4 h-4 rounded accent-[var(--acc)] cursor-pointer"
                    />
                  </td>

                  <td class="py-2.5 px-3">
                    <div class="flex items-center justify-between gap-1">
                      <span @click="emit('copy', it.item_code)" class="font-mono text-[10.5px] font-bold text-slate-400 hover:text-[var(--acc)] cursor-pointer">
                        {{ it.item_code }}
                      </span>
                      <button
                        type="button"
                        @click="toggleItemAttention(grp, it)"
                        class="text-sm leading-none cursor-pointer"
                        :class="String(it.attention_status || '').toUpperCase() === 'ACTIVE' ? 'text-rose-500' : 'text-slate-300 hover:text-amber-400'"
                        :title="it.attention_note || 'Oznacz: Wymaga uwagi'"
                      >
                        {{ String(it.attention_status || '').toUpperCase() === 'ACTIVE' ? '★' : '☆' }}
                      </button>
                    </div>
                    <button
                      type="button"
                      @click="emit('open-station', it.station_qp)"
                      class="font-mono font-black text-[13px] text-[var(--acc)] hover:underline cursor-pointer mt-0.5 block"
                    >
                      {{ it.station_qp }}
                    </button>
                  </td>

                  <td class="py-2.5 px-3">
                    <span
                      @click="emit('copy', it.client_name || grp.client_name)"
                      class="font-extrabold text-[11px] uppercase leading-snug line-clamp-2 cursor-pointer hover:text-[var(--acc)]"
                      :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    >
                      {{ it.client_name || grp.client_name || 'EKOEN' }}
                    </span>
                  </td>

                  <td class="py-2.5 px-3">
                    <div class="font-bold leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                      {{ [it.city, it.street].filter(Boolean).join(', ') || '-' }}
                    </div>
                    <div class="text-[10.5px] text-slate-400 font-semibold mt-0.5 truncate">{{ it.model || '-' }}</div>
                  </td>

                  <td class="py-2.5 px-3">
                    <select
                      :value="it.technician_id || ''"
                      @change="gtStore.updateSingleMaluch(grp.id, it.id, { technician_id: $event.target.value })"
                      class="w-full h-8 px-2 rounded-lg border text-[11px] font-bold cursor-pointer"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="">-- Nieprzypisany --</option>
                      <option v-for="t in techNames" :key="t" :value="t">{{ t }}</option>
                    </select>
                  </td>

                  <td class="py-2.5 px-3">
                    <select
                      :value="it.ticket_status || 'Oczekuje na realizację'"
                      @change="gtStore.updateSingleMaluch(grp.id, it.id, { ticket_status: $event.target.value })"
                      class="w-full h-8 px-2 rounded-lg border text-[10.5px] font-black cursor-pointer"
                      :class="isMaluchDone(it)
                        ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
                        : (String(it.ticket_status || '').toLowerCase().includes('części')
                          ? 'bg-purple-500/15 text-purple-400 border-purple-500/35'
                          : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-sky-50 border-sky-200 text-sky-800'))"
                    >
                      <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                      <option value="Oczekuje na części">Oczekuje na części</option>
                      <option value="Wykonano">Wykonano</option>
                    </select>
                  </td>

                  <td class="py-2.5 px-3 space-y-1.5">
                    <div
                      @click="emit('open-diagnose', { group: grp, item: it })"
                      class="p-1.5 rounded-lg border border-dashed cursor-pointer text-[11px] transition-colors hover:border-[var(--acc)]"
                      :class="it.raw_diagnoza || it.parts_str
                        ? 'bg-[var(--acc-soft)] border-[var(--acc-border)]'
                        : (isDark ? 'border-slate-700 text-slate-400' : 'border-slate-300 text-slate-400')"
                    >
                      <div v-if="it.parts_str" class="font-mono text-[10px] font-black text-[var(--acc)]">🔧 {{ it.parts_str }}</div>
                      <div v-if="it.raw_diagnoza" class="line-clamp-2 font-medium" :class="isDark ? 'text-slate-200' : 'text-slate-800'">{{ it.raw_diagnoza }}</div>
                      <span v-if="!it.raw_diagnoza && !it.parts_str" class="text-[10px] font-bold">+ Diagnoza / Części (modal)</span>
                    </div>

                    <input
                      type="text"
                      :value="it.notes || ''"
                      @change="gtStore.updateSingleMaluch(grp.id, it.id, { notes: $event.target.value })"
                      placeholder="Notatka lub uwaga..."
                      class="w-full h-7 px-2.5 rounded-lg border text-[11px] font-medium focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    />
                  </td>

                  <td class="py-2.5 px-3 text-right">
                    <div class="inline-flex items-center justify-end gap-1.5 flex-wrap">
                      <a
                        v-if="it.report_url"
                        :href="it.report_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="h-7 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-500 border border-emerald-500/35 text-[10px] font-black uppercase flex items-center"
                      >
                        📄 PDF ↗
                      </a>
                      <button
                        type="button"
                        @click="emit('open-report', { group: grp, item: it })"
                        class="h-7 px-2.5 rounded-lg border border-[var(--acc)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[10px] font-black uppercase cursor-pointer transition-colors"
                      >
                        {{ it.report_url ? '+ PDF' : '+ Raport' }}
                      </button>
                      <button
                        type="button"
                        @click="emit('open-schedule', { group: grp, item: it })"
                        class="h-7 px-2 rounded-lg border text-[10px] font-black cursor-pointer transition-colors"
                        :class="isDark ? 'bg-[#0b1120] border-slate-700 text-sky-400 hover:border-sky-400' : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'"
                      >
                        Grafik
                      </button>
                      <button
                        type="button"
                        @click="emit('open-attachments', { group: grp, item: it })"
                        class="h-7 px-2 rounded-lg border text-[10px] font-black cursor-pointer"
                        :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'"
                        title="Teczka i zdjęcia tej stacji"
                      >
                        📁
                      </button>

                      <!-- Odepnij stację do osobnego zlecenia QP-XXX-001 (Admin+) -->
                      <button
                        v-if="canManageCampaigns"
                        type="button"
                        @click="emit('detach-item', { group: grp, item: it })"
                        class="h-7 px-2 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                        :class="isDark ? 'bg-[#0b1120] border-amber-500/40 text-amber-300 hover:bg-amber-500/20' : 'bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100'"
                        title="Odepnij z akcji masowej i utwórz osobne zlecenie QP-XXX-001 na podstawie danych akcji"
                      >
                        Odepnij ↗
                      </button>

                      <!-- Usuń stację z akcji masowej (Admin+) -->
                      <button
                        v-if="canManageCampaigns"
                        type="button"
                        @click="emit('remove-item', { group: grp, item: it })"
                        class="h-7 w-7 rounded-lg border border-rose-500/35 text-rose-500 hover:bg-rose-500/15 text-[10px] font-black flex items-center justify-center cursor-pointer transition-colors"
                        title="Usuń tę stację z akcji masowej"
                      >
                        ✕
                      </button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </div>

  </div>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useGroupTicketsStore, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'

const props = defineProps({
  groups: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  canManageCampaigns: { type: Boolean, default: false },
  techNames: { type: Array, default: () => [] },
  techsPool: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'copy',
  'notify',
  'open-create',
  'open-edit',
  'open-bulk',
  'open-diagnose',
  'open-report',
  'open-schedule',
  'open-attachments',
  'open-station',
  'request-delete-gt',
  'detach-item',
  'remove-item'
])

const gtStore = useGroupTicketsStore()
const { isDark, canDeleteRecords } = useModalIntelligence()

const expandedGroupIds = ref([])
const subFilterByGroup = reactive({})
const selectedIdsByGroup = reactive({})
const generatingSummaryId = ref('')

const getSubFilter = (gtId) => subFilterByGroup[gtId] || 'ALL'
const setSubFilter = (gtId, val) => { subFilterByGroup[gtId] = val }
const getSelectedIdsInGroup = (gtId) => selectedIdsByGroup[gtId] || []

const toggleSelectSingleItem = (gtId, itemId) => {
  const cur = [...getSelectedIdsInGroup(gtId)]
  const idx = cur.indexOf(itemId)
  if (idx > -1) cur.splice(idx, 1)
  else cur.push(itemId)
  selectedIdsByGroup[gtId] = cur
}

const toggleExpandGroup = (gtId) => {
  const idx = expandedGroupIds.value.indexOf(gtId)
  if (idx > -1) expandedGroupIds.value.splice(idx, 1)
  else expandedGroupIds.value.push(gtId)
}

const getTechColor = (name) => {
  const hit = (props.techsPool || []).find(t => formatAccountName(t?.name || '').toLowerCase() === String(name || '').toLowerCase())
  return hit?.zone_color || hit?.color || '#58b347'
}

const getGroupStats = (grp) => {
  const items = grp.items || []
  const total = items.length
  const fullTotal = grp.__totalItemsCount || total
  const done = items.filter(isMaluchDone).length
  const attn = items.filter(it => String(it.attention_status || '').toUpperCase() === 'ACTIVE').length
  const pdfs = items.filter(it => Boolean(it.report_url)).length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return { total, fullTotal, isFiltered: Boolean(grp.__isFilteredByKpi), done, attn, pdfs, pct }
}

const getGroupParticipatingTechs = (grp) => {
  const set = new Set((grp.techs || []).map(x => formatAccountName(x)).filter(Boolean))
  ;(grp.items || []).forEach(it => {
    if (it.technician_id) set.add(formatAccountName(it.technician_id))
  })
  return Array.from(set)
}

const getSubFilterPills = (grp) => {
  const items = grp.items || []
  return [
    { id: 'ALL', label: 'Wszystkie', count: items.length },
    { id: 'TODO', label: 'Do zrobienia', count: items.filter(i => !isMaluchDone(i)).length },
    { id: 'PARTS', label: 'Części', count: items.filter(i => String(i.ticket_status || '').toLowerCase().includes('części')).length },
    { id: 'ATTN', label: 'Z uwagami ★', count: items.filter(i => String(i.attention_status || '').toUpperCase() === 'ACTIVE').length },
    { id: 'NO_PDF', label: 'Bez PDF', count: items.filter(i => isMaluchDone(i) && !i.report_url).length },
    { id: 'DONE', label: 'Wykonane', count: items.filter(isMaluchDone).length }
  ]
}

const getVisibleItems = (grp) => {
  const mode = getSubFilter(grp.id)
  return (grp.items || []).filter((it) => {
    const done = isMaluchDone(it)
    if (mode === 'TODO') return !done
    if (mode === 'DONE') return done
    if (mode === 'PARTS') return String(it.ticket_status || '').toLowerCase().includes('części')
    if (mode === 'ATTN') return String(it.attention_status || '').toUpperCase() === 'ACTIVE'
    if (mode === 'NO_PDF') return done && !it.report_url
    return true
  })
}

const toggleSelectAllVisibleInGroup = (grp) => {
  const visIds = getVisibleItems(grp).map(x => x.id)
  const cur = new Set(getSelectedIdsInGroup(grp.id))
  const allChecked = visIds.length > 0 && visIds.every(id => cur.has(id))
  selectedIdsByGroup[grp.id] = allChecked ? [] : visIds
}

const openBulkModal = (grp) => {
  emit('open-bulk', {
    group: grp,
    selectedIds: [...getSelectedIdsInGroup(grp.id)],
    clearSelection: () => { selectedIdsByGroup[grp.id] = [] }
  })
}

const toggleItemAttention = (grp, it) => {
  const next = String(it.attention_status || '').toUpperCase() === 'ACTIVE' ? '' : 'ACTIVE'
  gtStore.updateSingleMaluch(grp.id, it.id, {
    attention_status: next,
    attention_note: next ? (it.notes || 'Wymaga weryfikacji') : ''
  })
}

const changeGroupStatus = (grp, nextStat) => {
  gtStore.updateGroupHeader({ id: grp.id, status: nextStat })
  emit('notify', `Status akcji ${grp.gt_number}: ${nextStat}`)
}

const handleBuildSummaryReport = async (grp) => {
  generatingSummaryId.value = grp.id
  try {
    const res = await gtStore.generateSummarySheet(grp.id)
    if (res?.success && res.summaryUrl) {
      window.open(res.summaryUrl, '_blank', 'noopener')
      emit('notify', `Wygenerowano Raport Zbiorczy ${grp.gt_number}!`)
    } else if (res?.error) {
      emit('notify', res.error)
    }
  } catch (err) {
    emit('notify', err?.message || 'Błąd generowania raportu zbiorczego.')
  } finally {
    generatingSummaryId.value = ''
  }
}

const formatDateShort = (iso) => {
  const s = String(iso || '').slice(0, 10)
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : (s || '-')
}

const expandById = (gtId) => {
  if (gtId && !expandedGroupIds.value.includes(gtId)) {
    expandedGroupIds.value = [gtId, ...expandedGroupIds.value]
  }
}

defineExpose({ expandById })

watch(() => gtStore.pendingFocusGtId, (focusId) => {
  if (focusId) {
    expandById(focusId)
    gtStore.pendingFocusGtId = ''
  }
}, { immediate: true })
</script>