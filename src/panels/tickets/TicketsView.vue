<template>
  <div
    :style="accentCssVars"
    class="flex flex-col h-full relative z-10 overflow-hidden transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
    @click="closeAllDropdowns"
  >

    <!-- ========================================================================= -->
    <!-- WIDOK STANDARDOWY (v1) + ZAWSZE NA TELEFONIE / TABLECIE (< 1024px)        -->
    <!-- ========================================================================= -->
    <template v-if="isMobileScreen || store.activeModule === 'zgloszenia' || settingsStore.ticketsViewMode === 'v1' || !settingsStore.ticketsViewMode">
      <div class="flex-1 overflow-y-auto overflow-x-hidden ticket-custom-scrollbar" @scroll="handleScroll">

        <!-- 1A. MOBILNY NAGŁÓWEK CENTRUM ZGŁOSZEŃ (< 1024px — PRZYKLEJONY) -->
        <div
          class="lg:hidden sticky top-0 z-40 backdrop-blur-xl border-b px-3.5 pt-3 pb-2.5 space-y-2.5 transition-colors"
          :class="isDark ? 'bg-[#0b1120]/95 border-slate-800/90' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
        >
          <!-- Wiersz 1: Tytuł + Licznik + Przełącznik Zgłoszenia / Axon / Ekoen / Historia + Nowe -->
          <div class="flex items-center justify-between gap-1.5">
            <div class="flex items-center gap-1.5 min-w-0">
              <h1 class="text-sm sm:text-base font-black tracking-tight truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
                {{ store.activeModule === 'zgloszenia' ? 'Weryfikacja' : 'Zlecenia' }}
              </h1>
              <span
                class="px-1.5 py-0.5 rounded-lg text-[9.5px] font-mono font-black border shrink-0"
                :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
              >
                {{ filteredTickets.length + visibleGroupTickets.length }}/{{ baseTicketsCount + moduleGtPool.length }}
              </span>
            </div>

            <div class="flex items-center gap-1 shrink-0">
              <div
                class="flex p-0.5 rounded-xl border overflow-x-auto tickets-no-scrollbar max-w-[235px] sm:max-w-none"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-200/70 border-slate-200'"
              >
                <button
                  v-for="mv in ticketModuleViews"
                  :key="mv.value"
                  type="button"
                  @click="switchModule(mv.value)"
                  class="px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap flex items-center gap-1"
                  :class="store.activeModule === mv.value
                    ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                    : 'text-slate-400'"
                >
                  <span>{{ mv.shortLabel || mv.label }}</span>
                  <span
                    v-if="mv.badge > 0"
                    class="px-1 rounded-full bg-rose-500 text-white text-[8px] font-mono leading-tight"
                  >
                    {{ mv.badge }}
                  </span>
                </button>
              </div>

              <button
                v-if="canDeleteRecords && selectedIds.length > 0 && store.activeModule !== 'zgloszenia'"
                type="button"
                @click="massDelete"
                class="h-8 px-2 rounded-xl border text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer"
                :class="isDark ? 'bg-rose-500/20 border-rose-500/40 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-600'"
              >
                <span>Usuń ({{ selectedIds.length }})</span>
              </button>

              <button
                v-if="(store.activeModule === 'ekoen' || store.activeModule === 'zgloszenia') && canCreateAnyTicket"
                type="button"
                @click.stop="openAddTicketModal"
                class="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-[var(--acc)] text-white text-[11px] font-black uppercase flex items-center justify-center gap-1 shadow-sm active:scale-95 transition-transform cursor-pointer"
                :title="store.activeModule === 'zgloszenia' || !canDirectCreateTickets ? 'Nowe zgłoszenie do weryfikacji' : 'Nowe zlecenie serwisowe'"
              >
                <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span class="hidden sm:inline">Nowe</span>
              </button>
            </div>
          </div>

          <!-- Wiersz 2: Szukajka + Filtr Serwisanta (dla ról biurowych) -->
          <div class="flex items-center gap-1.5 relative">
            <div
              class="relative flex-1 min-w-0 flex items-center rounded-xl border h-10 transition-colors focus-within:border-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
            >
              <svg class="w-4 h-4 text-slate-400 ml-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <input
                v-model="mobileTicketSearchText"
                type="search"
                inputmode="search"
                placeholder="Szukaj QP, kodu zlecenia, GT, klienta, miasta..."
                class="w-full h-full pl-2.5 pr-8 bg-transparent border-none text-xs font-bold focus:outline-none"
                :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
              />
              <button
                v-if="mobileTicketSearchText"
                type="button"
                @click="mobileTicketSearchText = ''"
                class="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
              >✕</button>
            </div>

            <div v-if="mobileTicketTechTabs.length > 0" class="relative shrink-0" @click.stop>
              <button
                type="button"
                @click="isMobileTechFilterOpen = !isMobileTechFilterOpen"
                class="h-10 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
                :class="activeMobileTicketTechTabs.length > 0
                  ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
                  : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700 shadow-2xs')"
              >
                <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                <span class="max-w-[92px] truncate">
                  {{ activeMobileTicketTechTabs.length === 1 ? activeMobileTicketTechTabs[0].shortName : (activeMobileTicketTechTabs.length > 1 ? `Tech (${activeMobileTicketTechTabs.length})` : 'Technik') }}
                </span>
              </button>

              <div
                v-if="isMobileTechFilterOpen"
                class="absolute right-0 top-full mt-1.5 w-64 rounded-2xl border shadow-2xl z-[160] p-2.5 animate-fadeIn"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <div class="px-2 pb-2 mb-1.5 border-b flex items-center justify-between" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Filtr serwisanta</span>
                  <button
                    v-if="activeMobileTicketTechTabs.length > 0"
                    type="button"
                    @click="clearMobileTicketTechFilters"
                    class="text-[10px] font-black text-rose-500 cursor-pointer"
                  >
                    Wyczyść
                  </button>
                </div>
                <div class="max-h-64 overflow-y-auto ticket-custom-scrollbar space-y-1">
                  <button
                    v-for="techTab in mobileTicketTechTabs"
                    :key="techTab.id"
                    type="button"
                    @click="toggleMobileTicketTechTab(techTab.id)"
                    class="w-full px-2.5 py-2 rounded-xl text-left text-xs font-extrabold flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    :class="(store.activeTabs || []).includes(techTab.id)
                      ? 'bg-[var(--acc-soft)] text-[var(--acc)]'
                      : (isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700')"
                  >
                    <div class="flex items-center gap-2 min-w-0">
                      <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: techTab.color || '#0ea5e9' }"></span>
                      <span class="truncate">{{ techTab.shortName }}</span>
                    </div>
                    <span class="text-[10px] font-mono font-black opacity-75 shrink-0">{{ tabCounts[techTab.id] || 0 }}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- Wiersz 3: Przewijalne pigułki filtrów KPI na górze -->
          <div class="flex items-center gap-1.5 overflow-x-auto tickets-no-scrollbar pb-0.5 -mx-1 px-1">
            <!-- Szybka pigułka "★ Moje" dla ról biurowych będących też na liście techników -->
            <button
              v-if="myOfficeTechTab"
              type="button"
              @click="toggleMobileTicketTechTab(myOfficeTechTab.id)"
              class="h-8 px-3 rounded-xl border text-[11px] font-black whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
              :class="(store.activeTabs || []).includes(myOfficeTechTab.id)
                ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
                : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700')"
            >
              <span>★ Moje</span>
              <span class="text-[10px] font-mono opacity-85">{{ tabCounts[myOfficeTechTab.id] || 0 }}</span>
            </button>

            <button
              v-for="pill in mobileTicketPills"
              :key="pill.id"
              type="button"
              @click="setActiveTab(pill.id)"
              class="h-8 px-3 rounded-xl border text-[11px] font-extrabold whitespace-nowrap flex items-center gap-1.5 shrink-0 transition-all active:scale-95 cursor-pointer"
              :class="(store.activeTabs || ['ALL']).includes(pill.id)
                ? (pill.isAlert
                  ? 'bg-rose-500 text-white border-rose-500 shadow-xs'
                  : 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs')
                : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
            >
              <span
                v-if="pill.isAlert && (tabCounts[pill.id] || 0) > 0 && !(store.activeTabs || []).includes(pill.id)"
                class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping shrink-0"
              ></span>
              <span>{{ pill.mobileLabel }}</span>
              <span class="text-[10px] font-mono font-black opacity-80">{{ tabCounts[pill.id] || 0 }}</span>
            </button>
          </div>
        </div>

        <!-- 1B. WIDOK DESKTOPOWY NAGŁÓWKA (>= 1024px — BEZ ZMIAN) -->
        <div class="hidden lg:block">
          <UniversalKpi
            title="Centrum Zgłoszeń"
            subtitle="Dyspozytornia zadań operacyjnych i serwisowych."
            :views="ticketModuleViews"
            :activeView="store.activeModule"
            :activeTabs="store.activeTabs"
            :tabs="store.kpiTabs"
            :tabCounts="tabCounts"
            @switch-view="switchModule"
            @select-tab="setActiveTab"
            @edit-tab="editTab"
            @delete-tab="confirmDeleteTab"
            @open-modal="openNewTabModal"
            @reorder-tabs="handleReorderTabs"
            @save-settings="saveUserConfig"
          />

          <UniversalSearch
            :queries="store.searchQueriesMain"
            placeholder="Szukaj po kodzie, statusie, opisie, kliencie..."
            @add-row="store.searchQueriesMain.push({ id: 'tq_' + Date.now(), logic: 'AND', text: '' })"
            @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
          >
            <template #actions>
              <div class="bg-slate-50 border border-slate-200/80 rounded-xl px-4 text-[11px] font-black tracking-wider uppercase text-slate-500 shadow-sm flex items-center gap-2 h-[42px] mr-2">
                <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                WIDOCZNYCH: <span class="text-[#58b347] font-black text-sm ml-1">{{ filteredTickets.length + visibleGroupTickets.length }} / {{ baseTicketsCount + moduleGtPool.length }}</span>
              </div>

              <div v-if="store.activeModule !== 'zgloszenia'" class="relative">
                <button @click.stop="isColDropdownOpen = !isColDropdownOpen" class="bg-white border border-slate-200 text-slate-600 font-extrabold px-4 py-2.5 rounded-xl text-[13px] hover:bg-slate-50 shadow-sm transition-all flex items-center gap-2 h-[42px]">
                  <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18"/></svg> Kolumny
                </button>
                <div v-show="isColDropdownOpen" @click.stop class="absolute right-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl z-[150] p-4">
                  <p class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-3 border-b border-slate-100 pb-2 px-2">WIDOCZNE KOLUMNY</p>
                  <div class="max-h-[320px] overflow-y-auto ticket-custom-scrollbar pr-1">
                    <div v-for="(col, idx) in columns" :key="col.id" v-show="!col.locked"
                         draggable="true"
                         @dragstart="draggedMenuColIdx = idx"
                         @dragover.prevent
                         @drop="onMenuColDrop(idx)"
                         @click.stop="col.visible = !col.visible; saveColumnsConfig()"
                         class="flex items-center gap-3 w-full cursor-pointer px-3 py-2.5 rounded-lg transition-all mb-1 group"
                         :class="col.visible ? 'bg-[#f0f7f1] text-[#58b347]' : 'bg-transparent text-slate-500 hover:bg-slate-50'">
                      <div class="w-1.5 h-6 rounded-full shrink-0 transition-all" :class="col.visible ? 'bg-[#58b347]' : 'bg-transparent'"></div>
                      <span class="text-[11px] font-black uppercase tracking-widest flex-1">{{ col.label }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <button v-if="canDeleteRecords && selectedIds.length > 0" @click="massDelete" class="bg-red-50 text-red-600 border border-red-100 font-extrabold px-4 py-2.5 rounded-xl text-[13px] hover:bg-red-100 shadow-sm transition-all flex items-center gap-2 h-[42px]">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
                Usuń ({{ selectedIds.length }})
              </button>

              <button
                v-if="(store.activeModule === 'ekoen' || store.activeModule === 'zgloszenia') && canCreateAnyTicket"
                @click.stop="openAddTicketModal"
                class="bg-[var(--acc)] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:brightness-95 shadow-md transition-all flex items-center gap-2 h-[42px] cursor-pointer"
              >
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                <span>{{ store.activeModule === 'zgloszenia' || !canDirectCreateTickets ? 'Nowe zgłoszenie' : 'Nowe zlecenie' }}</span>
              </button>
            </template>
          </UniversalSearch>
        </div>

        <!-- PASEK AKTYWNEGO FILTRA ZE SKOKU (Z OFERT LUB HARMONOGRAMU) -->
        <div v-if="store.activeJumpBanner" class="px-4 sm:px-6 lg:px-8 pt-2 pb-1">
          <div class="rounded-2xl border border-[#58b347]/35 bg-[#f0f7f1] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap shadow-2xs animate-fadeIn">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-800 min-w-0 flex-wrap">
              <span class="w-2 h-2 rounded-full bg-[#58b347] shrink-0"></span>
              <span class="text-slate-500 uppercase text-[10px] font-black tracking-wider">Filtr ze skoku:</span>
              <span class="font-mono font-black text-[#2c6623] truncate">{{ store.activeJumpBanner.searchStr }}</span>
              <span v-if="store.activeJumpBanner.returnOfferLabel" class="text-[11px] text-slate-500 truncate">
                (z oferty {{ store.activeJumpBanner.returnOfferLabel }})
              </span>
              <span v-else-if="store.activeJumpBanner.fromView === 'schedule'" class="text-[11px] text-slate-500 truncate">
                (z {{ store.activeJumpBanner.returnScheduleLabel || 'Harmonogramu' }})
              </span>
            </div>

            <div class="flex items-center gap-2 ml-auto shrink-0">
              <button
                type="button"
                @click="clearTicketJumpFilter"
                class="px-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                Pokaż wszystkie zgłoszenia ✕
              </button>
              <button
                v-if="store.activeJumpBanner.fromView === 'offers'"
                type="button"
                @click="returnToOfferFromTicketJump"
                class="px-3 py-1 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
              >
                ← Wróć do {{ store.activeJumpBanner.returnOfferLabel || 'Ofert' }}
              </button>
              <button
                v-else-if="store.activeJumpBanner.fromView === 'schedule'"
                type="button"
                @click="returnToScheduleFromTicketJump"
                class="px-3 py-1 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
              >
                ← Wróć do {{ store.activeJumpBanner.returnScheduleLabel || 'Harmonogramu' }}
              </button>
            </div>
          </div>
        </div>

        <SubmissionsTriagePanel
          v-if="store.activeModule === 'zgloszenia'"
          :submissions="paginatedTickets"
          :isLoading="store.isLoading"
          :canVerify="canVerifySubmissions"
          :canHotlineTriage="canHotlineTriage"
          :departments="authStore.ticketTargetDepartments"
          :userDepartment="authStore.userDepartment"
          :techList="availableTechList"
          @open-attachments="openAttachmentsList"
          @open-analytics="qp => { selectedStationQp = qp; showAnalyticsModal = true }"
          @copy="copyValue"
          @notify="msg => { toast = { show: true, msg }; setTimeout(() => { toast.show = false }, 2800) }"
          @jump-to-order="handleJumpToApprovedOrder"
        />

        <TicketsList
          v-else
          ref="ticketsListRef"
          :tickets="paginatedTickets"
          :groupTickets="(store.activeModule === 'ekoen' || store.activeModule === 'historia') ? visibleGroupTickets : []"
          :isLoading="store.isLoading || gtStore.isLoading"
          :visibleColumns="visibleColumns"
          :selectedIds="selectedIds"
          :currentSort="currentSort"
          :activeDropId="activeInlineDropId"
          :reportsIndex="ticketReportsMap"
          :canAdminEdit="canAdminEditTickets"
          @sort="sortBy"
          @toggle-select-all="toggleSelectAll"
          @toggle-select="toggleSelectOne"
          @copy="copyValue"
          @edit-ticket="openEditSingleTicketModal"
          @open-gt-edit="openEditGtModal"
          @open-gt-bulk="openBulkGtModal"
          @delete-gt="confirmDeleteGtAction"
          @detach-gt-item="confirmDetachGtItem"
          @remove-gt-item="confirmRemoveGtItem"
          @notify="msg => { toast = { show: true, msg }; setTimeout(() => { toast.show = false }, 2600) }"
          @quick-photo="triggerQuickRowPhoto"
          @open-attachments="openAttachmentsList"
          @open-diagnose="openDiagnose"
          @open-storage-op="openStorageOperationForTicket"
          @open-settlement="openSettlementFromDiagnose"
          @jump-to-billing="handleJumpToBilling"
          @open-offer-editor="openOfferEditorFromTicket"
          @jump-to-offer="handleJumpToOfferFromTicket"
          @open-analytics="qp => { selectedStationQp = qp; showAnalyticsModal = true }"
          @toggle-drop="toggleInlineDrop"
          @change-status="changeStatus"
          @drag-start="idx => draggedHeaderIdx = idx"
          @drop-col="onHeaderDrop"
          @update-attention="handleUpdateAttention"
          @change-tech="changeTechnician"
          @open-schedule-modal="openScheduleModalForTicket"
          @update-axon-transfer="handleUpdateAxonTransfer"
          @update-offer="handleUpdateOffer"
          @report-created="handleReportCreated"
        />

      </div>
    </template>

    <!-- ========================================================================= -->
    <!-- WIDOK OPERACYJNY (Wersja v2 - Układ ze screenów w kolorystyce EKOEN)      -->
    <!-- ========================================================================= -->
    <template v-else-if="settingsStore.ticketsViewMode === 'v2'">
      <div class="flex-1 overflow-y-auto overflow-x-hidden ticket-custom-scrollbar flex flex-col" @scroll="handleScroll">

        <!-- 1. NASZE KAFLE KPI (UniversalKpi) -->
        <UniversalKpi
          title="Centrum Zgłoszeń"
          subtitle="Dyspozytornia operacyjna — widok rozszerzony."
          :views="ticketModuleViews"
          :activeView="store.activeModule"
          :activeTabs="store.activeTabs"
          :tabs="store.kpiTabs"
          :tabCounts="tabCounts"
          @switch-view="switchModule"
          @select-tab="setActiveTab"
          @edit-tab="editTab"
          @delete-tab="confirmDeleteTab"
          @open-modal="openNewTabModal"
          @reorder-tabs="handleReorderTabs"
          @save-settings="saveUserConfig"
        />

        <!-- 2. PASEK FILTRÓW V2 (dopasowany pod moduł Ekoen oraz AxonConnect) -->
        <div class="px-4 sm:px-6 lg:px-8 pt-1 pb-3">
          <div
            class="border rounded-2xl p-3 shadow-2xs flex flex-wrap items-end gap-2.5"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
          >
            <!-- Wyszukiwarka -->
            <div class="flex-1 min-w-[230px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Szukaj wszędzie (QP, klient, ID, miasto):
              </label>
              <input
                type="text"
                :placeholder="store.activeModule === 'ekoen' ? 'Szukaj QP, GT, OES, klienta...' : 'Wpisz np. 25034, miasto lub klienta...'"
                :value="store.searchQueriesMain[0]?.text || ''"
                @input="setMainSearchText($event.target.value)"
                class="w-full h-9 px-3.5 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <!-- Dodatkowe filtry dla zakładki EKOEN (Źródło + Ścieżka EEP) -->
            <template v-if="store.activeModule === 'ekoen'">
              <div class="min-w-[155px]">
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Źródło:</label>
                <select
                  v-model="v2EkoSourceFilter"
                  class="w-full h-9 px-3 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                >
                  <option value="ALL">Źródło (Wszystkie)</option>
                  <option value="KLIENT">Klient zewnętrzny</option>
                  <option value="WLASNE">Własne EKOEN</option>
                </select>
              </div>

              <div class="min-w-[175px]">
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ścieżka EEP:</label>
                <select
                  v-model="v2EkoPathFilter"
                  class="w-full h-9 px-3 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
                >
                  <option value="ALL">Ścieżka EEP (Wszystkie)</option>
                  <option value="INTERNAL">Wewnętrzne EKOEN</option>
                  <option value="AXON">Przekazane do AC / EEP</option>
                </select>
              </div>
            </template>

            <!-- Zakres bazy dla AxonConnect / Historia -->
            <div v-else class="min-w-[220px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Zakres bazy:</label>
              <select
                v-model="v2ScopeFilter"
                class="w-full h-9 px-3 text-xs font-extrabold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="CURRENT">{{ store.activeModule === 'historia' ? 'Tylko Archiwum (Historia)' : 'Tylko otwarte (Bieżące)' }}</option>
                <option value="ALL_COMBINED">Szukaj wszędzie (Bieżące + Archiwum)</option>
              </select>
            </div>

            <!-- Serwisant -->
            <div class="min-w-[165px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Serwisant:</label>
              <select
                v-model="v23TechFilter"
                class="w-full h-9 px-3 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                <option value="ALL">Wszyscy technicy</option>
                <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                  {{ tech.name || tech }}
                </option>
              </select>
            </div>

            <!-- Status roboczy -->
            <div class="min-w-[170px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status roboczy:</label>
              <select
                v-model="v23StatusFilter"
                class="w-full h-9 px-3 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                <option value="ALL">Wszystkie statusy</option>
                <option value="nowe">Nowe</option>
                <option value="części">Oczekuje na części</option>
                <option value="realizacj">Oczekuje na realizację</option>
                <option value="wykonano">Wykonano</option>
                <option value="wstępnie">Wstępnie rozliczone</option>
              </select>
            </div>

            <div class="flex items-center gap-2 ml-auto">
              <span
                class="h-9 px-3 rounded-xl border text-[11px] font-black uppercase flex items-center gap-1.5"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
              >
                Widoczne: <strong class="text-[#58b347] text-xs">{{ v23FilteredTickets.length + v23FilteredGtGroups.length }}</strong>
              </span>

              <button
                v-if="store.activeModule === 'ekoen'"
                type="button"
                @click="openAddTicketModal"
                class="h-9 px-4 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <span>+ Nowe</span>
              </button>
            </div>
          </div>

          <div v-if="store.activeJumpBanner" class="mt-2.5 rounded-2xl border border-[#58b347]/35 bg-[#f0f7f1] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap shadow-2xs animate-fadeIn">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-800 min-w-0 flex-wrap">
              <span class="w-2 h-2 rounded-full bg-[#58b347] shrink-0"></span>
              <span class="text-slate-500 uppercase text-[10px] font-black tracking-wider">Filtr ze skoku:</span>
              <span class="font-mono font-black text-[#2c6623] truncate">{{ store.activeJumpBanner.searchStr }}</span>
              <span v-if="store.activeJumpBanner.returnOfferLabel" class="text-[11px] text-slate-500 truncate">
                (z oferty {{ store.activeJumpBanner.returnOfferLabel }})
              </span>
              <span v-else-if="store.activeJumpBanner.fromView === 'schedule'" class="text-[11px] text-slate-500 truncate">
                (z {{ store.activeJumpBanner.returnScheduleLabel || 'Harmonogramu' }})
              </span>
            </div>
            <div class="flex items-center gap-2 ml-auto shrink-0">
              <button
                type="button"
                @click="clearTicketJumpFilter"
                class="px-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                Pokaż wszystkie zgłoszenia ✕
              </button>
              <button
                v-if="store.activeJumpBanner.fromView === 'offers'"
                type="button"
                @click="returnToOfferFromTicketJump"
                class="px-3 py-1 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
              >
                ← Wróć do {{ store.activeJumpBanner.returnOfferLabel || 'Ofert' }}
              </button>
              <button
                v-else-if="store.activeJumpBanner.fromView === 'schedule'"
                type="button"
                @click="returnToScheduleFromTicketJump"
                class="px-3 py-1 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
              >
                ← Wróć do {{ store.activeJumpBanner.returnScheduleLabel || 'Harmonogramu' }}
              </button>
            </div>
          </div>
        </div>

        <!-- 3A. TABELA V2 — WARIANT ZLECENIA EKOEN & AKCJE GRUPOWE GT -->
        <div v-if="store.activeModule === 'ekoen'" class="px-4 sm:px-6 lg:px-8 pb-14">
          <div
            class="border rounded-2xl shadow-sm max-lg:overflow-x-auto ticket-custom-scrollbar"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <table class="w-full max-lg:min-w-[1180px] text-left border-collapse table-fixed text-xs">
              <thead
                class="text-white text-[10px] font-black uppercase tracking-wider sticky top-0 z-[90] shadow-md border-b"
                :class="isDark ? 'bg-[#070b14] border-slate-800' : 'bg-slate-900 border-slate-800'"
              >
                <tr>
                  <th class="py-3 px-3.5 w-[160px] xl:w-[175px] border-r border-slate-800 rounded-tl-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Zgłoszenie & Stacja</th>
                  <th class="py-3 px-3.5 w-[180px] xl:w-[195px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Klient & Termin w grafiku</th>
                  <th class="py-3 px-3.5 w-[170px] xl:w-[185px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Status, EEP & Rozliczenie</th>
                  <th class="py-3 px-3.5 w-[175px] xl:w-[195px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Akcje & Oferta</th>
                  <th class="py-3 px-3.5 border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Opis usterki i Rozwiązanie</th>
                  <th class="py-3 px-3.5 w-[195px] xl:w-[215px] rounded-tr-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Teczka, Raporty i Notatki</th>
                </tr>
              </thead>

              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="v23UnifiedRows.length === 0">
                  <td colspan="6" class="p-10 text-center text-slate-400 font-bold">Brak zleceń pasujących do wybranych filtrów.</td>
                </tr>

                <template
                  v-for="{ __rowKind, key, grp, ticket: t, idx, remainingCount } in v23UnifiedRows"
                  :key="'v2_eko_' + key"
                >
                  <!-- WIERSZ GŁÓWNY AKCJI GRUPOWEJ GT W TABELI V2 EKOEN -->
                  <tr
                    v-if="__rowKind === 'GT_MASTER'"
                    @click="toggleV23ExpandGt(grp.id)"
                    class="transition-all border-y-2 border-l-[6px] !border-l-[#58b347] align-top cursor-pointer"
                    :class="isDark
                      ? (isV23GtExpanded(grp.id)
                        ? 'bg-gradient-to-r from-[#18381f] via-[#132b1b] to-[#0f1f18] border-y-[#58b347]/55'
                        : 'bg-gradient-to-r from-[#142e19] via-[#102418] to-slate-900 hover:from-[#19381f] border-y-[#58b347]/40')
                      : (isV23GtExpanded(grp.id)
                        ? 'bg-gradient-to-r from-[#cfeac9] via-[#dff2dc] to-[#e9f7e7] border-y-[#58b347]/55'
                        : 'bg-gradient-to-r from-[#daf0d5] via-[#e7f5e4] to-[#f0faf0] hover:from-[#cfeac9] border-y-[#58b347]/40')"
                  >
                    <!-- 1. Kod akcji GT + liczba stacji -->
                    <td class="py-3.5 px-3.5 border-r" :class="isDark ? 'border-[#58b347]/20' : 'border-[#58b347]/25'">
                      <span class="inline-block px-2 py-0.5 rounded-md bg-[#2c6623] text-white text-[8.5px] font-black uppercase tracking-widest mb-1.5">
                        AKCJA GRUPOWA
                      </span>
                      <div
                        @click.stop="canAdminEditTickets ? openEditGtModal(grp) : copyValue(grp.gt_number)"
                        class="font-mono font-black text-sm hover:text-[#58b347] mb-1"
                        :class="isDark ? 'text-emerald-300' : 'text-[#1c4516]'"
                      >
                        {{ grp.gt_number }}{{ canAdminEditTickets ? ' ✎' : '' }}
                      </div>
                      <div class="text-[10px] font-black uppercase mb-2.5" :class="isDark ? 'text-emerald-400/85' : 'text-[#2c6623]'">
                        {{ grp.action_type || 'PRZEGLĄD' }}
                      </div>
                      <button
                        type="button"
                        @click.stop="toggleV23ExpandGt(grp.id)"
                        class="w-full px-2.5 py-1.5 rounded-xl border text-[9.5px] font-black uppercase tracking-wider flex items-center justify-between transition-all cursor-pointer shadow-2xs"
                        :class="isV23GtExpanded(grp.id)
                          ? 'bg-[#2c6623] text-white border-[#2c6623]'
                          : (isDark ? 'bg-slate-900/90 border-[#58b347]/45 text-emerald-300' : 'bg-white/95 border-[#58b347]/55 text-[#23531c]')"
                      >
                        <span class="truncate">{{ isV23GtExpanded(grp.id) ? 'Zwiń stacje' : `Stacje (${getV23GtStats(grp).total})` }}</span>
                        <span>{{ isV23GtExpanded(grp.id) ? '▲' : '▼' }}</span>
                      </button>
                    </td>

                    <!-- 2. Klient, czas trwania w barwach EKOEN i zespół -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-[#58b347]/20' : 'border-[#58b347]/25'" @click.stop>
                      <div class="font-black text-xs uppercase leading-snug" :class="isDark ? 'text-slate-100' : 'text-[#1c4516]'">
                        {{ grp.client_name || 'EKOEN' }}
                      </div>
                      <div
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-mono font-black max-w-full truncate shadow-2xs"
                        :class="isDark ? 'bg-[#0b1120]/90 text-emerald-300 border-[#58b347]/45' : 'bg-white/95 text-[#23531c] border-[#58b347]/50'"
                      >
                        <svg class="w-3 h-3 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
                        <span class="truncate">{{ grp.planned_months }} mies. • {{ formatV23GtShortDate(grp.start_date) }}–{{ formatV23GtShortDate(grp.end_date) }}</span>
                      </div>
                      <div class="flex flex-wrap gap-1 pt-0.5">
                        <span
                          v-for="tName in getV23GtTeam(grp)"
                          :key="tName"
                          class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border truncate max-w-full"
                          :style="getV23TechPillStyle(tName)"
                        >
                          {{ tName }}
                        </span>
                        <span v-if="getV23GtTeam(grp).length === 0" class="text-[10px] italic text-slate-400">Brak przypisanego zespołu</span>
                      </div>
                    </td>

                    <!-- 3. Status akcji + postęp realizacji -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-[#58b347]/20' : 'border-[#58b347]/25'" @click.stop>
                      <select
                        v-if="canAdminEditTickets"
                        :value="grp.status || 'W REALIZACJI'"
                        @change="changeV23GtMasterStatus(grp, $event.target.value)"
                        class="w-full h-8 px-2.5 rounded-lg border text-[10.5px] font-black uppercase outline-none cursor-pointer bg-[#58b347] text-white border-[#499b3a]"
                      >
                        <option value="W REALIZACJI" class="bg-white text-slate-800">W REALIZACJI</option>
                        <option value="WSTRZYMANA" class="bg-white text-slate-800">WSTRZYMANA</option>
                        <option value="ZAKOŃCZONA" class="bg-white text-slate-800">ZAKOŃCZONA</option>
                      </select>
                      <div v-else class="px-2.5 py-1.5 rounded-lg bg-[#58b347] text-white text-[10px] font-black uppercase text-center">
                        {{ grp.status || 'W REALIZACJI' }}
                      </div>

                      <div class="p-2.5 rounded-xl border space-y-1.5" :class="isDark ? 'bg-slate-950/70 border-emerald-500/25' : 'bg-white/90 border-[#58b347]/35'">
                        <div class="flex items-center justify-between text-[10.5px] font-black" :class="isDark ? 'text-slate-100' : 'text-[#1c4516]'">
                          <span>{{ getV23GtStats(grp).done }} / {{ getV23GtStats(grp).total }} stacji</span>
                          <span class="text-[#58b347]">{{ getV23GtStats(grp).pct }}%</span>
                        </div>
                        <div class="w-full h-1.5 rounded-full overflow-hidden" :class="isDark ? 'bg-slate-800' : 'bg-slate-200'">
                          <div class="h-full bg-[#58b347] transition-all" :style="{ width: `${getV23GtStats(grp).pct}%` }"></div>
                        </div>
                      </div>
                    </td>

                    <!-- 4. Akcje zarządcze GT + Oferta -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-[#58b347]/20' : 'border-[#58b347]/25'" @click.stop>
                      <div v-if="canAdminEditTickets" class="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          @click="openV23GtBulkFromRow(grp)"
                          class="h-8 px-2 rounded-lg border border-[#58b347]/50 bg-white hover:bg-[#f0f7f1] text-[#23531c] text-[10px] font-black cursor-pointer truncate"
                        >
                          ✎ Masowa{{ getV23GtSelectedIds(grp.id).length ? ` (${getV23GtSelectedIds(grp.id).length})` : '' }}
                        </button>
                        <button
                          type="button"
                          @click="openEditGtModal(grp)"
                          class="h-8 px-2 rounded-lg border border-slate-200 bg-white hover:border-[#58b347] text-slate-700 text-[10px] font-black cursor-pointer truncate"
                        >
                          + Stacje
                        </button>
                      </div>

                      <TicketOfferAction
                        :ticket="buildV23GtOfferStub(grp)"
                        module="ekoen"
                        :displayCode="grp.gt_number"
                        fullWidth
                        @open-offer-editor="openOfferEditorFromTicket"
                        @jump-to-offer="handleJumpToOfferFromTicket"
                      />

                      <button
                        v-if="canAdminEditTickets"
                        type="button"
                        @click="confirmDeleteGtAction(grp)"
                        class="w-full h-7 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[9.5px] font-black uppercase transition-colors cursor-pointer"
                      >
                        Usuń akcję GT
                      </button>
                    </td>

                    <!-- 5. Tytuł akcji, wytyczne oraz bilans stacji -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-[#58b347]/20' : 'border-[#58b347]/25'">
                      <div
                        @click.stop="canAdminEditTickets ? openEditGtModal(grp) : toggleV23ExpandGt(grp.id)"
                        class="rounded-xl p-2.5 border cursor-pointer"
                        :class="isDark ? 'bg-slate-950/70 border-emerald-500/25 text-slate-200' : 'bg-white/90 border-[#58b347]/35 text-slate-700'"
                      >
                        <div class="font-black text-xs uppercase mb-1" :class="isDark ? 'text-white' : 'text-[#1c4516]'">
                          {{ grp.title }}
                        </div>
                        <div class="text-[11px] whitespace-pre-wrap leading-relaxed">
                          {{ grp.description || 'Kliknij wiersz, aby rozwinąć i obsłużyć stacje objęte akcją grupową.' }}
                        </div>
                      </div>

                      <div class="flex items-center gap-1.5 flex-wrap" @click.stop>
                        <button type="button" @click="expandV23GtWithSubFilter(grp.id, 'TODO')" class="px-2.5 py-1 rounded-lg border bg-white/90 border-[#58b347]/35 text-[10px] font-extrabold text-slate-700 cursor-pointer">
                          Do zrobienia: <strong class="text-sky-600 font-mono">{{ getV23GtStats(grp).todo }}</strong>
                        </button>
                        <button type="button" @click="expandV23GtWithSubFilter(grp.id, 'DONE')" class="px-2.5 py-1 rounded-lg border bg-white/90 border-[#58b347]/35 text-[10px] font-extrabold text-slate-700 cursor-pointer">
                          Wykonane: <strong class="text-[#2c6623] font-mono">{{ getV23GtStats(grp).done }}</strong>
                        </button>
                        <button v-if="getV23GtStats(grp).waitingParts > 0" type="button" @click="expandV23GtWithSubFilter(grp.id, 'PARTS')" class="px-2.5 py-1 rounded-lg border bg-purple-50 border-purple-200 text-[10px] font-black text-purple-700 cursor-pointer">
                          Brak części: {{ getV23GtStats(grp).waitingParts }}
                        </button>
                      </div>
                    </td>

                    <!-- 6. Teczka GT, Raport Zbiorczy i podsumowanie uwag -->
                    <td class="py-3.5 px-3.5 space-y-2" @click.stop>
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          :disabled="v23GeneratingSummaryId === grp.id"
                          @click="handleBuildV23GtSummary(grp)"
                          class="flex-1 h-9 px-2.5 rounded-lg bg-[#2c6623] hover:bg-[#23531c] text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors disabled:opacity-50 truncate"
                        >
                          {{ v23GeneratingSummaryId === grp.id ? 'Generuję...' : `Zbiorczy (${getV23GtStats(grp).pdfs} PDF) ↗` }}
                        </button>

                        <a
                          v-if="grp.folder_url"
                          :href="grp.folder_url"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="h-9 px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-black flex items-center justify-center shrink-0"
                          title="Otwórz Teczkę Akcji GT na Dysku Google"
                        >
                          📁
                        </a>
                      </div>

                      <button
                        v-if="getV23GtStats(grp).attn > 0"
                        type="button"
                        @click="expandV23GtWithSubFilter(grp.id, 'ATTN')"
                        class="w-full py-1.5 px-2.5 rounded-xl border border-red-300 bg-red-50 text-red-700 text-[10px] font-black uppercase flex items-center justify-between cursor-pointer"
                      >
                        <span>★ Uwagi na stacjach</span>
                        <span class="font-mono">{{ getV23GtStats(grp).attn }}</span>
                      </button>
                      <button
                        v-if="getV23GtStats(grp).noPdf > 0"
                        type="button"
                        @click="expandV23GtWithSubFilter(grp.id, 'NO_PDF')"
                        class="w-full py-1.5 px-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-black uppercase flex items-center justify-between cursor-pointer"
                      >
                        <span>Wykonane bez PDF</span>
                        <span class="font-mono">{{ getV23GtStats(grp).noPdf }}</span>
                      </button>
                    </td>
                  </tr>

                  <!-- PASEK POD-FILTRÓW ROZWINIĘTEJ AKCJI GT W V2 -->
                  <tr
                    v-else-if="__rowKind === 'GT_SUBBAR'"
                    class="border-b border-l-[6px] !border-l-[#58b347]"
                    :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e2f2df] border-[#58b347]/35'"
                  >
                    <td colspan="6" class="px-4 py-2">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="text-[9.5px] font-black uppercase tracking-widest text-[#2c6623] mr-1">
                            ↳ {{ grp.gt_number }}:
                          </span>
                          <button
                            v-for="pill in getV23GtSubPills(grp)"
                            :key="pill.id"
                            type="button"
                            @click="setV23GtSubFilter(grp.id, pill.id)"
                            class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                            :class="getV23GtSubFilter(grp.id) === pill.id
                              ? 'bg-[#58b347] text-white border-[#58b347]'
                              : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
                          >
                            {{ pill.label }} ({{ pill.count }})
                          </button>

                          <input
                            type="text"
                            :value="v23GtSearchByGroup[grp.id] || ''"
                            @input="v23GtSearchByGroup[grp.id] = $event.target.value"
                            :placeholder="`Szukaj QP lub miasta w ${grp.gt_number}...`"
                            class="h-7 px-2.5 rounded-lg border text-[10.5px] font-bold outline-none focus:border-[#58b347] w-48"
                            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                          />
                        </div>

                        <div v-if="canAdminEditTickets" class="flex items-center gap-1.5">
                          <button
                            type="button"
                            @click="toggleSelectAllV23GtSubItems(grp)"
                            class="px-2.5 py-1 rounded-lg border text-[9.5px] font-extrabold uppercase cursor-pointer"
                            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                          >
                            {{ areAllVisibleV23GtSelected(grp) ? 'Odznacz widoczne' : `Zaznacz widoczne (${getV23FilteredGtSubItems(grp).length})` }}
                          </button>
                          <button
                            v-if="getV23GtSelectedIds(grp.id).length > 0"
                            type="button"
                            @click="openV23GtBulkFromRow(grp)"
                            class="px-3 py-1 rounded-lg bg-[#58b347] hover:bg-[#499b3a] text-white text-[9.5px] font-black uppercase tracking-wider cursor-pointer shadow-2xs"
                          >
                            ✎ Edytuj zaznaczone ({{ getV23GtSelectedIds(grp.id).length }})
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>

                  <!-- DOŁADOWANIE KOLEJNYCH STACJI GT -->
                  <tr
                    v-else-if="__rowKind === 'GT_MORE'"
                    class="border-b border-l-[6px] !border-l-[#58b347]"
                    :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e7f5e5] border-[#58b347]/35'"
                  >
                    <td colspan="6" class="px-4 py-2 text-center">
                      <div class="inline-flex items-center gap-3">
                        <button
                          type="button"
                          @click="showMoreV23GtItems(grp.id, 40)"
                          class="px-3.5 py-1 rounded-xl border border-[#58b347]/50 bg-white hover:bg-[#f0f7f1] text-[#2c6623] text-[10px] font-black uppercase tracking-wider cursor-pointer"
                        >
                          Pokaż kolejne stacje w {{ grp.gt_number }} (pozostało: {{ remainingCount }}) ▼
                        </button>
                        <button type="button" @click="showMoreV23GtItems(grp.id, 9999)" class="text-[10px] font-extrabold text-[#2c6623] hover:underline cursor-pointer">
                          Pokaż wszystkie
                        </button>
                      </div>
                    </td>
                  </tr>

                  <!-- POJEDYNCZE ZLECENIE LUB STACJA PODRZĘDNA GT-XXX/001 -->
                  <tr
                    v-else
                    class="hover:bg-[#eaf5e9]/80 transition-colors align-top"
                    :class="[
                      t.__isGtItem ? 'border-l-[6px] !border-l-[#58b347]/75' : '',
                      t.__isGtItem && isV23GtItemSelected(t.__gtId, t.id)
                        ? (isDark ? 'bg-emerald-950/40' : 'bg-[#dff1dc]')
                        : (t.__isGtItem
                          ? (isDark ? (idx % 2 === 0 ? 'bg-[#0d1c14]' : 'bg-[#12261b]') : (idx % 2 === 0 ? 'bg-[#f3faf2]' : 'bg-[#e7f4e5]'))
                          : (isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')))
                    ]"
                  >
                    <!-- 1. ZGŁOSZENIE & STACJA -->
                    <td class="py-3.5 px-3.5 border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div class="flex items-center justify-between gap-1 mb-1">
                        <div class="flex items-center gap-1.5 min-w-0">
                          <input
                            v-if="t.__isGtItem && canAdminEditTickets"
                            type="checkbox"
                            :checked="isV23GtItemSelected(t.__gtId, t.id)"
                            @change="toggleV23GtItemSelect(t.__gtId, t.id)"
                            class="w-3.5 h-3.5 rounded accent-[#58b347] cursor-pointer shrink-0"
                          />
                          <span v-if="t.__isGtItem" class="text-[#58b347] font-black text-xs leading-none">↳</span>
                          <span
                            @click="(!t.__isGtItem && canAdminEditTickets) ? openEditSingleTicketModal(t) : copyValue(getTicketCodeLabel(t, idx))"
                            class="font-mono font-black text-[11px] cursor-pointer hover:text-[#58b347] truncate"
                            :class="isDark ? 'text-slate-200' : 'text-slate-800'"
                            :title="(!t.__isGtItem && canAdminEditTickets) ? 'Kliknij, aby edytować zlecenie (Admin+)' : 'Kliknij, aby skopiować ID'"
                          >
                            {{ getTicketCodeLabel(t, idx) }}{{ (!t.__isGtItem && canAdminEditTickets) ? ' ✎' : '' }}
                          </span>
                          <button
                            v-if="getOriginZglForView(t)"
                            type="button"
                            @click.stop="openHotlineThreadFromTickets(t, idx)"
                            class="px-1.5 py-0.5 rounded border border-[#58b347]/45 bg-[#f0f7f1] hover:bg-[#58b347] text-[#2c6623] hover:text-white text-[9px] font-mono font-black cursor-pointer shrink-0"
                            title="Otwórz wątek zgłoszenia w panelu Infolinii"
                          >
                            💬 {{ getOriginZglForView(t) }} ↗
                          </button>
                        </div>
                        <button
                          v-if="canManageAttention || getAttentionState(t)"
                          type="button"
                          @click="quickToggleAttentionStar(t)"
                          class="text-sm leading-none cursor-pointer transition-transform hover:scale-110 shrink-0"
                          :class="getAttentionState(t) === 'ACTIVE' ? 'text-red-500' : (getAttentionState(t) === 'LATER' ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400')"
                          :title="t.attention_note ? `Wymaga uwagi: ${t.attention_note}` : 'Oznacz: Wymaga uwagi'"
                        >
                          {{ getAttentionState(t) ? '★' : '☆' }}
                        </button>
                      </div>

                      <div
                        @click="openStationAnalyticsIfValid(t)"
                        class="font-black text-[13px] leading-snug text-[#2c6623] hover:text-[#58b347] cursor-pointer uppercase break-words mb-2"
                        :class="isDark ? '!text-emerald-400' : ''"
                      >
                        {{ t.qp_id || t.station_id || t.title || 'Zlecenie serwisowe' }}
                      </div>

                      <div class="flex items-center gap-1.5 flex-wrap mb-2">
                        <span
                          v-if="t.__isGtItem"
                          class="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-[#2c6623] text-white"
                        >
                          {{ t.__gtNumber }}
                        </span>
                        <span
                          v-else
                          class="px-2 py-0.5 rounded text-[9px] font-black uppercase border"
                          :class="getEkoTicketKind(t) === 'WLASNE' ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-[#eaf5e9] text-[#2c6623] border-[#58b347]/35'"
                        >
                          {{ getEkoTicketKind(t) === 'WLASNE' ? 'WŁASNE' : 'KLIENT' }}
                        </span>
                        <span class="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200">
                          {{ t.category || t.fault_type || 'SERWIS' }}
                        </span>
                      </div>

                      <!-- Odpięcie / usunięcie stacji z akcji GT (Admin+) -->
                      <div v-if="t.__isGtItem && canAdminEditTickets" class="flex items-center gap-1 pt-1">
                        <button
                          type="button"
                          @click="confirmDetachGtItem({ group: t.__gtGroup, item: t.__rawItem })"
                          class="flex-1 px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[9px] font-black uppercase cursor-pointer truncate"
                          title="Odepnij z akcji grupowej do osobnego zlecenia Ekoen"
                        >
                          Odepnij ↗
                        </button>
                        <button
                          type="button"
                          @click="confirmRemoveGtItem({ group: t.__gtGroup, item: t.__rawItem })"
                          class="w-6 h-6 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[9.5px] font-black flex items-center justify-center shrink-0 cursor-pointer"
                          title="Usuń stację z akcji grupowej"
                        >✕</button>
                      </div>
                      <div v-else-if="t.created_at" class="text-[10px] text-slate-400 font-semibold">
                        Zgłoszono: {{ String(t.created_at).slice(0, 10) }}
                      </div>
                    </td>

                    <!-- 2. KLIENT & TERMIN W GRAFIKU -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div
                        @click="copyValue(getTicketClientDisplay(t))"
                        class="font-black text-xs uppercase leading-snug cursor-pointer hover:text-[#58b347]"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                      >
                        {{ getTicketClientDisplay(t) || 'EKOEN' }}
                      </div>
                      <div v-if="t.city || t.address || t.street" class="text-[10.5px] text-slate-500 leading-snug">
                        {{ [t.city, t.address || t.street].filter(Boolean).join(', ') }}
                      </div>

                      <select
                        :value="getTechName(t.technician_id)"
                        @change="changeTechnician(t, $event.target.value)"
                        :style="getV23TechPillStyle(t.technician_id)"
                        class="w-full h-8 px-2.5 rounded-full border text-[10.5px] font-extrabold uppercase outline-none cursor-pointer"
                      >
                        <option value="" class="bg-white text-slate-800">-- Brak technika --</option>
                        <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech" class="bg-white text-slate-800">
                          {{ tech.name || tech }}
                        </option>
                      </select>

                      <div
                        v-if="getLatestScheduleEvent(t)"
                        @click="openScheduleModalForTicket(t)"
                        class="px-2.5 py-1.5 rounded-lg bg-[#f0f7f1] border border-[#58b347]/35 text-[#2c6623] text-[10px] font-extrabold cursor-pointer hover:bg-[#eaf5e9]"
                      >
                        {{ formatSchedFull(getLatestScheduleEvent(t).start_time) }} — {{ getTechName(getLatestScheduleEvent(t).technician_id) || 'Grafik' }}
                      </div>
                      <div v-else class="text-[10px] text-slate-400 font-medium">
                        Niezaplanowano w grafiku
                      </div>
                    </td>

                    <!-- 3. STATUS, EEP & ROZLICZENIE -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <select
                        :value="getV23RowStatus(t).isAuto ? getV23RowStatus(t).effectiveStatus : getV23RowStatus(t).operationalStatus"
                        @change="changeStatus(t, $event.target.value)"
                        :title="getV23RowStatus(t).reasons.join(' • ')"
                        class="w-full h-8 px-2.5 rounded-lg border text-[10.5px] font-black outline-none cursor-pointer"
                        :class="getStatusBadgeClass(getV23RowStatus(t).effectiveStatus)"
                      >
                        <option v-if="getV23RowStatus(t).isAuto" :value="getV23RowStatus(t).effectiveStatus" disabled>
                          {{ getV23RowStatus(t).effectiveStatus }} (Auto)
                        </option>
                        <option value="Oczekuje na części">Oczekuje na części</option>
                        <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                        <option value="Wykonano">Wykonano</option>
                      </select>

                      <template v-if="!t.__isGtItem">
                        <select
                          :value="isTicketForwardedToAxon(t) ? 'AXON' : 'INTERNAL'"
                          @change="toggleV2EkoPath(t, idx, $event.target.value)"
                          class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[10.5px] font-bold text-slate-700 outline-none focus:border-[#58b347] cursor-pointer"
                        >
                          <option value="INTERNAL">Wewnętrzne EKOEN</option>
                          <option value="AXON">Przekazano do AC / EEP</option>
                        </select>

                        <div v-if="isTicketForwardedToAxon(t)" class="flex items-center gap-1">
                          <input
                            type="text"
                            :value="t.axon_ticket_id || ''"
                            @change="saveV2AxonId(t, idx, $event.target.value)"
                            placeholder="Wpisz ID z AC..."
                            class="flex-1 min-w-0 h-7 px-2 rounded-lg border border-amber-300 bg-amber-50/60 text-[10px] font-mono font-bold text-slate-800 outline-none focus:border-[#58b347]"
                          />
                          <a
                            v-if="t.axon_ticket_id"
                            :href="buildAxonJobUrl(t.axon_ticket_id)"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="h-7 px-2 rounded-lg bg-slate-800 text-white text-[9.5px] font-black flex items-center"
                          >AC ↗</a>
                        </div>
                      </template>

                      <div class="flex items-center gap-1 w-full">
                        <button
                          type="button"
                          @click="openSettlementFromDiagnose({ ...t, __displayCode: getTicketCodeLabel(t, idx), __rowModule: 'ekoen' })"
                          class="flex-1 min-w-0 px-2.5 py-1 rounded-lg border text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors flex items-center justify-between gap-1"
                          :class="getRowSettlementBadge(t).badgeClass"
                          :title="getRowSettlementBadge(t).title"
                        >
                          <span class="truncate">{{ getRowSettlementBadge(t).label }}</span>
                          <span>{{ getRowSettlementBadge(t).hasSettlement ? '✎' : '+' }}</span>
                        </button>
                        <button
                          type="button"
                          @click="handleJumpToBilling({ ticket: t, displayCode: getTicketCodeLabel(t, idx), module: 'ekoen' })"
                          class="w-7 h-[26px] rounded-lg border text-[10px] font-black flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          :class="getRowSettlementBadge(t).jumpBtnClass"
                          title="Otwórz to zlecenie w module Rozliczenia i Biling"
                        >↗</button>
                      </div>
                    </td>

                    <!-- 4. AKCJE & OFERTA -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div class="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          @click="openScheduleModalForTicket(t)"
                          class="h-8 px-2 rounded-lg border border-sky-300 bg-white hover:bg-sky-50 text-sky-700 text-[10.5px] font-black transition-colors cursor-pointer"
                        >
                          Planuj
                        </button>
                        <button
                          type="button"
                          @click="openReportGeneratorForTicket(t, idx)"
                          class="h-8 px-2 rounded-lg border border-[#58b347] bg-white hover:bg-[#f0f7f1] text-[#499b3a] text-[10.5px] font-black transition-colors cursor-pointer"
                        >
                          Generator
                        </button>
                        <button
                          type="button"
                          @click="openStorageOperationForTicket(t)"
                          class="h-8 px-2 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-700 text-[10.5px] font-black transition-colors cursor-pointer"
                        >
                          + Części
                        </button>
                        <a
                          v-if="buildEosUrl(t)"
                          :href="buildEosUrl(t)"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="h-8 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-[#58b347] text-[10.5px] font-black flex items-center justify-center transition-colors"
                        >
                          EOS
                        </a>
                        <span
                          v-else
                          class="h-8 px-2 rounded-lg bg-slate-100 text-slate-400 text-[10px] font-bold flex items-center justify-center"
                        >
                          EOS -
                        </span>
                      </div>

                      <TicketOfferAction
                        :ticket="t"
                        module="ekoen"
                        :displayCode="getTicketCodeLabel(t, idx)"
                        fullWidth
                        @open-offer-editor="openOfferEditorFromTicket"
                        @jump-to-offer="handleJumpToOfferFromTicket"
                      />
                    </td>

                    <!-- 5. OPIS USTERKI I ROZWIĄZANIE -->
                    <td class="py-3.5 px-3.5 border-r space-y-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div>
                        <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1">Opis zgłoszenia:</div>
                        <div
                          @click="(!t.__isGtItem && canAdminEditTickets) ? openEditSingleTicketModal(t) : (t.__isGtItem && canAdminEditTickets ? openEditGtModal(t.__gtGroup) : null)"
                          class="max-h-36 overflow-y-auto ticket-custom-scrollbar rounded-xl p-2.5 text-[11px] whitespace-pre-wrap break-words leading-relaxed border transition-colors"
                          :class="[
                            canAdminEditTickets ? 'cursor-pointer hover:border-[#58b347]' : '',
                            isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50/90 border-slate-200/80 text-slate-700'
                          ]"
                        >
                          <span v-if="t.title || t.subject" class="block font-black mb-1" :class="isDark ? 'text-slate-100' : 'text-slate-900'">{{ t.title || t.subject }}</span>
                          {{ t.description || 'Brak opisu zgłoszenia.' }}
                        </div>
                      </div>

                      <div @click="openDiagnose(t)" class="cursor-pointer group/sol">
                        <div class="flex items-center justify-between mb-1">
                          <span class="text-[9.5px] font-black uppercase tracking-wider text-[#499b3a]">Rozwiązanie / Działania:</span>
                          <span class="text-[9px] font-extrabold text-[#58b347] opacity-0 group-hover/sol:opacity-100 transition-opacity">+ Edytuj diagnozę</span>
                        </div>
                        <div
                          class="min-h-[34px] border border-[#58b347]/30 rounded-xl p-2.5 text-[11px] whitespace-pre-wrap break-words leading-relaxed"
                          :class="isDark ? 'bg-emerald-950/25 text-slate-200' : 'bg-[#f0f7f1] text-slate-800'"
                        >
                          <div v-if="getCombinedPartsText(t)" class="font-mono font-bold text-[#58b347] text-[10px] mb-1">
                            Zużyto: {{ getCombinedPartsText(t) }}
                          </div>
                          <span v-if="t.raw_diagnoza">{{ t.raw_diagnoza }}</span>
                          <span v-else class="text-slate-400 italic text-[10px]">Kliknij, aby wpisać diagnozę lub pobrać części...</span>
                        </div>
                      </div>
                    </td>

                    <!-- 6. TECZKA, RAPORTY I NOTATKI (Z OBSŁUGĄ DRAG & DROP PLIKÓW) -->
                    <td
                      class="py-3.5 px-3.5 space-y-2 transition-colors"
                      :class="v2DragTargetKey === key ? 'ring-2 ring-inset ring-[#58b347] bg-[#f0f7f1]/80' : ''"
                      @dragover.prevent="v2DragTargetKey = key"
                      @dragleave="v2DragTargetKey === key ? (v2DragTargetKey = '') : null"
                      @drop.prevent="handleV2RowFileDrop($event, t)"
                    >
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          @click="openAttachmentsList(t)"
                          class="flex-1 h-9 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-colors truncate"
                          title="Otwórz zawartość Teczki Sprawy na Dysku Google"
                        >
                          <span class="text-amber-400">📁</span>
                          <span class="truncate">Teczka</span>
                        </button>
                        <button
                          type="button"
                          @click="triggerQuickRowFiles(t)"
                          class="h-9 px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-black uppercase cursor-pointer transition-colors shrink-0"
                          title="Wgraj dowolne pliki (zdjęcia, PDF, logi, dokumenty) prosto do Teczki Sprawy lub przeciągnij je tutaj"
                        >
                          + Pliki
                        </button>
                        <button
                          type="button"
                          @click="openReportGeneratorForTicket(t, idx)"
                          class="h-9 px-2 rounded-lg border border-[#58b347] bg-[#f0f7f1] hover:bg-[#eaf5e9] text-[#2c6623] text-[10px] font-black uppercase cursor-pointer transition-colors shrink-0"
                          title="Otwórz Generator Raportu / Protokołu PDF"
                        >
                          + PDF
                        </button>
                      </div>

                      <div v-if="getRowReportInfo(t, idx).reports.length > 0" class="flex flex-col gap-1">
                        <a
                          v-for="(rep, rIdx) in getRowReportInfo(t, idx).reports.slice(0, 2)"
                          :key="rep.pdfUrl + rIdx"
                          :href="rep.pdfUrl"
                          target="_blank"
                          rel="noopener noreferrer"
                          @click="openDocUrlSafe(rep.pdfUrl, $event)"
                          class="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-extrabold truncate hover:bg-emerald-100"
                          :title="`Dodano raport: ${cleanRepBtnName(rep.fileName || rep.docType)}`"
                        >
                          📄 {{ cleanRepBtnName(rep.fileName || rep.docType) }} ↗
                        </a>
                      </div>
                      <div v-else class="text-[10px] text-slate-400 font-medium">
                        Brak dodanych raportów
                      </div>

                      <textarea
                        :value="t.notes || ''"
                        @change="saveQuickTicketNote(t, $event.target.value)"
                        placeholder="Notatki..."
                        class="w-full h-16 text-[11px] font-medium rounded-xl border focus:border-[#58b347] p-2 outline-none resize-y"
                        :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-amber-50/40 focus:bg-white border-slate-200 text-slate-700'"
                      ></textarea>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3B. TABELA V2 — WARIANT AXONCONNECT & HISTORIA (Z OBSŁUGĄ ZAMKNIĘTYCH GT) -->
        <div v-else class="px-4 sm:px-6 lg:px-8 pb-14">
          <div
            class="border rounded-2xl shadow-sm max-lg:overflow-x-auto ticket-custom-scrollbar"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <table class="w-full max-lg:min-w-[1160px] text-left border-collapse table-fixed text-xs">
              <thead
                class="text-white text-[10px] font-black uppercase tracking-wider sticky top-0 z-[90] shadow-md border-b"
                :class="isDark ? 'bg-[#070b14] border-slate-800' : 'bg-slate-900 border-slate-800'"
              >
                <tr>
                  <th class="py-3 px-3 w-[135px] xl:w-[150px] border-r border-slate-800 rounded-tl-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Stacja QP / Statusy</th>
                  <th class="py-3 px-3 w-[165px] xl:w-[195px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Klient / Wizyty w grafiku</th>
                  <th class="py-3 px-3 w-[115px] xl:w-[125px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Technik</th>
                  <th class="py-3 px-3 w-[150px] xl:w-[165px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Części</th>
                  <th class="py-3 px-3 w-[140px] xl:w-[155px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Status roboczy</th>
                  <th class="py-3 px-3 w-[100px] xl:w-[110px] border-r border-slate-800 text-center" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Narzędzia</th>
                  <th class="py-3 px-3 border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Szczegółowy opis zgłoszenia</th>
                  <th class="py-3 px-3 w-[175px] xl:w-[195px] rounded-tr-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Notatka i Załączniki</th>
                </tr>
              </thead>
              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="v23UnifiedRows.length === 0">
                  <td colspan="8" class="p-10 text-center text-slate-400 font-bold">Brak zgłoszeń pasujących do wybranych filtrów.</td>
                </tr>

                <template
                  v-for="{ __rowKind, key, grp, ticket: t, idx, remainingCount } in v23UnifiedRows"
                  :key="'v2_ac_' + key"
                >
                  <!-- WIERSZ GŁÓWNY AKCJI GRUPOWEJ GT (NP. W HISTORII) -->
                  <tr
                    v-if="__rowKind === 'GT_MASTER'"
                    @click="toggleV23ExpandGt(grp.id)"
                    class="transition-all border-y-2 border-l-[6px] !border-l-[#58b347] align-top cursor-pointer"
                    :class="isDark
                      ? 'bg-gradient-to-r from-[#142e19] via-[#102418] to-slate-900 border-y-[#58b347]/45'
                      : 'bg-gradient-to-r from-[#daf0d5] via-[#e7f5e4] to-[#f0faf0] border-y-[#58b347]/45'"
                  >
                    <td class="py-3.5 px-3 border-r border-[#58b347]/25 space-y-1.5">
                      <span class="inline-block px-2 py-0.5 rounded bg-[#2c6623] text-white text-[8.5px] font-black uppercase">AKCJA GRUPOWA</span>
                      <div class="font-mono font-black text-sm" :class="isDark ? 'text-emerald-300' : 'text-[#1c4516]'">{{ grp.gt_number }}</div>
                      <button type="button" @click.stop="toggleV23ExpandGt(grp.id)" class="w-full py-1 px-2 rounded-lg border border-[#58b347]/50 bg-white text-[#23531c] text-[9.5px] font-black uppercase cursor-pointer">
                        {{ isV23GtExpanded(grp.id) ? 'Zwiń ▲' : `Stacje (${getV23GtStats(grp).total}) ▼` }}
                      </button>
                    </td>

                    <td class="py-3.5 px-3 border-r border-[#58b347]/25 space-y-1.5">
                      <div class="font-black text-[11px] uppercase">{{ grp.client_name || 'EKOEN' }}</div>
                      <div class="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[#58b347]/45 bg-white/95 text-[#23531c] text-[9.5px] font-mono font-black">
                        {{ grp.planned_months }}m • {{ formatV23GtShortDate(grp.start_date) }}–{{ formatV23GtShortDate(grp.end_date) }}
                      </div>
                    </td>

                    <td class="py-3.5 px-3 border-r border-[#58b347]/25">
                      <div class="flex flex-wrap gap-1">
                        <span v-for="tName in getV23GtTeam(grp)" :key="tName" class="px-2 py-0.5 rounded-full text-[9px] font-extrabold border truncate max-w-full" :style="getV23TechPillStyle(tName)">
                          {{ tName }}
                        </span>
                      </div>
                    </td>

                    <td class="py-3.5 px-3 border-r border-[#58b347]/25 text-[10.5px] font-bold">
                      Zużyto na: <strong>{{ getV23GtStats(grp).withParts }}</strong> st.
                    </td>

                    <td class="py-3.5 px-3 border-r border-[#58b347]/25 space-y-1.5" @click.stop>
                      <select
                        v-if="canAdminEditTickets"
                        :value="grp.status || 'ZAKOŃCZONA'"
                        @change="changeV23GtMasterStatus(grp, $event.target.value)"
                        class="w-full py-1 px-2 rounded-lg border text-[10px] font-black uppercase cursor-pointer bg-white text-slate-800 border-[#58b347]/45"
                      >
                        <option value="W REALIZACJI">W REALIZACJI</option>
                        <option value="WSTRZYMANA">WSTRZYMANA</option>
                        <option value="ZAKOŃCZONA">ZAKOŃCZONA</option>
                      </select>
                      <div class="text-[10px] font-mono font-black text-[#2c6623]">
                        {{ getV23GtStats(grp).done }}/{{ getV23GtStats(grp).total }} ({{ getV23GtStats(grp).pct }}%)
                      </div>
                    </td>

                    <td class="py-3.5 px-2.5 border-r border-[#58b347]/25 space-y-1.5" @click.stop>
                      <button type="button" @click="handleBuildV23GtSummary(grp)" class="w-full h-7 px-2 rounded-lg bg-[#2c6623] text-white text-[9.5px] font-black uppercase cursor-pointer">
                        Zbiorczy ↗
                      </button>
                      <button v-if="canAdminEditTickets" type="button" @click="openEditGtModal(grp)" class="w-full h-7 px-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-[9.5px] font-black cursor-pointer">
                        Edytuj GT
                      </button>
                    </td>

                    <td class="py-3.5 px-3 border-r border-[#58b347]/25">
                      <div class="font-black text-xs mb-1">{{ grp.title }}</div>
                      <div class="text-[11px] whitespace-pre-wrap opacity-85">{{ grp.description || '-' }}</div>
                    </td>

                    <td class="py-3.5 px-3 space-y-2" @click.stop>
                      <a v-if="grp.folder_url" :href="grp.folder_url" target="_blank" rel="noopener noreferrer" class="w-full h-8 px-2.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-800 text-[10px] font-black flex items-center justify-center">
                        📁 Teczka GT ↗
                      </a>
                      <TicketOfferAction
                        :ticket="buildV23GtOfferStub(grp)"
                        module="ekoen"
                        :displayCode="grp.gt_number"
                        fullWidth
                        @open-offer-editor="openOfferEditorFromTicket"
                        @jump-to-offer="handleJumpToOfferFromTicket"
                      />
                    </td>
                  </tr>

                  <tr
                    v-else-if="__rowKind === 'GT_SUBBAR'"
                    class="border-b border-l-[6px] !border-l-[#58b347]"
                    :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e2f2df] border-[#58b347]/35'"
                  >
                    <td colspan="8" class="px-4 py-2">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="text-[9.5px] font-black uppercase tracking-widest text-[#2c6623] mr-1">↳ {{ grp.gt_number }}:</span>
                        <button
                          v-for="pill in getV23GtSubPills(grp)"
                          :key="pill.id"
                          type="button"
                          @click="setV23GtSubFilter(grp.id, pill.id)"
                          class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer"
                          :class="getV23GtSubFilter(grp.id) === pill.id ? 'bg-[#58b347] text-white border-[#58b347]' : 'bg-white border-slate-200 text-slate-600'"
                        >
                          {{ pill.label }} ({{ pill.count }})
                        </button>
                      </div>
                    </td>
                  </tr>

                  <tr
                    v-else-if="__rowKind === 'GT_MORE'"
                    class="border-b border-l-[6px] !border-l-[#58b347]"
                    :class="isDark ? 'bg-[#0f2416]' : 'bg-[#e7f5e5]'"
                  >
                    <td colspan="8" class="px-4 py-2 text-center">
                      <button type="button" @click="showMoreV23GtItems(grp.id, 40)" class="px-3.5 py-1 rounded-xl border border-[#58b347]/50 bg-white text-[#2c6623] text-[10px] font-black uppercase cursor-pointer">
                        Pokaż kolejne stacje w {{ grp.gt_number }} (pozostało: {{ remainingCount }}) ▼
                      </button>
                    </td>
                  </tr>

                  <!-- POJEDYNCZE ZGŁOSZENIE LUB STACJA PODRZĘDNA GT W AXON / HISTORII -->
                  <tr
                    v-else
                    class="hover:bg-[#eaf5e9]/80 transition-colors align-top"
                    :class="[
                      t.__isGtItem ? 'border-l-[6px] !border-l-[#58b347]/75' : '',
                      t.__isGtItem
                        ? (isDark ? (idx % 2 === 0 ? 'bg-[#0d1c14]' : 'bg-[#12261b]') : (idx % 2 === 0 ? 'bg-[#f3faf2]' : 'bg-[#e7f4e5]'))
                        : (isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'))
                    ]"
                  >
                    <!-- 1. STACJA QP / STATUSY -->
                    <td class="py-3.5 px-3 border-r space-y-1.5" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span v-if="t.__isGtItem" class="text-[#58b347] font-black text-xs">↳</span>
                        <span
                          @click="openStationAnalyticsIfValid(t)"
                          class="font-black text-[13px] hover:text-[#58b347] cursor-pointer"
                          :class="isDark ? 'text-slate-100' : 'text-slate-900'"
                        >
                          {{ formatShortQp(t.qp_id || t.station_id) }}
                        </span>
                        <span
                          class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase"
                          :class="t.__isGtItem ? 'bg-[#2c6623] text-white' : (isClosedTicket(t) ? 'bg-slate-200 text-slate-700' : 'bg-[#58b347] text-white')"
                        >
                          {{ t.__isGtItem ? t.__gtNumber : (isClosedTicket(t) ? 'ARCHIWUM' : 'BIEŻĄCE') }}
                        </span>
                      </div>

                      <div
                        @click="(!t.__isGtItem && canAdminEditTickets && Boolean(t.ekoen_code)) ? openEditSingleTicketModal(t) : copyValue(getTicketCodeLabel(t, idx))"
                        class="text-[10.5px] font-mono font-bold text-slate-500 cursor-pointer hover:text-[#58b347]"
                      >
                        ID: {{ getTicketCodeLabel(t, idx) }}
                      </div>

                      <div class="flex items-center gap-1 flex-wrap">
                        <a
                          v-if="!t.__isGtItem && buildAxonJobUrl(getTicketCodeLabel(t, idx))"
                          :href="buildAxonJobUrl(getTicketCodeLabel(t, idx))"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-700 text-white text-[9px] font-black uppercase tracking-wider"
                        >
                          AC
                        </a>
                        <span
                          v-if="getAttentionState(t) === 'ACTIVE' || isHighPriorityTicket(t)"
                          class="px-2 py-0.5 rounded bg-red-600 text-white text-[8.5px] font-black uppercase"
                        >
                          {{ getAttentionState(t) === 'ACTIVE' ? 'WYMAGA UWAGI' : 'PRIORYTET' }}
                        </span>
                      </div>

                      <div v-if="t.status && !t.__isGtItem" class="inline-block px-2 py-0.5 rounded bg-sky-600 text-white text-[8.5px] font-black uppercase tracking-wider max-w-full truncate">
                        {{ t.status }}
                      </div>
                    </td>

                    <!-- 2. KLIENT / WIZYTY W GRAFIKU -->
                    <td class="py-3.5 px-3 border-r space-y-1.5" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div
                        @click="copyValue(getTicketClientDisplay(t))"
                        class="font-black text-[11px] uppercase leading-snug cursor-pointer hover:text-[#58b347]"
                        :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                      >
                        {{ getTicketClientDisplay(t) || 'Brak klienta' }}
                      </div>
                      <div class="text-[10.5px] text-slate-500 leading-snug">
                        {{ [t.city, t.address || t.street].filter(Boolean).join(', ') || '-' }}
                      </div>

                      <div
                        v-if="getLatestScheduleEvent(t)"
                        @click="openScheduleModalForTicket(t)"
                        class="mt-1 p-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-extrabold leading-snug cursor-pointer hover:bg-sky-100"
                      >
                        {{ formatSchedFull(getLatestScheduleEvent(t).start_time) }}<br>
                        <span class="font-bold">{{ getTechName(getLatestScheduleEvent(t).technician_id) }}</span>
                      </div>
                    </td>

                    <!-- 3. TECHNIK (KOLOROWA PIGUŁKA) -->
                    <td class="py-3.5 px-3 border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <select
                        :value="getTechName(t.technician_id)"
                        @change="changeTechnician(t, $event.target.value)"
                        :style="getV23TechPillStyle(t.technician_id)"
                        class="w-full py-1.5 px-2 rounded-full border text-[10px] font-extrabold uppercase outline-none cursor-pointer"
                      >
                        <option value="" class="bg-white text-slate-800">Brak technika</option>
                        <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech" class="bg-white text-slate-800">
                          {{ tech.name || tech }}
                        </option>
                      </select>
                    </td>

                    <!-- 4. CZĘŚCI (STAŁY PRZYCISK NA GÓRZE JAK W V1 + KOMPLETACJE BEZ SCROLLBARA POZIOMEGO) -->
                    <td class="py-3.5 px-3 border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div class="max-h-36 overflow-y-auto overflow-x-hidden ticket-custom-scrollbar space-y-1.5 pr-0.5">
                        <button
                          type="button"
                          @click="openStorageOperationForTicket(t)"
                          class="w-full rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-wider border border-dashed flex items-center justify-center gap-1 transition-colors cursor-pointer"
                          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-400 hover:border-[#58b347] hover:text-[#58b347]' : 'bg-white border-slate-300 text-slate-400 hover:border-[#58b347] hover:text-[#58b347]'"
                        >
                          <span>+ {{ getCombinedPartsText(t) ? 'Kolejna część' : 'Dodaj części' }}</span>
                        </button>

                        <div
                          v-if="getCombinedPartsText(t)"
                          @click="openStorageOperationForTicket(t)"
                          class="p-2 rounded-lg bg-[#f0f7f1] border border-[#58b347]/35 text-[10px] font-bold text-slate-800 whitespace-pre-line break-words cursor-pointer"
                        >
                          <span class="block text-[8.5px] font-black uppercase text-[#58b347] mb-0.5">Zużyte z magazynu:</span>
                          {{ getCombinedPartsText(t) }}
                        </div>

                        <div
                          v-for="(blk, bIdx) in getParsedPartsBlocks(t.raw_info, t.req_status)"
                          :key="bIdx"
                          class="p-2 rounded-lg bg-white border border-slate-200 space-y-1 min-w-0"
                        >
                          <span v-if="blk.status" class="inline-block max-w-full truncate px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border" :class="blk.statusColor">
                            {{ blk.status }}
                          </span>
                          <div class="text-[9.5px] font-bold text-slate-700 leading-tight break-words line-clamp-2">
                            {{ blk.lines[0]?.text || '' }}
                          </div>
                          <button
                            v-if="blk.trackingCopyVal"
                            type="button"
                            @click.stop="copyValue(blk.trackingCopyVal)"
                            class="w-full text-left pt-1 border-t border-slate-100 text-[9px] font-mono font-black text-sky-700 hover:underline truncate cursor-pointer"
                            title="Kopiuj numer listu przewozowego"
                          >
                            {{ blk.trackingLabel }}
                          </button>
                        </div>
                      </div>
                    </td>

                    <!-- 5. STATUS ROBOCZY + ROZLICZENIE -->
                    <td class="py-3.5 px-3 border-r space-y-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <select
                        :value="getV23RowStatus(t).isAuto ? getV23RowStatus(t).effectiveStatus : getV23RowStatus(t).operationalStatus"
                        @change="changeStatus(t, $event.target.value)"
                        :title="getV23RowStatus(t).reasons.join(' • ')"
                        class="w-full py-1.5 px-2 rounded-lg border text-[10.5px] font-black outline-none cursor-pointer"
                        :class="getStatusBadgeClass(getV23RowStatus(t).effectiveStatus)"
                      >
                        <option v-if="getV23RowStatus(t).isAuto" :value="getV23RowStatus(t).effectiveStatus" disabled>
                          {{ getV23RowStatus(t).effectiveStatus }} (Auto)
                        </option>
                        <option value="Oczekuje na części">Oczekuje na części</option>
                        <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                        <option value="Wykonano">Wykonano</option>
                      </select>

                      <div class="flex items-center gap-1 w-full">
                        <button
                          type="button"
                          @click="openSettlementFromDiagnose({ ...t, __displayCode: getTicketCodeLabel(t, idx), __rowModule: (t.__isGtItem || t.ekoen_code) ? 'ekoen' : 'axon' })"
                          class="flex-1 min-w-0 py-1 px-2 rounded-lg border text-[9.5px] font-extrabold uppercase cursor-pointer transition-colors flex items-center justify-between gap-1"
                          :class="getRowSettlementBadge(t).badgeClass"
                          :title="getRowSettlementBadge(t).title"
                        >
                          <span class="truncate">{{ getRowSettlementBadge(t).label }}</span>
                          <span>{{ getRowSettlementBadge(t).hasSettlement ? '✎' : '+' }}</span>
                        </button>
                        <button
                          type="button"
                          @click="handleJumpToBilling({ ticket: t, displayCode: getTicketCodeLabel(t, idx), module: (t.__isGtItem || t.ekoen_code) ? 'ekoen' : 'axon' })"
                          class="w-6 h-[25px] rounded-lg border text-[10px] font-black flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                          :class="getRowSettlementBadge(t).jumpBtnClass"
                          title="Otwórz to zlecenie w module Rozliczenia i Biling"
                        >↗</button>
                      </div>
                    </td>

                    <!-- 6. NARZĘDZIA -->
                    <td class="py-3.5 px-2.5 border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div class="flex flex-col gap-1.5">
                        <button
                          type="button"
                          @click="openScheduleModalForTicket(t)"
                          class="h-7 px-2 rounded-lg border border-sky-300 bg-white hover:bg-sky-50 text-sky-700 text-[10px] font-black cursor-pointer transition-colors"
                        >
                          Planuj
                        </button>

                        <div v-if="getRowReportInfo(t, idx).hasExistingReport" class="flex items-center rounded-lg border border-[#58b347] bg-[#f0f7f1] overflow-hidden h-7">
                          <a
                            :href="getRowReportInfo(t, idx).url"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="openDocUrlSafe(getRowReportInfo(t, idx).url, $event)"
                            class="flex-1 min-w-0 text-left text-[9px] font-black text-[#2c6623] hover:bg-[#eaf5e9] py-1 truncate px-1.5"
                            :title="`Dodano raport: ${cleanRepBtnName(getRowReportInfo(t, idx).reports[0]?.fileName)}`"
                          >
                            📄 {{ cleanRepBtnName(getRowReportInfo(t, idx).reports[0]?.fileName) }}
                          </a>
                          <button
                            type="button"
                            @click="openReportGeneratorForTicket(t, idx)"
                            class="px-1.5 border-l border-[#58b347]/30 text-[#2c6623] font-black text-[10px] hover:bg-[#eaf5e9] cursor-pointer h-full shrink-0"
                            title="Dodaj kolejny raport"
                          >+</button>
                        </div>
                        <button
                          v-else
                          type="button"
                          @click="openReportGeneratorForTicket(t, idx)"
                          class="h-7 px-2 rounded-lg border border-[#58b347] bg-white hover:bg-[#f0f7f1] text-[#499b3a] text-[10px] font-black cursor-pointer transition-colors"
                        >
                          Raport
                        </button>

                        <button
                          type="button"
                          @click="openDiagnose(t)"
                          class="h-7 px-2 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-700 text-[10px] font-black cursor-pointer transition-colors"
                        >
                          Diagnoza
                        </button>

                        <a
                          v-if="buildEosUrl(t)"
                          :href="buildEosUrl(t)"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="h-7 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-[#58b347] text-[10px] font-black flex items-center justify-center transition-colors"
                        >
                          EOS
                        </a>
                      </div>
                    </td>

                    <!-- 7. SZCZEGÓŁOWY OPIS ZGŁOSZENIA -->
                    <td class="py-3.5 px-3 border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
                      <div
                        class="max-h-40 overflow-y-auto ticket-custom-scrollbar rounded-xl p-2.5 text-[11px] leading-relaxed space-y-1.5 border"
                        :class="isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50/80 border-slate-200/80 text-slate-700'"
                      >
                        <div v-if="t.title || t.subject" class="font-black border-b border-dashed pb-1" :class="isDark ? 'text-slate-100 border-slate-800' : 'text-slate-900 border-slate-200'">
                          {{ t.title || t.subject }}
                        </div>
                        <div class="text-[10px] text-slate-500 leading-snug">
                          <div><strong>Klient:</strong> {{ getTicketClientDisplay(t) || '-' }}</div>
                          <div v-if="getTicketContactPersonDisplay(t) || t.contact_phone || t.contact_email">
                            <strong>Kontakt:</strong> {{ [getTicketContactPersonDisplay(t), t.contact_phone, t.contact_email].filter(Boolean).join(' | ') }}
                          </div>
                          <div><strong>QP:</strong> {{ t.qp_id_full || t.qp_id || t.station_id || '-' }} • <strong>Kategoria:</strong> {{ t.category || '-' }}</div>
                        </div>
                        <div class="whitespace-pre-wrap break-words pt-1 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-200/60'">{{ t.description || '-' }}</div>

                        <div
                          v-if="t.raw_diagnoza"
                          @click="openDiagnose(t)"
                          class="mt-1.5 p-2 rounded-lg bg-[#f0f7f1] border border-[#58b347]/30 text-[10.5px] font-semibold text-slate-800 whitespace-pre-wrap break-words cursor-pointer"
                        >
                          <span class="font-black uppercase text-[9px] text-[#499b3a] block mb-0.5">Diagnoza EKOEN:</span>
                          {{ t.raw_diagnoza }}
                        </div>
                      </div>
                    </td>

                    <!-- 8. NOTATKA I ZAŁĄCZNIKI (Z WGRYWANIEM DOWOLNYCH PLIKÓW I DRAG & DROP) -->
                    <td
                      class="py-3.5 px-3 space-y-2 transition-colors"
                      :class="v2DragTargetKey === key ? 'ring-2 ring-inset ring-[#58b347] bg-[#f0f7f1]/80' : ''"
                      @dragover.prevent="v2DragTargetKey = key"
                      @dragleave="v2DragTargetKey === key ? (v2DragTargetKey = '') : null"
                      @drop.prevent="handleV2RowFileDrop($event, t)"
                    >
                      <textarea
                        :value="t.notes || ''"
                        @change="saveQuickTicketNote(t, $event.target.value)"
                        placeholder="Wpisz notatkę..."
                        class="w-full h-20 text-[11px] font-medium rounded-xl border focus:border-[#58b347] p-2 outline-none resize-y"
                        :class="isDark ? 'bg-slate-950 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                      ></textarea>

                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          @click="openAttachmentsList(t)"
                          class="flex-1 h-8 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-colors truncate"
                          title="Otwórz Teczkę Sprawy i przeglądaj lub wgrywaj dokumenty"
                        >
                          <span class="text-amber-400">📁</span>
                          <span class="truncate">Teczka</span>
                        </button>
                        <button
                          type="button"
                          @click="triggerQuickRowFiles(t)"
                          class="flex-1 h-8 px-2 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-black uppercase cursor-pointer transition-colors truncate"
                          title="Wgraj pliki (zdjęcia, PDF, logi, dokumenty) do Teczki Sprawy lub upuść je na tę komórkę"
                        >
                          + Wgraj pliki
                        </button>
                      </div>

                      <TicketOfferAction
                        :ticket="t"
                        :module="(t.__isGtItem || t.ekoen_code) ? 'ekoen' : 'axon'"
                        :displayCode="getTicketCodeLabel(t, idx)"
                        fullWidth
                        @open-offer-editor="openOfferEditorFromTicket"
                        @jump-to-offer="handleJumpToOfferFromTicket"
                      />
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </template>

    <!-- ========================================================================= -->
    <!-- WIDOK KLASYCZNY (Wersja v3 - Czysta lista -> Karta Pojedynczego Zlecenia) -->
    <!-- ========================================================================= -->
    <template v-else-if="settingsStore.ticketsViewMode === 'v3'">
      <!-- EKRAN A: KLASYCZNA, PRZEJRZYSTA LISTA ZGŁOSZEŃ -->
      <div v-if="!currentDetailTicket" class="flex-1 overflow-y-auto overflow-x-hidden ticket-custom-scrollbar flex flex-col" @scroll="handleScroll">

        <UniversalKpi
          title="Centrum Zgłoszeń"
          subtitle="Klasyczna lista zgłoszeń — kliknij pozycję, aby otworzyć kartę zlecenia."
          :views="ticketModuleViews"
          :activeView="store.activeModule"
          :activeTabs="store.activeTabs"
          :tabs="store.kpiTabs"
          :tabCounts="tabCounts"
          @switch-view="switchModule"
          @select-tab="setActiveTab"
          @edit-tab="editTab"
          @delete-tab="confirmDeleteTab"
          @open-modal="openNewTabModal"
          @reorder-tabs="handleReorderTabs"
          @save-settings="saveUserConfig"
        />

        <!-- Pasek wyszukiwania i szybkich filtrów V3 -->
        <div class="px-4 sm:px-6 lg:px-8 pt-1 pb-3">
          <div
            class="border rounded-2xl p-3 shadow-2xs flex flex-wrap items-center gap-2.5"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <input
              type="text"
              placeholder="Szukaj po ID zlecenia, kodzie GT, numerze QP, tytule, kliencie lub techniku..."
              :value="store.searchQueriesMain[0]?.text || ''"
              @input="setMainSearchText($event.target.value)"
              class="flex-1 min-w-[240px] h-10 px-4 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none transition-colors"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
            />

            <select
              v-model="v23TechFilter"
              class="h-10 px-3.5 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            >
              <option value="ALL">Wszyscy technicy</option>
              <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                {{ tech.name || tech }}
              </option>
            </select>

            <select
              v-model="v23StatusFilter"
              class="h-10 px-3.5 text-xs font-bold border focus:border-[#58b347] rounded-xl outline-none cursor-pointer"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            >
              <option value="ALL">Wszystkie statusy</option>
              <option value="nowe">Nowe</option>
              <option value="części">Oczekuje na części</option>
              <option value="realizacj">Oczekuje na realizację</option>
              <option value="wykonano">Wykonano</option>
              <option value="wstępnie">Wstępnie rozliczone</option>
            </select>

            <span
              class="h-10 px-3.5 rounded-xl border text-[11px] font-black uppercase flex items-center gap-1.5"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-500'"
            >
              Pozycji: <strong class="text-[#58b347] text-xs">{{ v23FilteredTickets.length + v23FilteredGtGroups.length }}</strong>
            </span>

            <button
              v-if="store.activeModule === 'ekoen'"
              type="button"
              @click="openAddTicketModal"
              class="h-10 px-4 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer transition-colors"
            >
              + Nowe zgłoszenie
            </button>
          </div>

          <div v-if="store.activeJumpBanner" class="mt-2.5 rounded-2xl border border-[#58b347]/35 bg-[#f0f7f1] px-4 py-2.5 flex items-center justify-between gap-3 flex-wrap shadow-2xs animate-fadeIn">
            <div class="flex items-center gap-2 text-xs font-bold text-slate-800 min-w-0 flex-wrap">
              <span class="w-2 h-2 rounded-full bg-[#58b347] shrink-0"></span>
              <span class="text-slate-500 uppercase text-[10px] font-black tracking-wider">Filtr ze skoku:</span>
              <span class="font-mono font-black text-[#2c6623] truncate">{{ store.activeJumpBanner.searchStr }}</span>
              <span v-if="store.activeJumpBanner.returnOfferLabel" class="text-[11px] text-slate-500 truncate">
                (z oferty {{ store.activeJumpBanner.returnOfferLabel }})
              </span>
              <span v-else-if="store.activeJumpBanner.fromView === 'schedule'" class="text-[11px] text-slate-500 truncate">
                (z {{ store.activeJumpBanner.returnScheduleLabel || 'Harmonogramu' }})
              </span>
            </div>
            <div class="flex items-center gap-2 ml-auto shrink-0">
              <button
                type="button"
                @click="clearTicketJumpFilter"
                class="px-3 py-1 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                Pokaż wszystkie zgłoszenia ✕
              </button>
              <button
                v-if="store.activeJumpBanner.fromView === 'offers'"
                type="button"
                @click="returnToOfferFromTicketJump"
                class="px-3 py-1 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
              >
                ← Wróć do {{ store.activeJumpBanner.returnOfferLabel || 'Ofert' }}
              </button>
              <button
                v-else-if="store.activeJumpBanner.fromView === 'schedule'"
                type="button"
                @click="returnToScheduleFromTicketJump"
                class="px-3 py-1 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors shadow-2xs"
              >
                ← Wróć do {{ store.activeJumpBanner.returnScheduleLabel || 'Harmonogramu' }}
              </button>
            </div>
          </div>
        </div>

        <!-- Klasyczna lista V3 (wspólna dla pojedynczych zleceń oraz Akcji Grupowych GT) -->
        <div class="px-4 sm:px-6 lg:px-8 pb-14">
          <div
            class="border rounded-2xl shadow-sm max-md:overflow-x-auto"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <table class="w-full max-md:min-w-[820px] table-fixed text-left border-collapse">
              <thead
                class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[90] shadow-sm"
                :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
              >
                <tr>
                  <th class="py-3.5 px-5 w-[160px] rounded-tl-2xl cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('code')">ID Zlecenia</th>
                  <th class="py-3.5 px-4 w-[180px] cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('station')">Numer QP / Postęp</th>
                  <th class="py-3.5 px-4 w-[205px] cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('client_contact')">Klient</th>
                  <th class="py-3.5 px-4 cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('description')">Tytuł Zgłoszenia</th>
                  <th class="py-3.5 px-4 w-[185px] cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('tech_parts')">Technik / Zespół</th>
                  <th class="py-3.5 px-5 w-[215px] rounded-tr-2xl text-right" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'">Status</th>
                </tr>
              </thead>

              <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="v23UnifiedRows.length === 0">
                  <td colspan="6" class="p-12 text-center text-slate-400 font-bold">Brak zgłoszeń pasujących do wybranych filtrów.</td>
                </tr>

                <template
                  v-for="{ __rowKind, key, grp, ticket, idx, remainingCount } in v23UnifiedRows"
                  :key="'v3_' + key"
                >
                  <!-- WIERSZ GŁÓWNY AKCJI GRUPOWEJ (GT-XXX) W TABELI V3 -->
                  <tr
                    v-if="__rowKind === 'GT_MASTER'"
                    @click="toggleV23ExpandGt(grp.id)"
                    class="transition-all border-y-2 border-l-[6px] !border-l-[#58b347] cursor-pointer"
                    :class="isDark
                      ? (isV23GtExpanded(grp.id)
                        ? 'bg-gradient-to-r from-[#18381f] via-[#132b1b] to-[#0f1f18] border-y-[#58b347]/55'
                        : 'bg-gradient-to-r from-[#142e19] via-[#102418] to-slate-900 hover:from-[#19381f] border-y-[#58b347]/40')
                      : (isV23GtExpanded(grp.id)
                        ? 'bg-gradient-to-r from-[#cfeac9] via-[#dff2dc] to-[#e9f7e7] border-y-[#58b347]/55'
                        : 'bg-gradient-to-r from-[#daf0d5] via-[#e7f5e4] to-[#f0faf0] hover:from-[#cfeac9] border-y-[#58b347]/40')"
                  >
                    <!-- 1. Kod akcji GT -->
                    <td class="py-3.5 px-5 align-middle">
                      <span class="inline-block px-2 py-0.5 rounded-md bg-[#2c6623] text-white text-[8.5px] font-black uppercase tracking-widest mb-1">
                        AKCJA GRUPOWA
                      </span>
                      <div
                        @click.stop="canAdminEditTickets ? openEditGtModal(grp) : copyValue(grp.gt_number)"
                        class="font-mono font-black text-[14px] hover:text-[#58b347]"
                        :class="isDark ? 'text-emerald-300' : 'text-[#1c4516]'"
                      >
                        {{ grp.gt_number }}{{ canAdminEditTickets ? ' ✎' : '' }}
                      </div>
                      <div class="text-[10px] font-extrabold uppercase mt-0.5" :class="isDark ? 'text-emerald-400/80' : 'text-[#2c6623]'">
                        {{ grp.action_type || 'PRZEGLĄD' }}
                      </div>
                    </td>

                    <!-- 2. Liczba stacji + postęp + czas trwania w barwach EKOEN -->
                    <td class="py-3.5 px-4 align-middle space-y-1.5">
                      <div class="flex items-center justify-between text-xs font-black" :class="isDark ? 'text-slate-100' : 'text-[#1c4516]'">
                        <span>{{ getV23GtStats(grp).done }} / {{ getV23GtStats(grp).total }} stacji</span>
                        <span class="text-[#58b347] font-mono">{{ getV23GtStats(grp).pct }}%</span>
                      </div>
                      <div class="w-full h-1.5 rounded-full overflow-hidden border" :class="isDark ? 'bg-slate-950 border-emerald-500/25' : 'bg-white/85 border-[#58b347]/30'">
                        <div class="h-full bg-[#58b347] transition-all" :style="{ width: `${getV23GtStats(grp).pct}%` }"></div>
                      </div>
                      <div
                        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-black max-w-full truncate"
                        :class="isDark ? 'bg-[#0b1120]/90 text-emerald-300 border-[#58b347]/45' : 'bg-white/95 text-[#23531c] border-[#58b347]/50'"
                      >
                        <svg class="w-3 h-3 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 15"/></svg>
                        <span class="truncate">{{ grp.planned_months }}m • {{ formatV23GtShortDate(grp.start_date) }}–{{ formatV23GtShortDate(grp.end_date) }}</span>
                      </div>
                    </td>

                    <!-- 3. Klient akcji GT -->
                    <td class="py-3.5 px-4 align-middle">
                      <div class="font-black text-xs uppercase line-clamp-2 leading-snug" :class="isDark ? 'text-white' : 'text-[#1c4516]'">
                        {{ grp.client_name || 'EKOEN' }}
                      </div>
                    </td>

                    <!-- 4. Tytuł akcji + szybkie przyciski zarządcze -->
                    <td class="py-3.5 px-4 align-middle">
                      <div class="font-black text-[13px] line-clamp-1" :class="isDark ? 'text-white' : 'text-[#1c4516]'">
                        {{ grp.title }}
                      </div>
                      <div v-if="grp.description" class="text-[11px] line-clamp-1 mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                        {{ grp.description }}
                      </div>

                      <div class="flex items-center gap-1.5 flex-wrap mt-2" @click.stop>
                        <button
                          v-if="canAdminEditTickets"
                          type="button"
                          @click="openV23GtBulkFromRow(grp)"
                          class="px-2.5 py-1 rounded-lg border border-[#58b347]/50 bg-white hover:bg-[#f0f7f1] text-[#23531c] text-[9.5px] font-black uppercase cursor-pointer"
                        >
                          ✎ Edycja masowa{{ getV23GtSelectedIds(grp.id).length ? ` (${getV23GtSelectedIds(grp.id).length})` : '' }}
                        </button>
                        <button
                          type="button"
                          :disabled="v23GeneratingSummaryId === grp.id"
                          @click="handleBuildV23GtSummary(grp)"
                          class="px-2.5 py-1 rounded-lg bg-[#2c6623] hover:bg-[#23531c] text-white text-[9.5px] font-black uppercase cursor-pointer disabled:opacity-50"
                        >
                          {{ v23GeneratingSummaryId === grp.id ? 'Generuję...' : `Zbiorczy (${getV23GtStats(grp).pdfs} PDF) ↗` }}
                        </button>
                        <a
                          v-if="grp.folder_url"
                          :href="grp.folder_url"
                          target="_blank"
                          rel="noopener noreferrer"
                          class="px-2 py-1 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[9.5px] font-black uppercase"
                        >
                          📁 Teczka GT
                        </a>
                        <button
                          v-if="canAdminEditTickets"
                          type="button"
                          @click="openEditGtModal(grp)"
                          class="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:border-[#58b347] text-slate-700 text-[9.5px] font-black uppercase cursor-pointer"
                        >
                          + Stacje
                        </button>
                        <button
                          v-if="canAdminEditTickets"
                          type="button"
                          @click="confirmDeleteGtAction(grp)"
                          class="px-2 py-1 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-[9.5px] font-black uppercase cursor-pointer"
                        >
                          Usuń
                        </button>
                      </div>
                    </td>

                    <!-- 4. Zespół techników -->
                    <td class="py-3.5 px-4 align-middle">
                      <div class="flex flex-wrap gap-1">
                        <span
                          v-for="tName in getV23GtTeam(grp).slice(0, 3)"
                          :key="tName"
                          class="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border truncate max-w-full"
                          :style="getV23TechPillStyle(tName)"
                        >
                          {{ tName }}
                        </span>
                        <span
                          v-if="getV23GtTeam(grp).length > 3"
                          class="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-white/80 border border-[#58b347]/40 text-[#23531c]"
                        >
                          +{{ getV23GtTeam(grp).length - 3 }}
                        </span>
                        <span v-if="getV23GtTeam(grp).length === 0" class="text-[11px] italic text-slate-400">Brak zespołu</span>
                      </div>
                    </td>

                    <!-- 5. Status akcji + przycisk rozwinięcia stacji -->
                    <td class="py-3.5 px-5 align-middle text-right" @click.stop>
                      <div class="inline-flex flex-col items-end gap-1.5">
                        <select
                          v-if="canAdminEditTickets"
                          :value="grp.status || 'W REALIZACJI'"
                          @change="changeV23GtMasterStatus(grp, $event.target.value)"
                          class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer bg-[#58b347] text-white border-[#499b3a]"
                        >
                          <option value="W REALIZACJI" class="bg-white text-slate-800">W REALIZACJI</option>
                          <option value="WSTRZYMANA" class="bg-white text-slate-800">WSTRZYMANA</option>
                          <option value="ZAKOŃCZONA" class="bg-white text-slate-800">ZAKOŃCZONA</option>
                        </select>
                        <span v-else class="px-2.5 py-1 rounded-lg bg-[#58b347] text-white text-[10px] font-black uppercase">
                          {{ grp.status || 'W REALIZACJI' }}
                        </span>

                        <button
                          type="button"
                          @click="toggleV23ExpandGt(grp.id)"
                          class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase cursor-pointer transition-colors"
                          :class="isV23GtExpanded(grp.id)
                            ? 'bg-[#2c6623] text-white border-[#2c6623]'
                            : 'bg-white/95 border-[#58b347]/50 text-[#23531c] hover:bg-[#58b347] hover:text-white'"
                        >
                          {{ isV23GtExpanded(grp.id) ? 'Zwiń stacje ▲' : `Stacje (${getV23GtStats(grp).total}) ▼` }}
                        </button>
                      </div>
                    </td>
                  </tr>

                  <!-- PASEK POD-FILTRÓW ROZWINIĘTEJ AKCJI GT W V3 -->
                  <tr
                    v-else-if="__rowKind === 'GT_SUBBAR'"
                    class="border-b border-l-[6px] !border-l-[#58b347]"
                    :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e2f2df] border-[#58b347]/35'"
                  >
                    <td colspan="6" class="px-5 py-2">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="text-[9.5px] font-black uppercase tracking-widest text-[#2c6623] mr-1">
                            ↳ {{ grp.gt_number }}:
                          </span>
                          <button
                            v-for="pill in getV23GtSubPills(grp)"
                            :key="pill.id"
                            type="button"
                            @click="setV23GtSubFilter(grp.id, pill.id)"
                            class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                            :class="getV23GtSubFilter(grp.id) === pill.id
                              ? 'bg-[#58b347] text-white border-[#58b347]'
                              : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600')"
                          >
                            {{ pill.label }} ({{ pill.count }})
                          </button>

                          <input
                            type="text"
                            :value="v23GtSearchByGroup[grp.id] || ''"
                            @input="v23GtSearchByGroup[grp.id] = $event.target.value"
                            :placeholder="`Szukaj QP lub miasta w ${grp.gt_number}...`"
                            class="h-7 px-2.5 rounded-lg border text-[10.5px] font-bold outline-none focus:border-[#58b347] w-48"
                            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
                          />
                        </div>

                        <div v-if="canAdminEditTickets" class="flex items-center gap-1.5">
                          <button
                            type="button"
                            @click="toggleSelectAllV23GtSubItems(grp)"
                            class="px-2.5 py-1 rounded-lg border text-[9.5px] font-extrabold uppercase cursor-pointer"
                            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
                          >
                            {{ areAllVisibleV23GtSelected(grp) ? 'Odznacz widoczne' : `Zaznacz widoczne (${getV23FilteredGtSubItems(grp).length})` }}
                          </button>
                          <button
                            v-if="getV23GtSelectedIds(grp.id).length > 0"
                            type="button"
                            @click="openV23GtBulkFromRow(grp)"
                            class="px-3 py-1 rounded-lg bg-[#58b347] hover:bg-[#499b3a] text-white text-[9.5px] font-black uppercase tracking-wider cursor-pointer shadow-2xs"
                          >
                            ✎ Edytuj zaznaczone ({{ getV23GtSelectedIds(grp.id).length }})
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>

                  <!-- PRZYCISK DOŁADOWANIA KOLEJNYCH STACJI GT W V3 -->
                  <tr
                    v-else-if="__rowKind === 'GT_MORE'"
                    class="border-b border-l-[6px] !border-l-[#58b347]"
                    :class="isDark ? 'bg-[#0f2416] border-[#58b347]/30' : 'bg-[#e7f5e5] border-[#58b347]/35'"
                  >
                    <td colspan="6" class="px-5 py-2 text-center">
                      <div class="inline-flex items-center gap-3">
                        <button
                          type="button"
                          @click="showMoreV23GtItems(grp.id, 40)"
                          class="px-3.5 py-1 rounded-xl border border-[#58b347]/50 bg-white hover:bg-[#f0f7f1] text-[#2c6623] text-[10px] font-black uppercase tracking-wider cursor-pointer"
                        >
                          Pokaż kolejne stacje w {{ grp.gt_number }} (pozostało: {{ remainingCount }}) ▼
                        </button>
                        <button type="button" @click="showMoreV23GtItems(grp.id, 9999)" class="text-[10px] font-extrabold text-[#2c6623] hover:underline cursor-pointer">
                          Pokaż wszystkie
                        </button>
                      </div>
                    </td>
                  </tr>

                  <!-- POJEDYNCZE ZGŁOSZENIE LUB STACJA PODRZĘDNA GT-XXX/001 -->
                  <tr
                    v-else
                    @click="openDetailScreen(ticket)"
                    class="hover:bg-[#eaf5e9]/80 transition-colors cursor-pointer group"
                    :class="[
                      ticket.__isGtItem ? 'border-l-[6px] !border-l-[#58b347]/75' : '',
                      ticket.__isGtItem && isV23GtItemSelected(ticket.__gtId, ticket.id)
                        ? (isDark ? 'bg-emerald-950/40' : 'bg-[#dff1dc]')
                        : (ticket.__isGtItem
                          ? (isDark ? (idx % 2 === 0 ? 'bg-[#0d1c14]' : 'bg-[#12261b]') : (idx % 2 === 0 ? 'bg-[#f3faf2]' : 'bg-[#e7f4e5]'))
                          : (isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')))
                    ]"
                  >
                    <!-- 1. ID Zlecenia -->
                    <td class="py-3.5 px-5 align-middle">
                      <div class="flex items-center gap-1.5">
                        <input
                          v-if="ticket.__isGtItem && canAdminEditTickets"
                          type="checkbox"
                          :checked="isV23GtItemSelected(ticket.__gtId, ticket.id)"
                          @click.stop
                          @change="toggleV23GtItemSelect(ticket.__gtId, ticket.id)"
                          class="w-3.5 h-3.5 rounded accent-[#58b347] cursor-pointer shrink-0"
                        />
                        <span v-if="ticket.__isGtItem" class="text-[#58b347] font-black text-xs leading-none">↳</span>
                        <span
                          v-if="getAttentionState(ticket) === 'ACTIVE'"
                          class="w-2 h-2 rounded-full bg-red-600 shrink-0"
                          :title="`Wymaga uwagi: ${ticket.attention_note || ''}`"
                        ></span>
                        <span
                          class="font-mono font-black text-[13px] group-hover:text-[#58b347] truncate"
                          :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                        >
                          #{{ getTicketCodeLabel(ticket, idx) }}
                        </span>
                      </div>
                      <div class="flex items-center gap-1.5 mt-0.5">
                        <span class="text-[10px] font-bold uppercase text-slate-400">
                          {{ ticket.category || ticket.priority || 'SERWIS' }}
                        </span>
                        <button
                          v-if="ticket.__isGtItem && canAdminEditTickets"
                          type="button"
                          @click.stop="confirmDetachGtItem({ group: ticket.__gtGroup, item: ticket.__rawItem })"
                          class="px-1.5 py-0.5 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[8.5px] font-black uppercase cursor-pointer"
                          title="Odepnij ze stacji GT do samodzielnego zlecenia Ekoen"
                        >
                          Odepnij ↗
                        </button>
                      </div>
                    </td>

                    <!-- 2. Numer QP Stacji -->
                    <td class="py-3.5 px-4 align-middle">
                      <div class="font-mono font-black text-sm text-[#58b347]">
                        {{ formatShortQp(ticket.qp_id || ticket.station_id) }}
                      </div>
                      <div class="text-[10.5px] text-slate-400 font-medium truncate max-w-[175px]">
                        {{ [ticket.city, ticket.product || ticket.manufacturer].filter(Boolean).join(' • ') || '-' }}
                      </div>
                    </td>

                    <!-- 3. Klient -->
                    <td class="py-3.5 px-4 align-middle">
                      <div
                        class="font-extrabold text-xs uppercase line-clamp-1"
                        :class="getTicketClientDisplay(ticket) ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400 italic'"
                      >
                        {{ getTicketClientDisplay(ticket) || 'Brak klienta' }}
                      </div>
                      <div v-if="getTicketContactPersonDisplay(ticket) || ticket.contact_phone" class="text-[10.5px] text-slate-400 truncate mt-0.5">
                        {{ [getTicketContactPersonDisplay(ticket), ticket.contact_phone].filter(Boolean).join(' • ') }}
                      </div>
                    </td>

                    <!-- 4. Tytuł zgłoszenia -->
                    <td class="py-3.5 px-4 align-middle">
                      <div class="font-extrabold text-[13px] line-clamp-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        {{ ticket.title || ticket.subject || firstLineOf(ticket.description) || 'Zgłoszenie serwisowe' }}
                      </div>
                      <div class="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        <span v-if="ticket.raw_diagnoza" class="text-[#58b347] font-semibold">Diagnoza: {{ firstLineOf(ticket.raw_diagnoza) }}</span>
                        <span v-else-if="ticket.description">{{ ticket.description }}</span>
                        <span v-else>-</span>
                      </div>
                    </td>

                    <!-- 4. Technik (kolorowa pigułka spójna z V1) -->
                    <td class="py-3.5 px-4 align-middle">
                      <span
                        v-if="getTechName(ticket.technician_id)"
                        class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[10.5px] font-extrabold uppercase max-w-full truncate"
                        :style="getV23TechPillStyle(ticket.technician_id)"
                      >
                        <span class="truncate">{{ getTechName(ticket.technician_id) }}</span>
                      </span>
                      <span v-else class="text-[11px] italic text-slate-400">Nie przypisano</span>
                    </td>

                    <!-- 5. Status (równa pigułka z czarnym napisem) + strzałka -->
                    <td class="py-3.5 px-5 align-middle text-right">
                      <div class="inline-flex items-center gap-2.5 justify-end">
                        <span
                          class="inline-flex items-center justify-center w-[172px] h-7 px-3 rounded-full border text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap text-center leading-none shadow-2xs"
                          :class="getStatusBadgeClass(getV23RowStatus(ticket).effectiveStatus)"
                        >
                          {{ getV23RowStatus(ticket).effectiveStatus }}
                        </span>
                        <svg class="w-4 h-4 text-slate-300 group-hover:text-[#58b347] group-hover:translate-x-0.5 transition-all shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="9 18 15 12 9 6"/></svg>
                      </div>
                    </td>
                  </tr>
                </template>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- EKRAN B: KARTA POJEDYNCZEGO ZGŁOSZENIA V3 (UPORZĄDKOWANE POLA I OPCJE) -->
      <div
        v-else
        class="flex-1 overflow-y-auto ticket-custom-scrollbar transition-colors"
        :class="isDark ? 'bg-[#0b1120]' : 'bg-[#f4f6f8]'"
      >

        <!-- Górny pasek nawigacji karty -->
        <div
          class="border-b px-4 sm:px-6 lg:px-8 py-3.5 sticky top-0 z-30 shadow-2xs flex flex-wrap items-center justify-between gap-3"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="closeDetailScreen"
              class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
              :class="isDark
                ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[#58b347]'
                : 'bg-slate-100 hover:bg-[#f0f7f1] border-slate-200 hover:border-[#58b347]/40 text-slate-700 hover:text-[#2c6623]'"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
              <span>Lista zgłoszeń</span>
            </button>

            <div
              class="flex items-center border rounded-xl overflow-hidden h-9"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
            >
              <button
                type="button"
                :disabled="!adjacentDetailTickets.prev"
                @click="adjacentDetailTickets.prev && openDetailScreen(adjacentDetailTickets.prev)"
                class="px-2.5 h-full text-xs font-black disabled:opacity-35 cursor-pointer"
                :class="isDark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-600 hover:bg-slate-200/60'"
                title="Poprzednie zgłoszenie na liście"
              >‹ Poprzednie</button>
              <button
                type="button"
                :disabled="!adjacentDetailTickets.next"
                @click="adjacentDetailTickets.next && openDetailScreen(adjacentDetailTickets.next)"
                class="px-2.5 h-full border-l text-xs font-black disabled:opacity-35 cursor-pointer"
                :class="isDark ? 'border-slate-700 text-slate-300 hover:bg-slate-800' : 'border-slate-200 text-slate-600 hover:bg-slate-200/60'"
                title="Następne zgłoszenie na liście"
              >Następne ›</button>
            </div>

            <!-- Oznaczenie przynależności do Akcji Grupowej GT -->
            <span
              v-if="currentDetailTicket.__isGtItem"
              class="h-9 px-3 rounded-xl bg-[#2c6623] text-white text-xs font-mono font-black uppercase tracking-wider flex items-center gap-1.5"
            >
              <span>Akcja {{ currentDetailTicket.__gtNumber }}</span>
            </span>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <!-- Akcje stacji podrzędnej GT (Odepnij / Usuń ze stacji GT) -->
            <template v-if="currentDetailTicket.__isGtItem && canAdminEditTickets">
              <button
                type="button"
                @click="confirmDetachGtItem({ group: currentDetailTicket.__gtGroup, item: currentDetailTicket.__rawItem })"
                class="h-9 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                title="Odepnij z akcji grupowej i utwórz samodzielne zlecenie w Ekoen"
              >
                Odepnij do Ekoen ↗
              </button>
              <button
                type="button"
                @click="confirmRemoveGtItem({ group: currentDetailTicket.__gtGroup, item: currentDetailTicket.__rawItem })"
                class="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
                title="Usuń tę stację z akcji grupowej"
              >
                Usuń z GT ✕
              </button>
            </template>

            <a
              v-if="buildEosUrl(currentDetailTicket)"
              :href="buildEosUrl(currentDetailTicket)"
              target="_blank"
              rel="noopener noreferrer"
              class="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 border border-slate-700"
            >
              <span>E<span class="text-[#58b347]">{}</span>S Stacji ↗</span>
            </a>

            <a
              v-if="!currentDetailTicket.__isGtItem && store.activeModule !== 'ekoen' && buildAxonJobUrl(getTicketCodeLabel(currentDetailTicket, 0))"
              :href="buildAxonJobUrl(getTicketCodeLabel(currentDetailTicket, 0))"
              target="_blank"
              rel="noopener noreferrer"
              class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-white' : 'bg-white border-slate-200 hover:border-slate-800 text-slate-700'"
            >
              <span>Axon Connect ↗</span>
            </a>

            <span
              class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center"
              :class="getStatusBadgeClass(getV23RowStatus(currentDetailTicket).effectiveStatus)"
            >
              {{ getV23RowStatus(currentDetailTicket).effectiveStatus }}
            </span>
          </div>
        </div>

        <!-- Główna siatka karty pojedynczego zgłoszenia -->
        <div class="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          <!-- LEWA KOLUMNA (8/12): DANE ZGŁOSZENIA, OPIS, DIAGNOZA, CZĘŚCI -->
          <div class="lg:col-span-8 flex flex-col gap-6">

            <!-- Karta 1: Nagłówek i uporządkowane pola Stacji / Klienta -->
            <div
              class="border rounded-2xl p-6 shadow-2xs space-y-5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex flex-wrap items-start justify-between gap-3 border-b pb-4" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <div>
                  <div class="flex items-center gap-2 flex-wrap mb-1.5">
                    <span
                      @click="copyValue(getTicketCodeLabel(currentDetailTicket, 0))"
                      class="px-2.5 py-1 rounded-lg border font-mono font-black text-xs cursor-pointer hover:border-[#58b347]"
                      :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-100' : 'bg-slate-100 border-slate-200 text-slate-800'"
                      title="Kopiuj ID zlecenia"
                    >
                      #{{ getTicketCodeLabel(currentDetailTicket, 0) }}
                    </span>
                    <button
                      v-if="getOriginZglForView(currentDetailTicket)"
                      type="button"
                      @click="openHotlineThreadFromTickets(currentDetailTicket, 0)"
                      class="px-2.5 py-1 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] hover:bg-[var(--acc)] text-[var(--acc)] hover:text-white font-mono font-black text-xs cursor-pointer transition-colors"
                    >
                      💬 Wątek #{{ getOriginZglForView(currentDetailTicket) }} ↗
                    </button>
                    <button
                      type="button"
                      @click="openStationAnalyticsIfValid(currentDetailTicket)"
                      class="px-2.5 py-1 rounded-lg bg-[#f0f7f1] border border-[#58b347]/35 font-mono font-black text-xs text-[#2c6623] hover:bg-[#eaf5e9] cursor-pointer"
                      title="Otwórz analitykę i historię tej stacji QP"
                    >
                      {{ formatShortQp(currentDetailTicket.qp_id || currentDetailTicket.station_id) }} (Historia stacji ↗)
                    </button>
                    <span class="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 text-[10.5px] font-black uppercase text-sky-700">
                      {{ currentDetailTicket.category || currentDetailTicket.priority || 'SERWIS' }}
                    </span>
                  </div>

                  <div class="flex items-center gap-3 flex-wrap">
                    <h1 class="text-lg sm:text-xl font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
                      {{ currentDetailTicket.title || currentDetailTicket.subject || 'Zgłoszenie serwisowe' }}
                    </h1>
                    <button
                      v-if="canAdminEditTickets && currentDetailTicket.__isGtItem"
                      type="button"
                      @click="openEditGtModal(currentDetailTicket.__gtGroup)"
                      class="px-3 py-1 rounded-xl border border-[#58b347] bg-[#f0f7f1] text-[#2c6623] text-[10.5px] font-black uppercase cursor-pointer"
                    >
                      ✎ Edytuj akcję {{ currentDetailTicket.__gtNumber }}
                    </button>
                    <button
                      v-else-if="canAdminEditTickets && (store.activeModule === 'ekoen' || Boolean(currentDetailTicket.ekoen_code))"
                      type="button"
                      @click="openEditSingleTicketModal(currentDetailTicket)"
                      class="px-3 py-1 rounded-xl border border-[#58b347] bg-[#f0f7f1] text-[#2c6623] text-[10.5px] font-black uppercase cursor-pointer"
                    >
                      ✎ Edytuj zlecenie
                    </button>
                  </div>
                </div>
              </div>

              <!-- Uporządkowane pola informacyjne -->
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs">
                <div class="p-3 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/70'">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient / Operator</span>
                  <span @click="copyValue(getTicketClientDisplay(currentDetailTicket))" class="font-extrabold cursor-pointer hover:text-[#58b347]" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ getTicketClientDisplay(currentDetailTicket) || 'EKOEN' }}
                  </span>
                </div>

                <div class="p-3 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/70'">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Pełny numer QP / Model</span>
                  <span @click="copyValue(currentDetailTicket.qp_id || currentDetailTicket.station_id)" class="font-mono font-extrabold cursor-pointer hover:text-[#58b347] block truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ currentDetailTicket.qp_id_full || currentDetailTicket.qp_id || currentDetailTicket.station_id || '-' }}
                  </span>
                  <span class="text-[10.5px] text-slate-500 font-semibold">{{ currentDetailTicket.product || currentDetailTicket.manufacturer || '-' }}</span>
                </div>

                <div class="p-3 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/70'">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data zgłoszenia / Status</span>
                  <span class="font-extrabold block" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ String(currentDetailTicket.created_at || '-').slice(0, 16).replace('T', ' ') }}</span>
                  <span class="text-[10px] font-mono text-slate-500 uppercase">{{ currentDetailTicket.status || '-' }}</span>
                </div>

                <div class="p-3 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/70'">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Osoba kontaktowa</span>
                  <span @click="copyValue(getTicketContactPersonDisplay(currentDetailTicket))" class="font-bold cursor-pointer hover:text-[#58b347]" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                    {{ getTicketContactPersonDisplay(currentDetailTicket) || '-' }}
                  </span>
                </div>

                <div class="p-3 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/70'">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Telefon / E-mail</span>
                  <div class="font-bold space-y-0.5 break-all" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                    <div v-if="currentDetailTicket.contact_phone" @click="copyValue(currentDetailTicket.contact_phone)" class="cursor-pointer hover:text-[#58b347]">
                      {{ currentDetailTicket.contact_phone }}
                    </div>
                    <div v-if="currentDetailTicket.contact_email" @click="copyValue(currentDetailTicket.contact_email)" class="text-[11px] text-slate-400 cursor-pointer hover:text-[#58b347]">
                      {{ currentDetailTicket.contact_email }}
                    </div>
                    <span v-if="!currentDetailTicket.contact_phone && !currentDetailTicket.contact_email">-</span>
                  </div>
                </div>

                <div class="p-3 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/70'">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Lokalizacja stacji</span>
                  <span @click="copyValue([currentDetailTicket.city, currentDetailTicket.postcode, currentDetailTicket.address || currentDetailTicket.street].filter(Boolean).join(', '))" class="font-bold cursor-pointer hover:text-[#58b347]" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                    {{ [currentDetailTicket.city, currentDetailTicket.postcode, currentDetailTicket.address || currentDetailTicket.street].filter(Boolean).join(', ') || '-' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Karta 2: Pełny Opis Zgłoszenia -->
            <div
              class="border rounded-2xl p-6 shadow-2xs"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex items-center justify-between border-b pb-3 mb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Pełny Opis Zgłoszenia</h2>
                <button
                  type="button"
                  @click="copyValue(currentDetailTicket.description)"
                  class="text-[10px] font-black uppercase text-slate-400 hover:text-[#58b347] cursor-pointer"
                >
                  Kopiuj treść
                </button>
              </div>
              <div
                class="text-xs sm:text-[13px] font-medium whitespace-pre-wrap break-words leading-relaxed border rounded-xl p-4"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50/70 border-slate-200/60 text-slate-700'"
              >
                {{ currentDetailTicket.description || 'Brak szczegółowego opisu zgłoszenia.' }}
              </div>
            </div>

            <!-- Karta 3: Diagnoza Serwisowa i Notatki Operacyjne -->
            <div
              class="border rounded-2xl p-6 shadow-2xs space-y-5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div>
                <div class="flex items-center justify-between gap-2 border-b pb-3 mb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                  <h2 class="text-xs font-black uppercase tracking-widest text-[#499b3a]">Diagnoza Serwisowa EKOEN</h2>
                  <button
                    type="button"
                    @click="openDiagnose(currentDetailTicket)"
                    class="px-3 py-1.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    {{ currentDetailTicket.raw_diagnoza ? 'Edytuj / + Kolejna wizyta' : '+ Dodaj diagnozę' }}
                  </button>
                </div>

                <div
                  @click="openDiagnose(currentDetailTicket)"
                  class="p-4 rounded-xl border border-[#58b347]/35 text-xs font-semibold whitespace-pre-wrap break-words leading-relaxed cursor-pointer transition-colors"
                  :class="isDark ? 'bg-emerald-950/25 text-slate-200 hover:bg-emerald-950/40' : 'bg-[#f0f7f1] text-slate-800 hover:bg-[#eaf5e9]/70'"
                >
                  {{ currentDetailTicket.raw_diagnoza || 'Brak wpisanej diagnozy — kliknij, aby opisać ustalenia i wykonane prace.' }}
                </div>
              </div>

              <div>
                <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-2">
                  Notatka Wewnętrzna (zapis automatyczny)
                </label>
                <textarea
                  :value="currentDetailTicket.notes || ''"
                  @change="saveQuickTicketNote(currentDetailTicket, $event.target.value)"
                  placeholder="Wpisz roboczą notatkę dla koordynatora lub technika..."
                  class="w-full h-24 text-xs font-medium rounded-xl border focus:border-[#58b347] p-3.5 outline-none resize-y"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
                ></textarea>
              </div>
            </div>

            <!-- Karta 4: Części Zamienne -->
            <div
              class="border rounded-2xl p-6 shadow-2xs space-y-4"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex flex-wrap items-center justify-between gap-2 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Użyte Części i Kompletacje</h2>
                <button
                  type="button"
                  @click="openStorageOperationForTicket(currentDetailTicket)"
                  class="px-3.5 py-1.5 rounded-xl border border-[#58b347] bg-[#f0f7f1] hover:bg-[#eaf5e9] text-[#2c6623] text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                >
                  + {{ getCombinedPartsText(currentDetailTicket) ? 'Wydaj kolejną część (ZUŻYCIE)' : 'Dodaj części z magazynu' }}
                </button>
              </div>

              <div
                v-if="getCombinedPartsText(currentDetailTicket)"
                class="p-4 rounded-xl border border-[#58b347]/35"
                :class="isDark ? 'bg-emerald-950/25 text-slate-200' : 'bg-[#f0f7f1] text-slate-800'"
              >
                <span class="inline-block px-2 py-0.5 rounded bg-[#58b347] text-white text-[9px] font-black uppercase tracking-widest mb-2">
                  Zużyte z magazynu EKOEN
                </span>
                <div class="text-xs font-mono font-bold whitespace-pre-wrap break-words leading-relaxed">
                  {{ getCombinedPartsText(currentDetailTicket) }}
                </div>
              </div>

              <div v-if="getParsedPartsBlocks(currentDetailTicket.raw_info, currentDetailTicket.req_status).length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  v-for="(blk, bIdx) in getParsedPartsBlocks(currentDetailTicket.raw_info, currentDetailTicket.req_status)"
                  :key="bIdx"
                  class="p-3.5 rounded-xl border flex flex-col justify-between gap-2 min-w-0"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200'"
                >
                  <div class="min-w-0">
                    <span v-if="blk.status" class="inline-block max-w-full truncate px-2 py-0.5 rounded text-[9.5px] font-black uppercase border mb-2" :class="blk.statusColor">
                      {{ blk.status }}
                    </span>
                    <div
                      v-for="(ln, lIdx) in blk.lines"
                      :key="lIdx"
                      class="break-words"
                      :class="ln.isIndex ? (isDark ? 'text-xs font-black text-slate-100 mb-1' : 'text-xs font-black text-slate-800 mb-1') : 'text-[11px] text-slate-500 font-medium leading-relaxed'"
                    >
                      {{ ln.text }}
                    </div>
                  </div>

                  <button
                    v-if="blk.trackingCopyVal"
                    type="button"
                    @click="copyValue(blk.trackingCopyVal)"
                    class="pt-2 border-t border-slate-200/80 text-left flex items-center justify-between gap-2 text-[11px] font-mono font-black text-sky-600 hover:text-sky-500 cursor-pointer min-w-0"
                    title="Kliknij, aby skopiować numer listu przewozowego"
                  >
                    <span class="truncate">{{ blk.trackingLabel }}</span>
                    <span class="text-[9.5px] uppercase px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 shrink-0">Kopiuj</span>
                  </button>
                </div>
              </div>

              <div
                v-if="!getCombinedPartsText(currentDetailTicket) && getParsedPartsBlocks(currentDetailTicket.raw_info, currentDetailTicket.req_status).length === 0"
                class="text-xs text-slate-400 italic py-2"
              >
                Brak przypisanych części z magazynu i brak kompletacji zewnętrznych.
              </div>
            </div>

          </div>

          <!-- PRAWA KOLUMNA (4/12): PANEL OPERACYJNY, HARMONOGRAM, DOKUMENTY, ROZLICZENIE -->
          <div class="lg:col-span-4 flex flex-col gap-5">

            <!-- Panel 1: Status i Przypisanie -->
            <div
              class="border rounded-2xl p-5 shadow-2xs space-y-4"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <h2 class="text-xs font-black uppercase tracking-widest text-slate-500 border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                Status i Przypisanie
              </h2>

              <div
                v-if="getV23RowStatus(currentDetailTicket).reasons.length > 0"
                class="p-3 rounded-xl bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-900 space-y-1"
              >
                <div class="text-[9.5px] font-black uppercase tracking-wider text-orange-600">Do pełnego zamknięcia brakuje:</div>
                <div v-for="(rsn, rIdx) in getV23RowStatus(currentDetailTicket).reasons" :key="rIdx">• {{ rsn }}</div>
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Przypisany Serwisant</label>
                <select
                  :value="getTechName(currentDetailTicket.technician_id)"
                  @change="changeTechnician(currentDetailTicket, $event.target.value)"
                  :style="getV23TechPillStyle(currentDetailTicket.technician_id)"
                  class="w-full h-10 px-3 rounded-xl border text-xs font-black uppercase outline-none cursor-pointer"
                >
                  <option value="" class="bg-white text-slate-800">-- Nie przypisano --</option>
                  <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech" class="bg-white text-slate-800">
                    {{ tech.name || tech }}
                  </option>
                </select>
              </div>

              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">Status Roboczy Technika</label>
                  <button
                    v-if="!currentDetailTicket.__isGtItem && canManageAttention && getV23RowStatus(currentDetailTicket).operationalStatus !== 'Nowe'"
                    type="button"
                    @click="changeStatus(currentDetailTicket, 'Nowe')"
                    class="text-[9.5px] font-black uppercase text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    ↺ Cofnij do: Nowe
                  </button>
                </div>
                <select
                  :value="getV23RowStatus(currentDetailTicket).isAuto ? getV23RowStatus(currentDetailTicket).effectiveStatus : getV23RowStatus(currentDetailTicket).operationalStatus"
                  @change="changeStatus(currentDetailTicket, $event.target.value)"
                  class="w-full h-10 px-3 rounded-xl border text-xs font-black outline-none cursor-pointer"
                  :class="getStatusBadgeClass(getV23RowStatus(currentDetailTicket).effectiveStatus)"
                >
                  <option v-if="getV23RowStatus(currentDetailTicket).isAuto" :value="getV23RowStatus(currentDetailTicket).effectiveStatus" disabled>
                    {{ getV23RowStatus(currentDetailTicket).effectiveStatus }} (Automat)
                  </option>
                  <option value="Oczekuje na części" class="bg-white text-slate-800">Oczekuje na części</option>
                  <option value="Oczekuje na realizację" class="bg-white text-slate-800">Oczekuje na realizację</option>
                  <option value="Wykonano" class="bg-white text-slate-800">Wykonano</option>
                </select>
              </div>

              <!-- Ścieżka przekazania do Axon Connect (pełna spójność z V1) -->
              <div v-if="store.activeModule === 'ekoen' && !currentDetailTicket.__isGtItem" class="pt-3 border-t space-y-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <div class="flex items-center justify-between">
                  <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">Ścieżka Axon Connect</label>
                  <button
                    v-if="isTicketForwardedToAxon(currentDetailTicket)"
                    type="button"
                    @click="toggleV2EkoPath(currentDetailTicket, 0, 'INTERNAL')"
                    class="text-[9.5px] font-black uppercase text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    Anuluj przekazanie ✕
                  </button>
                </div>

                <div v-if="isTicketForwardedToAxon(currentDetailTicket)" class="flex items-center gap-2">
                  <input
                    type="text"
                    :value="currentDetailTicket.axon_ticket_id || ''"
                    @change="saveV2AxonId(currentDetailTicket, 0, $event.target.value)"
                    placeholder="Wpisz ID zlecenia AC (np. 584)..."
                    class="flex-1 h-9 px-3 rounded-xl border border-amber-300 bg-amber-50/70 focus:bg-white focus:border-[#58b347] text-xs font-mono font-bold text-slate-900 outline-none"
                  />
                  <a
                    v-if="currentDetailTicket.axon_ticket_id"
                    :href="buildAxonJobUrl(currentDetailTicket.axon_ticket_id)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="h-9 px-3 rounded-xl bg-slate-900 text-white text-[10.5px] font-black flex items-center shrink-0"
                  >AC #{{ currentDetailTicket.axon_ticket_id }} ↗</a>
                </div>

                <button
                  v-else
                  type="button"
                  @click="toggleV2EkoPath(currentDetailTicket, 0, 'AXON')"
                  class="w-full h-9 px-3 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-indigo-400 hover:text-indigo-300' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-700'"
                >
                  <span>Przekaż zgłoszenie do AC →</span>
                </button>
              </div>
            </div>

            <!-- Panel 2: Harmonogram Wizyt -->
            <div
              class="border rounded-2xl p-5 shadow-2xs space-y-3"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex items-center justify-between border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Harmonogram Wizyt</h2>
                <span class="text-[10px] font-black text-slate-400">{{ getTicketScheduleList(currentDetailTicket).length }}</span>
              </div>

              <div v-if="getTicketScheduleList(currentDetailTicket).length > 0" class="space-y-2">
                <div
                  v-for="(ev, evIdx) in getTicketScheduleList(currentDetailTicket)"
                  :key="ev.id || evIdx"
                  class="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
                  :class="evIdx === 0 ? 'bg-sky-50/80 border-sky-200 text-sky-900' : (isDark ? 'bg-[#0b1120] border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600')"
                >
                  <span class="font-mono font-black">{{ formatSchedFull(ev.start_time) }}</span>
                  <span class="font-bold truncate">{{ getTechName(ev.technician_id) || 'Brak technika' }}</span>
                </div>
              </div>
              <div v-else class="text-xs text-slate-400 italic">
                Brak zaplanowanych wizyt w harmonogramie.
              </div>

              <button
                type="button"
                @click="openScheduleModalForTicket(currentDetailTicket)"
                class="w-full h-10 rounded-xl border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                + Zaplanuj wizytę w grafiku
              </button>
            </div>

            <!-- Panel 3: Raporty PDF i Teczka Sprawy -->
            <div
              class="border rounded-2xl p-5 shadow-2xs space-y-3"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <div class="flex items-center justify-between border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Raporty PDF i Teczka</h2>
                <a
                  v-if="currentDetailTicket.__isGtItem && currentDetailTicket.__gtGroup?.folder_url"
                  :href="currentDetailTicket.__gtGroup.folder_url"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="text-[10px] font-black uppercase text-amber-600 hover:underline"
                >
                  📁 Teczka {{ currentDetailTicket.__gtNumber }} ↗
                </a>
              </div>

              <div v-if="getRowReportInfo(currentDetailTicket, 0).reports.length > 0" class="space-y-1.5">
                <a
                  v-for="(rep, rIdx) in getRowReportInfo(currentDetailTicket, 0).reports"
                  :key="rep.pdfUrl + rIdx"
                  :href="rep.pdfUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click="openDocUrlSafe(rep.pdfUrl, $event)"
                  class="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center justify-between gap-2 text-xs font-extrabold text-emerald-900 transition-colors"
                  :title="cleanRepBtnName(rep.fileName || rep.docType)"
                >
                  <span class="truncate">📄 {{ cleanRepBtnName(rep.fileName || rep.docType) }}</span>
                  <span class="text-[10px] shrink-0">PDF ↗</span>
                </a>
              </div>
              <div v-else class="text-xs text-slate-400 italic">
                Brak wygenerowanych raportów PDF dla tego zlecenia.
              </div>

              <button
                type="button"
                @click="openReportGeneratorForTicket(currentDetailTicket, 0)"
                class="w-full h-10 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer transition-colors"
              >
                + Generuj Raport / Protokół PDF
              </button>

              <div class="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  @click="openAttachmentsList(currentDetailTicket)"
                  class="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                >
                  📁 Teczka Sprawy
                </button>
                <button
                  type="button"
                  @click="triggerQuickRowPhoto(currentDetailTicket)"
                  class="h-9 px-3 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                >
                  + Dodaj zdjęcie
                </button>
              </div>
            </div>

            <!-- Panel 4: Oferta Handlowa (tylko EKOEN/GT) i Rozliczenie -->
            <div
              class="border rounded-2xl p-5 shadow-2xs space-y-3.5"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
            >
              <h2 class="text-xs font-black uppercase tracking-widest text-slate-500 border-b pb-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                {{ canTicketHaveEkoenOffer(currentDetailTicket) ? 'Oferta i Rozliczenie' : 'Rozliczenie Zlecenia' }}
              </h2>

              <div v-if="canTicketHaveEkoenOffer(currentDetailTicket)">
                <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Oferta handlowa (sys_offers)</span>
                <TicketOfferAction
                  :ticket="currentDetailTicket"
                  module="ekoen"
                  :displayCode="getTicketCodeLabel(currentDetailTicket, 0)"
                  fullWidth
                  @open-offer-editor="openOfferEditorFromTicket"
                  @jump-to-offer="handleJumpToOfferFromTicket"
                />
              </div>

              <div :class="canTicketHaveEkoenOffer(currentDetailTicket) ? ['pt-2 border-t', isDark ? 'border-slate-800' : 'border-slate-100'] : ''">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Status bilingowy (sys_billings)</span>
                  <button
                    type="button"
                    @click="openSettlementFromDiagnose({ ...currentDetailTicket, __displayCode: getTicketCodeLabel(currentDetailTicket, 0), __rowModule: (currentDetailTicket.__isGtItem || store.activeModule === 'ekoen') ? 'ekoen' : 'axon' })"
                    class="px-2.5 py-0.5 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                    :class="getRowSettlementBadge(currentDetailTicket).badgeClass"
                  >
                    {{ getRowSettlementBadge(currentDetailTicket).label }}
                  </button>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="openSettlementFromDiagnose({ ...currentDetailTicket, __displayCode: getTicketCodeLabel(currentDetailTicket, 0), __rowModule: (currentDetailTicket.__isGtItem || store.activeModule === 'ekoen') ? 'ekoen' : 'axon' })"
                    class="flex-1 h-9 px-3 rounded-xl border hover:border-[#58b347] text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors truncate"
                    :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-[#f0f7f1] hover:text-[#2c6623]'"
                  >
                    {{ getRowSettlementBadge(currentDetailTicket).hasSettlement ? '✎ Edytuj rozliczenie' : '+ Dodaj rozliczenie' }}
                  </button>
                  <button
                    type="button"
                    @click="handleJumpToBilling({ ticket: currentDetailTicket, displayCode: getTicketCodeLabel(currentDetailTicket, 0), module: (currentDetailTicket.__isGtItem || store.activeModule === 'ekoen') ? 'ekoen' : 'axon' })"
                    class="h-9 px-3 rounded-xl border hover:border-[#58b347] text-[11px] font-black uppercase cursor-pointer transition-colors shrink-0"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600 hover:bg-[#f0f7f1] hover:text-[#2c6623]'"
                    title="Przejdź do tego zlecenia w module Rozliczenia i Biling"
                  >
                    Biling ↗
                  </button>
                </div>
              </div>
            </div>

            <!-- Panel 5: Zadanie / Flaga Wymaga Uwagi -->
            <div
              v-if="canManageAttention || getAttentionState(currentDetailTicket)"
              class="border rounded-2xl p-5 shadow-2xs space-y-3"
              :class="[
                isDark ? 'bg-slate-900' : 'bg-white',
                getAttentionState(currentDetailTicket) === 'ACTIVE' ? 'border-red-400' : (isDark ? 'border-slate-800' : 'border-slate-200')
              ]"
            >
              <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <h2 class="text-xs font-black uppercase tracking-widest text-red-600">Flaga: Wymaga Uwagi</h2>
                <span v-if="getAttentionState(currentDetailTicket)" class="text-[9.5px] font-black uppercase px-2 py-0.5 rounded bg-red-50 text-red-700">
                  {{ getAttentionState(currentDetailTicket) }}
                </span>
              </div>

              <template v-if="canManageAttention">
                <input
                  type="text"
                  v-model="v3AttentionDraft"
                  placeholder="Powód uwagi (np. Brak raportu, Pilny kontakt)..."
                  class="w-full h-9 px-3 rounded-xl border focus:border-red-400 text-xs font-medium outline-none"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                />
                <div class="flex gap-2">
                  <button
                    v-if="getAttentionState(currentDetailTicket)"
                    type="button"
                    @click="setDetailAttention(currentDetailTicket, '', '')"
                    class="px-3 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-black uppercase cursor-pointer"
                  >
                    Usuń flagę
                  </button>
                  <button
                    type="button"
                    @click="setDetailAttention(currentDetailTicket, 'ACTIVE', v3AttentionDraft || currentDetailTicket.attention_note || 'Wymaga weryfikacji')"
                    class="flex-1 h-8 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    Zapisz uwagę
                  </button>
                </div>
              </template>

              <template v-else>
                <div class="p-3 rounded-xl bg-red-50/70 border border-red-100 text-xs font-semibold text-slate-700">
                  {{ currentDetailTicket.attention_note || 'Prośba o pilną weryfikację zlecenia.' }}
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    @click="setDetailAttention(currentDetailTicket, 'LATER', currentDetailTicket.attention_note || '')"
                    class="h-8 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-[10px] font-black uppercase cursor-pointer"
                  >
                    Na później
                  </button>
                  <button
                    type="button"
                    @click="setDetailAttention(currentDetailTicket, 'DONE', currentDetailTicket.attention_note || '')"
                    class="h-8 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10px] font-black uppercase cursor-pointer"
                  >
                    ✓ Wykonano
                  </button>
                </div>
              </template>
            </div>

          </div>
        </div>
      </div>
    </template>

    <!-- Ukryte inputy dla szybkiego wgrywania plików, zdjęć oraz aparatu -->
    <input ref="quickRowPhotoInput" type="file" accept="image/*,.pdf" multiple class="hidden" @change="handleQuickRowPhotoFiles" />
    <input ref="quickRowAnyFileInput" type="file" multiple class="hidden" @change="handleQuickRowPhotoFiles" />
    <input ref="quickCameraInput" type="file" accept="image/*" capture="environment" class="hidden" @change="handleQuickRowPhotoFiles" />

    <!-- MODAL 1: TECZKA SPRAWY (TELEPORT DO BODY + DRAG & DROP + CTRL+V + 0 MS) -->
    <Teleport to="body">
    <div
      v-if="attachmentsModal.show"
      :style="accentCssVars"
      class="fixed inset-0 z-[36500] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 md:p-6 animate-fadeIn font-sans"
      @click.self="attachmentsModal.show = false"
      @paste="handleCaseModalPaste"
    >
      <div
        class="relative w-full max-w-5xl rounded-t-3xl sm:rounded-[28px] overflow-hidden shadow-2xl flex flex-col h-[93dvh] sm:h-[86vh] border transition-colors"
        :class="[
          isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800',
          isCaseModalDragOver ? 'ring-4 ring-[#58b347]' : ''
        ]"
        @dragover.prevent="isCaseModalDragOver = true"
        @dragleave.prevent="isCaseModalDragOver = false"
        @drop.prevent="handleCaseModalDrop"
      >
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-b flex flex-col gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          <!-- Górny wiersz: Tytuł Teczki + Przycisk zamknięcia zawsze w prawym rogu -->
          <div class="flex items-start justify-between gap-3 w-full">
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl border flex items-center justify-center shrink-0"
                :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-600'"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
              </div>
              <div class="min-w-0">
                <h3 class="text-xs sm:text-sm font-black uppercase tracking-wider truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                  Teczka: {{ attachmentsModal.ticketCode || '-' }}
                  <span v-if="attachmentsModal.qp" class="text-[#58b347] ml-1">({{ attachmentsModal.qp }})</span>
                </h3>
                <p class="text-[10.5px] sm:text-[11px] font-mono text-slate-400 truncate">{{ attachmentsModal.folderName || 'Folder Google Drive' }}</p>
              </div>
            </div>

            <button
              type="button"
              @click="attachmentsModal.show = false"
              class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-rose-400' : 'bg-white border-slate-200 text-slate-400 hover:text-red-500 hover:bg-red-50 shadow-2xs'"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>

          <!-- Dolny wiersz paska: Akcje pod kciuk (Aparat, Wgraj plik z Auto PDF=Raport, Generuj PDF, Linki Drive) -->
          <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
            <button
              type="button"
              @click="triggerCaseCameraUpload"
              class="h-8 px-3 rounded-xl text-[10.5px] font-black uppercase tracking-wider border flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              :class="isDark ? 'bg-amber-500/15 border-amber-500/35 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-800'"
              title="Zrób zdjęcie aparatem bezpośrednio do Teczki Sprawy"
            >
              <svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
              <span>Aparat</span>
            </button>

            <div
              class="flex items-center border rounded-xl overflow-hidden h-8 shadow-2xs"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-white border-slate-200'"
            >
              <select
                v-model="genericUploadCategory"
                class="h-full text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider px-2 border-r outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                title="W trybie Auto każdy plik PDF wrzucony w Zgłoszeniach jest czytany jako Raport"
              >
                <option value="[AUTO]">Auto (PDF = Raport)</option>
                <option value="[RAPORT]">Raport / Protokół</option>
                <option value="[DIAGNOZA]">Foto / Logi</option>
                <option value="[OFERTA]">Oferta OES</option>
                <option value="[INNE]">Inny plik</option>
              </select>
              <button
                type="button"
                @click="triggerCaseGenericUpload"
                class="h-full px-2.5 text-[10.5px] font-extrabold uppercase tracking-wider text-sky-600 hover:bg-sky-500/10 transition-colors cursor-pointer"
              >
                + Plik
              </button>
            </div>

            <button
              v-if="attachmentsModal.ticketId || attachmentsModal.ticketCode"
              type="button"
              @click="openNativeGeneratorFromCaseFolder"
              class="h-8 px-3 rounded-xl text-[10.5px] font-extrabold uppercase tracking-wider border transition-colors flex items-center gap-1 cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[#58b347]' : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'"
            >
              <span>Generuj PDF +</span>
            </button>

            <button
              type="button"
              @click="showVisitReportForm = !showVisitReportForm"
              class="h-8 px-3 rounded-xl text-[10.5px] font-extrabold uppercase tracking-wider bg-[#58b347] hover:bg-[#499b3a] text-white shadow-2xs transition-colors cursor-pointer"
            >
              + Skan raportu
            </button>

            <a
              v-if="attachmentsModal.stationFolderUrl"
              :href="attachmentsModal.stationFolderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="h-8 px-2.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 flex items-center transition-colors ml-auto sm:ml-0"
            >
              QP ↗
            </a>

            <a
              v-if="attachmentsModal.folderUrl"
              :href="attachmentsModal.folderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="h-8 px-2.5 rounded-xl text-[10px] font-extrabold uppercase tracking-wider bg-slate-800 hover:bg-slate-700 text-white flex items-center transition-colors"
            >
              Drive ↗
            </a>
          </div>
        </div>

        <input ref="caseGenericFileInput" type="file" multiple class="hidden" @change="handleCaseGenericFiles" />
        <input ref="caseCameraFileInput" type="file" accept="image/*" capture="environment" class="hidden" @change="handleCaseGenericFiles" />

        <form
          v-if="showVisitReportForm"
          @submit.prevent="submitCaseVisitReport"
          class="px-4 sm:px-6 py-3.5 border-b grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 sm:gap-3 items-end shrink-0 animate-fadeIn"
          :class="isDark ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-200'"
        >
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :class="isDark ? 'text-emerald-300' : 'text-emerald-900'">Data wizyty *</label>
            <input type="date" v-model="visitReportForm.date" required class="w-full h-9 text-xs font-bold rounded-xl px-3 border outline-none focus:border-[#58b347]" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-emerald-200 text-slate-700'" />
          </div>
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :class="isDark ? 'text-emerald-300' : 'text-emerald-900'">Serwisant</label>
            <select v-model="visitReportForm.tech" class="w-full h-9 text-xs font-bold rounded-xl px-3 border outline-none focus:border-[#58b347]" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-emerald-200 text-slate-700'">
              <option value="">-- Wybierz --</option>
              <option v-for="tech in availableTechList" :key="tech.name || tech" :value="tech.name || tech">{{ tech.name || tech }}</option>
            </select>
          </div>
          <div class="sm:col-span-2">
            <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :class="isDark ? 'text-emerald-300' : 'text-emerald-900'">Notatka i plik PDF / foto *</label>
            <div class="flex flex-col sm:flex-row gap-2">
              <input type="text" v-model="visitReportForm.note" placeholder="np. Wymiana kabla CCS" class="w-full sm:w-1/2 h-9 text-xs font-medium rounded-xl px-3 border outline-none focus:border-[#58b347]" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-emerald-200 text-slate-700'" />
              <input ref="visitReportFileInput" type="file" accept=".pdf,image/*,.doc,.docx" required class="w-full sm:w-1/2 h-9 text-[11px] font-bold rounded-xl px-2 py-1.5 border" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-emerald-200 text-slate-600'" />
            </div>
          </div>
          <div class="flex gap-2">
            <button type="button" @click="showVisitReportForm = false" class="h-9 px-3 rounded-xl text-[10px] font-black uppercase border cursor-pointer" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-500'">Anuluj</button>
            <button type="submit" class="flex-1 h-9 px-3 rounded-xl text-[10px] font-black uppercase bg-[#58b347] hover:bg-[#499b3a] text-white shadow-sm cursor-pointer">
              Dodaj raport
            </button>
          </div>
        </form>

        <div
          class="flex-1 w-full overflow-y-auto ticket-custom-scrollbar p-3.5 sm:p-6"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div v-if="attachmentsModal.loading && displayedCaseModalFiles.length === 0" class="p-12 text-center flex flex-col items-center justify-center h-full">
            <div class="animate-spin rounded-full h-12 w-12 border-b-4 border-[#58b347] mb-4"></div>
            <p class="text-[11px] font-bold uppercase tracking-widest text-slate-400">Pobieranie zawartości teczki z Google Drive...</p>
          </div>

          <div v-else-if="displayedCaseModalFiles.length === 0" class="p-10 sm:p-16 text-center flex flex-col items-center justify-center h-full">
            <svg class="w-14 h-14 text-slate-400 opacity-50 mb-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <p class="text-slate-400 font-black uppercase tracking-widest text-xs">Teczka sprawy jest pusta</p>
            <p class="text-slate-400 text-xs mt-1">Upuść tutaj plik PDF (zostanie odczytany jako Raport), kliknij „+ Plik” lub wklej zrzut ekranu (Ctrl+V).</p>
          </div>

          <div v-else class="flex flex-col gap-6">
            <div v-for="group in groupedCaseFiles" :key="group.key" class="flex flex-col gap-2.5 sm:gap-3">
              <div class="flex items-center gap-2 border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
                <span class="w-2.5 h-2.5 rounded-full" :style="{ backgroundColor: group.color }"></span>
                <h4 class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ group.title }}</h4>
                <span class="text-[10px] font-black px-2 py-0.5 rounded-full" :class="isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-600'">{{ group.items.length }}</span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                <div
                  v-for="(f, fIdx) in group.items"
                  :key="f.id"
                  @click="openLightbox(f)"
                  class="border rounded-2xl flex flex-col cursor-pointer hover:border-[#58b347] hover:shadow-lg transition-all group relative overflow-hidden h-44 sm:h-52"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                >
                  <div class="w-full h-24 sm:h-32 flex items-center justify-center overflow-hidden relative" :class="isDark ? 'bg-slate-950' : 'bg-slate-100'">
                    <img
                      v-if="f.mimeType && f.mimeType.includes('image')"
                      :src="getCaseFileThumbSrc(f)"
                      class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div v-else class="flex flex-col items-center justify-center text-slate-400">
                      <svg class="w-10 h-10" :class="group.key === 'RAPORT' ? 'text-emerald-500' : (group.key === 'OFERTA' ? 'text-amber-500' : 'text-red-500')" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      <span class="text-[9px] font-black uppercase mt-1">{{ (f.name.split('.').pop() || 'PLIK').slice(0, 6) }}</span>
                    </div>

                    <span v-if="f.isOptimistic" class="absolute top-2 left-2 bg-sky-600 text-white text-[8.5px] font-black px-2 py-0.5 rounded-md shadow animate-pulse">
                      Zapis w tle...
                    </span>
                    <span v-else-if="group.key === 'RAPORT'" class="absolute top-2 left-2 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md shadow">
                      Wizyta #{{ group.items.length - fIdx }}
                    </span>

                    <div class="absolute top-2 right-2 flex gap-1 z-20" @click.stop>
                      <a
                        v-if="f.url"
                        :href="f.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="openDocUrlSafe(f.url, $event)"
                        class="w-7 h-7 rounded-lg bg-white/95 hover:bg-blue-600 text-slate-700 hover:text-white shadow flex items-center justify-center transition-colors"
                        title="Otwórz w nowej karcie"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                      </a>
                    </div>
                  </div>

                  <div class="flex-1 p-2.5 sm:p-3 flex flex-col justify-between border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                    <div class="text-[10.5px] sm:text-[11px] font-bold truncate group-hover:text-[#58b347]" :class="isDark ? 'text-slate-200' : 'text-slate-700'" :title="f.name">{{ f.name }}</div>
                    <div class="flex items-center justify-between gap-2 pt-1">
                      <span class="text-[9px] font-semibold text-slate-400 truncate">{{ f.isOptimistic ? 'Dostępny od razu (0 ms)' : (f.description || f.updated || '') }}</span>
                      <button
                        v-if="canDeleteRecords && !f.isOptimistic"
                        type="button"
                        @click.stop="archiveCaseFile(f)"
                        class="px-2 py-0.5 rounded-md border border-red-200 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-[9.5px] font-black uppercase tracking-wider flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                        :title="group.key === 'RAPORT' ? 'Usuń ten raport i odepnij go ze zlecenia' : 'Usuń ten plik z Teczki Sprawy'"
                      >
                        <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                        <span>Usuń</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- MODAL 2: LIGHTBOX NA PEŁNY EKRAN Z DOTYKOWYM ZOOMEM -->
    <div v-if="lightbox.show" class="fixed inset-0 z-[40000] flex items-center justify-center bg-[#070b14]/95 backdrop-blur-md animate-fadeIn overflow-hidden" @click.self="lightbox.show = false">
      <button @click="lightbox.show = false" class="absolute top-4 right-4 sm:top-6 sm:right-6 text-white hover:text-red-400 transition-colors bg-white/15 hover:bg-white/25 p-2.5 sm:p-3 rounded-2xl backdrop-blur-sm shadow-sm z-50 cursor-pointer">
        <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>

      <div class="w-full h-full flex items-center justify-center p-3 sm:p-8 relative overflow-auto" @wheel.prevent="handleZoom" @click.self="lightbox.show = false">
        <img
          v-if="lightbox.isImage"
          :src="lightbox.previewSrc || `https://drive.google.com/thumbnail?id=${lightbox.fileId}&sz=w3000`"
          class="max-w-full max-h-full object-contain shadow-2xl transition-transform duration-150 ease-out"
          :style="`transform: scale(${lightbox.zoom});`"
        />
        <iframe
          v-else
          :src="lightbox.previewSrc || `https://drive.google.com/file/d/${lightbox.fileId}/preview`"
          class="w-full h-full max-w-[1400px] border-none rounded-xl shadow-2xl bg-white"
        ></iframe>
      </div>

      <!-- Dolny pasek sterowania powiększeniem i otwierania oryginału na telefonie -->
      <div
        class="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3 py-2 rounded-2xl bg-slate-900/90 border border-white/15 text-white backdrop-blur-md shadow-2xl"
        style="margin-bottom: env(safe-area-inset-bottom, 0px);"
      >
        <template v-if="lightbox.isImage">
          <button type="button" @click="stepLightboxZoom(-0.35)" class="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 font-black text-base cursor-pointer">−</button>
          <button type="button" @click="lightbox.zoom = 1" class="px-2.5 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-[11px] font-mono font-black cursor-pointer">
            {{ Math.round(lightbox.zoom * 100) }}%
          </button>
          <button type="button" @click="stepLightboxZoom(0.35)" class="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 font-black text-base cursor-pointer">+</button>
        </template>
        <a
          v-if="lightbox.url"
          :href="lightbox.url"
          target="_blank"
          rel="noopener noreferrer"
          @click="openDocUrlSafe(lightbox.url, $event)"
          class="h-8 px-3 rounded-xl bg-[#58b347] text-white text-[10.5px] font-black uppercase tracking-wider flex items-center"
        >
          Drive ↗
        </a>
      </div>
    </div>
    </Teleport>

    <!-- Powiadomienie Toast (na telefonie uniesione nad Dolny Dok) -->
    <div v-show="toast.show" class="fixed bottom-20 lg:bottom-8 left-1/2 -translate-x-1/2 z-[38000] max-w-[92vw] flex justify-center pointer-events-none">
      <div class="bg-[#58b347] text-white px-6 sm:px-8 py-3.5 rounded-full shadow-[0_10px_30px_rgba(88,179,71,0.5)] flex items-center justify-center gap-3 border border-[#499b3a] transition-all duration-300 max-w-full">
        <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="text-xs sm:text-[13px] font-black uppercase tracking-widest truncate">{{ toast.msg }}</span>
      </div>
    </div>

    <!-- MODALE UNIWERSALNE I BIZNESOWE -->
    <UniversalTabModal
      :show="showTabModal" :isEditing="!!editingTabId" :form="modalForm" :searchQueries="searchQueriesModal"
      @close="showTabModal = false" @save="saveTab"
    />
    <ConfirmModal
      :show="confirmModal.show" :message="confirmModal.message"
      @cancel="confirmModal.show = false" @confirm="executeConfirm"
    />
    <TicketsFormModal
      :show="showAddTicketModal"
      :prefilledQp="prefilledQp"
      :editTicket="editingSingleTicket"
      :canCreateMassAction="canAdminEditTickets && store.activeModule !== 'zgloszenia'"
      :defaultSubmissionMode="store.activeModule === 'zgloszenia'"
      @close="closeTicketsFormModal"
      @save="saveNewTicket"
      @save-mass="onMassTicketCreated"
    />
    <StationAnalyticsModal
      :show="showAnalyticsModal"
      :stationQp="selectedStationQp"
      @close="showAnalyticsModal = false"
    />
    <DiagnoseModal
      :show="showDiagnoseModal"
      :ticketId="selectedTicketIdForDiagnose"
      @close="showDiagnoseModal = false"
      @save="saveDiagnose"
      @open-settlement="openSettlementFromDiagnose"
    />
    <SettlementModal
      :show="showSettlementModal"
      :ticketId="selectedTicketIdForSettlement"
      @close="showSettlementModal = false"
      @save="saveSettlement"
    />
    <ScheduleFormModal
      :show="showQuickScheduleModal"
      :initialData="quickScheduleInitData"
      @close="showQuickScheduleModal = false"
      @save="handleSaveScheduleFromTickets"
    />
    <StorageMovementModal
      :show="showTicketStorageOpModal"
      initialType="ZUŻYCIE"
      :initialTicketNumber="storageOpTicketNumber"
      :initialTechnicianId="storageOpTechnicianId"
      @close="showTicketStorageOpModal = false"
      @save="handleSaveTicketStorageOp"
    />
    <ReportGeneratorModal
      :show="showStandaloneReportModal"
      :ticket="standaloneReportTicket"
      :module="standaloneReportModule"
      :displayCode="standaloneReportCode"
      @close="showStandaloneReportModal = false"
      @saved="onStandaloneReportSaved"
      @open-settlement="openSettlementFromDiagnose"
    />

    <OfferCreatorModal
      :show="showInlineOfferCreator"
      :initialOffer="inlineOfferCreatorObj"
      :isCopy="false"
      :prefillTicket="inlineOfferPrefillTicket"
      @close="closeInlineOfferCreator"
      @saved="onInlineOfferCreatorSaved"
      @delete-version="promptDeleteInlineOfferVersion"
    />

    <GroupTicketFormModal
      :show="showGtEditModal"
      :editGroup="editingGtGroup"
      :stationsPool="gtStationsPool"
      :clientsPool="gtClientsPool"
      :techsPool="availableTechList"
      @close="showGtEditModal = false"
      @saved="onGtEditModalSaved"
    />

    <GroupItemsBulkModal
      :show="showGtBulkModal"
      :group="bulkGtContext.group"
      :selectedItemIds="bulkGtContext.selectedIds"
      :techNames="gtAvailableTechNames"
      @close="showGtBulkModal = false"
      @saved="onGtBulkSaved"
    />

  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  useTicketsStore,
  parseStationTicketCode,
  normalizeStationBaseQp,
  isTicketInVerification,
  isHotlineTriageStage,
  getSubmissionTargetDept,
  isSubmissionCode,
  parseSubmissionMeta
} from '../../stores/useTicketsStore'
import { useGroupTicketsStore, isGroupActionClosed, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useReportsStore } from '../../stores/useReportsStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { buildInactiveTechLookup } from '../../composables/techStatus'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'
import {
  useModalIntelligence,
  caseFolderSyncVersion,
  mergeServerAndOptimisticCaseFiles,
  enqueueCaseFilesUpload,
  removeOptimisticCaseFile
} from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import TicketOfferAction from '../../common/TicketOfferAction.vue'
import TicketsList from './TicketsList.vue'
import SubmissionsTriagePanel from './SubmissionsTriagePanel.vue'
import GroupTicketsPanel from './GroupTicketsPanel.vue'

import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import TicketsFormModal from '../../modals/TicketsFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'
import DiagnoseModal from '../../modals/DiagnoseModal.vue'
import SettlementModal from '../../modals/SettlementModal.vue'
import ScheduleFormModal from '../../modals/ScheduleFormModal.vue'
import StorageMovementModal from '../../modals/StorageMovementModal.vue'
import ReportGeneratorModal from '../../modals/ReportGeneratorModal.vue'
import OfferCreatorModal from '../../modals/OfferCreatorModal.vue'
import GroupTicketFormModal from '../../modals/GroupTicketFormModal.vue'
import GroupItemsBulkModal from '../../modals/GroupItemsBulkModal.vue'

const emit = defineEmits(['switch-view'])

const store = useTicketsStore()
const gtStore = useGroupTicketsStore()
const billingsStore = useBillingsStore()
const stationsStore = useStationsStore()
const offersStore = useOffersStore()
const reportsStore = useReportsStore()
const storageStore = useStorageStore()
const scheduleStore = useScheduleStore()
const techniciansStore = useTechniciansStore()
const activeTechLookup = computed(() => buildInactiveTechLookup(techniciansStore.technicians || []))
const settingsStore = useSettingsStore()
const authStore = useAuthStore()
const hotlineStore = useHotlineStore()

const canTicketHaveEkoenOffer = (t) => {
  if (!t || store.activeModule === 'axon') return false
  return Boolean(t.__isGtItem || t.gt_id || t.gt_number || t.ekoen_code || t.ticket_number)
}

const getOriginZglForView = (t) => {
  if (!t || t.__isGtItem) return ''
  const orig = parseSubmissionMeta(t)?.original_zgl_number
  if (orig) return orig
  const num = String(t.ticket_number || t.ekoen_code || '').trim()
  return isSubmissionCode(num) ? num : ''
}

const openHotlineThreadFromTickets = (t, idx = 0) => {
  const zgl = getOriginZglForView(t)
  if (!zgl) return
  hotlineStore.openThreadFromExternal({
    codeOrId: t.id || zgl,
    fromView: 'tickets',
    returnModule: store.activeModule,
    returnLabel: `#${getTicketCodeLabel(t, idx)}`
  })
}

const {
  isDark,
  canDeleteRecords,
  isTechnician,
  myTechId,
  myTechName,
  accentCssVars,
  effectWrapperClass,
  findStationByQp
} = useModalIntelligence()

const getTicketClientDisplay = (t) => {
  if (!t) return ''
  const metaComp = parseSubmissionMeta(t)?.company_name
  const direct = String(t.client_name || t.client || metaComp || '').trim()
  if (direct && direct !== '-' && !['brak danych', 'brak klienta'].includes(direct.toLowerCase())) {
    return direct
  }
  const rawQp = String(t.qp_id || t.station_id || '').trim()
  const shortQp = rawQp.includes('-') ? rawQp.split('-').slice(0, 2).join('-') : rawQp
  const stClient = shortQp ? String(findStationByQp(shortQp)?.clientName || '').trim() : ''
  if (stClient && stClient !== '-') return stClient
  const legacyContact = String(t.contact_name || '').trim()
  if (legacyContact && legacyContact !== '-') return legacyContact
  return ''
}

const getTicketContactPersonDisplay = (t) => {
  if (!t) return ''
  const clLow = getTicketClientDisplay(t).toLowerCase()
  const cand = String(t.contact_person || parseSubmissionMeta(t)?.contact_person || t.contact_name || '').trim()
  if (!cand || cand === '-' || cand.toLowerCase() === clLow) return ''
  return cand
}
const { checkTicketSearch } = useSearchFilters()

const ticketReportsMap = ref({})
const { getAutoTicketStatusInfo } = useTicketAutoStatus(ticketReportsMap)

const canCreateAnyTicket = computed(() =>
  authStore.isDev || authStore.can('tickets', 'create')
)
const canDirectCreateTickets = computed(() =>
  authStore.isDev || authStore.can('tickets', 'directCreate')
)
const canHotlineTriage = computed(() =>
  authStore.isDev || authStore.can('tickets', 'hotlineTriage')
)
const canVerifySubmissions = computed(() =>
  authStore.isDev || authStore.can('tickets', 'verify')
)
const canSeeSubmissionsTab = computed(() =>
  authStore.isDev ||
  authStore.userDepartment === 'INFOLINIA' ||
  canHotlineTriage.value ||
  canVerifySubmissions.value ||
  !canDirectCreateTickets.value
)

const isSubmissionVisibleForActiveDept = (t) => {
  if (!isTicketInVerification(t)) return false
  if (authStore.isDev) return true

  const inHotline = isHotlineTriageStage(t)
  const srcDept = String(t.source_department || '').toUpperCase()
  const tgtDept = getSubmissionTargetDept(t)
  const myDept = authStore.userDepartment || 'SERWIS'

  if (myDept === 'INFOLINIA' || canHotlineTriage.value) {
    if (inHotline || srcDept === 'INFOLINIA' || tgtDept === 'INFOLINIA') return true
    return Boolean(canVerifySubmissions.value && tgtDept === myDept)
  }

  // Serwis i inne działy docelowe widzą zgłoszenie DOPIERO gdy minie etap Koordynatora Infolinii i ma ich target_department!
  if (inHotline) return false
  return tgtDept === myDept
}

const pendingSubmissionsCount = computed(() => {
  const pool = (store.activeModule === 'zgloszenia' || store.activeModule === 'ekoen')
    ? (store.tickets || [])
    : (store.moduleMemory.zgloszenia || store.moduleMemory.ekoen || [])

  return pool.filter(t => {
    if (!isSubmissionVisibleForActiveDept(t)) return false
    const vs = String(t.verification_status || 'PENDING').toUpperCase()
    if (authStore.isDev) return vs === 'HOTLINE_TRIAGE' || vs === 'PENDING'
    if (canHotlineTriage.value) return vs === 'HOTLINE_TRIAGE'
    if (authStore.userDepartment === 'INFOLINIA') return vs === 'HOTLINE_INFO_REQ' || vs === 'INFO_REQUESTED'
    if (canVerifySubmissions.value) return vs === 'PENDING' || (!t.verification_status && isSubmissionCode(t.ticket_number))
    return vs === 'INFO_REQUESTED'
  }).length
})

const ticketModuleViews = computed(() => {
  const views = []
  if (canSeeSubmissionsTab.value) {
    const cnt = pendingSubmissionsCount.value
    views.push({
      label: cnt > 0 ? `Zgłoszenia (${cnt})` : 'Zgłoszenia',
      shortLabel: 'Zgłosz.',
      badge: cnt,
      value: 'zgloszenia'
    })
  }
  views.push(
    { label: 'AxonConnect', shortLabel: 'Axon', badge: 0, value: 'axon' },
    { label: 'Zlecenia Ekoen', shortLabel: 'Ekoen', badge: 0, value: 'ekoen' },
    { label: 'Historia', shortLabel: 'Historia', badge: 0, value: 'historia' }
  )
  return views
})

const canAdminEditTickets = computed(() =>
  authStore.isDev || authStore.can('tickets', 'groupActions') || (authStore.can('tickets', 'edit') && authStore.roleLevel <= 2)
)

const canManageAttention = computed(() =>
  authStore.isDev || canVerifySubmissions.value || canHotlineTriage.value || authStore.roleLevel <= 3
)

const allTechsForLookup = computed(() => [
  ...(techniciansStore.technicians || []),
  ...(scheduleStore.techList || []),
  ...(store.techList || [])
])

const availableTechList = computed(() => {
  const rawPool = scheduleStore.techList?.length > 0 ? scheduleStore.techList : (store.techList || [])
  return rawPool.filter(t => activeTechLookup.value.isTechAllowed(t))
})

const normalizeTechCompare = (val) =>
  String(val || '')
    .replace(/[łŁ]/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// Spójne dopasowanie zalogowanego Technika zarówno dla zleceń Ekoen, jak i Axon Connect
const matchesLoggedTechnician = (t) => {
  const rawField = String(t?.technician_id || t?.technician || t?.tech || '').trim()
  if (!rawField) return false

  const candidateIds = new Set()
  const candidateNames = new Set()
  if (myTechId.value) candidateIds.add(String(myTechId.value).trim().toLowerCase())
  if (myTechName.value) candidateNames.add(normalizeTechCompare(myTechName.value))

  const userMail = String(authStore.user?.email || authStore.user?.username || '').trim().toLowerCase()
  if (userMail) {
    const localNorm = normalizeTechCompare(userMail.split('@')[0].replace(/[._-]+/g, ' '))
    const niceNorm = normalizeTechCompare(formatAccountName(userMail))
    if (localNorm) candidateNames.add(localNorm)
    if (niceNorm) candidateNames.add(niceNorm)

    ;(availableTechList.value || []).forEach(tk => {
      const tkObj = typeof tk === 'object' ? tk : { name: tk }
      const tkMail = String(tkObj?.email || '').trim().toLowerCase()
      const tkNorm = normalizeTechCompare(tkObj?.name)
      if ((tkMail && tkMail === userMail) || (tkNorm && candidateNames.has(tkNorm))) {
        if (tkObj?.id) candidateIds.add(String(tkObj.id).trim().toLowerCase())
        if (tkNorm) candidateNames.add(tkNorm)
      }
    })
  }

  if (candidateIds.size === 0 && candidateNames.size === 0) return false

  return rawField.split(/[,;/]+/).some(part => {
    const clean = part.trim()
    if (!clean) return false
    if (candidateIds.has(clean.toLowerCase())) return true
    const normPart = normalizeTechCompare(clean)
    if (!normPart) return false
    if (candidateNames.has(normPart)) return true
    const tokens = normPart.split(' ').filter(Boolean)
    if (tokens.length === 2 && candidateNames.has(`${tokens[1]} ${tokens[0]}`)) return true
    return false
  })
}

const isClosedTicket = (t) => {
  if (t?.is_reopened === 'TAK' || t?.is_reopened === true) {
    const opLow = String(t?.ticket_status || '').toLowerCase()
    if (!opLow.includes('wykonano') && !opLow.includes('rozliczone')) {
      return false
    }
  }
  const sysLower = String(t?.status || '').toLowerCase()
  if (
    sysLower.includes('zakończ') || sysLower.includes('zrealizowan') || sysLower.includes('close') ||
    sysLower.includes('done') || sysLower.includes('zrobione') || sysLower.includes('zamknięt') ||
    sysLower.includes('anulowan') || sysLower.includes('cancel')
  ) {
    return true
  }
  return getAutoTicketStatusInfo(t).effectiveStatus === 'Rozliczone'
}

// Ścisła separacja działowa: Serwis nie widzi surowych zgłoszeń Call Center przed decyzją Koordynatora!
store.getBaseList = () => store.tickets.filter(t => {
  if (store.activeModule === 'zgloszenia') return isSubmissionVisibleForActiveDept(t)
  if (isTicketInVerification(t)) return false
  return store.activeModule === 'historia' ? isClosedTicket(t) : !isClosedTicket(t)
})

store.duplicateIds = computed(() => {
  const activeTix = store.tickets.filter(t => !isTicketInVerification(t) && !isClosedTicket(t))
  const qpCounts = {}
  activeTix.forEach(t => {
    const statId = t.qp_id || t.station_id || ''
    if (statId) qpCounts[statId] = (qpCounts[statId] || 0) + 1
  })
  return Object.keys(qpCounts).filter(id => qpCounts[id] > 1)
})

const checkTicketSearchExtended = (t, queryStr) => {
  const raw = String(queryStr || '').trim()
  const upper = raw.toUpperCase()

  if (upper === 'TECH_EXACT:@ME') {
    return matchesLoggedTechnician(t)
  }
  if (upper.startsWith('VER_STATUS:')) {
    const targetVer = upper.slice(11).trim()
    const rowVer = String(t?.verification_status || '').toUpperCase().trim()
    if (targetVer === 'HOTLINE_TRIAGE') return rowVer === 'HOTLINE_TRIAGE'
    if (targetVer === 'HOTLINE_INFO_REQ') return rowVer === 'HOTLINE_INFO_REQ'
    if (targetVer === 'ALL_INFO_REQ') return rowVer === 'HOTLINE_INFO_REQ' || rowVer === 'INFO_REQUESTED'
    if (targetVer === 'FORWARDED_FROM_HOTLINE') {
      return rowVer === 'PENDING' && String(t?.source_department || '').toUpperCase() === 'INFOLINIA'
    }
    if (targetVer === 'SUPPLEMENTED') {
      return (rowVer === 'PENDING' || !rowVer) && (Number(parseSubmissionMeta(t)?.supplement_count) > 0)
    }
    if (targetVer === 'PENDING') {
      return rowVer === 'PENDING' || (!rowVer && isSubmissionCode(t?.ticket_number || t?.ekoen_code))
    }
    return rowVer === targetVer
  }

  if (raw.startsWith('#') && raw.length > 1) {
    const exactCode = raw.slice(1).trim().toLowerCase()
    return [t.ticket_code, t.ekoen_code, t.ticket_number, t.id, t.axon_ticket_id, t.linked_ekoen_id]
      .filter(Boolean)
      .some(val =>
        String(val)
          .split(/[,;\s]+/)
          .map(s => s.replace(/^#/, '').trim().toLowerCase())
          .includes(exactCode)
      )
  }

  if (upper === 'ATTENTION:OPEN') {
    const st = String(t.attention_status || '').toUpperCase().trim()
    return st === 'ACTIVE' || st === 'LATER' || t.requires_attention === true || t.requires_attention === 'TAK'
  }
  if (upper === 'RAPORT:BRAK') {
    const workSt = String(t.ticket_status || '').toLowerCase()
    const isDone = workSt.includes('wykonano') || workSt.includes('rozlicz')
    const keys = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code].filter(Boolean).map(k => String(k).toLowerCase())
    const inIndex = keys.some(k => (ticketReportsMap.value?.[k]?.length > 0) || (reportsStore.reportsByTicket?.[k]?.length > 0))
    const hasReport = Boolean(t.report_url || t.raport_url || inIndex)
    return isDone && !hasReport
  }
  if (upper === 'OFERTA:OTWARTA' || upper === 'OFFER:OPEN') {
    const ost = String(t.offer_status || '').toUpperCase().trim()
    return ost === 'REQUESTED' || ost === 'IN_PROGRESS' || ost === 'SENT'
  }
  if (raw && !upper.includes(':')) {
    const qLow = raw.toLowerCase()
    if (
      (t.attention_note && String(t.attention_note).toLowerCase().includes(qLow)) ||
      (t.verification_note && String(t.verification_note).toLowerCase().includes(qLow)) ||
      (t.submitted_by && String(t.submitted_by).toLowerCase().includes(qLow)) ||
      (t.portal_user && String(t.portal_user).toLowerCase().includes(qLow)) ||
      (t.submission_meta_json && String(t.submission_meta_json).toLowerCase().includes(qLow)) ||
      (t.ekoen_code && String(t.ekoen_code).toLowerCase().includes(qLow)) ||
      (t.linked_ekoen_id && String(t.linked_ekoen_id).toLowerCase().includes(qLow)) ||
      (t.axon_ticket_id && String(t.axon_ticket_id).toLowerCase().includes(qLow)) ||
      (t.client_name && String(t.client_name).toLowerCase().includes(qLow)) ||
      (t.offer_number && String(t.offer_number).toLowerCase().includes(qLow)) ||
      (t.offer_note && String(t.offer_note).toLowerCase().includes(qLow))
    ) {
      return true
    }
  }
  const autoInfo = getAutoTicketStatusInfo(t)
  return checkTicketSearch({
    ...t,
    client: getTicketClientDisplay(t) || t.client || '',
    ticket_status: autoInfo.effectiveStatus
  }, queryStr)
}

const { filteredBaseList, tabCounts: baseTabCounts, evaluateQueries } = useSmartKpiFilters(store, checkTicketSearchExtended)
const baseTicketsCount = computed(() => store.getBaseList().length)

const resolveGtTechLabel = (rawTech) => {
  const s = String(rawTech || '').trim()
  if (!s) return ''
  const low = s.toLowerCase()
  const hit = availableTechList.value.find(
    x => String(x.id || '').toLowerCase() === low || String(x.name || x || '').toLowerCase() === low
  )
  return formatAccountName(hit ? (hit.name || hit) : s)
}

const buildVirtualTicketFromGtItem = (grp, it) => ({
  id: it.id,
  ticket_number: it.item_code,
  ekoen_code: it.item_code,
  ticket_code: `${grp.gt_number} ${it.item_code}`,
  qp_id: it.station_qp,
  station_id: it.station_qp,
  client: it.client_name || grp.client_name || 'EKOEN',
  city: it.city || '',
  street: it.street || '',
  address: it.street || '',
  product: it.model || '',
  manufacturer: it.model || '',
  technician_id: resolveGtTechLabel(it.technician_id),
  status: isGroupActionClosed(grp) ? 'ZAKOŃCZONE' : 'OTWARTE',
  ticket_status: it.ticket_status || 'Oczekuje na realizację',
  category: grp.action_type || 'PRZEGLĄD',
  priority: grp.action_type || 'PRZEGLĄD',
  title: `[${grp.gt_number}] ${grp.title || ''}`,
  subject: `[${grp.gt_number}] ${grp.title || ''}`,
  description: grp.description || '',
  raw_diagnoza: it.raw_diagnoza || '',
  notes: [it.notes, grp.notes].filter(Boolean).join(' '),
  parts_str: it.parts_str || '',
  attention_status: it.attention_status || '',
  attention_note: it.attention_note || '',
  report_url: it.report_url || '',
  attachments_url: it.attachments_url || grp.folder_url || '',
  created_at: grp.created_at || ''
})

const checkGtVirtualItemQueries = (grp, vItem, queries = [], hasAssignedStations = true) => {
  const valid = (queries || []).filter(q => String(q?.text || '').trim() !== '')
  if (valid.length === 0) return true

  return valid.reduce((acc, q, idx) => {
    const rawTxt = String(q.text || '').trim()
    let hit = false

    // Jeśli żadna stacja w akcji nie ma jeszcze indywidualnego technika, sprawdzamy zespół z nagłówka GT
    if (!hasAssignedStations && !vItem.technician_id && rawTxt.toUpperCase().startsWith('TECH_EXACT:')) {
      const needle = rawTxt.slice(11).trim().toLowerCase()
      const myNm = formatAccountName(myTechName.value || '').toLowerCase()
      const targetLow = needle === '@me' ? myNm : needle
      hit = Boolean(targetLow && (grp.techs || []).some(nm => formatAccountName(nm).toLowerCase() === targetLow))
    } else {
      hit = checkTicketSearchExtended(vItem, rawTxt)
    }

    const logic = String(q.logic || 'AND').toUpperCase()
    if (idx === 0) return logic === 'NOT' ? !hit : hit
    if (logic === 'OR') return acc || hit
    if (logic === 'NOT') return acc && !hit
    return acc && hit
  }, true)
}

const moduleGtPool = computed(() => {
  if (store.activeModule !== 'ekoen' && store.activeModule !== 'historia') return []
  return (gtStore.groups || []).filter(g =>
    store.activeModule === 'historia' ? isGroupActionClosed(g) : !isGroupActionClosed(g)
  )
})

const filterGtStationsByTabsAndSearch = (grp, techTabObjs = [], statusTabObjs = [], searchQueries = []) => {
  const rawItems = Array.isArray(grp.items) ? grp.items : []
  const hasAssigned = rawItems.some(it => Boolean(String(it.technician_id || '').trim()))

  // Pusta akcja bez stacji (awaryjnie oceniana na poziomie nagłówka)
  if (rawItems.length === 0) {
    const dummy = buildVirtualTicketFromGtItem(grp, { id: grp.id, item_code: grp.gt_number, ticket_status: 'Nowe' })
    const passSearch = checkGtVirtualItemQueries(grp, dummy, searchQueries, false)
    const passTech = techTabObjs.length === 0 || techTabObjs.some(tb => checkGtVirtualItemQueries(grp, dummy, tb.customQueries, false))
    const passStat = statusTabObjs.length === 0 || statusTabObjs.some(tb => checkGtVirtualItemQueries(grp, dummy, tb.customQueries, false))
    return (passSearch && passTech && passStat) ? [] : null
  }

  const matched = rawItems.filter((it) => {
    const vItem = buildVirtualTicketFromGtItem(grp, it)
    if (!checkGtVirtualItemQueries(grp, vItem, searchQueries, hasAssigned)) return false
    const passTech = techTabObjs.length === 0 || techTabObjs.some(tb => checkGtVirtualItemQueries(grp, vItem, tb.customQueries, hasAssigned))
    if (!passTech) return false
    const passStat = statusTabObjs.length === 0 || statusTabObjs.some(tb => checkGtVirtualItemQueries(grp, vItem, tb.customQueries, hasAssigned))
    return passStat
  })

  return matched.length > 0 ? matched : null
}

const visibleGroupTickets = computed(() => {
  const activeIds = (store.activeTabs || ['ALL']).filter(id => id !== 'ALL')
  const tabsPool = store.kpiTabs || []
  const activeTechTabs = activeIds.filter(id => id.startsWith('TECH_')).map(id => tabsPool.find(t => t.id === id)).filter(Boolean)
  const activeStatTabs = activeIds.filter(id => !id.startsWith('TECH_')).map(id => tabsPool.find(t => t.id === id)).filter(Boolean)
  const hasActiveFilter = activeIds.length > 0 || (store.searchQueriesMain || []).some(q => String(q?.text || '').trim() !== '')

  const out = []
  moduleGtPool.value.forEach((grp) => {
    const matchedItems = filterGtStationsByTabsAndSearch(grp, activeTechTabs, activeStatTabs, store.searchQueriesMain)
    if (matchedItems !== null) {
      const totalCount = (grp.items || []).length
      out.push({
        ...grp,
        items: matchedItems,
        __allItems: grp.items || [],
        __totalItemsCount: totalCount,
        __isFilteredByKpi: Boolean(hasActiveFilter && matchedItems.length < totalCount)
      })
    }
  })
  return out
})

const tabCounts = computed(() => {
  const base = { ...(baseTabCounts.value || {}) }
  if (store.activeModule !== 'ekoen' && store.activeModule !== 'historia') return base
  if (moduleGtPool.value.length === 0) return base

  const activeIds = (store.activeTabs || ['ALL']).filter(id => id !== 'ALL')
  const tabsPool = store.kpiTabs || []
  const activeTechs = activeIds.filter(id => id.startsWith('TECH_')).map(id => tabsPool.find(t => t.id === id)).filter(Boolean)
  const activeStatuses = activeIds.filter(id => !id.startsWith('TECH_')).map(id => tabsPool.find(t => t.id === id)).filter(Boolean)

  tabsPool.forEach((tb) => {
    if (tb.isHidden || tb.filter === 'GROUP') return

    let gtMatches = 0
    if (tb.filter === 'ALL') {
      gtMatches = moduleGtPool.value.filter(
        g => filterGtStationsByTabsAndSearch(g, [], [], store.searchQueriesMain) !== null
      ).length
    } else {
      const isTechTab = String(tb.id).startsWith('TECH_')
      const techGroup = isTechTab ? [tb] : activeTechs
      const statGroup = !isTechTab ? [tb] : activeStatuses
      gtMatches = moduleGtPool.value.filter(
        g => filterGtStationsByTabsAndSearch(g, techGroup, statGroup, store.searchQueriesMain) !== null
      ).length
    }

    base[tb.id] = (base[tb.id] || 0) + gtMatches
  })
  return base
})

const setMainSearchText = (val) => {
  if (!Array.isArray(store.searchQueriesMain) || store.searchQueriesMain.length === 0) {
    store.searchQueriesMain = [{ id: 'sq_1', logic: 'AND', text: val }]
  } else {
    store.searchQueriesMain[0].text = val
  }
  currentPage.value = 1
}

const isMobileScreen = ref(typeof window !== 'undefined' ? window.innerWidth < 1024 : false)
const isMobileTechFilterOpen = ref(false)

const handleTicketsResize = () => {
  if (typeof window !== 'undefined') isMobileScreen.value = window.innerWidth < 1024
}

const mobileTicketSearchText = computed({
  get: () => store.searchQueriesMain?.[0]?.text || '',
  set: (val) => setMainSearchText(val)
})

const MOBILE_TICKET_TAB_LABELS = {
  SUB_HOTLINE: 'Koordynator',
  SUB_CC_INFO: 'Do uzupełnienia',
  SUB_FORWARDED: 'Przekazane',
  SUB_PENDING: 'Do weryfikacji',
  SUB_SUPPLEMENTED: 'Uzupełnione!',
  SUB_INFO_REQ: 'Pytania',
  SUB_REJECTED: 'Odrzucone',
  ALL: 'Wszystkie',
  ATTENTION: 'Uwagi',
  DUPLICATES: 'Zdublowane',
  NEW: 'Nowe',
  WAIT_EXEC: 'Do realizacji',
  WAIT_PARTS: 'Brak części',
  DONE: 'Wykonane',
  MY_ATTENTION: 'Moje - Uwagi',
  MY_TICKETS: 'Moje',
  MY_NEW: 'Moje - Nowe',
  MY_WAIT_EXEC: 'Do realizacji',
  MY_WAIT_PARTS: 'Brak części',
  MY_DONE: 'Wykonane'
}

const mobileTicketPills = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && t.filter !== 'GROUP' && !String(t.id).startsWith('TECH_') && !t.isHidden)
    .map(t => ({
      ...t,
      mobileLabel: MOBILE_TICKET_TAB_LABELS[t.id] || t.name,
      isAlert: t.id === 'ATTENTION' || t.id === 'MY_ATTENTION'
    }))
)

const mobileTicketTechTabs = computed(() =>
  (store.kpiTabs || [])
    .filter(t => t && String(t.id).startsWith('TECH_'))
    .map(t => ({
      ...t,
      shortName: formatAccountName(t.name)
    }))
)

const activeMobileTicketTechTabs = computed(() => {
  const act = store.activeTabs || []
  return mobileTicketTechTabs.value.filter(t => act.includes(t.id))
})

const myOfficeTechTab = computed(() => {
  if ((store.kpiTabs || []).some(t => t.id === 'MY_TICKETS')) return null
  const meLow = String(myTechName.value || '').trim().toLowerCase()
  if (!meLow) return null
  return mobileTicketTechTabs.value.find(t => t.shortName.toLowerCase() === meLow) || null
})

const toggleMobileTicketTechTab = (tabId) => {
  const tabRef = (store.kpiTabs || []).find(t => t.id === tabId)
  if (tabRef && tabRef.isHidden) tabRef.isHidden = false
  setActiveTab(tabId)
}

const clearMobileTicketTechFilters = () => {
  const nonTech = (store.activeTabs || []).filter(id => !String(id).startsWith('TECH_'))
  store.activeTabs = nonTech.length > 0 ? nonTech : ['ALL']
  isMobileTechFilterOpen.value = false
  currentPage.value = 1
  saveUserConfig()
}

const handleTicketsMobileBack = (e) => {
  if (lightbox.value.show) { e.preventDefault(); lightbox.value.show = false; return }
  if (attachmentsModal.value.show) { e.preventDefault(); attachmentsModal.value.show = false; return }
  if (showDiagnoseModal.value) { e.preventDefault(); showDiagnoseModal.value = false; return }
  if (showSettlementModal.value) { e.preventDefault(); showSettlementModal.value = false; return }
  if (showAddTicketModal.value) { e.preventDefault(); closeTicketsFormModal(); return }
  if (showQuickScheduleModal.value) { e.preventDefault(); showQuickScheduleModal.value = false; return }
  if (showTicketStorageOpModal.value) { e.preventDefault(); showTicketStorageOpModal.value = false; return }
  if (showStandaloneReportModal.value) { e.preventDefault(); showStandaloneReportModal.value = false; return }
  if (showGtEditModal.value) { e.preventDefault(); showGtEditModal.value = false; return }
  if (showGtBulkModal.value) { e.preventDefault(); showGtBulkModal.value = false; return }
  if (showAnalyticsModal.value) { e.preventDefault(); showAnalyticsModal.value = false; return }
  if (currentDetailId.value) { e.preventDefault(); currentDetailId.value = null }
}

const currentPage = ref(1)
const itemsPerPage = 50
const isColDropdownOpen = ref(false)
const activeInlineDropId = ref(null)
const selectedIds = ref([])
const currentSort = ref({ col: null, dir: 'asc' })
const toast = ref({ show: false, msg: '' })

// --- POMOCNICZE FORMATOWANIE I INDEKSY O(1) DLA V2 i V3 ---
const formatShortQp = (rawQp) => {
  if (!rawQp) return '-'
  const str = String(rawQp).trim()
  const firstDash = str.indexOf('-')
  if (firstDash === -1) return str
  const secondDash = str.indexOf('-', firstDash + 1)
  return secondDash !== -1 ? str.substring(0, secondDash) : str
}

const firstLineOf = (txt) => String(txt || '').split(/\r?\n/)[0].trim()

const isRawUuidStr = (val) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(val || '').trim())

const resolveYearFromTicket = (t) => {
  const m = String(t?.created_at || '').match(/^(\d{4})[-./]/)
  const yr = m ? parseInt(m[1], 10) : NaN
  return yr >= 2020 && yr <= 2100 ? yr : new Date().getFullYear()
}

const buildNextStationCode = (rawQp) => store.computeNextStationTicketNumber(rawQp)

const getTicketCodeLabel = (t, idx = 0) => {
  if (!t) return '-'
  const ekoCode = String(t.ekoen_code || '').trim()
  if (ekoCode && !isRawUuidStr(ekoCode)) return ekoCode
  const tNum = String(t.ticket_number || '').trim()
  if (tNum && !isRawUuidStr(tNum)) return tNum

  const isEko = store.activeModule === 'ekoen' || (store.activeModule === 'historia' && !t.ticket_code)
  if (isEko) {
    const baseQp = normalizeStationBaseQp(t.qp_id || t.station_id)
    return `${baseQp}-${String(idx + 1).padStart(3, '0')}`
  }
  const cleanId = !isRawUuidStr(t.id) ? String(t.id || '').trim() : ''
  return t.ticket_code || cleanId || `AC-${resolveYearFromTicket(t)}-${String(idx + 1).padStart(3, '0')}`
}

const buildAxonJobUrl = (codeRaw) => {
  const num = String(codeRaw || '').replace(/^#/, '').trim()
  const up = num.toUpperCase()
  if (
    !num ||
    up.includes('EKOEN') ||
    up.startsWith('EE_') ||
    up.startsWith('EKO-') ||
    up.startsWith('GT-') ||
    up.startsWith('BEZ-QP-') ||
    Boolean(parseStationTicketCode(up))
  ) {
    return ''
  }
  return `https://axon-connect.ekoenergetyka.com.pl/partner/service-jobs/${encodeURIComponent(num)}`
}

const buildEosUrl = (t) => {
  const shortQp = formatShortQp(t?.qp_id || t?.station_id)
  if (!shortQp || shortQp === '-' || !/^QP-\d+/i.test(shortQp)) return ''
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(shortQp)}`
}

const openStationAnalyticsIfValid = (t) => {
  const raw = t?.qp_id || t?.station_id
  if (!raw) return
  selectedStationQp.value = raw
  showAnalyticsModal.value = true
}

const getTechName = (techId) => {
  if (!techId || !String(techId).trim()) return ''
  const needle = String(techId).trim().toLowerCase()
  const hit = allTechsForLookup.value.find(
    x => String(x.id || '').toLowerCase() === needle || String(x.name || x || '').toLowerCase() === needle
  )
  return formatAccountName(hit ? (hit.name || hit) : String(techId).trim())
}

const hexToRgbaV23 = (hex, alpha) => {
  if (!hex || typeof hex !== 'string' || !hex.startsWith('#')) return `rgba(148, 163, 184, ${alpha})`
  let c = hex.slice(1).trim()
  if (c.length === 3) c = c.split('').map(x => x + x).join('')
  if (c.length !== 6) return `rgba(148, 163, 184, ${alpha})`
  const num = parseInt(c, 16)
  if (isNaN(num)) return `rgba(148, 163, 184, ${alpha})`
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const getV23TechPillStyle = (techId) => {
  if (!techId || !String(techId).trim()) {
    return isDark.value
      ? { backgroundColor: '#0f172a', color: '#94a3b8', borderColor: '#334155' }
      : { backgroundColor: '#ffffff', color: '#64748b', borderColor: '#e2e8f0' }
  }
  const needle = String(techId).trim().toLowerCase()
  const obj = allTechsForLookup.value.find(
    x => String(x.id || '').toLowerCase() === needle || String(x.name || x || '').toLowerCase() === needle
  )
  const techColor = obj?.zone_color || obj?.color || '#94a3b8'
  return {
    backgroundColor: hexToRgbaV23(techColor, isDark.value ? 0.28 : 0.25),
    color: isDark.value ? '#f8fafc' : '#0f172a',
    borderColor: hexToRgbaV23(techColor, 0.6)
  }
}

const getV23RowStatus = (t) => {
  if (t?.__isGtItem || t?.gt_id) {
    const op = String(t.ticket_status || 'Oczekuje na realizację').trim()
    const missingPdf = isMaluchDone(t) && !t.report_url
    return {
      isAuto: false,
      operationalStatus: op,
      effectiveStatus: op,
      reasons: missingPdf ? ['Brak wygenerowanego protokołu PDF dla tej stacji'] : []
    }
  }
  return getAutoTicketStatusInfo(t)
}

const getStatusBadgeClass = (statusVal) => {
  const s = String(statusVal || '').toLowerCase()
  const dark = isDark.value
  if (s === 'nowe' || s === 'nowy') {
    return dark ? 'bg-pink-500/25 text-white border-pink-400/50' : 'bg-pink-100/90 text-slate-900 border-pink-300'
  }
  if (s.includes('części') || s.includes('czesci')) {
    return dark ? 'bg-purple-500/25 text-white border-purple-400/50' : 'bg-purple-100/90 text-slate-900 border-purple-300'
  }
  if (s.includes('realizacj')) {
    return dark ? 'bg-sky-500/25 text-white border-sky-400/50' : 'bg-sky-100/90 text-slate-900 border-sky-300'
  }
  if (s.includes('wykonano')) {
    return dark ? 'bg-emerald-500/25 text-white border-emerald-400/50' : 'bg-[#dff1dc] text-slate-900 border-[#58b347]/55'
  }
  if (s.includes('wstępnie') || s.includes('wstepnie')) {
    return dark ? 'bg-amber-500/25 text-white border-amber-400/50' : 'bg-amber-100/95 text-slate-900 border-amber-300'
  }
  if (s.includes('rozliczone')) {
    return dark ? 'bg-emerald-600/30 text-white border-emerald-400/60' : 'bg-emerald-200/85 text-slate-900 border-emerald-400'
  }
  return dark ? 'bg-slate-800 text-white border-slate-600' : 'bg-slate-100 text-slate-900 border-slate-300'
}

const isHighPriorityTicket = (t) => {
  const p = String(t?.priority || '').toLowerCase()
  return p.includes('high') || p.includes('wysok') || p.includes('piln') || p.includes('critical') || p.includes('urgent')
}

const getEkoTicketKind = (t) => {
  const explicit = String(t?.ticket_type || t?.type || t?.source_type || '').toUpperCase()
  if (explicit.includes('WŁASN') || explicit.includes('WLASN')) return 'WLASNE'
  if (explicit.includes('KLIENT')) return 'KLIENT'
  return String(t?.client || '').toUpperCase().startsWith('EKOEN') ? 'WLASNE' : 'KLIENT'
}

const isTicketForwardedToAxon = (t) =>
  t?.forwarded_to_axon === true || String(t?.forwarded_to_axon || '').toUpperCase() === 'TAK' || Boolean(t?.axon_ticket_id)

const toggleV2EkoPath = (t, idx, nextMode) => {
  const isAxon = nextMode === 'AXON'
  t.forwarded_to_axon = isAxon ? 'TAK' : ''
  if (!isAxon) t.axon_ticket_id = ''
  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketCodeLabel(t, idx),
    forwarded_to_axon: t.forwarded_to_axon,
    axon_ticket_id: t.axon_ticket_id || ''
  }
  store.updateEkoenAxonTransfer(payload)
  handleUpdateAxonTransfer(payload)
}

const saveV2AxonId = (t, idx, rawVal) => {
  const cleanId = String(rawVal || '').replace(/^#/, '').trim()
  t.forwarded_to_axon = cleanId ? 'TAK' : t.forwarded_to_axon
  t.axon_ticket_id = cleanId
  const payload = {
    ticketId: t.id,
    ekoenCode: getTicketCodeLabel(t, idx),
    forwarded_to_axon: cleanId ? 'TAK' : (t.forwarded_to_axon || ''),
    axon_ticket_id: cleanId
  }
  store.updateEkoenAxonTransfer(payload)
  handleUpdateAxonTransfer(payload)
}

// Żywy indeks części zameldowanych w Magazynie (ZUŻYCIE)
const warehousePartsByTicketMap = computed(() => {
  const partNamesBySku = new Map()
  ;(storageStore.parts || []).forEach(p => {
    const sku = String(p.id_sku || p.sku || '').trim().toLowerCase()
    if (sku && p.name) partNamesBySku.set(sku, p.name)
  })
  const map = new Map()
  ;(storageStore.logs || []).forEach(lg => {
    if (String(lg.operation_type || '').toUpperCase() !== 'ZUŻYCIE') return
    const cleanCode = String(lg.ticket_id || '').split(/\s+/)[0].replace(/^#/, '').trim().toLowerCase()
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
    if (cleanStat.includes('WYDA') || cleanStat.includes('WYSŁA')) statusColor = 'bg-blue-50 text-blue-700 border-blue-200'
    else if (cleanStat.includes('ODBIORU') || cleanStat.includes('ZIELONA')) statusColor = 'bg-green-50 text-green-700 border-green-200'
    else if (cleanStat.includes('KOMPLETACJA') || cleanStat.includes('WSTRZYMANE')) statusColor = 'bg-purple-50 text-purple-700 border-purple-200'
    else if (cleanStat.includes('BRAK')) statusColor = 'bg-red-50 text-red-700 border-red-200'

    const lines = []
    let trackingLabel = ''
    let trackingCopyVal = ''
    ;(infoBlocks[i] || '').split('\n').forEach(rawLine => {
      const line = rawLine.trim()
      if (!line) return
      if (line.toLowerCase().startsWith('list przewozowy:')) {
        trackingLabel = line
        const afterColon = line.replace(/^list przewozowy:\s*/i, '').trim()
        const parts = afterColon.split(/\s+/)
        trackingCopyVal = parts.length > 1 ? parts[parts.length - 1] : afterColon
      } else {
        lines.push({ text: line, isIndex: line.toLowerCase().startsWith('indeks:') })
      }
    })
    blocks.push({ status: rawStat, statusColor, lines, trackingLabel, trackingCopyVal })
  }
  return blocks
}

// Harmonogram O(1) dla V2 / V3
const scheduleByTicketMap = computed(() => {
  const map = new Map()
  ;(scheduleStore.events || []).forEach(ev => {
    const tid = String(ev.ticket_id || '').replace(/^#/, '').trim().toLowerCase()
    if (!tid) return
    if (!map.has(tid)) map.set(tid, [])
    map.get(tid).push(ev)
  })
  map.forEach(arr => arr.sort((a, b) => new Date(b.start_time || 0) - new Date(a.start_time || 0)))
  return map
})

const getTicketScheduleList = (t) => {
  if (!t) return []
  const keys = [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
    .filter(Boolean).map(k => String(k).replace(/^#/, '').trim().toLowerCase())
  const seen = new Set()
  const out = []
  keys.forEach(k => {
    ;(scheduleByTicketMap.value.get(k) || []).forEach(ev => {
      if (!seen.has(ev.id)) { seen.add(ev.id); out.push(ev) }
    })
  })
  return out
}

const getLatestScheduleEvent = (t) => getTicketScheduleList(t)[0] || null

const formatSchedFull = (isoStr) => {
  if (!isoStr) return '-'
  const d = new Date(isoStr)
  return isNaN(d.getTime()) ? String(isoStr).slice(0, 10) : d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

// Rozliczenia i Raporty O(1) dla V2 / V3 (z pominięciem szkiców UNSETTLED i podglądem kwoty)
const liveBillingsByKeyMap = computed(() => {
  const map = new Map()
  ;(billingsStore.billings || []).forEach(b => {
    const bState = String(b.billing_state || '').toUpperCase().trim()
    if (bState === 'NEW' || bState === 'UNSETTLED') return
    let sd = b.saved_data
    if (typeof sd === 'string') { try { sd = JSON.parse(sd) } catch (_) { sd = null } }
    const sdState = String(sd?.billing_state || '').toUpperCase().trim()
    const combined = [
      bState, sdState, b.billing_status, sd?.status_rozliczenia, sd?.ticket_status, b.status, b.ticket_status
    ].filter(Boolean).join(' | ').toUpperCase()
    if (!combined || combined === 'NOWE') return

    const isPrelim = bState === 'PRE_SETTLED' || sdState === 'PRE_SETTLED' || combined.includes('WSTĘPN') || combined.includes('WSTEPN')
    const rawMode = String(sd?.settlement_mode || b.settlement_mode || '').toUpperCase()
    const dispRef = String(b.ticket_id || b.id || '').toUpperCase().trim()
    const mode = rawMode === 'EKOEN' || (!rawMode && /^(EKO-|EE_|OES\/|GT-|BEZ-QP-|(?:QP|ST)-\d+-\d{3})/i.test(dispRef)) ? 'EKOEN' : 'EEP'

    const amountNum = mode === 'EKOEN'
      ? (parseFloat(sd?.total_pln ?? b.total_pln) || parseFloat(sd?.internal_cost_pln) || 0)
      : (parseFloat(sd?.total_eur ?? b.total_eur) || 0)
    const amountTxt = amountNum > 0 ? (mode === 'EKOEN' ? `${amountNum.toFixed(0)} zł` : `${amountNum.toFixed(0)} €`) : ''

    const hasExplicitSettled =
      bState === 'SETTLED' || bState === 'CORRECTED' || sdState === 'SETTLED' || sdState === 'CORRECTED' ||
      combined.includes('POPRAWION') ||
      (combined.includes('ROZLICZON') && !combined.includes('NIEROZLICZON') && !combined.includes('DO ROZLICZENIA') && !isPrelim)

    const isSettled = Boolean((hasExplicitSettled || amountNum > 0) && !isPrelim)
    if (!isPrelim && !isSettled) return

    ;[b.id, b.ticket_id, b.ticket_code, sd?.ticket_id, sd?.eko_id].forEach(k => {
      const clean = String(k || '').replace(/^#/, '').trim().toLowerCase()
      if (clean) map.set(clean, { isPrelim, isSettled, amountTxt })
    })
  })
  return map
})

const getRowSettlementBadge = (t) => {
  const keys = [t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code]
    .filter(Boolean).map(k => String(k).replace(/^#/, '').trim().toLowerCase())
  for (const k of keys) {
    const hit = liveBillingsByKeyMap.value.get(k)
    if (hit) {
      if (hit.isPrelim) {
        return {
          hasSettlement: true,
          label: hit.amountTxt ? `Wstępnie (${hit.amountTxt})` : 'Wstępnie rozlicz.',
          badgeClass: 'bg-orange-50 text-orange-800 border-orange-300 hover:bg-orange-100',
          jumpBtnClass: 'border-orange-300 bg-orange-50 text-orange-700 hover:bg-orange-100',
          title: 'Kliknij, aby poprawić lub zatwierdzić wstępne rozliczenie'
        }
      }
      return {
        hasSettlement: true,
        label: hit.amountTxt ? `Rozlicz. (${hit.amountTxt})` : 'Rozliczone',
        badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100',
        jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
        title: 'Kliknij, aby edytować rozliczenie lub dodać kolejną wizytę'
      }
    }
  }
  const sett = String(t?.settlement_status || '').trim()
  const workLow = String(t?.ticket_status || '').toLowerCase()
  if (sett && !sett.toLowerCase().includes('nierozlicz')) {
    return {
      hasSettlement: true,
      label: sett,
      badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100',
      jumpBtnClass: 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100',
      title: 'Kliknij, aby edytować rozliczenie zlecenia'
    }
  }
  if (workLow.includes('wykonano')) {
    return {
      hasSettlement: false,
      label: 'Brak rozliczenia!',
      badgeClass: 'bg-red-50 text-red-600 border-red-200 hover:bg-red-100',
      jumpBtnClass: 'border-slate-200 bg-slate-50 text-slate-500 hover:border-[#58b347] hover:text-[#2c6623]',
      title: 'Zlecenie wykonane bez rozliczenia — kliknij, aby dodać kalkulację'
    }
  }
  return {
    hasSettlement: false,
    label: 'Rozlicz zlecenie',
    badgeClass: 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100 hover:text-slate-700',
    jumpBtnClass: 'border-slate-200 bg-slate-50 text-slate-500 hover:border-[#58b347] hover:text-[#2c6623]',
    title: 'Otwórz kalkulator rozliczenia dla tego zlecenia'
  }
}

const getRowReportInfo = (t, idx = 0) => {
  if (!t) return { hasExistingReport: false, reports: [], url: '' }
  const disp = getTicketCodeLabel(t, idx)
  const keys = [disp, t.ticket_code, t.ticket_number, t.ekoen_code, t.axon_ticket_id, t.linked_ekoen_id, t.id]
    .filter(Boolean).map(k => String(k).replace(/^#/, '').trim().toLowerCase())
  const collected = []
  const seen = new Set()
  keys.forEach(k => {
    ;[ticketReportsMap.value?.[k], reportsStore.reportsByTicket?.[k]].forEach(arr => {
      if (Array.isArray(arr)) {
        arr.forEach(it => {
          if (it?.pdfUrl && !seen.has(it.pdfUrl)) { seen.add(it.pdfUrl); collected.push(it) }
        })
      }
    })
  })
  const directUrl = t.report_url || t.raport_url || ''
  if (directUrl && !seen.has(directUrl)) {
    collected.unshift({ id: 'dir_' + t.id, docType: 'RAPORT PDF', fileName: `Raport_${disp}.pdf`, pdfUrl: directUrl })
  }
  return {
    hasExistingReport: collected.length > 0,
    reports: collected,
    url: collected[0]?.pdfUrl || ''
  }
}

// Flagi Wymaga Uwagi dla V2 / V3
const v3AttentionDraft = ref('')

const getAttentionState = (t) => {
  const st = String(t?.attention_status || '').toUpperCase().trim()
  if (st === 'ACTIVE' || st === 'LATER' || st === 'DONE') return st
  if (t?.requires_attention === true || t?.requires_attention === 'TAK') return 'ACTIVE'
  return ''
}

const setDetailAttention = (t, status, note) => {
  if (!t) return
  if (t.__isGtItem || t.gt_id) {
    t.attention_status = status
    t.attention_note = note
    gtStore.updateSingleMaluch(t.__gtId || t.gt_id, t.id, {
      attention_status: status,
      attention_note: note
    })
    handleUpdateAttention({ ticketId: t.id, attention_status: status, attention_note: note })
    return
  }
  t.attention_status = status
  t.attention_note = note
  if (status === 'ACTIVE') t.attention_by = formatAccountName(authStore.user?.username || authStore.user?.email)
  const payload = {
    ticketId: t.id || t.ticket_code || t.ticket_number,
    attention_status: status,
    attention_note: note,
    attention_by: t.attention_by || ''
  }
  store.updateTicketAttention?.(payload)
  handleUpdateAttention(payload)
}

const quickToggleAttentionStar = (t) => {
  if (!canManageAttention.value) return
  if (getAttentionState(t) === 'ACTIVE') setDetailAttention(t, '', '')
  else setDetailAttention(t, 'ACTIVE', t.attention_note || 'Wymaga pilnej weryfikacji')
}

const cleanRepBtnName = (rawName) =>
  String(rawName || '')
    .replace(/^\[RAPORT(?:_\d+)?\]\s*/i, '')
    .replace(/^\[[^\]]+\]\s*/, '')
    .trim() || 'Raport.pdf'

const dataUrlToBlobUrl = (dataUrl) => {
  const parts = String(dataUrl || '').split(',')
  const mime = (parts[0].match(/:(.*?);/) || [])[1] || 'application/pdf'
  const bin = atob(parts[1] || '')
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return URL.createObjectURL(new Blob([bytes], { type: mime }))
}

const openDocUrlSafe = (url, event) => {
  const raw = String(url || '').trim()
  if (!raw || raw === '#generating-pdf') {
    if (event) event.preventDefault()
    return
  }
  if (!raw.startsWith('data:')) return
  if (event) event.preventDefault()
  try {
    const blobUrl = dataUrlToBlobUrl(raw)
    window.open(blobUrl, '_blank', 'noopener')
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000)
  } catch (_) {}
}

const getCaseFileThumbSrc = (f) => {
  if (f?.thumbnailUrl && String(f.thumbnailUrl).startsWith('data:')) return f.thumbnailUrl
  if (f?.previewUrl && String(f.previewUrl).startsWith('data:')) return f.previewUrl
  if (f?.url && String(f.url).startsWith('data:')) return f.url
  return `https://drive.google.com/thumbnail?id=${f.id}&sz=w400`
}

// Szybkie wgrywanie plików i zdjęć (0 ms + kolejka FIFO — w Zgłoszeniach plik PDF jest czytany jako RAPORT)
const quickRowPhotoInput = ref(null)
const quickRowAnyFileInput = ref(null)
const quickCameraInput = ref(null)
const quickPhotoTargetTicket = ref(null)
const v2DragTargetKey = ref('')
const isCaseModalDragOver = ref(false)

const triggerQuickRowPhoto = (t, preferCamera = false) => {
  quickPhotoTargetTicket.value = t
  const targetInput = (preferCamera && quickCameraInput.value) ? quickCameraInput.value : quickRowPhotoInput.value
  if (targetInput) {
    targetInput.value = ''
    targetInput.click()
  }
}

const triggerQuickRowFiles = (t) => {
  quickPhotoTargetTicket.value = t
  if (quickRowAnyFileInput.value) {
    quickRowAnyFileInput.value.value = ''
    quickRowAnyFileInput.value.click()
  }
}

const uploadDirectFilesListToTicket = async (t, files, opts = {}) => {
  const rawArr = Array.from(files || []).filter(Boolean)
  if (!t || rawArr.length === 0) return

  const rawQp = String(t.qp_id || t.station_id || '').trim()
  const shortQp = formatShortQp(rawQp)
  const tId = String(t.id || t.ticket_code || t.ticket_number || '').trim()
  const tCode = opts.ticketCode || getTicketCodeLabel(t, 0)
  const resolvedMod = (t.__isGtItem || t.gt_id || t.ekoen_code)
    ? 'ekoen'
    : (store.activeModule === 'historia' ? 'axon' : store.activeModule)

  const catTag = opts.categoryTag || '[AUTO]'
  const explicitCat = Boolean(opts.explicitCategory && catTag !== '[AUTO]')

  // Jeśli użytkownik w Zgłoszeniach jawnie wybrał kategorię [OFERTA] i wrzucił PDF na zlecenie EKOEN/GT -> podpinamy od razu jako Ofertę PDF w 0 ms!
  if (explicitCat && catTag === '[OFERTA]' && canTicketHaveEkoenOffer(t)) {
    const pdfsForOffer = rawArr.filter(f => String(f.type || '').toLowerCase().includes('pdf') || /\.pdf$/i.test(f.name))
    const restFiles = rawArr.filter(f => !pdfsForOffer.includes(f))
    for (const pdfFile of pdfsForOffer) {
      await offersStore.attachOfferPdfFromFile({
        file: pdfFile,
        ticket: t,
        displayCode: tCode
      })
    }
    if (restFiles.length === 0) {
      toast.value = { show: true, msg: `Dodano ofertę PDF (${pdfsForOffer[0]?.name}) — zapis w tle!` }
      setTimeout(() => { toast.value.show = false }, 2600)
      return
    }
    files = restFiles
  }

  let addedReportName = ''

  await enqueueCaseFilesUpload({
    keys: [tCode, tId, t.ticket_code, t.ticket_number, t.ekoen_code].filter(Boolean),
    ticketId: tCode || tId,
    internalId: tId,
    qpId: shortQp === '-' ? '' : shortQp,
    attachmentsUrl: opts.attachmentsUrl || t.attachments_url || '',
    module: resolvedMod,
    sourceContext: 'TICKETS',
    categoryTag: catTag,
    explicitCategory: explicitCat,
    files,
    onOptimisticFileRegistered: (optEntry, metaItem) => {
      if (metaItem.tag === '[RAPORT]') {
        addedReportName = metaItem.cleanRaw
        t.report_url = optEntry.url
        if (t.__isGtItem || t.gt_id) {
          gtStore.updateSingleMaluch(t.__gtId || t.gt_id, t.id, { report_url: optEntry.url })
        }
        handleReportCreated({
          ticketCode: tCode,
          ticketId: tId,
          reportEntry: {
            id: optEntry.id,
            docType: 'WGRANY PDF',
            date: new Date().toISOString().slice(0, 10),
            fileName: metaItem.cleanRaw,
            pdfUrl: optEntry.url,
            folderUrl: t.attachments_url || '',
            isOptimistic: true
          }
        })
      }
    },
    onFileSynced: (res, committed, sharedFolderUrl) => {
      if (sharedFolderUrl) {
        t.attachments_url = sharedFolderUrl
        if (t.__isGtItem || t.gt_id) {
          gtStore.updateSingleMaluch(t.__gtId || t.gt_id, t.id, {
            attachments_url: sharedFolderUrl,
            ...(res?.reportUrl ? { report_url: res.reportUrl } : {})
          })
        }
      }
      if (attachmentsModal.value.show && (attachmentsModal.value.ticketId === tId || attachmentsModal.value.ticketCode === tCode) && res?.files) {
        syncCaseResultToTicket(res)
      }
      if (res?.reportEntry || (committed?.categoryTag === '[RAPORT]' && res?.reportUrl)) {
        const finalUrl = res.reportEntry?.pdfUrl || res.reportUrl || committed.url
        t.report_url = finalUrl
        handleReportCreated({
          ticketCode: tCode,
          ticketId: tId,
          replaceId: committed?.id || '',
          reportEntry: {
            id: res.reportEntry?.id || committed?.id || ('up_' + Date.now()),
            docType: 'WGRANY PDF',
            date: res.reportEntry?.date || new Date().toISOString().slice(0, 10),
            fileName: res.reportEntry?.rawName || res.reportEntry?.fileName || committed?.rawName || 'Raport.pdf',
            pdfUrl: finalUrl,
            folderUrl: sharedFolderUrl || ''
          }
        })
      }
    }
  })

  toast.value = {
    show: true,
    msg: addedReportName
      ? `Dodano raport (${addedReportName}) — zapis w Teczce w tle!`
      : `Dodano pliki (${Array.from(files).length}) do Teczki — zapis w tle!`
  }
  setTimeout(() => { toast.value.show = false }, 2600)
}

const handleQuickRowPhotoFiles = async (e) => {
  const files = Array.from(e.target.files || [])
  await uploadDirectFilesListToTicket(quickPhotoTargetTicket.value, files)
  if (e.target) e.target.value = ''
}

const handleV2RowFileDrop = async (e, t) => {
  v2DragTargetKey.value = ''
  const files = Array.from(e.dataTransfer?.files || [])
  await uploadDirectFilesListToTicket(t, files)
}

// Samodzielny ReportGeneratorModal dla V2, V3 oraz Teczki Sprawy
const showStandaloneReportModal = ref(false)
const standaloneReportTicket = ref(null)
const standaloneReportModule = ref('axon')
const standaloneReportCode = ref('')

const openReportGeneratorForTicket = (t, idx = 0) => {
  if (!t) return
  standaloneReportTicket.value = t
  standaloneReportModule.value = store.activeModule === 'ekoen' ? 'ekoen' : (t.ekoen_code ? 'ekoen' : 'axon')
  standaloneReportCode.value = getTicketCodeLabel(t, idx)
  showStandaloneReportModal.value = true
}

const onStandaloneReportSaved = (res) => {
  const t = standaloneReportTicket.value
  if (!t || !res) return
  if (t.gt_id && res.pdfUrl) {
    gtStore.updateSingleMaluch(t.gt_id, t.id, { report_url: res.pdfUrl, ticket_status: 'Wykonano' })
    handleReportCreated({
      ticketCode: standaloneReportCode.value,
      ticketId: t.id,
      reportEntry: {
        id: res.reportId || ('rep_' + Date.now()),
        docType: res.docType || 'RAPORT',
        date: new Date().toISOString().slice(0, 10),
        fileName: res.fileName || 'Raport.pdf',
        pdfUrl: res.pdfUrl,
        folderUrl: res.folderUrl || ''
      }
    })
    toast.value = { show: true, msg: `Zapisano raport PDF dla ${t.item_code || t.qp_id} (zapis do Teczki w tle)!` }
    setTimeout(() => { toast.value.show = false }, 3000)
    return
  }
  if (res.pdfUrl) {
    t.report_url = res.pdfUrl
    handleReportCreated({
      ticketCode: standaloneReportCode.value,
      ticketId: t.id || t.ticket_code,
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
    t.settlement_status = res.billing_state === 'SETTLED' && res.amountLabel
      ? `Rozliczone (${res.amountLabel})`
      : 'Wstępnie rozliczone'
    const autoAfter = getAutoTicketStatusInfo(t)
    if (autoAfter.effectiveStatus === 'Rozliczone') {
      t.ticket_status = 'Rozliczone'
      store.saveTicketToBase(JSON.parse(JSON.stringify(t)))
    }
  }
}

// --- TECZKA SPRAWY I POZOSTAŁE MODALE ---
const attachmentsModal = ref({
  show: false, loading: false, uploading: false,
  ticketId: '', ticketCode: '', qp: '', tech: '',
  attachmentsUrl: '', folderName: '', folderUrl: '', stationFolderUrl: '', files: []
})
const showVisitReportForm = ref(false)
const genericUploadCategory = ref('[AUTO]')
const caseGenericFileInput = ref(null)
const caseCameraFileInput = ref(null)
const visitReportFileInput = ref(null)
const visitReportForm = ref({ date: '', tech: '', note: '' })

const mapTagToBucketCategory = (f) => {
  const explicitCat = String(f?.category || '').toUpperCase()
  if (['RAPORT', 'DIAGNOZA', 'OFERTA', 'INNE'].includes(explicitCat)) return explicitCat
  const tagUp = String(f?.categoryTag || f?.name || '').toUpperCase()
  if (tagUp.includes('[RAPORT') || tagUp.includes('RAPORT') || tagUp.includes('PROTOK')) return 'RAPORT'
  if (tagUp.includes('[OFERTA') || tagUp.includes('OFERTA') || tagUp.includes('OES')) return 'OFERTA'
  if (tagUp.includes('[DIAGNOZ') || String(f?.mimeType || '').startsWith('image/')) return 'DIAGNOZA'
  return 'INNE'
}

const displayedCaseModalFiles = computed(() => {
  // Reaktywne spięcie z globalnym rejestrem 0 ms (DiagnoseModal, ReportGeneratorModal, Drag & Drop)
  void caseFolderSyncVersion.value
  const keys = [attachmentsModal.value.ticketCode, attachmentsModal.value.ticketId].filter(Boolean)
  const merged = mergeServerAndOptimisticCaseFiles(keys, attachmentsModal.value.files || [])
  return merged.map(f => ({
    ...f,
    category: mapTagToBucketCategory(f)
  }))
})

const groupedCaseFiles = computed(() => {
  const buckets = {
    RAPORT: { key: 'RAPORT', title: 'Raporty z wizyt i protokoły', color: '#10b981', items: [] },
    DIAGNOZA: { key: 'DIAGNOZA', title: 'Diagnoza, zdjęcia i logi', color: '#3b82f6', items: [] },
    OFERTA: { key: 'OFERTA', title: 'Oferty handlowe (OES)', color: '#f59e0b', items: [] },
    INNE: { key: 'INNE', title: 'Pozostałe dokumenty', color: '#64748b', items: [] }
  }
  displayedCaseModalFiles.value.forEach(f => {
    const cat = buckets[f.category] ? f.category : 'INNE'
    buckets[cat].items.push(f)
  })
  return Object.values(buckets).filter(g => g.items.length > 0)
})

const lightbox = ref({ show: false, fileId: null, url: '', previewSrc: '', isImage: true, zoom: 1 })
const draggedMenuColIdx = ref(null)
const draggedHeaderIdx = ref(null)

const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: '', color: '#58b347', iconPreviewBase64: '', selectedIconName: '' })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: '', onConfirm: null })

const showAddTicketModal = ref(false)
const prefilledQp = ref('')
const showAnalyticsModal = ref(false)
const selectedStationQp = ref('')
const showDiagnoseModal = ref(false)
const selectedTicketIdForDiagnose = ref(null)
const showSettlementModal = ref(false)
const selectedTicketIdForSettlement = ref(null)

const mapV23GtItemToRow = (grp, it) => ({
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
  subject: `[${groupTitleFallback(grp)}]`,
  description: grp.description || '',
  technician_id: it.technician_id || '',
  status: isGroupActionClosed(grp) ? 'ZAKOŃCZONE' : 'OTWARTE',
  ticket_status: it.ticket_status || 'Oczekuje na realizację',
  category: grp.action_type || 'PRZEGLĄD',
  priority: grp.action_type || 'PRZEGLĄD',
  raw_diagnoza: it.raw_diagnoza || '',
  notes: it.notes || '',
  parts_str: it.parts_str || '',
  attention_status: it.attention_status || '',
  attention_note: it.attention_note || '',
  report_url: it.report_url || '',
  attachments_url: it.attachments_url || grp.folder_url || '',
  created_at: grp.created_at || ''
})

function groupTitleFallback(grp) {
  return `${grp.gt_number} — ${grp.title || 'Akcja grupowa'}`
}

// --- ZARZĄDZANIE KARTĄ POJEDYNCZEGO ZGŁOSZENIA V3 (OBSŁUGUJE ZWYKŁE I STACJE GT) ---
const currentDetailId = ref(null)
const currentDetailTicket = computed(() => {
  if (!currentDetailId.value) return null
  const needle = String(currentDetailId.value).trim()
  if (!needle) return null
  const directIdx = store.findTicketIndexByKey(store.tickets, needle)
  const direct = directIdx > -1 ? store.tickets[directIdx] : null
  if (direct && !needle.startsWith('GTI_')) return direct

  for (const grp of (gtStore.groups || [])) {
    const hit = (grp.items || []).find(
      it => (it.id && String(it.id) === needle) || (it.item_code && String(it.item_code) === needle)
    )
    if (hit) return mapV23GtItemToRow(grp, hit)
  }
  return direct || null
})

const adjacentDetailTickets = computed(() => {
  const needle = String(currentDetailId.value || '').trim()
  if (!needle) return { prev: null, next: null }
  const list = v23UnifiedRows.value
    .filter(r => r.__rowKind === 'TICKET' && r.ticket)
    .map(r => r.ticket)
  const idx = store.findTicketIndexByKey(list, needle)
  return {
    prev: idx > 0 ? list[idx - 1] : null,
    next: idx > -1 && idx < list.length - 1 ? list[idx + 1] : null
  }
})

const openDetailScreen = (ticket) => {
  currentDetailId.value = ticket.id || ticket.ticket_code
  v3AttentionDraft.value = ticket.attention_note || ''
}
const closeDetailScreen = () => {
  currentDetailId.value = null
}

const ticketsListRef = ref(null)

const columns = ref([
  { id: 'actions', label: '', visible: true, locked: true, sortable: false, width: '42px' },
  { id: 'code', label: 'ZGŁOSZENIE I STATUS', visible: true, sortable: true, width: '136px' },
  { id: 'station', label: 'QP / PRODUKT / ADRES', visible: true, sortable: true, width: '172px' },
  { id: 'client_contact', label: 'KLIENT / KONTAKT', visible: true, sortable: true, width: '162px' },
  { id: 'description', label: 'OPIS ZGŁOSZENIA', visible: true, sortable: true, width: 'auto' },
  { id: 'tech_parts', label: 'TECHNIK / STATUS', visible: true, sortable: true, width: '154px' },
  { id: 'used_parts', label: 'UŻYTE CZĘŚCI', visible: true, sortable: true, width: '180px' },
  { id: 'diagnoza', label: 'DIAGNOZA EKOEN', visible: true, sortable: true, width: '174px' },
  { id: 'audit', label: 'RAPORT / OFERTA / UWAGI', visible: true, sortable: true, width: '188px' }
])

const visibleColumns = computed(() =>
  columns.value.filter(c => c.visible && (c.id !== 'actions' || canDeleteRecords.value))
)

const sortTicketArray = (arr) => {
  if (!currentSort.value.col) return arr
  return [...arr].sort((a, b) => {
    let valA = '', valB = ''
    const col = currentSort.value.col
    if (col === 'station') { valA = a.qp_id || a.station_id || ''; valB = b.qp_id || b.station_id || '' }
    else if (col === 'tech_parts') { valA = a.technician_id || ''; valB = b.technician_id || '' }
    else if (col === 'code') { valA = a.ticket_code || a.ticket_number || a.id || ''; valB = b.ticket_code || b.ticket_number || b.id || '' }
    else if (col === 'used_parts') { valA = String(a.raw_info || '') + String(a.req_status || ''); valB = String(b.raw_info || '') + String(b.req_status || '') }
    else if (col === 'diagnoza') { valA = String(a.raw_diagnoza || '') + String(a.notes || ''); valB = String(b.raw_diagnoza || '') + String(b.notes || '') }
    else if (col === 'client_contact') { valA = getTicketClientDisplay(a); valB = getTicketClientDisplay(b) }
    else if (col === 'audit') {
      const getRank = (item) => {
        const st = String(item.attention_status || '').toUpperCase()
        if (st === 'ACTIVE' || item.requires_attention === true || item.requires_attention === 'TAK') return '1'
        if (st === 'LATER') return '2'
        if (st === 'DONE') return '3'
        return '4'
      }
      valA = getRank(a); valB = getRank(b)
    } else {
      valA = a[col] || ''; valB = b[col] || ''
    }
    valA = String(valA).toLowerCase(); valB = String(valB).toLowerCase()
    if (valA < valB) return currentSort.value.dir === 'asc' ? -1 : 1
    if (valA > valB) return currentSort.value.dir === 'asc' ? 1 : -1
    return 0
  })
}

const filteredTickets = computed(() => sortTicketArray(filteredBaseList.value))
const paginatedTickets = computed(() => filteredTickets.value.slice(0, currentPage.value * itemsPerPage))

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
  currentPage.value = 1
  saveUserConfig()
}

const syncCaseResultToTicket = (res) => {
  const files = res.files || []
  attachmentsModal.value.files = files
  attachmentsModal.value.folderName = res.folderName || ''
  attachmentsModal.value.folderUrl = res.folderUrl || ''
  attachmentsModal.value.stationFolderUrl = res.stationFolderUrl || ''

  const liveReports = files.filter(f => f.category === 'RAPORT')
  const latestReportUrl = liveReports[0]?.url || ''

  const rawKeys = [attachmentsModal.value.ticketId, attachmentsModal.value.ticketCode]
    .filter(Boolean).map(k => String(k).replace(/^#/, '').trim())

  const idx = store.tickets.findIndex(t =>
    rawKeys.some(rk =>
      String(t.id || '').trim() === rk ||
      String(t.ticket_code || '').trim() === rk ||
      String(t.ticket_number || '').trim() === rk ||
      String(t.ekoen_code || '').trim() === rk
    )
  )

  if (idx > -1) {
    store.tickets[idx].report_url = latestReportUrl
    store.tickets[idx].raport_url = latestReportUrl
    store.tickets[idx].attachments_url = files.length > 0 ? (res.folderUrl || '') : ''
    store.persistModuleCache?.(store.activeModule, store.tickets)
  } else if (String(attachmentsModal.value.ticketId || '').startsWith('GTI_')) {
    gtStore.updateSingleMaluch(null, attachmentsModal.value.ticketId, {
      report_url: latestReportUrl,
      attachments_url: files.length > 0 ? (res.folderUrl || '') : ''
    })
  }

  const nextMap = { ...ticketReportsMap.value }
  rawKeys.forEach(rk => {
    const low = rk.toLowerCase()
    if (liveReports.length === 0) {
      delete nextMap[low]
      if (reportsStore.reportsByTicket) delete reportsStore.reportsByTicket[low]
    } else {
      const mapped = liveReports.map(f => ({
        id: f.id,
        docType: 'RAPORT PDF',
        date: f.updated || '',
        fileName: f.name,
        pdfUrl: f.url,
        folderUrl: res.folderUrl || ''
      }))
      nextMap[low] = mapped
      if (reportsStore.reportsByTicket) reportsStore.reportsByTicket[low] = mapped
    }
  })
  ticketReportsMap.value = nextMap
  try { localStorage.setItem(REPORTS_INDEX_CACHE_KEY, JSON.stringify(nextMap)) } catch (_) {}
}

const openAttachmentsList = (ticketOrUrl) => {
  showVisitReportForm.value = false
  genericUploadCategory.value = '[AUTO]'
  if (ticketOrUrl && typeof ticketOrUrl === 'object' && !Array.isArray(ticketOrUrl)) {
    const t = ticketOrUrl
    const rawQp = String(t.qp_id || t.station_id || '').trim()
    const shortQp = rawQp.includes('-') ? rawQp.split('-').slice(0, 2).join('-') : rawQp
    const tId = String(t.id || t.ticket_code || t.ticket_number || '').trim()
    const tCode = getTicketCodeLabel(t, 0)

    attachmentsModal.value = {
      show: true, loading: true, uploading: false,
      ticketId: tId, ticketCode: tCode, qp: shortQp,
      tech: t.technician_id || '', attachmentsUrl: t.attachments_url || '',
      folderName: '', folderUrl: t.attachments_url || '', stationFolderUrl: '', files: []
    }
    visitReportForm.value = {
      date: new Date().toISOString().slice(0, 10),
      tech: isTechnician.value ? (myTechName.value || t.technician_id || '') : (t.technician_id || ''),
      note: ''
    }

    if (typeof google !== 'undefined' && google.script) {
      google.script.run
        .withSuccessHandler((resRaw) => {
          const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
          if (res && res.success) syncCaseResultToTicket(res)
          attachmentsModal.value.loading = false
        })
        .withFailureHandler(() => { attachmentsModal.value.loading = false })
        .getCaseFolderContents({
          ticketId: tCode || tId,
          internalId: tId,
          qpId: shortQp,
          attachmentsUrl: t.attachments_url || '',
          module: store.activeModule
        })
    } else {
      setTimeout(() => { attachmentsModal.value.loading = false }, 300)
    }
    return
  }

  attachmentsModal.value = {
    show: true, loading: !Array.isArray(ticketOrUrl), uploading: false,
    ticketId: '', ticketCode: 'Załączniki', qp: '', tech: '', attachmentsUrl: '',
    folderName: '', folderUrl: typeof ticketOrUrl === 'string' ? ticketOrUrl : '',
    stationFolderUrl: '', files: Array.isArray(ticketOrUrl) ? ticketOrUrl : []
  }
  if (!Array.isArray(ticketOrUrl) && typeof google !== 'undefined' && google.script) {
    google.script.run
      .withSuccessHandler((resStr) => {
        const res = typeof resStr === 'string' ? JSON.parse(resStr) : resStr
        attachmentsModal.value.files = res.success ? res.files : []
        attachmentsModal.value.loading = false
      })
      .withFailureHandler(() => { attachmentsModal.value.loading = false })
      .getTicketFilesList(ticketOrUrl)
  }
}

const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = e => resolve(e.target.result)
  reader.onerror = err => reject(err)
  reader.readAsDataURL(file)
})

const triggerCaseGenericUpload = () => {
  if (caseGenericFileInput.value) {
    caseGenericFileInput.value.value = ''
    caseGenericFileInput.value.click()
  }
}

const triggerCaseCameraUpload = () => {
  if (caseCameraFileInput.value) {
    caseCameraFileInput.value.value = ''
    caseCameraFileInput.value.click()
  }
}

const resolveTicketForOpenCaseModal = () => {
  const rawKeys = [attachmentsModal.value.ticketId, attachmentsModal.value.ticketCode]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim())

  const hit = (store.tickets || []).find(t =>
    rawKeys.some(rk =>
      String(t.id || '').trim() === rk ||
      String(t.ticket_code || '').trim() === rk ||
      String(t.ticket_number || '').trim() === rk ||
      String(t.ekoen_code || '').trim() === rk
    )
  )
  if (hit) return hit

  for (const grp of (gtStore.groups || [])) {
    const gItem = (grp.items || []).find(it => rawKeys.includes(String(it.id)) || rawKeys.includes(String(it.item_code)))
    if (gItem) return mapV23GtItemToRow(grp, gItem)
  }

  return {
    id: attachmentsModal.value.ticketId,
    ticket_code: attachmentsModal.value.ticketCode,
    ticket_number: attachmentsModal.value.ticketCode,
    ekoen_code: store.activeModule === 'ekoen' ? attachmentsModal.value.ticketCode : '',
    qp_id: attachmentsModal.value.qp,
    attachments_url: attachmentsModal.value.folderUrl || attachmentsModal.value.attachmentsUrl
  }
}

const uploadFilesIntoOpenCaseModal = async (files, forcedTag = '') => {
  const arr = Array.from(files || []).filter(Boolean)
  if (arr.length === 0) return
  const targetTicket = resolveTicketForOpenCaseModal()
  const chosenCat = forcedTag || genericUploadCategory.value || '[AUTO]'

  await uploadDirectFilesListToTicket(targetTicket, arr, {
    ticketCode: attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId,
    attachmentsUrl: attachmentsModal.value.folderUrl || attachmentsModal.value.attachmentsUrl,
    categoryTag: chosenCat,
    explicitCategory: chosenCat !== '[AUTO]'
  })
}

const handleCaseGenericFiles = async (e) => {
  const files = Array.from(e.target.files || [])
  const isCam = e.target === caseCameraFileInput.value
  await uploadFilesIntoOpenCaseModal(files, isCam ? '[DIAGNOZA]' : '')
  if (e.target) e.target.value = ''
}

const handleCaseModalDrop = async (e) => {
  isCaseModalDragOver.value = false
  const files = Array.from(e.dataTransfer?.files || [])
  await uploadFilesIntoOpenCaseModal(files)
}

const handleCaseModalPaste = async (e) => {
  const items = e.clipboardData?.items
  if (!items) return
  const pasted = []
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file') {
      const f = items[i].getAsFile()
      if (f) pasted.push(f)
    }
  }
  if (pasted.length > 0) await uploadFilesIntoOpenCaseModal(pasted)
}

const submitCaseVisitReport = async () => {
  const file = visitReportFileInput.value?.files?.[0]
  if (!file) return
  showVisitReportForm.value = false
  await uploadFilesIntoOpenCaseModal([file], '[RAPORT]')
}

const archiveCaseFile = (file) => {
  if (!canDeleteRecords.value) return
  const isRep = file.category === 'RAPORT'
  confirmModal.value = {
    show: true,
    message: isRep
      ? `Usunąć raport "${file.name}" z Teczki Sprawy oraz odpiąć go od zgłoszenia i rozliczeń?`
      : `Usunąć plik "${file.name}" z Teczki Sprawy (przenieść do _ARCHIWUM_USUNIETE)?`,
    onConfirm: () => {
      const prevFiles = [...attachmentsModal.value.files]
      const nextFiles = prevFiles.filter(f => f.id !== file.id && f.url !== file.url)

      // 1. Natychmiastowa aktualizacja w 0 ms (UI Teczki + wiersz zgłoszenia + rozliczenia)
      syncCaseResultToTicket({
        files: nextFiles,
        folderName: attachmentsModal.value.folderName,
        folderUrl: attachmentsModal.value.folderUrl,
        stationFolderUrl: attachmentsModal.value.stationFolderUrl
      })

      if (isRep && file.url) {
        ;(billingsStore.billings || []).forEach(b => {
          if (b.report_url === file.url) b.report_url = ''
          if (b.saved_data && typeof b.saved_data === 'object' && b.saved_data.report_url === file.url) {
            b.saved_data.report_url = ''
          }
        })
      }

      toast.value = { show: true, msg: isRep ? 'Usunięto raport z Teczki Sprawy!' : 'Usunięto plik z Teczki Sprawy!' }
      setTimeout(() => { toast.value.show = false }, 2500)

      if (typeof google === 'undefined' || !google.script) return

      // 2. Zapis i archiwizacja na Dysku Google w tle (z rollbackiem w razie błędu)
      google.script.run
        .withSuccessHandler((resRaw) => {
          const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
          if (res && res.success) {
            syncCaseResultToTicket(res)
          } else {
            attachmentsModal.value.files = prevFiles
          }
        })
        .withFailureHandler(() => {
          attachmentsModal.value.files = prevFiles
          toast.value = { show: true, msg: 'Błąd usuwania pliku na Dysku Google — przywrócono wpis.' }
          setTimeout(() => { toast.value.show = false }, 3200)
        })
        .archiveFileInCaseFolder({
          ticketId: attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId,
          internalId: attachmentsModal.value.ticketId,
          qpId: attachmentsModal.value.qp,
          attachmentsUrl: attachmentsModal.value.folderUrl || attachmentsModal.value.attachmentsUrl,
          module: store.activeModule,
          fileId: file.id,
          fileUrl: file.url || ''
        })
    }
  }
}

const openLightbox = (file) => {
  const isImg = file.mimeType ? file.mimeType.includes('image') : true
  const rawDataSrc = [file.previewUrl, file.url, file.thumbnailUrl].find(u => typeof u === 'string' && u.startsWith('data:')) || ''
  let previewSrc = ''
  if (rawDataSrc) {
    previewSrc = isImg ? rawDataSrc : dataUrlToBlobUrl(rawDataSrc)
  }
  lightbox.value = {
    show: true,
    fileId: file.id,
    url: file.url || rawDataSrc || '',
    previewSrc,
    isImage: isImg,
    zoom: 1
  }
}

const stepLightboxZoom = (delta) => {
  const next = Math.round((lightbox.value.zoom + delta) * 100) / 100
  lightbox.value.zoom = Math.max(0.5, Math.min(5, next))
}

const handleZoom = (e) => {
  if (e.deltaY < 0) lightbox.value.zoom += 0.15
  else lightbox.value.zoom -= 0.15
  if (lightbox.value.zoom < 0.3) lightbox.value.zoom = 0.3
  if (lightbox.value.zoom > 5) lightbox.value.zoom = 5
}

const handleKeydown = (e) => {
  if (e.key === 'Escape') {
    if (lightbox.value.show) lightbox.value.show = false
    else if (attachmentsModal.value.show) attachmentsModal.value.show = false
  }
}

const DEFAULT_TICKETS_COLS = JSON.parse(JSON.stringify(columns.value))
const TICKETS_COLS_SCHEMA_VERSION = 2

const loadTicketsUiConfig = () => {
  try {
    const localStore = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
    if (Array.isArray(localStore.cols_axon) && localStore.cols_axon.length > 0) {
      const isLatestSchema = localStore.schemaVersion === TICKETS_COLS_SCHEMA_VERSION
      const merged = localStore.cols_axon
        .map(sc => {
          const def = DEFAULT_TICKETS_COLS.find(d => d.id === sc.id)
          if (!def) return null
          return {
            ...def,
            visible: sc.visible !== undefined ? sc.visible : def.visible,
            width: isLatestSchema && sc.width ? sc.width : def.width
          }
        })
        .filter(Boolean)

      DEFAULT_TICKETS_COLS.forEach(defCol => {
        if (!merged.some(c => c.id === defCol.id)) merged.push({ ...defCol })
      })
      columns.value = merged
    }
    if (localStore.sort_tickets && localStore.sort_tickets.col !== undefined) {
      currentSort.value = localStore.sort_tickets
    }
    if (localStore.active_module) {
    store.activeModule = localStore.active_module === 'gt' ? 'ekoen' : localStore.active_module
  }
    if (Array.isArray(localStore.active_tabs) && localStore.active_tabs.length > 0) {
      store.activeTabs = localStore.active_tabs
    }
  } catch (e) {}
}

const persistTicketsUiConfig = () => {
  try {
    const existing = JSON.parse(localStorage.getItem('EKOEN_TICKETS_UI')) || {}
    const updated = {
      ...existing,
      schemaVersion: TICKETS_COLS_SCHEMA_VERSION,
      cols_axon: columns.value,
      sort_tickets: currentSort.value,
      active_module: store.activeModule,
      active_tabs: store.activeTabs || ['ALL'],
      tickets_tabs: store.kpiTabs || existing.tickets_tabs || []
    }
    settingsStore.syncModuleState('ticketsUi', updated, 'EKOEN_TICKETS_UI')
  } catch (e) {}
}

const saveColumnsConfig = () => persistTicketsUiConfig()

const REPORTS_INDEX_CACHE_KEY = 'CACHE_TICKET_REPORTS_INDEX_V1'

const fetchReportsIndex = () => {
  if (Object.keys(ticketReportsMap.value).length === 0) {
    try {
      const cached = localStorage.getItem(REPORTS_INDEX_CACHE_KEY)
      if (cached) ticketReportsMap.value = JSON.parse(cached) || {}
    } catch (_) {}
  }

  reportsStore.fetchTicketReportsIndex(true).then((byKey) => {
    if (byKey && typeof byKey === 'object') {
      ticketReportsMap.value = { ...byKey }
      if (reportsStore.reportsByTicket) reportsStore.reportsByTicket = { ...byKey }
      try { localStorage.setItem(REPORTS_INDEX_CACHE_KEY, JSON.stringify(ticketReportsMap.value)) } catch (_) {}
    }
  })
}

const handleReportCreated = ({ ticketCode, ticketId, reportEntry, replaceId = '' }) => {
  if (!reportEntry?.pdfUrl && !reportEntry?.id) return
  const nextMap = { ...ticketReportsMap.value }
  ;[ticketCode, ticketId].forEach(rawKey => {
    const k = String(rawKey || '').replace(/^#/, '').trim().toLowerCase()
    if (!k) return
    const list = Array.isArray(nextMap[k]) ? [...nextMap[k]] : []
    const exIdx = list.findIndex(x =>
      (replaceId && x.id === replaceId) ||
      (reportEntry.id && x.id === reportEntry.id) ||
      (reportEntry.pdfUrl && x.pdfUrl === reportEntry.pdfUrl)
    )
    if (exIdx > -1) {
      list[exIdx] = { ...list[exIdx], ...reportEntry }
    } else {
      list.unshift(reportEntry)
    }
    nextMap[k] = list
  })
  ticketReportsMap.value = nextMap
  reportsStore.registerLocalReportEntry([ticketCode, ticketId], reportEntry, replaceId)
  try { localStorage.setItem(REPORTS_INDEX_CACHE_KEY, JSON.stringify(nextMap)) } catch (_) {}

  const matchIdx = store.tickets.findIndex(x =>
    [ticketCode, ticketId].filter(Boolean).some(k =>
      String(x.id || '').toLowerCase() === String(k).toLowerCase() ||
      String(x.ticket_code || '').toLowerCase() === String(k).toLowerCase() ||
      String(x.ekoen_code || '').toLowerCase() === String(k).toLowerCase()
    )
  )
  if (matchIdx > -1 && getAutoTicketStatusInfo(store.tickets[matchIdx]).effectiveStatus === 'Rozliczone') {
    store.tickets[matchIdx].ticket_status = 'Rozliczone'
    store.saveTicketToBase(JSON.parse(JSON.stringify(store.tickets[matchIdx])))
  }
}

// --- FILTRY V2 / V3 ---
const v23TechFilter = ref('ALL')
const v23StatusFilter = ref('ALL')
const v2ScopeFilter = ref('CURRENT')
const v2EkoSourceFilter = ref('ALL')
const v2EkoPathFilter = ref('ALL')
const showQuickScheduleModal = ref(false)
const quickScheduleInitData = ref({})

const v23FilteredTickets = computed(() => {
  let pool = filteredTickets.value

  // Opcja "Szukaj wszędzie (Bieżące + Archiwum)" w V2
  if (settingsStore.ticketsViewMode === 'v2' && store.activeModule !== 'ekoen' && v2ScopeFilter.value === 'ALL_COMBINED') {
    const activeQueries = (store.searchQueriesMain || []).filter(q => String(q.text || '').trim() !== '')
    pool = sortTicketArray(
      store.tickets.filter(t => activeQueries.length === 0 || evaluateQueries(t, activeQueries))
    )
  }

  return pool.filter(t => {
    if (v23TechFilter.value !== 'ALL' && getTechName(t.technician_id) !== v23TechFilter.value) return false
    if (v23StatusFilter.value !== 'ALL') {
      const effLow = getAutoTicketStatusInfo(t).effectiveStatus.toLowerCase()
      if (!effLow.includes(v23StatusFilter.value)) return false
    }
    if (settingsStore.ticketsViewMode === 'v2' && store.activeModule === 'ekoen') {
      if (v2EkoSourceFilter.value !== 'ALL' && getEkoTicketKind(t) !== v2EkoSourceFilter.value) return false
      if (v2EkoPathFilter.value === 'AXON' && !isTicketForwardedToAxon(t)) return false
      if (v2EkoPathFilter.value === 'INTERNAL' && isTicketForwardedToAxon(t)) return false
    }
    return true
  })
})

const v23PaginatedTickets = computed(() => v23FilteredTickets.value.slice(0, currentPage.value * itemsPerPage))

// --- WSPÓLNY SILNIK WIERSZY AKCJI GRUPOWYCH (GT) DLA TABEL V2 i V3 ---
const v23ExpandedGtIds = ref([])
const v23GtSubFilterByGroup = reactive({})
const v23GtSearchByGroup = reactive({})
const v23GtSelectedByGroup = reactive({})
const v23GtLimitByGroup = reactive({})
const v23GeneratingSummaryId = ref('')

const isV23GtExpanded = (gtId) => v23ExpandedGtIds.value.includes(gtId)

const expandV23GtById = (gtId) => {
  if (!gtId) return
  if (!v23GtLimitByGroup[gtId]) v23GtLimitByGroup[gtId] = 30
  if (!v23ExpandedGtIds.value.includes(gtId)) {
    v23ExpandedGtIds.value = [gtId, ...v23ExpandedGtIds.value]
  }
}

const toggleV23ExpandGt = (gtId) => {
  if (!v23GtLimitByGroup[gtId]) v23GtLimitByGroup[gtId] = 30
  const idx = v23ExpandedGtIds.value.indexOf(gtId)
  if (idx > -1) v23ExpandedGtIds.value.splice(idx, 1)
  else v23ExpandedGtIds.value.push(gtId)
}

const getV23GtSubFilter = (gtId) => v23GtSubFilterByGroup[gtId] || 'ALL'
const setV23GtSubFilter = (gtId, mode) => {
  v23GtSubFilterByGroup[gtId] = mode
  v23GtLimitByGroup[gtId] = 30
}

const expandV23GtWithSubFilter = (gtId, mode) => {
  setV23GtSubFilter(gtId, mode)
  expandV23GtById(gtId)
}

const showMoreV23GtItems = (gtId, step = 40) => {
  v23GtLimitByGroup[gtId] = (v23GtLimitByGroup[gtId] || 30) + step
}

const getV23GtSelectedIds = (gtId) => v23GtSelectedByGroup[gtId] || []
const isV23GtItemSelected = (gtId, itemId) => getV23GtSelectedIds(gtId).includes(itemId)

const toggleV23GtItemSelect = (gtId, itemId) => {
  const cur = [...getV23GtSelectedIds(gtId)]
  const idx = cur.indexOf(itemId)
  if (idx > -1) cur.splice(idx, 1)
  else cur.push(itemId)
  v23GtSelectedByGroup[gtId] = cur
}

const formatV23GtShortDate = (iso) => {
  const m = String(iso || '').slice(0, 10).match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}.${m[2]}` : '-'
}

const getV23GtStats = (grp) => {
  const items = grp?.items || []
  const total = items.length
  const fullTotal = grp?.__totalItemsCount || total
  const done = items.filter(isMaluchDone).length
  const todo = total - done
  const waitingParts = items.filter(it => String(it.ticket_status || '').toLowerCase().includes('części')).length
  const withParts = items.filter(it => Boolean(String(it.parts_str || '').trim())).length
  const attn = items.filter(it => String(it.attention_status || '').toUpperCase() === 'ACTIVE').length
  const pdfs = items.filter(it => Boolean(it.report_url)).length
  const noPdf = items.filter(it => isMaluchDone(it) && !it.report_url).length
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return { total, fullTotal, isFiltered: Boolean(grp?.__isFilteredByKpi), done, todo, waitingParts, withParts, attn, pdfs, noPdf, pct }
}

const getV23GtTeam = (grp) => {
  const set = new Set((grp?.techs || []).map(nm => formatAccountName(nm)).filter(Boolean))
  ;(grp?.items || []).forEach(it => {
    if (it.technician_id) set.add(formatAccountName(it.technician_id))
  })
  return Array.from(set)
}

const getV23GtSubPills = (grp) => {
  const st = getV23GtStats(grp)
  return [
    { id: 'ALL', label: 'Wszystkie', count: st.total },
    { id: 'TODO', label: 'Do zrobienia', count: st.todo },
    { id: 'PARTS', label: 'Części', count: st.waitingParts },
    { id: 'ATTN', label: 'Uwagi ★', count: st.attn },
    { id: 'NO_PDF', label: 'Bez PDF', count: st.noPdf },
    { id: 'DONE', label: 'Wykonane', count: st.done }
  ]
}

const getV23FilteredGtSubItems = (grp) => {
  const mode = getV23GtSubFilter(grp.id)
  const q = String(v23GtSearchByGroup[grp.id] || '').trim().toLowerCase()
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

const areAllVisibleV23GtSelected = (grp) => {
  const vis = getV23FilteredGtSubItems(grp)
  if (vis.length === 0) return false
  const sel = new Set(getV23GtSelectedIds(grp.id))
  return vis.every(it => sel.has(it.id))
}

const toggleSelectAllV23GtSubItems = (grp) => {
  const visIds = getV23FilteredGtSubItems(grp).map(it => it.id)
  v23GtSelectedByGroup[grp.id] = areAllVisibleV23GtSelected(grp) ? [] : visIds
}

const openV23GtBulkFromRow = (grp) => {
  openBulkGtModal({
    group: grp,
    selectedIds: [...getV23GtSelectedIds(grp.id)],
    clearSelection: () => { v23GtSelectedByGroup[grp.id] = [] }
  })
}

const changeV23GtMasterStatus = (grp, nextStat) => {
  gtStore.updateGroupHeader({ id: grp.id, status: nextStat })
  toast.value = { show: true, msg: `Status akcji ${grp.gt_number}: ${nextStat}` }
  setTimeout(() => { toast.value.show = false }, 2400)
}

const buildV23GtOfferStub = (grp) => ({
  id: grp.id,
  ticket_number: grp.gt_number,
  ekoen_code: grp.gt_number,
  qp_id: (grp.items || []).slice(0, 6).map(x => x.station_qp).join(', '),
  client: grp.client_name || 'EKOEN',
  title: grp.title || `Akcja grupowa ${grp.gt_number}`,
  description: grp.description || ''
})

const handleBuildV23GtSummary = async (grp) => {
  v23GeneratingSummaryId.value = grp.id
  try {
    const res = await gtStore.generateSummarySheet(grp.id)
    if (res?.success && res.summaryUrl) {
      window.open(res.summaryUrl, '_blank', 'noopener')
      toast.value = { show: true, msg: `Wygenerowano Raport Zbiorczy ${grp.gt_number}!` }
      setTimeout(() => { toast.value.show = false }, 2600)
    } else if (res?.error) {
      toast.value = { show: true, msg: res.error }
      setTimeout(() => { toast.value.show = false }, 2800)
    }
  } catch (err) {
    toast.value = { show: true, msg: err?.message || 'Błąd generowania raportu zbiorczego.' }
    setTimeout(() => { toast.value.show = false }, 2800)
  } finally {
    v23GeneratingSummaryId.value = ''
  }
}

const v23FilteredGtGroups = computed(() => {
  const isCombinedHist = settingsStore.ticketsViewMode === 'v2' && store.activeModule === 'historia' && v2ScopeFilter.value === 'ALL_COMBINED'
  if (store.activeModule !== 'ekoen' && store.activeModule !== 'historia') return []
  if (settingsStore.ticketsViewMode === 'v2' && store.activeModule === 'ekoen' && v2EkoPathFilter.value === 'AXON') return []

  const sourceGroups = isCombinedHist
    ? (gtStore.groups || []).filter(g => filterGtStationsByTabsAndSearch(g, [], [], store.searchQueriesMain) !== null)
    : visibleGroupTickets.value

  const out = []
  sourceGroups.forEach((grp) => {
    if (settingsStore.ticketsViewMode === 'v2' && store.activeModule === 'ekoen' && v2EkoSourceFilter.value !== 'ALL') {
      const grpKind = String(grp.client_name || '').toUpperCase().startsWith('EKOEN') ? 'WLASNE' : 'KLIENT'
      if (grpKind !== v2EkoSourceFilter.value) return
    }

    const baseItems = Array.isArray(grp.items) ? grp.items : []
    const hasAssigned = baseItems.some(it => Boolean(String(it.technician_id || '').trim()))
    const targetTechFmt = v23TechFilter.value !== 'ALL' ? formatAccountName(v23TechFilter.value) : ''

    const matchedItems = baseItems.filter((it) => {
      if (targetTechFmt) {
        const itTech = getTechName(it.technician_id)
        if (itTech) {
          if (itTech !== targetTechFmt) return false
        } else if (hasAssigned || !(grp.techs || []).some(nm => formatAccountName(nm) === targetTechFmt)) {
          return false
        }
      }
      if (v23StatusFilter.value !== 'ALL') {
        const stLow = String(it.ticket_status || 'Oczekuje na realizację').toLowerCase()
        if (!stLow.includes(v23StatusFilter.value)) return false
      }
      return true
    })

    if (baseItems.length === 0 || matchedItems.length > 0) {
      const fullCnt = grp.__totalItemsCount || baseItems.length
      out.push({
        ...grp,
        items: matchedItems,
        __totalItemsCount: fullCnt,
        __isFilteredByKpi: Boolean(grp.__isFilteredByKpi || matchedItems.length < fullCnt)
      })
    }
  })
  return out
})

const v23UnifiedRows = computed(() => {
  const rows = []
  v23FilteredGtGroups.value.forEach((grp) => {
    rows.push({ __rowKind: 'GT_MASTER', key: `gtm_${grp.id}`, grp, ticket: null, idx: 0, remainingCount: 0 })
    if (isV23GtExpanded(grp.id)) {
      rows.push({ __rowKind: 'GT_SUBBAR', key: `gtsub_${grp.id}`, grp, ticket: null, idx: 0, remainingCount: 0 })
      const allFiltered = getV23FilteredGtSubItems(grp)
      const limit = v23GtLimitByGroup[grp.id] || 30
      const visibleSlice = allFiltered.slice(0, limit)
      visibleSlice.forEach((it, sIdx) => {
        rows.push({
          __rowKind: 'TICKET',
          key: `gtit_${it.id}`,
          grp,
          ticket: mapV23GtItemToRow(grp, it),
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

  v23PaginatedTickets.value.forEach((t, tIdx) => {
    rows.push({ __rowKind: 'TICKET', key: `tck_${t.id || tIdx}`, grp: null, ticket: t, idx: tIdx, remainingCount: 0 })
  })
  return rows
})

const showTicketStorageOpModal = ref(false)
const storageOpTicketNumber = ref('')
const storageOpTechnicianId = ref('')
const storageOpTargetTicket = ref(null)

const openStorageOperationForTicket = (t) => {
  if (!t) return
  if (!storageStore.parts?.length) storageStore.fetchStorageData(true)
  const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').replace(/^#/, '').trim()
  storageOpTargetTicket.value = t
  storageOpTicketNumber.value = code
  storageOpTechnicianId.value = isTechnician.value
    ? (myTechId.value || myTechName.value || String(t.technician_id || '').trim())
    : String(t.technician_id || '').trim()
  showTicketStorageOpModal.value = true
}

const handleSaveTicketStorageOp = (opPayload) => {
  showTicketStorageOpModal.value = false
  storageStore.saveOperationToCloud(
    opPayload,
    () => {
      const target = storageOpTargetTicket.value
      if (target && opPayload.type === 'ZUŻYCIE' && opPayload.part_sku) {
        const partObj = (storageStore.parts || []).find(
          p => String(p.id_sku || p.sku || '').toLowerCase() === String(opPayload.part_sku).toLowerCase()
        )
        const qty = parseInt(opPayload.quantity, 10) || 1
        const line = partObj?.name ? `[${opPayload.part_sku}] ${partObj.name} x${qty}` : `${opPayload.part_sku} x${qty}`
        const prevPartsStr = String(target.parts_str || '').trim()
        if (!prevPartsStr.toLowerCase().includes(line.toLowerCase())) {
          const nextPartsStr = prevPartsStr ? `${line}\n${prevPartsStr}` : line
          target.parts_str = nextPartsStr
          if (target.__isGtItem || target.gt_id) {
            gtStore.updateSingleMaluch(target.__gtId || target.gt_id, target.id, { parts_str: nextPartsStr })
          } else {
            const idx = store.tickets.findIndex(x => String(x.id) === String(target.id))
            if (idx > -1) {
              store.tickets.splice(idx, 1, { ...store.tickets[idx], parts_str: nextPartsStr })
              store.persistModuleCache?.(store.activeModule, store.tickets)
            }
            store.saveTicketToBase(JSON.parse(JSON.stringify(target)))
          }
        }
      }
      toast.value = { show: true, msg: 'Zarejestrowano zużycie części z magazynu!' }
      setTimeout(() => { toast.value.show = false }, 2500)
    },
    (err) => {
      toast.value = { show: true, msg: `Błąd zapisu operacji: ${err?.message || err}` }
      setTimeout(() => { toast.value.show = false }, 3500)
    }
  )
}

const openScheduleModalForTicket = (t) => {
  if (!t) return
  const qp = String(t.qp_id || t.station_id || '').split('-').slice(0, 2).join('-').toUpperCase()
  const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').trim()
  const todayIso = new Date().toISOString().slice(0, 10)
  quickScheduleInitData.value = {
    ticket_id: code,
    technician_id: isTechnician.value
      ? (myTechId.value || myTechName.value || '')
      : (activeTechLookup.value.isTechAllowed(t.technician_id) ? (t.technician_id || '') : ''),
    title: [qp, t.city, t.title || t.subject].filter(Boolean).join(' • ') || 'Wizyta serwisowa',
    description: [t.city, t.address || t.street, t.description].filter(Boolean).join('\n'),
    event_type: 'service',
    event_subtype: 'Awaria',
    start_time: `${todayIso}T08:00:00`,
    end_time: `${todayIso}T10:00:00`
  }
  showQuickScheduleModal.value = true
}

const handleSaveScheduleFromTickets = (evPayload) => {
  scheduleStore.saveEventToCloud(evPayload)
  showQuickScheduleModal.value = false
  toast.value = { show: true, msg: 'Dodano wizytę do harmonogramu!' }
  setTimeout(() => { toast.value.show = false }, 2200)
}

const saveQuickTicketNote = (t, nextNote) => {
  if (!t) return
  t.notes = nextNote
  if (t.__isGtItem || t.gt_id) {
    gtStore.updateSingleMaluch(t.__gtId || t.gt_id, t.id, { notes: nextNote })
    toast.value = { show: true, msg: `Zapisano notatkę (${t.item_code || t.qp_id})!` }
    setTimeout(() => { toast.value.show = false }, 2000)
    return
  }
  store.saveTicketToBase(JSON.parse(JSON.stringify(t)))
  toast.value = { show: true, msg: 'Zapisano notatkę!' }
  setTimeout(() => { toast.value.show = false }, 2000)
}

const openNativeGeneratorFromCaseFolder = () => {
  const code = String(attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId || '').trim().toLowerCase()
  attachmentsModal.value.show = false
  if (ticketsListRef.value?.openReportGeneratorByCode) {
    ticketsListRef.value.openReportGeneratorByCode(code)
    return
  }
  const found = store.tickets.find(x =>
    String(x.id || '').toLowerCase() === code ||
    String(x.ticket_code || '').toLowerCase() === code ||
    String(x.ticket_number || '').toLowerCase() === code ||
    String(x.ekoen_code || '').toLowerCase() === code
  )
  if (found) openReportGeneratorForTicket(found, 0)
}

const handleUpdateAttention = (payload) => {
  const msg = payload?.attention_status === 'ACTIVE'
    ? 'Oznaczono: Wymaga uwagi!'
    : (payload?.attention_status === 'DONE' ? 'Oznaczono uwagę jako wykonaną!' : 'Zaktualizowano status uwagi')
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, 2200)
}

const handleUpdateOffer = (payload) => {
  let msg = 'Zaktualizowano ofertę!'
  if (payload.offer_status === 'REQUESTED') msg = 'Wysłano prośbę o przygotowanie oferty!'
  else if (payload.offer_status === 'SENT') msg = `Oznaczono ofertę ${payload.offer_number || ''} jako wysłaną`
  else if (payload.offer_status === 'ACCEPTED') msg = 'Oferta zaakceptowana!'
  else if (!payload.offer_status) msg = 'Usunięto wpis oferty'
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, 2500)
}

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
  if (draggedColId === 'actions' || targetColId === 'actions') return
  const realDraggedIdx = columns.value.findIndex(c => c.id === draggedColId)
  const realTargetIdx = columns.value.findIndex(c => c.id === targetColId)
  const moved = columns.value.splice(realDraggedIdx, 1)[0]
  columns.value.splice(realTargetIdx, 0, moved)
  draggedHeaderIdx.value = null
  saveColumnsConfig()
}

const closeAllDropdowns = () => {
  isColDropdownOpen.value = false
  isMobileTechFilterOpen.value = false
  activeInlineDropId.value = null
}

const toggleInlineDrop = (id) => {
  activeInlineDropId.value = activeInlineDropId.value === id ? null : id
}

const copyValue = (val) => {
  if (!val || val === '-' || !String(val).trim()) return
  navigator.clipboard.writeText(String(val)).then(() => {
    toast.value = { show: true, msg: 'Skopiowano do schowka!' }
    setTimeout(() => { toast.value.show = false }, 2000)
  })
}

const openDiagnose = (idOrTicket) => {
  if (!idOrTicket) return
  if (typeof idOrTicket === 'object' && (idOrTicket.__isGtItem || idOrTicket.gt_id)) {
    const grpObj = idOrTicket.__gtGroup ||
      (gtStore.groups || []).find(g => g.id === (idOrTicket.__gtId || idOrTicket.gt_id)) ||
      { id: idOrTicket.gt_id, gt_number: idOrTicket.gt_number, title: idOrTicket.title, description: idOrTicket.description }
    openDiagnoseForGtItem({ group: grpObj, item: idOrTicket.__rawItem || idOrTicket })
    return
  }
  const strId = typeof idOrTicket === 'object'
    ? String(idOrTicket.id || idOrTicket.ticket_code || idOrTicket.ticket_number || '')
    : String(idOrTicket)
  if (strId.startsWith('GTI_')) {
    for (const grp of (gtStore.groups || [])) {
      const hit = (grp.items || []).find(i => String(i.id) === strId)
      if (hit) {
        openDiagnoseForGtItem({ group: grp, item: hit })
        return
      }
    }
  }
  selectedTicketIdForDiagnose.value = strId
  showDiagnoseModal.value = true
}

const saveDiagnose = (updatedTicket) => {
  if (updatedTicket?.gt_id || String(updatedTicket?.id || '').startsWith('GTI_')) {
    gtStore.updateSingleMaluch(updatedTicket.gt_id, updatedTicket.id, updatedTicket)
    showDiagnoseModal.value = false
    toast.value = { show: true, msg: 'Zapisano diagnozę stacji w akcji GT i zaktualizowano magazyn!' }
    setTimeout(() => { toast.value.show = false }, 3000)
    return
  }
  store.saveTicketToBase(updatedTicket)
  const cleanTicket = { ...updatedTicket }
  delete cleanTicket.parts_operations
  delete cleanTicket.parts_array
  delete cleanTicket.from_diagnose

  const idx = store.tickets.findIndex(x =>
    String(x.id).toLowerCase() === String(cleanTicket.id).toLowerCase() ||
    (cleanTicket.ticket_code && String(x.ticket_code || '').toLowerCase() === String(cleanTicket.ticket_code).toLowerCase()) ||
    (cleanTicket.ticket_number && String(x.ticket_number || '').toLowerCase() === String(cleanTicket.ticket_number).toLowerCase())
  )
  if (idx > -1) {
    store.tickets.splice(idx, 1, { ...store.tickets[idx], ...cleanTicket })
    store.persistModuleCache?.(store.activeModule, store.tickets)
  }

  showDiagnoseModal.value = false
  toast.value = { show: true, msg: 'Zapisano diagnozę i zaktualizowano magazyn!' }
  setTimeout(() => { toast.value.show = false }, 3000)
}

const ensureBillingEntryForTicket = (rawPayload) => {
  if (!Object.keys(billingsStore.pricelists || {}).length && billingsStore.fetchBillingsData) {
    billingsStore.fetchBillingsData(true)
  }

  let passedCode = ''
  let rowModuleHint = ''
  let t = null

  if (typeof rawPayload === 'object' && rawPayload !== null) {
    passedCode = String(rawPayload.__displayCode || '').replace(/^#/, '').trim()
    rowModuleHint = String(rawPayload.__rowModule || '').trim()
    const lookupKeys = [passedCode, rawPayload.id, rawPayload.ticket_code, rawPayload.ticket_number, rawPayload.ekoen_code]
      .filter(Boolean)
      .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

    t = (store.tickets || []).find(x =>
      [x.id, x.ticket_code, x.ticket_number, x.ekoen_code]
        .filter(Boolean)
        .some(xk => lookupKeys.includes(String(xk).replace(/^#/, '').trim().toLowerCase()))
    ) || rawPayload
  } else {
    const reqStr = String(rawPayload || '').replace(/^#/, '').trim()
    const reqLow = reqStr.toLowerCase()
    t = (store.tickets || []).find(x =>
      [x.id, x.ticket_code, x.ticket_number, x.ekoen_code]
        .filter(Boolean)
        .some(xk => String(xk).replace(/^#/, '').trim().toLowerCase() === reqLow)
    ) || null
    passedCode = reqStr
  }

  const cleanCode = String(
    passedCode || (t ? getTicketCodeLabel(t, 0) : '')
  ).replace(/^#/, '').trim()

  const candidateKeys = [cleanCode, t?.id, t?.ticket_code, t?.ticket_number, t?.ekoen_code]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  let billingItem = (billingsStore.billings || []).find(b => {
    let sd = b?.saved_data
    if (typeof sd === 'string') { try { sd = JSON.parse(sd) } catch (_) { sd = null } }
    return [b?.id, b?.ticket_id, b?.ticket_code, sd?.ticket_id, sd?.eko_id]
      .filter(Boolean)
      .some(bk => candidateKeys.includes(String(bk).replace(/^#/, '').trim().toLowerCase()))
  })

  if (billingItem) {
    if (typeof billingItem.saved_data === 'string') {
      try { billingItem.saved_data = JSON.parse(billingItem.saved_data) } catch (_) { billingItem.saved_data = {} }
    }
    billingItem.saved_data = billingItem.saved_data || {}
    if (t?.raw_diagnoza) billingItem.saved_data.raw_diagnoza = t.raw_diagnoza
    if (t?.notes) billingItem.saved_data.notes = t.notes
    if (t?.parts_str && !billingItem.saved_data.parts_str) billingItem.saved_data.parts_str = t.parts_str
    if (t?.report_url && !billingItem.report_url) billingItem.report_url = t.report_url

    return {
      targetBillingId: billingItem.id || billingItem.ticket_id,
      cleanCode: billingItem.ticket_id || cleanCode
    }
  }

  const isEko =
    /^(EKO-|EE_|OES\/|GT-|BEZ-QP-|(?:QP|ST)-\d+-\d{3})/i.test(cleanCode) ||
    rowModuleHint === 'ekoen' ||
    (store.activeModule === 'ekoen' && !t?.axon_ticket_id)

  const shortQp = formatShortQp(t?.qp_id || t?.station_id)
  const stubId = cleanCode || String(t?.id || '')
  const safeTicketStatus = (!t?.ticket_status || String(t.ticket_status).toLowerCase() === 'nowe')
    ? 'Do rozliczenia'
    : t.ticket_status

  const parsedSavedData = t?.saved_data
    ? (typeof t.saved_data === 'string'
        ? (() => { try { return JSON.parse(t.saved_data) } catch (_) { return {} } })()
        : { ...t.saved_data })
    : {
        eko_id: isEko ? cleanCode : (t?.linked_ekoen_id || ''),
        settlement_mode: isEko ? 'EKOEN' : 'EEP',
        raw_diagnoza: t?.raw_diagnoza || '',
        notes: t?.notes || '',
        parts_str: t?.parts_str || '',
        report_url: t?.report_url || ''
      }

  billingItem = {
    id: stubId,
    ticket_id: cleanCode || stubId,
    raw_id: t?.id || stubId,
    client: getTicketClientDisplay(t) || (isEko ? 'EKOEN' : ''),
    qp: shortQp !== '-' ? shortQp : (t?.qp_id || t?.station_id || 'QP-'),
    technician: getTechName(t?.technician_id) || t?.technician_id || '',
    technician_id: t?.technician_id || '',
    country: t?.country || 'Polska',
    created_date: t?.created_at || '',
    closed_date: t?.date_closed || t?.updated_at || t?.created_at || new Date().toISOString().slice(0, 10),
    billing_state: 'UNSETTLED',
    status: 'Do rozliczenia',
    ticket_status: safeTicketStatus,
    settlement_mode: isEko ? 'EKOEN' : 'EEP',
    total_eur: '0.00',
    report_url: t?.report_url || '',
    raw_diagnoza: t?.raw_diagnoza || '',
    notes: t?.notes || '',
    saved_data: parsedSavedData
  }

  billingsStore.billings.unshift(billingItem)
  return {
    targetBillingId: billingItem.id,
    cleanCode: billingItem.ticket_id
  }
}

const openSettlementFromDiagnose = (payload) => {
  showDiagnoseModal.value = false
  const { targetBillingId } = ensureBillingEntryForTicket(payload)
  if (!targetBillingId) return
  selectedTicketIdForSettlement.value = targetBillingId
  setTimeout(() => { showSettlementModal.value = true }, 60)
}

const handleJumpToBilling = ({ ticket, displayCode, module }) => {
  const { targetBillingId, cleanCode } = ensureBillingEntryForTicket({
    ...(ticket || {}),
    __displayCode: displayCode,
    __rowModule: module
  })
  const refCode = cleanCode || targetBillingId
  if (!refCode) return

  const jumpPayload = {
    ticketCode: refCode,
    billingId: targetBillingId,
    ts: Date.now()
  }
  try {
    localStorage.setItem('EKOEN_BILLINGS_JUMP', JSON.stringify(jumpPayload))
  } catch (_) {}

  window.dispatchEvent(new CustomEvent('ekoen:jump-billing', { detail: jumpPayload }))
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'billings' }))
  emit('switch-view', 'billings')
}

const saveSettlement = (payload) => {
  showSettlementModal.value = false
  if (!payload) return

  // 1. Natychmiastowa aktualizacja w billingsStore (0 ms) + zapis FIFO w sys_billings
  billingsStore.saveSettlementToCloud(
    payload,
    () => {},
    (err) => {
      toast.value = { show: true, msg: `Cofnięto zapis bilingu: ${err?.message || err}` }
      setTimeout(() => { toast.value.show = false }, 3500)
    }
  )

  // 2. Synchronizacja ze zgłoszeniem w store.tickets
  const matchNeedles = [payload.raw_id, payload.ticket_id, payload.eko_id]
    .filter(Boolean)
    .map(v => String(v).replace(/^#/, '').trim().toLowerCase())

  const tIdx = store.tickets.findIndex(t =>
    [t.id, t.ticket_code, t.ticket_number, t.ekoen_code]
      .filter(Boolean)
      .some(k => matchNeedles.includes(String(k).replace(/^#/, '').trim().toLowerCase()))
  )

  if (tIdx > -1) {
    const target = store.tickets[tIdx]

    if (payload.is_deleted) {
      target.saved_data = null
      target.settlement_status = ''
      if (String(target.ticket_status || '').toLowerCase().includes('rozlicz')) {
        target.ticket_status = 'Wykonano'
      }
      store.saveTicketToBase(JSON.parse(JSON.stringify(target)))
      toast.value = { show: true, msg: 'Wyczyszczono rozliczenie — zlecenie wróciło do puli.' }
      setTimeout(() => { toast.value.show = false }, 2800)
      return
    }

    target.saved_data = JSON.parse(JSON.stringify(payload))
    const isPrelim =
      payload.billing_state === 'PRE_SETTLED' ||
      String(payload.status_rozliczenia || payload.ticket_status || '').toLowerCase().includes('wstępn')

    const mode = String(payload.settlement_mode || '').toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
    const amt = mode === 'EKOEN'
      ? (parseFloat(payload.total_pln) || parseFloat(payload.internal_cost_pln) || 0)
      : (parseFloat(payload.total_eur) || 0)
    const amtTxt = amt > 0 ? (mode === 'EKOEN' ? `${amt.toFixed(0)} zł` : `${amt.toFixed(0)} €`) : ''

    target.settlement_status = isPrelim
      ? (amtTxt ? `Wstępnie (${amtTxt})` : 'Wstępnie rozliczone')
      : (amtTxt ? `Rozlicz. (${amtTxt})` : 'Rozliczone')

    const autoInfo = getAutoTicketStatusInfo(target)
    if (autoInfo.effectiveStatus === 'Rozliczone') {
      target.ticket_status = 'Rozliczone'
      store.saveTicketToBase(JSON.parse(JSON.stringify(target)))
      toast.value = { show: true, msg: 'Komplet dokumentów — zlecenie Rozliczone!' }
    } else {
      if (!target.ticket_status || String(target.ticket_status).toLowerCase() === 'nowe') {
        target.ticket_status = 'Wstępnie rozliczone'
      }
      store.persistModuleCache?.(store.activeModule, store.tickets)
      toast.value = {
        show: true,
        msg: isPrelim
          ? 'Zapisano wstępne rozliczenie w sys_billings!'
          : `Zapisano rozliczenie (${autoInfo.reasons[0] || 'zaktualizowano biling'})`
      }
    }
    setTimeout(() => { toast.value.show = false }, 3000)
  } else {
    toast.value = { show: true, msg: payload.is_deleted ? 'Wyczyszczono rozliczenie!' : 'Zapisano rozliczenie w sys_billings!' }
    setTimeout(() => { toast.value.show = false }, 2800)
  }
}

const switchModule = (mod) => {
  if (mod === 'zgloszenia' && !canSeeSubmissionsTab.value) return
  store.activeJumpBanner = null
  store.activeModule = mod
  if (mod === 'zgloszenia') {
    store.activeTabs = ['SUB_PENDING']
  } else if (!store.hasElevatedOfficeRole() && mod !== 'historia') {
    store.activeTabs = ['MY_TICKETS']
  } else {
    store.activeTabs = ['ALL']
  }
  currentDetailId.value = null
  currentPage.value = 1
  persistTicketsUiConfig()
  if (mod === 'gt') {
    gtStore.fetchGroupTickets(true)
  } else {
    store.fetchTicketsData()
    fetchReportsIndex()
  }
}

const handleJumpToApprovedOrder = (newOrderCode) => {
  if (!newOrderCode) return
  store.requestTicketJump({
    ticketCode: newOrderCode,
    targetModule: 'ekoen',
    fromView: 'zgloszenia'
  })
}

const sortBy = (colId) => {
  if (currentSort.value.col === colId) currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  else { currentSort.value.col = colId; currentSort.value.dir = 'asc' }
  persistTicketsUiConfig()
}

const handleScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target
  if (scrollTop + clientHeight >= scrollHeight - 200) {
    const useV1Pool = isMobileScreen.value || !settingsStore.ticketsViewMode || settingsStore.ticketsViewMode === 'v1'
    const totalLen = useV1Pool ? filteredTickets.value.length : v23FilteredTickets.value.length
    if (totalLen > currentPage.value * itemsPerPage) currentPage.value++
  }
}

const toggleSelectAll = () => {
  if (!canDeleteRecords.value) return
  if (selectedIds.value.length === filteredTickets.value.length) selectedIds.value = []
  else selectedIds.value = filteredTickets.value.map(t => t.id)
}

const toggleSelectOne = (id) => {
  if (!canDeleteRecords.value) return
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter(x => x !== id)
  else selectedIds.value.push(id)
}

const changeStatus = (ticket, newStatus) => {
  activeInlineDropId.value = null
  if (ticket?.__isGtItem || ticket?.gt_id) {
    const cleanGtStat = newStatus || 'Oczekuje na realizację'
    gtStore.updateSingleMaluch(ticket.__gtId || ticket.gt_id, ticket.id, { ticket_status: cleanGtStat })
    toast.value = { show: true, msg: `Status (${ticket.item_code || ticket.qp_id}): ${cleanGtStat}` }
    setTimeout(() => { toast.value.show = false }, 2400)
    return
  }
  const cleanNext = newStatus || 'Nowe'

  const lookupKey = ticket?.id || ticket?.ticket_code || ticket?.ticket_number || ticket?.ekoen_code || ''
  const idx = store.findTicketIndexByKey(store.tickets, lookupKey)
  if (idx > -1) {
    store.tickets[idx].ticket_status = cleanNext
    store.tickets[idx].work_status = cleanNext
  } else if (ticket) {
    ticket.ticket_status = cleanNext
  }

  const targetRef = idx > -1 ? store.tickets[idx] : ticket
  const autoAfter = getAutoTicketStatusInfo(targetRef)
  const statusToPersist = autoAfter.effectiveStatus === 'Rozliczone' ? 'Rozliczone' : cleanNext

  if (statusToPersist === 'Rozliczone') {
    targetRef.ticket_status = 'Rozliczone'
  }

  const safePlainTicket = JSON.parse(JSON.stringify(targetRef))
  safePlainTicket.ticket_status = statusToPersist
  store.saveTicketToBase(safePlainTicket)
  store.persistModuleCache?.(store.activeModule, store.tickets)

  const msg = autoAfter.effectiveStatus === 'Rozliczone'
    ? 'Wykonano + komplet raportów i rozliczeń → Rozliczone!'
    : `Status roboczy: ${cleanNext}`
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, 2600)
}

const changeTechnician = (ticket, newTechName) => {
  if (ticket?.__isGtItem || ticket?.gt_id) {
    gtStore.updateSingleMaluch(ticket.__gtId || ticket.gt_id, ticket.id, { technician_id: newTechName })
    toast.value = { show: true, msg: newTechName ? `Przypisano (${ticket.item_code || ticket.qp_id}): ${newTechName}` : 'Wyczyszczono technika stacji' }
    setTimeout(() => { toast.value.show = false }, 2400)
    return
  }
  ticket.technician_id = newTechName
  store.updateTicketTechnician({
    ticketId: ticket.id || ticket.ticket_code || ticket.ticket_number,
    technician_id: newTechName,
    module: store.activeModule
  })
  toast.value = { show: true, msg: newTechName ? `Przypisano: ${newTechName}` : 'Wyczyszczono technika' }
  setTimeout(() => { toast.value.show = false }, 2500)
}

const handleUpdateAxonTransfer = (payload) => {
  let msg = 'Zaktualizowano powiązanie Axon'
  if (payload.axon_ticket_id) msg = `Powiązano z Axon #${payload.axon_ticket_id}!`
  else if (payload.forwarded_to_axon === 'TAK') msg = 'Oznaczono do przekazania — wpisz ID po otrzymaniu zlecenia'
  else msg = 'Anulowano przekazanie do Axon'
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, 2500)
}

const massDelete = () => {
  if (!canDeleteRecords.value) return
  confirmModal.value = {
    show: true, message: `Czy na pewno chcesz usunąć ${selectedIds.value.length} zgłoszeń?`,
    onConfirm: () => {
      if (!canDeleteRecords.value) return
      selectedIds.value.forEach(id => store.deleteTicketFromBase(id))
      selectedIds.value = []
    }
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const editingSingleTicket = ref(null)
const gtPanelRef = ref(null)
const showGtEditModal = ref(false)
const editingGtGroup = ref(null)
const showGtBulkModal = ref(false)
const bulkGtContext = ref({ group: null, selectedIds: [], clearSelection: null })

const gtStationsPool = computed(() =>
  gtStore.stations?.length ? gtStore.stations : (stationsStore.stations?.length ? stationsStore.stations : (store.stations || []))
)
const gtClientsPool = computed(() =>
  gtStore.clients?.length ? gtStore.clients : (stationsStore.clients || [])
)
const gtAvailableTechNames = computed(() => {
  const s = new Set()
  const { isTechAllowed } = activeTechLookup.value
  ;[...(gtStore.techs || []), ...(availableTechList.value || [])].forEach((t) => {
    if (!isTechAllowed(t)) return
    const nm = formatAccountName(t?.name || t)
    if (nm && isTechAllowed(nm)) s.add(nm)
  })
  return Array.from(s).sort((a, b) => a.localeCompare(b, 'pl'))
})

const openAddTicketModal = () => {
  editingSingleTicket.value = null
  prefilledQp.value = ''
  showAddTicketModal.value = true
}

const openEditSingleTicketModal = (ticket) => {
  if (!canAdminEditTickets.value || !ticket) return
  editingSingleTicket.value = { ...ticket }
  prefilledQp.value = ''
  showAddTicketModal.value = true
}

const closeTicketsFormModal = () => {
  showAddTicketModal.value = false
  editingSingleTicket.value = null
}

const onMassTicketCreated = (meta) => {
  closeTicketsFormModal()
  if (meta?.id) {
    setTimeout(() => {
      expandV23GtById(meta.id)
      ticketsListRef.value?.expandGtById?.(meta.id)
      gtPanelRef.value?.expandById?.(meta.id)
    }, 60)
  }
  toast.value = { show: true, msg: `Utworzono akcję grupową ${meta?.gtNumber || 'GT'} (${meta?.count || 0} stacji)!` }
  setTimeout(() => { toast.value.show = false }, 3200)
}

const openEditGtModal = (grp) => {
  if (!canAdminEditTickets.value || !grp) return
  if (!stationsStore.stations?.length) stationsStore.fetchStationsData?.(true)
  editingGtGroup.value = gtStore.groups.find(g => g.id === grp.id) || grp
  showGtEditModal.value = true
}

const onGtEditModalSaved = (meta) => {
  toast.value = { show: true, msg: `Zapisano zmiany w akcji ${meta?.gtNumber || 'GT'}!` }
  setTimeout(() => { toast.value.show = false }, 2600)
}

const openBulkGtModal = (ctx) => {
  if (!canAdminEditTickets.value || !ctx?.group) return
  const canonicalGroup = gtStore.groups.find(g => g.id === ctx.group.id) || ctx.group
  bulkGtContext.value = {
    ...ctx,
    group: canonicalGroup
  }
  showGtBulkModal.value = true
}

const onGtBulkSaved = (count) => {
  bulkGtContext.value.clearSelection?.()
  toast.value = { show: true, msg: `Zaktualizowano masowo stacji: ${count}!` }
  setTimeout(() => { toast.value.show = false }, 2600)
}

const confirmDetachGtItem = ({ group, item }) => {
  if (!canAdminEditTickets.value || !group || !item) return
  confirmModal.value = {
    show: true,
    message: `Odpiąć stację ${item.station_qp} (${item.item_code}) z akcji ${group.gt_number} i utworzyć dla niej samodzielne zlecenie w Ekoen?`,
    onConfirm: async () => {
      if (String(currentDetailId.value) === String(item.id)) currentDetailId.value = null
      const res = await gtStore.detachMaluchToSingleTicket(group.id, item.id)
      if (res?.success) {
        toast.value = { show: true, msg: `Odpięto ${item.station_qp} → utworzono zlecenie ${res.newTicketNumber || ''}!` }
        setTimeout(() => { toast.value.show = false }, 3200)
      }
    }
  }
}

const confirmRemoveGtItem = ({ group, item }) => {
  if (!canAdminEditTickets.value || !group || !item) return
  confirmModal.value = {
    show: true,
    message: `Usunąć stację ${item.station_qp} (${item.item_code}) z akcji ${group.gt_number}?`,
    onConfirm: async () => {
      if (String(currentDetailId.value) === String(item.id)) currentDetailId.value = null
      await gtStore.removeSingleMaluch(group.id, item.id)
      toast.value = { show: true, msg: `Usunięto stację ${item.station_qp} z akcji ${group.gt_number}.` }
      setTimeout(() => { toast.value.show = false }, 2600)
    }
  }
}

const saveNewTicket = (ticketPayload) => {
  const payload = { ...(ticketPayload || {}) }
  const actionMode = String(payload.__actionMode || (editingSingleTicket.value ? 'EDIT' : 'CREATE')).toUpperCase()
  const sourceType = String(payload.__sourceType || 'EKOEN').toUpperCase()
  const dispCode = payload.__displayCode || payload.ekoen_code || payload.ticket_code || payload.ticket_number || ''

  // Stacja z Akcji Grupowej (GT) zaktualizowana / ożywiona bezpośrednio w gtStore
  if (payload.__handledGt) {
    closeTicketsFormModal()
    if (actionMode === 'REOPEN' && store.activeModule === 'historia') {
      switchModule('ekoen')
    }
    toast.value = {
      show: true,
      msg: actionMode === 'REOPEN'
        ? `Ożywiono stację #${dispCode} w akcji grupowej!`
        : `Zapisano zmiany w pozycji #${dispCode}!`
    }
    setTimeout(() => { toast.value.show = false }, 3200)
    return
  }

  if (!String(payload.id || '').trim()) {
    payload.id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `eko_${Date.now()}_${Math.floor(Math.random() * 1000)}`
  }

  const isNewSubmission = isTicketInVerification(payload)

  if (sourceType !== 'AXON' && actionMode === 'CREATE') {
    const curNum = String(payload.ticket_number || payload.ekoen_code || '').trim()
    if (isNewSubmission) {
      if (!isSubmissionCode(curNum)) {
        const zglCode = store.computeNextSubmissionNumber()
        payload.ticket_number = zglCode
        payload.ekoen_code = zglCode
      }
    } else if (!parseStationTicketCode(curNum)) {
      const generatedCode = buildNextStationCode(payload.qp_id || payload.station_id)
      payload.ticket_number = generatedCode
      payload.ekoen_code = generatedCode
    }
  }

  const finalCode = dispCode || payload.ekoen_code || payload.ticket_code || payload.ticket_number || payload.id
  store.saveTicketToBase(payload)
  closeTicketsFormModal()

  if (isNewSubmission && canSeeSubmissionsTab.value && store.activeModule !== 'zgloszenia') {
    switchModule('zgloszenia')
  } else {
    const targetActiveMod = sourceType === 'AXON' ? 'axon' : 'ekoen'
    if (actionMode === 'REOPEN' && store.activeModule !== targetActiveMod) {
      switchModule(targetActiveMod)
    }
  }

  toast.value = {
    show: true,
    msg: isNewSubmission
      ? `Przekazano zgłoszenie #${finalCode} do weryfikacji!`
      : (actionMode === 'REOPEN'
        ? `Ponownie otwarto zlecenie #${finalCode}!`
        : (actionMode === 'EDIT'
          ? `Zapisano zmiany w zleceniu #${finalCode}!`
          : `Utworzono zlecenie #${finalCode}!`))
  }
  setTimeout(() => { toast.value.show = false }, 3200)
}

const mapGtMaluchToTicketObj = ({ group, item }) => ({
  id: item.id,
  gt_id: group.id,
  gt_number: group.gt_number,
  item_code: item.item_code,
  ticket_number: item.item_code,
  ekoen_code: item.item_code,
  ticket_code: item.item_code,
  qp_id: item.station_qp,
  station_id: item.station_qp,
  client: item.client_name || group.client_name || 'EKOEN',
  city: item.city || '',
  street: item.street || '',
  address: item.street || '',
  product: item.model || '',
  technician_id: item.technician_id || '',
  ticket_status: item.ticket_status || 'Oczekuje na realizację',
  status: 'OTWARTE',
  title: `[${group.gt_number}] ${group.title}`,
  subject: `[${group.gt_number}] ${group.title}`,
  description: group.description || '',
  raw_diagnoza: item.raw_diagnoza || '',
  notes: item.notes || '',
  parts_str: item.parts_str || '',
  report_url: item.report_url || '',
  attachments_url: item.attachments_url || ''
})

const openDiagnoseForGtItem = (ctx) => {
  const mapped = mapGtMaluchToTicketObj(ctx)
  const exIdx = store.tickets.findIndex(x => String(x.id) === String(mapped.id))
  if (exIdx > -1) store.tickets.splice(exIdx, 1, mapped)
  else store.tickets.unshift(mapped)
  selectedTicketIdForDiagnose.value = mapped.id
  showDiagnoseModal.value = true
}

const openReportForGtItem = (ctx) => {
  const mapped = mapGtMaluchToTicketObj(ctx)
  standaloneReportTicket.value = mapped
  standaloneReportModule.value = 'ekoen'
  standaloneReportCode.value = ctx.item.item_code
  showStandaloneReportModal.value = true
}

const openScheduleForGtItem = (ctx) => {
  openScheduleModalForTicket(mapGtMaluchToTicketObj(ctx))
}

const openAttachmentsForGtItem = (ctx) => {
  openAttachmentsList(mapGtMaluchToTicketObj(ctx))
}

const confirmDeleteGtAction = (grp) => {
  confirmModal.value = {
    show: true,
    message: `Usunąć całą akcję ${grp.gt_number} (${(grp.items || []).length} stacji)? Rekord wraz ze stacjami trafi do Kosza w Ustawieniach.`,
    onConfirm: async () => {
      await gtStore.deleteGroupAction(grp.id)
      toast.value = { show: true, msg: `Przeniesiono akcję ${grp.gt_number} do Kosza.` }
      setTimeout(() => { toast.value.show = false }, 2600)
    }
  }
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: '', color: '#58b347', iconPreviewBase64: '', selectedIconName: '' }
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
    show: true, message: 'Usunąć ten filtr (zakładkę)?',
    onConfirm: () => {
      if (store.activeModule === 'gt') {
        gtStore.kpiTabs = gtStore.kpiTabs.filter(t => t.id !== id)
        gtStore.activeTabs = (gtStore.activeTabs || []).filter(tid => tid !== id)
        if (!gtStore.activeTabs.length) gtStore.activeTabs = ['ALL']
        gtStore.saveTabsConfiguration()
        return
      }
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
  if (store.activeModule === 'gt') {
    if (editingTabId.value) {
      const tab = gtStore.kpiTabs.find(t => t.id === editingTabId.value)
      if (tab) { tab.name = form.name; tab.color = form.color; tab.icon = form.iconPreviewBase64; tab.customQueries = JSON.parse(JSON.stringify(validQ)) }
    } else {
      gtStore.kpiTabs.push({ id: 'GT_TAB_' + Date.now(), name: form.name, filter: 'CUSTOM', color: form.color, icon: form.iconPreviewBase64, customQueries: JSON.parse(JSON.stringify(validQ)) })
      gtStore.activeTabs = [gtStore.kpiTabs[gtStore.kpiTabs.length - 1].id]
    }
    gtStore.saveTabsConfiguration()
    showTabModal.value = false
    return
  }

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
  if (store.activeModule === 'gt') {
    const tabs = [...gtStore.kpiTabs]
    const sIdx = tabs.findIndex(t => t.id === sourceId)
    const tIdx = tabs.findIndex(t => t.id === targetId)
    if (sIdx !== -1 && tIdx !== -1) {
      const [moved] = tabs.splice(sIdx, 1)
      tabs.splice(tIdx, 0, moved)
      gtStore.kpiTabs = tabs
      gtStore.saveTabsConfiguration()
    }
    return
  }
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

const saveUserConfig = () => {
  store.saveTabsConfiguration()
  persistTicketsUiConfig()
}

// --- HYBRYDA OFERTY W ZGŁOSZENIACH (MODAL EDYCJI NA MIEJSCU + SKOK ↗ DO OFERT) ---
const showInlineOfferCreator = ref(false)
const inlineOfferCreatorObj = ref(null)
const inlineOfferPrefillTicket = ref(null)

const buildPrefillFromTicketRow = (t, displayCode = '', moduleHint = '') => {
  const shortQp = formatShortQp(t?.qp_id || t?.station_id)
  const code = String(displayCode || getTicketCodeLabel(t, 0)).replace(/^#/, '').trim()
  const loc = [t?.city, t?.address || t?.street].filter(Boolean).join(', ')
  const mod = moduleHint || (store.activeModule === 'ekoen' ? 'ekoen' : 'axon')
  return {
    client_name: getTicketClientDisplay(t) || (mod === 'ekoen' ? 'EKOEN' : ''),
    client_contact: [getTicketContactPersonDisplay(t), t?.contact_email, t?.contact_phone].filter(Boolean).join(' | '),
    station_qp: shortQp !== '-' ? shortQp : (t?.qp_id || t?.station_id || ''),
    station_location: loc,
    ticket_ids: code,
    ticket_module: mod,
    eep_order: mod === 'axon' ? code : (t?.axon_ticket_id || ''),
    project_name: t?.title || t?.subject || '',
    description: [t?.description, t?.raw_diagnoza ? `Diagnoza: ${t.raw_diagnoza}` : ''].filter(Boolean).join('\n\n')
  }
}

const findMatchingOfferInStore = (offerHint, ticket, displayCode) => {
  const pool = offersStore.offers || []
  if (offerHint?.id) {
    const byId = pool.find(o => String(o.id) === String(offerHint.id))
    if (byId) return byId
  }
  const numNeedle = String(offerHint?.offer_number || ticket?.offer_number || '').trim().toLowerCase()
  if (numNeedle && numNeedle !== '-') {
    const byNum = pool.find(o => String(o.offer_number || '').trim().toLowerCase() === numNeedle)
    if (byNum) return byNum
  }
  const codeNeedles = [displayCode, ticket?.ekoen_code, ticket?.ticket_code, ticket?.ticket_number, ticket?.id]
    .filter(Boolean)
    .map(k => String(k).replace(/^#/, '').trim().toLowerCase())

  return pool.find(o => {
    if (o.status_offer === 'ANULOWANE') return false
    const toks = String(o.ticket_ids || '').split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim().toLowerCase())
    return codeNeedles.some(n => toks.includes(n))
  }) || null
}

const openOfferEditorFromTicket = async (payload = {}) => {
  if (!offersStore.offers?.length && offersStore.fetchOffersData) {
    await offersStore.fetchOffersData(true)
  }

  const t = payload.ticket || null
  const dispCode = String(payload.displayCode || (t ? getTicketCodeLabel(t, 0) : '')).replace(/^#/, '').trim()
  const mod = payload.module || (store.activeModule === 'ekoen' ? 'ekoen' : 'axon')
  const matchedOffer = findMatchingOfferInStore(payload.offer, t, dispCode)

  if (matchedOffer) {
    if (!authStore.offerPermissions?.canEdit) {
      if (matchedOffer.pdf_url) {
        window.open(matchedOffer.pdf_url, '_blank')
      } else if (authStore.offerPermissions?.canViewPanel) {
        handleJumpToOfferFromTicket({ offer: matchedOffer, ticket: t, displayCode: dispCode, module: mod })
      }
      return
    }

    if (Array.isArray(matchedOffer.versions) && matchedOffer.versions.length > 0 && offersStore.getOfferVersionChain) {
      const chain = offersStore.getOfferVersionChain(matchedOffer)
      const activeNode = chain[0]
      offersStore.activeVersionInspection = {
        parentOfferId: matchedOffer.id,
        parentOffer: matchedOffer,
        selectedVersionId: activeNode?.version_id || '',
        isHistorical: false,
        versionNo: activeNode?.version_no || 1,
        previousVersionNo: activeNode?.previousVersionNo || null,
        savedAt: activeNode?.saved_at || '',
        author: activeNode?.author || '',
        pdfUrl: activeNode?.pdf_url || '',
        diff: activeNode?.diff || null,
        chain
      }
    } else {
      offersStore.activeVersionInspection = null
    }

    inlineOfferCreatorObj.value = matchedOffer
    inlineOfferPrefillTicket.value = null
    showInlineOfferCreator.value = true
    return
  }

  const prefill = payload.prefillTicket || buildPrefillFromTicketRow(t, dispCode, mod)
  if (authStore.offerPermissions?.canGeneratePdf) {
    offersStore.activeVersionInspection = null
    inlineOfferCreatorObj.value = null
    inlineOfferPrefillTicket.value = prefill
    showInlineOfferCreator.value = true
  } else if (authStore.offerPermissions?.canViewPanel) {
    offersStore.openNewOfferFromTicket(prefill)
    window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'offers' }))
    emit('switch-view', 'offers')
  }
}

const closeInlineOfferCreator = () => {
  showInlineOfferCreator.value = false
  offersStore.activeVersionInspection = null
}

const onInlineOfferCreatorSaved = () => {
  offersStore.activeVersionInspection = null
  showInlineOfferCreator.value = false
  toast.value = { show: true, msg: 'Zapisano wycenę i zaktualizowano powiązaną ofertę!' }
  setTimeout(() => { toast.value.show = false }, 2800)
}

const promptDeleteInlineOfferVersion = ({ offer, version }) => {
  if (!offer || !version) return
  confirmModal.value = {
    show: true,
    message: `Usunąć zapisaną wersję historyczną v${version.version_no} tej oferty?`,
    onConfirm: async () => {
      const res = await offersStore.deleteOfferVersion(offer.id, version.version_id)
      if (res?.success) {
        const fresh = (offersStore.offers || []).find(x => x.id === offer.id)
        if (fresh) openOfferEditorFromTicket({ offer: fresh })
        toast.value = { show: true, msg: `Usunięto wersję v${version.version_no}!` }
        setTimeout(() => { toast.value.show = false }, 2500)
      }
    }
  }
}

const handleJumpToOfferFromTicket = async (payload = {}) => {
  if (!authStore.offerPermissions?.canViewPanel) {
    const fallbackUrl = payload.offer?.pdf_url
    if (fallbackUrl) window.open(fallbackUrl, '_blank')
    return
  }

  if (!offersStore.offers?.length && offersStore.fetchOffersData) {
    await offersStore.fetchOffersData(true)
  }

  const t = payload.ticket || null
  const dispCode = String(payload.displayCode || (t ? getTicketCodeLabel(t, 0) : '')).replace(/^#/, '').trim()
  const mod = payload.module || (store.activeModule === 'ekoen' ? 'ekoen' : 'axon')
  const matchedOffer = findMatchingOfferInStore(payload.offer, t, dispCode)

  const jumpMeta = {
    offerId: matchedOffer?.id || payload.offer?.id || '',
    offerNumber: (matchedOffer?.offer_number && matchedOffer.offer_number !== '-')
      ? matchedOffer.offer_number
      : (payload.offer?.offer_number || ''),
    returnTicketCode: dispCode,
    returnModule: mod,
    openEditor: false,
    ts: Date.now()
  }

  try { localStorage.setItem('EKOEN_OFFERS_JUMP', JSON.stringify(jumpMeta)) } catch (_) {}
  offersStore.pendingOpenOfferId = jumpMeta.offerId || jumpMeta.offerNumber || dispCode
  window.dispatchEvent(new CustomEvent('ekoen:jump-offer', { detail: jumpMeta }))
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'offers' }))
  emit('switch-view', 'offers')
}

const clearTicketJumpFilter = () => {
  store.clearJumpBanner()
  currentPage.value = 1
}

const returnToOfferFromTicketJump = () => {
  const banner = store.activeJumpBanner
  if (!banner) return
  const jumpMeta = {
    offerId: banner.returnOfferId || '',
    offerNumber: banner.returnOfferLabel && !banner.returnOfferLabel.startsWith('Szkic') ? banner.returnOfferLabel : '',
    returnTicketCode: '',
    openEditor: false,
    ts: Date.now()
  }
  store.clearJumpBanner()
  try { localStorage.setItem('EKOEN_OFFERS_JUMP', JSON.stringify(jumpMeta)) } catch (_) {}
  offersStore.pendingOpenOfferId = jumpMeta.offerId || jumpMeta.offerNumber
  window.dispatchEvent(new CustomEvent('ekoen:jump-offer', { detail: jumpMeta }))
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'offers' }))
  emit('switch-view', 'offers')
}

