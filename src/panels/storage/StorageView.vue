<template>
  <div
    :style="accentCssVars"
    class="flex flex-col h-full relative z-10 overflow-y-auto overflow-x-hidden custom-scrollbar transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllDropdowns"
    @scroll="handleStorageScroll"
  >

    <!-- ========================================================================= -->
    <!-- WIDOK V1 + ZAWSZE NA URZĄDZENIACH MOBILNYCH (< 1024px)                    -->
    <!-- ========================================================================= -->
    <template v-if="isMobileScreen || settingsStore.warehouseViewMode === 'v1' || !settingsStore.warehouseViewMode">

      <!-- 1A. MOBILNY NAGŁÓWEK MAGAZYNU (< 1024px — SZUKAJKA + PIGUŁKI KPI U GÓRY) -->
      <div
        class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 shrink-0 transition-colors"
        :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
      >
        <!-- Wiersz 1: Tytuł + Licznik + Przełącznik 3 modułów + Dodaj część -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
              Magazyn
            </h1>
            <span
              class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
            >
              {{ visibleCount }}/{{ store.activeModule === 'logs' ? store.logs.length : store.parts.length }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <div
              class="flex p-0.5 rounded-xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
            >
              <button
                v-for="mv in [
                  { value: 'zg_central', label: 'Centralny' },
                  { value: 'mobile', label: 'W Terenie' },
                  { value: 'logs', label: 'Historia' }
                ]"
                :key="mv.value"
                type="button"
                @click="switchModule(mv.value)"
                class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="store.activeModule === mv.value
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                {{ mv.label }}
              </button>
            </div>

            <button
              v-if="canManage && store.activeModule !== 'logs'"
              type="button"
              @click.stop="openAddPartModal(null)"
              class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl border text-[11px] font-black uppercase flex items-center justify-center gap-1 active:scale-95 transition-all cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
              title="Dodaj nową część lub pojazd"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span class="hidden sm:inline">Nowa</span>
            </button>
          </div>
        </div>

        <!-- Wiersz 2: Szukajka + Szybki przycisk Ruch/Zużycie + Rozwiń/Zwiń -->
        <div class="flex items-center gap-1.5">
          <div
            class="relative flex-1 min-w-0 flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
          >
            <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              v-model="mobileSearchText"
              type="search"
              inputmode="search"
              :placeholder="store.activeModule === 'logs' ? 'Szukaj operacji, SKU, zlecenia...' : 'Szukaj części, SKU, kategorii...'"
              class="w-full h-full pl-2.5 pr-8 bg-transparent border-none text-xs font-bold focus:outline-none"
              :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
            />
            <button
              v-if="mobileSearchText"
              type="button"
              @click="mobileSearchText = ''"
              class="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
            >✕</button>
          </div>

          <button
            type="button"
            @click="openMovementModal('', isTechnician ? 'ZUŻYCIE' : 'PRZESUNIĘCIE', '', '')"
            class="h-10 px-3 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 shrink-0 shadow-sm active:scale-95 transition-transform cursor-pointer"
          >
            <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M17 3v18"/><path d="m21 7-4-4-4 4"/><path d="M7 21V3"/><path d="m3 17 4 4 4-4"/></svg>
            <span>{{ isTechnician ? 'Zużycie' : 'Ruch' }}</span>
          </button>

          <button
            v-if="store.activeModule !== 'logs' && groupedParts.length > 0"
            type="button"
            @click="toggleExpandAllStorageGroups"
            class="h-10 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
          >
            {{ areAllStorageGroupsExpanded ? 'Zwiń ▲' : 'Rozwiń ▼' }}
          </button>
        </div>

        <!-- Wiersz 3: Przewijalne pigułki filtrów KPI u góry -->
        <div class="flex items-center gap-1.5 overflow-x-auto storage-no-scrollbar pb-0.5 -mx-1 px-1">
          <!-- Szybki skrót "Moje auto" dla zalogowanego serwisanta -->
          <button
            v-if="myStorageTechObj"
            type="button"
            @click="focusMyVanInventory"
            class="h-8 px-3 rounded-xl border text-[11px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="isMyVanFocused
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
          >
            <span>★ Moje auto</span>
            <span class="text-[10px] font-mono opacity-85">{{ myStorageTechQty }}</span>
          </button>

          <button
            v-for="pill in mobileStoragePills"
            :key="pill.id"
            type="button"
            @click="setActiveTab(pill.id)"
            class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="(store.activeTabs || ['ALL']).includes(pill.id)
              ? (pill.filter === 'LOW_STOCK'
                ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                : 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs')
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
          >
            <span
              v-if="pill.filter === 'LOW_STOCK' && (tabCounts[pill.id] || 0) > 0 && !(store.activeTabs || []).includes(pill.id)"
              class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0"
            ></span>
            <span>{{ pill.mobileLabel }}</span>
            <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
          </button>

          <!-- Szybka zmiana limitu niskiego stanu (gdy filtr Niski Stan jest aktywny) -->
          <div
            v-if="store.activeModule !== 'logs' && (store.activeTabs || []).includes('LOW_STOCK')"
            class="h-8 px-1.5 rounded-xl border flex items-center gap-1 shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
          >
            <button type="button" @click="adjustLowStockThreshold(-1)" class="w-6 h-6 rounded-lg font-black text-xs hover:text-rose-500 cursor-pointer">−</button>
            <span class="text-[10px] font-mono font-black px-1">≤{{ store.lowStockThreshold }}</span>
            <button type="button" @click="adjustLowStockThreshold(1)" class="w-6 h-6 rounded-lg font-black text-xs hover:text-[var(--acc)] cursor-pointer">+</button>
          </div>
        </div>
      </div>

      <!-- 1B. WIDOK DESKTOPOWY NAGŁÓWKA (>= 1024px — BEZ ZMIAN) -->
      <div class="hidden lg:block shrink-0">
        <UniversalKpi
          title="Magazyn i Flota"
          subtitle="Logistyka zasobów centralnych, mobilnych i zużyć."
          :views="[
            { label: 'Magazyn Centralny', value: 'zg_central' },
            { label: 'W Terenie', value: 'mobile' },
            { label: 'Historia Operacji', value: 'logs' }
          ]"
          :activeView="store.activeModule"
          :activeTabs="store.activeTabs"
          :tabs="visibleKpiTabs"
          :tabCounts="tabCounts"
          @switch-view="switchModule"
          @select-tab="setActiveTab"
          @edit-tab="editTab"
          @delete-tab="confirmDeleteTab"
          @open-modal="openNewTabModal"
          @reorder-tabs="handleReorderTabs"
          @save-settings="saveUserConfig"
        >
          <template #custom-tab-content="{ tab }">
            <div v-if="tab.id === 'LOW_STOCK'" class="overflow-hidden pr-2 flex-1 flex flex-col justify-center pointer-events-auto">
              <div class="flex items-center gap-1 mb-1 w-full overflow-hidden">
                <p class="text-[10px] font-black uppercase tracking-widest pointer-events-none truncate shrink-0" :class="tabCounts[tab.id] > 0 ? 'text-red-400' : 'text-slate-400'">Niski Stan (≤</p>
                <input type="number" min="0" max="99" v-model.number="store.lowStockThreshold" @click.stop @change="saveUserConfig" class="w-6 text-center font-black text-xs text-red-500 bg-transparent border-b border-red-300 hover:border-red-500 py-0 focus:outline-none shadow-none shrink-0 appearance-none m-0 transition-colors" title="Zmień limit" />
                <p class="text-[10px] font-black uppercase tracking-widest pointer-events-none shrink-0" :class="tabCounts[tab.id] > 0 ? 'text-red-400' : 'text-slate-400'">)</p>
              </div>
              <p class="text-3xl font-black pointer-events-none" :class="tabCounts[tab.id] > 0 ? 'text-red-500 animate-pulse' : (isDark ? 'text-slate-100' : 'text-slate-800')">{{ tabCounts[tab.id] }}</p>
            </div>
          </template>
        </UniversalKpi>

        <UniversalSearch
          :queries="store.searchQueriesMain"
          placeholder="Szukaj części po nazwie, kodzie SKU, techniku lub zleceniu..."
          @add-row="store.searchQueriesMain.push({ id: 'sq_' + Date.now(), logic: 'AND', text: '' })"
          @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
        >
          <template #actions>
            <div
              class="border rounded-xl px-3.5 sm:px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
            >
              <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              <span class="hidden sm:inline">WIDOCZNYCH:</span>
              <span class="text-[var(--acc)] font-black text-sm sm:ml-1">{{ visibleCount }} / {{ store.activeModule === 'logs' ? store.logs.length : store.parts.length }}</span>
            </div>

            <button
              v-if="store.activeModule !== 'logs' && canManage"
              @click.stop="openAddPartModal(null)"
              class="bg-[var(--acc)] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
              :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Nowa Część</span>
            </button>
          </template>
        </UniversalSearch>
      </div>

      <!-- DOLNA SEKCJA (RESPONSYWNA: KOLUMNA NA MOBILE/TABLET, WIERSZ NA DESKTOPIE) -->
      <div class="px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-10 w-full flex flex-col lg:flex-row items-stretch gap-4 lg:gap-6 relative">

        <!-- SZKIELET ŁADOWANIA -->
        <div v-if="store.isLoading && store.parts.length === 0 && store.logs.length === 0" class="w-full flex flex-col lg:flex-row gap-6">
          <div class="flex-1 flex flex-col gap-3">
            <div
              v-for="n in 5"
              :key="n"
              class="w-full border rounded-2xl p-4 shadow-sm animate-pulse flex flex-col gap-4"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
            >
              <div class="h-10 rounded-xl w-full" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'"></div>
            </div>
          </div>
          <div
            class="hidden lg:block w-[360px] xl:w-[420px] shrink-0 border rounded-2xl p-4 shadow-sm animate-pulse"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          ></div>
        </div>

        <!-- WŁAŚCIWY INTERFEJS PO ZAŁADOWANIU DANYCH -->
        <template v-else>
          <!-- LEWA KOLUMNA (AKORDEONY CENTRALNE / MOBILNE) -->
          <StorageList
            v-if="store.activeModule !== 'logs'"
            class="flex-1 min-w-0"
            :groupedParts="groupedParts"
            :filteredLogs="filteredLogs"
            @toggle-category="toggleCategory"
            @lock-part="lockPart"
            @hover-part="hoverPart"
            @open-movement="openMovementModal"
            @copy-sku="handleCopySku"
          />

          <!-- WIDOK: HISTORIA ZMIAN (KARTY MOBILNE <768px + TABELA Z ZEBRĄ >=768px) -->
          <div
            v-if="store.activeModule === 'logs'"
            class="storage-card w-full border rounded-2xl shadow-sm flex flex-col h-max overflow-hidden flex-1"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
          >
            <div
              class="p-4 sm:p-5 border-b flex flex-wrap justify-between items-center gap-2 shrink-0 sticky top-0 z-20"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
            >
              <h2 class="font-bold text-xs sm:text-sm uppercase tracking-widest" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                Rejestr Operacji Magazynowych
              </h2>
              <span class="text-[11px] font-black font-mono text-slate-400">
                Wyświetlono: {{ paginatedLogs.length }} / {{ filteredLogs.length }}
              </span>
            </div>

            <!-- Logi na telefonie (< md) -->
            <div class="md:hidden divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-300/70'">
              <div v-if="filteredLogs.length === 0" class="p-8 text-center text-xs font-bold text-slate-400">
                Brak operacji spełniających kryteria wyszukiwania.
              </div>
              <div
                v-for="(log, lIdx) in paginatedLogs"
                :key="'mlog_' + (log.id || lIdx)"
                class="p-3.5 space-y-1.5"
                :class="isDark ? (lIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (lIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[9px] font-black px-2 py-0.5 rounded-md border uppercase tracking-widest" :class="getOpBadgeClass(log.operation_type)">
                    {{ normalizeOpType(log.operation_type) }}
                  </span>
                  <span class="text-[10px] font-mono font-bold text-slate-400">
                    {{ formatLogDate(log.date || log.created_at || log.timestamp) }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <div class="text-xs font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ getPartName(log.part_sku || log.sku || log.part_id) }}
                    </div>
                    <div class="text-[10px] font-mono text-slate-400">{{ log.part_sku || log.sku || log.part_id || '-' }}</div>
                  </div>
                  <div class="font-mono font-black text-sm shrink-0">
                    {{ log.quantity }} <span class="text-[9px] uppercase text-slate-400">{{ getPartUnit(log.part_sku || log.sku || log.part_id) }}</span>
                  </div>
                </div>
                <div class="text-[11px] font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  {{ formatLogRoute(log) }}
                </div>
                <div v-if="log.ticket_id || log.ticket_code || log.notes" class="flex items-center gap-2 flex-wrap pt-0.5 text-[10px]">
                  <span v-if="log.ticket_id || log.ticket_code" class="font-mono font-bold px-2 py-0.5 rounded border border-amber-400/40 bg-amber-500/10 text-amber-500">
                    {{ log.ticket_id || log.ticket_code }}
                  </span>
                  <span class="text-slate-400">{{ log.notes }}</span>
                </div>
              </div>
            </div>

            <!-- Logi na desktopie (>= md) ze wzmocnioną zebrą -->
            <div class="hidden md:block flex-1 overflow-x-auto custom-scrollbar">
              <table class="w-full text-left text-sm min-w-[820px]">
                <thead
                  class="border-b text-[10px] font-bold uppercase tracking-widest sticky top-0 z-10"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
                >
                  <tr>
                    <th class="px-6 py-4 w-1/6">Data operacji</th>
                    <th class="px-6 py-4 w-1/6">Typ</th>
                    <th class="px-6 py-4 w-1/3">Asortyment (SKU)</th>
                    <th class="px-6 py-4 w-1/12 text-center">Ilość</th>
                    <th class="px-6 py-4 w-1/6">Lokalizacja / Technik</th>
                    <th class="px-6 py-4 w-1/4">Szczegóły / Zlecenie</th>
                  </tr>
                </thead>
                <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                  <tr
                    v-for="(log, lIdx) in paginatedLogs"
                    :key="log.id || lIdx"
                    class="transition-colors hover:bg-[var(--acc-soft)]"
                    :class="isDark ? (lIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (lIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                  >
                    <td class="px-6 py-3.5 text-[11px] font-bold text-slate-400 font-mono whitespace-nowrap uppercase tracking-wider">
                      {{ formatLogDate(log.date || log.created_at || log.timestamp) }}
                    </td>
                    <td class="px-6 py-3.5 whitespace-nowrap">
                      <span class="text-[9px] font-bold px-2.5 py-1 rounded-md border uppercase tracking-widest" :class="getOpBadgeClass(log.operation_type)">
                        {{ normalizeOpType(log.operation_type) }}
                      </span>
                    </td>
                    <td class="px-6 py-3.5">
                      <div class="font-bold text-sm leading-tight" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        {{ getPartName(log.part_sku || log.sku || log.part_id) }}
                      </div>
                      <div class="text-[10px] font-bold text-slate-400 font-mono mt-1 uppercase tracking-wider">
                        {{ log.part_sku || log.sku || log.part_id || '-' }}
                      </div>
                    </td>
                    <td class="px-6 py-3.5 font-bold text-center text-sm tabular-nums" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ log.quantity }} <span class="font-bold text-[9px] text-slate-400 uppercase">{{ getPartUnit(log.part_sku || log.sku || log.part_id) }}</span>
                    </td>
                    <td class="px-6 py-3.5 text-xs font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                      {{ formatLogRoute(log) }}
                    </td>
                    <td class="px-6 py-3.5 text-xs">
                      <div v-if="log.ticket_id || log.ticket_code" class="text-[10px] font-bold font-mono text-amber-500 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded w-max mb-1">
                        {{ log.ticket_id || log.ticket_code }}
                      </div>
                      <div class="text-slate-400 font-medium leading-relaxed max-w-xs">{{ log.notes || '' }}</div>
                    </td>
                  </tr>
                  <tr v-if="filteredLogs.length === 0">
                    <td colspan="6" class="text-center p-12 text-slate-400 font-bold">Brak operacji spełniających kryteria wyszukiwania.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <!-- PRAWY PANEL SZCZEGÓŁÓW (STICKY NA DESKTOPIE + BOTTOM SHEET NA MOBILE PO KLIKNIĘCIU CZĘŚCI) -->
          <div
            v-show="store.activeModule !== 'logs'"
            :class="[
              activePartDetails && store.lockedPartId
                ? 'fixed inset-0 z-[11500] bg-slate-950/70 backdrop-blur-xs p-0 sm:p-4 flex items-end sm:items-center justify-center lg:static lg:z-auto lg:bg-transparent lg:backdrop-blur-none lg:p-0 lg:block'
                : 'hidden lg:block',
              'lg:w-[350px] xl:w-[410px] shrink-0 relative'
            ]"
            @click.self="store.lockedPartId = null"
          >
            <div
              class="storage-card w-full max-w-lg lg:max-w-none max-h-[88dvh] lg:max-h-none lg:sticky lg:top-6 flex flex-col border rounded-t-3xl sm:rounded-2xl shadow-2xl lg:shadow-sm overflow-hidden transition-colors lg:h-[calc(100vh-120px)]"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
            >
              <template v-if="!activePartDetails">
                <div class="flex flex-col items-center justify-center h-full p-8 text-center text-slate-400" :class="isDark ? 'bg-[#0b1120]/40' : 'bg-slate-50/50'">
                  <div
                    class="w-16 h-16 border border-[var(--acc-border)] rounded-2xl shadow-sm flex items-center justify-center text-[var(--acc)] mb-4"
                    :class="isDark ? 'bg-slate-900' : 'bg-white'"
                  >
                    <svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><circle cx="12" cy="8" r="1.25" fill="currentColor" stroke="none"/></svg>
                  </div>
                  <p class="text-sm font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-600'">Szczegóły elementu</p>
                  <p class="mt-2 text-xs font-medium max-w-[210px] leading-relaxed">
                    Najedź kursorem na część na liście, aby zobaczyć stany na oddziałach i w autach. Kliknij wiersz, aby go zablokować.
                  </p>
                </div>
              </template>

              <template v-else>
                <div class="flex flex-col h-full relative">
                  <div
                    class="p-6 sm:p-7 border-b shrink-0 flex flex-col justify-center items-center text-center"
                    :class="isDark ? 'border-slate-800 bg-[#0b1120]/55' : 'border-slate-100 bg-slate-50/50'"
                  >
                    <div class="absolute top-3.5 right-3.5 flex items-center gap-1.5">
                      <button
                        v-if="canManage"
                        @click="openAddPartModal(activePartDetails)"
                        class="hover:text-[var(--acc)] border p-2 rounded-xl shadow-2xs transition-colors cursor-pointer"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
                        title="Edytuj Część"
                      >
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                      </button>
                      <button
                        v-if="store.lockedPartId"
                        @click="store.lockedPartId = null"
                        class="lg:hidden border p-2 rounded-xl text-xs font-black cursor-pointer hover:text-red-500"
                        :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'"
                        title="Zamknij podgląd"
                      >✕</button>
                    </div>

                    <div
                      class="w-12 h-12 rounded-xl border border-[var(--acc-border)] shadow-sm flex items-center justify-center text-[var(--acc)] mb-3"
                      :class="isDark ? 'bg-slate-900' : 'bg-white'"
                    >
                      <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                    </div>

                    <div class="text-[9px] font-extrabold text-[var(--acc)] uppercase tracking-widest mb-1.5">{{ activePartDetails.category || 'Inne' }}</div>
                    <h2 class="text-[14px] sm:text-[15px] font-black leading-snug px-4" :class="isDark ? 'text-slate-100' : 'text-slate-900'">
                      {{ activePartDetails.name }}
                    </h2>
                    <div
                      @click="handleCopySku(activePartDetails.id_sku || activePartDetails.sku)"
                      class="text-[10px] font-bold font-mono border px-4 py-1.5 rounded-full uppercase tracking-wider mt-3 shadow-2xs cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                    >
                      {{ activePartDetails.id_sku || activePartDetails.sku }}
                    </div>
                  </div>

                  <div
                    class="p-3.5 sm:p-5 border-b shrink-0 grid grid-cols-3 gap-2 text-center"
                    :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
                  >
                    <div class="border rounded-xl p-2" :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-200 bg-slate-50'">
                      <p class="text-[8.5px] font-extrabold text-slate-400 uppercase tracking-widest mb-0.5">Centrala ZG</p>
                      <p class="text-base sm:text-lg font-mono font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ parseInt(activePartDetails.zg_stock, 10) || 0 }}</p>
                    </div>
                    <div class="border rounded-xl p-2" :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-200 bg-slate-50'">
                      <p class="text-[8.5px] font-extrabold text-slate-400 uppercase tracking-widest mb-0.5">Filia WAW</p>
                      <p class="text-base sm:text-lg font-mono font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ parseInt(activePartDetails.warsaw_stock, 10) || 0 }}</p>
                    </div>
                    <div class="border rounded-xl p-2" :class="isDark ? 'border-red-500/30 bg-red-500/10' : 'border-red-200 bg-red-50'">
                      <p class="text-[8.5px] font-extrabold text-red-400 uppercase tracking-widest mb-0.5">Zużyte</p>
                      <p class="text-base sm:text-lg font-mono font-black text-red-500">{{ parseInt(activePartDetails.used_stock, 10) > 0 ? parseInt(activePartDetails.used_stock, 10) : '-' }}</p>
                    </div>
                  </div>

                  <div class="flex-1 overflow-y-auto custom-scrollbar" :class="isDark ? 'bg-[#0b1120]/40' : 'bg-slate-50/50'">
                    <div
                      class="px-5 py-3 text-[10px] font-extrabold text-slate-400 uppercase border-b tracking-widest sticky top-0 z-10"
                      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-100 border-slate-200'"
                    >
                      Zapas w autach ({{ totalMobileStock }} szt.):
                    </div>
                    <div class="flex flex-col divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                      <div v-if="mobileBreakdown.length === 0" class="p-8 text-center text-xs font-bold text-slate-400">
                        Brak wyposażenia u techników.
                      </div>
                      <div
                        v-else
                        v-for="(mob, mIdx) in mobileBreakdown"
                        :key="mob.techId"
                        class="flex items-start justify-between px-5 py-3.5 transition-colors hover:bg-[var(--acc-soft)]"
                        :class="isDark ? (mIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (mIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                      >
                        <div class="flex items-center gap-3">
                          <div class="w-9 h-9 rounded-[11px] text-white font-black text-xs flex items-center justify-center shadow-sm shrink-0" :style="{ backgroundColor: mob.color }">
                            {{ getInitials(mob.techName) }}
                          </div>
                          <div class="flex flex-col text-[11px] font-black uppercase tracking-widest leading-tight" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                            <span>{{ mob.firstName }}</span>
                            <span>{{ mob.lastName }}</span>
                          </div>
                        </div>
                        <div class="flex flex-col items-end gap-1.5">
                          <div
                            class="text-[12px] font-black border px-3 py-0.5 rounded-xl shadow-2xs"
                            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                          >
                            {{ mob.qty }} <span class="text-[9px] uppercase text-slate-400 font-bold">{{ activePartDetails.unit || 'szt.' }}</span>
                          </div>
                          <div v-if="canManage || isMyTechRecord(mob.techId) || isMyTechRecord(mob.techName)" class="flex gap-1.5">
                            <button
                              @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'PRZESUNIĘCIE', mob.techId, 'ZG')"
                              class="text-[9px] font-extrabold border border-[var(--acc-border)] text-[var(--acc)] px-2.5 py-1 rounded-lg hover:bg-[var(--acc-soft)] uppercase tracking-widest cursor-pointer"
                              :class="isDark ? 'bg-slate-900' : 'bg-white'"
                            >
                              ZWRÓĆ
                            </button>
                            <button
                              @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'ZUŻYCIE', mob.techId, null)"
                              class="text-[9px] font-extrabold bg-[var(--acc)] text-white px-2.5 py-1 rounded-lg hover:brightness-95 uppercase tracking-widest cursor-pointer"
                            >
                              ZUŻYCIE
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Mobilny pasek szybkich operacji w stopce szuflady (< 1024px) -->
                  <div
                    class="lg:hidden p-3.5 border-t shrink-0 grid gap-2"
                    :class="[
                      isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200',
                      canManage ? 'grid-cols-3' : 'grid-cols-2'
                    ]"
                    style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
                  >
                    <button
                      type="button"
                      @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'PRZESUNIĘCIE', 'ZG', myStorageTechObj?.id || 'WA')"
                      class="h-10 rounded-xl border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
                      :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50'"
                    >
                      {{ isTechnician ? 'Na moje auto' : 'Przesuń' }}
                    </button>

                    <button
                      v-if="canManage"
                      type="button"
                      @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'DOSTAWA', '', 'ZG')"
                      class="h-10 rounded-xl border border-[var(--acc-border)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider cursor-pointer active:scale-95 transition-transform"
                      :class="isDark ? 'bg-[#0b1120]' : 'bg-slate-50'"
                    >
                      + Dostawa
                    </button>

                    <button
                      type="button"
                      @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'ZUŻYCIE', myStorageTechObj?.id || 'ZG', '')"
                      class="h-10 rounded-xl bg-[var(--acc)] text-white text-[10px] font-black uppercase tracking-wider shadow-sm cursor-pointer active:scale-95 transition-transform"
                    >
                      Zużycie
                    </button>
                  </div>
                </div>
              </template>
            </div>
          </div>
        </template>
      </div>
    </template>

    <!-- ========================================================================= -->
    <!-- WIDOK V2 (Układ Skonsolidowany — stronicowany i z żywymi filtrami 0 ms)    -->
    <!-- ========================================================================= -->
    <div v-else class="flex flex-col flex-1 w-full">
      <div class="px-3.5 sm:px-6 lg:px-8 pt-6 pb-4 shrink-0">
        <h1 class="text-lg sm:text-2xl font-black tracking-tight" :class="isDark ? 'text-slate-100' : 'text-slate-900'">
          Magazyn Części & Ewidencja (EEP / Własne)
        </h1>

        <div class="flex flex-wrap items-center gap-2 mt-4">
          <button type="button" class="px-4 py-2 text-xs font-bold rounded-xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] flex items-center gap-2 shadow-2xs">
            Stan Magazynu & Wydanie ({{ v2ConsolidatedParts.length }})
          </button>
          <button
            type="button"
            @click="openMovementModal('', 'ZUŻYCIE', '', '')"
            class="px-4 py-2 text-xs font-bold rounded-xl border transition-colors flex items-center gap-2 shadow-2xs cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-600'"
          >
            Zużycie na zleceniu (QP)
          </button>
          <button
            v-if="canManage"
            type="button"
            @click="openAddPartModal(null)"
            class="px-4 py-2 text-xs font-bold rounded-xl border transition-colors flex items-center gap-2 shadow-2xs cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'border-slate-700 bg-slate-900 text-slate-200' : 'border-slate-200 bg-white text-slate-600'"
          >
            + Przyjęcie / Nowa część
          </button>
        </div>
      </div>

      <div class="px-3.5 sm:px-6 lg:px-8 pb-8 flex-1 flex flex-col gap-5">
        <div
          class="storage-card border rounded-2xl shadow-sm flex flex-col overflow-hidden max-h-[62vh]"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <div
            class="px-4 sm:px-6 py-4 border-b flex flex-wrap items-center justify-between gap-3 shrink-0"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/50' : 'border-slate-100 bg-slate-50/50'"
          >
            <div>
              <h2 class="text-sm font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                Stan Magazynowy Skonsolidowany
              </h2>
              <p class="text-[10px] font-bold text-slate-400 mt-0.5">
                Wszystkie części z EEP i Magazynu Centralnego. Wartości 0 oznaczone na czerwono.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <input
                v-model="v2SearchQuery"
                type="text"
                placeholder="Szukaj kodu lub nazwy..."
                class="flex-1 sm:w-60 h-9 px-3.5 text-xs font-bold border rounded-xl focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
              />
              <select
                v-model="v2OriginFilter"
                class="h-9 px-3 text-xs font-bold border rounded-xl outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
              >
                <option value="ALL">Wszystkie źródła</option>
                <option value="EEP">Tylko EEP</option>
                <option value="WLASNE">Tylko Własne</option>
              </select>
              <select
                v-model="v2StockFilter"
                class="h-9 px-3 text-xs font-bold border rounded-xl outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
              >
                <option value="ALL">Wszystkie stany</option>
                <option value="LOW">Na wyczerpaniu</option>
                <option value="AVAILABLE">Dostępne (>0)</option>
              </select>
            </div>
          </div>

          <div
            class="flex-1 overflow-auto custom-scrollbar"
            @scroll="(e) => { if (e.target.scrollTop + e.target.clientHeight >= e.target.scrollHeight - 180 && v2ConsolidatedParts.length > v2Page * 80) v2Page++ }"
          >
            <table class="w-full text-left border-collapse min-w-[1120px]">
              <thead
                class="sticky top-0 z-10 text-[10px] font-black uppercase tracking-wider border-b"
                :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
              >
                <tr>
                  <th class="py-3 px-4 w-20 text-center">Źródło</th>
                  <th class="py-3 px-4 w-40">Indeks</th>
                  <th class="py-3 px-4">Nazwa części</th>
                  <th class="py-3 px-4 w-24 text-center">Centralny (ZG)</th>
                  <th v-for="tech in store.techs" :key="tech.id" class="py-3 px-3 w-20 text-center leading-tight">
                    {{ tech.name.split(' ')[0] }}<br>{{ tech.name.split(' ').slice(1).join(' ') }}
                  </th>
                  <th class="py-3 px-4 w-28 text-center">Suma w obiegu</th>
                  <th class="py-3 px-4 w-28 text-center">Akcja</th>
                </tr>
              </thead>
              <tbody class="text-[11px] font-bold divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr
                  v-for="(part, pIdx) in v2ConsolidatedParts.slice(0, v2Page * 80)"
                  :key="part.id || part.id_sku"
                  class="transition-colors hover:bg-[var(--acc-soft)]"
                  :class="isDark ? (pIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (pIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                >
                  <td class="py-2.5 px-4 text-center">
                    <span class="text-[9px] px-1.5 py-0.5 rounded border border-[var(--acc-border)] text-[var(--acc)] bg-[var(--acc-soft)]">
                      {{ String(part.origin || 'EEP').toUpperCase() }}
                    </span>
                  </td>
                  <td
                    @click="handleCopySku(part.id_sku || part.sku)"
                    class="py-2.5 px-4 font-mono tracking-wider cursor-pointer hover:text-[var(--acc)]"
                    :class="isDark ? 'text-slate-300' : 'text-slate-600'"
                  >
                    {{ part.id_sku || part.sku }}
                  </td>
                  <td class="py-2.5 px-4 leading-tight pr-6" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ part.name }}</td>

                  <td class="py-2.5 px-4 text-center text-sm font-black">
                    <span v-if="(parseInt(part.zg_stock, 10) || 0) === 0" class="inline-block px-2 rounded bg-red-500/15 border border-red-500/30 text-red-500 text-[11px] py-0.5">0</span>
                    <span v-else class="text-[var(--acc)]">{{ parseInt(part.zg_stock, 10) || 0 }}</span>
                  </td>

                  <td v-for="tech in store.techs" :key="tech.id" class="py-2.5 px-3 text-center">
                    <span v-if="getTechStockOnPart(part, tech.name) === 0" class="inline-block px-1.5 rounded bg-red-500/10 border border-red-500/25 text-red-500 font-black text-[10px]">0</span>
                    <span v-else class="text-[var(--acc)] font-black text-sm">{{ getTechStockOnPart(part, tech.name) }}</span>
                  </td>

                  <td class="py-2.5 px-4 text-center">
                    <div class="inline-flex items-center gap-1 border border-amber-500/30 bg-amber-500/10 text-amber-500 px-2.5 py-1 rounded font-black text-xs">
                      {{ getTotalCirculationQty(part) }}
                      <span class="text-[9px] font-bold uppercase opacity-75">{{ part.unit || 'szt.' }}</span>
                    </div>
                  </td>

                  <td class="py-2.5 px-4 text-center">
                    <button
                      type="button"
                      @click="openMovementModal(part.id_sku || part.sku)"
                      class="text-[9px] uppercase tracking-widest font-black text-white bg-[var(--acc)] hover:brightness-95 px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 mx-auto transition-all shadow-2xs cursor-pointer"
                    >
                      ↕ Prześlij
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Dolny Dziennik Operacji ze wzmocnioną zebrą -->
        <div
          class="storage-card h-64 shrink-0 border rounded-2xl shadow-sm flex flex-col overflow-hidden"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <div
            class="px-5 py-3 border-b flex items-center gap-2 shrink-0"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/50' : 'border-slate-100 bg-slate-50/50'"
          >
            <h3 class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
              Dziennik Operacji Magazynowych (Ostatnie 50)
            </h3>
          </div>
          <div class="flex-1 overflow-auto custom-scrollbar">
            <table class="w-full text-left border-collapse table-fixed min-w-[860px]">
              <thead
                class="sticky top-0 z-10 text-[9px] font-black uppercase tracking-wider border-b"
                :class="isDark ? 'bg-[#0b1120] text-slate-400 border-slate-800' : 'bg-slate-100 text-slate-500 border-slate-200'"
              >
                <tr>
                  <th class="py-2.5 px-4 w-[125px]">Data</th>
                  <th class="py-2.5 px-4 w-[110px]">Operacja</th>
                  <th class="py-2.5 px-4">Indeks & Nazwa</th>
                  <th class="py-2.5 px-4 w-[70px] text-center">Ilość</th>
                  <th class="py-2.5 px-4 w-[170px]">Wydający</th>
                  <th class="py-2.5 px-4 w-[170px]">Odbiorca</th>
                  <th class="py-2.5 px-4 w-[120px]">Zlecenie</th>
                </tr>
              </thead>
              <tbody class="text-[10px] font-bold divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr
                  v-for="(log, jIdx) in store.logs.slice(0, 50)"
                  :key="log.id || jIdx"
                  class="transition-colors hover:bg-[var(--acc-soft)]"
                  :class="isDark ? (jIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (jIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                >
                  <td class="py-2 px-4 text-slate-400 font-mono">{{ formatLogDate(log.date || log.created_at) }}</td>
                  <td class="py-2 px-4">
                    <span class="px-2 py-0.5 rounded border text-[9px] uppercase tracking-wider" :class="getOpBadgeClass(log.operation_type)">
                      {{ normalizeOpType(log.operation_type) }}
                    </span>
                  </td>
                  <td class="py-2 px-4">
                    <div class="truncate w-full">
                      <span class="font-black" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ log.part_sku }}</span>
                      <span class="text-slate-400 font-medium"> — {{ getPartName(log.part_sku) }}</span>
                    </div>
                  </td>
                  <td class="py-2 px-4 text-center font-black text-xs" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ log.quantity }}</td>
                  <td class="py-2 px-4 text-slate-400 truncate">{{ normalizeOpType(log.operation_type) === 'DOSTAWA' ? 'Dostawca Zewnętrzny' : (formatLogRoute(log).split('➔')[0] || '-') }}</td>
                  <td class="py-2 px-4 text-slate-400 truncate">{{ normalizeOpType(log.operation_type) === 'ZUŻYCIE' ? 'Klient (Montaż)' : (formatLogRoute(log).split('➔')[1] || formatLogRoute(log)) }}</td>
                  <td class="py-2 px-4 text-amber-500 font-mono truncate">{{ log.ticket_id || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <!-- POWIADOMIENIE TOAST (na mobile nad Dolnym Dokiem) -->
    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[12500] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
      :style="{
        backgroundColor: activeAccentHex,
        boxShadow: `0 10px 30px ${hexWithAlpha(activeAccentHex, 0.45)}`
      }"
    >
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
    </div>

    <!-- MODALE -->
    <UniversalTabModal
      :show="showTabModal" :isEditing="!!editingTabId" :form="modalForm" :searchQueries="searchQueriesModal"
      @close="showTabModal = false" @save="saveTab"
    />
    <ConfirmModal
      :show="confirmModal.show" :message="confirmModal.message"
      @cancel="confirmModal.show = false" @confirm="executeConfirm"
    />
    <StorageFormModal
      :show="showAddPartModal"
      :isEditing="!!partToEditData"
      :initialData="partToEditData"
      @close="closeAddPartModal"
      @save="handleSavePart"
      @delete="handleDeletePart"
    />
    <StorageMovementModal
      :show="showMovementModal"
      :initialPartSku="movementInitialSku"
      :initialType="movementInitialType"
      :initialSource="movementInitialSource"
      :initialDest="movementInitialDest"
      :openTickets="mergedOpenTickets"
      @close="showMovementModal = false"
      @save="handleSaveMovement"
    />

  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useStorageStore, STORAGE_UI_KEY } from '../../stores/useStorageStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTechniciansStore, isTechActive } from '../../stores/useTechniciansStore'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { isChannelBusy, useModalIntelligence } from '../../composables/useModalIntelligence'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import StorageList from './StorageList.vue'
