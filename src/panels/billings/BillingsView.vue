<template>
  <div
    :style="accentCssVars"
    class="w-full h-full overflow-y-auto overflow-x-hidden billings-custom-scrollbar transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllDropdowns"
  >
    <div class="w-full flex flex-col pb-16 min-h-full">

      <!-- =================================================================== -->
      <!-- MOBILNY NAGŁÓWEK ROZLICZEŃ (< 1024px — TRYBY, SZUKAJKA, PIGUŁKI)    -->
      <!-- =================================================================== -->
      <div
        class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 shrink-0 transition-colors"
        :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
      >
        <!-- Wiersz 1: Tytuł + Licznik + Przełącznik Wszystkie/EEP/EKOEN + Rozlicz -->
        <div class="flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <h1 class="text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
              Rozliczenia
            </h1>
            <span
              class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
            >
              {{ filteredBillings.length }}/{{ validBillingsCount }}
            </span>
          </div>

          <div class="flex items-center gap-1.5 shrink-0">
            <div
              class="flex p-0.5 rounded-xl border"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
            >
              <button
                v-for="mv in [
                  { value: 'ALL', label: 'Wsz.' },
                  { value: 'EEP', label: 'EEP €' },
                  { value: 'EKOEN', label: 'EKO zł' }
                ]"
                :key="mv.value"
                type="button"
                @click="switchBillingMode(mv.value)"
                class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="activeBillingMode === mv.value
                  ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                  : 'text-slate-400'"
              >
                {{ mv.label }}
              </button>
            </div>

            <button
              type="button"
              @click.stop="openQuickPickModal"
              class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
              title="Rozlicz dowolne zlecenie"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span class="hidden sm:inline">Rozlicz</span>
            </button>
          </div>
        </div>

        <!-- Wiersz 2: Szukajka (#zlecenie, QP, klient, technik) + Szybki filtr statusu + Rozwiń/Zwiń -->
        <div class="flex items-center gap-1.5">
          <div
            class="relative flex-1 min-w-0 flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
          >
            <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              v-model="mobileBillingSearchText"
              type="search"
              inputmode="search"
              placeholder="Szukaj #zlecenia, QP, klienta..."
              class="w-full h-full pl-2 pr-7 bg-transparent border-none text-xs font-bold focus:outline-none"
              :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
            />
            <button
              v-if="mobileBillingSearchText"
              type="button"
              @click="clearMobileBillingSearch"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
            >✕</button>
          </div>

          <select
            :value="quickBillingFilter"
            @change="selectQuickFilter($event.target.value)"
            class="h-10 max-w-[118px] sm:max-w-[165px] px-2 rounded-xl border text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer focus:outline-none focus:border-[var(--acc)] truncate"
            :class="quickBillingFilter !== 'ALL'
              ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs')"
            title="Filtr statusu rozliczenia i faktury"
          >
            <option v-for="opt in quickFilterOptions" :key="'mopt_' + opt.id" :value="opt.id">
              {{ opt.id === 'ALL' ? `Filtr (${opt.count})` : `${opt.label} (${opt.count})` }}
            </option>
          </select>

          <button
            v-if="groupedBillings.length > 1"
            type="button"
            @click.stop="toggleExpandAllGroups"
            class="h-10 px-2.5 rounded-xl border text-[10px] font-black uppercase tracking-wider shrink-0 cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
            :title="areAllGroupsOpen ? 'Zwiń miesiące' : 'Rozwiń miesiące'"
          >
            {{ areAllGroupsOpen ? '▲' : '▼' }}
          </button>
        </div>

        <!-- Wiersz 3: Przewijalne pigułki KPI + skróty Wstępne / Brak FV + Masowe usuwanie -->
        <div class="flex items-center gap-1.5 overflow-x-auto billings-no-scrollbar pb-0.5 -mx-1 px-1">
          <button
            v-if="canManage && selectedIds.length > 0"
            type="button"
            @click="massDelete"
            class="h-8 px-3 rounded-xl border border-rose-500 bg-rose-500 text-white text-[10.5px] font-black uppercase whitespace-nowrap shrink-0 active:scale-95 transition-all cursor-pointer"
          >
            Usuń ({{ selectedIds.length }})
          </button>

          <button
            v-for="pill in mobileKpiPills"
            :key="pill.id"
            type="button"
            @click="setActiveTab(pill.id)"
            class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="(store.activeTabs || ['ALL']).includes(pill.id)
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
          >
            <span>{{ pill.mobileLabel }}</span>
            <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
          </button>

          <button
            v-if="mobilePrelimCount > 0"
            type="button"
            @click="selectQuickFilter(quickBillingFilter === 'PRELIM' ? 'ALL' : 'PRELIM')"
            class="h-8 px-3 rounded-xl border text-[10.5px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="quickBillingFilter === 'PRELIM'
              ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
              : (isDark ? 'bg-sky-500/15 border-sky-500/35 text-sky-300' : 'bg-sky-50 border-sky-200 text-sky-700')"
          >
            <span>Wstępne</span>
            <span class="font-mono text-[10px]">{{ mobilePrelimCount }}</span>
          </button>

          <button
            v-if="financialSummary.unbilledPlnCount > 0"
            type="button"
            @click="selectQuickFilter(quickBillingFilter === 'UNBILLED_PLN' ? 'ALL' : 'UNBILLED_PLN')"
            class="h-8 px-3 rounded-xl border text-[10.5px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
            :class="quickBillingFilter === 'UNBILLED_PLN'
              ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
              : (isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800')"
          >
            <span>Brak FV</span>
            <span class="font-mono text-[10px]">{{ financialSummary.unbilledPlnCount }}</span>
          </button>
        </div>
      </div>

      <!-- =================================================================== -->
      <!-- WIDOK DESKTOPOWY NAGŁÓWKA (>= 1024px — BEZ ZMIAN)                   -->
      <!-- =================================================================== -->
      <div class="hidden lg:block shrink-0">
        <!-- 1. UNIWERSALNE KPI -->
        <UniversalKpi
          title="Rozliczenia i Biling"
          subtitle="Kalkulacje usług EEP (EUR), zlecenia własne i komercyjne EKOEN (PLN) oraz weryfikacja cenników."
          :views="[
            { label: 'Wszystkie', value: 'ALL' },
            { label: 'EEP (EUR)', value: 'EEP' },
            { label: 'EKOEN (PLN)', value: 'EKOEN' }
          ]"
          :activeView="activeBillingMode"
          :activeTabs="store.activeTabs"
          :tabs="store.kpiTabs"
          :tabCounts="tabCounts"
          @switch-view="switchBillingMode"
          @select-tab="setActiveTab"
          @edit-tab="editTab"
          @delete-tab="confirmDeleteTab"
          @open-modal="openNewTabModal"
          @reorder-tabs="handleReorderTabs"
          @save-settings="saveUserConfig"
        />

        <!-- 2. UNIWERSALNA WYSZUKIWARKA -->
        <UniversalSearch
          :queries="store.searchQueriesMain"
          placeholder="Szukaj po numerze zgłoszenia, stacji QP, kliencie, techniku..."
          @add-row="store.searchQueriesMain.push({ id: 'tq_' + Date.now(), logic: 'AND', text: '' })"
          @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
        >
          <template #actions>
            <button
              v-if="groupedBillings.length > 1"
              type="button"
              @click.stop="toggleExpandAllGroups"
              class="border hover:border-[var(--acc)] hover:text-[var(--acc)] font-extrabold px-3.5 rounded-xl text-xs h-[42px] mr-2 shadow-sm transition-colors cursor-pointer whitespace-nowrap"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
            >
              {{ areAllGroupsOpen ? 'Zwiń miesiące' : 'Rozwiń miesiące' }}
            </button>

            <div
              class="border rounded-xl px-3.5 sm:px-4 text-[11px] font-black tracking-wider uppercase shadow-sm flex items-center gap-2 h-[42px] mr-2 whitespace-nowrap"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200/80 text-slate-500'"
            >
              <svg class="w-4 h-4 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
              <span class="hidden sm:inline">WIDOCZNE:</span>
              <span class="text-[var(--acc)] font-black text-sm sm:ml-1">{{ filteredBillings.length }} / {{ validBillingsCount }}</span>
            </div>

            <div class="relative mr-2">
              <button
                type="button"
                @click.stop="isQuickFilterOpen = !isQuickFilterOpen; isColDropdownOpen = false"
                class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
                :class="quickBillingFilter !== 'ALL'
                  ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
                  : (isDark ? 'bg-slate-900 border-slate-700 text-slate-200 hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')"
              >
                <svg class="w-4 h-4 shrink-0" :class="quickBillingFilter !== 'ALL' ? 'text-[var(--acc)]' : 'text-slate-400'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>
                <span>{{ activeQuickFilterLabel }}</span>
                <span
                  v-if="quickBillingFilter !== 'ALL'"
                  @click.stop="selectQuickFilter('ALL')"
                  class="ml-0.5 w-4 h-4 rounded-full hover:bg-black/15 flex items-center justify-center text-[10px] leading-none"
                  title="Wyczyść filtr"
                >✕</span>
              </button>

              <div
                v-if="isQuickFilterOpen"
                @click.stop
                class="absolute right-0 top-full mt-2 w-72 border rounded-2xl shadow-xl z-[155] p-3 animate-fadeIn"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <p
                  class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2 border-b pb-2 px-2"
                  :class="isDark ? 'border-slate-800' : 'border-slate-100'"
                >
                  STATUS ROZLICZENIA I FAKTURY
                </p>
                <div class="flex flex-col gap-1">
                  <button
                    v-for="opt in quickFilterOptions"
                    :key="opt.id"
                    type="button"
                    @click="selectQuickFilter(opt.id)"
                    class="flex items-center justify-between gap-3 w-full cursor-pointer px-3 py-2 rounded-xl transition-all text-left"
                    :class="quickBillingFilter === opt.id
                      ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                      : (isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-50')"
                  >
                    <div class="flex items-center gap-2.5 min-w-0">
                      <div class="w-1.5 h-5 rounded-full shrink-0 transition-all" :class="quickBillingFilter === opt.id ? 'bg-[var(--acc)]' : (isDark ? 'bg-slate-700' : 'bg-slate-200')"></div>
                      <span class="text-[11px] font-black uppercase tracking-wider truncate">{{ opt.label }}</span>
                    </div>
                    <span
                      class="text-[10px] font-mono font-black px-2 py-0.5 rounded-md border shrink-0"
                      :class="isDark ? 'bg-[#0b1120] text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-500 border-slate-200/70'"
                    >
                      {{ opt.count }}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            <button
              v-if="canManage && selectedIds.length > 0"
              @click="massDelete"
              class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-all flex items-center gap-2 h-[42px] mr-2 cursor-pointer whitespace-nowrap"
              :class="isDark ? 'bg-red-500/15 border-red-500/35 text-red-300 hover:bg-red-500/25' : 'bg-red-50 text-red-600 border-red-100 hover:bg-red-100'"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
              <span>Usuń ({{ selectedIds.length }})</span>
            </button>

            <div class="relative mr-2 hidden lg:block">
              <button
                @click.stop="isColDropdownOpen = !isColDropdownOpen; isQuickFilterOpen = false"
                class="border font-extrabold px-4 py-2.5 rounded-xl text-[13px] shadow-sm transition-colors flex items-center gap-2 h-[42px] cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-600'"
              >
                <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg>
                <span>Kolumny</span>
              </button>
              <div
                v-if="isColDropdownOpen"
                @click.stop
                class="absolute right-0 top-full mt-2 w-56 border rounded-2xl shadow-xl z-[150] p-4 animate-fadeIn"
                :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
              >
                <p
                  class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3 border-b pb-2 px-2"
                  :class="isDark ? 'border-slate-800' : 'border-slate-100'"
                >
                  WIDOCZNE KOLUMNY
                </p>
                <div class="max-h-[320px] overflow-y-auto billings-custom-scrollbar pr-1">
                  <div
                    v-for="(col, idx) in columns"
                    :key="col.id"
                    v-show="!col.locked"
                    draggable="true"
                    @dragstart="draggedMenuColIdx = idx"
                    @dragover.prevent
                    @drop="onMenuColDrop(idx)"
                    @click.stop="col.visible = !col.visible; saveColumnsConfig()"
                    class="flex items-center gap-3 w-full cursor-pointer px-3 py-2.5 rounded-lg transition-all mb-1"
                    :class="col.visible
                      ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                      : (isDark ? 'text-slate-400 hover:bg-slate-800' : 'text-slate-500 hover:bg-slate-50')"
                  >
                    <div class="w-1.5 h-6 rounded-full shrink-0 transition-all" :class="col.visible ? 'bg-[var(--acc)]' : 'bg-transparent'"></div>
                    <span class="text-[11px] font-black uppercase tracking-widest flex-1 truncate">{{ col.label }}</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              @click.stop="openQuickPickModal"
              class="bg-[var(--acc)] text-white font-extrabold px-4 sm:px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer whitespace-nowrap"
              :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
              title="Rozlicz dowolne zlecenie od ręki (nawet jeśli jest jeszcze otwarte w Axon Connect)"
            >
              <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Rozlicz zlecenie</span>
            </button>
          </template>
        </UniversalSearch>
      </div>

      <!-- 3. PASEK 4 KART PODSUMOWANIA FINANSOWEGO (SIATKA 2×2 NA TELEFONIE) -->
      <div
        v-if="(!store.isLoading || store.billings.length > 0) && filteredBillings.length > 0"
        class="px-3.5 sm:px-6 lg:px-8 pt-3 sm:pt-4 grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-4"
      >
        <!-- Karta 1: EEP (EUR) -->
        <div
          @click="switchBillingMode(activeBillingMode === 'EEP' ? 'ALL' : 'EEP')"
          class="billing-card rounded-2xl border p-3 sm:p-4 shadow-sm transition-all flex items-center justify-between gap-2 sm:gap-3 cursor-pointer"
          :class="activeBillingMode === 'EEP'
            ? 'border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
            : (isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200/80 hover:border-slate-300')"
        >
          <div class="min-w-0">
            <div class="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400 truncate">EEP (EUR)</div>
            <div class="text-sm sm:text-2xl font-black font-mono tracking-tight mt-0.5 sm:mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              € {{ financialSummary.eepEurSettled.toFixed(2) }}
            </div>
            <div class="text-[9.5px] sm:text-[10px] font-bold text-slate-400 mt-0.5 sm:mt-1 truncate">
              <span>≈ {{ (financialSummary.eepEurSettled * (Number(store.nbpRate) || 4.3)).toFixed(0) }} zł</span>
              <span v-if="financialSummary.eepEurPrelim > 0" class="text-sky-500 font-extrabold ml-1">• +€{{ financialSummary.eepEurPrelim.toFixed(0) }}</span>
            </div>
          </div>
          <div class="hidden sm:flex w-11 h-11 rounded-xl bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] items-center justify-center shrink-0">
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M4 10h12"/><path d="M4 14h9"/><path d="M19 6a7.7 7.7 0 0 0-5.2-2A7.9 7.9 0 0 0 6 12c0 4.4 3.5 8 7.8 8 2 0 3.8-.8 5.2-2"/></svg>
          </div>
        </div>

        <!-- Karta 2: EKOEN (PLN) -->
        <div
          @click="switchBillingMode(activeBillingMode === 'EKOEN' ? 'ALL' : 'EKOEN')"
          class="billing-card rounded-2xl border p-3 sm:p-4 shadow-sm transition-all flex items-center justify-between gap-2 sm:gap-3 cursor-pointer"
          :class="activeBillingMode === 'EKOEN'
            ? 'border-[var(--acc)] ring-1 ring-[var(--acc-border)]'
            : (isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200/80 hover:border-slate-300')"
        >
          <div class="min-w-0">
            <div class="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400 truncate">EKOEN do FV</div>
            <div class="text-sm sm:text-2xl font-black font-mono tracking-tight mt-0.5 sm:mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              {{ financialSummary.ekoenPlnSettled.toFixed(2) }} zł
            </div>
            <div class="text-[9.5px] sm:text-[10px] font-bold text-slate-400 mt-0.5 sm:mt-1 flex items-center gap-1.5 flex-wrap">
              <span class="hidden sm:inline">Zatwierdzone netto</span>
              <span
                v-if="financialSummary.unbilledPlnCount > 0"
                @click.stop="selectQuickFilter(quickBillingFilter === 'UNBILLED_PLN' ? 'ALL' : 'UNBILLED_PLN')"
                class="px-1.5 py-0.2 rounded border text-[9px] font-black uppercase"
                :class="isDark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-700 border-amber-200'"
              >
                Brak FV: {{ financialSummary.unbilledPlnCount }}
              </span>
              <span v-else class="sm:hidden">Zatwierdzone</span>
            </div>
          </div>
          <div
            class="hidden sm:flex w-11 h-11 rounded-xl border items-center justify-center shrink-0"
            :class="isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/30' : 'bg-sky-50 text-sky-600 border-sky-100'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="12.01" y2="17"/></svg>
          </div>
        </div>

        <!-- Karta 3: Wewnętrzne i Koszty -->
        <div
          class="billing-card rounded-2xl border p-3 sm:p-4 shadow-sm flex items-center justify-between gap-2 sm:gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="min-w-0">
            <div class="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400 truncate">Wew. & Koszty</div>
            <div class="text-sm sm:text-2xl font-black font-mono tracking-tight mt-0.5 sm:mt-1 truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              {{ financialSummary.internalPlnTotal.toFixed(2) }} zł
            </div>
            <div class="text-[9.5px] sm:text-[10px] font-bold text-slate-400 mt-0.5 sm:mt-1 truncate">
              €{{ financialSummary.orderCostEurTotal.toFixed(0) }} • Rob.: {{ financialSummary.laborPlnTotal.toFixed(0) }} zł
            </div>
          </div>
          <div
            class="hidden sm:flex w-11 h-11 rounded-xl border items-center justify-center shrink-0"
            :class="isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-500 border-slate-200/80'"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
          </div>
        </div>

        <!-- Karta 4: Suma Łączna w PLN -->
        <div
          class="billing-card rounded-2xl border p-3 sm:p-4 shadow-sm flex items-center justify-between gap-2 sm:gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="min-w-0">
            <div class="text-[9px] sm:text-[10px] font-black uppercase tracking-wider sm:tracking-widest text-[var(--acc)] truncate">Łącznie (PLN)</div>
            <div class="text-sm sm:text-2xl font-black font-mono tracking-tight text-[var(--acc)] mt-0.5 sm:mt-1 truncate">
              {{ financialSummary.combinedPlnSettled.toFixed(2) }} zł
            </div>
            <div class="text-[9.5px] sm:text-[10px] font-bold text-slate-400 mt-0.5 sm:mt-1 truncate">
              Kurs NBP: {{ (Number(store.nbpRate) || 4.3).toFixed(4) }}
            </div>
          </div>
          <div
            class="hidden sm:flex w-11 h-11 rounded-xl bg-[var(--acc)] text-white border border-[var(--acc)] shadow-sm items-center justify-center shrink-0"
            :style="{ boxShadow: `0 6px 16px ${hexWithAlpha(activeAccentHex, 0.30)}` }"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/><polyline points="16 7 22 7 22 13"/></svg>
          </div>
        </div>

      </div>

      <!-- SKELETON LOADER -->
      <div v-if="store.isLoading && (!store.billings || store.billings.length === 0)" class="px-3.5 sm:px-6 lg:px-8 pt-6 pb-8 flex-1 flex flex-col gap-3 w-full">
        <SkeletonCard v-for="n in 5" :key="n" />
      </div>

      <!-- 4. LISTA AKORDEONÓW ROZLICZEŃ -->
      <BillingsList
        v-else
        :groupedBillings="groupedBillings"
        :isLoading="store.isLoading"
        :visibleColumns="visibleColumns"
        :selectedIds="selectedIds"
        :currentSort="currentSort"
        :openAccordions="openAccordions"
        @toggle-accordion="toggleAccordion"
        @toggle-currency="toggleCurrency"
        @toggle-select-all-in-group="toggleSelectAllInGroup"
        @toggle-select="toggleSelectOne"
        @copy="copyValue"
        @open-settlement="openSettlementModal"
        @sort="sortBy"
        @drag-start="idx => draggedHeaderIdx = idx"
        @drop-col="onHeaderDrop"
      />

    </div>

    <!-- TOAST (na mobile uniesione nad Dolny Dok) -->
    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[38000] max-w-[92vw] text-white px-6 sm:px-8 py-3.5 rounded-full flex items-center justify-center gap-3 border border-white/15 transition-all duration-300 pointer-events-none"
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
    <SettlementModal
      :show="showSettlementModal"
      :ticketId="selectedTicketIdForSettlement"
      @close="showSettlementModal = false"
      @save="saveSettlement"
    />

    <!-- SZYBKI WYBÓR DOWOLNEGO ZLECENIA DO ROZLICZENIA (BOTTOM SHEET NA MOBILE) -->
    <Teleport to="body">
      <div
        v-if="showQuickPickModal"
        :style="accentCssVars"
        @click.self="showQuickPickModal = false"
        class="fixed inset-0 z-[36200] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <div
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl overflow-hidden flex flex-col h-[88dvh] sm:h-auto max-h-[88dvh] sm:max-h-[82vh]"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        >
          <div
            class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex items-center justify-between gap-3 shrink-0"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]/70' : 'border-slate-100 bg-slate-50/80'"
          >
            <div class="min-w-0">
              <h3 class="text-xs sm:text-sm font-black uppercase tracking-wider truncate">Rozlicz dowolne zlecenie</h3>
              <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 mt-0.5 truncate">Nie musisz czekać na zamknięcie zgłoszenia przez Axon Connect.</p>
            </div>
            <button
              type="button"
              @click="showQuickPickModal = false"
              class="w-9 h-9 rounded-xl border flex items-center justify-center text-slate-400 hover:text-red-500 cursor-pointer shrink-0"
              :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-white'"
            >✕</button>
          </div>

          <div class="p-3.5 sm:p-4 border-b shrink-0" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <input
              v-model="quickPickQuery"
              type="search"
              inputmode="search"
              placeholder="Wpisz nr AC, QP-XXX-001, stację QP lub klienta..."
              class="w-full h-10 px-4 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'border-slate-700 bg-[#0b1120] text-slate-100' : 'border-slate-200 bg-slate-50 focus:bg-white text-slate-800'"
            />
          </div>

          <div
            class="flex-1 overflow-y-auto billings-custom-scrollbar divide-y p-2"
            :class="isDark ? 'divide-slate-800' : 'divide-slate-200/80'"
            :style="!quickPickQuery.trim() ? 'padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px));' : ''"
          >
            <div v-if="quickPickCandidates.length === 0" class="py-10 px-4 text-center text-xs font-bold text-slate-400">
              Brak pasujących zgłoszeń — wpisz numer ręcznie powyżej, aby utworzyć rozliczenie.
            </div>
            <div
              v-for="(cand, cIdx) in quickPickCandidates"
              :key="cand.key"
              @click="startSettlementForCandidate(cand)"
              class="p-3 rounded-xl hover:bg-[var(--acc-soft)] transition-colors cursor-pointer flex items-center justify-between gap-3 group"
              :class="isDark ? (cIdx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800') : (cIdx % 2 === 0 ? 'bg-white' : 'bg-slate-200/60')"
            >
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <span class="font-mono font-black text-xs group-hover:text-[var(--acc)]">#{{ cand.code }}</span>
                  <span
                    class="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border"
                    :class="isDark ? 'bg-[#0b1120] text-slate-300 border-slate-700' : 'bg-white text-slate-700 border-slate-200'"
                  >
                    {{ cand.qp }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-md border text-[9.5px] font-black uppercase"
                    :class="isDark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'"
                  >
                    {{ cand.status }}
                  </span>
                </div>
                <div class="text-[11px] font-semibold text-slate-400 truncate mt-0.5">{{ cand.client }} • {{ cand.city }}</div>
              </div>
              <span
                class="px-3 py-1.5 rounded-lg border group-hover:bg-[var(--acc)] group-hover:text-white group-hover:border-[var(--acc)] text-[10px] font-black uppercase tracking-wider shrink-0 transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                Rozlicz →
              </span>
            </div>
          </div>

          <div
            v-if="quickPickQuery.trim()"
            class="px-4 sm:px-5 py-3.5 border-t flex items-center justify-between gap-3 shrink-0"
            :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-100'"
            style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
          >
            <span class="text-xs font-bold text-slate-400 truncate">
              Nowe dla: <strong class="font-mono" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ quickPickQuery.trim() }}</strong>
            </span>
            <button
              type="button"
              @click="startManualAdHocSettlement"
              class="px-4 py-2 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shrink-0 cursor-pointer"
            >
              Utwórz ręcznie
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import {
  useBillingsStore,
  BILLINGS_UI_KEY,
  normalizeBillingItem,
  formatVisitCanonicalLine,
  parseSafeBillingMoney
} from '../../stores/useBillingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { isChannelBusy, useModalIntelligence } from '../../composables/useModalIntelligence'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import SkeletonCard from '../../common/SkeletonCard.vue'
import BillingsList from './BillingsList.vue'

import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import SettlementModal from '../../modals/SettlementModal.vue'

const store = useBillingsStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()
const { checkBillingSearch } = useSearchFilters()

const {
  isDark,
  canManage,
  activeAccentHex,
  accentCssVars,
  effectWrapperClass,
  hexWithAlpha
} = useModalIntelligence()

const isColDropdownOpen = ref(false)
const isQuickFilterOpen = ref(false)
const selectedIds = ref([])
const currentSort = ref({ col: 'closed_date', dir: 'desc' })
const toast = ref({ show: false, msg: '' })
const openAccordions = ref([])
const hasRestoredAccordions = ref(false)
const draggedMenuColIdx = ref(null)
const draggedHeaderIdx = ref(null)

const showToast = (msg, duration = 2500) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const showSettlementModal = ref(false)
const selectedTicketIdForSettlement = ref(null)

const showQuickPickModal = ref(false)
const quickPickQuery = ref('')

const activeBillingMode = ref('ALL') // 'ALL' | 'EEP' | 'EKOEN'
const quickBillingFilter = ref('ALL')

const mobileBillingSearchText = computed({
  get: () => store.searchQueriesMain?.[0]?.text || '',
  set: (val) => {
    if (!Array.isArray(store.searchQueriesMain) || store.searchQueriesMain.length === 0) {
      store.searchQueriesMain = [{ id: 'tq_' + Date.now(), logic: 'AND', text: val }]
    } else {
      store.searchQueriesMain[0].text = val
    }
  }
})

const clearMobileBillingSearch = () => {
  store.searchQueriesMain = [{ id: 'tq_' + Date.now(), logic: 'AND', text: '' }]
}

const MOBILE_BILLING_TAB_LABELS = {
  ALL: 'Do rozliczenia',
  SETTLED_ONLY: 'Rozliczone'
}

const mobileKpiPills = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && !t.isHidden && t.filter !== 'GROUP' && !String(t.id).startsWith('TECH_'))
    .map(t => ({
      ...t,
      mobileLabel: MOBILE_BILLING_TAB_LABELS[t.id] || t.name
    }))
)

const mobilePrelimCount = computed(() =>
  quickFilterOptions.value.find(o => o.id === 'PRELIM')?.count || 0
)

const handleBillingsMobileBack = (e) => {
  if (showSettlementModal.value || confirmModal.value.show) return
  if (showQuickPickModal.value) { e.preventDefault(); showQuickPickModal.value = false; return }
  if (showTabModal.value) { e.preventDefault(); showTabModal.value = false; return }
  if (isQuickFilterOpen.value || isColDropdownOpen.value) {
    e.preventDefault()
    closeAllDropdowns()
  }
}

const columns = ref([
  { id: 'selection', label: '', visible: true, locked: true, sortable: false, width: '40px' },
  { id: 'status', label: 'STATUS', visible: true, sortable: true, width: '150px' },
  { id: 'ticket_id', label: 'NR ZGŁOSZENIA', visible: true, sortable: true, width: '122px' },
  { id: 'station', label: 'STACJA / KLIENT', visible: true, sortable: true, width: 'auto' },
  { id: 'closed_date', label: 'DATA REALIZACJI', visible: true, sortable: true, width: '132px' },
  { id: 'technician', label: 'OSTATNI TECHNIK', visible: true, sortable: true, width: '155px' },
  { id: 'details', label: 'ZAKRES / LOGISTYKA', visible: true, sortable: false, width: 'auto' },
  { id: 'amount', label: 'KWOTA / TRYB', visible: true, sortable: true, width: '174px' },
  { id: 'actions', label: 'AKCJE', visible: true, locked: true, sortable: false, width: '116px' }
])

const visibleColumns = computed(() => columns.value.filter(c => c.visible))

const parseSingleDateToken = (rawToken) => {
  if (!rawToken) return null
  if (rawToken instanceof Date) return isNaN(rawToken.getTime()) ? null : rawToken
  const clean = String(rawToken).replace(/\([^)]*\)/g, '').trim()
  if (!clean || clean === '-' || clean.toLowerCase() === 'brak daty') return null

  const mIso = clean.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
  if (mIso) {
    const d = new Date(parseInt(mIso[1], 10), parseInt(mIso[2], 10) - 1, parseInt(mIso[3], 10), 12, 0, 0)
    return isNaN(d.getTime()) ? null : d
  }

  const mPl = clean.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/)
  if (mPl) {
    const d = new Date(parseInt(mPl[3], 10), parseInt(mPl[2], 10) - 1, parseInt(mPl[1], 10), 12, 0, 0)
    return isNaN(d.getTime()) ? null : d
  }

  const direct = new Date(clean)
  return isNaN(direct.getTime()) ? null : direct
}

