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
    <!-- WIDOK STANDARDOWY (Wersja v1)                                             -->
    <!-- ========================================================================= -->
    <template v-if="settingsStore.ticketsViewMode === 'v1' || !settingsStore.ticketsViewMode">
      <div class="flex-1 overflow-y-auto overflow-x-hidden ticket-custom-scrollbar" @scroll="handleScroll">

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

            <div class="relative">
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

            <button v-if="store.activeModule === 'ekoen'" @click.stop="openAddTicketModal" class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px]">
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Nowe zgłoszenie
            </button>
          </template>
        </UniversalSearch>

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

        <TicketsList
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
          <div class="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-wrap items-end gap-2.5">

            <!-- Wyszukiwarka -->
            <div class="flex-1 min-w-[230px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Szukaj wszędzie (QP, klient, ID, miasto):
              </label>
              <input
                type="text"
                :placeholder="store.activeModule === 'ekoen' ? 'Szukaj EKO, QP, AC, OES, klient...' : 'Wpisz np. 25034, miasto lub klienta...'"
                :value="store.searchQueriesMain[0]?.text || ''"
                @input="setMainSearchText($event.target.value)"
                class="w-full h-9 px-3.5 text-xs font-bold text-slate-800 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#58b347] rounded-xl outline-none transition-colors"
              />
            </div>

            <!-- Dodatkowe filtry dla zakładki EKOEN (Źródło + Ścieżka EEP) -->
            <template v-if="store.activeModule === 'ekoen'">
              <div class="min-w-[155px]">
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Źródło:</label>
                <select v-model="v2EkoSourceFilter" class="w-full h-9 px-3 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
                  <option value="ALL">Źródło (Wszystkie)</option>
                  <option value="KLIENT">Klient zewnętrzny</option>
                  <option value="WLASNE">Własne EKOEN</option>
                </select>
              </div>

              <div class="min-w-[175px]">
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ścieżka EEP:</label>
                <select v-model="v2EkoPathFilter" class="w-full h-9 px-3 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
                  <option value="ALL">Ścieżka EEP (Wszystkie)</option>
                  <option value="INTERNAL">Wewnętrzne EKOEN</option>
                  <option value="AXON">Przekazane do AC / EEP</option>
                </select>
              </div>
            </template>

            <!-- Zakres bazy dla AxonConnect / Historia -->
            <div v-else class="min-w-[220px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Zakres bazy:</label>
              <select v-model="v2ScopeFilter" class="w-full h-9 px-3 text-xs font-extrabold text-slate-800 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
                <option value="CURRENT">{{ store.activeModule === 'historia' ? 'Tylko Archiwum (Historia)' : 'Tylko otwarte (Bieżące)' }}</option>
                <option value="ALL_COMBINED">Szukaj wszędzie (Bieżące + Archiwum)</option>
              </select>
            </div>

            <!-- Serwisant -->
            <div class="min-w-[165px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Serwisant:</label>
              <select v-model="v23TechFilter" class="w-full h-9 px-3 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
                <option value="ALL">Wszyscy technicy</option>
                <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                  {{ tech.name || tech }}
                </option>
              </select>
            </div>

            <!-- Status roboczy -->
            <div class="min-w-[170px]">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status roboczy:</label>
              <select v-model="v23StatusFilter" class="w-full h-9 px-3 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
                <option value="ALL">Wszystkie statusy</option>
                <option value="nowe">Nowe</option>
                <option value="części">Oczekuje na części</option>
                <option value="realizacj">Oczekuje na realizację</option>
                <option value="wykonano">Wykonano</option>
                <option value="wstępnie">Wstępnie rozliczone</option>
              </select>
            </div>

            <div class="flex items-center gap-2 ml-auto">
              <span class="h-9 px-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-black uppercase text-slate-600 flex items-center gap-1.5">
                Widoczne: <strong class="text-[#58b347] text-xs">{{ v23FilteredTickets.length }}</strong>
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

        <!-- AKCJE MASOWE (GT-XXX) W WIDOKU V2 -->
        <GroupTicketsPanel
          v-if="(store.activeModule === 'ekoen' || store.activeModule === 'historia') && visibleGroupTickets.length > 0"
          :groups="visibleGroupTickets"
          :isLoading="gtStore.isLoading"
          :canManageCampaigns="canAdminEditTickets"
          :techNames="gtAvailableTechNames"
          :techsPool="availableTechList"
          @copy="copyValue"
          @notify="msg => { toast = { show: true, msg }; setTimeout(() => { toast.show = false }, 2600) }"
          @open-create="openAddTicketModal"
          @open-edit="openEditGtModal"
          @open-bulk="openBulkGtModal"
          @open-diagnose="openDiagnoseForGtItem"
          @open-report="openReportForGtItem"
          @open-schedule="openScheduleForGtItem"
          @open-attachments="openAttachmentsForGtItem"
          @open-station="qp => { selectedStationQp = qp; showAnalyticsModal = true }"
          @request-delete-gt="confirmDeleteGtAction"
          @detach-item="confirmDetachGtItem"
          @remove-item="confirmRemoveGtItem"
        />

        <!-- 3A. TABELA V2 — WARIANT ZLECENIA EKOEN & KLIENCI -->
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
                  <th class="py-3 px-3.5 w-[155px] xl:w-[170px] border-r border-slate-800 rounded-tl-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Zgłoszenie & Stacja</th>
                  <th class="py-3 px-3.5 w-[175px] xl:w-[195px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Klient & Termin w grafiku</th>
                  <th class="py-3 px-3.5 w-[170px] xl:w-[185px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Status, EEP & Rozliczenie</th>
                  <th class="py-3 px-3.5 w-[175px] xl:w-[195px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Akcje & Oferta</th>
                  <th class="py-3 px-3.5 border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Opis usterki i Rozwiązanie</th>
                  <th class="py-3 px-3.5 w-[195px] xl:w-[215px] rounded-tr-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Teczka, Raporty i Notatki</th>
                </tr>
              </thead>
              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="v23PaginatedTickets.length === 0">
                  <td colspan="6" class="p-10 text-center text-slate-400 font-bold">Brak zleceń pasujących do wybranych filtrów.</td>
                </tr>

                <tr
                  v-for="(t, idx) in v23PaginatedTickets"
                  :key="'v2_eko_' + t.id"
                  class="hover:bg-[#eaf5e9]/80 transition-colors align-top"
                  :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                >
                  <!-- 1. ZGŁOSZENIE & STACJA -->
                  <td class="py-3.5 px-3.5 border-r border-slate-200/80">
                    <div class="flex items-center justify-between gap-1 mb-1">
                      <span
                        @click="canAdminEditTickets ? openEditSingleTicketModal(t) : copyValue(getTicketCodeLabel(t, idx))"
                        class="font-mono font-black text-[11px] text-slate-800 cursor-pointer hover:text-[#58b347]"
                        :title="canAdminEditTickets ? 'Kliknij, aby edytować zlecenie (Admin+)' : 'Kliknij, aby skopiować ID'"
                      >
                        {{ getTicketCodeLabel(t, idx) }}{{ canAdminEditTickets ? ' ✎' : '' }}
                      </span>
                      <button
                        v-if="canManageAttention || getAttentionState(t)"
                        type="button"
                        @click="quickToggleAttentionStar(t)"
                        class="text-sm leading-none cursor-pointer transition-transform hover:scale-110"
                        :class="getAttentionState(t) === 'ACTIVE' ? 'text-red-500' : (getAttentionState(t) === 'LATER' ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400')"
                        :title="t.attention_note ? `Wymaga uwagi: ${t.attention_note}` : 'Oznacz: Wymaga uwagi'"
                      >
                        {{ getAttentionState(t) ? '★' : '☆' }}
                      </button>
                    </div>

                    <div
                      @click="openStationAnalyticsIfValid(t)"
                      class="font-black text-[13px] leading-snug text-[#2c6623] hover:text-[#58b347] cursor-pointer uppercase break-words mb-2"
                    >
                      {{ t.qp_id || t.station_id || t.title || 'Zlecenie serwisowe' }}
                    </div>

                    <div class="flex items-center gap-1.5 flex-wrap mb-2">
                      <span
                        class="px-2 py-0.5 rounded text-[9px] font-black uppercase border"
                        :class="getEkoTicketKind(t) === 'WLASNE' ? 'bg-slate-100 text-slate-700 border-slate-300' : 'bg-[#eaf5e9] text-[#2c6623] border-[#58b347]/35'"
                      >
                        {{ getEkoTicketKind(t) === 'WLASNE' ? 'WŁASNE' : 'KLIENT' }}
                      </span>
                      <span class="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-amber-50 text-amber-800 border border-amber-200">
                        {{ t.category || t.fault_type || 'SERWIS' }}
                      </span>
                    </div>

                    <div v-if="t.created_at" class="text-[10px] text-slate-400 font-semibold">
                      Zgłoszono: {{ String(t.created_at).slice(0, 10) }}
                    </div>
                  </td>

                  <!-- 2. KLIENT & TERMIN W GRAFIKU -->
                  <td class="py-3.5 px-3.5 border-r border-slate-200/80 space-y-2">
                    <div class="font-black text-slate-800 text-xs uppercase leading-snug">
                      {{ t.client || 'EKOEN' }}
                    </div>
                    <div v-if="t.city || t.address || t.street" class="text-[10.5px] text-slate-500 leading-snug">
                      📍 {{ [t.city, t.address || t.street].filter(Boolean).join(', ') }}
                    </div>

                    <select
                      :value="getTechName(t.technician_id)"
                      @change="changeTechnician(t, $event.target.value)"
                      class="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-800 outline-none focus:border-[#58b347] cursor-pointer"
                    >
                      <option value="">-- Brak technika --</option>
                      <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                        {{ tech.name || tech }}
                      </option>
                    </select>

                    <div
                      v-if="getLatestScheduleEvent(t)"
                      @click="openScheduleModalForTicket(t)"
                      class="px-2.5 py-1.5 rounded-lg bg-[#f0f7f1] border border-[#58b347]/35 text-[#2c6623] text-[10px] font-extrabold cursor-pointer hover:bg-[#eaf5e9]"
                    >
                      📅 {{ formatSchedFull(getLatestScheduleEvent(t).start_time) }} — {{ getTechName(getLatestScheduleEvent(t).technician_id) || 'Grafik' }}
                    </div>
                    <div v-else class="text-[10px] text-slate-400 font-medium">
                      Niezaplanowano w grafiku
                    </div>
                  </td>

                  <!-- 3. STATUS, EEP & ROZLICZENIE -->
                  <td class="py-3.5 px-3.5 border-r border-slate-200/80 space-y-2">
                    <select
                      :value="getAutoTicketStatusInfo(t).isAuto ? getAutoTicketStatusInfo(t).effectiveStatus : getAutoTicketStatusInfo(t).operationalStatus"
                      @change="changeStatus(t, $event.target.value)"
                      :title="getAutoTicketStatusInfo(t).reasons.join(' • ')"
                      class="w-full h-8 px-2.5 rounded-lg border text-[10.5px] font-black outline-none cursor-pointer"
                      :class="getStatusBadgeClass(getAutoTicketStatusInfo(t).effectiveStatus)"
                    >
                      <option v-if="getAutoTicketStatusInfo(t).isAuto" :value="getAutoTicketStatusInfo(t).effectiveStatus" disabled>
                        {{ getAutoTicketStatusInfo(t).effectiveStatus }} (Auto)
                      </option>
                      <option value="Oczekuje na części">Oczekuje na części</option>
                      <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                      <option value="Wykonano">Wykonano</option>
                    </select>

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
                  <td class="py-3.5 px-3.5 border-r border-slate-200/80 space-y-2">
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
                        Części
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
                  <td class="py-3.5 px-3.5 border-r border-slate-200/80 space-y-2">
                    <div>
                      <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-500 mb-1">Opis zgłoszenia:</div>
                      <div
                        @click="canAdminEditTickets ? openEditSingleTicketModal(t) : null"
                        :class="canAdminEditTickets ? 'cursor-pointer hover:border-[#58b347]' : ''"
                        class="max-h-36 overflow-y-auto ticket-custom-scrollbar bg-slate-50/90 border border-slate-200/80 rounded-xl p-2.5 text-[11px] text-slate-700 whitespace-pre-wrap leading-relaxed transition-colors"
                      >
                        <span v-if="t.title || t.subject" class="block font-black text-slate-900 mb-1">{{ t.title || t.subject }}</span>
                        {{ t.description || 'Brak opisu zgłoszenia.' }}
                      </div>
                    </div>

                    <div @click="openDiagnose(t.id || t.ticket_code || t.ticket_number)" class="cursor-pointer group/sol">
                      <div class="flex items-center justify-between mb-1">
                        <span class="text-[9.5px] font-black uppercase tracking-wider text-[#499b3a]">Rozwiązanie / Działania:</span>
                        <span class="text-[9px] font-extrabold text-[#58b347] opacity-0 group-hover/sol:opacity-100 transition-opacity">+ Edytuj diagnozę</span>
                      </div>
                      <div class="min-h-[34px] bg-[#f0f7f1] border border-[#58b347]/30 rounded-xl p-2.5 text-[11px] text-slate-800 whitespace-pre-wrap leading-relaxed">
                        <div v-if="getCombinedPartsText(t)" class="font-mono font-bold text-[#2c6623] text-[10px] mb-1">
                          Zużyto: {{ getCombinedPartsText(t) }}
                        </div>
                        <span v-if="t.raw_diagnoza">{{ t.raw_diagnoza }}</span>
                        <span v-else class="text-slate-400 italic text-[10px]">Kliknij, aby wpisać diagnozę lub rozwiązanie...</span>
                      </div>
                    </div>
                  </td>

                  <!-- 6. TECZKA, RAPORTY I NOTATKI -->
                  <td class="py-3.5 px-3.5 space-y-2">
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        @click="openAttachmentsList(t)"
                        class="flex-1 h-9 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                      >
                        <span class="text-amber-400">📁</span>
                        <span>Teczka sprawy</span>
                      </button>
                      <button
                        type="button"
                        @click="openReportGeneratorForTicket(t, idx)"
                        class="h-9 px-2.5 rounded-lg border border-[#58b347] bg-[#f0f7f1] hover:bg-[#eaf5e9] text-[#2c6623] text-[10px] font-black uppercase cursor-pointer transition-colors leading-tight"
                      >
                        + Raport
                      </button>
                      <button
                        type="button"
                        @click="triggerQuickRowPhoto(t)"
                        class="h-9 w-9 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        title="Szybko dodaj zdjęcie do Teczki Sprawy"
                      >
                        <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
                      </button>
                    </div>

                    <div v-if="getRowReportInfo(t, idx).reports.length > 0" class="flex flex-col gap-1">
                      <a
                        v-for="(rep, rIdx) in getRowReportInfo(t, idx).reports.slice(0, 2)"
                        :key="rep.pdfUrl + rIdx"
                        :href="rep.pdfUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-extrabold truncate hover:bg-emerald-100"
                      >
                        📄 {{ rep.fileName || rep.docType }} ↗
                      </a>
                    </div>
                    <div v-else class="text-[10px] text-slate-400 font-medium">
                      Brak dodanych raportów
                    </div>

                    <textarea
                      :value="t.notes || ''"
                      @change="saveQuickTicketNote(t, $event.target.value)"
                      placeholder="Notatki..."
                      class="w-full h-16 text-[11px] font-medium text-slate-700 rounded-xl bg-amber-50/40 focus:bg-white border border-slate-200 focus:border-[#58b347] p-2 outline-none resize-y"
                    ></textarea>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- 3B. TABELA V2 — WARIANT AXONCONNECT & HISTORIA -->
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
                  <th class="py-3 px-3 w-[145px] xl:w-[160px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Części</th>
                  <th class="py-3 px-3 w-[140px] xl:w-[155px] border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Status roboczy</th>
                  <th class="py-3 px-3 w-[100px] xl:w-[110px] border-r border-slate-800 text-center" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Narzędzia</th>
                  <th class="py-3 px-3 border-r border-slate-800" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Szczegółowy opis zgłoszenia</th>
                  <th class="py-3 px-3 w-[175px] xl:w-[195px] rounded-tr-2xl" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-900'">Notatka i Załączniki</th>
                </tr>
              </thead>
              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="v23PaginatedTickets.length === 0">
                  <td colspan="8" class="p-10 text-center text-slate-400 font-bold">Brak zgłoszeń pasujących do wybranych filtrów.</td>
                </tr>

                <tr
                  v-for="(t, idx) in v23PaginatedTickets"
                  :key="'v2_ac_' + t.id"
                  class="hover:bg-[#eaf5e9]/80 transition-colors align-top"
                  :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                >
                  <!-- 1. STACJA QP / STATUSY -->
                  <td class="py-3.5 px-3 border-r border-slate-200/80 space-y-1.5">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span
                        @click="openStationAnalyticsIfValid(t)"
                        class="font-black text-[13px] text-slate-900 hover:text-[#58b347] cursor-pointer"
                      >
                        {{ formatShortQp(t.qp_id || t.station_id) }}
                      </span>
                      <span
                        class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase"
                        :class="isClosedTicket(t) ? 'bg-slate-200 text-slate-700' : 'bg-[#58b347] text-white'"
                      >
                        {{ isClosedTicket(t) ? 'ARCHIWUM' : 'BIEŻĄCE' }}
                      </span>
                    </div>

                    <div
                      @click="copyValue(getTicketCodeLabel(t, idx))"
                      class="text-[10.5px] font-mono font-bold text-slate-500 cursor-pointer hover:text-slate-800"
                    >
                      ID: {{ getTicketCodeLabel(t, idx) }}
                    </div>

                    <div class="flex items-center gap-1 flex-wrap">
                      <a
                        v-if="buildAxonJobUrl(getTicketCodeLabel(t, idx))"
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

                    <div v-if="t.status" class="inline-block px-2 py-0.5 rounded bg-sky-600 text-white text-[8.5px] font-black uppercase tracking-wider max-w-full truncate">
                      {{ t.status }}
                    </div>
                  </td>

                  <!-- 2. KLIENT / WIZYTY W GRAFIKU -->
                  <td class="py-3.5 px-3 border-r border-slate-200/80 space-y-1.5">
                    <div class="font-black text-slate-800 text-[11px] uppercase leading-snug">
                      {{ t.client || 'Brak klienta' }}
                    </div>
                    <div class="text-[10.5px] text-slate-500 leading-snug">
                      {{ [t.city, t.address || t.street].filter(Boolean).join(', ') || '-' }}
                    </div>

                    <div
                      v-if="getLatestScheduleEvent(t)"
                      @click="openScheduleModalForTicket(t)"
                      class="mt-1 p-2 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 text-[10px] font-extrabold leading-snug cursor-pointer hover:bg-sky-100"
                    >
                      📅 {{ formatSchedFull(getLatestScheduleEvent(t).start_time) }}<br>
                      <span class="font-bold">{{ getTechName(getLatestScheduleEvent(t).technician_id) }}</span>
                    </div>
                  </td>

                  <!-- 3. TECHNIK -->
                  <td class="py-3.5 px-3 border-r border-slate-200/80">
                    <select
                      :value="getTechName(t.technician_id)"
                      @change="changeTechnician(t, $event.target.value)"
                      class="w-full py-1.5 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-extrabold text-slate-800 outline-none focus:border-[#58b347] cursor-pointer"
                    >
                      <option value="">Brak technika</option>
                      <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                        {{ tech.name || tech }}
                      </option>
                    </select>
                  </td>

                  <!-- 4. CZĘŚCI (ZUŻYCIE NA GÓRZE + KOMPLETACJE Z KOPIOWANIEM LISTU) -->
                  <td
                    class="py-3.5 px-3 border-r border-slate-200/80 cursor-pointer"
                    @click="openStorageOperationForTicket(t)"
                    title="Kliknij, aby dodać zużycie części z magazynu"
                  >
                    <div class="max-h-36 overflow-y-auto ticket-custom-scrollbar space-y-1.5 pr-0.5">
                      <div v-if="getCombinedPartsText(t)" class="p-2 rounded-lg bg-[#f0f7f1] border border-[#58b347]/35 text-[10px] font-bold text-slate-800 whitespace-pre-line">
                        <span class="block text-[8.5px] font-black uppercase text-[#58b347] mb-0.5">Zużyte z magazynu:</span>
                        {{ getCombinedPartsText(t) }}
                      </div>

                      <div
                        v-for="(blk, bIdx) in getParsedPartsBlocks(t.raw_info, t.req_status)"
                        :key="bIdx"
                        class="p-2 rounded-lg bg-white border border-slate-200 space-y-1"
                      >
                        <span v-if="blk.status" class="inline-block px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border" :class="blk.statusColor">
                          {{ blk.status }}
                        </span>
                        <div class="text-[9.5px] font-bold text-slate-700 leading-tight line-clamp-2">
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

                      <span
                        v-if="!getCombinedPartsText(t) && getParsedPartsBlocks(t.raw_info, t.req_status).length === 0"
                        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 hover:border-[#58b347] hover:bg-white text-[9.5px] font-extrabold uppercase tracking-wider text-slate-400 hover:text-[#58b347] transition-all"
                      >
                        + Dodaj części
                      </span>
                    </div>
                  </td>

                  <!-- 5. STATUS ROBOCZY + ROZLICZENIE -->
                  <td class="py-3.5 px-3 border-r border-slate-200/80 space-y-2">
                    <select
                      :value="getAutoTicketStatusInfo(t).isAuto ? getAutoTicketStatusInfo(t).effectiveStatus : getAutoTicketStatusInfo(t).operationalStatus"
                      @change="changeStatus(t, $event.target.value)"
                      :title="getAutoTicketStatusInfo(t).reasons.join(' • ')"
                      class="w-full py-1.5 px-2 rounded-lg border text-[10.5px] font-black outline-none cursor-pointer"
                      :class="getStatusBadgeClass(getAutoTicketStatusInfo(t).effectiveStatus)"
                    >
                      <option v-if="getAutoTicketStatusInfo(t).isAuto" :value="getAutoTicketStatusInfo(t).effectiveStatus" disabled>
                        {{ getAutoTicketStatusInfo(t).effectiveStatus }} (Auto)
                      </option>
                      <option value="Oczekuje na części">Oczekuje na części</option>
                      <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                      <option value="Wykonano">Wykonano</option>
                    </select>

                    <div class="flex items-center gap-1 w-full">
                      <button
                        type="button"
                        @click="openSettlementFromDiagnose({ ...t, __displayCode: getTicketCodeLabel(t, idx), __rowModule: store.activeModule === 'ekoen' ? 'ekoen' : 'axon' })"
                        class="flex-1 min-w-0 py-1 px-2 rounded-lg border text-[9.5px] font-extrabold uppercase cursor-pointer transition-colors flex items-center justify-between gap-1"
                        :class="getRowSettlementBadge(t).badgeClass"
                        :title="getRowSettlementBadge(t).title"
                      >
                        <span class="truncate">{{ getRowSettlementBadge(t).label }}</span>
                        <span>{{ getRowSettlementBadge(t).hasSettlement ? '✎' : '+' }}</span>
                      </button>
                      <button
                        type="button"
                        @click="handleJumpToBilling({ ticket: t, displayCode: getTicketCodeLabel(t, idx), module: store.activeModule === 'ekoen' ? 'ekoen' : 'axon' })"
                        class="w-6 h-[25px] rounded-lg border text-[10px] font-black flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                        :class="getRowSettlementBadge(t).jumpBtnClass"
                        title="Otwórz to zlecenie w module Rozliczenia i Biling"
                      >↗</button>
                    </div>
                  </td>

                  <!-- 6. NARZĘDZIA -->
                  <td class="py-3.5 px-2.5 border-r border-slate-200/80">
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
                          class="flex-1 text-center text-[9.5px] font-black text-[#2c6623] hover:bg-[#eaf5e9] py-1 truncate px-1"
                        >
                          PDF ↗
                        </a>
                        <button
                          type="button"
                          @click="openReportGeneratorForTicket(t, idx)"
                          class="px-1.5 border-l border-[#58b347]/30 text-[#2c6623] font-black text-[10px] hover:bg-[#eaf5e9] cursor-pointer h-full"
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
                        @click="openDiagnose(t.id || t.ticket_code || t.ticket_number)"
                        class="h-7 px-2 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-700 text-[10px] font-black cursor-pointer transition-colors"
                      >
                        Części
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
                  <td class="py-3.5 px-3 border-r border-slate-200/80">
                    <div class="max-h-40 overflow-y-auto ticket-custom-scrollbar bg-slate-50/80 border border-slate-200/80 rounded-xl p-2.5 text-[11px] text-slate-700 leading-relaxed space-y-1.5">
                      <div v-if="t.title || t.subject" class="font-black text-slate-900 border-b border-dashed border-slate-200 pb-1">
                        {{ t.title || t.subject }}
                      </div>
                      <div class="text-[10px] text-slate-500 leading-snug">
                        <div><strong>Klient:</strong> {{ t.client || '-' }}</div>
                        <div v-if="t.contact_person || t.contact_phone || t.contact_email">
                          <strong>Kontakt:</strong> {{ [t.contact_person, t.contact_phone, t.contact_email].filter(Boolean).join(' | ') }}
                        </div>
                        <div><strong>QP:</strong> {{ t.qp_id_full || t.qp_id || t.station_id || '-' }} • <strong>Kategoria:</strong> {{ t.category || '-' }}</div>
                      </div>
                      <div class="whitespace-pre-wrap pt-1 border-t border-slate-200/60">{{ t.description || '-' }}</div>

                      <div
                        v-if="t.raw_diagnoza"
                        @click="openDiagnose(t.id || t.ticket_code || t.ticket_number)"
                        class="mt-1.5 p-2 rounded-lg bg-[#f0f7f1] border border-[#58b347]/30 text-[10.5px] font-semibold text-slate-800 whitespace-pre-wrap cursor-pointer"
                      >
                        <span class="font-black uppercase text-[9px] text-[#499b3a] block mb-0.5">Diagnoza EKOEN:</span>
                        {{ t.raw_diagnoza }}
                      </div>
                    </div>
                  </td>

                  <!-- 8. NOTATKA I ZAŁĄCZNIKI -->
                  <td class="py-3.5 px-3 space-y-2">
                    <textarea
                      :value="t.notes || ''"
                      @change="saveQuickTicketNote(t, $event.target.value)"
                      placeholder="Wpisz notatkę..."
                      class="w-full h-20 text-[11px] font-medium text-slate-700 rounded-xl bg-white border border-slate-200 focus:border-[#58b347] p-2 outline-none resize-y"
                    ></textarea>

                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        @click="triggerQuickRowPhoto(t)"
                        class="flex-1 h-8 px-2.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-black cursor-pointer transition-colors truncate"
                      >
                        + Dodaj zdjęcie
                      </button>
                      <button
                        type="button"
                        @click="openAttachmentsList(t)"
                        class="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-black cursor-pointer transition-colors"
                        title="Otwórz Teczkę Sprawy"
                      >
                        📁
                      </button>
                    </div>

                    <TicketOfferAction
                      :ticket="t"
                      :module="store.activeModule === 'ekoen' ? 'ekoen' : 'axon'"
                      :displayCode="getTicketCodeLabel(t, idx)"
                      fullWidth
                      @open-offer-editor="openOfferEditorFromTicket"
                      @jump-to-offer="handleJumpToOfferFromTicket"
                    />
                  </td>
                </tr>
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
          <div class="bg-white border border-slate-200 rounded-2xl p-3 shadow-2xs flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              placeholder="Szukaj po ID zlecenia, numerze QP, tytule, kliencie lub techniku..."
              :value="store.searchQueriesMain[0]?.text || ''"
              @input="setMainSearchText($event.target.value)"
              class="flex-1 min-w-[240px] h-10 px-4 text-xs font-bold text-slate-800 bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#58b347] rounded-xl outline-none transition-colors"
            />

            <select v-model="v23TechFilter" class="h-10 px-3.5 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
              <option value="ALL">Wszyscy technicy</option>
              <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                {{ tech.name || tech }}
              </option>
            </select>

            <select v-model="v23StatusFilter" class="h-10 px-3.5 text-xs font-bold text-slate-700 bg-slate-50 border border-slate-200 focus:border-[#58b347] rounded-xl outline-none cursor-pointer">
              <option value="ALL">Wszystkie statusy</option>
              <option value="nowe">Nowe</option>
              <option value="części">Oczekuje na części</option>
              <option value="realizacj">Oczekuje na realizację</option>
              <option value="wykonano">Wykonano</option>
              <option value="wstępnie">Wstępnie rozliczone</option>
            </select>

            <span class="h-10 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-black uppercase text-slate-500 flex items-center gap-1.5">
              Pozycji: <strong class="text-[#58b347] text-xs">{{ v23FilteredTickets.length }}</strong>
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

        <GroupTicketsPanel
          v-if="(store.activeModule === 'ekoen' || store.activeModule === 'historia') && visibleGroupTickets.length > 0"
          :groups="visibleGroupTickets"
          :isLoading="gtStore.isLoading"
          :canManageCampaigns="canAdminEditTickets"
          :techNames="gtAvailableTechNames"
          :techsPool="availableTechList"
          @copy="copyValue"
          @notify="msg => { toast = { show: true, msg }; setTimeout(() => { toast.show = false }, 2600) }"
          @open-create="openAddTicketModal"
          @open-edit="openEditGtModal"
          @open-bulk="openBulkGtModal"
          @open-diagnose="openDiagnoseForGtItem"
          @open-report="openReportForGtItem"
          @open-schedule="openScheduleForGtItem"
          @open-attachments="openAttachmentsForGtItem"
          @open-station="qp => { selectedStationQp = qp; showAnalyticsModal = true }"
          @request-delete-gt="confirmDeleteGtAction"
          @detach-item="confirmDetachGtItem"
          @remove-item="confirmRemoveGtItem"
        />

        <!-- Klasyczna lista: ID Zlecenia | Numer QP | Tytuł | Technik | Status -->
        <div class="px-4 sm:px-6 lg:px-8 pb-14">
          <div
            class="border rounded-2xl shadow-sm max-md:overflow-x-auto"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <table class="w-full max-md:min-w-[780px] table-fixed text-left border-collapse">
              <thead
                class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[90] shadow-sm"
                :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
              >
                <tr>
                  <th class="py-3.5 px-5 w-[155px] rounded-tl-2xl cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('code')">ID Zlecenia</th>
                  <th class="py-3.5 px-4 w-[180px] cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('station')">Numer QP Stacji</th>
                  <th class="py-3.5 px-4 cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('description')">Tytuł Zgłoszenia</th>
                  <th class="py-3.5 px-4 w-[190px] cursor-pointer hover:text-[#58b347]" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'" @click="sortBy('tech_parts')">Technik</th>
                  <th class="py-3.5 px-5 w-[185px] rounded-tr-2xl text-right" :class="isDark ? 'bg-[#070b14]' : 'bg-slate-100'">Status</th>
                </tr>
              </thead>
              <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
                <tr v-if="v23PaginatedTickets.length === 0">
                  <td colspan="5" class="p-12 text-center text-slate-400 font-bold">Brak zgłoszeń pasujących do wybranych filtrów.</td>
                </tr>

                <tr
                  v-for="(ticket, idx) in v23PaginatedTickets"
                  :key="'v3_row_' + ticket.id"
                  @click="openDetailScreen(ticket)"
                  class="hover:bg-[#eaf5e9]/80 transition-colors cursor-pointer group"
                  :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')"
                >
                  <!-- 1. ID Zlecenia -->
                  <td class="py-3.5 px-5 align-middle">
                    <div class="flex items-center gap-2">
                      <span
                        v-if="getAttentionState(ticket) === 'ACTIVE'"
                        class="w-2 h-2 rounded-full bg-red-600 shrink-0"
                        :title="`Wymaga uwagi: ${ticket.attention_note || ''}`"
                      ></span>
                      <span class="font-mono font-black text-[13px] text-slate-800 group-hover:text-[#2c6623]">
                        #{{ getTicketCodeLabel(ticket, idx) }}
                      </span>
                    </div>
                    <div class="text-[10px] font-bold uppercase text-slate-400 mt-0.5">
                      {{ ticket.category || ticket.priority || 'SERWIS' }}
                    </div>
                  </td>

                  <!-- 2. Numer QP Stacji -->
                  <td class="py-3.5 px-4 align-middle">
                    <div class="font-mono font-black text-sm text-[#58b347]">
                      {{ formatShortQp(ticket.qp_id || ticket.station_id) }}
                    </div>
                    <div class="text-[10.5px] text-slate-400 font-medium truncate max-w-[165px]">
                      {{ ticket.city || ticket.product || '-' }}
                    </div>
                  </td>

                  <!-- 3. Tytuł zgłoszenia -->
                  <td class="py-3.5 px-4 align-middle">
                    <div class="font-extrabold text-slate-800 text-[13px] line-clamp-1">
                      {{ ticket.title || ticket.subject || firstLineOf(ticket.description) || 'Zgłoszenie serwisowe' }}
                    </div>
                    <div class="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                      <span class="font-bold text-slate-600">{{ ticket.client || 'EKOEN' }}</span>
                      <span v-if="ticket.description"> — {{ ticket.description }}</span>
                    </div>
                  </td>

                  <!-- 4. Technik -->
                  <td class="py-3.5 px-4 align-middle">
                    <span
                      v-if="getTechName(ticket.technician_id)"
                      class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-extrabold text-slate-800 max-w-full truncate"
                    >
                      <span class="w-2 h-2 rounded-full bg-[#58b347] shrink-0"></span>
                      <span class="truncate">{{ getTechName(ticket.technician_id) }}</span>
                    </span>
                    <span v-else class="text-[11px] italic text-slate-400">Nie przypisano</span>
                  </td>

                  <!-- 5. Status + strzałka -->
                  <td class="py-3.5 px-5 align-middle text-right">
                    <div class="inline-flex items-center gap-2.5 justify-end">
                      <span
                        class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider"
                        :class="getStatusBadgeClass(getAutoTicketStatusInfo(ticket).effectiveStatus)"
                      >
                        {{ getAutoTicketStatusInfo(ticket).effectiveStatus }}
                      </span>
                      <svg class="w-4 h-4 text-slate-300 group-hover:text-[#58b347] group-hover:translate-x-0.5 transition-all shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="9 18 15 12 9 6"/></svg>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- EKRAN B: KARTA POJEDYNCZEGO ZGŁOSZENIA V3 (UPORZĄDKOWANE POLA I OPCJE) -->
      <div v-else class="flex-1 overflow-y-auto ticket-custom-scrollbar bg-[#f4f6f8]">

        <!-- Górny pasek nawigacji karty -->
        <div class="bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3.5 sticky top-0 z-30 shadow-2xs flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="closeDetailScreen"
              class="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-[#f0f7f1] border border-slate-200 hover:border-[#58b347]/40 text-slate-700 hover:text-[#2c6623] text-xs font-black uppercase tracking-wider flex items-center gap-2 cursor-pointer transition-colors"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
              <span>Lista zgłoszeń</span>
            </button>

            <div class="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden h-9">
              <button
                type="button"
                :disabled="!adjacentDetailTickets.prev"
                @click="adjacentDetailTickets.prev && openDetailScreen(adjacentDetailTickets.prev)"
                class="px-2.5 h-full text-xs font-black text-slate-600 hover:bg-slate-200/60 disabled:opacity-35 cursor-pointer"
                title="Poprzednie zgłoszenie na liście"
              >‹ Poprzednie</button>
              <button
                type="button"
                :disabled="!adjacentDetailTickets.next"
                @click="adjacentDetailTickets.next && openDetailScreen(adjacentDetailTickets.next)"
                class="px-2.5 h-full border-l border-slate-200 text-xs font-black text-slate-600 hover:bg-slate-200/60 disabled:opacity-35 cursor-pointer"
                title="Następne zgłoszenie na liście"
              >Następne ›</button>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <a
              v-if="buildEosUrl(currentDetailTicket)"
              :href="buildEosUrl(currentDetailTicket)"
              target="_blank"
              rel="noopener noreferrer"
              class="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
            >
              <span>E<span class="text-[#58b347]">{}</span>S Stacji ↗</span>
            </a>

            <a
              v-if="store.activeModule !== 'ekoen' && buildAxonJobUrl(getTicketCodeLabel(currentDetailTicket, 0))"
              :href="buildAxonJobUrl(getTicketCodeLabel(currentDetailTicket, 0))"
              target="_blank"
              rel="noopener noreferrer"
              class="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-slate-800 text-slate-700 text-xs font-black uppercase tracking-wider flex items-center gap-1.5"
            >
              <span>Axon Connect ↗</span>
            </a>

            <span
              class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center"
              :class="getStatusBadgeClass(getAutoTicketStatusInfo(currentDetailTicket).effectiveStatus)"
            >
              {{ getAutoTicketStatusInfo(currentDetailTicket).effectiveStatus }}
            </span>
          </div>
        </div>

        <!-- Główna siatka karty pojedynczego zgłoszenia -->
        <div class="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          <!-- LEWA KOLUMNA (8/12): DANE ZGŁOSZENIA, OPIS, DIAGNOZA, CZĘŚCI -->
          <div class="lg:col-span-8 flex flex-col gap-6">

            <!-- Karta 1: Nagłówek i uporządkowane pola Stacji / Klienta -->
            <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-5">
              <div class="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div class="flex items-center gap-2 flex-wrap mb-1.5">
                    <span
                      @click="copyValue(getTicketCodeLabel(currentDetailTicket, 0))"
                      class="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 font-mono font-black text-xs text-slate-800 cursor-pointer hover:border-[#58b347]"
                      title="Kopiuj ID zlecenia"
                    >
                      #{{ getTicketCodeLabel(currentDetailTicket, 0) }}
                    </span>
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
                    <h1 class="text-lg sm:text-xl font-black text-slate-900 leading-snug">
                      {{ currentDetailTicket.title || currentDetailTicket.subject || 'Zgłoszenie serwisowe' }}
                    </h1>
                    <button
                      v-if="canAdminEditTickets && store.activeModule === 'ekoen'"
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
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient / Operator</span>
                  <span @click="copyValue(currentDetailTicket.client)" class="font-extrabold text-slate-800 cursor-pointer hover:text-[#58b347]">
                    {{ currentDetailTicket.client || 'EKOEN' }}
                  </span>
                </div>

                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Pełny numer QP / Model</span>
                  <span @click="copyValue(currentDetailTicket.qp_id || currentDetailTicket.station_id)" class="font-mono font-extrabold text-slate-800 cursor-pointer hover:text-[#58b347] block truncate">
                    {{ currentDetailTicket.qp_id_full || currentDetailTicket.qp_id || currentDetailTicket.station_id || '-' }}
                  </span>
                  <span class="text-[10.5px] text-slate-500 font-semibold">{{ currentDetailTicket.product || currentDetailTicket.manufacturer || '-' }}</span>
                </div>

                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data zgłoszenia / Status AC</span>
                  <span class="font-extrabold text-slate-800 block">{{ String(currentDetailTicket.created_at || '-').slice(0, 16).replace('T', ' ') }}</span>
                  <span class="text-[10px] font-mono text-slate-500 uppercase">{{ currentDetailTicket.status || '-' }}</span>
                </div>

                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Osoba kontaktowa</span>
                  <span @click="copyValue(currentDetailTicket.contact_person)" class="font-bold text-slate-800 cursor-pointer hover:text-[#58b347]">
                    {{ currentDetailTicket.contact_person || currentDetailTicket.contact_name || '-' }}
                  </span>
                </div>

                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Telefon / E-mail</span>
                  <div class="font-bold text-slate-800 space-y-0.5 break-all">
                    <div v-if="currentDetailTicket.contact_phone" @click="copyValue(currentDetailTicket.contact_phone)" class="cursor-pointer hover:text-[#58b347]">
                      {{ currentDetailTicket.contact_phone }}
                    </div>
                    <div v-if="currentDetailTicket.contact_email" @click="copyValue(currentDetailTicket.contact_email)" class="text-[11px] text-slate-600 cursor-pointer hover:text-[#58b347]">
                      {{ currentDetailTicket.contact_email }}
                    </div>
                    <span v-if="!currentDetailTicket.contact_phone && !currentDetailTicket.contact_email">-</span>
                  </div>
                </div>

                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
                  <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Lokalizacja stacji</span>
                  <span @click="copyValue([currentDetailTicket.city, currentDetailTicket.postcode, currentDetailTicket.address || currentDetailTicket.street].filter(Boolean).join(', '))" class="font-bold text-slate-800 cursor-pointer hover:text-[#58b347]">
                    {{ [currentDetailTicket.city, currentDetailTicket.postcode, currentDetailTicket.address || currentDetailTicket.street].filter(Boolean).join(', ') || '-' }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Karta 2: Pełny Opis Zgłoszenia -->
            <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs">
              <div class="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Pełny Opis Zgłoszenia</h2>
                <button
                  type="button"
                  @click="copyValue(currentDetailTicket.description)"
                  class="text-[10px] font-black uppercase text-slate-400 hover:text-[#58b347] cursor-pointer"
                >
                  Kopiuj treść
                </button>
              </div>
              <div class="text-xs sm:text-[13px] font-medium text-slate-700 whitespace-pre-wrap leading-relaxed bg-slate-50/70 border border-slate-200/60 rounded-xl p-4">
                {{ currentDetailTicket.description || 'Brak szczegółowego opisu zgłoszenia.' }}
              </div>
            </div>

            <!-- Karta 3: Diagnoza Serwisowa i Notatki Operacyjne -->
            <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-5">
              <div>
                <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
                  <h2 class="text-xs font-black uppercase tracking-widest text-[#499b3a]">Diagnoza Serwisowa EKOEN</h2>
                  <button
                    type="button"
                    @click="openDiagnose(currentDetailTicket.id || currentDetailTicket.ticket_code || currentDetailTicket.ticket_number)"
                    class="px-3 py-1.5 rounded-xl bg-[#58b347] hover:bg-[#499b3a] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  >
                    {{ currentDetailTicket.raw_diagnoza ? 'Edytuj / + Kolejna wizyta' : '+ Dodaj diagnozę' }}
                  </button>
                </div>

                <div
                  @click="openDiagnose(currentDetailTicket.id || currentDetailTicket.ticket_code || currentDetailTicket.ticket_number)"
                  class="p-4 rounded-xl border border-[#58b347]/35 bg-[#f0f7f1] text-xs font-semibold text-slate-800 whitespace-pre-wrap leading-relaxed cursor-pointer hover:bg-[#eaf5e9]/70 transition-colors"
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
                  class="w-full h-24 text-xs font-medium text-slate-700 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#58b347] p-3.5 outline-none resize-y"
                ></textarea>
              </div>
            </div>

            <!-- Karta 4: Części Zamienne (Zużycie z magazynu na górze + Kompletacje z listem przewozowym) -->
            <div class="bg-white border border-slate-200 rounded-2xl p-6 shadow-2xs space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Użyte Części i Kompletacje</h2>
                <button
                  type="button"
                  @click="openStorageOperationForTicket(currentDetailTicket)"
                  class="px-3.5 py-1.5 rounded-xl border border-[#58b347] bg-[#f0f7f1] hover:bg-[#eaf5e9] text-[#2c6623] text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                >
                  + Wydaj część z magazynu (ZUŻYCIE)
                </button>
              </div>

              <!-- 1. Nasze zużycie z magazynu -->
              <div v-if="getCombinedPartsText(currentDetailTicket)" class="p-4 rounded-xl bg-[#f0f7f1] border border-[#58b347]/35">
                <span class="inline-block px-2 py-0.5 rounded bg-[#58b347] text-white text-[9px] font-black uppercase tracking-widest mb-2">
                  Zużyte z magazynu EKOEN
                </span>
                <div class="text-xs font-mono font-bold text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {{ getCombinedPartsText(currentDetailTicket) }}
                </div>
              </div>

              <!-- 2. Wpisy z Kompletacji -->
              <div v-if="getParsedPartsBlocks(currentDetailTicket.raw_info, currentDetailTicket.req_status).length > 0" class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div
                  v-for="(blk, bIdx) in getParsedPartsBlocks(currentDetailTicket.raw_info, currentDetailTicket.req_status)"
                  :key="bIdx"
                  class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between gap-2"
                >
                  <div>
                    <span v-if="blk.status" class="inline-block px-2 py-0.5 rounded text-[9.5px] font-black uppercase border mb-2" :class="blk.statusColor">
                      {{ blk.status }}
                    </span>
                    <div
                      v-for="(ln, lIdx) in blk.lines"
                      :key="lIdx"
                      :class="ln.isIndex ? 'text-xs font-black text-slate-800 mb-1' : 'text-[11px] text-slate-600 font-medium leading-relaxed'"
                    >
                      {{ ln.text }}
                    </div>
                  </div>

                  <button
                    v-if="blk.trackingCopyVal"
                    type="button"
                    @click="copyValue(blk.trackingCopyVal)"
                    class="pt-2 border-t border-slate-200/80 text-left flex items-center justify-between gap-2 text-[11px] font-mono font-black text-sky-700 hover:text-sky-900 cursor-pointer"
                    title="Kliknij, aby skopiować numer listu przewozowego"
                  >
                    <span class="truncate">{{ blk.trackingLabel }}</span>
                    <span class="text-[9.5px] uppercase px-1.5 py-0.5 rounded bg-sky-100">Kopiuj</span>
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
            <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-4">
              <h2 class="text-xs font-black uppercase tracking-widest text-slate-500 border-b border-slate-100 pb-2.5">
                Status i Przypisanie
              </h2>

              <!-- Powody Wstępnie rozliczone (jeśli występują) -->
              <div
                v-if="getAutoTicketStatusInfo(currentDetailTicket).reasons.length > 0"
                class="p-3 rounded-xl bg-orange-50 border border-orange-200 text-[11px] font-bold text-orange-900 space-y-1"
              >
                <div class="text-[9.5px] font-black uppercase tracking-wider text-orange-600">Do pełnego zamknięcia brakuje:</div>
                <div v-for="(rsn, rIdx) in getAutoTicketStatusInfo(currentDetailTicket).reasons" :key="rIdx">• {{ rsn }}</div>
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Przypisany Serwisant</label>
                <select
                  :value="getTechName(currentDetailTicket.technician_id)"
                  @change="changeTechnician(currentDetailTicket, $event.target.value)"
                  class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#58b347] text-xs font-black text-slate-800 outline-none cursor-pointer"
                >
                  <option value="">-- Nie przypisano --</option>
                  <option v-for="tech in availableTechList" :key="tech.id || tech.name || tech" :value="tech.name || tech">
                    {{ tech.name || tech }}
                  </option>
                </select>
              </div>

              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="text-[10px] font-black uppercase tracking-wider text-slate-400">Status Roboczy Technika</label>
                  <button
                    v-if="canManageAttention && getAutoTicketStatusInfo(currentDetailTicket).operationalStatus !== 'Nowe'"
                    type="button"
                    @click="changeStatus(currentDetailTicket, 'Nowe')"
                    class="text-[9.5px] font-black uppercase text-slate-400 hover:text-red-500 cursor-pointer"
                  >
                    ↺ Cofnij do: Nowe
                  </button>
                </div>
                <select
                  :value="getAutoTicketStatusInfo(currentDetailTicket).isAuto ? getAutoTicketStatusInfo(currentDetailTicket).effectiveStatus : getAutoTicketStatusInfo(currentDetailTicket).operationalStatus"
                  @change="changeStatus(currentDetailTicket, $event.target.value)"
                  class="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#58b347] text-xs font-black text-slate-800 outline-none cursor-pointer"
                >
                  <option v-if="getAutoTicketStatusInfo(currentDetailTicket).isAuto" :value="getAutoTicketStatusInfo(currentDetailTicket).effectiveStatus" disabled>
                    {{ getAutoTicketStatusInfo(currentDetailTicket).effectiveStatus }} (Automat)
                  </option>
                  <option value="Oczekuje na części">Oczekuje na części</option>
                  <option value="Oczekuje na realizację">Oczekuje na realizację</option>
                  <option value="Wykonano">Wykonano</option>
                </select>
              </div>

              <!-- Ścieżka Axon dla zgłoszeń EKOEN -->
              <div v-if="store.activeModule === 'ekoen'" class="pt-2 border-t border-slate-100 space-y-2">
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">Powiązanie z Axon Connect</label>
                <div class="flex items-center gap-2">
                  <input
                    type="text"
                    :value="currentDetailTicket.axon_ticket_id || ''"
                    @change="saveV2AxonId(currentDetailTicket, 0, $event.target.value)"
                    placeholder="ID zlecenia AC (np. 584)..."
                    class="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#58b347] text-xs font-mono font-bold text-slate-800 outline-none"
                  />
                  <a
                    v-if="currentDetailTicket.axon_ticket_id"
                    :href="buildAxonJobUrl(currentDetailTicket.axon_ticket_id)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="h-9 px-3 rounded-xl bg-slate-900 text-white text-[10.5px] font-black flex items-center"
                  >AC ↗</a>
                </div>
              </div>
            </div>

            <!-- Panel 2: Harmonogram Wizyt -->
            <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
              <div class="flex items-center justify-between border-b border-slate-100 pb-2.5">
                <h2 class="text-xs font-black uppercase tracking-widest text-slate-500">Harmonogram Wizyt</h2>
                <span class="text-[10px] font-black text-slate-400">{{ getTicketScheduleList(currentDetailTicket).length }}</span>
              </div>

              <div v-if="getTicketScheduleList(currentDetailTicket).length > 0" class="space-y-2">
                <div
                  v-for="(ev, evIdx) in getTicketScheduleList(currentDetailTicket)"
                  :key="ev.id || evIdx"
                  class="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs"
                  :class="evIdx === 0 ? 'bg-sky-50/70 border-sky-200 text-sky-900' : 'bg-slate-50 border-slate-200 text-slate-600'"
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
            <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3">
              <h2 class="text-xs font-black uppercase tracking-widest text-slate-500 border-b border-slate-100 pb-2.5">
                Raporty PDF i Teczka Sprawy
              </h2>

              <div v-if="getRowReportInfo(currentDetailTicket, 0).reports.length > 0" class="space-y-1.5">
                <a
                  v-for="(rep, rIdx) in getRowReportInfo(currentDetailTicket, 0).reports"
                  :key="rep.pdfUrl + rIdx"
                  :href="rep.pdfUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 flex items-center justify-between gap-2 text-xs font-extrabold text-emerald-900 transition-colors"
                >
                  <span class="truncate">📄 {{ rep.fileName || rep.docType }}</span>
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
                  📷 Dodaj zdjęcie
                </button>
              </div>
            </div>

            <!-- Panel 4: Oferta Handlowa i Rozliczenie -->
            <div class="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs space-y-3.5">
              <h2 class="text-xs font-black uppercase tracking-widest text-slate-500 border-b border-slate-100 pb-2.5">
                Oferta i Rozliczenie
              </h2>

              <div>
                <span class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Oferta handlowa (sys_offers)</span>
                <TicketOfferAction
                  :ticket="currentDetailTicket"
                  :module="store.activeModule === 'ekoen' ? 'ekoen' : 'axon'"
                  :displayCode="getTicketCodeLabel(currentDetailTicket, 0)"
                  fullWidth
                  @open-offer-editor="openOfferEditorFromTicket"
                  @jump-to-offer="handleJumpToOfferFromTicket"
                />
              </div>

              <div class="pt-2 border-t border-slate-100">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Status bilingowy (sys_billings)</span>
                  <button
                    type="button"
                    @click="openSettlementFromDiagnose({ ...currentDetailTicket, __displayCode: getTicketCodeLabel(currentDetailTicket, 0) })"
                    class="px-2.5 py-0.5 rounded-lg border text-[10px] font-black uppercase cursor-pointer transition-colors"
                    :class="getRowSettlementBadge(currentDetailTicket).badgeClass"
                  >
                    {{ getRowSettlementBadge(currentDetailTicket).label }}
                  </button>
                </div>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="openSettlementFromDiagnose({ ...currentDetailTicket, __displayCode: getTicketCodeLabel(currentDetailTicket, 0) })"
                    class="flex-1 h-9 px-3 rounded-xl border border-slate-200 hover:border-[#58b347] bg-slate-50 hover:bg-[#f0f7f1] text-slate-700 hover:text-[#2c6623] text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors truncate"
                  >
                    {{ getRowSettlementBadge(currentDetailTicket).hasSettlement ? '✎ Edytuj rozliczenie' : '+ Dodaj rozliczenie' }}
                  </button>
                  <button
                    type="button"
                    @click="handleJumpToBilling({ ticket: currentDetailTicket, displayCode: getTicketCodeLabel(currentDetailTicket, 0) })"
                    class="h-9 px-3 rounded-xl border border-slate-200 hover:border-[#58b347] bg-white hover:bg-[#f0f7f1] text-slate-600 hover:text-[#2c6623] text-[11px] font-black uppercase cursor-pointer transition-colors shrink-0"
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
              class="bg-white border rounded-2xl p-5 shadow-2xs space-y-3"
              :class="getAttentionState(currentDetailTicket) === 'ACTIVE' ? 'border-red-300' : 'border-slate-200'"
            >
              <div class="flex items-center justify-between border-b border-slate-100 pb-2">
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
                  class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-red-400 text-xs font-medium text-slate-800 outline-none"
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

    <!-- Ukryty input dla szybkiego dodawania zdjęć z wiersza V2 / karty V3 -->
    <input ref="quickRowPhotoInput" type="file" accept="image/*,.pdf" multiple class="hidden" @change="handleQuickRowPhotoFiles" />

    <!-- MODAL 1: TECZKA SPRAWY (GOOGLE DRIVE) -->
    <div v-if="attachmentsModal.show" class="fixed inset-0 z-[30000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 md:p-6 animate-fadeIn" @click.self="attachmentsModal.show = false">
      <div class="relative w-full max-w-5xl bg-slate-50 rounded-[28px] overflow-hidden shadow-2xl flex flex-col h-[86vh] border border-slate-200">

        <div class="px-6 py-4 border-b border-slate-200 flex flex-wrap justify-between items-center gap-3 bg-white shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div>
              <h3 class="text-sm font-black text-slate-800 uppercase tracking-wider">
                Teczka Sprawy: {{ attachmentsModal.ticketCode || '-' }}
                <span v-if="attachmentsModal.qp" class="text-[#58b347] ml-1">({{ attachmentsModal.qp }})</span>
              </h3>
              <p class="text-[11px] font-mono text-slate-400">{{ attachmentsModal.folderName || 'Folder Google Drive' }}</p>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <button
              v-if="attachmentsModal.ticketId || attachmentsModal.ticketCode"
              type="button"
              @click="openNativeGeneratorFromCaseFolder"
              class="px-3 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              Generuj PDF +
            </button>

            <button
              type="button"
              @click="showVisitReportForm = !showVisitReportForm"
              class="px-3.5 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-[#58b347] hover:bg-[#499b3a] text-white shadow-sm transition-colors"
            >
              + Raport z wizyty
            </button>

            <div class="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
              <select v-model="genericUploadCategory" class="text-[10px] font-black uppercase tracking-wider text-slate-600 bg-slate-50 px-2.5 py-2 border-r border-slate-200 outline-none">
                <option value="[DIAGNOZA]">Diagnoza / Foto</option>
                <option value="[OFERTA]">Oferta OES</option>
                <option value="[INNE]">Inny plik</option>
              </select>
              <button
                type="button"
                :disabled="attachmentsModal.uploading"
                @click="triggerCaseGenericUpload"
                class="px-3 py-2 text-[11px] font-extrabold uppercase tracking-wider text-blue-600 hover:bg-blue-50 transition-colors disabled:opacity-50"
              >
                {{ attachmentsModal.uploading ? 'Wgrywanie...' : '+ Wgraj plik' }}
              </button>
            </div>

            <a
              v-if="attachmentsModal.stationFolderUrl"
              :href="attachmentsModal.stationFolderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 transition-colors"
            >
              Kartoteka QP ↗
            </a>

            <a
              v-if="attachmentsModal.folderUrl"
              :href="attachmentsModal.folderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white transition-colors"
            >
              Folder Zlecenia ↗
            </a>

            <button @click="attachmentsModal.show = false" class="text-slate-400 hover:text-red-500 transition-colors bg-white border border-slate-200 p-2 rounded-xl shadow-sm hover:bg-red-50 ml-1">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>

        <input ref="caseGenericFileInput" type="file" multiple class="hidden" @change="handleCaseGenericFiles" />

        <form v-if="showVisitReportForm" @submit.prevent="submitCaseVisitReport" class="px-6 py-4 bg-emerald-50/70 border-b border-emerald-200 grid grid-cols-1 md:grid-cols-5 gap-3 items-end shrink-0 animate-fadeIn">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-emerald-900 mb-1">Data wizyty *</label>
            <input type="date" v-model="visitReportForm.date" required class="w-full text-xs font-bold text-slate-700 bg-white border border-emerald-200 rounded-xl px-3 py-2 outline-none focus:border-[#58b347]" />
          </div>
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-emerald-900 mb-1">Serwisant</label>
            <select v-model="visitReportForm.tech" class="w-full text-xs font-bold text-slate-700 bg-white border border-emerald-200 rounded-xl px-3 py-2 outline-none focus:border-[#58b347]">
              <option value="">-- Wybierz --</option>
              <option v-for="tech in availableTechList" :key="tech.name || tech" :value="tech.name || tech">{{ tech.name || tech }}</option>
            </select>
          </div>
          <div class="md:col-span-2">
            <label class="block text-[10px] font-black uppercase tracking-wider text-emerald-900 mb-1">Krótka notatka / plik PDF lub foto *</label>
            <div class="flex gap-2">
              <input type="text" v-model="visitReportForm.note" placeholder="np. Wymiana kabla CCS" class="w-1/2 text-xs font-medium text-slate-700 bg-white border border-emerald-200 rounded-xl px-3 py-2 outline-none focus:border-[#58b347]" />
              <input ref="visitReportFileInput" type="file" accept=".pdf,image/*,.doc,.docx" required class="w-1/2 text-[11px] font-bold text-slate-600 bg-white border border-emerald-200 rounded-xl px-2 py-1.5" />
            </div>
          </div>
          <div class="flex gap-2">
            <button type="button" @click="showVisitReportForm = false" class="px-3 py-2 rounded-xl text-[10px] font-black uppercase bg-white border border-slate-200 text-slate-500 hover:bg-slate-100">Anuluj</button>
            <button type="submit" :disabled="attachmentsModal.uploading" class="flex-1 py-2 px-3 rounded-xl text-[10px] font-black uppercase bg-[#58b347] hover:bg-[#499b3a] text-white shadow-sm disabled:opacity-50">
              {{ attachmentsModal.uploading ? 'Zapis...' : 'Zapisz raport' }}
            </button>
          </div>
        </form>

        <div class="flex-1 w-full overflow-y-auto ticket-custom-scrollbar p-6">
          <div v-if="attachmentsModal.loading" class="p-12 text-center flex flex-col items-center justify-center h-full">
            <div class="animate-spin rounded-full h-12 w-12 border-b-4 border-[#58b347] mb-4"></div>
            <p class="text-[11px] font-bold uppercase tracking-widest text-slate-400">Pobieranie zawartości teczki z Google Drive...</p>
          </div>

          <div v-else-if="attachmentsModal.files.length === 0" class="p-16 text-center flex flex-col items-center justify-center h-full">
            <svg class="w-16 h-16 text-slate-300 mb-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            <p class="text-slate-400 font-black uppercase tracking-widest text-[12px]">Teczka sprawy jest pusta</p>
            <p class="text-slate-400 text-xs mt-1">Dodaj raport z wizyty PDF, zdjęcia z diagnozy, logi lub ofertę powyżej.</p>
          </div>

          <div v-else class="flex flex-col gap-7">
            <div v-for="group in groupedCaseFiles" :key="group.key" class="flex flex-col gap-3">
              <div class="flex items-center gap-2 border-b border-slate-200 pb-2">
                <span class="w-2.5 h-2.5 rounded-full" :style="{ backgroundColor: group.color }"></span>
                <h4 class="text-xs font-black uppercase tracking-widest text-slate-700">{{ group.title }}</h4>
                <span class="text-[10px] font-black bg-slate-200/80 text-slate-600 px-2 py-0.5 rounded-full">{{ group.items.length }}</span>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div
                  v-for="(f, fIdx) in group.items"
                  :key="f.id"
                  @click="openLightbox(f)"
                  class="bg-white border border-slate-200 rounded-2xl flex flex-col cursor-pointer hover:border-[#58b347] hover:shadow-lg transition-all group relative overflow-hidden h-52"
                >
                  <div class="w-full h-32 bg-slate-100 flex items-center justify-center overflow-hidden relative">
                    <img
                      v-if="f.mimeType && f.mimeType.includes('image')"
                      :src="`https://drive.google.com/thumbnail?id=${f.id}&sz=w400`"
                      class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div v-else class="flex flex-col items-center justify-center text-slate-400">
                      <svg class="w-10 h-10" :class="group.key === 'RAPORT' ? 'text-emerald-500' : 'text-red-500'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                      <span class="text-[9px] font-black uppercase mt-1">{{ (f.name.split('.').pop() || 'PLIK').slice(0, 6) }}</span>
                    </div>

                    <span v-if="group.key === 'RAPORT'" class="absolute top-2 left-2 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md shadow">
                      Wizyta #{{ group.items.length - fIdx }}
                    </span>

                    <div class="absolute top-2 right-2 flex gap-1 z-20" @click.stop>
                      <a
                        :href="f.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="w-7 h-7 rounded-lg bg-white/95 hover:bg-blue-600 text-slate-700 hover:text-white shadow flex items-center justify-center transition-colors"
                        title="Otwórz w nowej karcie"
                      >
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                      </a>
                    </div>
                  </div>

                  <div class="flex-1 p-3 flex flex-col justify-between border-t border-slate-100">
                    <div class="text-[11px] font-bold text-slate-700 truncate group-hover:text-[#58b347]" :title="f.name">{{ f.name }}</div>
                    <div class="flex items-center justify-between gap-2 pt-1">
                      <span class="text-[9px] font-semibold text-slate-400 truncate">{{ f.description || f.updated || '' }}</span>
                      <button
                        v-if="canDeleteRecords"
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

    <!-- MODAL 2: LIGHTBOX NA PEŁNY EKRAN Z ZOOMEM -->
    <div v-if="lightbox.show" class="fixed inset-0 z-[40000] flex items-center justify-center bg-[#1a1c23]/95 backdrop-blur-md animate-fadeIn overflow-hidden" @click.self="lightbox.show = false">
      <button @click="lightbox.show = false" class="absolute top-6 right-6 text-white hover:text-red-400 transition-colors bg-white/10 hover:bg-white/20 p-3 rounded-2xl backdrop-blur-sm shadow-sm z-50">
        <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
      </button>
      <div class="w-full h-full flex items-center justify-center p-4 md:p-8 relative" @wheel.prevent="handleZoom">
        <img v-if="lightbox.isImage" :src="`https://drive.google.com/thumbnail?id=${lightbox.fileId}&sz=w3000`" class="max-w-full max-h-full object-contain shadow-2xl transition-transform duration-100 ease-out cursor-zoom-in" :style="`transform: scale(${lightbox.zoom});`" />
        <iframe v-else :src="`https://drive.google.com/file/d/${lightbox.fileId}/preview`" class="w-full h-full max-w-[1400px] border-none rounded-xl shadow-2xl bg-white"></iframe>
      </div>
    </div>

    <!-- Powiadomienie Toast -->
    <div v-show="toast.show" class="fixed bottom-8 left-1/2 -translate-x-1/2 z-[9999] flex justify-center pointer-events-none">
      <div class="bg-[#58b347] text-white px-8 py-3.5 rounded-full shadow-[0_10px_30px_rgba(88,179,71,0.5)] flex items-center justify-center gap-3 border border-[#499b3a] transition-all duration-300">
        <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
        <span class="text-[13px] font-black uppercase tracking-widest whitespace-nowrap">{{ toast.msg }}</span>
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
      :canCreateMassAction="canAdminEditTickets"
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
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useTicketsStore, parseStationTicketCode, normalizeStationBaseQp } from '../../stores/useTicketsStore'
import { useGroupTicketsStore, isGroupActionClosed, isMaluchDone } from '../../stores/useGroupTicketsStore'
import { useStationsStore } from '../../stores/useStationsStore'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useOffersStore } from '../../stores/useOffersStore'
import { useReportsStore } from '../../stores/useReportsStore'
import { useStorageStore } from '../../stores/useStorageStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'
import { useTicketAutoStatus } from '../../composables/useTicketAutoStatus'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import TicketOfferAction from '../../common/TicketOfferAction.vue'
import TicketsList from './TicketsList.vue'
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
const ticketModuleViews = [
  { label: 'AxonConnect', value: 'axon' },
  { label: 'Ekoen', value: 'ekoen' },
  { label: 'Historia', value: 'historia' }
]
const offersStore = useOffersStore()
const reportsStore = useReportsStore()
const storageStore = useStorageStore()
const scheduleStore = useScheduleStore()
const settingsStore = useSettingsStore()
const authStore = useAuthStore()
const {
  isDark,
  canDeleteRecords,
  isTechnician,
  myTechId,
  myTechName,
  accentCssVars,
  effectWrapperClass
} = useModalIntelligence()
const { checkTicketSearch } = useSearchFilters()