import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import StorageMovementModal from '../../modals/StorageMovementModal.vue'
import StorageFormModal from '../../modals/StorageFormModal.vue'

const store = useStorageStore()
const settingsStore = useSettingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const techniciansStore = useTechniciansStore()

const {
  isDark,
  canManage,
  isTechnician,
  myTechId,
  isMyTechRecord,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const isMobileScreen = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)
const handleStorageResize = () => {
  if (typeof window !== 'undefined') isMobileScreen.value = window.innerWidth < 1024
}

const handleStorageMobileBack = (e) => {
  if (isMobileScreen.value && store.lockedPartId) {
    e.preventDefault()
    store.lockedPartId = null
  }
}

const mobileSearchText = computed({
  get: () => store.searchQueriesMain?.[0]?.text || '',
  set: (val) => {
    if (!Array.isArray(store.searchQueriesMain) || store.searchQueriesMain.length === 0) {
      store.searchQueriesMain = [{ id: 'sq_' + Date.now(), logic: 'AND', text: val }]
    } else {
      store.searchQueriesMain[0].text = val
    }
  }
})

const logsPage = ref(1)
const LOGS_PER_PAGE = 80
const v2Page = ref(1)
const v2SearchQuery = ref('')
const v2OriginFilter = ref('ALL')
const v2StockFilter = ref('ALL')

