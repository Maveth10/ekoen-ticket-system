<template>
  <div class="px-4 sm:px-6 lg:px-8 pb-16 space-y-4">

    <!-- 1. PASEK PODSUMOWANIA I WYSZUKIWARKI AKCJI GRUPOWYCH (GT) -->
    <div
      class="rounded-2xl border p-4 shadow-2xs space-y-3.5"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
    >
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div
          v-for="stat in summaryCards"
          :key="stat.label"
          class="p-3 rounded-xl border"
          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50/90 border-slate-200/80'"
        >
          <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400 truncate">{{ stat.label }}</div>
          <div class="text-base font-mono font-black mt-0.5" :class="stat.colorClass">{{ stat.value }}</div>
          <div class="text-[10px] font-semibold text-slate-400 truncate">{{ stat.sub }}</div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5 pt-1">
        <input
          v-model="mainSearch"
          type="text"
          placeholder="Szukaj akcji GT-XXX, klienta, stacji QP wewnątrz akcji, miasta lub serwisanta..."
          class="flex-1 min-w-[240px] h-10 px-4 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
          :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
        />

        <select
          v-model="scopeMode"
          class="h-10 px-3.5 rounded-xl border text-xs font-extrabold cursor-pointer focus:outline-none focus:border-[var(--acc)]"
          :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
        >
          <option value="ACTIVE">Aktywne akcje ({{ gtStore.activeCampaigns.length }})</option>
          <option value="ARCHIVED">Zakończone / Archiwum</option>
          <option value="ALL">Wszystkie akcje ({{ gtStore.groups.length }})</option>
        </select>

        <button
          v-if="canManageCampaigns"
          type="button"
          @click="openCreatorModal(null)"
          class="h-10 px-5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-sm cursor-pointer transition-all flex items-center gap-2"
        >
          <span>+ Nowa Akcja Grupowa (GT)</span>
        </button>
      </div>
    </div>

    <!-- 2. LISTA „GRUBASKÓW” (GT-001...) Z ROZWIJANYM AKORDEONEM „MALUCHÓW” -->
    <div v-if="gtStore.isLoading && gtStore.groups.length === 0" class="p-12 text-center text-xs font-bold text-slate-400 animate-pulse">
      Ładowanie akcji grupowych i list stacji...
    </div>

    <div
      v-else-if="filteredGroups.length === 0"
      class="rounded-2xl border p-12 text-center space-y-3"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
    >
      <div class="text-sm font-black" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
        Brak akcji grupowych pasujących do widoku
      </div>
      <p class="text-xs font-medium text-slate-400 max-w-lg mx-auto">
        Utwórz masowe zlecenie <strong>GT-XXX</strong> (np. przegląd okresowy lub rework 100 stacji klienta), przypisz zespół techników oraz horyzont czasowy i zarządzaj wszystkimi pod-zleceniami w jednym akordeonie.
      </p>
      <button
        v-if="canManageCampaigns"
        type="button"
        @click="openCreatorModal(null)"
        class="px-5 py-2.5 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer hover:brightness-95"
      >
        + Utwórz pierwszą akcję GT
      </button>
    </div>

    <div v-else class="space-y-4">
      <div
        v-for="grp in filteredGroups"
        :key="grp.id"
        class="rounded-2xl border shadow-sm overflow-hidden transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        <!-- ============================================================== -->
        <!-- NAGŁÓWEK GRUBASKA (GT-001)                                     -->
        <!-- ============================================================== -->
        <div
          @click="toggleExpandGroup(grp.id)"
          class="p-4 sm:p-5 cursor-pointer transition-colors hover:bg-[var(--acc-soft)]"
          :class="expandedGroupIds.includes(grp.id) ? (isDark ? 'border-b border-slate-800 bg-[#0b1120]/60' : 'border-b border-slate-200 bg-slate-50/80') : ''"
        >
          <div class="flex flex-wrap items-start justify-between gap-4">

            <!-- Lewa strona: Kod GT, Tytuł, Klient, Horyzont czasowy i Zespół techników -->
            <div class="space-y-2 min-w-0 flex-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span
                  @click.stop="emit('copy', grp.gt_number)"
                  class="px-2.5 py-1 rounded-lg bg-[var(--acc)] text-white font-mono text-xs font-black tracking-wider shadow-2xs hover:brightness-95"
                  title="Kliknij, aby skopiować kod akcji GT"
                >
                  {{ grp.gt_number }}
                </span>

                <span class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase border" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                  {{ grp.action_type }}
                </span>

                <span class="px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                  {{ grp.client_name || 'EKOEN' }}
                </span>

                <!-- Horyzont czasowy (np. 5 miesięcy) -->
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
                  class="h-6 px-2 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer"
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

              <!-- Zespół techników biorących udział w akcji -->
              <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                <span class="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-1">Zespół w akcji:</span>
                <span
                  v-for="tName in getGroupParticipatingTechs(grp)"
                  :key="tName"
                  class="px-2 py-0.5 rounded-full text-[10px] font-extrabold border flex items-center gap-1.5"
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

            <!-- Prawa strona: Pasek postępu stacji, Raporty PDF, Teczka GT i Raport Zbiorczy -->
            <div class="flex flex-col sm:items-end gap-2.5 shrink-0 w-full sm:w-auto" @click.stop>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="px-2.5 py-1 rounded-xl border text-[11px] font-mono font-black" :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-800'">
                  📦 {{ getGroupStats(grp).done }} / {{ getGroupStats(grp).total }} stacji ({{ getGroupStats(grp).pct }}%)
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

              <!-- Pasek postępu -->
              <div class="w-full sm:w-64 h-2 rounded-full overflow-hidden" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'">
                <div
                  class="h-full bg-[var(--acc)] transition-all duration-300"
                  :style="{ width: `${getGroupStats(grp).pct}%` }"
                ></div>
              </div>

              <!-- Przyciski operacyjne Grubaska -->
              <div class="flex items-center gap-1.5 flex-wrap">
                <a
                  v-if="grp.folder_url"
                  :href="grp.folder_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-amber-300 hover:border-amber-400' : 'bg-amber-50 border-amber-200 text-amber-900 hover:bg-amber-100'"
                  title="Wspólny folder Google Drive ze skrótami do wszystkich raportów PDF z tej akcji"
                >
                  <span>📁 Teczka GT ↗</span>
                </a>

                <button
                  type="button"
                  :disabled="generatingSummaryId === grp.id"
                  @click="handleBuildSummaryReport(grp)"
                  class="h-8 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-all disabled:opacity-50"
                  title="Wygeneruj lub odśwież 1 zbiorczy arkusz ze wszystkimi stacjami, diagnozami i linkami do PDF"
                >
                  {{ generatingSummaryId === grp.id ? 'Generowanie...' : (grp.summary_url ? '📊 Odśwież Zbiorczy ↗' : '📊 Raport Zbiorczy') }}
                </button>

                <button
                  v-if="canManageCampaigns"
                  type="button"
                  @click="openCreatorModal(grp)"
                  class="h-8 px-2.5 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-[var(--acc)]' : 'bg-white border-slate-200 text-slate-700 hover:border-[var(--acc)]'"
                  title="Edytuj zespół, czas trwania lub dopisz kolejne stacje"
                >
                  ✎ Edytuj / +QP
                </button>

                <button
                  v-if="canDeleteRecords"
                  type="button"
                  @click="emit('request-delete-gt', grp)"
                  class="h-8 px-2.5 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/15 text-[10.5px] font-black cursor-pointer transition-colors"
                  title="Usuń całą akcję GT (trafi do Kosza w Ustawieniach)"
                >
                  Usuń
                </button>

                <button
                  type="button"
                  @click="toggleExpandGroup(grp.id)"
                  class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase cursor-pointer transition-colors"
                  :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                >
                  {{ expandedGroupIds.includes(grp.id) ? 'Zwiń ▲' : `Maluchy (${(grp.items || []).length}) ▼` }}
                </button>
              </div>
            </div>

          </div>
        </div>

        <!-- ============================================================== -->
        <!-- WNĘTRZE AKORDEONU: FILTRY + EDYCJA MASOWA + 100 MALUCHÓW       -->
        <!-- ============================================================== -->
        <div v-if="expandedGroupIds.includes(grp.id)" class="p-4 space-y-3" :class="isDark ? 'bg-[#0b1120]/40' : 'bg-slate-50/60'">

          <div v-if="grp.description" class="p-3 rounded-xl border text-xs whitespace-pre-wrap" :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600'">
            <strong class="text-[10px] uppercase tracking-wider text-[var(--acc)] block mb-0.5">Instrukcja akcji dla serwisu:</strong>
            {{ grp.description }}
          </div>

          <!-- Pasek wyszukiwania i filtrowania wewnątrz tej akcji GT -->
          <div class="flex flex-wrap items-center gap-2">
            <input
              :value="getInnerFilter(grp.id).q"
              @input="getInnerFilter(grp.id).q = $event.target.value"
              type="text"
              placeholder="Filtruj stacje w tej akcji (QP, miasto, ulica, notatka)..."
              class="flex-1 min-w-[210px] h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />

            <select
              :value="getInnerFilter(grp.id).status"
              @change="getInnerFilter(grp.id).status = $event.target.value"
              class="h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
            >
              <option value="ALL">Wszystkie stacje ({{ (grp.items || []).length }})</option>
              <option value="TODO">Tylko niewykonane</option>
              <option value="PARTS">Oczekuje na części</option>
              <option value="DONE">Tylko wykonane</option>
              <option value="ATTN">Z uwagami ★</option>
              <option value="NO_PDF">Wykonane BEZ raportu PDF</option>
            </select>

            <select
              :value="getInnerFilter(grp.id).tech"
              @change="getInnerFilter(grp.id).tech = $event.target.value"
              class="h-9 px-3 rounded-xl border text-xs font-bold cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
            >
              <option value="ALL">Wszyscy technicy</option>
              <option value="__NONE__">Nieprzypisane</option>
              <option v-for="t in availableTechNames" :key="t" :value="t">{{ t }}</option>
            </select>

            <button
              type="button"
              @click="toggleSelectAllVisibleInGroup(grp)"
              class="h-9 px-3 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:border-[var(--acc)]' : 'bg-white border-slate-200 text-slate-700 hover:border-[var(--acc)]'"
            >
              Zaznacz widoczne ({{ getFilteredItemsForGroup(grp).length }})
            </button>
          </div>

          <!-- PASEK EDYCJI MASOWEJ (DLA ZAZNACZONYCH STACJI LUB CAŁEGO GRUBASKA) -->
          <div
            v-if="getSelectedIdsInGroup(grp.id).length > 0"
            class="p-3 rounded-2xl border border-[var(--acc-border)] bg-[var(--acc-soft)] flex flex-wrap items-center gap-2 animate-fadeIn"
          >
            <span class="px-2.5 py-1 rounded-lg bg-[var(--acc)] text-white text-[10.5px] font-mono font-black">
              Zaznaczono: {{ getSelectedIdsInGroup(grp.id).length }} stacji
            </span>

            <select
              v-model="bulkDraft.status"
              class="h-8 px-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <option value="">— Status bez zmian —</option>
              <option value="Oczekuje na realizację">Oczekuje na realizację</option>
              <option value="Oczekuje na części">Oczekuje na części</option>
              <option value="Wykonano">Wykonano</option>
            </select>

            <select
              v-model="bulkDraft.tech"
              class="h-8 px-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <option value="__KEEP__">— Technik bez zmian —</option>
              <option value="">Wyczyść technika</option>
              <option v-for="t in availableTechNames" :key="t" :value="t">{{ t }}</option>
            </select>

            <input
              v-model="bulkDraft.note"
              type="text"
              placeholder="Dopisz wspólną notatkę / uwagę do zaznaczonych..."
              class="flex-1 min-w-[200px] h-8 px-3 rounded-xl border text-xs font-medium focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />

            <label class="flex items-center gap-1.5 text-[11px] font-extrabold cursor-pointer select-none px-1">
              <input type="checkbox" v-model="bulkDraft.flagAttention" class="rounded accent-rose-600" />
              <span class="text-rose-500">★ Oznacz uwagę</span>
            </label>

            <button
              type="button"
              @click="applyBulkAction(grp)"
              class="h-8 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer"
            >
              Zastosuj masowo
            </button>

            <button
              type="button"
              @click="clearSelectionInGroup(grp.id)"
              class="h-8 px-2.5 rounded-xl border text-[10.5px] font-bold cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
            >
              Odznacz ✕
            </button>
          </div>

          <!-- TABELA MALUCHÓW (GT-001/001 ... GT-001/100) -->
          <div class="rounded-xl border overflow-x-auto max-h-[540px] overflow-y-auto" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'">
            <table class="w-full min-w-[980px] text-left border-collapse text-xs">
              <thead
                class="sticky top-0 z-20 text-[10px] font-black uppercase tracking-wider border-b"
                :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
              >
                <tr>
                  <th class="py-2.5 px-3 w-10 text-center">✓</th>
                  <th class="py-2.5 px-3 w-36">Kod / Stacja QP</th>
                  <th class="py-2.5 px-3 w-52">Lokalizacja i Model</th>
                  <th class="py-2.5 px-3 w-44">Serwisant</th>
                  <th class="py-2.5 px-3 w-44">Status stacji</th>
                  <th class="py-2.5 px-3">Diagnoza, Części i Notatka</th>
                  <th class="py-2.5 px-3 w-48 text-right">Raport PDF i Akcje</th>
                </tr>
              </thead>

              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="getFilteredItemsForGroup(grp).length === 0">
                  <td colspan="7" class="p-6 text-center text-slate-400 font-bold">Brak stacji pasujących do wewnętrznego filtra.</td>
                </tr>

                <tr
                  v-for="(it, idx) in getFilteredItemsForGroup(grp)"
                  :key="it.id"
                  class="transition-colors hover:bg-[var(--acc-soft)] align-top"
                  :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/75') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-100/70')"
                >
                  <!-- 1. Checkbox -->
                  <td class="py-2.5 px-3 text-center align-middle">
                    <input
                      type="checkbox"
                      :checked="getSelectedIdsInGroup(grp.id).includes(it.id)"
                      @change="toggleSelectSingleItem(grp.id, it.id)"
                      class="w-4 h-4 rounded accent-[var(--acc)] cursor-pointer"
                    />
                  </td>

                  <!-- 2. Sub-kod GT-001/001 + QP + gwiazdka uwagi -->
                  <td class="py-2.5 px-3">
                    <div class="flex items-center justify-between gap-1">
                      <span
                        @click="emit('copy', it.item_code)"
                        class="font-mono text-[10.5px] font-bold text-slate-400 hover:text-[var(--acc)] cursor-pointer"
                      >
                        {{ it.item_code }}
                      </span>
                      <button
                        type="button"
                        @click="toggleItemAttention(grp, it)"
                        class="text-sm leading-none cursor-pointer"
                        :class="String(it.attention_status || '').toUpperCase() === 'ACTIVE' ? 'text-rose-500' : 'text-slate-300 hover:text-amber-400'"
                        :title="it.attention_note || 'Oznacz: Wymaga uwagi na tej stacji'"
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

                  <!-- 3. Lokalizacja i model -->
                  <td class="py-2.5 px-3">
                    <div class="font-bold leading-snug" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                      {{ [it.city, it.street].filter(Boolean).join(', ') || '-' }}
                    </div>
                    <div class="text-[10.5px] text-slate-400 font-semibold mt-0.5 truncate">
                      {{ it.model || '-' }}
                    </div>
                  </td>

                  <!-- 4. Serwisant stacji -->
                  <td class="py-2.5 px-3">
                    <select
                      :value="it.technician_id || ''"
                      @change="gtStore.updateSingleMaluch(grp.id, it.id, { technician_id: $event.target.value })"
                      class="w-full h-8 px-2 rounded-lg border text-[11px] font-bold cursor-pointer"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <option value="">-- Nieprzypisany --</option>
                      <option v-for="t in availableTechNames" :key="t" :value="t">{{ t }}</option>
                    </select>
                  </td>

                  <!-- 5. Status pojedynczej stacji -->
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

                  <!-- 6. Diagnoza, części i szybka notatka -->
                  <td class="py-2.5 px-3 space-y-1.5">
                    <div
                      @click="emit('open-diagnose', { group: grp, item: it })"
                      class="p-1.5 rounded-lg border border-dashed cursor-pointer text-[11px] transition-colors hover:border-[var(--acc)]"
                      :class="it.raw_diagnoza || it.parts_str
                        ? 'bg-[var(--acc-soft)] border-[var(--acc-border)]'
                        : (isDark ? 'border-slate-700 text-slate-400' : 'border-slate-300 text-slate-400')"
                    >
                      <div v-if="it.parts_str" class="font-mono text-[10px] font-black text-[var(--acc)]">
                        🔧 {{ it.parts_str }}
                      </div>
                      <div v-if="it.raw_diagnoza" class="line-clamp-2 font-medium" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                        {{ it.raw_diagnoza }}
                      </div>
                      <span v-if="!it.raw_diagnoza && !it.parts_str" class="text-[10px] font-bold">
                        + Diagnoza / Użyte części
                      </span>
                    </div>

                    <input
                      type="text"
                      :value="it.notes || ''"
                      @change="gtStore.updateSingleMaluch(grp.id, it.id, { notes: $event.target.value })"
                      placeholder="Notatka lub uwaga do tej stacji..."
                      class="w-full h-7 px-2.5 rounded-lg border text-[11px] font-medium focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                    />
                  </td>

                  <!-- 7. Raport jednostkowy PDF, Grafik i Teczka -->
                  <td class="py-2.5 px-3 text-right">
                    <div class="inline-flex items-center justify-end gap-1.5 flex-wrap">
                      <a
                        v-if="it.report_url"
                        :href="it.report_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="h-7 px-2.5 rounded-lg bg-emerald-500/15 text-emerald-500 border border-emerald-500/35 text-[10px] font-black uppercase flex items-center"
                        title="Otwórz wygenerowany protokół PDF tej stacji"
                      >
                        📄 PDF ↗
                      </a>

                      <button
                        type="button"
                        @click="emit('open-report', { group: grp, item: it })"
                        class="h-7 px-2.5 rounded-lg border border-[var(--acc)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[10px] font-black uppercase cursor-pointer transition-colors"
                        :title="it.report_url ? 'Wygeneruj kolejny protokół PDF' : 'Generuj protokół PDF dla tej stacji (wpadnie też do Teczki GT)'"
                      >
                        {{ it.report_url ? '+ PDF' : '+ Raport' }}
                      </button>

                      <button
                        type="button"
                        @click="emit('open-schedule', { group: grp, item: it })"
                        class="h-7 px-2 rounded-lg border text-[10px] font-black cursor-pointer transition-colors"
                        :class="isDark ? 'bg-[#0b1120] border-slate-700 text-sky-400 hover:border-sky-400' : 'bg-sky-50 border-sky-200 text-sky-700 hover:bg-sky-100'"
                        title="Zaplanuj wyjazd na tę stację w kalendarzu"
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
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- MODAL TWORZENIA / EDYCJI AKCJI GRUPOWEJ (GRUBASKA GT)               -->
    <!-- =================================================================== -->
    <Teleport to="body">
      <div
        v-if="creatorModal.show"
        :style="accentCssVars"
        class="fixed inset-0 z-[35000] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 font-sans animate-fadeIn"
        @mousedown.self="creatorModal.show = false"
      >
        <div
          class="w-full max-w-[1140px] rounded-3xl border shadow-2xl overflow-hidden flex flex-col"
          :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="height: min(90vh, 860px);"
        >
          <!-- Pasek górny kreatora -->
          <div class="px-6 py-4 border-b flex items-center justify-between shrink-0" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'">
            <div>
              <h3 class="text-base font-black uppercase tracking-wider">
                {{ creatorModal.editId ? `Edycja Akcji Grupowej ${creatorModal.gtNumber}` : 'Nowa Akcja Grupowa (GT-XXX)' }}
              </h3>
              <p class="text-xs text-slate-400 font-medium">
                Wybierz stacje z bazy lub wklej listę QP, zaznacz zespół techników i określ czas realizacji w miesiącach.
              </p>
            </div>
            <button type="button" @click="creatorModal.show = false" class="w-9 h-9 rounded-xl border flex items-center justify-center text-slate-400 hover:text-rose-500 cursor-pointer" :class="isDark ? 'border-slate-700 bg-[#0b1120]' : 'border-slate-200 bg-white'">✕</button>
          </div>

          <!-- Wnętrze kreatora: Lewo (Parametry, Zespół i Horyzont) | Prawo (Wybór 100+ Stacji) -->
          <div class="flex-1 overflow-y-auto p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-0">

            <!-- LEWA KOLUMNA (5/12): PARAMETRY AKCJI, HORYZONT MIESIĘCY I ZESPÓŁ TECHNIKÓW -->
            <div class="lg:col-span-5 space-y-4">
              <div class="p-4 rounded-2xl border space-y-3.5" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/80 border-slate-200'">
                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient *</label>
                    <input
                      v-model="form.client_name"
                      list="gtClientSuggestions"
                      @change="onCreatorClientChange"
                      type="text"
                      placeholder="np. ORLEN / EKOEN"
                      class="w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                      :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    />
                    <datalist id="gtClientSuggestions">
                      <option v-for="cl in uniqueClientNames" :key="cl" :value="cl"></option>
                    </datalist>
                  </div>

                  <div>
                    <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Typ akcji</label>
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
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa akcji grupowej *</label>
                  <input
                    v-model="form.title"
                    type="text"
                    placeholder="np. Przegląd roczny stacji DC — pakiet 100 lokalizacji"
                    class="w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <!-- Horyzont czasowy (np. 5 miesięcy) -->
                <div class="p-3 rounded-xl border space-y-2.5" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200'">
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-black uppercase tracking-wider text-[var(--acc)]">Planowany czas wykonania</span>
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
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Start</span>
                      <input
                        type="date"
                        v-model="form.start_date"
                        @change="recalcEndDateFromMonths"
                        class="w-full h-8 px-2 rounded-lg border font-mono text-[11px] font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      />
                    </div>
                    <div>
                      <span class="block text-[9px] font-bold uppercase text-slate-400 mb-0.5">Koniec planu</span>
                      <input
                        type="date"
                        v-model="form.end_date"
                        class="w-full h-8 px-2 rounded-lg border font-mono text-[11px] font-bold"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      />
                    </div>
                  </div>
                </div>

                <!-- Wybór wszystkich zaangażowanych techników -->
                <div class="space-y-2">
                  <div class="flex items-center justify-between">
                    <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">
                      Technicy biorący udział ({{ form.techs.length }})
                    </label>
                    <button
                      type="button"
                      @click="autoPickTechsFromSelectedStations"
                      class="text-[10px] font-extrabold text-[var(--acc)] hover:underline cursor-pointer"
                    >
                      + Pobierz opiekunów wybranych stacji
                    </button>
                  </div>

                  <div class="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-1">
                    <button
                      v-for="tName in availableTechNames"
                      :key="tName"
                      type="button"
                      @click="toggleFormTech(tName)"
                      class="px-2.5 py-1 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer transition-all"
                      :class="form.techs.includes(tName)
                        ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
                        : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
                    >
                      <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: form.techs.includes(tName) ? '#fff' : getTechColor(tName) }"></span>
                      <span>{{ tName }}</span>
                    </button>
                  </div>

                  <label v-if="!creatorModal.editId" class="flex items-center gap-2 text-[11px] font-bold text-slate-400 cursor-pointer pt-1">
                    <input type="checkbox" v-model="form.autoAssignRegionalTech" class="rounded accent-[var(--acc)]" />
                    <span>Przypisz każdą stację do jej rejonowego opiekuna z Bazy Stacji</span>
                  </label>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Instrukcja / Zakres czynności</label>
                  <textarea
                    v-model="form.description"
                    rows="3"
                    placeholder="Wspólne wytyczne dla techników realizujących tę akcję..."
                    class="w-full p-2.5 rounded-xl border text-xs font-medium resize-y focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  ></textarea>
                </div>
              </div>
            </div>

            <!-- PRAWA KOLUMNA (7/12): WYBÓR STACJI Z BAZY LUB WKLEJENIE LISTY QP / ADRESÓW -->
            <div class="lg:col-span-7 flex flex-col gap-3 min-h-0">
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
                  Wybrano stacji: {{ selectedStationsMap.size }}
                </span>
              </div>

              <!-- Zakładka A: Filtrowanie z sys_stations po Kliencie / Modelu / Mieście -->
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
                    <option value="ALL">Wszystkie modele ładowarek</option>
                    <option v-for="md in uniqueStationModels" :key="md" :value="md">{{ md }}</option>
                  </select>

                  <input
                    v-model="stFilter.q"
                    type="text"
                    placeholder="Miasto, ulica lub QP..."
                    class="h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                </div>

                <div class="flex items-center justify-between text-xs">
                  <span class="text-slate-400 font-bold">Pasujących w bazie: {{ filteredBaseStations.length }}</span>
                  <div class="flex gap-2">
                    <button type="button" @click="selectAllFilteredBaseStations" class="font-black text-[var(--acc)] hover:underline cursor-pointer">
                      + Zaznacz wszystkie widoczne ({{ filteredBaseStations.length }})
                    </button>
                    <button v-if="selectedStationsMap.size > 0" type="button" @click="selectedStationsMap = new Map()" class="font-bold text-rose-500 hover:underline cursor-pointer">
                      Wyczyść wybór
                    </button>
                  </div>
                </div>

                <div class="flex-1 rounded-2xl border overflow-y-auto max-h-[370px] divide-y" :class="isDark ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'">
                  <label
                    v-for="st in filteredBaseStations.slice(0, 300)"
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

              <!-- Zakładka B: Wklejanie listy kodów QP lub adresów (np. 100 wierszy z Excela) -->
              <div v-else class="flex-1 flex flex-col gap-3">
                <p class="text-xs text-slate-400 font-medium">
                  Wklej numery stacji <strong>QP</strong> (po jednym w linii lub po przecinku) albo wiersze w formacie <code class="font-mono">QP-14991; Wrocław, ul. Legnicka 58</code> — system automatycznie sparuje je z bazą stacji.
                </p>
                <textarea
                  v-model="pasteRawText"
                  rows="10"
                  placeholder="QP-10288&#10;QP-14991&#10;QP-20536; Warszawa, ul. Żelazna 51"
                  class="w-full flex-1 p-3.5 rounded-2xl border font-mono text-xs focus:outline-none focus:border-[var(--acc)]"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                ></textarea>
                <button
                  type="button"
                  @click="parseAndAddPastedStations"
                  class="self-start px-4 py-2 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer hover:brightness-95"
                >
                  + Rozpoznaj i dodaj do listy stacji
                </button>
              </div>
            </div>

          </div>

          <!-- Dolny pasek zapisu kreatora -->
          <div class="px-6 py-4 border-t flex items-center justify-between gap-3 shrink-0" :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'">
            <span class="text-xs font-bold text-slate-400">
              {{ creatorModal.editId ? `Dopiszesz nowe stacje: ${selectedStationsMap.size}` : `Zostanie utworzony Grubasek + ${selectedStationsMap.size} pod-zleceń` }}
            </span>
            <div class="flex items-center gap-2.5">
              <button type="button" @click="creatorModal.show = false" class="px-4 py-2.5 rounded-xl border text-xs font-bold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-600'">
                Anuluj
              </button>
              <button
                type="button"
                :disabled="!creatorModal.editId && selectedStationsMap.size === 0"
                @click="submitCreatorModal"
                class="px-6 py-2.5 rounded-xl bg-[var(--acc)] hover:brightness-95 disabled:opacity-45 text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-md"
              >
                {{ creatorModal.editId ? 'Zapisz zmiany w Akcji GT' : `Utwórz Akcję GT (${selectedStationsMap.size} stacji)` }}
              </button>
            </div>
          </div>

        </div>
      </div>
    </Teleport>

  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useGroupTicketsStore, isGroupActionClosed, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useModalIntelligence, normalizeShortQp } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'