const ticketReportsMap = ref({})
const { getAutoTicketStatusInfo } = useTicketAutoStatus(ticketReportsMap)

const ADMIN_ABOVE_ROLES = ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER']
const canAdminEditTickets = computed(() => {
  const role = String(authStore.user?.role || '').toUpperCase().trim()
  return ADMIN_ABOVE_ROLES.includes(role)
})

const ELEVATED_ROLES = ['DEV', 'ADMIN', 'SUPERADMIN', 'ZARZAD', 'MANAGER', 'KOORDYNATOR', '*']
const canManageAttention = computed(() => {
  const role = String(authStore.user?.role || '').toUpperCase().trim()
  return ELEVATED_ROLES.includes(role)
})

const availableTechList = computed(() =>
  scheduleStore.techList?.length > 0 ? scheduleStore.techList : (store.techList || [])
)

const isClosedTicket = (t) => {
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

store.getBaseList = () => store.tickets.filter(t => store.activeModule === 'historia' ? isClosedTicket(t) : !isClosedTicket(t))
store.duplicateIds = computed(() => {
  const activeTix = store.tickets.filter(t => !isClosedTicket(t))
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
      (t.ekoen_code && String(t.ekoen_code).toLowerCase().includes(qLow)) ||
      (t.linked_ekoen_id && String(t.linked_ekoen_id).toLowerCase().includes(qLow)) ||
      (t.axon_ticket_id && String(t.axon_ticket_id).toLowerCase().includes(qLow)) ||
      (t.offer_number && String(t.offer_number).toLowerCase().includes(qLow)) ||
      (t.offer_note && String(t.offer_note).toLowerCase().includes(qLow))
    ) {
      return true
    }
  }
  const autoInfo = getAutoTicketStatusInfo(t)
  return checkTicketSearch({ ...t, ticket_status: autoInfo.effectiveStatus }, queryStr)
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
  const hit = availableTechList.value.find(
    x => String(x.id || '').toLowerCase() === needle || String(x.name || x || '').toLowerCase() === needle
  )
  return formatAccountName(hit ? (hit.name || hit) : String(techId).trim())
}