const toast = ref({ show: false, msg: '' })
const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const showToast = (msg, duration = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

// --- SŁOWNIKI O(1) DLA ASORTYMENTU I TECHNIKÓW ---
const partsLookupMap = computed(() => {
  const map = new Map()
  ;(store.parts || []).forEach(p => {
    if (p.id_sku) map.set(String(p.id_sku).trim().toLowerCase(), p)
    if (p.sku) map.set(String(p.sku).trim().toLowerCase(), p)
    if (p.id) map.set(String(p.id).trim().toLowerCase(), p)
  })
  return map
})

const techsLookupMap = computed(() => {
  const map = new Map()
  ;[...(techniciansStore.technicians || []), ...(store.techs || [])].forEach(t => {
    if (!t) return
    if (t.id) map.set(String(t.id).trim().toLowerCase(), t)
    if (t.name) map.set(String(t.name).trim().toLowerCase(), t)
  })
  return map
})

// Odporny na wielkość liter odczyt stanu technika na obiekcie części
const getTechStockOnPart = (part, techName) => {
  if (!part || !techName) return 0
  if (part[techName] !== undefined) return parseInt(part[techName], 10) || 0
  const low = String(techName).trim().toLowerCase()
  const hitKey = Object.keys(part).find(k => k.trim().toLowerCase() === low)
  return hitKey ? (parseInt(part[hitKey], 10) || 0) : 0
}

// Zbuforowany indeks sumy mobilnej na części (0 ms przy filtrowaniu i liczeniu KPI)
const mobileTotalByPartMap = computed(() => {
  const map = new WeakMap()
  const techList = store.techs || []
  ;(store.parts || []).forEach(p => {
    let sum = 0
    for (let i = 0; i < techList.length; i++) {
      sum += getTechStockOnPart(p, techList[i].name)
    }
    map.set(p, sum)
  })
  return map
})

const getPartFieldTotal = (part) => mobileTotalByPartMap.value.get(part) || 0
const getTotalCirculationQty = (part) => (parseInt(part?.zg_stock, 10) || 0) + getPartFieldTotal(part)

const getOpBadgeClass = (rawType) => {
  const norm = normalizeOpType(rawType)
  if (norm === 'DOSTAWA') return 'border-[var(--acc-border)] text-[var(--acc)] bg-[var(--acc-soft)]'
  if (norm === 'PRZESUNIĘCIE') return isDark.value ? 'border-sky-500/35 text-sky-300 bg-sky-500/15' : 'border-blue-300 text-blue-600 bg-blue-50'
  if (norm === 'ZUŻYCIE') return isDark.value ? 'border-orange-500/35 text-orange-300 bg-orange-500/15' : 'border-orange-300 text-orange-600 bg-orange-50'
  return isDark.value ? 'border-slate-700 text-slate-300 bg-slate-800' : 'border-slate-300 text-slate-600 bg-slate-100'
}

const v2ConsolidatedParts = computed(() => {
  const q = v2SearchQuery.value.trim().toLowerCase()
  const thr = store.lowStockThreshold !== undefined ? Number(store.lowStockThreshold) : 3
  return (store.parts || []).filter(p => {
    if (q && !`${p.id_sku || ''} ${p.sku || ''} ${p.name || ''} ${p.category || ''}`.toLowerCase().includes(q)) return false
    if (v2OriginFilter.value === 'EEP' && /W[ŁL]ASN/i.test(String(p.origin || 'EEP'))) return false
    if (v2OriginFilter.value === 'WLASNE' && !/W[ŁL]ASN/i.test(String(p.origin || ''))) return false
    if (v2StockFilter.value === 'LOW' && (parseInt(p.zg_stock, 10) || 0) > thr) return false
    if (v2StockFilter.value === 'AVAILABLE' && getTotalCirculationQty(p) <= 0) return false
    return true
  })
})

watch([v2SearchQuery, v2OriginFilter, v2StockFilter], () => {
  v2Page.value = 1
})

const mergedOpenTickets = computed(() => {
  const byKey = new Map()
  const addTicket = (t) => {
    if (!t) return
    const st = String(t.ticket_status || t.status || t.t_status || '').toLowerCase()
    if (st.includes('wykonano') || st.includes('zrealizowano') || st.includes('zamknięt') || st.includes('closed') || st.includes('anulow')) return
    const key = String(t.ticket_code || t.ekoen_code || t.ticket_number || t.t_code || t.id || '').trim()
    if (!key) return
    byKey.set(key.toLowerCase(), {
      ...t,
      id: t.id || key,
      ticket_code: key,
      qp_id: t.qp_id || t.station_id || t.t_qp || ''
    })
  }
  ;(store.openTickets || []).forEach(addTicket)
  ;(scheduleStore.tickets || []).forEach(addTicket)
  ;(ticketsStore.tickets || []).forEach(addTicket)
  return Array.from(byKey.values())
})

// --- ZARZĄDZANIE MODALAMI ---
const showAddPartModal = ref(false)
const partToEditData = ref(null)

const showMovementModal = ref(false)
const movementInitialSku = ref('')
const movementInitialType = ref('PRZESUNIĘCIE')
const movementInitialSource = ref('')
const movementInitialDest = ref('')

const openAddPartModal = (part = null) => {
  if (!canManage.value) return
  partToEditData.value = part ? JSON.parse(JSON.stringify(part)) : null
  showAddPartModal.value = true
}

const closeAddPartModal = () => {
  showAddPartModal.value = false
  partToEditData.value = null
}

const isAllowedTechWarehouseLoc = (locId) => {
  if (!locId) return true
  const up = String(locId).trim().toUpperCase()
  if (up === 'ZG' || up === 'WA' || up === 'WAW') return true
  return isMyTechRecord(locId)
}

const openMovementModal = (sku = '', defaultType = 'PRZESUNIĘCIE', from = '', to = '') => {
  if (isTechnician.value) {
    if (!isAllowedTechWarehouseLoc(from) || !isAllowedTechWarehouseLoc(to)) {
      showToast('Możesz dysponować wyłącznie własnym autem oraz magazynem ZG / WAW.', 3000)
      return
    }
    const ownTech = (store.techs || []).find(t => isMyTechRecord(t))
    const ownId = ownTech?.id || myTechId.value || ''
    const safeType = defaultType === 'DOSTAWA' ? 'PRZESUNIĘCIE' : defaultType
    const safeFrom = from || (safeType === 'ZUŻYCIE' ? (ownId || 'ZG') : 'ZG')
    const safeTo = safeType === 'PRZESUNIĘCIE'
      ? (to || (safeFrom === ownId ? 'ZG' : ownId))
      : to

    movementInitialSku.value = sku
    movementInitialType.value = safeType
    movementInitialSource.value = safeFrom
    movementInitialDest.value = safeTo
    showMovementModal.value = true
    return
  }

  movementInitialSku.value = sku
  movementInitialType.value = defaultType
  movementInitialSource.value = from
  movementInitialDest.value = to
  showMovementModal.value = true
}

const handleCopySku = (sku) => {
  if (!sku || sku === '-') return
  navigator.clipboard?.writeText(String(sku)).then(() => {
    showToast(`Skopiowano indeks: ${sku}`, 2000)
  })
}

const normalizeOpType = (rawType) => {
  const up = String(rawType || '').trim().toUpperCase()
  if (up === 'ZUZYCIE' || up === 'ZUŻYCIE') return 'ZUŻYCIE'
  if (up === 'PRZESUNIECIE' || up === 'PRZESUNIĘCIE') return 'PRZESUNIĘCIE'
  if (up === 'DOSTAWA') return 'DOSTAWA'
  return up || 'OPERACJA'
}

const formatLogDate = (rawDate) => {
  if (!rawDate) return 'Brak daty'
  const d = new Date(rawDate)
  return isNaN(d.getTime()) ? String(rawDate) : d.toLocaleString('pl-PL')
}

const getPartName = (sku) => {
  if (!sku) return 'Nieznany asortyment'
  const part = partsLookupMap.value.get(String(sku).trim().toLowerCase())
  return part ? part.name : 'Usunięta część (brak w katalogu)'
}

const getPartUnit = (sku) => {
  if (!sku) return 'szt.'
  const part = partsLookupMap.value.get(String(sku).trim().toLowerCase())
  return part && part.unit ? part.unit : 'szt.'
}

const formatLocation = (locId) => {
  if (!locId) return 'Nieznana lokalizacja'
  const clean = String(locId).trim()
  if (clean === 'ZG') return 'Magazyn Centralny (ZG)'
  if (clean === 'WA' || clean === 'WAW') return 'Filia (Warszawa)'

  if (clean.includes('->')) {
    const parts = clean.split('->').map(s => s.trim())
    return `${formatLocation(parts[0])} ➔ ${formatLocation(parts[1])}`
  }

  const tech = techsLookupMap.value.get(clean.toLowerCase())
  return tech ? `Auto: ${tech.name}` : clean
}

const formatLogRoute = (log) => {
  if (log.technician_id) return formatLocation(log.technician_id)
  if (log.source && log.destination) return `${formatLocation(log.source)} ➔ ${formatLocation(log.destination)}`
  if (log.source) return formatLocation(log.source)
  if (log.destination) return formatLocation(log.destination)
  return 'Nieznana lokalizacja'
}

// --- NATYCHMIASTOWY ZAPIS 0 MS PRZEZ KOLEJKĘ FIFO W STORE ---
const handleSavePart = (payload) => {
  if (!canManage.value) return
  closeAddPartModal()
  store.savePartToCloud(
    payload,
    () => showToast('Asortyment zapisany!'),
    (err) => showToast(`Cofnięto zmianę: ${err?.message || err}`, 3500)
  )
}

const handleDeletePart = (skuOrId) => {
  if (!canManage.value) return
  closeAddPartModal()
  confirmModal.value = {
    show: true,
    message: 'Czy na pewno chcesz usunąć tę pozycję z katalogu magazynu?',
    onConfirm: () => {
      if (!canManage.value) return
      store.deletePartFromCloud(
        skuOrId,
        () => {
          if (store.lockedPartId === skuOrId) store.lockedPartId = null
          showToast('Pozycja usunięta z katalogu!')
        },
        (err) => showToast(`Błąd usuwania: ${err?.message || err}`, 3500)
      )
    }
  }
}

const handleSaveMovement = (payload) => {
  if (isTechnician.value) {
    if (
      payload?.type === 'DOSTAWA' ||
      !isAllowedTechWarehouseLoc(payload?.from) ||
      (payload?.type === 'PRZESUNIĘCIE' && (!isAllowedTechWarehouseLoc(payload?.to) || (!isMyTechRecord(payload?.from) && !isMyTechRecord(payload?.to))))
    ) {
      showToast('Brak uprawnień do wykonania tej operacji na cudzym stanie magazynowym.', 3200)
      return
    }
  }
  showMovementModal.value = false
  store.saveOperationToCloud(
    payload,
    () => showToast('Operacja zapisana i przeliczona!'),
    (err) => showToast(`Cofnięto operację: ${err?.message || err}`, 3500)
  )
}

// Zbuforowany indeks tekstowy O(1) części i logów (zero składania stringów w pętli przy pisaniu w szukajce)
const searchHaystackMap = computed(() => {
  const map = new WeakMap()
  ;(store.parts || []).forEach(p => {
    const sku = p.id_sku || p.sku || p.id || ''
    map.set(
      p,
      [p.name, sku, p.category, p.serial_number, p.vehicle_plate, p.origin, p.notes]
        .filter(Boolean).join(' | ').toLowerCase()
    )
  })
  ;(store.logs || []).forEach(lg => {
    const skuRef = lg.part_sku || lg.sku || lg.part_id || ''
    const resolvedName = skuRef ? getPartName(skuRef) : ''
    const resolvedLoc = lg.technician_id ? formatLocation(lg.technician_id) : ''
    map.set(
      lg,
      [resolvedName, skuRef, lg.operation_type, normalizeOpType(lg.operation_type), resolvedLoc, lg.source, lg.destination, lg.ticket_id, lg.ticket_code, lg.notes]
        .filter(Boolean).join(' | ').toLowerCase()
    )
  })
  return map
})

const checkStorageSearch = (item, queryObj) => {
  const q = String(queryObj?.text ?? queryObj ?? '').toLowerCase().trim()
  if (!q) return true
  const cached = searchHaystackMap.value.get(item)
  if (cached !== undefined) return cached.includes(q)
  return JSON.stringify(item || {}).toLowerCase().includes(q)
}

store.getBaseList = () => store.activeModule === 'logs' ? store.logs : store.parts
store.duplicateIds = []
const { evaluateQueries } = useSmartKpiFilters(store, checkStorageSearch)

const visibleKpiTabs = computed(() => {
  if (!store.kpiTabs) return []
  if (store.activeModule === 'logs') return store.kpiTabs.filter(t => t.id !== 'LOW_STOCK')
  return store.kpiTabs
})

const mobileStoragePills = computed(() =>
  visibleKpiTabs.value
    .filter(t => t && !t.isHidden)
    .map(t => ({
      ...t,
      mobileLabel: t.filter === 'ALL'
        ? (store.activeModule === 'mobile' ? 'Cały teren' : (store.activeModule === 'logs' ? 'Wszystkie' : 'Katalog'))
        : (t.filter === 'LOW_STOCK' ? `Niski stan ≤${store.lowStockThreshold}` : t.name)
    }))
)

const myStorageTechObj = computed(() =>
  (store.techs || []).find(t => isMyTechRecord(t)) || null
)

const myStorageTechQty = computed(() => {
  const me = myStorageTechObj.value
  if (!me?.name) return 0
  return (store.parts || []).reduce((sum, p) => sum + getTechStockOnPart(p, me.name), 0)
})

const isMyVanFocused = computed(() => {
  const me = myStorageTechObj.value
  if (!me || store.activeModule !== 'mobile') return false
  const exp = store.expandedCategoriesMobile || []
  return exp.length === 1 && exp[0] === me.id
})

const focusMyVanInventory = () => {
  const me = myStorageTechObj.value
  if (!me) return
  if (isMyVanFocused.value) {
    store.expandedCategoriesMobile = ['WIDOK OGÓLNY (WSZYSTKIE CZĘŚCI)']
    store.saveTabsConfiguration()
    return
  }
  if (store.activeModule !== 'mobile') {
    store.activeModule = 'mobile'
    store.loadTabsConfiguration()
  }
  store.activeTabs = ['ALL']
  store.expandedCategoriesMobile = [me.id]
  localStorage.setItem('EKOEN_EXPANDED_mobile', JSON.stringify([me.id]))
  store.saveTabsConfiguration()
}

const areAllStorageGroupsExpanded = computed(() => {
  if (store.activeModule === 'logs' || groupedParts.value.length === 0) return false
  const exp = store.activeModule === 'zg_central'
    ? (store.expandedCategoriesZG || [])
    : (store.expandedCategoriesMobile || [])
  return groupedParts.value.every(g => exp.includes(g.id))
})

const toggleExpandAllStorageGroups = () => {
  const next = areAllStorageGroupsExpanded.value ? [] : groupedParts.value.map(g => g.id)
  if (store.activeModule === 'zg_central') store.expandedCategoriesZG = next
  else store.expandedCategoriesMobile = next
  localStorage.setItem(`EKOEN_EXPANDED_${store.activeModule}`, JSON.stringify(next))
  store.saveTabsConfiguration()
}

const adjustLowStockThreshold = (delta) => {
  const cur = Number(store.lowStockThreshold) || 0
  store.lowStockThreshold = Math.max(0, Math.min(99, cur + delta))
  saveUserConfig()
}

const evaluateStorageTab = (item, tab) => {
  if (tab.filter === 'ALL') return true

  if (tab.filter === 'LOW_STOCK') {
    const threshold = store.lowStockThreshold !== undefined ? Number(store.lowStockThreshold) : 3
    if (store.activeModule === 'mobile') {
      const totalInField = getPartFieldTotal(item)
      return totalInField > 0 && totalInField <= threshold
    }
    return (parseInt(item.zg_stock, 10) || 0) <= threshold
  }

  if (tab.filter === 'CUSTOM' && tab.customQueries) {
    const validSearch = tab.customQueries.filter(q => q.text.trim() !== '')
    if (validSearch.length === 0) return true

    let match = checkStorageSearch(item, validSearch[0].text)
    if (validSearch[0].logic === 'NOT') match = !match
    for (let i = 1; i < validSearch.length; i++) {
      const cMet = checkStorageSearch(item, validSearch[i].text)
      if (validSearch[i].logic === 'AND') match = match && cMet
      else if (validSearch[i].logic === 'OR') match = match || cMet
      else if (validSearch[i].logic === 'NOT') match = match && !cMet
    }
    return match
  }
  return true
}

const tabCounts = computed(() => {
  const counts = {}
  if (!store.kpiTabs) return counts

  const baseData = store.activeModule === 'logs' ? (store.logs || []) : (store.parts || [])
  let searchFilteredBase = baseData
  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')

  if (validSearch.length > 0) {
    searchFilteredBase = searchFilteredBase.filter(item => evaluateQueries(item, store.searchQueriesMain))
  }

  store.kpiTabs.forEach(tab => {
    if (tab.id === 'LOW_STOCK') {
      if (store.activeModule === 'logs') return
      const threshold = store.lowStockThreshold !== undefined ? Number(store.lowStockThreshold) : 3
      let partsToCount = store.parts || []
      if (validSearch.length > 0) {
        partsToCount = partsToCount.filter(item => evaluateQueries(item, store.searchQueriesMain))
      }
      if (store.activeModule === 'mobile') {
        counts[tab.id] = partsToCount.filter(p => {
          const sum = getPartFieldTotal(p)
          return sum > 0 && sum <= threshold
        }).length
      } else {
        counts[tab.id] = partsToCount.filter(p => (parseInt(p.zg_stock, 10) || 0) <= threshold).length
      }
      return
    }

    const activeTabsIds = store.activeTabs || ['ALL']
    const activeTabObjs = activeTabsIds.filter(id => id !== 'ALL' && id !== 'LOW_STOCK').map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)
    let simulatedGroup = [...activeTabObjs, tab]
    simulatedGroup = simulatedGroup.filter((value, index, self) => index === self.findIndex((t) => t.id === value.id))

    const filtered = searchFilteredBase.filter(item => simulatedGroup.every(t => evaluateStorageTab(item, t)))

    if (store.activeModule === 'mobile') {
      counts[tab.id] = filtered.filter(p => getPartFieldTotal(p) > 0).length
    } else {
      counts[tab.id] = filtered.length
    }
  })

  return counts
})