const parseFlexibleDateObj = (rawDate) => {
  if (!rawDate || rawDate === '-' || rawDate === 'Brak daty') return null
  if (rawDate instanceof Date) return isNaN(rawDate.getTime()) ? null : rawDate

  const tokens = String(rawDate).split(/[,;\n|]+/).map(s => s.trim()).filter(Boolean)
  let latest = null
  for (let i = 0; i < tokens.length; i++) {
    const parsed = parseSingleDateToken(tokens[i])
    if (parsed && (!latest || parsed.getTime() >= latest.getTime())) {
      latest = parsed
    }
  }
  return latest || parseSingleDateToken(rawDate)
}

const toLocalIsoDateStr = (d) => {
  if (!d || isNaN(d.getTime())) return ''
  const pad = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// ============================================================================
// ZBUFOROWANY INDEKS METADANYCH BILINGOWYCH O(1) (ZERO POWTÓRNYCH PARSOWAŃ)
// ============================================================================
const computeBillingMetaRaw = (item) => {
  let sd = item?.saved_data
  if (typeof sd === 'string') {
    try { sd = JSON.parse(sd) } catch (_) { sd = null }
  }
  const dispId = String(item?.ticket_id || item?.id || '').toUpperCase().trim()
  const eurRaw = parseSafeBillingMoney(item?.total_eur ?? sd?.total_eur)
  const plnRaw = parseSafeBillingMoney(item?.total_pln ?? sd?.total_pln)
  const intPlnRaw = parseSafeBillingMoney(item?.internal_cost_pln ?? sd?.internal_cost_pln)

  const rawMode = String(item?.settlement_mode || sd?.settlement_mode || '').toUpperCase()
  const mode = rawMode === 'EKOEN' || (eurRaw === 0 && (plnRaw > 0 || intPlnRaw > 0)) || (!rawMode && /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/.test(dispId))
    ? 'EKOEN'
    : 'EEP'

  const explicitState = String(item?.billing_state || sd?.billing_state || '').toUpperCase()
  const isExplicitSettled = explicitState === 'SETTLED' || explicitState === 'CORRECTED'

  const combinedStatusText = [
    item?.billing_state,
    sd?.billing_state,
    item?.billing_status,
    sd?.status_rozliczenia,
    sd?.ticket_status,
    item?.ticket_status,
    item?.status
  ].filter(Boolean).join(' | ').toUpperCase()

  const isWstepne = !isExplicitSettled && (
    explicitState === 'PRE_SETTLED' ||
    combinedStatusText.includes('WSTĘPN') ||
    combinedStatusText.includes('WSTEPN')
  )

  const eur = mode === 'EEP' ? eurRaw : 0
  const orderCostEur = mode === 'EEP' ? parseSafeBillingMoney(item?.order_cost_eur ?? sd?.order_cost_eur) : 0
  const pln = mode === 'EKOEN' ? plnRaw : 0
  const internalPln = mode === 'EKOEN' ? intPlnRaw : 0
  const laborPln = mode === 'EKOEN' ? parseSafeBillingMoney(item?.labor_cost_pln ?? sd?.labor_cost_pln) : 0

  const hasExplicitSettledFlag =
    isExplicitSettled ||
    combinedStatusText.includes('POPRAWION') ||
    (combinedStatusText.includes('ROZLICZON') && !combinedStatusText.includes('NIEROZLICZON') && !isWstepne)

  const hasSavedMoney = (eur > 0 || pln > 0 || internalPln > 0) && !isWstepne
  const isSettled = Boolean((hasExplicitSettledFlag || hasSavedMoney) && !isWstepne)

  const visits = Array.isArray(sd?.visits_array) ? sd.visits_array : []
  let latestVisitDateObj = null
  let lastVisitTech = ''
  const allTechsSet = new Set()

  if (item?.technician) allTechsSet.add(String(item.technician).trim())
  if (sd?.tech) allTechsSet.add(String(sd.tech).trim())

  visits.forEach(v => {
    const vTech = String(v?.tech || '').trim()
    if (vTech) {
      allTechsSet.add(vTech)
      lastVisitTech = vTech
    }
    const vd = parseFlexibleDateObj(v?.date)
    if (vd && (!latestVisitDateObj || vd.getTime() >= latestVisitDateObj.getTime())) {
      latestVisitDateObj = vd
      if (vTech) lastVisitTech = vTech
    }
  })

  const fallbackRawDate =
    sd?.date ||
    item?.date ||
    item?.closed_date ||
    item?.date_closed ||
    item?.end_datetime ||
    item?.updated_at ||
    item?.created_at ||
    item?.start_datetime ||
    ''

  const parsedDateObj = latestVisitDateObj || parseFlexibleDateObj(fallbackRawDate)
  const effectiveIsoDate = toLocalIsoDateStr(parsedDateObj)
  const effectiveRawDate = effectiveIsoDate || fallbackRawDate
  const effectiveTimeMs = parsedDateObj ? parsedDateObj.getTime() : 0

  const invoiceIssued = String(sd?.invoice_issued || 'NIE').toUpperCase() === 'TAK'
  const revisit = String(sd?.status_revisit || '').toUpperCase() === 'TAK' ||
    visits.some(v => Boolean(v.status_revisit))

  return {
    sd, mode, isWstepne, isSettled,
    eur, orderCostEur, pln, internalPln, laborPln,
    effectiveRawDate, effectiveIsoDate, parsedDateObj, effectiveTimeMs,
    lastVisitTech, allTechsStr: Array.from(allTechsSet).filter(Boolean).join(', '),
    invoiceIssued, revisit
  }
}

const billingMetaCache = computed(() => {
  const map = new WeakMap()
  ;(store.billings || []).forEach(it => {
    if (it && typeof it === 'object') {
      map.set(it, computeBillingMetaRaw(it))
    }
  })
  return map
})

const parseBillingMeta = (item) =>
  (item && billingMetaCache.value.get(item)) || computeBillingMetaRaw(item)

const normalizeAndSyncBillingsPool = () => {
  if (!Array.isArray(store.billings)) return

  const byCode = new Map()
  store.billings.forEach(item => {
    const rawItems = String(item?.items_str || item?.saved_data?.items_str || '').trim()
    const hasVisits = Array.isArray(item?.saved_data?.visits_array) && item.saved_data.visits_array.length > 0
    if (rawItems && !hasVisits) {
      const healed = normalizeBillingItem(item, store.pricelists || {})
      if (healed) Object.assign(item, healed)
    }

    const meta = computeBillingMetaRaw(item)
    if (meta.isSettled && item.billing_state !== 'SETTLED' && item.billing_state !== 'CORRECTED') {
      item.billing_state = 'SETTLED'
      item.status = 'Rozliczone'
      item.ticket_status = 'Rozliczone'
    } else if (meta.isWstepne && item.billing_state !== 'PRE_SETTLED') {
      item.billing_state = 'PRE_SETTLED'
    }
    if (meta.effectiveIsoDate) {
      item.closed_date = meta.effectiveIsoDate
    } else if (meta.effectiveRawDate && (!item.closed_date || item.closed_date === '-' || item.closed_date === 'Brak daty')) {
      item.closed_date = meta.effectiveRawDate
    }
    if (meta.lastVisitTech) {
      item.technician = meta.lastVisitTech
    }
    const key = String(item.ticket_id || item.id || '').replace(/^#/, '').trim().toLowerCase()
    if (key) byCode.set(key, item)
  })

  let addedAny = false
  ;(ticketsStore.tickets || []).forEach(t => {
    const workSt = String(t.ticket_status || '').toLowerCase()
    const settSt = String(t.settlement_status || '').toLowerCase()
    const isReadyOrSettled =
      workSt.includes('wykonano') ||
      workSt.includes('rozlicz') ||
      workSt.includes('poprawion') ||
      Boolean(settSt)

    if (!isReadyOrSettled) return

    const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').trim()
    const key = code.replace(/^#/, '').toLowerCase()
    if (!key || byCode.has(key)) return

    const shortQp = String(t.qp_id || t.station_id || '').split('-').slice(0, 2).join('-')
    const isAlreadySettled = (workSt.includes('rozliczone') && !workSt.includes('wstępnie') && !workSt.includes('nierozliczone')) || settSt.includes('rozlicz')
    const isPrelim = workSt.includes('wstępnie') || workSt.includes('wstepnie')

    const injected = normalizeBillingItem({
      id: t.id || code,
      ticket_id: code,
      client: t.client || 'EKOEN',
      qp: shortQp || t.qp_id || 'Brak stacji',
      technician: t.technician_id || '',
      technician_id: t.technician_id || '',
      closed_date: t.updated_at || t.created_at || new Date().toISOString().slice(0, 10),
      created_at: t.created_at || '',
      billing_state: isAlreadySettled ? 'SETTLED' : (isPrelim ? 'PRE_SETTLED' : 'UNSETTLED'),
      status: isAlreadySettled ? 'Rozliczone' : (isPrelim ? 'Wstępnie rozliczone' : 'Do rozliczenia'),
      ticket_status: t.ticket_status || 'Wykonano',
      report_url: t.report_url || '',
      raw_diagnoza: t.raw_diagnoza || '',
      notes: t.notes || '',
      saved_data: t.saved_data || {
        raw_diagnoza: t.raw_diagnoza || '',
        notes: t.notes || '',
        parts_str: t.parts_str || '',
        report_url: t.report_url || ''
      }
    }, store.pricelists || {})

    if (injected) {
      store.billings.unshift(injected)
      addedAny = true
    }
  })

  if (addedAny) {
    store.billings = [...store.billings]
  }
}

const checkBillingSearchEnhanced = (item, queryStr) => {
  const rawQ = String(queryStr?.text ?? queryStr ?? '').trim()
  const meta = parseBillingMeta(item)

  if (rawQ.startsWith('#') && rawQ.length > 1) {
    const exactNeedle = rawQ.slice(1).trim().toLowerCase()
    return [
      item?.ticket_id,
      item?.id,
      item?.ticket_code,
      meta.sd?.ticket_id,
      meta.sd?.eko_id,
      meta.sd?.offer_number
    ]
      .filter(Boolean)
      .some(val =>
        String(val)
          .split(/[,;\s]+/)
          .map(s => s.replace(/^#/, '').trim().toLowerCase())
          .includes(exactNeedle)
      )
  }

  const qUp = rawQ.toUpperCase()
  if (qUp === 'STATUS:ROZLICZONE' || qUp === 'SETTLED') return meta.isSettled
  if (qUp === 'STATUS:DO ROZLICZENIA' || qUp === 'UNSETTLED') return !meta.isSettled

  const visits = Array.isArray(meta.sd?.visits_array) ? meta.sd.visits_array : []
  const canonicalScope = visits.length > 0
    ? visits.map((v, idx) => formatVisitCanonicalLine(v, idx, meta.mode)).join(' | ')
    : ''
  const combinedItemsStr = [item.items_str, meta.sd?.items_str, canonicalScope].filter(Boolean).join(' | ')

  const searchableItem = {
    ...item,
    technician: meta.allTechsStr || item.technician,
    items_str: combinedItemsStr
  }
  return checkBillingSearch(searchableItem, rawQ)
}

store.getBaseList = () => store.billings
store.duplicateIds = []

const { filteredBaseList, tabCounts } = useSmartKpiFilters(store, checkBillingSearchEnhanced)

const modeScopedBaseList = computed(() => {
  return filteredBaseList.value.filter(item => {
    const meta = parseBillingMeta(item)
    if (!meta.isSettled && !meta.isWstepne && (item.billing_state === 'NEW' || item.status === 'Nowe' || item.ticket_status === 'Nowe')) {
      return false
    }
    if (activeBillingMode.value === 'EEP' && meta.mode !== 'EEP') return false
    if (activeBillingMode.value === 'EKOEN' && meta.mode !== 'EKOEN') return false
    return true
  })
})

const validBillingsCount = computed(() =>
  (store.billings || []).filter(item => {
    const meta = parseBillingMeta(item)
    return meta.isSettled || meta.isWstepne || !(item.billing_state === 'NEW' || item.status === 'Nowe' || item.ticket_status === 'Nowe')
  }).length
)

const quickFilterOptions = computed(() => {
  const list = modeScopedBaseList.value
  let settled = 0, unsettled = 0, prelim = 0, unbilledPln = 0, invoicedPln = 0, revisit = 0
  list.forEach(it => {
    const m = parseBillingMeta(it)
    if (m.isSettled) settled++
    else unsettled++
    if (m.isWstepne) prelim++
    if (m.mode === 'EKOEN' && m.pln > 0 && !m.invoiceIssued) unbilledPln++
    if (m.mode === 'EKOEN' && m.invoiceIssued) invoicedPln++
    if (m.revisit) revisit++
  })

  return [
    { id: 'ALL', label: 'Wszystkie pozycje', count: list.length },
    { id: 'UNSETTLED_ONLY', label: 'Do rozliczenia', count: unsettled },
    { id: 'SETTLED_ONLY', label: 'Rozliczone przez nas', count: settled },
    { id: 'PRELIM', label: 'Wstępne (Do weryfikacji)', count: prelim },
    { id: 'UNBILLED_PLN', label: 'EKOEN bez faktury (FV: NIE)', count: unbilledPln },
    { id: 'INVOICED_PLN', label: 'EKOEN zafakturowane (FV: TAK)', count: invoicedPln },
    { id: 'REVISIT', label: 'Wymagana ponowna wizyta', count: revisit }
  ]
})

const activeQuickFilterLabel = computed(() => {
  if (quickBillingFilter.value === 'ALL') return 'Filtr statusu'
  return quickFilterOptions.value.find(o => o.id === quickBillingFilter.value)?.label || 'Filtr aktywny'
})

const selectQuickFilter = (filterId) => {
  quickBillingFilter.value = filterId
  isQuickFilterOpen.value = false
  persistBillingsUiConfig()
}

const switchBillingMode = (mode) => {
  activeBillingMode.value = mode
  persistBillingsUiConfig()
}

const filteredBillings = computed(() => {
  const base = modeScopedBaseList.value.filter(item => {
    const meta = parseBillingMeta(item)
    if (quickBillingFilter.value === 'SETTLED_ONLY') return meta.isSettled
    if (quickBillingFilter.value === 'UNSETTLED_ONLY') return !meta.isSettled
    if (quickBillingFilter.value === 'PRELIM') return meta.isWstepne
    if (quickBillingFilter.value === 'UNBILLED_PLN') return meta.mode === 'EKOEN' && !meta.invoiceIssued && meta.pln > 0
    if (quickBillingFilter.value === 'INVOICED_PLN') return meta.mode === 'EKOEN' && meta.invoiceIssued
    if (quickBillingFilter.value === 'REVISIT') return meta.revisit
    return true
  })

  if (currentSort.value.col) {
    const col = currentSort.value.col
    const dir = currentSort.value.dir
    const rate = Number(store.nbpRate) || 4.3

    return [...base].sort((a, b) => {
      if (col === 'closed_date') {
        const dA = parseBillingMeta(a).effectiveTimeMs
        const dB = parseBillingMeta(b).effectiveTimeMs
        return dir === 'asc' ? dA - dB : dB - dA
      }
      if (col === 'amount') {
        const mA = parseBillingMeta(a)
        const mB = parseBillingMeta(b)
        const vA = mA.mode === 'EKOEN' ? mA.pln : mA.eur * rate
        const vB = mB.mode === 'EKOEN' ? mB.pln : mB.eur * rate
        return dir === 'asc' ? vA - vB : vB - vA
      }

      const valA = col === 'station' ? (a.qp || '') : (a[col] || '')
      const valB = col === 'station' ? (b.qp || '') : (b[col] || '')
      return String(valA).localeCompare(String(valB), 'pl', { numeric: true }) * (dir === 'asc' ? 1 : -1)
    })
  }

  return base
})

const groupedBillings = computed(() => {
  const groups = {}
  const monthNames = ['Styczeń', 'Luty', 'Marzec', 'Kwiecień', 'Maj', 'Czerwiec', 'Lipiec', 'Sierpień', 'Wrzesień', 'Październik', 'Listopad', 'Grudzień']
  const rate = Number(store.nbpRate) || 4.30

  filteredBillings.value.forEach(item => {
    const meta = parseBillingMeta(item)
    let sortKey = '9999-99'
    let label = 'BIEŻĄCE DO ROZLICZENIA (Brak daty realizacji)'

    if (meta.isWstepne) {
      sortKey = '9999-98'
      label = 'WSTĘPNIE ROZLICZONE (Do weryfikacji)'
    } else if (meta.parsedDateObj) {
      const d = meta.parsedDateObj
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      sortKey = `${y}-${m}`
      label = `${monthNames[d.getMonth()]} ${y}`
    }

    if (!groups[sortKey]) {
      groups[sortKey] = {
        key: sortKey,
        label,
        items: [],
        settledCount: 0,
        totalEur: 0,
        eepEur: 0,
        ekoenPln: 0,
        prelimEur: 0,
        prelimPln: 0
      }
    }

    groups[sortKey].items.push(item)

    if (meta.isSettled) {
      groups[sortKey].settledCount++
      if (meta.mode === 'EKOEN') {
        groups[sortKey].ekoenPln += meta.pln
        groups[sortKey].totalEur += (meta.pln / rate)
      } else {
        groups[sortKey].eepEur += meta.eur
        groups[sortKey].totalEur += meta.eur
      }
    } else if (meta.isWstepne) {
      if (meta.mode === 'EKOEN') {
        groups[sortKey].prelimPln += meta.pln
        groups[sortKey].totalEur += (meta.pln / rate)
      } else {
        groups[sortKey].prelimEur += meta.eur
        groups[sortKey].totalEur += meta.eur
      }
    }
  })

  return Object.values(groups).sort((a, b) => b.key.localeCompare(a.key))
})

// Automatyczne otwarcie akordeonu przy pierwszym wejściu oraz przy skoku po #ID zlecenia
watch(groupedBillings, (groups) => {
  if (groups.length === 0) return
  const firstQuery = String(store.searchQueriesMain?.[0]?.text || '').trim()
  if (firstQuery.startsWith('#')) {
    const missingKeys = groups.map(g => g.key).filter(k => !openAccordions.value.includes(k))
    if (missingKeys.length > 0) {
      openAccordions.value = [...openAccordions.value, ...missingKeys]
    }
    hasRestoredAccordions.value = true
    return
  }
  if (!hasRestoredAccordions.value && openAccordions.value.length === 0) {
    openAccordions.value = [groups[0].key]
    hasRestoredAccordions.value = true
  }
}, { immediate: true })

const areAllGroupsOpen = computed(() =>
  groupedBillings.value.length > 0 &&
  groupedBillings.value.every(g => openAccordions.value.includes(g.key))
)

const toggleExpandAllGroups = () => {
  openAccordions.value = areAllGroupsOpen.value ? [] : groupedBillings.value.map(g => g.key)
  hasRestoredAccordions.value = true
  persistBillingsUiConfig()
}

const financialSummary = computed(() => {
  let eepEurSettled = 0
  let eepEurPrelim = 0
  let ekoenPlnSettled = 0
  let unbilledPlnCount = 0
  let internalPlnTotal = 0
  let orderCostEurTotal = 0
  let laborPlnTotal = 0

  filteredBillings.value.forEach(item => {
    const m = parseBillingMeta(item)
    if (m.mode === 'EEP') {
      if (m.isSettled) eepEurSettled += m.eur
      else if (m.isWstepne) eepEurPrelim += m.eur
      if (m.isSettled || m.isWstepne) orderCostEurTotal += m.orderCostEur
    } else {
      if (m.isSettled) ekoenPlnSettled += m.pln
      if ((m.isSettled || m.isWstepne) && m.pln > 0 && !m.invoiceIssued) unbilledPlnCount++
      if (m.isSettled || m.isWstepne) {
        internalPlnTotal += m.internalPln
        laborPlnTotal += m.laborPln
      }
    }
  })

  const rate = Number(store.nbpRate) || 4.30
  return {
    eepEurSettled,
    eepEurPrelim,
    ekoenPlnSettled,
    unbilledPlnCount,
    internalPlnTotal,
    orderCostEurTotal,
    laborPlnTotal,
    combinedPlnSettled: (eepEurSettled * rate) + ekoenPlnSettled
  }
})

// --- SZYBKI WYBÓR ZLECENIA Z CENTRUM ZGŁOSZEŃ ---
const openQuickPickModal = () => {
  quickPickQuery.value = ''
  showQuickPickModal.value = true
  if ((!ticketsStore.tickets || ticketsStore.tickets.length === 0) && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData(true)
  }
  if ((!scheduleStore.events || scheduleStore.events.length === 0) && scheduleStore.fetchScheduleData) {
    scheduleStore.fetchScheduleData(true)
  }
}

const quickPickCandidates = computed(() => {
  const q = quickPickQuery.value.toLowerCase().trim()
  const list = []
  const seen = new Set()

  ;(ticketsStore.tickets || []).forEach(t => {
    const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').trim()
    if (!code || seen.has(code.toLowerCase())) return
    seen.add(code.toLowerCase())

    const shortQp = String(t.qp_id || t.station_id || '-').split('-').slice(0, 2).join('-')
    const hay = `${code} ${shortQp} ${t.client || ''} ${t.city || ''} ${t.ticket_status || ''}`.toLowerCase()
    if (q && !hay.includes(q)) return

    list.push({
      key: code,
      raw: t,
      code,
      qp: shortQp,
      client: t.client || 'EKOEN',
      city: t.city || t.address || '-',
      status: t.ticket_status || t.status || 'Otwarte'
    })
  })

  return list.slice(0, 25)
})

const startSettlementForCandidate = (cand) => {
  showQuickPickModal.value = false
  const t = cand.raw
  const existing = store.billings.find(b =>
    String(b.ticket_id || '').toLowerCase() === cand.code.toLowerCase() ||
    String(b.id || '').toLowerCase() === String(t.id || '').toLowerCase()
  )
  if (!existing) {
    store.billings.unshift({
      id: t.id || cand.code,
      ticket_id: cand.code,
      client: cand.client,
      qp: cand.qp,
      technician: t.technician_id || '',
      technician_id: t.technician_id || '',
      closed_date: new Date().toISOString().slice(0, 10),
      billing_state: 'UNSETTLED',
      status: 'Do rozliczenia',
      ticket_status: t.ticket_status || 'W realizacji',
      report_url: t.report_url || '',
      raw_diagnoza: t.raw_diagnoza || '',
      notes: t.notes || '',
      saved_data: {
        raw_diagnoza: t.raw_diagnoza || '',
        notes: t.notes || '',
        report_url: t.report_url || ''
      }
    })
  }
  openSettlementModal(existing ? existing.id : (t.id || cand.code))
}

const startManualAdHocSettlement = () => {
  const code = quickPickQuery.value.trim()
  if (!code) return
  showQuickPickModal.value = false
  const existing = store.billings.find(b => String(b.ticket_id || b.id || '').toLowerCase() === code.toLowerCase())
  if (!existing) {
    const isEko = /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/i.test(code)
    store.billings.unshift({
      id: code,
      ticket_id: code,
      client: isEko ? 'EKOEN' : '',
      qp: 'QP-',
      technician: '',
      closed_date: new Date().toISOString().slice(0, 10),
      billing_state: 'UNSETTLED',
      status: 'Do rozliczenia',
      ticket_status: 'Do rozliczenia',
      settlement_mode: isEko ? 'EKOEN' : 'EEP',
      saved_data: {}
    })
  }
  openSettlementModal(existing ? existing.id : code)
}

// --- AKCJE INTERFEJSU I CHMURA USTAWIEŃ ---
const closeAllDropdowns = () => {
  isColDropdownOpen.value = false
  isQuickFilterOpen.value = false
}

const sortBy = (colId) => {
  if (currentSort.value.col === colId) currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  else { currentSort.value.col = colId; currentSort.value.dir = 'asc' }
  persistBillingsUiConfig()
}

const toggleAccordion = (key) => {
  if (openAccordions.value.includes(key)) openAccordions.value = openAccordions.value.filter(k => k !== key)
  else openAccordions.value.push(key)
  hasRestoredAccordions.value = true
  persistBillingsUiConfig()
}

const toggleCurrency = (key) => {
  const current = store.groupCurrency[key] || 'EUR'
  store.groupCurrency[key] = current === 'EUR' ? 'PLN' : 'EUR'
  persistBillingsUiConfig()
}

const toggleSelectAllInGroup = (group) => {
  const allMatch = group.items.length > 0 && group.items.every(i => selectedIds.value.includes(i.id))
  if (allMatch) group.items.forEach(i => { selectedIds.value = selectedIds.value.filter(id => id !== i.id) })
  else group.items.forEach(i => { if (!selectedIds.value.includes(i.id)) selectedIds.value.push(i.id) })
}

const toggleSelectOne = (id) => {
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter(x => x !== id)
  else selectedIds.value.push(id)
}

const copyValue = (val) => {
  if (!val || val === '-' || !String(val).trim()) return
  navigator.clipboard?.writeText(String(val)).then(() => {
    showToast('Skopiowano do schowka!', 2000)
  })
}

const massDelete = () => {
  confirmModal.value = {
    show: true,
    message: `Usunąć zaznaczone zgłoszenia (${selectedIds.value.length}) z rozliczeń?`,
    onConfirm: () => {
      selectedIds.value.forEach(id => {
        store.deleteBilling(id, (err) => {
          showToast(`Cofnięto usunięcie: ${err?.message || err}`, 3400)
        })
      })
      selectedIds.value = []
      showToast('Zgłoszenia usunięte z bilingu.')
    }
  }
}

// ===============================================
// OBSŁUGA MODALA ROZLICZEŃ (0ms FIFO PRZEZ STORE)
// ===============================================
const openSettlementModal = (id) => {
  selectedTicketIdForSettlement.value = id
  showSettlementModal.value = true
}

const saveSettlement = (payload) => {
  showSettlementModal.value = false
  store.saveSettlementToCloud(
    payload,
    () => showToast(payload.is_deleted ? 'Wyczyszczono rozliczenie!' : `Zapisano (${payload.ticket_status})!`),
    (err) => showToast(`Cofnięto zapis bilingu: ${err?.message || err}`, 3500)
  )
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

// --- SPÓJNA PAMIĘĆ UI ZE STORE'EM ---
const DEFAULT_BILLINGS_COLS = JSON.parse(JSON.stringify(columns.value))
const BILLINGS_COLS_SCHEMA_VERSION = 2

const loadBillingsUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(BILLINGS_UI_KEY) || '{}') || {}
    if (Array.isArray(saved.cols_billings) && saved.cols_billings.length > 0) {
      const isCurrentSchema = saved.schemaVersion === BILLINGS_COLS_SCHEMA_VERSION
      const merged = saved.cols_billings
        .map(sc => {
          const def = DEFAULT_BILLINGS_COLS.find(d => d.id === sc.id)
          if (!def) return null
          return {
            ...def,
            visible: sc.visible !== undefined ? sc.visible : def.visible,
            width: isCurrentSchema && sc.width ? sc.width : def.width
          }
        })
        .filter(Boolean)
      DEFAULT_BILLINGS_COLS.forEach(def => {
        if (!merged.some(m => m.id === def.id)) {
          const actIdx = merged.findIndex(c => c.id === 'actions')
          if (actIdx > -1) merged.splice(actIdx, 0, { ...def })
          else merged.push({ ...def })
        }
      })
      columns.value = merged
    }
    if (saved.active_mode) activeBillingMode.value = saved.active_mode
    if (saved.quick_filter) quickBillingFilter.value = saved.quick_filter
    if (saved.sort_billings && saved.sort_billings.col) currentSort.value = saved.sort_billings
    if (Array.isArray(saved.open_accordions)) {
      openAccordions.value = saved.open_accordions
      hasRestoredAccordions.value = true
    }
    store.loadTabsConfiguration()
  } catch (_) {}
}

const persistBillingsUiConfig = () => {
  store.saveTabsConfiguration({
    schemaVersion: BILLINGS_COLS_SCHEMA_VERSION,
    cols_billings: columns.value,
    active_mode: activeBillingMode.value,
    quick_filter: quickBillingFilter.value,
    sort_billings: currentSort.value,
    open_accordions: openAccordions.value
  })
}

const saveColumnsConfig = () => persistBillingsUiConfig()

const onMenuColDrop = (targetIdx) => {
  if (draggedMenuColIdx.value === null || draggedMenuColIdx.value === targetIdx) return
  const moved = columns.value.splice(draggedMenuColIdx.value, 1)[0]
  columns.value.splice(targetIdx, 0, moved)
  draggedMenuColIdx.value = null
  saveColumnsConfig()
}

const onHeaderDrop = (targetIdx) => {
  if (draggedHeaderIdx.value === null || draggedHeaderIdx.value === targetIdx) return
  const draggedColId = visibleColumns.value[draggedHeaderIdx.value].id
  const targetColId = visibleColumns.value[targetIdx].id
  if (draggedColId === 'selection' || targetColId === 'selection' || draggedColId === 'actions' || targetColId === 'actions') return

  const realDraggedIdx = columns.value.findIndex(c => c.id === draggedColId)
  const realTargetIdx = columns.value.findIndex(c => c.id === targetColId)
  const moved = columns.value.splice(realDraggedIdx, 1)[0]
  columns.value.splice(realTargetIdx, 0, moved)
  draggedHeaderIdx.value = null
  saveColumnsConfig()
}

const setActiveTab = (filterId) => {
  let current = store.activeTabs ? [...store.activeTabs] : ['ALL']

  if (filterId === 'ALL') {
    current = ['ALL']
  } else {
    current = current.filter(id => id !== 'ALL')
    if (current.includes(filterId)) {
      current = current.filter(id => id !== filterId)
      if (current.length === 0) current = ['ALL']
    } else {
      current.push(filterId)
    }
  }

  store.activeTabs = current
  saveUserConfig()
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: '', color: activeAccentHex.value, iconPreviewBase64: '', selectedIconName: '' }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter !== 'CUSTOM') return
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

const saveUserConfig = () => persistBillingsUiConfig()

watch(activeAccentHex, () => {
  store.syncAccentColorOnTabs()
})

watch(() => [store.billings.length, ticketsStore.tickets.length, Object.keys(store.pricelists || {}).length], () => {
  normalizeAndSyncBillingsPool()
})

watch(() => settingsStore.cloudSyncVersion, () => {
  loadBillingsUiConfig()
})

const consumePendingBillingJump = (evOrPayload = null) => {
  let jmp = evOrPayload?.detail || evOrPayload || null
  if (!jmp) {
    try {
      const raw = localStorage.getItem('EKOEN_BILLINGS_JUMP')
      if (raw) jmp = JSON.parse(raw)
    } catch (_) {}
  }
  if (!jmp) return false
  try { localStorage.removeItem('EKOEN_BILLINGS_JUMP') } catch (_) {}

  const cleanCode = String(jmp.ticketCode || jmp.billingId || '').replace(/^#/, '').trim()
  if (!cleanCode) return false

  activeBillingMode.value = 'ALL'
  quickBillingFilter.value = 'ALL'
  store.activeTabs = ['ALL']
  store.searchQueriesMain = [{ id: 'bq_jmp_' + Date.now(), logic: 'AND', text: `#${cleanCode}` }]

  normalizeAndSyncBillingsPool()
  if (groupedBillings.value.length > 0) {
    openAccordions.value = groupedBillings.value.map(g => g.key)
    hasRestoredAccordions.value = true
  }
  return true
}

let silentBillingsTimer = null

onMounted(() => {
  loadBillingsUiConfig()
  store.syncAccentColorOnTabs()
  consumePendingBillingJump()
  window.addEventListener('ekoen:jump-billing', consumePendingBillingJump)
  window.addEventListener('ekoen:mobile-back', handleBillingsMobileBack)

  store.fetchBillingsData(store.billings?.length > 0)

  if ((!ticketsStore.tickets || ticketsStore.tickets.length === 0) && ticketsStore.fetchTicketsData) {
    ticketsStore.fetchTicketsData(true)
  }
  normalizeAndSyncBillingsPool()

  silentBillingsTimer = setInterval(() => {
    const busy =
      showSettlementModal.value ||
      showQuickPickModal.value ||
      showTabModal.value ||
      confirmModal.value.show ||
      isColDropdownOpen.value ||
      isQuickFilterOpen.value ||
      isChannelBusy('billings')

    if (!busy) {
      store.fetchBillingsData(true)
    }
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('ekoen:jump-billing', consumePendingBillingJump)
  window.removeEventListener('ekoen:mobile-back', handleBillingsMobileBack)
  if (silentBillingsTimer) {
    clearInterval(silentBillingsTimer)
    silentBillingsTimer = null
  }
})
</script>

<style scoped>
.billings-no-scrollbar::-webkit-scrollbar { display: none; }
.billings-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.billings-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.billings-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.billings-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.billings-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }

@keyframes billingsPulse {
  0%, 100% { filter: saturate(1); }
  50% { filter: saturate(1.16) brightness(1.02); }
}
@keyframes billingsBreathe {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.04); }
}
.fx-pulse :deep(.billing-card) { animation: billingsPulse 3.2s ease-in-out infinite; }
.fx-breathe :deep(.billing-card) { animation: billingsBreathe 5s ease-in-out infinite; }
</style>