const getStatusBadgeClass = (statusVal) => {
  const s = String(statusVal || '').toLowerCase()
  if (s === 'nowe' || s === 'nowy') return 'bg-pink-50 text-pink-700 border-pink-200'
  if (s.includes('części') || s.includes('czesci')) return 'bg-purple-50 text-purple-700 border-purple-200'
  if (s.includes('realizacj')) return 'bg-sky-50 text-sky-700 border-sky-200'
  if (s.includes('wykonano')) return 'bg-[#f0f7f1] text-[#2c6623] border-[#58b347]/40'
  if (s.includes('wstępnie') || s.includes('wstepnie')) return 'bg-orange-50 text-orange-700 border-orange-200'
  if (s.includes('rozliczone')) return 'bg-emerald-50 text-emerald-800 border-emerald-300'
  return 'bg-slate-50 text-slate-600 border-slate-200'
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

// Szybkie wgrywanie zdjęcia bezpośrednio z wiersza V2 / karty V3
const quickRowPhotoInput = ref(null)
const quickPhotoTargetTicket = ref(null)

const triggerQuickRowPhoto = (t) => {
  quickPhotoTargetTicket.value = t
  if (quickRowPhotoInput.value) {
    quickRowPhotoInput.value.value = ''
    quickRowPhotoInput.value.click()
  }
}

const handleQuickRowPhotoFiles = async (e) => {
  const files = Array.from(e.target.files || [])
  const t = quickPhotoTargetTicket.value
  if (!t || files.length === 0 || typeof google === 'undefined' || !google.script) return

  const rawQp = String(t.qp_id || t.station_id || '').trim()
  const shortQp = formatShortQp(rawQp)
  const tId = String(t.id || t.ticket_code || t.ticket_number || '').trim()
  const tCode = getTicketCodeLabel(t, 0)

  toast.value = { show: true, msg: 'Wgrywanie zdjęć do Teczki Sprawy...' }
  try {
    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file)
      const resRaw = await new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler(resolve)
          .withFailureHandler(reject)
          .uploadFileToCaseFolder({
            ticketId: tCode || tId,
            internalId: tId,
            qpId: shortQp === '-' ? '' : shortQp,
            attachmentsUrl: t.attachments_url || '',
            module: store.activeModule,
            categoryTag: '[DIAGNOZA]',
            fileName: file.name,
            mimeType: file.type || 'image/jpeg',
            base64Data: dataUrl
          })
      })
      const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
      if (res?.folderUrl) t.attachments_url = res.folderUrl
    }
    toast.value = { show: true, msg: 'Wgrano zdjęcia do Teczki Sprawy!' }
    setTimeout(() => { toast.value.show = false }, 2500)
  } catch (err) {
    toast.value = { show: true, msg: `Błąd wgrywania: ${err?.message || err}` }
    setTimeout(() => { toast.value.show = false }, 3500)
  }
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
    toast.value = { show: true, msg: `Zapisano raport PDF dla ${t.item_code || t.qp_id} (dodano do Teczki ${t.gt_number})!` }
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
const genericUploadCategory = ref('[DIAGNOZA]')
const caseGenericFileInput = ref(null)
const visitReportFileInput = ref(null)
const visitReportForm = ref({ date: '', tech: '', note: '' })