const getBaseFilteredItems = (isLogs = false) => {
  let base = isLogs ? (store.logs || []) : (store.parts || [])
  const activeTabsIds = store.activeTabs || ['ALL']

  if (!activeTabsIds.includes('ALL')) {
    const activeTabObjs = activeTabsIds.map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)
    base = base.filter(item => activeTabObjs.every(tab => evaluateStorageTab(item, tab)))
  }

  const validSearch = store.searchQueriesMain.filter(q => q.text.trim() !== '')
  if (validSearch.length > 0) {
    base = base.filter(item => evaluateQueries(item, store.searchQueriesMain))
  }
  return base
}

const filteredParts = computed(() => store.activeModule === 'logs' ? [] : getBaseFilteredItems(false))
const filteredLogs = computed(() => store.activeModule !== 'logs' ? [] : getBaseFilteredItems(true))
const paginatedLogs = computed(() => filteredLogs.value.slice(0, logsPage.value * LOGS_PER_PAGE))

const handleStorageScroll = (e) => {
  if (store.activeModule !== 'logs') return
  const t = e.target
  if (t.scrollTop + t.clientHeight >= t.scrollHeight - 220) {
    if (filteredLogs.value.length > logsPage.value * LOGS_PER_PAGE) logsPage.value++
  }
}