const returnToScheduleFromTicketJump = () => {
  const banner = store.activeJumpBanner
  if (!banner) return
  const retMeta = {
    date: banner.returnScheduleDate || '',
    view: banner.returnScheduleView || '',
    ts: Date.now()
  }
  store.clearJumpBanner()
  try { localStorage.setItem('EKOEN_SCHEDULE_RETURN', JSON.stringify(retMeta)) } catch (_) {}
  window.dispatchEvent(new CustomEvent('ekoen:jump-schedule', { detail: retMeta }))
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'schedule' }))
  emit('switch-view', 'schedule')
}

watch(
  () => JSON.stringify(store.searchQueriesMain),
  () => {
    if (store.activeJumpBanner) {
      const curTxt = String(store.searchQueriesMain?.[0]?.text || '').trim()
      if (curTxt !== store.activeJumpBanner.searchStr) {
        store.activeJumpBanner = null
      }
    }
  }
)

const consumePendingTicketJump = async () => {
  const jmp = store.pendingTicketJump
  if (!jmp) return
  store.pendingTicketJump = null

  currentDetailId.value = null
  v23TechFilter.value = 'ALL'
  v23StatusFilter.value = 'ALL'
  v2EkoSourceFilter.value = 'ALL'
  v2EkoPathFilter.value = 'ALL'
  v2ScopeFilter.value = 'ALL_COMBINED'
  selectedIds.value = []
  currentPage.value = 1

  store.activeModule = jmp.targetModule || 'axon'
  store.activeTabs = ['ALL']
  store.searchQueriesMain = [{ id: 'tq_jmp_' + Date.now(), logic: 'AND', text: jmp.searchStr }]
  persistTicketsUiConfig()

  await store.fetchTicketsData()
  fetchReportsIndex()

  if (jmp.ticketCode && store.activeModule !== 'historia') {
    const needle = String(jmp.ticketCode).replace(/^#/, '').trim().toLowerCase()
    const matched = (store.tickets || []).find(t =>
      [t.ticket_code, t.ekoen_code, t.ticket_number, t.id]
        .filter(Boolean)
        .some(v => String(v).replace(/^#/, '').trim().toLowerCase() === needle)
    )
    if (!matched || isClosedTicket(matched)) {
      store.activeModule = 'historia'
      persistTicketsUiConfig()
      await store.fetchTicketsData()
    }
  }
}

watch(() => store.pendingTicketJump, (jmp) => {
  if (jmp) consumePendingTicketJump()
})

watch(() => gtStore.pendingFocusGtId, (focusId) => {
  if (focusId && settingsStore.ticketsViewMode && settingsStore.ticketsViewMode !== 'v1') {
    currentDetailId.value = null
    expandV23GtById(focusId)
    gtStore.pendingFocusGtId = ''
  }
}, { immediate: true })

watch(() => settingsStore.cloudSyncVersion, () => {
  loadTicketsUiConfig()
})

// Żywe przeładowanie zakładek i domyślnego widoku przy zmianie roli / działu (także podczas podglądu DEV)
watch(() => [authStore.userRole, authStore.userDepartment], () => {
  if (authStore.userDepartment === 'INFOLINIA' && !store.pendingTicketJump) {
    store.activeModule = 'zgloszenia'
    store.activeTabs = []
    store.fetchTicketsData(true)
  } else if (store.activeModule === 'zgloszenia' && !canSeeSubmissionsTab.value) {
    store.activeModule = 'axon'
  }
  store.loadTabsConfiguration()
  store.setupTechTabs()
})

let silentTicketsTimer = null

onMounted(() => {
  loadTicketsUiConfig()
  if (authStore.userDepartment === 'INFOLINIA' && !store.pendingTicketJump) {
    store.activeModule = 'zgloszenia'
  } else if (store.activeModule === 'zgloszenia' && !canSeeSubmissionsTab.value) {
    store.activeModule = 'axon'
  }
  gtStore.loadTabsConfiguration(availableTechList.value)
  if (store.activeModule === 'gt') {
    gtStore.fetchGroupTickets(false)
  }
  if (store.pendingTicketJump) {
    consumePendingTicketJump()
  } else {
    store.fetchTicketsData()
    fetchReportsIndex()
    if (canSeeSubmissionsTab.value && store.activeModule === 'axon') {
      store.ensureAllTicketPoolsLoaded?.()
    }
  }
  gtStore.fetchGroupTickets(true)
if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData()
  if (!storageStore.parts?.length) storageStore.fetchStorageData(true)
  if (!billingsStore.billings?.length) billingsStore.fetchBillingsData(true)
  if (!offersStore.offers?.length && authStore.offerPermissions?.canViewPanel) {
    offersStore.fetchOffersData(true)
  }
  window.addEventListener('resize', handleTicketsResize)
  window.addEventListener('ekoen:mobile-back', handleTicketsMobileBack)
  window.addEventListener('keydown', handleKeydown)

  silentTicketsTimer = setInterval(() => {
    const anyModalOpen =
      showAddTicketModal.value ||
      showDiagnoseModal.value ||
      showSettlementModal.value ||
      showInlineOfferCreator.value ||
      showQuickScheduleModal.value ||
      showTicketStorageOpModal.value ||
      showStandaloneReportModal.value ||
      showGtEditModal.value ||
      showGtBulkModal.value ||
      showAnalyticsModal.value ||
      showTabModal.value ||
      attachmentsModal.value.show ||
      lightbox.value.show ||
      confirmModal.value.show ||
      isColDropdownOpen.value ||
      Boolean(activeInlineDropId.value)

    if (!anyModalOpen) {
      store.fetchTicketsData(true)
      gtStore.fetchGroupTickets(true)
      fetchReportsIndex()
    }
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleTicketsResize)
  window.removeEventListener('ekoen:mobile-back', handleTicketsMobileBack)
  window.removeEventListener('keydown', handleKeydown)
  if (silentTicketsTimer) {
    clearInterval(silentTicketsTimer)
    silentTicketsTimer = null
  }
})
</script>

<style scoped>
.tickets-no-scrollbar::-webkit-scrollbar { display: none; }
.tickets-no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
.ticket-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.ticket-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>