const emit = defineEmits([
  'copy',
  'notify',
  'open-diagnose',
  'open-report',
  'open-schedule',
  'open-attachments',
  'open-station',
  'request-delete-gt'
])

const gtStore = useGroupTicketsStore()
const stationsStore = useStationsStore()
const { isDark, canDeleteRecords, isElevated, accentCssVars } = useModalIntelligence()

const canManageCampaigns = computed(() => Boolean(isElevated.value || canDeleteRecords.value))

const mainSearch = ref('')
const scopeMode = ref('ACTIVE')
const expandedGroupIds = ref([])
const innerFiltersByGroup = reactive({})
const selectedIdsByGroup = reactive({})
const generatingSummaryId = ref('')

const bulkDraft = reactive({
  status: '',
  tech: '__KEEP__',
  note: '',
  flagAttention: false
})

const getInnerFilter = (gtId) => {
  if (!innerFiltersByGroup[gtId]) {
    innerFiltersByGroup[gtId] = { q: '', status: 'ALL', tech: 'ALL' }
  }
  return innerFiltersByGroup[gtId]
}

const getSelectedIdsInGroup = (gtId) => selectedIdsByGroup[gtId] || []

const clearSelectionInGroup = (gtId) => {
  selectedIdsByGroup[gtId] = []
}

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