const visibleCount = computed(() => {
  if (store.activeModule === 'logs') return filteredLogs.value.length
  if (store.activeModule === 'mobile') {
    return filteredParts.value.reduce((sum, p) => sum + getPartFieldTotal(p), 0)
  }
  return filteredParts.value.length
})

const groupedParts = computed(() => {
  if (store.activeModule === 'logs') return []
  const isCatalog = store.activeModule === 'zg_central'
  const groups = []

  if (isCatalog) {
    const catMap = new Map()
    filteredParts.value.forEach(p => {
      const cat = p.category && p.category.trim() !== '' ? p.category.trim() : 'Inne'
      if (!catMap.has(cat)) catMap.set(cat, [])
      catMap.get(cat).push(p)
    })
    Array.from(catMap.keys()).sort((a, b) => a.localeCompare(b, 'pl')).forEach(cat => {
      groups.push({ id: cat, name: cat, items: catMap.get(cat), color: null })
    })
  } else {
    const allMobileItemsMap = new Map()
    ;(store.techs || []).forEach(tech => {
      filteredParts.value.forEach(p => {
        const qty = getTechStockOnPart(p, tech.name)
        if (qty > 0) {
          const pKey = p.id_sku || p.sku || p.id
          if (!allMobileItemsMap.has(pKey)) {
            allMobileItemsMap.set(pKey, { ...p, stockOverride: qty })
          } else {
            allMobileItemsMap.get(pKey).stockOverride += qty
          }
        }
      })
    })

    groups.push({
      id: 'WIDOK OGÓLNY (WSZYSTKIE CZĘŚCI)',
      name: 'Wszystkie Części W Terenie',
      items: Array.from(allMobileItemsMap.values()),
      color: null
    })

    const orderedMobileTechs = isTechnician.value
      ? [...(store.techs || [])].sort((a, b) => Number(isMyTechRecord(b)) - Number(isMyTechRecord(a)))
      : (store.techs || [])

    orderedMobileTechs.forEach(tech => {
      const items = []
      filteredParts.value.forEach(p => {
        const qty = getTechStockOnPart(p, tech.name)
        if (qty > 0) items.push({ ...p, stockOverride: qty })
      })

      groups.push({
        id: tech.id,
        name: tech.name,
        color: tech.zone_color || tech.color || activeAccentHex.value,
        items,
        isTechGroup: true
      })
    })
  }

  return groups.filter(g => g.items.length > 0 || g.isTechGroup)
})