const groupedCaseFiles = computed(() => {
  const buckets = {
    RAPORT: { key: 'RAPORT', title: 'Raporty z wizyt i protokoły', color: '#10b981', items: [] },
    DIAGNOZA: { key: 'DIAGNOZA', title: 'Diagnoza, zdjęcia i logi', color: '#3b82f6', items: [] },
    OFERTA: { key: 'OFERTA', title: 'Oferty handlowe (OES)', color: '#f59e0b', items: [] },
    INNE: { key: 'INNE', title: 'Pozostałe dokumenty', color: '#64748b', items: [] }
  }
  attachmentsModal.value.files.forEach(f => {
    const cat = buckets[f.category] ? f.category : 'INNE'
    buckets[cat].items.push(f)
  })
  return Object.values(buckets).filter(g => g.items.length > 0)
})

const lightbox = ref({ show: false, fileId: null, isImage: true, zoom: 1 })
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

// --- ZARZĄDZANIE KARTĄ POJEDYNCZEGO ZGŁOSZENIA V3 ---
const currentDetailId = ref(null)
const currentDetailTicket = computed(() =>
  store.tickets.find(t => String(t.id) === String(currentDetailId.value) || String(t.ticket_code) === String(currentDetailId.value))
)

const adjacentDetailTickets = computed(() => {
  const list = v23FilteredTickets.value
  const idx = list.findIndex(t => String(t.id) === String(currentDetailId.value) || String(t.ticket_code) === String(currentDetailId.value))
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
    else if (col === 'client_contact') { valA = a.client || ''; valB = b.client || '' }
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

const handleCaseGenericFiles = async (e) => {
  const files = Array.from(e.target.files || [])
  if (files.length === 0 || typeof google === 'undefined' || !google.script) return

  attachmentsModal.value.uploading = true
  try {
    for (const file of files) {
      const dataUrl = await readFileAsDataUrl(file)
      const resRaw = await new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler(resolve)
          .withFailureHandler(reject)
          .uploadFileToCaseFolder({
            ticketId: attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId,
            internalId: attachmentsModal.value.ticketId,
            qpId: attachmentsModal.value.qp,
            attachmentsUrl: attachmentsModal.value.folderUrl || attachmentsModal.value.attachmentsUrl,
            module: store.activeModule,
            categoryTag: genericUploadCategory.value,
            fileName: file.name,
            mimeType: file.type || 'application/octet-stream',
            base64Data: dataUrl
          })
      })
      const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
      if (res && res.success) syncCaseResultToTicket(res)
    }
    toast.value = { show: true, msg: 'Wgrano pliki do teczki!' }
    setTimeout(() => { toast.value.show = false }, 2500)
  } catch (err) {
    alert('Błąd wgrywania pliku: ' + err)
  } finally {
    attachmentsModal.value.uploading = false
  }
}

