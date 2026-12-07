<template>
  <!-- SKELETON LOADER (Tylko przy absolutnie pustej bazie na start — cichy sync w tle nie mruga) -->
  <div v-if="isLoading && (!tickets || tickets.length === 0) && (!groupTickets || groupTickets.length === 0)" class="px-6 pt-6 pb-8 flex-1 flex flex-col gap-3 w-full">
    <SkeletonCard v-for="n in 6" :key="n" />
  </div>

  <!-- RESPONSYWNA LISTA ZGŁOSZEŃ (KARTY MOBILNE <1024px + TABELA DESKTOPOWA >=1024px) -->
  <div v-else class="px-4 sm:px-6 lg:px-8 pt-2 pb-16 flex-1 flex flex-col relative shrink-0 min-h-0 w-full">

    <!-- WIDOK MOBILNY I TABLETOWY (< 1024px — KARTY TERENOWE POD KCIUK) -->
    <div class="lg:hidden flex flex-col gap-3">
      <div
        v-if="tickets.length === 0 && (!groupTickets || groupTickets.length === 0)"
        class="border rounded-2xl p-8 text-center text-xs font-bold text-slate-400"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        Brak zgłoszeń pasujących do wybranych filtrów.
      </div>

      <!-- ================================================================ -->
      <!-- 1. KARTY MOBILNE AKCJI GRUPOWYCH (GT-XXX) W KOLORYSTYCE EKOEN    -->
      <!-- ================================================================ -->
      <div
        v-for="grp in groupTickets"
        :key="'mob_gt_' + grp.id"
        class="border border-l-[6px] !border-l-[#58b347] rounded-2xl overflow-hidden shadow-sm transition-all"
        :class="isDark
          ? 'bg-gradient-to-br from-[#142e19] via-[#102317] to-slate-900 border-[#58b347]/40'
          : 'bg-gradient-to-br from-[#daf0d5] via-[#eaf6e8] to-[#f5fbf4] border-[#58b347]/45'"
      >
        <!-- Nagłówek karty GT -->
        <div class="p-4 space-y-3 cursor-pointer" @click="toggleExpandGt(grp.id)">
          <div class="flex items-start justify-between gap-2.5">
            <div class="min-w-0 flex-1">
              <div class="flex items-center gap-1.5 flex-wrap mb-1">
                <span class="px-2 py-0.5 rounded-md bg-[#2c6623] text-white text-[9px] font-black uppercase tracking-wider">
                  AKCJA GRUPOWA
                </span>
                <span
                  @click.stop="canAdminEdit ? $emit('open-gt-edit', grp) : $emit('copy', grp.gt_number)"
                  class="font-mono font-black text-sm"
                  :class="isDark ? 'text-emerald-300' : 'text-[#1c4516]'"
                >
                  {{ grp.gt_number }}{{ canAdminEdit ? ' ✎' : '' }}
                </span>
                <span class="text-[10px] font-extrabold uppercase" :class="isDark ? 'text-emerald-400/85' : 'text-[#2c6623]'">
                  • {{ grp.action_type || 'PRZEGLĄD' }}
                </span>
              </div>

              <div class="text-sm font-black leading-snug" :class="isDark ? 'text-white' : 'text-[#1c4516]'">
                {{ grp.title }}
              </div>
              <div class="text-[11px] font-bold mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                {{ grp.client_name || 'EKOEN' }}
              </div>
            </div>

            <button
              type="button"
              @click.stop="toggleExpandGt(grp.id)"
              class="px-3 py-2 rounded-xl border text-[10px] font-black uppercase tracking-wider shrink-0 active:scale-95 transition-all cursor-pointer shadow-2xs"
              :class="isGtExpanded(grp.id)
                ? 'bg-[#2c6623] text-white border-[#2c6623]'
                : (isDark ? 'bg-slate-900/90 border-[#58b347]/45 text-emerald-300' : 'bg-white/95 border-[#58b347]/55 text-[#23531c]')"
            >
              {{ isGtExpanded(grp.id) ? 'Zwiń ▲' : `Stacje (${getGtStats(grp).total}) ▼` }}
            </button>
          </div>

          <!-- Postęp realizacji i czas trwania w barwach EKOEN -->
          <div class="space-y-1.5">
            <div class="flex items-center justify-between gap-2 flex-wrap text-[11px] font-black">
              <span :class="isDark ? 'text-slate-100' : 'text-[#1c4516]'">
                {{ getGtStats(grp).done }} / {{ getGtStats(grp).total }} stacji ({{ getGtStats(grp).pct }}%)
                <span v-if="getGtStats(grp).isFiltered" class="text-[#58b347]">• z {{ getGtStats(grp).fullTotal }}</span>
              </span>

              <span
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-mono font-black"
                :class="isDark ? 'bg-[#0b1120]/90 text-emerald-300 border-[#58b347]/45' : 'bg-white/95 text-[#23531c] border-[#58b347]/50'"
              >
                <svg class="w-3 h-3 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
                <span>{{ grp.planned_months }} mies. • {{ formatGtShortDate(grp.start_date) }}–{{ formatGtShortDate(grp.end_date) }}</span>
              </span>
            </div>

            <div class="w-full h-2 rounded-full overflow-hidden border" :class="isDark ? 'bg-slate-950/80 border-emerald-500/25' : 'bg-white/85 border-[#58b347]/30'">
              <div class="h-full bg-[#58b347] transition-all duration-300" :style="{ width: `${getGtStats(grp).pct}%` }"></div>
            </div>
          </div>

          <!-- Zespół techników w akcji -->
          <div v-if="getGtTeam(grp).length > 0" class="flex items-center gap-1 flex-wrap">
            <span
              v-for="tName in getGtTeam(grp)"
              :key="tName"
              class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border truncate max-w-[150px]"
              :style="getTechPillStyle(tName)"
            >
              {{ tName }}
            </span>
          </div>

          <!-- Szybkie akcje nagłówka GT pod kciuk -->
          <div class="flex items-center gap-1.5 flex-wrap pt-0.5" @click.stop>
            <button
              type="button"
              :disabled="generatingGtSummaryId === grp.id"
              @click="handleBuildGtSummary(grp)"
              class="h-8 px-3 rounded-xl bg-[#2c6623] text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
            >
              <span>{{ generatingGtSummaryId === grp.id ? 'Generuję...' : `Zbiorczy (${getGtStats(grp).pdfs} PDF) ↗` }}</span>
            </button>

            <a
              v-if="grp.folder_url"
              :href="grp.folder_url"
              target="_blank"
              rel="noopener noreferrer"
              class="h-8 px-3 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-black uppercase tracking-wider flex items-center gap-1 active:scale-95 transition-all"
            >
              <span>Teczka GT ↗</span>
            </a>

            <button
              v-if="canAdminEdit"
              type="button"
              @click="openGtBulkFromRow(grp)"
              class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer"
              :class="getGtSelectedIds(grp.id).length > 0
                ? 'bg-[#58b347] text-white border-[#58b347]'
                : (isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-[#58b347]/45 text-[#23531c]')"
            >
              ✎ Masowa{{ getGtSelectedIds(grp.id).length ? ` (${getGtSelectedIds(grp.id).length})` : '' }}
            </button>

            <button
              v-if="canAdminEdit"
              type="button"
              @click="$emit('open-gt-edit', grp)"
              class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
            >
              + Stacje
            </button>

            <span
              v-if="getGtStats(grp).attn > 0"
              @click="expandGtWithSubFilter(grp.id, 'ATTN')"
              class="h-8 px-2.5 rounded-xl border border-rose-300 bg-rose-50 text-rose-700 text-[10px] font-black uppercase flex items-center gap-1 ml-auto cursor-pointer"
            >
              ★ {{ getGtStats(grp).attn }}
            </span>
          </div>
        </div>

        <!-- Rozwinięte wnętrze akcji GT na telefonie / tablecie -->
        <div
          v-if="isGtExpanded(grp.id)"
          class="p-3.5 sm:p-4 border-t space-y-3"
          :class="isDark ? 'bg-[#0b1510]/95 border-[#58b347]/30' : 'bg-[#eef7ed] border-[#58b347]/35'"
        >
          <div
            v-if="grp.description"
            class="p-3 rounded-xl border text-xs whitespace-pre-wrap leading-relaxed"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-[#58b347]/25 text-slate-700'"
          >
            <span class="block text-[9.5px] font-black uppercase tracking-wider text-[#58b347] mb-0.5">Wytyczne akcji:</span>
            {{ grp.description }}
          </div>

          <!-- Pigułki pod-filtrów + wyszukiwarka wewnątrz GT -->
          <div class="space-y-2">
            <div class="flex items-center gap-1.5 overflow-x-auto tickets-no-scrollbar pb-0.5">
              <button
                v-for="pill in getGtSubPills(grp)"
                :key="pill.id"
                type="button"
                @click="setGtSubFilter(grp.id, pill.id)"
                class="h-7 px-2.5 rounded-lg border text-[10px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                :class="getGtSubFilter(grp.id) === pill.id
                  ? 'bg-[#58b347] text-white border-[#58b347]'
                  : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
              >
                {{ pill.label }} ({{ pill.count }})
              </button>
            </div>

            <div class="flex items-center gap-1.5">
              <input
                type="search"
                :value="gtSearchByGroup[grp.id] || ''"
                @input="gtSearchByGroup[grp.id] = $event.target.value"
                :placeholder="`Szukaj QP lub miasta w ${grp.gt_number}...`"
                class="flex-1 h-9 px-3 rounded-xl border text-xs font-bold outline-none focus:border-[#58b347]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
              <button
                v-if="canAdminEdit"
                type="button"
                @click="toggleSelectAllGtSubItems(grp)"
                class="h-9 px-3 rounded-xl border text-[10px] font-black uppercase shrink-0 cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
              >
                {{ areAllVisibleGtSelected(grp) ? 'Odznacz' : 'Zaznacz' }}
              </button>
            </div>
          </div>

          <div v-if="getVisibleGtSubItems(grp).length === 0" class="py-6 text-center text-xs font-bold text-slate-400">
            Brak stacji spełniających wybrany pod-filtr.
          </div>

          <!-- Karty stacji podrzędnych GT-XXX/001 -->
          <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            <div
              v-for="it in getVisibleGtSubItems(grp)"
              :key="'mob_gti_' + it.id"
              class="rounded-2xl border p-3.5 space-y-2.5 shadow-2xs"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <template v-for="stRow in [mapGtItemToRow(grp, it)]" :key="stRow.id">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2 min-w-0 flex-wrap">
                    <input
                      v-if="canAdminEdit"
                      type="checkbox"
                      :checked="isGtItemSelected(grp.id, it.id)"
                      @change="toggleGtItemSelect(grp.id, it.id)"
                      class="w-4 h-4 rounded accent-[#58b347] cursor-pointer shrink-0"
                    />
                    <button
                      type="button"
                      @click="$emit('open-analytics', stRow.qp_id)"
                      class="text-sm font-mono font-black text-[#58b347] hover:underline cursor-pointer"
                    >
                      {{ stRow.qp_id }}
                    </button>
                    <span
                      @click="$emit('copy', it.item_code)"
                      class="px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold cursor-pointer"
                      :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                    >
                      {{ it.item_code }}
                    </span>
                    <span v-if="it.model && it.model !== '-'" class="text-[10px] font-bold text-slate-400 truncate">
                      {{ it.model }}
                    </span>
                  </div>

                  <div class="flex items-center gap-1 shrink-0">
                    <a
                      v-if="getEosUrl(stRow)"
                      :href="getEosUrl(stRow)"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="h-7 px-2 rounded-lg bg-slate-900 text-white text-[9.5px] font-black flex items-center"
                    >E<span class="text-[#58b347]">{}</span>S ↗</a>

                    <button
                      v-if="canManageAttention || getAttentionState(stRow)"
                      type="button"
                      @click="toggleMobileAttentionEditor(stRow)"
                      class="w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-black cursor-pointer"
                      :class="getAttentionState(stRow) === 'ACTIVE'
                        ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                        : (isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-400')"
                    >★</button>
                  </div>
                </div>

                <div class="text-xs font-semibold leading-snug" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  {{ [it.city, it.street].filter(Boolean).join(', ') || 'Brak adresu' }}
                </div>

                <!-- Belka aktywnej uwagi na stacji GT -->
                <div
                  v-if="getAttentionState(stRow) === 'ACTIVE' || getAttentionState(stRow) === 'LATER'"
                  class="p-2.5 rounded-xl border text-[11px] space-y-1.5"
                  :class="getAttentionState(stRow) === 'ACTIVE'
                    ? (isDark ? 'bg-rose-500/15 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-900')
                    : (isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900')"
                >
                  <div class="font-bold">{{ stRow.attention_note || 'Wymaga weryfikacji' }}</div>
                  <div v-if="!canManageAttention" class="grid grid-cols-2 gap-1.5">
                    <button type="button" @click="handleUserAttentionAction(stRow, 'LATER')" class="h-7 rounded-lg bg-amber-100 text-amber-900 text-[9.5px] font-black uppercase cursor-pointer">Na później</button>
                    <button type="button" @click="handleUserAttentionAction(stRow, 'DONE')" class="h-7 rounded-lg bg-[#58b347] text-white text-[9.5px] font-black uppercase cursor-pointer">✓ Wykonano</button>
                  </div>
                </div>

                <div v-if="mobileAttentionEditId === stRow.id && canManageAttention" class="p-2.5 rounded-xl border space-y-2" :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'">
                  <input v-model="mobileAttentionDraft" type="text" placeholder="Wpisz powód uwagi..." class="w-full h-8 px-2.5 rounded-lg border text-xs font-medium outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'" />
                  <div class="flex gap-1.5">
                    <button v-if="getAttentionState(stRow)" type="button" @click="clearAttentionFlag(stRow); mobileAttentionEditId = null" class="px-2.5 h-7 rounded-lg border text-[9.5px] font-black uppercase text-slate-500 cursor-pointer">Usuń</button>
                    <button type="button" @click="saveMobileAttentionFlag(stRow)" class="flex-1 h-7 rounded-lg bg-rose-600 text-white text-[9.5px] font-black uppercase cursor-pointer">Zapisz uwagę</button>
                  </div>
                </div>

                <!-- Zużyte części i diagnoza stacji GT -->
                <div
                  v-if="getCombinedPartsText(stRow) || stRow.raw_diagnoza || stRow.notes"
                  @click="$emit('open-diagnose', stRow)"
                  class="p-2.5 rounded-xl border text-[11px] space-y-1 cursor-pointer"
                  :class="isDark ? 'bg-emerald-950/25 border-emerald-500/30 text-slate-200' : 'bg-[#f0f7f1] border-[#58b347]/30 text-slate-700'"
                >
                  <div v-if="getCombinedPartsText(stRow)" class="font-mono font-bold text-[#58b347] whitespace-pre-line">
                    {{ getCombinedPartsText(stRow) }}
                  </div>
                  <div v-if="stRow.raw_diagnoza" class="line-clamp-2">{{ stRow.raw_diagnoza }}</div>
                  <div v-if="stRow.notes" class="text-[10px] text-slate-400 line-clamp-1">Notatka: {{ stRow.notes }}</div>
                </div>

                <!-- Szybka zmiana Technika i Statusu na stacji GT -->
                <div class="grid grid-cols-2 gap-1.5">
                  <select
                    :value="getTechDisplayName(stRow.technician_id)"
                    @change="$emit('change-tech', stRow, $event.target.value)"
                    class="h-9 px-2 rounded-xl border text-[11px] font-extrabold outline-none"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                  >
                    <option value="">-- Brak technika --</option>
                    <option v-for="tech in availableScheduleTechs" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                      {{ tech.name || tech }}
                    </option>
                  </select>

                  <select
                    :value="rowStatus(stRow).operationalStatus"
                    @change="$emit('change-status', stRow, $event.target.value)"
                    class="h-9 px-2 rounded-xl border text-[11px] font-extrabold outline-none"
                    :class="getStatusColorClass(rowStatus(stRow).effectiveStatus)"
                  >
                    <option value="Oczekuje na części" class="bg-white text-slate-800">Oczekuje na części</option>
                    <option value="Oczekuje na realizację" class="bg-white text-slate-800">Oczekuje na realizację</option>
                    <option value="Wykonano" class="bg-white text-slate-800">Wykonano</option>
                  </select>
                </div>

                <!-- Pasek akcji terenowych stacji GT: GPS | Diagnoza | Części | Aparat -->
                <div class="grid grid-cols-4 gap-1.5 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <a
                    v-if="getTicketGpsUrl(stRow)"
                    :href="getTicketGpsUrl(stRow)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="h-8 px-1.5 rounded-xl border text-[9.5px] font-black uppercase flex items-center justify-center gap-1 active:scale-95 transition-transform"
                    :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
                  >
                    <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                    <span>GPS</span>
                  </a>
                  <span v-else class="h-8 rounded-xl border text-[9px] font-bold uppercase flex items-center justify-center opacity-40" :class="isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-400'">GPS -</span>

                  <button
                    type="button"
                    @click="$emit('open-diagnose', stRow)"
                    class="h-8 px-1.5 rounded-xl border text-[9.5px] font-black uppercase truncate cursor-pointer active:scale-95 transition-transform"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    Diagnoza
                  </button>

                  <button
                    type="button"
                    @click="$emit('open-storage-op', stRow)"
                    class="h-8 px-1.5 rounded-xl border text-[9.5px] font-black uppercase truncate cursor-pointer active:scale-95 transition-transform"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                  >
                    + Części
                  </button>

                  <button
                    type="button"
                    @click="$emit('quick-photo', stRow, true)"
                    class="h-8 px-1.5 rounded-xl border text-[9.5px] font-black uppercase flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
                    :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'"
                    title="Zrób zdjęcie aparatem prosto do Teczki Sprawy"
                  >
                    <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                    <span>Foto</span>
                  </button>
                </div>

                <!-- Drugi rząd stacji GT: Raport PDF + Teczka + Grafik + Odepnij / Usuń -->
                <div class="flex items-center gap-1.5">
                  <a
                    v-if="rowReport(stRow, 0).hasExistingReport"
                    :href="rowReport(stRow, 0).url"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click="openDocUrlSafe(rowReport(stRow, 0).url, $event)"
                    class="flex-1 min-w-0 h-8 px-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-[9.5px] font-black flex items-center justify-center truncate"
                    :title="rowReport(stRow, 0).title"
                  >
                    <span class="truncate">{{ rowReport(stRow, 0).label }} ↗</span>
                  </a>
                  <button
                    type="button"
                    @click="openReportGenerator(stRow, 0)"
                    class="h-8 px-2.5 rounded-xl border text-[9.5px] font-black uppercase cursor-pointer active:scale-95 transition-transform shrink-0"
                    :class="rowReport(stRow, 0).hasExistingReport ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'flex-1 bg-[#58b347] border-[#58b347] text-white'"
                  >
                    {{ rowReport(stRow, 0).hasExistingReport ? '+' : '+ Raport PDF' }}
                  </button>

                  <button
                    type="button"
                    @click="$emit('open-attachments', stRow)"
                    class="h-8 w-8 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 cursor-pointer"
                    title="Teczka Sprawy"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  </button>

                  <button
                    type="button"
                    @click="$emit('open-schedule-modal', stRow)"
                    class="h-8 px-2.5 rounded-xl border text-[9.5px] font-black uppercase shrink-0 cursor-pointer"
                    :class="getTicketScheduleEvent(stRow) ? 'border-sky-300 bg-sky-50 text-sky-800' : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600')"
                  >
                    {{ getTicketScheduleEvent(stRow) ? formatScheduleDate(getTicketScheduleEvent(stRow).start_time) : 'Grafik' }}
                  </button>

                  <template v-if="canAdminEdit">
                    <button
                      type="button"
                      @click="$emit('detach-gt-item', { group: grp, item: it })"
                      class="h-8 px-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-[9px] font-black uppercase shrink-0 cursor-pointer"
                      title="Odepnij z akcji GT"
                    >↗</button>
                    <button
                      type="button"
                      @click="$emit('remove-gt-item', { group: grp, item: it })"
                      class="h-8 w-7 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-[9.5px] font-black flex items-center justify-center shrink-0 cursor-pointer"
                      title="Usuń stację z akcji GT"
                    >✕</button>
                  </template>
                </div>
              </template>
            </div>
          </div>

          <!-- Doładowanie kolejnych stacji przy dużych kampaniach -->
          <div
            v-if="getFilteredGtSubItems(grp).length > getVisibleGtSubItems(grp).length"
            class="pt-1 flex items-center justify-center gap-3"
          >
            <button
              type="button"
              @click="showMoreGtItems(grp.id, 40)"
              class="px-4 py-2 rounded-xl border border-[#58b347]/50 bg-white text-[#23531c] text-[10px] font-black uppercase tracking-wider shadow-2xs cursor-pointer"
            >
              Pokaż kolejne ({{ getFilteredGtSubItems(grp).length - getVisibleGtSubItems(grp).length }}) ▼
            </button>
            <button
              type="button"
              @click="showMoreGtItems(grp.id, 9999)"
              class="text-[10.5px] font-extrabold text-[#58b347] underline cursor-pointer"
            >
              Wszystkie
            </button>
          </div>
        </div>
      </div>

      <!-- ================================================================ -->
      <!-- 2. KARTY TERENOWE POJEDYNCZYCH ZLECEŃ (AXON / EKOEN / HISTORIA)  -->
      <!-- ================================================================ -->
      <div v-if="tickets.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          v-for="(t, idx) in tickets"
          :key="'mob_' + t.id"
          class="border rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3 transition-colors"
          :class="[
            isDark
              ? (idx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800/90 border-slate-700')
              : (idx % 2 === 0 ? 'bg-white border-slate-200/90' : 'bg-slate-100/90 border-slate-300/80'),
            getAttentionState(t) === 'ACTIVE' ? 'border-l-4 !border-l-rose-500' : ''
          ]"
        >
          <div class="space-y-2.5">
            <!-- Górny pasek karty: Zaznaczenie + QP + Kod + EOS / AC / Uwaga -->
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-start gap-2 min-w-0">
                <button
                  v-if="canAdminEdit"
                  type="button"
                  @click.stop="$emit('toggle-select', t.id)"
                  class="w-3.5 h-7 flex items-center justify-center shrink-0 cursor-pointer"
                  title="Zaznacz zgłoszenie"
                >
                  <span
                    class="w-1.5 h-6 rounded-full transition-all"
                    :class="selectedIds.includes(t.id) ? 'bg-[#58b347] scale-y-110' : (isDark ? 'bg-slate-700' : 'bg-slate-300')"
                  ></span>
                </button>

                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      @click="$emit('open-analytics', t.qp_id || t.station_id)"
                      class="text-base font-black font-mono text-[#58b347] hover:underline cursor-pointer"
                    >
                      {{ getShortQp(t.qp_id || t.station_id) }}
                    </button>

                    <span
                      v-if="t.linked_ekoen_id && store.activeModule !== 'ekoen'"
                      @click.stop="$emit('copy', t.linked_ekoen_id)"
                      class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-black tracking-wider uppercase border cursor-pointer transition-colors"
                      :class="isDark
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25'
                        : 'bg-cyan-50 text-cyan-900 border-cyan-300 hover:bg-cyan-100'"
                      :title="`Powiązane zgłoszenie Ekoen: ${t.linked_ekoen_id} (kliknij, aby skopiować)`"
                    >
                      {{ t.linked_ekoen_id }}
                    </span>

                    <button
                      v-if="getOriginZglCode(t)"
                      type="button"
                      @click.stop="jumpToHotlineThread(t, idx)"
                      class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border border-[#58b347]/45 bg-[#f0f7f1] hover:bg-[#58b347] text-[#2c6623] hover:text-white text-[9px] font-mono font-black tracking-wider uppercase cursor-pointer transition-colors"
                      :title="`Otwórz wątek Infolinii: ${getOriginZglCode(t)}`"
                    >
                      <span>💬 {{ getOriginZglCode(t) }}</span>
                      <span>↗</span>
                    </button>

                    <span class="text-[10px] font-extrabold uppercase text-sky-500">
                      {{ t.category || t.priority || 'SERWIS' }}
                    </span>
                  </div>

                  <div class="text-xs font-extrabold mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ resolveRowClientName(t) || 'EKOEN' }}
                    <span v-if="t.product || t.manufacturer" class="font-semibold text-slate-400"> • {{ t.product || t.manufacturer }}</span>
                  </div>
                </div>
              </div>

              <!-- Prawy górny róg: EOS / AC / Gwiazdka uwagi -->
              <div class="flex items-center gap-1 shrink-0">
                <a
                  v-if="getEosUrl(t)"
                  :href="getEosUrl(t)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="h-7 px-2 rounded-lg bg-slate-900 text-white text-[9.5px] font-black flex items-center"
                >E<span class="text-[#58b347]">{}</span>S ↗</a>

                <a
                  v-if="getAxonUrl(t)"
                  :href="getAxonUrl(t)"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="h-7 px-2 rounded-lg border text-[9.5px] font-black flex items-center"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'"
                >AC ↗</a>
                <a
                  v-else-if="t.axon_ticket_id"
                  :href="`https://axon-connect.ekoenergetyka.com.pl/partner/service-jobs/${encodeURIComponent(t.axon_ticket_id)}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="h-7 px-2 rounded-lg border text-[9.5px] font-black flex items-center"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'"
                >AC #{{ t.axon_ticket_id }} ↗</a>

                <button
                  v-if="canManageAttention || getAttentionState(t)"
                  type="button"
                  @click="toggleMobileAttentionEditor(t)"
                  class="w-7 h-7 rounded-lg border flex items-center justify-center text-xs font-black cursor-pointer"
                  :class="getAttentionState(t) === 'ACTIVE'
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-500'
                    : (getAttentionState(t) === 'LATER'
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-500'
                      : (isDark ? 'bg-slate-950 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-400'))"
                  title="Flaga: Wymaga uwagi"
                >★</button>
              </div>
            </div>

            <!-- Lokalizacja + szybki telefon do kontaktu na stacji -->
            <div class="flex items-center justify-between gap-2 flex-wrap text-xs">
              <span
                @click="$emit('copy', [t.city, t.postcode, t.address || t.street].filter(Boolean).join(', '))"
                class="font-semibold leading-snug cursor-pointer"
                :class="isDark ? 'text-slate-300' : 'text-slate-600'"
              >
                {{ [t.city, t.address || t.street].filter(Boolean).join(', ') || 'Brak adresu stacji' }}
              </span>

              <a
                v-if="getCleanTelHref(t.contact_phone)"
                :href="getCleanTelHref(t.contact_phone)"
                class="h-7 px-2.5 rounded-lg bg-[#58b347] text-white text-[10px] font-black flex items-center gap-1 shadow-2xs active:scale-95 transition-transform shrink-0"
              >
                <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                <span class="truncate max-w-[140px]">{{ resolveRowContactPerson(t) || t.contact_phone }}</span>
              </a>
            </div>

            <!-- Aktywna belka Wymaga Uwagi -->
            <div
              v-if="getAttentionState(t) === 'ACTIVE' || getAttentionState(t) === 'LATER'"
              class="p-2.5 rounded-xl border text-[11px] space-y-1.5"
              :class="getAttentionState(t) === 'ACTIVE'
                ? (isDark ? 'bg-rose-500/15 border-rose-500/40 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-900')
                : (isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900')"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9.5px] font-black uppercase tracking-wider">
                  {{ getAttentionState(t) === 'ACTIVE' ? '★ Wymaga uwagi!' : 'Odłożone na później' }}
                </span>
                <span v-if="t.attention_by" class="text-[9.5px] opacity-75">{{ t.attention_by }}</span>
              </div>
              <div class="font-bold leading-snug">{{ t.attention_note || 'Prośba o pilną weryfikację zgłoszenia.' }}</div>

              <div v-if="!canManageAttention" class="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  type="button"
                  @click="handleUserAttentionAction(t, 'LATER')"
                  class="h-7 rounded-lg bg-amber-100 text-amber-900 text-[9.5px] font-black uppercase cursor-pointer"
                >
                  Na później
                </button>
                <button
                  type="button"
                  @click="handleUserAttentionAction(t, 'DONE')"
                  class="h-7 rounded-lg bg-[#58b347] text-white text-[9.5px] font-black uppercase cursor-pointer"
                >
                  ✓ Wykonano
                </button>
              </div>
            </div>

            <!-- Edytor uwagi dla Koordynatora / Admina na karcie mobilnej -->
            <div
              v-if="mobileAttentionEditId === t.id && canManageAttention"
              class="p-2.5 rounded-xl border space-y-2 animate-fadeIn"
              :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'"
            >
              <div class="flex flex-wrap gap-1">
                <button
                  v-for="rsn in quickAttentionReasons"
                  :key="rsn"
                  type="button"
                  @click="mobileAttentionDraft = rsn"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-bold cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                >
                  {{ rsn }}
                </button>
              </div>
              <input
                v-model="mobileAttentionDraft"
                type="text"
                placeholder="Wpisz powód uwagi..."
                class="w-full h-8 px-2.5 rounded-lg border text-xs font-medium outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
              <div class="flex gap-1.5">
                <button
                  v-if="getAttentionState(t)"
                  type="button"
                  @click="clearAttentionFlag(t); mobileAttentionEditId = null"
                  class="px-3 h-7 rounded-lg border text-[9.5px] font-black uppercase text-slate-500 cursor-pointer"
                >
                  Usuń
                </button>
                <button
                  type="button"
                  @click="saveMobileAttentionFlag(t)"
                  class="flex-1 h-7 rounded-lg bg-rose-600 text-white text-[9.5px] font-black uppercase cursor-pointer"
                >
                  Zapisz uwagę
                </button>
              </div>
            </div>

            <!-- Tytuł i treść zgłoszenia (klik rozwija pełny opis na telefonie) -->
            <div
              @click="toggleMobileDescExpand(t.id)"
              class="p-2.5 rounded-xl border text-xs cursor-pointer"
              :class="isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200/70 text-slate-600'"
            >
              <div v-if="t.title || t.subject" class="font-black mb-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ t.title || t.subject }}
              </div>
              <div
                class="text-[11px] whitespace-pre-line break-words leading-relaxed"
                :class="expandedMobileDescIds[t.id] ? '' : 'line-clamp-3'"
              >
                {{ t.description || '-' }}
              </div>
            </div>

            <!-- Zużyte części, Kompletacje z listem przewozowym i Diagnoza -->
            <div
              v-if="getCombinedPartsText(t) || t.raw_diagnoza || getParsedPartsBlocks(t.raw_info, t.req_status).length > 0"
              class="space-y-1.5"
            >
              <div
                v-if="getCombinedPartsText(t) || t.raw_diagnoza"
                @click="$emit('open-diagnose', t.id || t.ticket_code || t.ticket_number)"
                class="p-2.5 rounded-xl border text-[11px] space-y-1 cursor-pointer"
                :class="isDark ? 'bg-emerald-950/25 border-emerald-500/30 text-slate-200' : 'bg-[#f0f7f1] border-[#58b347]/30 text-slate-700'"
              >
                <div v-if="getCombinedPartsText(t)" class="font-mono font-bold text-[#58b347] whitespace-pre-line">
                  <span class="text-[9.5px] font-black uppercase mr-1">Zużyto:</span>{{ getCombinedPartsText(t) }}
                </div>
                <div v-if="t.raw_diagnoza" class="line-clamp-3 whitespace-pre-line">
                  <span class="text-[9.5px] font-black uppercase text-slate-400 mr-1">Diagnoza:</span>{{ t.raw_diagnoza }}
                </div>
              </div>

              <!-- Kompletacje z kopiowaniem numeru listu przewozowego -->
              <div
                v-for="(blk, bIdx) in getParsedPartsBlocks(t.raw_info, t.req_status)"
                :key="'mblk_' + bIdx"
                class="p-2.5 rounded-xl border text-[10.5px] space-y-1"
                :class="isDark ? 'bg-slate-950/70 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
              >
                <div class="flex items-center justify-between gap-2">
                  <span v-if="blk.status" class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border truncate" :class="blk.statusColor">
                    {{ blk.status }}
                  </span>
                  <button
                    v-if="blk.trackingCopyVal"
                    type="button"
                    @click.stop="copyTrackingNumber(blk.trackingCopyVal)"
                    class="font-mono font-black text-[10px] text-sky-600 underline truncate cursor-pointer"
                  >
                    {{ blk.trackingLabel }}
                  </button>
                </div>
                <div v-if="blk.lines[0]" class="font-bold truncate">{{ blk.lines[0].text }}</div>
              </div>
            </div>
          </div>

          <div class="space-y-2 pt-1">
            <!-- Natywne selekty Technika i Statusu pod kciuk -->
            <div class="grid grid-cols-2 gap-2">
              <select
                :value="getTechDisplayName(t.technician_id)"
                @change="$emit('change-tech', t, $event.target.value)"
                :style="getTechPillStyle(t.technician_id)"
                class="h-9 px-2.5 rounded-xl border text-[11px] font-extrabold uppercase outline-none"
              >
                <option value="" class="bg-white text-slate-800">-- Brak technika --</option>
                <option v-for="tech in availableScheduleTechs" :key="tech.id || tech.name || tech" :value="tech.name || tech" class="bg-white text-slate-800">
                  {{ tech.name || tech }}
                </option>
              </select>

              <select
                :value="rowStatus(t).isAuto ? rowStatus(t).effectiveStatus : rowStatus(t).operationalStatus"
                @change="$emit('change-status', t, $event.target.value)"
                class="h-9 px-2.5 rounded-xl border text-[11px] font-extrabold outline-none"
                :class="getStatusColorClass(rowStatus(t).effectiveStatus)"
              >
                <option v-if="rowStatus(t).isAuto" :value="rowStatus(t).effectiveStatus" disabled>
                  {{ rowStatus(t).effectiveStatus }} (Auto)
                </option>
                <option value="Oczekuje na części" class="bg-white text-slate-800">Oczekuje na części</option>
                <option value="Oczekuje na realizację" class="bg-white text-slate-800">Oczekuje na realizację</option>
                <option value="Wykonano" class="bg-white text-slate-800">Wykonano</option>
              </select>
            </div>

            <!-- Rząd 1 akcji terenowych: GPS | Diagnoza | + Części | Aparat -->
            <div class="grid grid-cols-4 gap-1.5 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <a
                v-if="getTicketGpsUrl(t)"
                :href="getTicketGpsUrl(t)"
                target="_blank"
                rel="noopener noreferrer"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-transform"
                :class="isDark ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-800'"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
                <span>GPS</span>
              </a>
              <span
                v-else
                class="h-9 px-2 rounded-xl border text-[9.5px] font-bold uppercase flex items-center justify-center opacity-40"
                :class="isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-400'"
              >
                Brak GPS
              </span>

              <button
                type="button"
                @click="$emit('open-diagnose', t.id || t.ticket_code || t.ticket_number)"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider truncate active:scale-95 transition-transform cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                Diagnoza
              </button>

              <button
                type="button"
                @click="$emit('open-storage-op', t)"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider truncate active:scale-95 transition-transform cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                + Części
              </button>

              <button
                type="button"
                @click="$emit('quick-photo', t, true)"
                class="h-9 px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 active:scale-95 transition-transform cursor-pointer"
                :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'"
                title="Zrób zdjęcie aparatem prosto do Teczki Sprawy"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                <span>Foto</span>
              </button>
            </div>

            <!-- Rząd 2 dokumentów i rozliczeń: Grafik | Raport PDF + Teczka | Oferta | Rozliczenie -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5 items-center">
              <button
                type="button"
                @click="$emit('open-schedule-modal', t)"
                class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider truncate cursor-pointer"
                :class="getTicketScheduleEvent(t)
                  ? 'border-sky-300 bg-sky-50 text-sky-800'
                  : (isDark ? 'bg-slate-950 border-slate-800 text-slate-300' : 'border-slate-200 bg-white text-slate-600')"
              >
                {{ getTicketScheduleEvent(t) ? `Grafik: ${formatScheduleDate(getTicketScheduleEvent(t).start_time)}` : '+ Zaplanuj' }}
              </button>

              <div class="flex items-center gap-1">
                <a
                  v-if="rowReport(t, idx).hasExistingReport"
                  :href="rowReport(t, idx).url"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click="openDocUrlSafe(rowReport(t, idx).url, $event)"
                  class="flex-1 min-w-0 h-8 px-2 rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 text-[10px] font-black flex items-center justify-center truncate"
                  :title="rowReport(t, idx).title"
                >
                  <span class="truncate">{{ rowReport(t, idx).label }} ↗</span>
                </a>
                <button
                  type="button"
                  @click="openReportGenerator(t, idx)"
                  class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase cursor-pointer"
                  :class="rowReport(t, idx).hasExistingReport
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'flex-1 bg-[#58b347] border-[#58b347] text-white'"
                >
                  {{ rowReport(t, idx).hasExistingReport ? '+' : '+ Raport PDF' }}
                </button>
                <button
                  type="button"
                  @click="$emit('open-attachments', t)"
                  class="h-8 w-8 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 cursor-pointer"
                  title="Teczka Sprawy"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                </button>
              </div>

              <TicketOfferAction
                :ticket="t"
                :module="resolveRowModule(t)"
                :displayCode="getTicketIdDisplay(t, idx)"
                fullWidth
                @open-offer-editor="$emit('open-offer-editor', $event)"
                @jump-to-offer="$emit('jump-to-offer', $event)"
              />

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  @click="openRowSettlement(t, idx)"
                  class="flex-1 min-w-0 h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center justify-between gap-1 cursor-pointer transition-colors"
                  :class="rowSettlement(t).badgeClass"
                  :title="rowSettlement(t).title"
                >
                  <span class="truncate">{{ rowSettlement(t).label }}</span>
                  <span>{{ rowSettlement(t).hasSettlement ? '✎' : '+' }}</span>
                </button>
                <button
                  type="button"
                  @click="jumpToRowBilling(t, idx)"
                  class="h-8 w-8 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  :class="rowSettlement(t).jumpBtnClass"
                  title="Otwórz w module Rozliczenia i Biling"
                >
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- WIDOK DESKTOPOWY TABELI (>= 1024px) -->
    <div
      class="hidden lg:block border rounded-2xl shadow-sm relative z-10 w-full pb-14 min-h-[320px] transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
    >
      <table class="w-full text-left border-collapse table-fixed select-none relative z-10">
        <thead
          class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[100] shadow-sm transition-colors"
          :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
        >
          <tr>
            <th v-for="(col, idx) in visibleColumns" :key="col.id" 
                :draggable="!col.locked"
                @dragstart="$emit('drag-start', idx)"
                @dragover.prevent
                @drop="$emit('drop-col', idx)"
                :style="col.width === 'auto' ? 'min-width: 190px;' : `width: ${col.width};`" 
                class="py-3.5 px-3 border-r last:border-none first:rounded-tl-2xl last:rounded-tr-2xl cursor-pointer transition-colors"
                :class="isDark ? 'border-slate-800 hover:bg-slate-800/80 hover:text-slate-200' : 'border-slate-200/70 hover:bg-slate-200/60'"
                @click="col.sortable ? $emit('sort', col.id) : null">
              
              <div class="flex items-center justify-between w-full pointer-events-none">
                <div v-if="col.id === 'actions'" class="flex items-center justify-center w-full pointer-events-auto">
                  <div @click.stop="$emit('toggle-select-all')" class="w-1.5 h-5 rounded-full cursor-pointer transition-all" :class="isAllSelected ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-300 hover:bg-slate-400'"></div>
                </div>
                <span v-else class="truncate">{{ col.label }}</span>
                
                <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[#58b347] inline ml-1 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                  <path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>
          </tr>
        </thead>
        <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800 bg-slate-900' : 'divide-slate-200 bg-white'">
          <tr v-if="unifiedTableRows.length === 0">
            <td :colspan="visibleColumns.length" class="p-8 text-center text-slate-400 font-bold">Brak zgłoszeń pasujących do filtrów.</td>
          </tr>

          <template
            v-for="{ __rowKind, key, grp, ticket: t, idx, remainingCount } in unifiedTableRows"
            :key="key"
          >
            <!-- ============================================================== -->
            <!-- WARIANT A: WIERSZ GŁÓWNY AKCJI GRUPOWEJ (GT-XXX) W KOLUMNACH    -->
            <!-- ============================================================== -->
            <tr
              v-if="__rowKind === 'GT_MASTER'"
              @click="toggleExpandGt(grp.id)"
              class="transition-all border-y-2 border-l-[6px] !border-l-[#58b347] cursor-pointer"
              :class="isDark
                ? (isGtExpanded(grp.id)
                  ? 'bg-gradient-to-r from-[#18381f] via-[#132b1b] to-[#0f1f18] border-y-[#58b347]/55'
                  : 'bg-gradient-to-r from-[#142e19] via-[#102418] to-slate-900 hover:from-[#19381f] hover:via-[#142d1d] border-y-[#58b347]/40')
                : (isGtExpanded(grp.id)
                  ? 'bg-gradient-to-r from-[#cfeac9] via-[#dff2dc] to-[#e9f7e7] border-y-[#58b347]/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]'
                  : 'bg-gradient-to-r from-[#daf0d5] via-[#e7f5e4] to-[#f0faf0] hover:from-[#cfeac9] hover:via-[#dff2dc] hover:to-[#e9f7e7] border-y-[#58b347]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.75)]')"
            >
              <td
                v-for="col in visibleColumns"
                :key="'gtm_' + grp.id + '_' + col.id"
                class="py-3 px-3 border-r last:border-r-0 align-top"
                :class="isDark ? 'border-[#58b347]/20' : 'border-[#58b347]/25'"
              >
                <!-- 1. AKCJE (STRZAŁKA ROZWIJANIA AKORDEONU) -->
                <div v-if="col.id === 'actions'" class="flex items-center justify-center h-[148px]">
                  <button
                    type="button"
                    @click.stop="toggleExpandGt(grp.id)"
                    class="w-7 h-7 rounded-xl border flex items-center justify-center transition-all cursor-pointer shadow-2xs"
                    :class="isGtExpanded(grp.id)
                      ? 'bg-[#2c6623] text-white border-[#2c6623]'
                      : (isDark ? 'bg-slate-900/90 border-[#58b347]/45 text-emerald-400 hover:bg-[#58b347] hover:text-white' : 'bg-white/95 border-[#58b347]/55 text-[#2c6623] hover:bg-[#58b347] hover:text-white')"
                    :title="isGtExpanded(grp.id) ? 'Zwiń listę stacji akcji grupowej' : 'Rozwiń stacje objęte akcją grupową'"
                  >
                    <svg class="w-3.5 h-3.5 transition-transform duration-200" :class="isGtExpanded(grp.id) ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><path d="m6 9 6 6 6-6"/></svg>
                  </button>
                </div>

                <!-- 2. ZGŁOSZENIE I STATUS (GT-XXX + PRZYCISK ROZWIŃ STACJE) -->
                <div v-else-if="col.id === 'code'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                  <div class="mb-1">
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#2c6623] text-white text-[8.5px] font-black uppercase tracking-widest shadow-2xs">
                      AKCJA GRUPOWA
                    </span>
                  </div>

                  <div class="flex items-center gap-1.5 flex-wrap mb-0.5">
                    <span
                      @click.stop="canAdminEdit ? $emit('open-gt-edit', grp) : $emit('copy', grp.gt_number)"
                      class="font-mono font-black tracking-wider text-[14px] cursor-pointer hover:text-[#58b347] transition-colors inline-flex items-center gap-1 group/gtc"
                      :class="isDark ? 'text-emerald-300' : 'text-[#1c4516]'"
                      :title="canAdminEdit ? 'Kliknij, aby edytować akcję grupową (Admin+)' : 'Kliknij, aby skopiować kod GT'"
                    >
                      <span>{{ grp.gt_number }}</span>
                      <span v-if="canAdminEdit" class="text-[10px] text-[#58b347] opacity-0 group-hover/gtc:opacity-100">✎</span>
                    </span>
                  </div>

                  <div class="text-[10px] font-extrabold tracking-wider uppercase mb-1" :class="isDark ? 'text-emerald-400/85' : 'text-[#2c6623]'">
                    {{ grp.action_type || 'PRZEGLĄD' }}
                  </div>

                  <button
                    type="button"
                    @click.stop="toggleExpandGt(grp.id)"
                    class="mt-auto mb-1 inline-flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-xl border text-[9px] font-black tracking-wider uppercase w-full transition-all cursor-pointer shadow-2xs"
                    :class="isGtExpanded(grp.id)
                      ? 'bg-[#2c6623] text-white border-[#2c6623]'
                      : (isDark ? 'bg-slate-900/90 border-[#58b347]/45 text-emerald-300 hover:bg-[#58b347] hover:text-white' : 'bg-white/95 border-[#58b347]/55 text-[#23531c] hover:bg-[#58b347] hover:text-white')"
                  >
                    <span class="truncate">{{ isGtExpanded(grp.id) ? 'Zwiń stacje' : `Stacje (${getGtStats(grp).total})` }}</span>
                    <span>{{ isGtExpanded(grp.id) ? '▲' : '▼' }}</span>
                  </button>
                </div>

                <!-- 3. STACJE W AKCJI, POSTĘP I HORYZONT CZASOWY W KOLORYSTYCE EKOEN -->
                <div v-else-if="col.id === 'station'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                  <div class="font-black text-[13px] mb-1" :class="isDark ? 'text-slate-100' : 'text-[#1c4516]'">
                    {{ getGtStats(grp).done }} / {{ getGtStats(grp).total }} stacji
                    <span v-if="getGtStats(grp).isFiltered" class="text-[10px] font-bold text-[#58b347]">(z {{ getGtStats(grp).fullTotal }})</span>
                  </div>

                  <div
                    class="w-full h-2 rounded-full overflow-hidden mb-1.5 border"
                    :class="isDark ? 'bg-slate-950/80 border-emerald-500/25' : 'bg-white/85 border-[#58b347]/30'"
                  >
                    <div class="h-full bg-[#58b347] transition-all duration-300" :style="{ width: `${getGtStats(grp).pct}%` }"></div>
                  </div>

                  <div class="text-[10px] font-bold uppercase tracking-wider" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    Postęp realizacji: <span class="font-black" :class="isDark ? 'text-emerald-400' : 'text-[#2c6623]'">{{ getGtStats(grp).pct }}%</span>
                  </div>

                  <div
                    class="mt-auto mb-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[9.5px] font-mono font-black w-fit max-w-full truncate shadow-2xs"
                    :class="isDark
                      ? 'bg-[#0b1120]/90 text-emerald-300 border-[#58b347]/45'
                      : 'bg-white/95 text-[#23531c] border-[#58b347]/50'"
                    :title="`Planowany czas realizacji: ${grp.planned_months} mies. (${grp.start_date || '-'} -> ${grp.end_date || '-'})`"
                  >
                    <svg class="w-3 h-3 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
                    <span class="truncate">{{ grp.planned_months }} mies. • {{ formatGtShortDate(grp.start_date) }}–{{ formatGtShortDate(grp.end_date) }}</span>
                  </div>
                </div>

                <!-- 4. KLIENT I ZESPÓŁ TECHNIKÓW BIORĄCYCH UDZIAŁ -->
                <div v-else-if="col.id === 'client_contact'" class="h-[148px] overflow-y-auto ticket-custom-scrollbar pr-1 flex flex-col pt-1" @click.stop>
                  <div
                    @click="$emit('copy', grp.client_name)"
                    class="text-[10px] font-bold uppercase tracking-wider block mb-1.5 cursor-pointer hover:text-[#58b347] transition-colors"
                    :class="isDark ? 'text-slate-200' : 'text-slate-700'"
                  >
                    {{ grp.client_name || 'EKOEN' }}
                  </div>

                  <div class="text-[9px] font-black uppercase tracking-widest text-slate-400 mb-1">
                    Zespół ({{ getGtTeam(grp).length }}):
                  </div>
                  <div class="flex flex-wrap gap-1">
                    <span
                      v-for="tName in getGtTeam(grp)"
                      :key="tName"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9.5px] font-bold border max-w-full truncate"
                      :style="getTechPillStyle(tName)"
                    >
                      <span class="truncate">{{ tName }}</span>
                    </span>
                    <span v-if="getGtTeam(grp).length === 0" class="text-[10px] italic text-slate-400">Brak techników</span>
                  </div>
                </div>

                <!-- 5. TYTUŁ I WYTYCZNE AKCJI GRUPOWEJ -->
                <div v-else-if="col.id === 'description'" class="h-[148px] overflow-y-auto ticket-custom-scrollbar pr-1 flex flex-col pt-1">
                  <div
                    @click.stop="canAdminEdit ? $emit('open-gt-edit', grp) : $emit('copy', grp.title + '\n' + (grp.description || ''))"
                    class="cursor-pointer group/gtdesc transition-colors"
                    :class="canAdminEdit ? 'hover:text-[#58b347]' : ''"
                  >
                    <div class="flex items-center justify-between gap-2 mb-1.5">
                      <span class="block font-black text-[11px] uppercase tracking-wider" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        {{ grp.title }}
                      </span>
                      <span v-if="canAdminEdit" class="text-[9px] font-black uppercase text-[#58b347] opacity-0 group-hover/gtdesc:opacity-100 shrink-0">
                        ✎ Edytuj
                      </span>
                    </div>
                    <div class="text-[11px] font-medium whitespace-pre-wrap break-words leading-relaxed" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                      {{ grp.description || 'Rozwiń wiersz akcji grupowej, aby zarządzać poszczególnymi stacjami QP.' }}
                    </div>
                  </div>
                </div>

                <!-- 6. ZESPÓŁ / STATUS AKCJI / EDYCJA MASOWA (IDENTYCZNY UKŁAD 3 PIGUŁEK) -->
                <div v-else-if="col.id === 'tech_parts'" class="h-[148px] overflow-visible flex flex-col items-start gap-1.5 relative pt-1" @click.stop>
                  <button
                    type="button"
                    @click="toggleExpandGt(grp.id)"
                    class="w-full px-2.5 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-center shadow-sm truncate border transition-all cursor-pointer block"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[#58b347]' : 'bg-white border-slate-200 text-slate-800 hover:border-[#58b347]'"
                  >
                    {{ getGtTeam(grp).length > 0 ? `Zespół (${getGtTeam(grp).length} tech.)` : 'Przypisz zespół' }}
                  </button>

                  <!-- Status całej akcji GT -->
                  <div class="relative w-full">
                    <button
                      type="button"
                      @click.stop="canAdminEdit ? toggleGtStatusDrop(grp.id) : toggleExpandGt(grp.id)"
                      class="border rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-center shadow-sm transition-colors w-full truncate block"
                      :class="[
                        getGtMasterStatusClass(grp.status),
                        canAdminEdit ? 'cursor-pointer' : 'cursor-default'
                      ]"
                    >
                      {{ grp.status || 'W REALIZACJI' }}
                    </button>

                    <div
                      v-if="activeGtStatusDropId === grp.id && canAdminEdit"
                      @click.stop
                      class="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-2xl z-[220] overflow-hidden flex flex-col animate-fadeIn"
                    >
                      <button
                        v-for="stOpt in ['W REALIZACJI', 'WSTRZYMANA', 'ZAKOŃCZONA']"
                        :key="stOpt"
                        type="button"
                        @click="changeGtMasterStatus(grp, stOpt)"
                        class="px-3 py-2.5 text-[9px] font-black uppercase text-slate-700 hover:bg-[#f0f7f1] hover:text-[#2c6623] border-b last:border-none border-slate-100 text-center cursor-pointer"
                      >
                        {{ grp.status === stOpt ? '✓ ' : '' }}{{ stOpt }}
                      </button>
                    </div>
                  </div>

                  <!-- Przycisk modala Edycji Masowej (w miejscu Zaplanuj) -->
                  <button
                    v-if="canAdminEdit"
                    type="button"
                    @click.stop="openGtBulkFromRow(grp)"
                    class="w-full rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-1 border transition-colors cursor-pointer truncate"
                    :class="getGtSelectedIds(grp.id).length > 0
                      ? 'bg-[#58b347] text-white border-[#58b347] shadow-xs'
                      : (isDark ? 'bg-slate-900 border-dashed border-slate-700 text-slate-300 hover:border-[#58b347] hover:text-[#58b347]' : 'bg-white border-dashed border-slate-300 text-slate-500 hover:border-[#58b347] hover:text-[#58b347]')"
                  >
                    <span class="truncate">✎ Edycja masowa{{ getGtSelectedIds(grp.id).length ? ` (${getGtSelectedIds(grp.id).length})` : '' }}</span>
                  </button>
                </div>

                <!-- 7. UŻYTE CZĘŚCI — PODSUMOWANIE AKCJI GT -->
                <div v-else-if="col.id === 'used_parts'" class="h-[148px] overflow-y-auto overflow-x-hidden ticket-custom-scrollbar pr-1 pt-1 pb-1 flex flex-col gap-1.5" @click.stop>
                  <button
                    v-if="getGtStats(grp).waitingParts > 0"
                    type="button"
                    @click="expandGtWithSubFilter(grp.id, 'PARTS')"
                    class="w-full rounded-xl px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-wider border bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100 text-left flex items-center justify-between cursor-pointer"
                  >
                    <span class="truncate">Brak części</span>
                    <span class="font-mono font-black">{{ getGtStats(grp).waitingParts }}</span>
                  </button>

                  <div
                    v-if="getGtStats(grp).withParts > 0"
                    @click="toggleExpandGt(grp.id)"
                    class="p-2 rounded-xl border text-[10px] font-bold cursor-pointer"
                    :class="isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-[#f0f7f1] border-[#58b347]/30 text-[#2c6623]'"
                  >
                    Zużyto części na {{ getGtStats(grp).withParts }} st.
                  </div>

                  <div
                    v-if="getGtStats(grp).waitingParts === 0 && getGtStats(grp).withParts === 0"
                    @click="toggleExpandGt(grp.id)"
                    class="w-full rounded-xl px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-widest border border-dashed text-center cursor-pointer"
                    :class="isDark ? 'border-slate-700 text-slate-500' : 'border-slate-200 text-slate-400'"
                  >
                    Części per stacja ▼
                  </div>
                </div>

                <!-- 8. DIAGNOZA — SZYBKI BILANS STACJI W AKCJI -->
                <div v-else-if="col.id === 'diagnoza'" class="h-[148px] overflow-y-auto overflow-x-hidden ticket-custom-scrollbar pr-1 pt-1 pb-1 flex flex-col gap-1.5" @click.stop>
                  <button
                    type="button"
                    @click="expandGtWithSubFilter(grp.id, 'TODO')"
                    class="w-full px-2.5 py-1.5 rounded-xl border text-[9.5px] font-extrabold flex items-center justify-between cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-[#58b347]' : 'bg-white border-slate-200 text-slate-600 hover:border-[#58b347]'"
                  >
                    <span>Do zrobienia:</span>
                    <span class="font-mono font-black text-sky-600">{{ getGtStats(grp).todo }}</span>
                  </button>

                  <button
                    type="button"
                    @click="expandGtWithSubFilter(grp.id, 'DONE')"
                    class="w-full px-2.5 py-1.5 rounded-xl border text-[9.5px] font-extrabold flex items-center justify-between cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-[#58b347]' : 'bg-white border-slate-200 text-slate-600 hover:border-[#58b347]'"
                  >
                    <span>Wykonane:</span>
                    <span class="font-mono font-black text-[#58b347]">{{ getGtStats(grp).done }}</span>
                  </button>

                  <button
                    v-if="getGtStats(grp).noPdf > 0"
                    type="button"
                    @click="expandGtWithSubFilter(grp.id, 'NO_PDF')"
                    class="w-full px-2.5 py-1 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-[9px] font-black uppercase flex items-center justify-between cursor-pointer"
                  >
                    <span>Wykonane bez PDF:</span>
                    <span class="font-mono">{{ getGtStats(grp).noPdf }}</span>
                  </button>
                </div>

                <!-- 9. RAPORT ZBIORCZY / OFERTA / STACJE / UWAGI (IDENTYCZNE 4 WIERSZE) -->
                <div v-else-if="col.id === 'audit'" class="h-[148px] overflow-visible flex flex-col justify-between py-0.5 relative" @click.stop>
                  <!-- 1. Raport Zbiorczy + Teczka GT -->
                  <div class="flex items-center gap-1 w-full">
                    <button
                      type="button"
                      :disabled="generatingGtSummaryId === grp.id"
                      @click.stop="handleBuildGtSummary(grp)"
                      class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border flex items-center justify-between gap-1 transition-all cursor-pointer disabled:opacity-50"
                      :class="grp.summary_url
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-[#58b347]/40 bg-[#f0f7f1] text-[#2c6623] hover:bg-[#eaf5e9]'"
                      title="Wygeneruj lub otwórz zbiorczy arkusz podsumowujący wszystkie stacje w akcji"
                    >
                      <span class="truncate">{{ generatingGtSummaryId === grp.id ? 'Generuję...' : `Zbiorczy (${getGtStats(grp).pdfs} PDF)` }}</span>
                      <span>↗</span>
                    </button>

                    <a
                      v-if="grp.folder_url"
                      :href="grp.folder_url"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="w-7 h-[26px] rounded-xl border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100 flex items-center justify-center shrink-0 transition-colors"
                      title="Otwórz wspólną Teczkę Akcji GT na Dysku Google"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                    </a>
                  </div>

                  <!-- 2. Oferta zbiorcza dla akcji GT -->
                  <TicketOfferAction
                    :ticket="buildGtOfferStub(grp)"
                    module="ekoen"
                    :displayCode="grp.gt_number"
                    fullWidth
                    @open-offer-editor="$emit('open-offer-editor', $event)"
                    @jump-to-offer="$emit('jump-to-offer', $event)"
                  />

                  <!-- 3. Zarządzanie stacjami (+ Stacje / Usuń akcję) dla Admin+ -->
                  <div v-if="canAdminEdit" class="flex items-center gap-1 w-full">
                    <button
                      type="button"
                      @click.stop="$emit('open-gt-edit', grp)"
                      class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border transition-colors cursor-pointer truncate text-left flex items-center justify-between"
                      :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[#58b347]' : 'bg-white border-slate-200 text-slate-700 hover:border-[#58b347] hover:text-[#2c6623]'"
                      title="Dodaj kolejne stacje QP lub zmień ustawienia akcji"
                    >
                      <span class="truncate">+ Stacje / Edytuj</span>
                      <span>✎</span>
                    </button>
                    <button
                      type="button"
                      @click.stop="$emit('delete-gt', grp)"
                      class="w-7 h-[26px] rounded-xl border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer text-[10px] font-black"
                      title="Usuń całą akcję GT (z kopią w Koszu)"
                    >✕</button>
                  </div>

                  <!-- 4. Podsumowanie uwag na stacjach -->
                  <button
                    v-if="getGtStats(grp).attn > 0"
                    type="button"
                    @click.stop="expandGtWithSubFilter(grp.id, 'ATTN')"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-black uppercase tracking-wider border bg-red-50 text-red-700 border-red-300 hover:bg-red-100 flex items-center justify-between cursor-pointer"
                  >
                    <span class="truncate">★ Uwagi na stacjach</span>
                    <span class="font-mono">{{ getGtStats(grp).attn }}</span>
                  </button>
                  <div
                    v-else
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest border text-center truncate"
                    :class="isDark ? 'border-slate-800 text-slate-600' : 'border-slate-100 text-slate-300'"
                  >
                    Brak uwag (0)
                  </div>
                </div>
              </td>
            </tr>

            <!-- ============================================================== -->
            <!-- WARIANT B: PASEK POD-FILTRÓW ROZWINIĘTEJ AKCJI GT              -->
            <!-- ============================================================== -->
            <tr
              v-else-if="__rowKind === 'GT_SUBBAR'"
              class="border-b border-l-[6px] !border-l-[#58b347]"
              :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e2f2df] border-[#58b347]/35'"
            >
              <td :colspan="visibleColumns.length" class="px-4 py-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="text-[9.5px] font-black uppercase tracking-widest text-[#58b347] mr-1">
                      ↳ {{ grp.gt_number }}:
                    </span>
                    <button
                      v-for="pill in getGtSubPills(grp)"
                      :key="pill.id"
                      type="button"
                      @click="setGtSubFilter(grp.id, pill.id)"
                      class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                      :class="getGtSubFilter(grp.id) === pill.id
                        ? 'bg-[#58b347] text-white border-[#58b347]'
                        : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-[#58b347]' : 'bg-white border-slate-200 text-slate-600 hover:border-[#58b347]')"
                    >
                      {{ pill.label }} ({{ pill.count }})
                    </button>

                    <input
                      type="text"
                      :value="gtSearchByGroup[grp.id] || ''"
                      @input="gtSearchByGroup[grp.id] = $event.target.value"
                      :placeholder="`Szukaj QP lub miasta w ${grp.gt_number}...`"
                      class="h-7 px-2.5 rounded-lg border text-[10.5px] font-bold outline-none focus:border-[#58b347] w-48"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                    />
                  </div>

                  <div v-if="canAdminEdit" class="flex items-center gap-1.5">
                    <button
                      type="button"
                      @click="toggleSelectAllGtSubItems(grp)"
                      class="px-2.5 py-1 rounded-lg border text-[9.5px] font-extrabold uppercase cursor-pointer"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'"
                    >
                      {{ areAllVisibleGtSelected(grp) ? 'Odznacz widoczne' : `Zaznacz widoczne (${getFilteredGtSubItems(grp).length})` }}
                    </button>
                    <button
                      v-if="getGtSelectedIds(grp.id).length > 0"
                      type="button"
                      @click="openGtBulkFromRow(grp)"
                      class="px-3 py-1 rounded-lg bg-[#58b347] hover:bg-[#499b3a] text-white text-[9.5px] font-black uppercase tracking-wider cursor-pointer shadow-2xs"
                    >
                      ✎ Edytuj zaznaczone ({{ getGtSelectedIds(grp.id).length }})
                    </button>
                  </div>
                </div>
              </td>
            </tr>

            <!-- ============================================================== -->
            <!-- WARIANT C: PRZYCISK DOŁADOWANIA KOLEJNYCH STACJI (DLA 100+ QP) -->
            <!-- ============================================================== -->
            <tr
              v-else-if="__rowKind === 'GT_MORE'"
              class="border-b border-l-[6px] !border-l-[#58b347]"
              :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e7f5e5] border-[#58b347]/35'"
            >
              <td :colspan="visibleColumns.length" class="px-4 py-2 text-center">
                <div class="inline-flex items-center gap-3">
                  <button
                    type="button"
                    @click="showMoreGtItems(grp.id, 40)"
                    class="px-3.5 py-1 rounded-xl border border-[#58b347]/50 bg-white hover:bg-[#f0f7f1] text-[#2c6623] text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-2xs"
                  >
                    Pokaż kolejne stacje w {{ grp.gt_number }} (pozostało: {{ remainingCount }}) ▼
                  </button>
                  <button
                    type="button"
                    @click="showMoreGtItems(grp.id, 9999)"
                    class="text-[10px] font-extrabold text-[#2c6623] hover:underline cursor-pointer"
                  >
                    Pokaż wszystkie
                  </button>
                </div>
              </td>
            </tr>

            <!-- ============================================================== -->
            <!-- WARIANT D: POJEDYNCZE ZLECENIE LUB STACJA PODRZĘDNA GT-XXX/001 -->
            <!-- ============================================================== -->
            <tr
              v-else
              class="transition-colors border-b hover:bg-[#eaf5e9]/80"
              :class="[
                isDark ? 'border-slate-800' : 'border-slate-200/90',
                t.__isGtItem ? 'border-l-[6px] !border-l-[#58b347]/75' : '',
                (t.__isGtItem ? isGtItemSelected(t.__gtId, t.id) : selectedIds.includes(t.id))
                  ? (isDark ? 'bg-emerald-950/40' : 'bg-[#dff1dc]')
                  : (t.__isGtItem
                    ? (isDark ? (idx % 2 === 0 ? 'bg-[#0d1c14]' : 'bg-[#12261b]') : (idx % 2 === 0 ? 'bg-[#f3faf2]' : 'bg-[#e7f4e5]'))
                    : (isDark
                      ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85')
                      : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')))
              ]"
            >
              <td
                v-for="col in visibleColumns"
                :key="col.id"
                class="py-3 px-3 border-r last:border-r-0 align-top"
                :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'"
              >
                <!-- AKCJE -->
                <div v-if="col.id === 'actions'" class="flex items-center justify-center h-[48px]">
                  <div
                    @click.stop="t.__isGtItem ? toggleGtItemSelect(t.__gtId, t.id) : $emit('toggle-select', t.id)"
                    class="w-1.5 h-6 rounded-full cursor-pointer transition-all"
                    :class="(t.__isGtItem ? isGtItemSelected(t.__gtId, t.id) : selectedIds.includes(t.id))
                      ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110'
                      : 'bg-slate-200 hover:bg-slate-400'"
                  ></div>
                </div>

                <!-- ID I STATUS -->
                <div v-else-if="col.id === 'code'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                  <div class="flex items-center gap-1.5 flex-wrap mb-1.5">
                    <span v-if="t.__isGtItem" class="text-[#58b347] font-black text-xs leading-none">↳</span>
                    <span
                      @click.stop="t.__isGtItem ? $emit('copy', getTicketIdDisplay(t, idx)) : handleCodeClick(t, idx)"
                      class="font-black tracking-wider text-[13px] cursor-pointer transition-colors inline-flex items-center gap-1 group/code"
                      :class="[
                        isDark ? 'text-slate-100' : 'text-slate-800',
                        (!t.__isGtItem && canAdminEdit && resolveRowModule(t) === 'ekoen') ? 'hover:text-[#58b347]' : 'hover:opacity-70'
                      ]"
                      :title="(!t.__isGtItem && canAdminEdit && resolveRowModule(t) === 'ekoen') ? 'Kliknij, aby edytować zlecenie (Admin+)' : 'Kliknij, aby skopiować ID'"
                    >
                      <span>{{ getTicketIdDisplay(t, idx) }}</span>
                      <span v-if="!t.__isGtItem && canAdminEdit && resolveRowModule(t) === 'ekoen'" class="text-[10px] text-[#58b347] opacity-0 group-hover/code:opacity-100 transition-opacity">✎</span>
                    </span>
                    <span
                      v-if="t.linked_ekoen_id && store.activeModule !== 'ekoen'"
                      @click.stop="$emit('copy', t.linked_ekoen_id)"
                      class="inline-flex items-center px-1.5 py-0.5 rounded-md text-[9px] font-black tracking-wider uppercase border cursor-pointer transition-colors"
                      :class="isDark
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40 hover:bg-cyan-500/25'
                        : 'bg-cyan-50 text-cyan-900 border-cyan-300 hover:bg-cyan-100'"
                      :title="`Powiązane zgłoszenie Ekoen: ${t.linked_ekoen_id} (kliknij, aby skopiować)`"
                    >
                      {{ t.linked_ekoen_id }}
                    </span>
                  </div>

                  <div v-if="store.activeModule !== 'ekoen' && !t.__isGtItem" @click.stop="$emit('copy', t.status)" class="text-[10px] font-bold text-slate-500 tracking-wider text-left mb-0.5 uppercase cursor-pointer hover:text-slate-800 transition-colors w-fit" title="Kopiuj status">{{ t.status || 'BRAK STATUSU' }}</div>
                  <div @click.stop="$emit('copy', t.category || t.priority)" class="text-[10px] font-bold text-blue-600 tracking-wider text-left uppercase cursor-pointer hover:text-blue-800 transition-colors w-fit" title="Kopiuj kategorię">{{ t.category || t.priority || 'INNE' }}</div>

                  <!-- DOLNA AKCJA DLA STACJI WEWNĄTRZ AKCJI GRUPOWEJ (ODEPNIJ / USUŃ) -->
                  <div v-if="t.__isGtItem" class="mt-auto mb-1 flex items-center gap-1 w-full" @click.stop>
                    <template v-if="canAdminEdit">
                      <button
                        type="button"
                        @click.stop="$emit('detach-gt-item', { group: t.__gtGroup, item: t.__rawItem })"
                        class="flex-1 min-w-0 inline-flex items-center justify-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-800 px-2 py-1 rounded-lg border border-amber-300 transition-all text-[8.5px] font-black tracking-wider uppercase cursor-pointer truncate"
                        title="Odepnij z akcji grupowej i utwórz osobne zlecenie QP-XXX-001"
                      >
                        <span class="truncate">Odepnij ↗</span>
                      </button>
                      <button
                        type="button"
                        @click.stop="$emit('remove-gt-item', { group: t.__gtGroup, item: t.__rawItem })"
                        class="w-6 h-[24px] rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[9.5px] font-black flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                        title="Usuń tę stację z akcji grupowej"
                      >✕</button>
                    </template>
                    <span v-else class="px-2 py-0.5 rounded-md bg-[#f0f7f1] border border-[#58b347]/30 text-[#2c6623] text-[8.5px] font-black uppercase">
                      Akcja {{ t.__gtNumber }}
                    </span>
                  </div>

                  <!-- LINK AXON CONNECT (W ZAKŁADCE AXON / HISTORIA) -->
                  <a 
                    v-else-if="getAxonUrl(t)" 
                    :href="getAxonUrl(t)" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    @click.stop
                    class="mt-auto mb-1 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-slate-800 text-slate-600 hover:text-white px-2.5 py-1 rounded-lg border border-slate-200 hover:border-slate-800 transition-all active:scale-95 w-fit group"
                    title="Otwórz zlecenie w Axon Connect"
                  >
                    <span class="text-[9px] font-black tracking-[0.14em] uppercase leading-none">AXON</span>
                    <svg class="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  </a>

                  <!-- PRZEKAZANIE DO AXON CONNECT (TYLKO POJEDYNCZE ZLECENIA EKOEN) -->
                  <div v-else-if="store.activeModule === 'ekoen'" class="mt-auto mb-1 w-full">
                    <div v-if="editingAxonLinkId === t.id || (isForwardedToAxon(t) && !t.axon_ticket_id)" class="flex flex-col gap-1 w-full" @click.stop>
                      <div class="flex items-center justify-between">
                        <span class="text-[8px] font-black uppercase tracking-wider text-amber-700">Wpisz ID z Axon</span>
                        <button type="button" @click.stop="cancelAxonForward(t, idx)" class="text-[10px] font-black text-slate-400 hover:text-red-500 leading-none px-1" title="Anuluj przekazanie do Axon">✕</button>
                      </div>
                      <div class="flex items-center gap-1">
                        <input
                          type="text"
                          :value="getDraftAxonId(t)"
                          @input="setDraftAxonId(t.id, $event.target.value)"
                          @keydown.enter.prevent="saveAxonIdForEkoen(t, idx)"
                          placeholder="ID np. 584"
                          class="w-full min-w-0 text-[10px] font-mono font-bold text-slate-900 bg-amber-50/70 border border-amber-300 rounded-lg px-2 py-1 outline-none focus:border-[#58b347] focus:bg-white"
                        />
                        <button
                          type="button"
                          @click.stop="saveAxonIdForEkoen(t, idx)"
                          class="px-2 py-1 rounded-lg bg-[#58b347] hover:bg-[#499b3a] text-white text-[10px] font-black shrink-0 shadow-sm cursor-pointer"
                          title="Zapisz powiązane ID Axon"
                        >
                          ✓
                        </button>
                      </div>
                    </div>

                    <div v-else-if="t.axon_ticket_id" class="flex items-center gap-1">
                      <a
                        :href="`https://axon-connect.ekoenergetyka.com.pl/partner/service-jobs/${encodeURIComponent(t.axon_ticket_id)}`"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click.stop
                        class="inline-flex items-center gap-1 bg-slate-50 hover:bg-slate-800 text-slate-800 hover:text-white px-2 py-1 rounded-lg border border-slate-200 hover:border-slate-800 transition-all text-[9px] font-black tracking-wider uppercase truncate"
                        :title="`Otwórz powiązane zlecenie Axon #${t.axon_ticket_id}`"
                      >
                        <span>AC #{{ t.axon_ticket_id }}</span>
                        <svg class="w-2.5 h-2.5 shrink-0 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                      </a>
                      <button
                        type="button"
                        @click.stop="startEditAxonId(t)"
                        class="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
                        title="Zmień lub usuń ID Axon"
                      >
                        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                      </button>
                    </div>

                    <button
                      v-else
                      type="button"
                      @click.stop="initiateAxonForward(t, idx)"
                      class="inline-flex items-center gap-1 bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 px-2.5 py-1 rounded-lg border border-slate-200 hover:border-indigo-300 transition-all active:scale-95 text-[9px] font-black tracking-wider uppercase w-fit cursor-pointer"
                      title="Przekaż zgłoszenie do Axon Connect"
                    >
                      <span>Przekaż do AC</span>
                      <svg class="w-2.5 h-2.5 shrink-0 opacity-60" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                    </button>
                  </div>
                </div>

                <!-- STACJA -->
              <div v-else-if="col.id === 'station'" class="h-[148px] overflow-hidden flex flex-col pt-1">
                <div @click.stop="$emit('open-analytics', t.qp_id || t.station_id)" class="font-black text-[13px] text-slate-800 cursor-pointer hover:text-[#58b347] transition-colors mb-1.5" :title="`Otwórz analitykę stacji: ${t.qp_id_full || t.station_id || t.qp_id || '-'}`">
                  {{ getShortQp(t.qp_id || t.station_id) }}
                </div>
                <div @click.stop="$emit('copy', t.product || t.manufacturer)" class="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1 cursor-pointer hover:text-blue-600 transition-colors w-fit">{{ t.product || t.manufacturer || 'Brak produktu' }}</div>
                <div @click.stop="$emit('copy', [t.city, t.postcode, t.address].filter(Boolean).join(', '))" class="text-[10px] text-slate-400 whitespace-normal leading-tight line-clamp-2 cursor-pointer hover:text-blue-600 transition-colors w-fit">{{ [t.city, t.postcode, t.address].filter(Boolean).join(', ') || 'Brak adresu' }}</div>

                <!-- LINK EOS -->
                <a 
                  v-if="getEosUrl(t)" 
                  :href="getEosUrl(t)" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  @click.stop
                  class="mt-auto mb-1 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-[#f0f7f1] text-slate-600 hover:text-[#2c6623] px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#58b347]/50 transition-all active:scale-95 w-fit group"
                  title="Otwórz stację w systemie EOS"
                >
                  <span class="text-[10px] font-black tracking-wider leading-none">
                    E<span class="font-mono font-bold text-slate-400">{</span><span class="font-mono font-bold text-[#58b347]">}</span>S
                  </span>
                  <svg class="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 transition-opacity" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                </a>
              </div>

              <!-- KLIENT -->
              <div v-else-if="col.id === 'client_contact'" class="h-[148px] overflow-y-auto ticket-custom-scrollbar pr-1 flex flex-col pt-1">
                <div
                  @click.stop="$emit('copy', resolveRowClientName(t))"
                  class="text-[10.5px] font-black uppercase tracking-wider block mb-1 cursor-pointer hover:text-[#58b347] transition-colors leading-snug"
                  :class="resolveRowClientName(t) ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400 italic'"
                >
                  {{ resolveRowClientName(t) || 'Brak klienta' }}
                </div>
                <div class="text-[10px] text-slate-500 font-medium mt-1 leading-relaxed space-y-0.5">
                  <span v-if="resolveRowContactPerson(t)" @click.stop="$emit('copy', resolveRowContactPerson(t))" class="block cursor-pointer hover:text-blue-600 break-words">
                    <span class="font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">Osoba:</span> {{ resolveRowContactPerson(t) }}
                  </span>
                  <span v-if="t.contact_phone" @click.stop="$emit('copy', t.contact_phone)" class="block font-mono cursor-pointer hover:text-blue-600">
                    <span class="font-sans font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">Tel:</span> {{ t.contact_phone }}
                  </span>
                  <span v-if="t.contact_email" @click.stop="$emit('copy', t.contact_email)" class="block cursor-pointer hover:text-blue-600 break-all">
                    <span class="font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">Email:</span> {{ t.contact_email }}
                  </span>
                </div>
              </div>

              <!-- OPIS ZGŁOSZENIA -->
              <div v-else-if="col.id === 'description'" class="h-[148px] overflow-y-auto ticket-custom-scrollbar pr-1 flex flex-col pt-1">
                <div
                  @click.stop="handleDescriptionClick(t)"
                  class="cursor-pointer transition-colors group/desc"
                  :class="canAdminEdit && resolveRowModule(t) === 'ekoen' ? 'hover:text-[#58b347]' : 'hover:text-blue-600'"
                  :title="canAdminEdit && resolveRowModule(t) === 'ekoen' ? 'Kliknij, aby edytować zlecenie (Admin+)' : 'Kliknij, aby skopiować treść'"
                >
                  <div class="flex items-center justify-between gap-2 mb-1.5 pointer-events-none">
                    <span v-if="t.title || t.subject" class="block font-black text-[11px] text-slate-800 uppercase tracking-wider">{{ t.title || t.subject }}</span>
                    <span v-if="canAdminEdit && resolveRowModule(t) === 'ekoen'" class="text-[9px] font-black uppercase text-[#58b347] opacity-0 group-hover/desc:opacity-100 transition-opacity shrink-0">✎ Edytuj</span>
                  </div>
                  <div class="text-[11px] text-slate-600 font-medium whitespace-pre-wrap break-words leading-relaxed pointer-events-none">{{ t.description || '-' }}</div>
                </div>
              </div>

              <!-- TECHNIK I STATUS WEW. -->
              <div v-else-if="col.id === 'tech_parts'" class="h-[148px] overflow-visible flex flex-col items-start gap-1 relative pt-1">
                <!-- PIGUŁKA TECHNIKA (CZARNY TEKST + WYBÓR Z LISTY) -->
                <div class="relative w-full">
                  <button
                    type="button"
                    @click.stop="toggleTechDrop(t.id)"
                    class="w-full px-2.5 py-1.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-center shadow-sm truncate border transition-all cursor-pointer block hover:brightness-95"
                    :style="getTechPillStyle(t.technician_id)"
                    :title="getTechDisplayName(t.technician_id) ? `Technik: ${getTechDisplayName(t.technician_id)} (kliknij, aby zmienić)` : 'Kliknij, aby przypisać technika'"
                  >
                    {{ getTechDisplayName(t.technician_id) || 'Brak technika' }}
                  </button>

                  <div
                    v-if="activeTechDropId === t.id"
                    @click.stop
                    class="absolute top-full left-0 mt-1 w-48 max-h-60 overflow-y-auto ticket-custom-scrollbar bg-white border border-slate-200 rounded-xl shadow-2xl z-[225] flex flex-col animate-fadeIn"
                  >
                    <div
                      @click="selectTechnician(t, '')"
                      class="px-3 py-2 text-[9px] font-black uppercase text-slate-400 hover:bg-slate-50 cursor-pointer border-b border-slate-100 text-center"
                    >
                      Wyczyść technika
                    </div>
                    <div
                      v-for="tech in availableScheduleTechs"
                      :key="tech.id || tech.name || tech"
                      @click="selectTechnician(t, tech.name || tech)"
                      class="px-3 py-2 text-[10px] font-extrabold uppercase text-slate-900 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-none flex items-center gap-2"
                    >
                      <span
                        class="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                        :style="{ backgroundColor: tech.zone_color || tech.color || '#cbd5e1' }"
                      ></span>
                      <span class="truncate">{{ tech.name || tech }}</span>
                    </div>
                  </div>
                </div>
                
                <div class="relative w-full mt-1">
                  <button
                    type="button"
                    @click.stop="closeLocalPopovers(); $emit('toggle-drop', t.id)"
                    :class="getStatusColorClass(rowStatus(t).effectiveStatus)"
                    class="border rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest text-center shadow-sm cursor-pointer transition-colors w-full truncate block"
                    :title="rowStatus(t).reasons.length ? `Wstępnie rozliczone — ${rowStatus(t).reasons.join(' • ')}` : `Status roboczy: ${rowStatus(t).operationalStatus}`"
                  >
                    {{ rowStatus(t).effectiveStatus }}
                  </button>

                  <div v-if="activeDropId === t.id" @click.stop class="absolute top-full left-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-2xl z-[200] overflow-hidden flex flex-col animate-fadeIn">
                    <!-- Podpowiedź dlaczego zlecenie ma status Wstępnie rozliczone -->
                    <div v-if="rowStatus(t).reasons.length > 0" class="px-2.5 py-2 bg-orange-50/90 border-b border-orange-100 text-[8.5px] font-bold text-orange-800 leading-snug">
                      <div class="font-black uppercase tracking-wider text-orange-600 mb-0.5">Do zamknięcia brakuje:</div>
                      <div v-for="(rsn, rIdx) in rowStatus(t).reasons" :key="rIdx">• {{ rsn }}</div>
                    </div>

                    <div
                      @click="$emit('change-status', t, 'Oczekuje na części')"
                      class="px-2.5 py-2.5 text-[9px] font-black uppercase text-purple-600 hover:bg-purple-50 cursor-pointer text-center border-b border-slate-100 flex items-center justify-center gap-1"
                    >
                      <span v-if="rowStatus(t).operationalStatus === 'Oczekuje na części'">✓</span>
                      <span>Oczekuje na części</span>
                    </div>

                    <div
                      @click="$emit('change-status', t, 'Oczekuje na realizację')"
                      class="px-2.5 py-2.5 text-[9px] font-black uppercase text-blue-600 hover:bg-blue-50 cursor-pointer text-center border-b border-slate-100 flex items-center justify-center gap-1"
                    >
                      <span v-if="rowStatus(t).operationalStatus === 'Oczekuje na realizację'">✓</span>
                      <span>Oczekuje na realizację</span>
                    </div>

                    <div
                      @click="$emit('change-status', t, 'Wykonano')"
                      class="px-2.5 py-2.5 text-[9px] font-black uppercase text-[#58b347] hover:bg-[#eaf5e9] cursor-pointer text-center flex items-center justify-center gap-1"
                    >
                      <span v-if="rowStatus(t).operationalStatus === 'Wykonano'">✓</span>
                      <span>Wykonano</span>
                    </div>

                    <!-- Opcja awaryjnego cofnięcia do "Nowe" wyłącznie dla Koordynatora / Admina -->
                    <div
                      v-if="canManageAttention && rowStatus(t).operationalStatus !== 'Nowe'"
                      @click="$emit('change-status', t, 'Nowe')"
                      class="px-2 py-2 text-[8.5px] font-black uppercase text-slate-400 hover:bg-slate-50 cursor-pointer text-center border-t border-slate-100"
                    >
                      ↺ Cofnij do: Nowe
                    </div>
                  </div>
                </div>

                <!-- TERMIN W HARMONOGRAMIE + SZYBKIE PLANOWANIE -->
                <div class="relative w-full mt-0.5 flex flex-col items-center">
                  <button
                    type="button"
                    @click.stop="openQuickSchedule(t)"
                    class="w-full rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-widest flex items-center justify-center gap-1.5 border transition-colors cursor-pointer truncate"
                    :class="getTicketScheduleEvent(t)
                      ? 'bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100'
                      : 'bg-white text-slate-400 border-dashed border-slate-300 hover:border-[#58b347] hover:text-[#58b347]'"
                    :title="getTicketScheduleEvent(t) ? 'Kliknij, aby dodać kolejną wizytę lub zmienić termin' : 'Kliknij, aby zaplanować w harmonogramie'"
                  >
                    <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    <span class="truncate">{{ getTicketScheduleEvent(t) ? formatScheduleDate(getTicketScheduleEvent(t).start_time) : 'Zaplanuj' }}</span>
                  </button>

                  <!-- NAPIS "POPRZEDNIE WIZYTY" + TOOLTIP ZE WSZYSTKIMI WIZYTAMI -->
                  <div
                    v-if="getTicketScheduleEvents(t).length > 1"
                    class="relative group/visits w-full text-center mt-1"
                    @click.stop
                  >
                    <span class="inline-block text-[8.5px] leading-none font-extrabold uppercase tracking-wider text-slate-400 group-hover/visits:text-sky-600 border-b border-dashed border-slate-300 group-hover/visits:border-sky-400 pb-0.5 cursor-help transition-colors">
                      Poprzednie wizyty ({{ getTicketScheduleEvents(t).length - 1 }})
                    </span>

                    <!-- Dymek (Tooltip) ze wszystkimi wizytami -->
                    <div class="hidden group-hover/visits:flex flex-col gap-1.5 absolute left-1/2 -translate-x-1/2 top-full mt-1.5 w-60 bg-slate-900 text-white rounded-xl p-3 shadow-2xl z-[240] text-left pointer-events-none">
                      <div class="text-[8px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-700/80 pb-1 flex justify-between">
                        <span>Wszystkie wizyty</span>
                        <span>{{ getTicketScheduleEvents(t).length }}</span>
                      </div>
                      <div
                        v-for="(ev, evIdx) in getTicketScheduleEvents(t)"
                        :key="ev.id || evIdx"
                        class="flex items-center justify-between gap-2 text-[10px]"
                      >
                        <div class="flex items-center gap-1.5 shrink-0">
                          <span class="w-1.5 h-1.5 rounded-full" :class="evIdx === 0 ? 'bg-emerald-400' : 'bg-slate-500'"></span>
                          <span class="font-bold font-mono" :class="evIdx === 0 ? 'text-emerald-300' : 'text-slate-200'">
                            {{ formatScheduleDateFull(ev.start_time) }}
                          </span>
                        </div>
                        <span class="text-[9px] font-semibold text-slate-300 truncate">
                          {{ getEventTechName(ev) }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- POPOVER KALENDARZA -->
                  <div
                    v-if="activeScheduleTicketId === t.id"
                    @click.stop
                    class="absolute top-full left-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[235] p-3 flex flex-col gap-2.5 animate-fadeIn text-left"
                  >
                    <div class="text-[9px] font-black uppercase tracking-widest text-slate-400">Termin w harmonogramie</div>

                    <!-- Przełącznik: Nowa wizyta vs Edycja obecnej (dla technika tylko gdy ostatnia wizyta należy do niego) -->
                    <div v-if="getTicketScheduleEvent(t) && canEditLatestScheduleEvent(t)" class="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        @click="switchScheduleMode(t, 'NEW')"
                        class="py-1 px-1.5 rounded-lg text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                        :class="scheduleForm.mode === 'NEW' ? 'bg-white text-[#58b347] shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                      >
                        + Nowa wizyta
                      </button>
                      <button
                        type="button"
                        @click="switchScheduleMode(t, 'EDIT')"
                        class="py-1 px-1.5 rounded-lg text-[8.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
                        :class="scheduleForm.mode === 'EDIT' ? 'bg-white text-sky-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                      >
                        Zmień ({{ formatScheduleDate(getTicketScheduleEvent(t).start_time) }})
                      </button>
                    </div>

                    <input
                      type="date"
                      v-model="scheduleForm.date"
                      class="w-full text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 outline-none focus:border-[#58b347]"
                    />

                    <select
                      v-model="scheduleForm.tech"
                      :disabled="isTechnician"
                      class="w-full text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 outline-none focus:border-[#58b347] disabled:opacity-75 disabled:cursor-not-allowed"
                    >
                      <option v-if="!isTechnician" value="">-- Wybierz technika --</option>
                      <option v-for="tech in quickPopoverTechOptions" :key="tech.id || tech.name || tech" :value="tech.id || tech.name || tech">
                        {{ tech.name || tech }}
                      </option>
                    </select>

                    <div class="flex gap-1.5 pt-1">
                      <button
                        type="button"
                        @click="activeScheduleTicketId = null"
                        class="flex-1 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider text-slate-500 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                      >
                        Anuluj
                      </button>
                      <button
                        type="button"
                        @click="saveQuickSchedule(t)"
                        class="flex-1 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider text-white bg-[#58b347] hover:bg-[#499b3a] transition-colors shadow-sm cursor-pointer"
                      >
                        {{ (scheduleForm.mode === 'EDIT' && getTicketScheduleEvent(t)) ? 'Zmień' : 'Dodaj' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- ZAPOTRZEBOWANIE I ZUŻYTE CZĘŚCI -->
              <div
                v-else-if="col.id === 'used_parts'"
                class="h-[148px] overflow-y-auto overflow-x-hidden ticket-custom-scrollbar pr-1 pt-1 pb-1 flex flex-col gap-1.5"
              >
                <!-- Stały, spójny przycisk wydania części z magazynu na górze kolumny -->
                <button
                  type="button"
                  @click.stop="$emit('open-storage-op', t)"
                  class="w-full rounded-xl px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-widest border border-dashed flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  :class="isDark
                    ? 'bg-slate-900/60 border-slate-700 text-slate-400 hover:border-[#58b347] hover:text-[#58b347] hover:bg-[#58b347]/10'
                    : 'bg-white border-slate-300 text-slate-400 hover:border-[#58b347] hover:text-[#58b347] hover:bg-[#f0f7f1]/70'"
                  title="Zarejestruj zużycie części z magazynu dla tego zlecenia"
                >
                  <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                  <span class="truncate">{{ getCombinedPartsText(t) ? 'Wydaj kolejną część' : 'Dodaj części' }}</span>
                </button>

                <!-- 1. NASZE ZUŻYCIE Z MAGAZYNU -->
                <div
                  v-if="getCombinedPartsText(t)"
                  @click.stop="$emit('open-storage-op', t)"
                  class="min-w-0 w-full p-2 rounded-xl border cursor-pointer transition-colors"
                  :class="isDark ? 'bg-emerald-500/10 border-emerald-500/30 text-slate-200 hover:border-emerald-400/50' : 'bg-[#f0f7f1] border-[#58b347]/30 text-slate-700 hover:border-[#58b347]'"
                >
                  <span class="inline-block px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase tracking-wider bg-[#58b347] text-white mb-1">
                    Zużyte z magazynu
                  </span>
                  <div class="text-[10px] font-bold whitespace-pre-wrap break-words leading-snug">{{ getCombinedPartsText(t) }}</div>
                </div>

                <!-- 2. WPISY Z KOMPLETACJI (BEZ POZIOMEGO SCROLLBARA) -->
                <div
                  v-for="(blk, bIdx) in getParsedPartsBlocks(t.raw_info, t.req_status)"
                  :key="bIdx"
                  class="min-w-0 w-full p-2 rounded-xl border shadow-2xs flex flex-col"
                  :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-white border-slate-200'"
                >
                  <span v-if="blk.status" class="inline-block w-fit max-w-full truncate px-1.5 py-0.5 rounded-md text-[8.5px] font-black uppercase tracking-wider border mb-1" :class="blk.statusColor">
                    {{ blk.status }}
                  </span>

                  <div class="flex flex-col min-w-0">
                    <div
                      v-for="(ln, lIdx) in blk.lines"
                      :key="lIdx"
                      class="break-words"
                      :class="ln.isIndex
                        ? (isDark ? 'text-[10.5px] leading-tight text-slate-200 font-bold mb-0.5' : 'text-[10.5px] leading-tight text-slate-800 font-bold mb-0.5')
                        : 'text-[9.5px] leading-snug text-slate-500 font-medium'"
                    >
                      {{ ln.text }}
                    </div>
                  </div>

                  <button
                    v-if="blk.trackingCopyVal"
                    type="button"
                    @click.stop="copyTrackingNumber(blk.trackingCopyVal)"
                    class="mt-1.5 pt-1 border-t text-left flex items-center justify-between gap-1 text-[9.5px] leading-tight font-mono font-extrabold text-sky-600 hover:text-sky-500 rounded transition-colors cursor-pointer min-w-0 w-full"
                    :class="isDark ? 'border-slate-800' : 'border-slate-100'"
                    title="Kliknij, aby skopiować numer listu przewozowego"
                  >
                    <span class="truncate min-w-0">{{ blk.trackingLabel }}</span>
                    <svg class="w-3 h-3 shrink-0 opacity-65" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                  </button>
                </div>
              </div>

              <!-- DIAGNOZA -->
              <div
                v-else-if="col.id === 'diagnoza'"
                class="h-[148px] overflow-y-auto overflow-x-hidden ticket-custom-scrollbar pr-1 pt-1 pb-1 rounded-xl flex flex-col cursor-pointer transition-colors group/diag"
                @click.stop="$emit('open-diagnose', t.__isGtItem ? t : (t.id || t.ticket_code || t.ticket_number))"
                title="Kliknij, aby wpisać diagnozę, dodać wizytę lub pobrać części"
              >
                <template v-if="t.raw_diagnoza || t.notes">
                  <div class="text-[10px] font-medium whitespace-pre-wrap break-words leading-relaxed mb-2 pointer-events-none" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    <div class="flex items-center justify-between gap-1 mb-0.5">
                      <span class="font-bold uppercase tracking-widest text-[9px]" :class="isDark ? 'text-slate-200' : 'text-slate-800'">Diagnoza:</span>
                      <span class="text-[8.5px] font-black uppercase tracking-wider text-[#58b347] opacity-0 group-hover/diag:opacity-100 transition-opacity">
                        Edytuj / + Wizyta
                      </span>
                    </div>
                    {{ t.raw_diagnoza || '-' }}
                  </div>
                  <div class="text-[10px] text-slate-500 font-medium whitespace-pre-wrap break-words leading-relaxed border-t pt-1.5 mt-auto shrink-0 pointer-events-none" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <span class="font-bold uppercase tracking-widest text-[9px]" :class="isDark ? 'text-slate-300' : 'text-slate-800'">Notatki:</span><br>{{ t.notes || '-' }}
                  </div>
                </template>

                <button
                  v-else
                  type="button"
                  class="w-full rounded-xl px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-widest border border-dashed flex items-center justify-center gap-1.5 transition-colors cursor-pointer shrink-0"
                  :class="isDark
                    ? 'bg-slate-900/60 border-slate-700 text-slate-400 group-hover/diag:border-[#58b347] group-hover/diag:text-[#58b347] group-hover/diag:bg-[#58b347]/10'
                    : 'bg-white border-slate-300 text-slate-400 group-hover/diag:border-[#58b347] group-hover/diag:text-[#58b347] group-hover/diag:bg-[#f0f7f1]/70'"
                >
                  <svg class="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                  <span class="truncate">Dodaj diagnozę</span>
                </button>
              </div>

              <!-- RAPORT / ROZLICZENIE / WYMAGA UWAGI -->
              <div v-else-if="col.id === 'audit'" class="h-[148px] overflow-visible flex flex-col justify-between py-0.5 relative">
                
                <!-- 1. RAPORT (BEZPOŚREDNI LINK PO UTWORZENIU + ZINTEGROWANY '+' + TECZKA) -->
                <div class="relative flex items-center gap-1 w-full">
                  <!-- Gdy raport(y) dla tego zlecenia istnieją w naszym systemie -->
                  <div
                    v-if="rowReport(t, idx).hasExistingReport"
                    class="flex-1 min-w-0 flex items-center rounded-xl border border-emerald-300 bg-emerald-50 text-emerald-800 overflow-hidden shadow-2xs"
                  >
                    <a
                      v-if="rowReport(t, idx).count === 1"
                      :href="rowReport(t, idx).url"
                      target="_blank"
                      rel="noopener noreferrer"
                      @click.stop="openDocUrlSafe(rowReport(t, idx).url, $event)"
                      class="flex-1 min-w-0 px-2 py-1 text-[9px] font-extrabold tracking-wide hover:bg-emerald-100 transition-colors flex items-center justify-between gap-1"
                      :title="rowReport(t, idx).title"
                    >
                      <span class="truncate">{{ rowReport(t, idx).label }}</span>
                      <svg class="w-2.5 h-2.5 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </a>

                    <button
                      v-else
                      type="button"
                      @click.stop="toggleReportsPopover(t.id)"
                      class="flex-1 min-w-0 px-2 py-1 text-[9px] font-extrabold tracking-wide hover:bg-emerald-100 transition-colors flex items-center justify-between gap-1 cursor-pointer"
                      :title="rowReport(t, idx).title"
                    >
                      <span class="truncate">{{ rowReport(t, idx).label }}</span>
                      <svg class="w-2.5 h-2.5 shrink-0 opacity-75" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m6 9 6 6 6-6"/></svg>
                    </button>

                    <button
                      type="button"
                      @click.stop="openReportGenerator(t, idx)"
                      class="px-1.5 py-1 border-l border-emerald-200/90 hover:bg-emerald-200/70 text-emerald-700 text-[10px] font-black transition-colors shrink-0 cursor-pointer leading-none"
                      title="Dodaj kolejny raport lub protokół pomiarowy (5.1–5.5)"
                    >+</button>
                  </div>

                  <button
                    v-else
                    type="button"
                    @click.stop="openReportGenerator(t, idx)"
                    class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border flex items-center justify-between gap-1 transition-all cursor-pointer"
                    :class="rowReport(t, idx).badgeClass"
                    :title="rowReport(t, idx).title"
                  >
                    <span class="truncate">{{ rowReport(t, idx).label }}</span>
                    <svg class="w-2.5 h-2.5 shrink-0 opacity-70" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14"/><path d="M5 12h14"/></svg>
                  </button>

                  <button
                    type="button"
                    @click.stop="$emit('open-attachments', t)"
                    class="w-7 h-[26px] rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    :class="(rowReport(t, idx).hasExistingReport || t.attachments_url || (t.attachments && t.attachments.length > 0))
                      ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                      : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700'"
                    title="Otwórz Teczkę Sprawy (raporty, zdjęcia, oferty)"
                  >
                    <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                  </button>

                  <div
                    v-if="activeReportsTicketId === t.id"
                    @click.stop
                    class="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[245] p-2.5 flex flex-col gap-1.5 animate-fadeIn text-left"
                  >
                    <div class="px-1.5 pb-1 border-b border-slate-100 flex items-center justify-between">
                      <span class="text-[9px] font-black uppercase tracking-widest text-emerald-700">Raporty zlecenia ({{ rowReport(t, idx).reports.length }})</span>
                      <button type="button" @click="activeReportsTicketId = null" class="text-slate-400 hover:text-slate-700 text-xs font-black cursor-pointer">✕</button>
                    </div>

                    <a
                      v-for="(rep, rIdx) in rowReport(t, idx).reports"
                      :key="rep.pdfUrl + rIdx"
                      :href="rep.pdfUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      @click="openDocUrlSafe(rep.pdfUrl, $event)"
                      class="px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 flex items-center justify-between gap-2 transition-colors group"
                    >
                      <div class="min-w-0">
                        <div class="text-[10px] font-black text-slate-800 group-hover:text-emerald-800 truncate">{{ rep.fileName || rep.docType }}</div>
                        <div class="text-[8.5px] font-bold text-slate-400 uppercase">{{ rep.docType }}{{ rep.date ? ` • ${rep.date}` : '' }}</div>
                      </div>
                      <svg class="w-3 h-3 text-slate-400 group-hover:text-emerald-700 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                    </a>

                    <a
                      v-if="rowReport(t, idx).folderUrl"
                      :href="rowReport(t, idx).folderUrl"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="mt-0.5 px-2.5 py-1.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[9.5px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <span>Otwórz folder raportów (Drive) ↗</span>
                    </a>
                  </div>
                </div>

                <!-- 2. OFERTA (SPIĘTA Z sys_offers) -->
                <TicketOfferAction
                  :ticket="t"
                  :module="resolveRowModule(t)"
                  :displayCode="getTicketIdDisplay(t, idx)"
                  fullWidth
                  @open-offer-editor="$emit('open-offer-editor', $event)"
                  @jump-to-offer="$emit('jump-to-offer', $event)"
                />

                <!-- 3. ROZLICZENIE (KALKULATOR NA MIEJSCU + SKOK DO MODUŁU ROZLICZENIA) -->
                <div class="flex items-center gap-1 w-full">
                  <button
                    type="button"
                    @click.stop="openRowSettlement(t, idx)"
                    class="flex-1 min-w-0 rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border flex items-center justify-between gap-1 transition-all cursor-pointer"
                    :class="rowSettlement(t).badgeClass"
                    :title="rowSettlement(t).title"
                  >
                    <span class="truncate">{{ rowSettlement(t).label }}</span>
                    <svg
                      v-if="rowSettlement(t).hasSettlement"
                      class="w-2.5 h-2.5 shrink-0 opacity-75"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.4"
                    >
                      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    <svg
                      v-else
                      class="w-2.5 h-2.5 shrink-0 opacity-70"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="2.5"
                    >
                      <path d="M12 5v14"/><path d="M5 12h14"/>
                    </svg>
                  </button>

                  <button
                    type="button"
                    @click.stop="jumpToRowBilling(t, idx)"
                    class="w-7 h-[26px] rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    :class="rowSettlement(t).jumpBtnClass"
                    title="Otwórz to zlecenie w module Rozliczenia i Biling"
                  >
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  </button>
                </div>

                <!-- 3. WYMAGA UWAGI (zależne od roli) -->
                <div class="relative w-full">
                  <!-- Gdy jest AKTYWNA lub ODŁOŻONA uwaga (widzą wszyscy) -->
                  <button
                    v-if="getAttentionState(t) === 'ACTIVE' || getAttentionState(t) === 'LATER'"
                    type="button"
                    @click.stop="openAttentionPopover(t)"
                    class="w-full rounded-xl px-2.5 py-1.5 text-left border transition-all cursor-pointer flex flex-col"
                    :class="getAttentionState(t) === 'ACTIVE'
                      ? 'bg-red-50 text-red-700 border-red-300 hover:bg-red-100 shadow-sm'
                      : 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'"
                  >
                    <div class="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider">
                      <span v-if="getAttentionState(t) === 'ACTIVE'" class="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping shrink-0"></span>
                      <span class="truncate">{{ getAttentionState(t) === 'ACTIVE' ? 'Wymaga uwagi!' : 'Na później' }}</span>
                    </div>
                    <span v-if="t.attention_note" class="text-[9px] font-semibold opacity-85 truncate w-full mt-0.5">
                      {{ t.attention_note }}
                    </span>
                  </button>

                  <!-- Gdy uwaga została WYKONANA przez rolę niższą -->
                  <button
                    v-else-if="getAttentionState(t) === 'DONE'"
                    type="button"
                    @click.stop="canManageAttention ? openAttentionPopover(t) : null"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border bg-emerald-50 text-emerald-700 border-emerald-200 text-center truncate"
                    :class="canManageAttention ? 'cursor-pointer hover:bg-emerald-100' : 'cursor-default'"
                  >
                    ✓ Uwaga wykonana
                  </button>

                  <!-- Gdy BRAK uwagi: przycisk dodawania tylko dla kont powyżej Dispatchera -->
                  <button
                    v-else-if="canManageAttention"
                    type="button"
                    @click.stop="openAttentionPopover(t)"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-widest border border-dashed border-slate-300 text-slate-400 hover:border-red-400 hover:text-red-600 hover:bg-red-50/40 transition-colors cursor-pointer text-center truncate"
                  >
                    + Wymaga uwagi
                  </button>

                  <!-- Gdy BRAK uwagi: widok dla ról niższych -->
                  <div
                    v-else
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-slate-300 border border-slate-100 text-center truncate"
                  >
                    Brak uwag
                  </div>

                  <!-- POPOVER: WYMAGA UWAGI -->
                  <div
                    v-if="activeAttentionTicketId === t.id"
                    @click.stop
                    class="absolute right-0 top-full mt-1.5 w-64 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[230] p-3.5 flex flex-col gap-2.5 animate-fadeIn"
                  >
                    <!-- WIDOK 1: ROLA POWYŻEJ DISPATCHERA (Dodawanie / Edycja / Usuwanie) -->
                    <template v-if="canManageAttention">
                      <div class="flex items-center justify-between">
                        <span class="text-[9px] font-black uppercase tracking-widest text-red-600">Flaga: Wymaga uwagi</span>
                        <span v-if="getAttentionState(t) === 'LATER'" class="text-[8px] font-black uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">Odłożone</span>
                        <span v-else-if="getAttentionState(t) === 'DONE'" class="text-[8px] font-black uppercase bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded">Wykonane</span>
                      </div>

                      <!-- Szybkie powody -->
                      <div class="flex flex-wrap gap-1">
                        <button
                          v-for="reason in quickAttentionReasons"
                          :key="reason"
                          type="button"
                          @click="attentionForm.note = reason"
                          class="text-[9px] font-bold px-2 py-0.5 rounded-md bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 transition-colors"
                        >
                          {{ reason }}
                        </button>
                      </div>

                      <textarea
                        v-model="attentionForm.note"
                        rows="2"
                        placeholder="Wpisz dlaczego wymaga uwagi..."
                        class="w-full text-[11px] font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-2 outline-none focus:border-red-400 resize-none"
                      ></textarea>

                      <div class="flex gap-1.5 pt-0.5">
                        <button
                          v-if="getAttentionState(t)"
                          type="button"
                          @click="clearAttentionFlag(t)"
                          class="px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                        >
                          Usuń
                        </button>
                        <button
                          type="button"
                          @click="activeAttentionTicketId = null"
                          class="px-2.5 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-slate-400 hover:text-slate-600 transition-colors ml-auto"
                        >
                          Anuluj
                        </button>
                        <button
                          type="button"
                          @click="saveAttentionFlag(t)"
                          class="px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-white bg-red-600 hover:bg-red-700 transition-colors shadow-sm"
                        >
                          Zapisz
                        </button>
                      </div>
                    </template>

                    <!-- WIDOK 2: KONTA PONIŻEJ (Odczyt notatki + Wykonaj / Wykonaj później) -->
                    <template v-else>
                      <div class="flex items-center justify-between border-b border-slate-100 pb-1.5">
                        <span class="text-[9px] font-black uppercase tracking-widest text-red-600">Zadanie / Wymaga uwagi</span>
                        <button type="button" @click="activeAttentionTicketId = null" class="text-slate-400 hover:text-slate-600 text-xs font-black">✕</button>
                      </div>

                      <div class="bg-red-50/70 border border-red-100 rounded-xl p-2.5 text-[11px] font-semibold text-slate-700 whitespace-pre-wrap leading-relaxed">
                        {{ t.attention_note || 'Prośba o weryfikację zgłoszenia.' }}
                        <div v-if="t.attention_by" class="text-[9px] font-bold text-slate-400 mt-1">Dodał: {{ t.attention_by }}</div>
                      </div>

                      <div class="flex gap-1.5 pt-0.5">
                        <button
                          type="button"
                          @click="handleUserAttentionAction(t, 'LATER')"
                          class="flex-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-amber-800 bg-amber-100 hover:bg-amber-200 transition-colors"
                        >
                          Wykonaj później
                        </button>
                        <button
                          type="button"
                          @click="handleUserAttentionAction(t, 'DONE')"
                          class="flex-1 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-wider text-white bg-[#58b347] hover:bg-[#499b3a] transition-colors shadow-sm"
                        >
                          Wykonaj
                        </button>
                      </div>
                    </template>
                  </div>
                </div>

              </div>

            </td>
          </tr>
          </template>
        </tbody>
      </table>

    </div>

    <!-- NATYWNY GENERATOR RAPORTÓW I PROTOKOŁÓW PDF -->
    <ReportGeneratorModal
   :show="showReportModal"
   :ticket="reportModalTicket"
   :module="reportModalModule"
   :displayCode="reportModalCode"
   @close="showReportModal = false"
   @saved="onReportGenerated"
   @open-settlement="(payload) => $emit('open-settlement', payload)"
 />
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useTicketsStore, parseSubmissionMeta, isSubmissionCode } from '../../stores/useTicketsStore'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useGroupTicketsStore, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { buildInactiveTechLookup } from '../../composables/techStatus'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useReportsStore } from '../../stores/useReportsStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useTheme } from '../../composables/useTheme'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'
import SkeletonCard from '../../common/SkeletonCard.vue'
import TicketOfferAction from '../../common/TicketOfferAction.vue'
import ReportGeneratorModal from '../../modals/ReportGeneratorModal.vue'

const props = defineProps({
  tickets: { type: Array, default: () => [] },
  groupTickets: { type: Array, default: () => [] },
  isLoading: Boolean,
  visibleColumns: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  currentSort: { type: Object, default: () => ({}) },
  activeDropId: [String, Number],
  reportsIndex: { type: Object, default: () => ({}) },
  canAdminEdit: { type: Boolean, default: false }
})

const emit = defineEmits([
  'sort', 'toggle-select-all', 'toggle-select', 'copy', 'edit-ticket', 'quick-photo',
  'open-gt-edit', 'open-gt-bulk', 'delete-gt', 'detach-gt-item', 'remove-gt-item', 'notify',
  'open-attachments', 'open-diagnose', 'open-storage-op', 'open-analytics', 'open-schedule-modal',
  'toggle-drop', 'change-status', 'drag-start', 'drop-col',
  'update-attention', 'change-tech', 'update-axon-transfer', 'update-offer',
  'report-created', 'open-settlement', 'jump-to-billing',
  'open-offer-editor', 'jump-to-offer'
])

const handleCodeClick = (t, idx) => {
  if (t?.__isGtItem) {
    emit('copy', getTicketIdDisplay(t, idx))
    return
  }
  if (props.canAdminEdit && resolveRowModule(t) === 'ekoen') {
    emit('edit-ticket', t)
    return
  }
  emit('copy', getTicketIdDisplay(t, idx))
}

const handleDescriptionClick = (t) => {
  if (t?.__isGtItem) {
    if (props.canAdminEdit && t.__gtGroup) emit('open-gt-edit', t.__gtGroup)
    else emit('copy', `${t.title || t.subject || ''}\n${t.description || '-'}`)
    return
  }
  if (props.canAdminEdit && resolveRowModule(t) === 'ekoen') {
    emit('edit-ticket', t)
    return
  }
  emit('copy', `${t.title || t.subject || ''}\n${t.description || '-'}`)
}

const store = useTicketsStore()
const hotlineStore = useHotlineStore()

const resolveRowClientName = (t) => {
  if (!t) return ''
  const metaComp = parseSubmissionMeta(t)?.company_name
  const direct = String(t.client_name || t.client || metaComp || '').trim()
  if (direct && direct !== '-' && !['brak danych', 'brak klienta'].includes(direct.toLowerCase())) {
    return direct
  }
  const shortQp = getShortQp(t.qp_id || t.station_id)
  const stClient = (shortQp && shortQp !== '-') ? String(findStationByQp(shortQp)?.clientName || '').trim() : ''
  if (stClient && stClient !== '-') return stClient
  const legacyContact = String(t.contact_name || '').trim()
  if (legacyContact && legacyContact !== '-') return legacyContact
  return ''
}

const resolveRowContactPerson = (t) => {
  if (!t) return ''
  const clLow = resolveRowClientName(t).toLowerCase()
  const cand = String(t.contact_person || parseSubmissionMeta(t)?.contact_person || t.contact_name || '').trim()
  if (!cand || cand === '-' || cand.toLowerCase() === clLow) return ''
  return cand
}

const getOriginZglCode = (t) => {
  if (!t || t.__isGtItem) return ''
  const orig = parseSubmissionMeta(t)?.original_zgl_number
  if (orig) return orig
  const num = String(t.ticket_number || t.ekoen_code || '').trim()
  return isSubmissionCode(num) ? num : ''
}

const jumpToHotlineThread = (t, idx = 0) => {
  const zgl = getOriginZglCode(t)
  if (!zgl) return
  hotlineStore.openThreadFromExternal({
    codeOrId: t.id || zgl,
    fromView: 'tickets',
    returnModule: store.activeModule,
    returnLabel: `#${getTicketIdDisplay(t, idx)}`
  })
}
const gtStore = useGroupTicketsStore()
const scheduleStore = useScheduleStore()
const techniciansStore = useTechniciansStore()
const activeTechGuard = computed(() => buildInactiveTechLookup(techniciansStore.technicians || []))
const billingsStore = useBillingsStore()
const storageStore = useStorageStore()
const reportsStore = useReportsStore()
const authStore = useAuthStore()
const { isDark } = useTheme()
const { isTechnician, myTechId, myTechName, isMyTechRecord, findStationByQp } = useModalIntelligence()

const expandedMobileDescIds = reactive({})
const mobileAttentionEditId = ref(null)
const mobileAttentionDraft = ref('')

const toggleMobileDescExpand = (ticketId) => {
  if (!ticketId) return
  expandedMobileDescIds[ticketId] = !expandedMobileDescIds[ticketId]
}

const toggleMobileAttentionEditor = (t) => {
  if (!canManageAttention.value || !t?.id) return
  if (mobileAttentionEditId.value === t.id) {
    mobileAttentionEditId.value = null
    return
  }
  mobileAttentionDraft.value = t.attention_note || ''
  mobileAttentionEditId.value = t.id
}

const saveMobileAttentionFlag = (t) => {
  persistAttention(t, 'ACTIVE', mobileAttentionDraft.value.trim() || 'Wymaga weryfikacji')
  mobileAttentionEditId.value = null
}

const getTicketGpsUrl = (t) => {
  if (!t) return ''
  const shortQp = getShortQp(t.qp_id || t.station_id)
  const st = (shortQp && shortQp !== '-') ? findStationByQp(shortQp) : null
  const rawSt = st?.raw || null
  const lat = parseFloat(String(t.gps_lat || rawSt?.gps_lat || '').replace(',', '.'))
  const lng = parseFloat(String(t.gps_lng || rawSt?.gps_lng || '').replace(',', '.'))
  if (!isNaN(lat) && !isNaN(lng)) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
  }
  const addr = [t.address || t.street || st?.street, t.city || st?.city]
    .map(x => String(x || '').trim())
    .filter(Boolean)
    .join(', ')
  return addr ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}` : ''
}

const getCleanTelHref = (rawPhone) => {
  const cleaned = String(rawPhone || '').replace(/[^\d+]/g, '')
  return cleaned.length >= 5 ? `tel:${cleaned}` : ''
}

const { getAutoTicketStatusInfo } = useTicketAutoStatus(computed(() => props.reportsIndex))

const statusInfoByRowMap = computed(() => {
  const map = new Map()
  ;(props.tickets || []).forEach((t, idx) => {
    if (t) map.set(t.id ?? idx, getAutoTicketStatusInfo(t))
  })
  return map
})

const rowStatus = (t) => {
  if (t?.__isGtItem) {
    const op = String(t.ticket_status || 'Oczekuje na realizację').trim()
    const missingPdf = isMaluchDone(t) && !t.report_url
    return {
      isAuto: false,
      operationalStatus: op,
      effectiveStatus: op,
      reasons: missingPdf ? ['Brak wygenerowanego protokołu PDF dla tej stacji'] : []
    }
  }
  return statusInfoByRowMap.value.get(t?.id) || getAutoTicketStatusInfo(t)
}

const ELEVATED_ROLES = ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER', 'KOORDYNATOR', '*']
const canManageAttention = computed(() => {
  const role = String(authStore.user?.role || '').toUpperCase().trim()
  return ELEVATED_ROLES.includes(role)
})

const resolveRowModule = (t) => {
  if (store.activeModule === 'ekoen') return 'ekoen'
  if (store.activeModule === 'axon') return 'axon'
  const isEko = Boolean(t.ekoen_code) ||
    /^(EKO-|EE_|EKOEN|BEZ-QP-|GT-|(?:QP|ST)-\d+-\d{3})/i.test(String(t.ticket_number || '').trim()) ||
    !t.ticket_code
  return isEko ? 'ekoen' : 'axon'
}

const showReportModal = ref(false)
const reportModalTicket = ref(null)
const reportModalModule = ref('axon')
const reportModalCode = ref('')
const activeReportsTicketId = ref(null)

const toggleReportsPopover = (ticketId) => {
  const next = activeReportsTicketId.value === ticketId ? null : ticketId
  closeLocalPopovers()
  emit('toggle-drop', null)
  activeReportsTicketId.value = next
}

const openReportGenerator = (t, idx) => {
  closeLocalPopovers()
  emit('toggle-drop', null)
  reportModalTicket.value = t
  reportModalModule.value = resolveRowModule(t)
  reportModalCode.value = getTicketIdDisplay(t, idx)
  showReportModal.value = true
}

const openReportGeneratorByCode = (codeOrId) => {
  const needle = String(codeOrId || '').trim().toLowerCase()
  const idx = (store.tickets || []).findIndex(x =>
    String(x.id || '').toLowerCase() === needle ||
    String(x.ticket_code || '').toLowerCase() === needle ||
    String(x.ticket_number || '').toLowerCase() === needle ||
    String(x.ekoen_code || '').toLowerCase() === needle
  )
  const found = idx > -1 ? store.tickets[idx] : null
  openReportGenerator(found, idx > -1 ? idx : 0)
}

const onReportGenerated = (res) => {
  if (!reportModalTicket.value || !res) return
  if (reportModalTicket.value.__isGtItem || reportModalTicket.value.gt_id) {
    if (res.pdfUrl) {
      gtStore.updateSingleMaluch(
        reportModalTicket.value.__gtId || reportModalTicket.value.gt_id,
        reportModalTicket.value.id,
        { report_url: res.pdfUrl, ticket_status: 'Wykonano' }
      )
      emit('report-created', {
        ticketCode: reportModalCode.value,
        ticketId: reportModalTicket.value.id,
        reportEntry: {
          id: res.reportId || ('rep_' + Date.now()),
          docType: res.docType || 'RAPORT',
          date: new Date().toISOString().slice(0, 10),
          fileName: res.fileName || 'Raport.pdf',
          pdfUrl: res.pdfUrl,
          folderUrl: res.folderUrl || ''
        }
      })
      emit('notify', `Zapisano protokół PDF dla ${reportModalCode.value}!`)
    }
    return
  }
  if (res.pdfUrl) {
    reportModalTicket.value.report_url = res.pdfUrl
    emit('report-created', {
      ticketCode: reportModalCode.value,
      ticketId: reportModalTicket.value.id || reportModalTicket.value.ticket_code,
      reportEntry: {
        id: res.reportId || ('rep_' + Date.now()),
        docType: res.docType || 'RAPORT',
        date: new Date().toISOString().slice(0, 10),
        fileName: res.fileName || 'Raport.pdf',
        pdfUrl: res.pdfUrl,
        folderUrl: res.folderUrl || ''
      }
    })
  }
  if (res.settlementSaved) {
    reportModalTicket.value.settlement_status = res.billing_state === 'SETTLED' && res.amountLabel
      ? `Rozliczone (${res.amountLabel})`
      : 'Wstępnie rozliczone'

    // Nie nadpisujemy statusu roboczego (np. Oczekuje na części), dopóki automat nie potwierdzi pełnego Rozliczone
    const autoAfter = getAutoTicketStatusInfo(reportModalTicket.value)
    if (autoAfter.effectiveStatus === 'Rozliczone') {
      reportModalTicket.value.ticket_status = 'Rozliczone'
      store.saveTicketToBase(JSON.parse(JSON.stringify(reportModalTicket.value)))
    } else if (reportModalTicket.value.ticket_status && !['Wstępnie rozliczone', 'Rozliczone'].includes(reportModalTicket.value.ticket_status)) {
      store.saveTicketToBase(JSON.parse(JSON.stringify(reportModalTicket.value)))
    }
  }
}

const cleanReportDisplayName = (rawName) =>
  String(rawName || '')
    .replace(/^\[RAPORT(?:_\d+)?\]\s*/i, '')
    .replace(/^\[[^\]]+\]\s*/, '')
    .trim()

const openDocUrlSafe = (url, event) => {
  const raw = String(url || '').trim()
  if (!raw || raw === '#generating-pdf') {
    if (event) event.preventDefault()
    return
  }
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

// Zbiera wszystkie realne raporty PDF utworzone / wgrane dla danego zlecenia i pokazuje nazwę pliku na przycisku
const getReportInfo = (t, idx = 0) => {
  const dispCode = getTicketIdDisplay(t, idx)
  const candidateKeys = [
    dispCode,
    t.ticket_code,
    t.ticket_number,
    t.ekoen_code,
    t.axon_ticket_id,
    t.linked_ekoen_id,
    t.id
  ]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  const collected = []
  const seenUrls = new Set()
  const seenIds = new Set()

  candidateKeys.forEach(k => {
    const arrB = reportsStore.reportsByTicket?.[k]
    const arrA = props.reportsIndex?.[k]
    ;[arrB, arrA].forEach(arr => {
      if (Array.isArray(arr)) {
        arr.forEach(item => {
          if (!item?.pdfUrl) return
          const iId = String(item.id || '').trim()
          if (seenUrls.has(item.pdfUrl) || (iId && seenIds.has(iId))) return
          seenUrls.add(item.pdfUrl)
          if (iId) seenIds.add(iId)
          collected.push(item)
        })
      }
    })
  })

  const directUrl = t.report_url || t.raport_url || ''
  if (directUrl && !seenUrls.has(directUrl) && !(collected.length > 0 && directUrl.startsWith('data:'))) {
    seenUrls.add(directUrl)
    collected.unshift({
      id: 'direct_' + t.id,
      docType: 'RAPORT PDF',
      date: '',
      fileName: `Raport_${dispCode}.pdf`,
      pdfUrl: directUrl,
      folderUrl: t.attachments_url || ''
    })
  }

  if (collected.length > 0) {
    const folderUrl = collected.find(x => x.folderUrl)?.folderUrl || t.attachments_url || ''
    const firstCleanName = cleanReportDisplayName(collected[0].fileName) || 'Raport.pdf'
    return {
      hasExistingReport: true,
      count: collected.length,
      reports: collected,
      folderUrl,
      label: collected.length > 1 ? `📄 (${collected.length}) ${firstCleanName}` : `📄 ${firstCleanName}`,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
      url: collected[0].pdfUrl,
      title: collected.length > 1
        ? `Dodane raporty (${collected.length}) — najnowszy: ${firstCleanName}`
        : `Dodano raport: ${firstCleanName}`
    }
  }

  const workStatus = String(t.ticket_status || '').toLowerCase()
  const isWorkDone = workStatus.includes('wykonano') || workStatus.includes('rozlicz')

  if (isWorkDone) {
    return {
      hasExistingReport: false,
      count: 0,
      reports: [],
      folderUrl: '',
      label: 'Brak raportu!',
      badgeClass: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
      url: '',
      title: 'Zlecenie wykonane bez raportu w systemie — kliknij, aby wygenerować PDF'
    }
  }

  return {
    hasExistingReport: false,
    count: 0,
    reports: [],
    folderUrl: '',
    label: 'Generuj raport',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700',
    url: '',
    title: 'Otwórz generator raportów i protokołów PDF'
  }
}

// Bufor O(1) informacji o raportach dla widocznych wierszy (1 obliczenie zamiast 5x na wiersz)
const reportInfoByRowMap = computed(() => {
  const map = new Map()
  ;(props.tickets || []).forEach((t, idx) => {
    if (t) map.set(t.id || idx, getReportInfo(t, idx))
  })
  return map
})

const rowReport = (t, idx = 0) =>
  reportInfoByRowMap.value.get(t?.id ?? idx) || getReportInfo(t, idx)

// Żywy indeks części zameldowanych w Magazynie (ZUŻYCIE) po ID zlecenia (0 ms opóźnienia!)
const warehousePartsByTicketMap = computed(() => {
  const partNamesBySku = new Map()
  ;(storageStore.parts || []).forEach(p => {
    const sku = String(p.id_sku || p.sku || '').trim().toLowerCase()
    if (sku && p.name) partNamesBySku.set(sku, p.name)
  })

  const map = new Map()
  ;(storageStore.logs || []).forEach(lg => {
    if (String(lg.operation_type || '').toUpperCase() !== 'ZUŻYCIE') return
    const rawTid = String(lg.ticket_id || '').trim()
    if (!rawTid) return
    const cleanCode = rawTid.split(/\s+/)[0].replace(/^#/, '').trim().toLowerCase()
    if (!cleanCode) return

    const sku = String(lg.part_sku || '').trim()
    const resolvedName = partNamesBySku.get(sku.toLowerCase()) || sku
    const qty = parseInt(lg.quantity, 10) || 1
    const line = sku && resolvedName !== sku ? `[${sku}] ${resolvedName} x${qty}` : `${resolvedName} x${qty}`

    if (!map.has(cleanCode)) map.set(cleanCode, [])
    if (!map.get(cleanCode).includes(line)) map.get(cleanCode).push(line)
  })
  return map
})

const getCombinedPartsText = (t) => {
  const direct = String(t?.parts_str || '').trim()
  const keys = [t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  const extraLines = []
  keys.forEach(k => {
    const fromLogs = warehousePartsByTicketMap.value.get(k)
    if (fromLogs) {
      fromLogs.forEach(line => {
        const skuToken = (line.match(/^\[([^\]]+)\]/) || [])[1] || line.split(' x')[0]
        if (!direct.toLowerCase().includes(skuToken.toLowerCase()) && !extraLines.includes(line)) {
          extraLines.push(line)
        }
      })
    }
  })

  if (direct && extraLines.length > 0) return `${direct}\n${extraLines.join('\n')}`
  return direct || extraLines.join('\n')
}

// Słownik O(1) żywych rozliczeń z useBillingsStore (natychmiastowa reakcja w 0 ms)
const liveBillingsMap = computed(() => {
  const map = new Map()
  ;(billingsStore.billings || []).forEach(b => {
    const bState = String(b.billing_state || '').toUpperCase().trim()
    if (bState === 'NEW' || bState === 'UNSETTLED') return

    let sd = b.saved_data
    if (typeof sd === 'string') {
      try { sd = JSON.parse(sd) } catch (_) { sd = null }
    }
    const sdState = String(sd?.billing_state || '').toUpperCase().trim()
    const combined = [
      bState,
      sdState,
      b.billing_status,
      sd?.status_rozliczenia,
      sd?.ticket_status,
      b.status,
      b.ticket_status
    ].filter(Boolean).join(' | ').toUpperCase()

    if (!combined || combined === 'NOWE') return

    const isPrelim =
      bState === 'PRE_SETTLED' ||
      sdState === 'PRE_SETTLED' ||
      combined.includes('WSTĘPN') ||
      combined.includes('WSTEPN')

    const rawMode = String(sd?.settlement_mode || b.settlement_mode || '').toUpperCase()
    const dispRef = String(b.ticket_id || b.id || '').toUpperCase().trim()
    const mode = rawMode === 'EKOEN' || (!rawMode && /^(EKO-|EE_|OES\/)/.test(dispRef)) ? 'EKOEN' : 'EEP'

    const amountNum = mode === 'EKOEN'
      ? (parseFloat(sd?.total_pln ?? b.total_pln) || parseFloat(sd?.internal_cost_pln) || 0)
      : (parseFloat(sd?.total_eur ?? b.total_eur) || 0)

    const amountTxt = amountNum > 0
      ? (mode === 'EKOEN' ? `${amountNum.toFixed(0)} zł` : `${amountNum.toFixed(0)} €`)
      : ''

    const hasExplicitSettled =
      bState === 'SETTLED' ||
      bState === 'CORRECTED' ||
      sdState === 'SETTLED' ||
      sdState === 'CORRECTED' ||
      combined.includes('POPRAWION') ||
      (combined.includes('ROZLICZON') && !combined.includes('NIEROZLICZON') && !combined.includes('DO ROZLICZENIA') && !isPrelim)

    const isSettled = Boolean((hasExplicitSettled || amountNum > 0) && !isPrelim)
    if (!isPrelim && !isSettled) return

    const visitsCount = Array.isArray(sd?.visits_array) ? sd.visits_array.length : 0
    const entry = { isPrelim, isSettled, amountTxt, mode, visitsCount }

    ;[b.id, b.ticket_id, b.ticket_code, sd?.ticket_id, sd?.eko_id].forEach(k => {
      const clean = String(k || '').replace(/^#/, '').trim().toLowerCase()
      if (clean) map.set(clean, entry)
    })
  })
  return map
})

const getSettlementInfo = (t) => {
  const keys = [t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  for (const k of keys) {
    const liveHit = liveBillingsMap.value.get(k)
    if (liveHit) {
      const visitsNote = liveHit.visitsCount > 0 ? ` • wizyt: ${liveHit.visitsCount}` : ''
      if (liveHit.isPrelim) {
        return {
          hasSettlement: true,
          label: liveHit.amountTxt ? `Wstępnie (${liveHit.amountTxt})` : 'Wstępnie rozlicz.',
          badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 shadow-2xs',
          jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
          title: `Wstępnie rozliczone (${liveHit.mode}${visitsNote}) — kliknij, aby poprawić lub zatwierdzić kalkulację`
        }
      }
      return {
        hasSettlement: true,
        label: liveHit.amountTxt ? `Rozlicz. (${liveHit.amountTxt})` : 'Rozliczone',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs',
        jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
        title: `Rozliczone (${liveHit.mode}${visitsNote}) — kliknij, aby edytować rozliczenie lub dodać wizytę`
      }
    }
  }

  const sett = String(t?.settlement_status || '').trim()
  const settLow = sett.toLowerCase()
  const workStatus = String(t?.ticket_status || '').toLowerCase()

  if (sett && !settLow.includes('nierozlicz') && !settLow.includes('do rozliczenia')) {
    if (settLow.includes('wstępn') || settLow.includes('wstepn')) {
      return {
        hasSettlement: true,
        label: sett,
        badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 shadow-2xs',
        jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
        title: 'Kliknij, aby poprawić lub zatwierdzić wstępne rozliczenie'
      }
    }
    return {
      hasSettlement: true,
      label: sett,
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs',
      jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      title: 'Kliknij, aby otworzyć i edytować rozliczenie tego zlecenia'
    }
  }

  if (workStatus.includes('rozliczone') && !workStatus.includes('wstępnie') && !workStatus.includes('wstepnie') && !workStatus.includes('nierozliczone')) {
    return {
      hasSettlement: true,
      label: 'Rozliczone',
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 shadow-2xs',
      jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      title: 'Kliknij, aby otworzyć i edytować rozliczenie tego zlecenia'
    }
  }

  if (workStatus.includes('wstępnie rozlicz') || workStatus.includes('wstepnie rozlicz')) {
    return {
      hasSettlement: true,
      label: 'Wstępnie rozlicz.',
      badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100 shadow-2xs',
      jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
      title: 'Kliknij, aby uzupełnić lub poprawić wstępne rozliczenie'
    }
  }

  if (workStatus.includes('wykonano')) {
    return {
      hasSettlement: false,
      label: 'Brak rozliczenia!',
      badgeClass: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
      jumpBtnClass: 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700',
      title: 'Zlecenie wykonane bez rozliczenia w systemie — kliknij, aby dodać kalkulację'
    }
  }

  return {
    hasSettlement: false,
    label: 'Rozlicz zlecenie',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700',
    jumpBtnClass: 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700',
    title: 'Otwórz kalkulator rozliczenia (EEP EUR / EKOEN PLN) dla tego zlecenia'
  }
}

const settlementInfoByRowMap = computed(() => {
  const map = new Map()
  ;(props.tickets || []).forEach(t => {
    if (t) map.set(t.id, getSettlementInfo(t))
  })
  return map
})

const rowSettlement = (t) =>
  settlementInfoByRowMap.value.get(t?.id) || getSettlementInfo(t)

const openRowSettlement = (t, idx = 0) => {
  closeLocalPopovers()
  emit('toggle-drop', null)
  emit('open-settlement', {
    ...t,
    __displayCode: getTicketIdDisplay(t, idx),
    __rowModule: resolveRowModule(t)
  })
}

const jumpToRowBilling = (t, idx = 0) => {
  closeLocalPopovers()
  emit('toggle-drop', null)
  emit('jump-to-billing', {
    ticket: t,
    displayCode: getTicketIdDisplay(t, idx),
    module: resolveRowModule(t)
  })
}

// --- LOGIKA: WYMAGA UWAGI ---
const activeAttentionTicketId = ref(null)
const attentionForm = ref({ note: '' })
const quickAttentionReasons = ['Brak raportu!', 'Brak rozliczenia!', 'Brak zdjęć / logów', 'Pilny kontakt!']

const getAttentionState = (t) => {
  const st = String(t.attention_status || '').toUpperCase().trim()
  if (st === 'ACTIVE' || st === 'LATER' || st === 'DONE') return st
  if (t.requires_attention === true || t.requires_attention === 'TAK') return 'ACTIVE'
  return ''
}

const openAttentionPopover = (t) => {
  activeTechDropId.value = null
  activeScheduleTicketId.value = null
  if (activeAttentionTicketId.value === t.id) {
    activeAttentionTicketId.value = null
    return
  }
  attentionForm.value = { note: t.attention_note || '' }
  activeAttentionTicketId.value = t.id
}

const persistAttention = (t, status, note) => {
  if (t?.__isGtItem || t?.gt_id) {
    gtStore.updateSingleMaluch(t.__gtId || t.gt_id, t.id, {
      attention_status: status,
      attention_note: note
    })
    emit('update-attention', {
      ticketId: t.id,
      attention_status: status,
      attention_note: note
    })
    activeAttentionTicketId.value = null
    return
  }
  t.attention_status = status
  t.attention_note = note
  if (status === 'ACTIVE') {
    t.attention_by = formatAccountName(authStore.user?.username || authStore.user?.email)
  }

  const payload = {
    ticketId: t.id || t.ticket_code || t.ticket_number,
    attention_status: status,
    attention_note: note,
    attention_by: t.attention_by || ''
  }

  if (typeof store.updateTicketAttention === 'function') {
    store.updateTicketAttention(payload)
  }
  emit('update-attention', payload)
  activeAttentionTicketId.value = null
}

const saveAttentionFlag = (t) => {
  const cleanNote = attentionForm.value.note.trim() || 'Wymaga weryfikacji'
  persistAttention(t, 'ACTIVE', cleanNote)
}

const clearAttentionFlag = (t) => {
  persistAttention(t, '', '')
}

const handleUserAttentionAction = (t, newStatus) => {
  persistAttention(t, newStatus, t.attention_note || '')
}

const activeScheduleTicketId = ref(null)
const scheduleForm = ref({ date: '', tech: '', mode: 'NEW' })

const availableScheduleTechs = computed(() => {
  const pool = scheduleStore.techList.length > 0 ? scheduleStore.techList : (store.techList || [])
  return pool.filter(t => activeTechGuard.value.isTechAllowed(t))
})

const parseScheduleTimestamp = (raw) => {
  if (!raw) return 0
  const str = String(raw).trim()
  const direct = new Date(str).getTime()
  if (!isNaN(direct)) return direct

  const plMatch = str.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/)
  if (plMatch) {
    return new Date(Number(plMatch[3]), Number(plMatch[2]) - 1, Number(plMatch[1])).getTime()
  }
  return 0
}

// Zbuforowany indeks O(1) wszystkich wizyt w harmonogramie wg ID zlecenia (zamiast 7x filtrowania w każdym wierszu)
const scheduleEventsByTicketMap = computed(() => {
  const map = new Map()
  ;(scheduleStore.events || []).forEach(ev => {
    const evTid = String(ev.ticket_id || '').replace(/^#/, '').toLowerCase().trim()
    if (!evTid || evTid === 'null' || evTid === 'undefined') return
    if (!map.has(evTid)) map.set(evTid, [])
    map.get(evTid).push(ev)
  })
  map.forEach((arr) => {
    arr.sort((a, b) => {
      const diff = parseScheduleTimestamp(b.start_time) - parseScheduleTimestamp(a.start_time)
      return diff !== 0 ? diff : (parseScheduleTimestamp(b.created_at) - parseScheduleTimestamp(a.created_at))
    })
  })
  return map
})

const getTicketScheduleEvents = (t) => {
  const ids = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
    .filter(Boolean)
    .map(v => String(v).replace(/^#/, '').toLowerCase().trim())

  const seen = new Set()
  const out = []
  ids.forEach(k => {
    const arr = scheduleEventsByTicketMap.value.get(k)
    if (arr) {
      arr.forEach(ev => {
        if (!seen.has(ev.id)) {
          seen.add(ev.id)
          out.push(ev)
        }
      })
    }
  })
  return out
}

// Najnowsza wizyta wyświetlana na głównej pigułce
const getTicketScheduleEvent = (t) => {
  const all = getTicketScheduleEvents(t)
  return all.length > 0 ? all[0] : null
}

const formatScheduleDate = (startTime) => {
  const ts = parseScheduleTimestamp(startTime)
  if (!ts) return String(startTime || '').split('T')[0]
  return new Date(ts).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })
}

const formatScheduleDateFull = (startTime) => {
  const ts = parseScheduleTimestamp(startTime)
  if (!ts) return String(startTime || '').split('T')[0] || '-'
  return new Date(ts).toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

const getEventTechName = (ev) => {
  if (ev?.extendedProps?.technicianName && ev.extendedProps.technicianName !== 'BRAK') {
    return ev.extendedProps.technicianName
  }
  return getTechDisplayName(ev?.technician_id) || 'Brak technika'
}

const toInputDateStr = (rawDate) => {
  const ts = parseScheduleTimestamp(rawDate)
  const d = ts ? new Date(ts) : new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const resolveTechValue = (techRaw) => {
  if (!techRaw) return ''
  const matched = availableScheduleTechs.value.find(
    x => String(x.id || '') === String(techRaw) || String(x.name || x).toLowerCase().trim() === String(techRaw).toLowerCase().trim()
  )
  return matched ? (matched.id || matched.name || matched) : techRaw
}

const quickPopoverTechOptions = computed(() => {
  if (!isTechnician.value) return availableScheduleTechs.value
  const own = availableScheduleTechs.value.filter(t => isMyTechRecord(t))
  if (own.length > 0) return own
  const fallbackVal = myTechId.value || myTechName.value
  return fallbackVal ? [{ id: fallbackVal, name: myTechName.value || fallbackVal }] : []
})

const canEditLatestScheduleEvent = (t) => {
  const latest = getTicketScheduleEvent(t)
  if (!latest) return false
  if (!isTechnician.value) return true
  return isMyTechRecord(latest.technician_id || latest.extendedProps?.technicianName || '')
}

const switchScheduleMode = (t, mode) => {
  const latest = getTicketScheduleEvent(t)
  const ownTechVal = resolveTechValue(myTechId.value || myTechName.value)
  if (mode === 'EDIT' && latest && canEditLatestScheduleEvent(t)) {
    scheduleForm.value = {
      mode: 'EDIT',
      date: toInputDateStr(latest.start_time),
      tech: isTechnician.value ? ownTechVal : resolveTechValue(latest.technician_id || t.technician_id || '')
    }
  } else {
    const candidateTech = t.technician_id || latest?.technician_id || ''
    scheduleForm.value = {
      mode: 'NEW',
      date: toInputDateStr(new Date()),
      tech: isTechnician.value
        ? ownTechVal
        : (activeTechGuard.value.isTechAllowed(candidateTech) ? resolveTechValue(candidateTech) : '')
    }
  }
}

const openQuickSchedule = (t) => {
  activeAttentionTicketId.value = null
  activeTechDropId.value = null
  emit('toggle-drop', null)

  if (activeScheduleTicketId.value === t.id) {
    activeScheduleTicketId.value = null
    return
  }

  const latest = getTicketScheduleEvent(t)
  if (!latest || !canEditLatestScheduleEvent(t)) {
    switchScheduleMode(t, 'NEW')
  } else {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const isPastVisit = parseScheduleTimestamp(latest.start_time) < todayStart.getTime()
    switchScheduleMode(t, isPastVisit ? 'NEW' : 'EDIT')
  }

  activeScheduleTicketId.value = t.id
}

const saveQuickSchedule = (t) => {
  if (!scheduleForm.value.date) return

  const latest = getTicketScheduleEvent(t)
  const isEdit = scheduleForm.value.mode === 'EDIT' && latest && canEditLatestScheduleEvent(t)
  const finalTech = isTechnician.value
    ? resolveTechValue(myTechId.value || myTechName.value)
    : scheduleForm.value.tech
  if (isTechnician.value && !finalTech) return

  const shortQp = getShortQp(t.qp_id || t.station_id)
  const titleParts = [shortQp !== '-' ? shortQp : '', t.city || '', t.title || t.subject || ''].filter(Boolean)

  scheduleStore.saveEventToCloud({
    id: isEdit ? latest.id : 'temp_' + Date.now(),
    ticket_id: String(t.__isGtItem ? (t.item_code || t.id) : (t.id || t.ticket_code || t.ticket_number || '')),
    technician_id: finalTech,
    title: isEdit ? latest.title : (titleParts.join(' • ') || 'Wizyta serwisowa'),
    description: isEdit ? latest.description : (t.description || ''),
    start_time: `${scheduleForm.value.date}T08:00:00`,
    end_time: `${scheduleForm.value.date}T16:00:00`,
    event_type: isEdit ? latest.event_type : 'service',
    event_subtype: isEdit ? latest.event_subtype : (t.category || 'Awaria'),
    all_day: 'NIE'
  })

  activeScheduleTicketId.value = null
}

const activeTechDropId = ref(null)
const activeGtStatusDropId = ref(null)
const expandedGtIds = ref([])
const gtSubFilterByGroup = reactive({})
const gtSearchByGroup = reactive({})
const gtSelectedByGroup = reactive({})
const gtLimitByGroup = reactive({})
const generatingGtSummaryId = ref('')

const isGtExpanded = (gtId) => expandedGtIds.value.includes(gtId)

const expandGtById = (gtId) => {
  if (!gtId) return
  if (!gtLimitByGroup[gtId]) gtLimitByGroup[gtId] = 30
  if (!expandedGtIds.value.includes(gtId)) {
    expandedGtIds.value = [gtId, ...expandedGtIds.value]
  }
}

const toggleExpandGt = (gtId) => {
  if (!gtLimitByGroup[gtId]) gtLimitByGroup[gtId] = 30
  const idx = expandedGtIds.value.indexOf(gtId)
  if (idx > -1) expandedGtIds.value.splice(idx, 1)
  else expandedGtIds.value.push(gtId)
}

const getGtSubFilter = (gtId) => gtSubFilterByGroup[gtId] || 'ALL'
const setGtSubFilter = (gtId, mode) => {
  gtSubFilterByGroup[gtId] = mode
  gtLimitByGroup[gtId] = 30
}

const expandGtWithSubFilter = (gtId, mode) => {
  setGtSubFilter(gtId, mode)
  expandGtById(gtId)
}

const showMoreGtItems = (gtId, step = 40) => {
  gtLimitByGroup[gtId] = (gtLimitByGroup[gtId] || 30) + step
}

const getGtSelectedIds = (gtId) => gtSelectedByGroup[gtId] || []
const isGtItemSelected = (gtId, itemId) => getGtSelectedIds(gtId).includes(itemId)

const toggleGtItemSelect = (gtId, itemId) => {
  const cur = [...getGtSelectedIds(gtId)]
  const idx = cur.indexOf(itemId)
  if (idx > -1) cur.splice(idx, 1)
  else cur.push(itemId)
  gtSelectedByGroup[gtId] = cur
}

const formatGtShortDate = (iso) => {
  const m = String(iso || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}.${m[2]}` : '-'
}

const getGtStats = (grp) => {
  const items = grp?.items || []
  const total = items.length
  const fullTotal = grp?.__totalItemsCount || total
  const done = items.filter(isMaluchDone).length
  const todo = total - done
  const waitingParts = items.filter(it => String(it.ticket_status || '').toLowerCase().includes('części')).length
  const withParts = items.filter(it => Boolean(String(it.parts_str || '').trim())).length
  const withDiag = items.filter(it => Boolean(String(it.raw_diagnoza || '').trim())).length
  const attn = items.filter(it => String(it.attention_status || '').toUpperCase() === 'ACTIVE').length
  const pdfs = items.filter(it => Boolean(it.report_url)).length
  const noPdf = items.filter(it => isMaluchDone(it) && !it.report_url).length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return { total, fullTotal, isFiltered: Boolean(grp?.__isFilteredByKpi), done, todo, waitingParts, withParts, withDiag, attn, pdfs, noPdf, pct }
}

const getGtTeam = (grp) => {
  const set = new Set((grp?.techs || []).map(nm => formatAccountName(nm)).filter(Boolean))
  ;(grp?.items || []).forEach(it => {
    if (it.technician_id) set.add(formatAccountName(it.technician_id))
  })
  return Array.from(set)
}

const getGtSubPills = (grp) => {
  const st = getGtStats(grp)
  return [
    { id: 'ALL', label: 'Wszystkie', count: st.total },
    { id: 'TODO', label: 'Do zrobienia', count: st.todo },
    { id: 'PARTS', label: 'Części', count: st.waitingParts },
    { id: 'ATTN', label: 'Uwagi ★', count: st.attn },
    { id: 'NO_PDF', label: 'Bez PDF', count: st.noPdf },
    { id: 'DONE', label: 'Wykonane', count: st.done }
  ]
}

const getFilteredGtSubItems = (grp) => {
  const mode = getGtSubFilter(grp.id)
  const q = String(gtSearchByGroup[grp.id] || '').trim().toLowerCase()
  return (grp?.items || []).filter((it) => {
    const done = isMaluchDone(it)
    if (mode === 'TODO' && done) return false
    if (mode === 'DONE' && !done) return false
    if (mode === 'PARTS' && !String(it.ticket_status || '').toLowerCase().includes('części')) return false
    if (mode === 'ATTN' && String(it.attention_status || '').toUpperCase() !== 'ACTIVE') return false
    if (mode === 'NO_PDF' && (!done || Boolean(it.report_url))) return false
    if (q) {
      const hay = `${it.item_code} ${it.station_qp} ${it.city} ${it.street} ${it.model} ${it.technician_id} ${it.notes} ${it.raw_diagnoza}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

const getVisibleGtSubItems = (grp) => {
  const limit = gtLimitByGroup[grp.id] || 30
  return getFilteredGtSubItems(grp).slice(0, limit)
}

const areAllVisibleGtSelected = (grp) => {
  const vis = getFilteredGtSubItems(grp)
  if (vis.length === 0) return false
  const sel = new Set(getGtSelectedIds(grp.id))
  return vis.every(it => sel.has(it.id))
}

const toggleSelectAllGtSubItems = (grp) => {
  const visIds = getFilteredGtSubItems(grp).map(it => it.id)
  gtSelectedByGroup[grp.id] = areAllVisibleGtSelected(grp) ? [] : visIds
}

const openGtBulkFromRow = (grp) => {
  emit('open-gt-bulk', {
    group: grp,
    selectedIds: [...getGtSelectedIds(grp.id)],
    clearSelection: () => { gtSelectedByGroup[grp.id] = [] }
  })
}

const toggleGtStatusDrop = (gtId) => {
  const next = activeGtStatusDropId.value === gtId ? null : gtId
  closeLocalPopovers()
  emit('toggle-drop', null)
  activeGtStatusDropId.value = next
}

const changeGtMasterStatus = (grp, nextStat) => {
  activeGtStatusDropId.value = null
  gtStore.updateGroupHeader({ id: grp.id, status: nextStat })
  emit('notify', `Status akcji ${grp.gt_number}: ${nextStat}`)
}

const getGtMasterStatusClass = (stat) => {
  const up = String(stat || '').toUpperCase()
  if (up === 'ZAKOŃCZONA' || up === 'ZAKONCZONA') return 'bg-slate-100 text-slate-700 border-slate-300'
  if (up === 'WSTRZYMANA') return 'bg-amber-50 text-amber-800 border-amber-300'
  return 'bg-[#58b347] text-white border-[#499b3a] hover:bg-[#499b3a]'
}

const buildGtOfferStub = (grp) => ({
  id: grp.id,
  ticket_number: grp.gt_number,
  ekoen_code: grp.gt_number,
  qp_id: (grp.items || []).slice(0, 6).map(x => x.station_qp).join(', '),
  client: grp.client_name || 'EKOEN',
  title: grp.title || `Akcja grupowa ${grp.gt_number}`,
  description: grp.description || ''
})

const handleBuildGtSummary = async (grp) => {
  generatingGtSummaryId.value = grp.id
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
    generatingGtSummaryId.value = ''
  }
}

const mapGtItemToRow = (grp, it) => ({
  id: it.id,
  __isGtItem: true,
  __gtId: grp.id,
  __gtNumber: grp.gt_number,
  __gtGroup: grp,
  __rawItem: it,
  gt_id: grp.id,
  gt_number: grp.gt_number,
  item_code: it.item_code,
  ticket_number: it.item_code,
  ekoen_code: it.item_code,
  ticket_code: it.item_code,
  qp_id: it.station_qp,
  station_id: it.station_qp,
  product: it.model || '',
  manufacturer: it.model || '',
  city: it.city || '',
  address: it.street || '',
  street: it.street || '',
  client: it.client_name || grp.client_name || 'EKOEN',
  title: `[${grp.gt_number}] ${grp.title || ''}`,
  subject: `[${grp.gt_number}] ${grp.title || ''}`,
  description: grp.description || '',
  technician_id: it.technician_id || '',
  status: 'OTWARTE',
  ticket_status: it.ticket_status || 'Oczekuje na realizację',
  category: grp.action_type || 'PRZEGLĄD',
  priority: grp.action_type || 'PRZEGLĄD',
  raw_diagnoza: it.raw_diagnoza || '',
  notes: it.notes || '',
  parts_str: it.parts_str || '',
  attention_status: it.attention_status || '',
  attention_note: it.attention_note || '',
  report_url: it.report_url || '',
  attachments_url: it.attachments_url || ''
})

const unifiedTableRows = computed(() => {
  const rows = []
  ;(props.groupTickets || []).forEach((grp) => {
    rows.push({ __rowKind: 'GT_MASTER', key: `gtm_${grp.id}`, grp, ticket: null, idx: 0, remainingCount: 0 })
    if (isGtExpanded(grp.id)) {
      rows.push({ __rowKind: 'GT_SUBBAR', key: `gtsub_${grp.id}`, grp, ticket: null, idx: 0, remainingCount: 0 })
      const allFiltered = getFilteredGtSubItems(grp)
      const limit = gtLimitByGroup[grp.id] || 30
      const visibleSlice = allFiltered.slice(0, limit)
      visibleSlice.forEach((it, sIdx) => {
        rows.push({
          __rowKind: 'TICKET',
          key: `gtit_${it.id}`,
          grp,
          ticket: mapGtItemToRow(grp, it),
          idx: sIdx,
          remainingCount: 0
        })
      })
      if (allFiltered.length > visibleSlice.length) {
        rows.push({
          __rowKind: 'GT_MORE',
          key: `gtmore_${grp.id}`,
          grp,
          ticket: null,
          idx: 0,
          remainingCount: allFiltered.length - visibleSlice.length
        })
      }
    }
  })

  ;(props.tickets || []).forEach((t, tIdx) => {
    rows.push({ __rowKind: 'TICKET', key: `tck_${t.id || tIdx}`, grp: null, ticket: t, idx: tIdx, remainingCount: 0 })
  })
  return rows
})

watch(() => gtStore.pendingFocusGtId, (focusId) => {
  if (focusId) {
    expandGtById(focusId)
    gtStore.pendingFocusGtId = ''
  }
}, { immediate: true })

const closeLocalPopovers = () => {
  activeScheduleTicketId.value = null
  activeAttentionTicketId.value = null
  activeTechDropId.value = null
  activeReportsTicketId.value = null
  activeGtStatusDropId.value = null
}

defineExpose({ openReportGeneratorByCode, expandGtById })

onMounted(() => {
  if (scheduleStore.events.length === 0) {
    scheduleStore.fetchScheduleData()
  }
  window.addEventListener('click', closeLocalPopovers)
})

onUnmounted(() => {
  window.removeEventListener('click', closeLocalPopovers)
})

const isAllSelected = computed(() => props.tickets.length > 0 && props.selectedIds.length === props.tickets.length)

const getShortQp = (rawQp) => {
  if (!rawQp) return '-'
  const str = String(rawQp).trim()
  const firstDash = str.indexOf('-')
  if (firstDash === -1) return str
  const secondDash = str.indexOf('-', firstDash + 1)
  if (secondDash !== -1) return str.substring(0, secondDash)
  return str
}

const isUuidString = (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || '').trim())

const getTicketIdDisplay = (t, idx) => {
  if (!t) return '-'
  const ekoCode = String(t.ekoen_code || '').trim()
  if (ekoCode && !isUuidString(ekoCode)) return ekoCode
  const tNum = String(t.ticket_number || '').trim()
  if (tNum && !isUuidString(tNum)) return tNum

  const isEkoenTicket = (store.activeModule === 'ekoen') || (store.activeModule === 'historia' && !t.ticket_code)
  if (isEkoenTicket) {
    const baseQp = getShortQp(t.qp_id || t.station_id)
    const pref = baseQp && baseQp !== '-' ? baseQp : 'BEZ-QP'
    return `${pref}-${String(idx + 1).padStart(3, '0')}`
  }

  const mYr = String(t.created_at || '').match(/^(\d{4})[-./]/)
  const yr = mYr ? parseInt(mYr[1], 10) : new Date().getFullYear()
  const fallbackId = !isUuidString(t.id) ? String(t.id || '').trim() : ''
  return t.ticket_code || fallbackId || `AC-${yr}-${String(idx + 1).padStart(3, '0')}`
}

const getAxonUrl = (t) => {
  if (store.activeModule === 'ekoen') return null
  const num = String(t.ticket_code || t.ticket_number || t.id || '').trim()
  const up = num.toUpperCase()
  if (
    !num ||
    up.includes('EKOEN') ||
    up.startsWith('EE_') ||
    up.startsWith('EKO-') ||
    up.startsWith('GT-') ||
    up.startsWith('BEZ-QP-') ||
    /^(?:QP|ST)-\d+-\d{3}/i.test(up)
  ) {
    return null
  }
  return `https://axon-connect.ekoenergetyka.com.pl/admin/service-jobs/${encodeURIComponent(num)}`
}

const getEosUrl = (t) => {
  const shortQp = getShortQp(t.qp_id || t.station_id)
  if (!shortQp || shortQp === '-') return null
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(shortQp)}`
}

// --- TECHNIK: CZARNE LITERY + ZMIANA INLINE ---
const hexToRgba = (hex, alpha) => {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return `rgba(148, 163, 184, ${alpha})`
  let c = hex.substring(1).trim()
  if (c.length === 3) c = c.split('').map(x => x + x).join('')
  if (c.length !== 6) return `rgba(148, 163, 184, ${alpha})`
  const num = parseInt(c, 16)
  if (isNaN(num)) return `rgba(148, 163, 184, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const techLookupMap = computed(() => {
  const map = new Map()
  ;[...(techniciansStore.technicians || []), ...(scheduleStore.techList || []), ...(store.techList || [])].forEach(t => {
    const nm = String(t?.name || t || '').toLowerCase().trim()
    const tid = String(t?.id || '').toLowerCase().trim()
    if (nm && !map.has(nm)) map.set(nm, t)
    if (tid && !map.has(tid)) map.set(tid, t)
  })
  return map
})

const findTechObj = (techId) => {
  if (!techId || !String(techId).trim()) return null
  return techLookupMap.value.get(String(techId).toLowerCase().trim()) || null
}

const getTechDisplayName = (techId) => {
  if (!techId || !String(techId).trim()) return ''
  const obj = findTechObj(techId)
  return formatAccountName(obj ? (obj.name || obj) : String(techId).trim())
}

const getTechPillStyle = (techId) => {
  if (!techId || !String(techId).trim()) {
    return isDark.value
      ? { backgroundColor: '#0f172a', color: '#94a3b8', borderColor: '#334155' }
      : { backgroundColor: '#ffffff', color: '#64748b', borderColor: '#e2e8f0' }
  }
  const obj = findTechObj(techId)
  const techColor = obj?.zone_color || obj?.color || '#94a3b8'
  return {
    backgroundColor: hexToRgba(techColor, isDark.value ? 0.28 : 0.25),
    color: isDark.value ? '#f8fafc' : '#0f172a',
    borderColor: hexToRgba(techColor, 0.6)
  }
}

const toggleTechDrop = (ticketId) => {
  activeScheduleTicketId.value = null
  activeAttentionTicketId.value = null
  emit('toggle-drop', null)
  activeTechDropId.value = activeTechDropId.value === ticketId ? null : ticketId
}

const selectTechnician = (t, techName) => {
  activeTechDropId.value = null
  emit('change-tech', t, techName)
}

// --- PRZEKAZANIE DO AXON CONNECT (ZAKŁADKA EKOEN) ---
const editingAxonLinkId = ref(null)
const axonIdDrafts = ref({})

const isForwardedToAxon = (t) => {
  return t.forwarded_to_axon === true || String(t.forwarded_to_axon || '').toUpperCase() === 'TAK' || Boolean(t.axon_ticket_id)
}

const getDraftAxonId = (t) => {
  if (axonIdDrafts.value[t.id] !== undefined) return axonIdDrafts.value[t.id]
  return t.axon_ticket_id || ''
}

const setDraftAxonId = (ticketId, val) => {
  axonIdDrafts.value[ticketId] = val
}

const extractCleanAxonId = (raw) => {
  const str = String(raw || '').trim()
  if (!str) return ''
  const urlMatch = str.match(/service-jobs\/([A-Za-z0-9_-]+)/i)
  if (urlMatch && urlMatch[1]) return urlMatch[1]
  return str.replace(/^#/, '').trim()
}

const initiateAxonForward = (t, idx) => {
  t.forwarded_to_axon = 'TAK'
  axonIdDrafts.value[t.id] = t.axon_ticket_id || ''
  editingAxonLinkId.value = t.id

  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketIdDisplay(t, idx),
    forwarded_to_axon: 'TAK',
    axon_ticket_id: t.axon_ticket_id || ''
  }
  store.updateEkoenAxonTransfer(payload)
  emit('update-axon-transfer', payload)
}

const startEditAxonId = (t) => {
  axonIdDrafts.value[t.id] = t.axon_ticket_id || ''
  editingAxonLinkId.value = t.id
}

const saveAxonIdForEkoen = (t, idx) => {
  const cleanId = extractCleanAxonId(getDraftAxonId(t))
  t.forwarded_to_axon = 'TAK'
  t.axon_ticket_id = cleanId
  if (cleanId) editingAxonLinkId.value = null

  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketIdDisplay(t, idx),
    forwarded_to_axon: 'TAK',
    axon_ticket_id: cleanId
  }
  store.updateEkoenAxonTransfer(payload)
  emit('update-axon-transfer', payload)
}

const cancelAxonForward = (t, idx) => {
  t.forwarded_to_axon = ''
  t.axon_ticket_id = ''
  delete axonIdDrafts.value[t.id]
  editingAxonLinkId.value = null

  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketIdDisplay(t, idx),
    forwarded_to_axon: '',
    axon_ticket_id: ''
  }
  store.updateEkoenAxonTransfer(payload)
  emit('update-axon-transfer', payload)
}

const getStatusColorClass = (statusVal) => {
  let sValLow = String(statusVal || '').toLowerCase()
  if (sValLow === 'nowe' || sValLow === 'nowy') return 'bg-pink-50 text-pink-600 border-pink-200 hover:bg-pink-100'
  if (sValLow.includes('części') || sValLow.includes('czesci')) return 'bg-purple-50 text-purple-600 border-purple-200 hover:bg-purple-100'
  if (sValLow.includes('realizacj')) return 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100'
  if (sValLow.includes('wykonano')) return 'bg-[#f0f7f1] text-[#58b347] border-[#58b347]/30 hover:bg-[#eaf5e9]'
  if (sValLow.includes('wstępnie rozlicz') || sValLow.includes('wstepnie rozlicz')) return 'bg-orange-50 text-orange-600 border-orange-200 hover:bg-orange-100'
  if (sValLow.includes('rozliczone')) return 'bg-green-50 text-green-700 border-green-300 hover:bg-green-100'
  return 'bg-slate-50 text-slate-400 border-slate-200 hover:bg-slate-100 hover:text-slate-600'
}

const copyTrackingNumber = (trackingVal) => {
  if (!trackingVal) return
  emit('copy', trackingVal)
}

const getParsedPartsBlocks = (rawInfo, reqStatus) => {
  if (!rawInfo && !reqStatus) return []
  let infoBlocks = rawInfo ? String(rawInfo).split(/(?=Indeks:)/i) : []
  if (infoBlocks.length === 0 && rawInfo) infoBlocks = [String(rawInfo)]
  infoBlocks = infoBlocks.map(b => b.trim()).filter(Boolean)
  const statusBlocks = reqStatus ? String(reqStatus).split(/\n/).map(s => s.trim()).filter(Boolean) : []

  const blocks = []
  const maxLen = Math.max(infoBlocks.length, statusBlocks.length)

  for (let i = 0; i < maxLen; i++) {
    const rawStat = statusBlocks[i] || ''
    const cleanStat = rawStat.toUpperCase()
    let statusColor = 'bg-slate-100 text-slate-600 border-slate-200'
    if (cleanStat) {
      if (cleanStat.includes('WYDA') || cleanStat.includes('WYSŁA')) statusColor = 'bg-blue-50 text-blue-700 border-blue-200'
      else if (cleanStat.includes('ODBIORU') || cleanStat.includes('ZIELONA')) statusColor = 'bg-green-50 text-green-700 border-green-200'
      else if (cleanStat.includes('KOMPLETACJA') || cleanStat.includes('WSTRZYMANE')) statusColor = 'bg-purple-50 text-purple-700 border-purple-200'
      else if (cleanStat.includes('BRAK')) statusColor = 'bg-red-50 text-red-700 border-red-200'
    }

    const lines = []
    let trackingLabel = ''
    let trackingCopyVal = ''

    ;(infoBlocks[i] || '').split('\n').forEach(rawLine => {
      const line = rawLine.trim()
      if (!line) return
      if (line.toLowerCase().startsWith('list przewozowy:')) {
        trackingLabel = line
        const afterColon = line.replace(/^list przewozowy:\s*/i, '').trim()
        // Wyciąga sam numer listu przewozowego do wygodnego wklejenia na stronie kuriera (np. 190621184)
        const parts = afterColon.split(/\s+/)
        trackingCopyVal = parts.length > 1 ? parts[parts.length - 1] : afterColon
      } else {
        lines.push({
          text: line,
          isIndex: line.toLowerCase().startsWith('indeks:')
        })
      }
    })

    blocks.push({
      status: rawStat,
      statusColor,
      lines,
      trackingLabel,
      trackingCopyVal
    })
  }

  return blocks
}
</script>

<style scoped>
.tickets-no-scrollbar::-webkit-scrollbar { display: none; }
.tickets-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>