const getInitials = (name) => {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

// --- SPÓJNA PAMIĘĆ UI ZE STORE'EM ---
const loadStorageUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_UI_KEY)) || {}
    if (saved.active_module) store.activeModule = saved.active_module
    if (Array.isArray(saved.active_tabs) && saved.active_tabs.length > 0) store.activeTabs = saved.active_tabs
    if (Array.isArray(saved.expanded_zg)) store.expandedCategoriesZG = saved.expanded_zg
    if (Array.isArray(saved.expanded_mobile)) store.expandedCategoriesMobile = saved.expanded_mobile
    store.loadTabsConfiguration()
  } catch (_) {}
}

const toggleCategory = (id) => {
  const isZg = store.activeModule === 'zg_central'
  const current = [...(isZg ? (store.expandedCategoriesZG || []) : (store.expandedCategoriesMobile || []))]
  const idx = current.indexOf(id)
  if (idx > -1) current.splice(idx, 1)
  else current.push(id)

  if (isZg) store.expandedCategoriesZG = current
  else store.expandedCategoriesMobile = current

  localStorage.setItem(`EKOEN_EXPANDED_${store.activeModule}`, JSON.stringify(current))
  store.saveTabsConfiguration()
}

const hoverPart = (id) => {
  if (!store.lockedPartId) store.hoveredPartId = id
}
const lockPart = (id) => {
  store.lockedPartId = store.lockedPartId === id ? null : id
}