// Baza stacji i techników
const normalizedBaseStations = computed(() => {
  const pool = gtStore.stations?.length ? gtStore.stations : (stationsStore.stations || [])
  const map = new Map()
  pool.forEach((s) => {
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

const availableTechNames = computed(() => {
  const set = new Set()
  ;(gtStore.techs || []).forEach(t => {
    const nm = formatAccountName(t?.name || t)
    if (nm) set.add(nm)
  })
  normalizedBaseStations.value.forEach(s => {
    if (s.technician_id) s.technician_id.split(',').forEach(x => { if (x.trim()) set.add(x.trim()) })
  })
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pl'))
})

const getTechColor = (name) => {
  const hit = (gtStore.techs || []).find(t => formatAccountName(t?.name || '').toLowerCase() === String(name || '').toLowerCase())
  return hit?.zone_color || hit?.color || '#58b347'
}

const summaryCards = computed(() => {
  const active = gtStore.activeCampaigns
  let totalSt = 0
  let doneSt = 0
  let attnSt = 0
  let pdfSt = 0

  active.forEach((g) => {
    ;(g.items || []).forEach((it) => {
      totalSt++
      if (isMaluchDone(it)) doneSt++
      if (String(it.attention_status || '').toUpperCase() === 'ACTIVE') attnSt++
      if (it.report_url) pdfSt++
    })
  })
  const pct = totalSt > 0 ? Math.round((doneSt / totalSt) * 100) : 0

  return [
    { label: 'Aktywne akcje GT', value: `${active.length}`, sub: 'Kampanie w toku', colorClass: 'text-[var(--acc)]' },
    { label: 'Stacje w kampaniach', value: `${totalSt}`, sub: `Pozostało: ${totalSt - doneSt}`, colorClass: '' },
    { label: 'Postęp wykonania', value: `${doneSt} (${pct}%)`, sub: 'Zrealizowane stacje', colorClass: 'text-emerald-500' },
    { label: 'Stacje z uwagami', value: `${attnSt}`, sub: 'Wymagają decyzji', colorClass: attnSt > 0 ? 'text-rose-500' : '' },
    { label: 'Zebrane raporty PDF', value: `${pdfSt}`, sub: 'W teczkach GT', colorClass: 'text-sky-500' }
  ]
})

const filteredGroups = computed(() => {
  const q = mainSearch.value.trim().toLowerCase()
  return gtStore.groups.filter((g) => {
    const closed = isGroupActionClosed(g)
    if (scopeMode.value === 'ACTIVE' && closed) return false
    if (scopeMode.value === 'ARCHIVED' && !closed) return false
    if (!q) return true

    const headerHay = `${g.gt_number} ${g.title} ${g.client_name} ${g.action_type} ${(g.techs || []).join(' ')}`.toLowerCase()
    if (headerHay.includes(q)) return true
    return (g.items || []).some(it =>
      `${it.item_code} ${it.station_qp} ${it.city} ${it.street} ${it.technician_id} ${it.notes}`.toLowerCase().includes(q)
    )
  })
})

const getGroupStats = (grp) => {
  const items = grp.items || []
  const total = items.length
  const done = items.filter(isMaluchDone).length
  const attn = items.filter(it => String(it.attention_status || '').toUpperCase() === 'ACTIVE').length
  const pdfs = items.filter(it => Boolean(it.report_url)).length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return { total, done, attn, pdfs, pct }
}

const getGroupParticipatingTechs = (grp) => {
  const set = new Set((grp.techs || []).map(x => formatAccountName(x)).filter(Boolean))
  ;(grp.items || []).forEach(it => {
    if (it.technician_id) set.add(formatAccountName(it.technician_id))
  })
  return Array.from(set)
}

const getFilteredItemsForGroup = (grp) => {
  const flt = getInnerFilter(grp.id)
  const q = flt.q.trim().toLowerCase()

  return (grp.items || []).filter((it) => {
    if (flt.tech === '__NONE__' && it.technician_id) return false
    if (flt.tech !== 'ALL' && flt.tech !== '__NONE__' && formatAccountName(it.technician_id) !== flt.tech) return false

    const done = isMaluchDone(it)
    if (flt.status === 'TODO' && done) return false
    if (flt.status === 'DONE' && !done) return false
    if (flt.status === 'PARTS' && !String(it.ticket_status || '').toLowerCase().includes('części')) return false
    if (flt.status === 'ATTN' && String(it.attention_status || '').toUpperCase() !== 'ACTIVE') return false
    if (flt.status === 'NO_PDF' && (!done || Boolean(it.report_url))) return false

    if (q) {
      const hay = `${it.item_code} ${it.station_qp} ${it.city} ${it.street} ${it.model} ${it.notes} ${it.raw_diagnoza}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

const toggleSelectAllVisibleInGroup = (grp) => {
  const visibleIds = getFilteredItemsForGroup(grp).map(x => x.id)
  const cur = new Set(getSelectedIdsInGroup(grp.id))
  const allSelected = visibleIds.length > 0 && visibleIds.every(id => cur.has(id))
  selectedIdsByGroup[grp.id] = allSelected ? [] : visibleIds
}

const applyBulkAction = async (grp) => {
  const ids = getSelectedIdsInGroup(grp.id)
  if (ids.length === 0) return

  await gtStore.bulkUpdateMaluchy({
    gt_id: grp.id,
    item_ids: ids,
    ticket_status: bulkDraft.status || undefined,
    technician_id: bulkDraft.tech,
    note_text: bulkDraft.note.trim() || undefined,
    note_mode: 'APPEND',
    attention_status: bulkDraft.flagAttention ? 'ACTIVE' : '__KEEP__',
    attention_note: bulkDraft.flagAttention ? (bulkDraft.note.trim() || 'Wymaga weryfikacji') : undefined
  })

  bulkDraft.status = ''
  bulkDraft.tech = '__KEEP__'
  bulkDraft.note = ''
  bulkDraft.flagAttention = false
  clearSelectionInGroup(grp.id)
  emit('notify', `Zaktualizowano masowo ${ids.length} stacji!`)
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

// --- LOGIKA KREATORA / EDYTORA AKCJI GT ---
const creatorModal = reactive({ show: false, editId: '', gtNumber: '' })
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

const uniqueClientNames = computed(() => {
  const s = new Set()
  normalizedBaseStations.value.forEach(x => { if (x.client) s.add(x.client) })
  ;(gtStore.clients || []).forEach(c => { if (c?.name) s.add(c.name) })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const uniqueStationModels = computed(() => {
  const s = new Set()
  normalizedBaseStations.value.forEach((x) => {
    if (stFilter.client !== 'ALL' && x.client !== stFilter.client) return
    if (x.model && x.model !== '-') s.add(x.model)
  })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const filteredBaseStations = computed(() => {
  const q = stFilter.q.trim().toLowerCase()
  return normalizedBaseStations.value.filter((x) => {
    if (stFilter.client !== 'ALL' && x.client !== stFilter.client) return false
    if (stFilter.model !== 'ALL' && x.model !== stFilter.model) return false
    if (q && !`${x.qp} ${x.city} ${x.street} ${x.model} ${x.client}`.toLowerCase().includes(q)) return false
    return true
  })
})

const recalcEndDateFromMonths = () => {
  form.end_date = calcEndIso(form.start_date, form.planned_months)
}

const setPlannedMonths = (m) => {
  form.planned_months = m
  recalcEndDateFromMonths()
}

const onCreatorClientChange = () => {
  if (form.client_name && uniqueClientNames.value.includes(form.client_name)) {
    stFilter.client = form.client_name
  }
}

const toggleFormTech = (tName) => {
  const idx = form.techs.indexOf(tName)
  if (idx > -1) form.techs.splice(idx, 1)
  else form.techs.push(tName)
}

const togglePickStation = (st) => {
  const next = new Map(selectedStationsMap.value)
  if (next.has(st.qp)) next.delete(st.qp)
  else next.set(st.qp, st)
  selectedStationsMap.value = next
}

const selectAllFilteredBaseStations = () => {
  const next = new Map(selectedStationsMap.value)
  filteredBaseStations.value.forEach(st => next.set(st.qp, st))
  selectedStationsMap.value = next
}

const autoPickTechsFromSelectedStations = () => {
  const nextSet = new Set(form.techs)
  selectedStationsMap.value.forEach((st) => {
    if (st.technician_id) {
      st.technician_id.split(',').map(x => x.trim()).filter(Boolean).forEach(nm => nextSet.add(nm))
    }
  })
  form.techs = Array.from(nextSet)
}

const parseAndAddPastedStations = () => {
  const lines = pasteRawText.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
  if (!lines.length) return
  const byQp = new Map(normalizedBaseStations.value.map(s => [s.qp.toUpperCase(), s]))
  const next = new Map(selectedStationsMap.value)
  let added = 0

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
    added++
  })

  selectedStationsMap.value = next
  pasteRawText.value = ''
  pickerTab.value = 'BASE'
  emit('notify', `Rozpoznano i dodano stacji: ${added}`)
}

const openCreatorModal = (existingGrp = null) => {
  selectedStationsMap.value = new Map()
  pasteRawText.value = ''
  pickerTab.value = 'BASE'

  if (existingGrp) {
    creatorModal.editId = existingGrp.id
    creatorModal.gtNumber = existingGrp.gt_number
    form.client_name = existingGrp.client_name || ''
    form.action_type = existingGrp.action_type || 'PRZEGLĄD'
    form.title = existingGrp.title || ''
    form.planned_months = Number(existingGrp.planned_months) || 3
    form.start_date = existingGrp.start_date || todayIso()
    form.end_date = existingGrp.end_date || calcEndIso(form.start_date, form.planned_months)
    form.techs = [...(existingGrp.techs || [])]
    form.description = existingGrp.description || ''
    stFilter.client = existingGrp.client_name && uniqueClientNames.value.includes(existingGrp.client_name) ? existingGrp.client_name : 'ALL'
  } else {
    creatorModal.editId = ''
    creatorModal.gtNumber = ''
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
  creatorModal.show = true
}

const submitCreatorModal = async () => {
  const pickedList = Array.from(selectedStationsMap.value.values()).map(st => ({
    ...st,
    technician_id: form.autoAssignRegionalTech ? (st.technician_id || '').split(',')[0].trim() : ''
  }))

  if (creatorModal.editId) {
    await gtStore.updateGroupHeader({
      id: creatorModal.editId,
      client_name: form.client_name || 'EKOEN',
      action_type: form.action_type,
      title: form.title || `Akcja serwisowa ${creatorModal.gtNumber}`,
      planned_months: form.planned_months,
      start_date: form.start_date,
      end_date: form.end_date,
      techs: form.techs,
      description: form.description,
      extra_stations: pickedList
    })
    creatorModal.show = false
    emit('notify', `Zaktualizowano akcję ${creatorModal.gtNumber}!`)
    return
  }

  if (pickedList.length === 0) return
  if (form.techs.length === 0 && form.autoAssignRegionalTech) {
    autoPickTechsFromSelectedStations()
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

  creatorModal.show = false
  if (res?.group?.id) {
    expandedGroupIds.value = [res.group.id, ...expandedGroupIds.value]
    emit('notify', `Utworzono ${res.group.gt_number} (${pickedList.length} stacji)!`)
  }
}

watch(() => gtStore.pendingFocusGtId, (focusId) => {
  if (focusId) {
    if (!expandedGroupIds.value.includes(focusId)) {
      expandedGroupIds.value.push(focusId)
    }
    gtStore.pendingFocusGtId = ''
  }
}, { immediate: true })

onMounted(() => {
  gtStore.fetchGroupTickets(gtStore.groups.length > 0)
  if (!stationsStore.stations?.length) stationsStore.fetchStationsData?.(true)
})
</script>