const submitCaseVisitReport = async () => {
  const file = visitReportFileInput.value?.files?.[0]
  if (!file || typeof google === 'undefined' || !google.script) return

  attachmentsModal.value.uploading = true
  try {
    const dataUrl = await readFileAsDataUrl(file)
    const resRaw = await new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler(resolve)
        .withFailureHandler(reject)
        .uploadFileToCaseFolder({
          ticketId: attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId,
          internalId: attachmentsModal.value.ticketId,
          qpId: attachmentsModal.value.qp,
          attachmentsUrl: attachmentsModal.value.folderUrl || attachmentsModal.value.attachmentsUrl,
          module: store.activeModule,
          categoryTag: '[RAPORT]',
          visitDate: visitReportForm.value.date,
          visitTech: visitReportForm.value.tech,
          visitNote: visitReportForm.value.note,
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data: dataUrl
        })
    })
    const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
    if (res && res.success) {
      syncCaseResultToTicket(res)
      const newestReportFile = (res.files || []).find(f => f.category === 'RAPORT')
      if (newestReportFile?.url) {
        const repItem = {
          id: newestReportFile.id || ('man_' + Date.now()),
          docType: 'SKAN / WGRANY',
          date: visitReportForm.value.date || new Date().toISOString().slice(0, 10),
          fileName: newestReportFile.name || file.name,
          pdfUrl: newestReportFile.url,
          folderUrl: res.folderUrl || ''
        }
        handleReportCreated({
          ticketCode: attachmentsModal.value.ticketCode,
          ticketId: attachmentsModal.value.ticketId,
          reportEntry: repItem
        })
        if (typeof google !== 'undefined' && google.script?.run) {
          google.script.run.registerManualReportInSysReports({
            ticketCode: attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId,
            ticketId: attachmentsModal.value.ticketId,
            qp: attachmentsModal.value.qp,
            date: visitReportForm.value.date,
            tech: visitReportForm.value.tech,
            fileId: newestReportFile.id || '',
            fileName: newestReportFile.name || file.name,
            pdfUrl: newestReportFile.url,
            folderUrl: res.folderUrl || ''
          })
        }
      }
      showVisitReportForm.value = false
      toast.value = { show: true, msg: 'Zapisano raport z wizyty w teczce!' }
      setTimeout(() => { toast.value.show = false }, 2500)
    }
  } catch (err) {
    alert('Błąd zapisu raportu: ' + err)
  } finally {
    attachmentsModal.value.uploading = false
  }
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
  lightbox.value = { show: true, fileId: file.id, isImage: file.mimeType ? file.mimeType.includes('image') : true, zoom: 1 }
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