const activePartDetails = computed(() => {
  const targetId = store.lockedPartId || store.hoveredPartId
  if (!targetId) return null
  return partsLookupMap.value.get(String(targetId).trim().toLowerCase()) || null
})

const mobileBreakdown = computed(() => {
  if (!activePartDetails.value) return []
  const breakdown = []
  ;(store.techs || []).forEach(tech => {
    const qty = getTechStockOnPart(activePartDetails.value, tech.name)
    if (qty > 0) {
      const nameParts = tech.name.trim().split(/\s+/)
      breakdown.push({
        techId: tech.id,
        techName: tech.name,
        firstName: nameParts[0] || '',
        lastName: nameParts.slice(1).join(' ') || '',
        color: tech.zone_color || tech.color || activeAccentHex.value,
        qty
      })
    }
  })
  return breakdown
})

const totalMobileStock = computed(() => mobileBreakdown.value.reduce((sum, item) => sum + item.qty, 0))

const switchModule = (mod) => {
  store.activeModule = mod
  store.activeTabs = ['ALL']
  store.hoveredPartId = null
  store.lockedPartId = null
  logsPage.value = 1
  store.loadTabsConfiguration()
  store.saveTabsConfiguration()
}

const closeAllDropdowns = () => {}

const setActiveTab = (filterId) => {
  let current = Array.isArray(store.activeTabs) ? [...store.activeTabs] : ['ALL']

  if (filterId === 'ALL') {
    current = ['ALL']
  } else {
    current = current.filter(id => id !== 'ALL')
    const index = current.indexOf(filterId)
    if (index !== -1) {
      current.splice(index, 1)
      if (current.length === 0) current = ['ALL']
    } else {
      current.push(filterId)
    }
  }

  store.activeTabs = current
  logsPage.value = 1
  saveUserConfig()
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter === 'ALL' || tab.filter === 'LOW_STOCK') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: '' }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const confirmDeleteTab = (id) => {
  confirmModal.value = {
    show: true,
    message: 'Usunąć ten filtr (zakładkę)?',
    onConfirm: () => {
      store.kpiTabs = store.kpiTabs.filter(t => t.id !== id)
      if (store.activeTabs && store.activeTabs.includes(id)) {
        store.activeTabs = store.activeTabs.filter(tabId => tabId !== id)
        if (store.activeTabs.length === 0) store.activeTabs = ['ALL']
      }
      saveUserConfig()
    }
  }
}

const saveTab = ({ form, queries }) => {
  const validQ = queries.filter(q => q.text.trim() !== '')
  if (editingTabId.value) {
    const tab = store.kpiTabs.find(t => t.id === editingTabId.value)
    if (tab) { tab.name = form.name; tab.color = form.color; tab.icon = form.iconPreviewBase64; tab.customQueries = JSON.parse(JSON.stringify(validQ)) }
  } else {
    store.kpiTabs.push({ id: 'TAB_' + Date.now(), name: form.name, filter: 'CUSTOM', color: form.color, icon: form.iconPreviewBase64, customQueries: JSON.parse(JSON.stringify(validQ)) })
    store.activeTabs = [store.kpiTabs[store.kpiTabs.length - 1].id]
  }
  saveUserConfig()
  showTabModal.value = false
}

const handleReorderTabs = ({ sourceId, targetId }) => {
  const tabs = [...store.kpiTabs]
  const srcIdx = tabs.findIndex(t => t.id === sourceId)
  const tgtIdx = tabs.findIndex(t => t.id === targetId)
  if (srcIdx !== -1 && tgtIdx !== -1) {
    const [movedTab] = tabs.splice(srcIdx, 1)
    tabs.splice(tgtIdx, 0, movedTab)
    store.kpiTabs = tabs
    saveUserConfig()
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const saveUserConfig = () => {
  store.saveTabsConfiguration()
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadStorageUiConfig()
})

watch(() => JSON.stringify(store.searchQueriesMain), () => {
  logsPage.value = 1
})

let refreshInterval = null

const performSilentRefresh = () => {
  if (showAddPartModal.value || showMovementModal.value || showTabModal.value || confirmModal.value.show || isChannelBusy('storage')) {
    return
  }
  store.fetchStorageData(true)
}

onMounted(() => {
  window.addEventListener('resize', handleStorageResize)
  window.addEventListener('ekoen:mobile-back', handleStorageMobileBack)
  loadStorageUiConfig()

  if (!store.activeTabs || store.activeTabs.length === 0) {
    store.activeTabs = ['ALL']
  }

  if ((!store.techs || store.techs.length === 0) && Array.isArray(techniciansStore.technicians) && techniciansStore.technicians.length > 0) {
    store.techs = techniciansStore.technicians.filter(isTechActive)
  }

  store.fetchStorageData(store.parts && store.parts.length > 0)

  refreshInterval = setInterval(() => {
    performSilentRefresh()
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleStorageResize)
  window.removeEventListener('ekoen:mobile-back', handleStorageMobileBack)
  if (refreshInterval) {
    clearInterval(refreshInterval)
  }
})
</script>

<style scoped>
.storage-no-scrollbar::-webkit-scrollbar { display: none; }
.storage-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes storagePulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes storageBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.storage-card) { animation: storagePulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.storage-card) { animation: storageBreathe 5s ease-in-out infinite; }
</style>