const handleReportCreated = ({ ticketCode, ticketId, reportEntry }) => {
  if (!reportEntry?.pdfUrl) return
  const nextMap = { ...ticketReportsMap.value }
  ;[ticketCode, ticketId].forEach(rawKey => {
    const k = String(rawKey || '').replace(/^#/, '').trim().toLowerCase()
    if (!k) return
    const list = Array.isArray(nextMap[k]) ? [...nextMap[k]] : []
    if (!list.some(x => x.pdfUrl === reportEntry.pdfUrl)) {
      list.unshift(reportEntry)
      nextMap[k] = list
    }
  })
  ticketReportsMap.value = nextMap
  reportsStore.registerLocalReportEntry([ticketCode, ticketId], reportEntry)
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
    technician_id: isTechnician.value ? (myTechId.value || myTechName.value || '') : (t.technician_id || ''),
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

const openDiagnose = (id) => {
  if (!id) return
  selectedTicketIdForDiagnose.value = id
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
    client: t?.client || (isEko ? 'EKOEN' : ''),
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
  store.activeJumpBanner = null
  store.activeModule = mod
  store.activeTabs = ['ALL']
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

const sortBy = (colId) => {
  if (currentSort.value.col === colId) currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  else { currentSort.value.col = colId; currentSort.value.dir = 'asc' }
  persistTicketsUiConfig()
}

const handleScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target
  if (scrollTop + clientHeight >= scrollHeight - 200) {
    const totalLen = settingsStore.ticketsViewMode === 'v1' ? filteredTickets.value.length : v23FilteredTickets.value.length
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

  const idx = store.tickets.findIndex(x => String(x.id) === String(ticket.id) || String(x.ticket_code) === String(ticket.ticket_code))
  if (idx > -1) {
    store.tickets[idx].ticket_status = cleanNext
    store.tickets[idx].work_status = cleanNext
  } else {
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
  ;[...(gtStore.techs || []), ...(availableTechList.value || [])].forEach((t) => {
    const nm = formatAccountName(t?.name || t)
    if (nm) s.add(nm)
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
      await gtStore.removeSingleMaluch(group.id, item.id)
      toast.value = { show: true, msg: `Usunięto stację ${item.station_qp} z akcji ${group.gt_number}.` }
      setTimeout(() => { toast.value.show = false }, 2600)
    }
  }
}

const saveNewTicket = (ticketPayload) => {
  const isEditing = Boolean(editingSingleTicket.value)
  const payload = { ...(ticketPayload || {}) }
  if (!String(payload.id || '').trim()) {
    payload.id = typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `eko_${Date.now()}_${Math.floor(Math.random() * 1000)}`
  }
  const curNum = String(payload.ticket_number || payload.ekoen_code || '').trim()
  if (!parseStationTicketCode(curNum)) {
    const generatedCode = buildNextStationCode(payload.qp_id || payload.station_id)
    payload.ticket_number = generatedCode
    payload.ekoen_code = generatedCode
  }
  store.saveTicketToBase(payload)
  closeTicketsFormModal()
  toast.value = {
    show: true,
    msg: isEditing ? `Zapisano zmiany w zgłoszeniu ${payload.ticket_number}!` : `Utworzono zgłoszenie ${payload.ticket_number}!`
  }
  setTimeout(() => { toast.value.show = false }, 3000)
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
    client_name: t?.client || (mod === 'ekoen' ? 'EKOEN' : ''),
    client_contact: [t?.contact_person || t?.contact_name, t?.contact_email, t?.contact_phone].filter(Boolean).join(' | '),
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

watch(() => settingsStore.cloudSyncVersion, () => {
  loadTicketsUiConfig()
})

let silentTicketsTimer = null

onMounted(() => {
  loadTicketsUiConfig()
  gtStore.loadTabsConfiguration(availableTechList.value)
  if (store.activeModule === 'gt') {
    gtStore.fetchGroupTickets(false)
  }
  if (store.pendingTicketJump) {
    consumePendingTicketJump()
  } else {
    store.fetchTicketsData()
    fetchReportsIndex()
  }
  gtStore.fetchGroupTickets(true)
if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData()
  if (!storageStore.parts?.length) storageStore.fetchStorageData(true)
  if (!billingsStore.billings?.length) billingsStore.fetchBillingsData(true)
  if (!offersStore.offers?.length && authStore.offerPermissions?.canViewPanel) {
    offersStore.fetchOffersData(true)
  }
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
      showAnalyticsModal.value ||
      showTabModal.value ||
      attachmentsModal.value.show ||
      lightbox.value.show ||
      confirmModal.value.show ||
      isColDropdownOpen.value ||
      Boolean(activeInlineDropId.value)

    if (!anyModalOpen) {
      store.fetchTicketsData(true)
      fetchReportsIndex()
    }
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  if (silentTicketsTimer) {
    clearInterval(silentTicketsTimer)
    silentTicketsTimer = null
  }
})
</script>

<style scoped>
.ticket-custom-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.ticket-custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.ticket-custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>