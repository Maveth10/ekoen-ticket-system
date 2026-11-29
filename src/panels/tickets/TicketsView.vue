<template>
  <div class="flex flex-col h-full bg-[#f4f6f8] relative z-10 overflow-hidden" @click="closeAllDropdowns">

    <!-- ========================================================================= -->
    <!-- WIDOK STANDARDOWY (Wersja v1) -->
    <!-- ========================================================================= -->
    <template v-if="settingsStore.ticketsViewMode === 'v1' || !settingsStore.ticketsViewMode">
      <!-- 1. UNIWERSALNE KPI (Zablokowany scroll poziomy na kontenerze głównym) -->
      <div class="flex-1 overflow-y-auto overflow-x-hidden ticket-custom-scrollbar" @scroll="handleScroll">

    <UniversalKpi 
      title="Centrum Zgłoszeń"
      subtitle="Dyspozytornia zadań operacyjnych i serwisowych."
      :views="[
        { label: 'AxonConnect', value: 'axon' },
        { label: 'Ekoen', value: 'ekoen' },
        { label: 'Historia', value: 'historia' }
      ]"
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

    <!-- 2. UNIWERSALNA WYSZUKIWARKA -->
    <UniversalSearch 
      :queries="store.searchQueriesMain"
      placeholder="Szukaj po kodzie, statusie, opisie, kliencie..."
      @add-row="store.searchQueriesMain.push({ id: 'tq_' + Date.now(), logic: 'AND', text: '' })"
      @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
    >
      <template #actions>
        <!-- Licznik Widocznych -->
        <div class="bg-slate-50 border border-slate-200/80 rounded-xl px-4 text-[11px] font-black tracking-wider uppercase text-slate-500 shadow-sm flex items-center gap-2 h-[42px] mr-2">
          <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          WIDOCZNYCH: <span class="text-[#58b347] font-black text-sm ml-1">{{ filteredTickets.length }} / {{ baseTicketsCount }}</span>
        </div>

        <!-- Przycisk Wyboru Kolumn -->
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

        <!-- Masowe Usuwanie -->
        <button v-if="selectedIds.length > 0" @click="massDelete" class="bg-red-50 text-red-600 border border-red-100 font-extrabold px-4 py-2.5 rounded-xl text-[13px] hover:bg-red-100 shadow-sm transition-all flex items-center gap-2 h-[42px]">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>
          Usuń ({{ selectedIds.length }})
        </button>

        <!-- Dodaj Nowe Zgłoszenie (Tylko dla Ekoen) -->
        <button v-if="store.activeModule === 'ekoen'" @click.stop="openAddTicketModal" class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px]">
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Nowe zgłoszenie
        </button>
      </template>
    </UniversalSearch>

    <!-- 3. ZEWNĘTRZNY KOMPONENT TABELI ZGŁOSZEŃ -->
    <TicketsList 
      ref="ticketsListRef"
      :tickets="paginatedTickets"
      :isLoading="store.isLoading"
      :visibleColumns="visibleColumns"
      :selectedIds="selectedIds"
      :currentSort="currentSort"
      :activeDropId="activeInlineDropId"
      :reportsIndex="ticketReportsMap"
      @sort="sortBy"
      @toggle-select-all="toggleSelectAll"
      @toggle-select="toggleSelectOne"
      @copy="copyValue"
      @open-attachments="openAttachmentsList"
      @open-diagnose="openDiagnose"
      @open-analytics="qp => { selectedStationQp = qp; showAnalyticsModal = true }"
      @toggle-drop="toggleInlineDrop"
      @change-status="changeStatus"
      @drag-start="idx => draggedHeaderIdx = idx"
      @drop-col="onHeaderDrop"
      @update-attention="handleUpdateAttention"
      @change-tech="changeTechnician"
      @update-axon-transfer="handleUpdateAxonTransfer"
      @update-offer="handleUpdateOffer"
      @report-created="handleReportCreated"
    />

    </div>
    </template>

        <!-- ========================================================================================================================================== -->

    <!-- ========================================================================= -->
    <!-- WIDOK ALTERNATYWNY (Wersja v2 - Master/Detail Screen) -->
    <!-- ========================================================================= -->
    <template v-else-if="settingsStore.ticketsViewMode === 'v2'">
      
      <!-- EKRAN A: GŁÓWNA LISTA ZGŁOSZEŃ -->
      <div v-if="!currentDetailTicket" class="flex flex-col h-full w-full">
        
        <!-- Pasek narzędzi V2 -->
        <div class="bg-[#115e59] text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div class="flex gap-4 w-[40%]">
            <input 
              type="text" 
              placeholder="Szukaj wszędzie (QP, klient, ID, miasto)..." 
              class="w-full px-3 py-1.5 text-sm text-slate-800 rounded bg-white border-0 outline-none placeholder-slate-400"
              :value="store.searchQueriesMain[0]?.text || ''"
              @input="(e) => { if(store.searchQueriesMain.length === 0) store.searchQueriesMain.push({id: 'sq_1', logic: 'AND', text: e.target.value}); else store.searchQueriesMain[0].text = e.target.value; }"
            >
          </div>
          <div class="flex gap-4 items-center">
            <div class="flex flex-col">
              <span class="text-[10px] text-teal-100 font-bold mb-0.5">Serwisant:</span>
              <select class="px-3 py-1.5 text-sm text-slate-800 rounded bg-white border-0 outline-none w-48">
                <option value="ALL">Wszyscy technicy</option>
                <option v-for="tech in store.techList" :key="tech" :value="tech">{{ tech }}</option>
              </select>
            </div>
            <div class="flex flex-col">
              <span class="text-[10px] text-teal-100 font-bold mb-0.5">Status roboczy:</span>
              <select class="px-3 py-1.5 text-sm text-slate-800 rounded bg-white border-0 outline-none w-48">
                <option value="ALL">Wszystkie statusy</option>
                <option value="NOWE">Nowe</option>
                <option value="W_REALIZACJI">W realizacji</option>
                <option value="WYKONANE">Wykonane</option>
              </select>
            </div>
            <div class="ml-4 text-xs font-bold text-teal-100">
              Widoczne: <span class="text-white">{{ filteredTickets.length }}</span>
            </div>
          </div>
        </div>

        <!-- Uproszczona Tabela V2 -->
        <div class="flex-1 overflow-auto bg-white custom-scrollbar">
          <table class="w-full text-left border-collapse table-fixed">
            <thead class="bg-[#115e59] text-white sticky top-0 z-10 shadow-md">
              <tr>
                <th class="py-2.5 px-4 w-[160px] text-[11px] font-bold uppercase tracking-wider border-r border-teal-700/50">Stacja QP</th>
                <th class="py-2.5 px-4 w-[240px] text-[11px] font-bold uppercase tracking-wider border-r border-teal-700/50">Klient / Miasto</th>
                <th class="py-2.5 px-4 w-[160px] text-[11px] font-bold uppercase tracking-wider border-r border-teal-700/50">Technik</th>
                <th class="py-2.5 px-4 w-[160px] text-[11px] font-bold uppercase tracking-wider border-r border-teal-700/50 text-center">Status</th>
                <th class="py-2.5 px-4 text-[11px] font-bold uppercase tracking-wider border-r border-teal-700/50">Opis Zgłoszenia</th>
                <th class="py-2.5 px-4 w-[80px] text-center text-[11px] font-bold uppercase tracking-wider">Detale</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr v-for="ticket in filteredTickets.slice(0, 100)" :key="ticket.id" 
                  class="hover:bg-slate-50 transition-colors cursor-pointer group"
                  @click="openDetailScreen(ticket)">
                
                <td class="py-3 px-4 align-top border-r border-slate-100">
                  <div class="font-black text-slate-800 text-[15px]">{{ ticket.qp_id || ticket.qp_id_full || '-' }}</div>
                  <div class="text-[10px] text-slate-500 mb-1.5 font-mono">ID: {{ ticket.id || ticket.ticket_code }}</div>
                  <span v-if="ticket.priority && ticket.priority.toLowerCase().includes('awaria')" class="inline-flex items-center justify-center bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded uppercase">Priorytet</span>
                </td>

                <td class="py-3 px-4 align-top border-r border-slate-100">
                  <div class="font-bold text-slate-800 text-xs mb-1 uppercase">{{ ticket.client || 'Brak danych klienta' }}</div>
                  <div class="text-[11px] text-slate-500">{{ ticket.city || 'Brak miasta' }}, {{ ticket.address || 'Brak adresu' }}</div>
                </td>

                <td class="py-3 px-4 align-top border-r border-slate-100">
                  <div class="font-bold text-slate-800 text-xs leading-tight mt-1">{{ ticket.technician_id || 'Nie przypisano' }}</div>
                </td>

                <td class="py-3 px-4 align-top border-r border-slate-100 text-center">
                  <div class="text-[10px] font-bold text-slate-700 border border-slate-200 rounded px-2 py-1 bg-white shadow-sm inline-block uppercase">
                    {{ ticket.ticket_status || 'NOWE' }}
                  </div>
                  <div v-if="ticket.parts_str && ticket.parts_str.length > 5" class="mt-2 text-[9px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded border border-amber-200 inline-block">Części Wymagane</div>
                </td>

                <td class="py-3 px-4 align-top border-r border-slate-100">
                  <div class="font-bold text-slate-700 text-xs mb-1 truncate">{{ ticket.title || ticket.subject }}</div>
                  <div class="text-[11px] text-slate-500 line-clamp-3">{{ ticket.description || 'Brak opisu zgłoszenia.' }}</div>
                </td>

                <td class="py-3 px-4 align-middle text-center">
                  <div class="w-8 h-8 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto group-hover:bg-[#58b347] group-hover:text-white transition-colors">
                    <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                  </div>
                </td>

              </tr>
              <tr v-if="filteredTickets.length === 0">
                <td colspan="6" class="p-8 text-center text-slate-500 font-bold">Brak wyników.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- EKRAN B: SZCZEGÓŁY KONKRETNEGO ZGŁOSZENIA (Zastępuje tabelę po kliknięciu) -->
      <div v-else class="flex flex-col h-full w-full bg-[#f4f6f8] relative z-10 overflow-auto ticket-custom-scrollbar">
        
        <!-- Pasek powrotu i nagłówek detali -->
        <div class="px-8 py-5 border-b border-slate-200 flex items-center gap-6 bg-white sticky top-0 z-20 shadow-sm shrink-0">
          <button @click="closeDetailScreen" class="bg-white border border-slate-200 text-slate-600 px-4 py-2.5 rounded-xl font-black hover:bg-slate-50 hover:text-[#58b347] hover:border-[#58b347]/50 transition-all shadow-sm flex items-center gap-2">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg> Wróć do listy
          </button>
          <div class="flex-1 flex flex-col justify-center">
            <div class="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-0.5">Zgłoszenie Serwisowe [{{ currentDetailTicket.id || currentDetailTicket.ticket_code }}]</div>
            <div class="text-xl font-black text-slate-800 leading-tight">{{ currentDetailTicket.title || currentDetailTicket.subject }}</div>
          </div>
          <div>
            <span class="inline-flex items-center justify-center bg-[#0ea5e9] text-white text-[11px] font-black px-4 py-2 rounded-lg uppercase tracking-widest shadow-sm">
              Status Axon: {{ currentDetailTicket.status || 'Brak' }}
            </span>
          </div>
        </div>
        
        <!-- Obszar dwukolumnowy ze szczegółami -->
        <div class="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          <!-- LEWA KOLUMNA: DANE I OPIS -->
          <div class="lg:col-span-2 flex flex-col gap-6">
            <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 class="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Informacje o Kliencie i Stacji</h2>
              <div class="grid grid-cols-2 gap-y-4">
                <div>
                  <span class="block text-[10px] font-bold text-slate-400 uppercase">Klient / Firma</span>
                  <span class="font-black text-slate-800 text-sm">{{ currentDetailTicket.client || 'Brak danych' }}</span>
                </div>
                <div>
                  <span class="block text-[10px] font-bold text-slate-400 uppercase">Stacja (QP)</span>
                  <span class="font-black text-blue-600 text-sm cursor-pointer hover:underline" @click="copyValue(currentDetailTicket.qp_id)">{{ currentDetailTicket.qp_id || currentDetailTicket.qp_id_full || 'Brak' }}</span>
                </div>
                <div>
                  <span class="block text-[10px] font-bold text-slate-400 uppercase">Osoba Kontaktowa</span>
                  <span class="font-bold text-slate-700 text-sm">{{ currentDetailTicket.contact_person || currentDetailTicket.contact_name || 'Brak' }}</span>
                </div>
                <div>
                  <span class="block text-[10px] font-bold text-slate-400 uppercase">Telefon / Email</span>
                  <span class="font-bold text-slate-700 text-sm">{{ currentDetailTicket.contact_phone || 'Brak telefonu' }} | {{ currentDetailTicket.contact_email || 'Brak email' }}</span>
                </div>
                <div class="col-span-2">
                  <span class="block text-[10px] font-bold text-slate-400 uppercase">Adres</span>
                  <span class="font-bold text-slate-700 text-sm">{{ currentDetailTicket.city }}, {{ currentDetailTicket.address }}</span>
                </div>
              </div>
            </div>

            <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
              <h2 class="text-xs font-black text-slate-400 uppercase tracking-widest mb-4 border-b border-slate-100 pb-2">Pełny Opis Zgłoszenia</h2>
              <p class="whitespace-pre-wrap text-sm font-medium text-slate-700 leading-relaxed">{{ currentDetailTicket.description || 'Brak opisu zgłoszenia.' }}</p>
            </div>
            
            <div v-if="currentDetailTicket.raw_diagnoza || currentDetailTicket.parts_str" class="bg-amber-50 p-6 rounded-2xl shadow-sm border border-amber-200">
              <h2 class="text-xs font-black text-amber-700 uppercase tracking-widest mb-4 border-b border-amber-200/50 pb-2 flex items-center gap-2">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>
                Diagnoza i Części
              </h2>
              <p class="whitespace-pre-wrap text-sm font-bold text-amber-900 leading-relaxed mb-4">{{ currentDetailTicket.raw_diagnoza || 'Brak wpisanej diagnozy.' }}</p>
              <div class="bg-white p-3 rounded-lg border border-amber-200/50 text-[11px] font-mono text-slate-600 whitespace-pre-wrap">{{ currentDetailTicket.parts_str || 'Brak zadysponowanych części.' }}</div>
            </div>
          </div>

          <!-- PRAWA KOLUMNA: AKCJE, NOTATKI, ZAŁĄCZNIKI -->
          <div class="flex flex-col gap-6">
            
            <!-- Akcje Operacyjne -->
            <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col gap-5">
              <h2 class="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Zarządzanie Zgłoszeniem</h2>
              
              <div>
                <label class="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Zmień Status Roboczy</label>
                <select :value="currentDetailTicket.ticket_status" @change="(e) => changeStatus(currentDetailTicket, e.target.value)" class="w-full text-xs font-black text-slate-700 border border-slate-300 rounded-lg px-3 py-2.5 bg-slate-50 shadow-sm focus:border-blue-500 focus:bg-white outline-none uppercase tracking-wider transition-colors">
                  <option value="NOWE">Nowe</option>
                  <option value="OCZEKUJE NA CZĘŚCI">Oczekuje na części</option>
                  <option value="W_REALIZACJI">W realizacji</option>
                  <option value="WYKONANO">Wykonano</option>
                  <option value="ZAKOŃCZONE">Zakończone</option>
                </select>
              </div>

              <div>
                <label class="block text-[10px] font-black text-slate-500 uppercase mb-1.5">Przypisz Serwisanta</label>
                <!-- Opcjonalnie podpinasz funkcję do Selecta, by zapisywała zmianę technika (np. handleTechChange) -->
                <select class="w-full text-xs font-black text-slate-700 border border-slate-300 rounded-lg px-3 py-2.5 bg-slate-50 shadow-sm focus:border-blue-500 focus:bg-white outline-none uppercase tracking-wider transition-colors">
                  <option value="">{{ currentDetailTicket.technician_id || 'Nie przypisano' }}</option>
                  <option v-for="tech in store.techList" :key="tech" :value="tech">{{ tech }}</option>
                </select>
              </div>

              <div class="pt-2">
                 <button @click="openDiagnose(currentDetailTicket.id || currentDetailTicket.ticket_code)" class="w-full flex items-center justify-center gap-2 border border-orange-200 bg-white hover:bg-orange-50 text-orange-600 font-black text-xs uppercase tracking-widest px-4 py-3 rounded-xl transition-all shadow-sm">
                   <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> Wystaw Części (Magazyn)
                 </button>
              </div>
            </div>

            <!-- Notatki i Załączniki -->
            <div class="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col gap-4">
              <h2 class="text-xs font-black text-slate-400 uppercase tracking-widest border-b border-slate-100 pb-2">Dokumentacja i Raporty</h2>
              <textarea placeholder="Wpisz szybką notatkę operacyjną..." class="w-full h-28 text-xs font-medium text-slate-700 rounded-xl bg-slate-50 border border-slate-200 p-3 outline-none focus:bg-white focus:border-[#58b347] focus:ring-2 focus:ring-[#58b347]/20 resize-none placeholder-slate-400 transition-all"></textarea>
              <button class="bg-slate-800 text-white hover:bg-slate-700 font-black text-xs px-4 py-2.5 rounded-lg w-full transition-colors uppercase tracking-widest">Zapisz Notatkę</button>
              
              <hr class="border-slate-100 my-1">
              
              <button @click="openAttachmentsList(currentDetailTicket.attachments_url || [])" class="w-full flex items-center justify-center gap-2 border border-[#58b347]/30 bg-[#58b347]/5 hover:bg-[#58b347]/10 text-[#499b3a] font-black text-[11px] uppercase tracking-widest px-4 py-3 rounded-xl transition-colors shadow-sm">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg> Zarządzaj Załącznikami / Zdjęciami
              </button>
            </div>

          </div>
        </div>

      </div>
    </template>

    <!-- ========================================================================================================================================== -->

    <!-- ========================================================================= -->
    <!-- WIDOK ARKUSZA (Wersja v3 - Wszystko na jednym ekranie, gęste dane) -->
    <!-- ========================================================================= -->
    <template v-else-if="settingsStore.ticketsViewMode === 'v3'">
      <div class="flex flex-col h-full w-full bg-[#f4f6f8] overflow-hidden">
        
        <!-- Sekcja Górna: Karty KPI wzorowane na zrzucie ekranu -->
        <div class="px-4 pt-4 pb-2 shrink-0 flex gap-4 overflow-x-auto custom-scrollbar">
          <!-- Żółta Karta -->
          <div class="bg-white border border-slate-200 border-l-4 border-l-amber-400 rounded-lg p-3 min-w-[200px] shadow-sm">
            <div class="text-[10px] font-black text-amber-500 uppercase tracking-widest">Wymaga Części (Suma)</div>
            <div class="text-2xl font-black text-amber-500 mt-1 leading-none">{{ tabCounts['TAB_CZY_COS_TAM'] || 0 }}</div>
            <div class="text-[9px] text-slate-400 mt-1 font-bold">Części wymagane lub status</div>
          </div>
          <!-- Niebieska Karta -->
          <div class="bg-white border border-slate-200 border-l-4 border-l-blue-500 rounded-lg p-3 min-w-[200px] shadow-sm">
            <div class="text-[10px] font-black text-blue-600 uppercase tracking-widest">Do realizacji (Priorytet)</div>
            <div class="text-2xl font-black text-blue-600 mt-1 leading-none">{{ store.tickets.filter(t => t.priority && t.priority.toLowerCase().includes('awaria')).length }}</div>
            <div class="text-[9px] text-slate-400 mt-1 font-bold">Oczekuje na realizację</div>
          </div>
          <!-- Zielona Karta -->
          <div class="bg-white border border-slate-200 border-l-4 border-l-[#58b347] rounded-lg p-3 min-w-[200px] shadow-sm">
            <div class="text-[10px] font-black text-[#58b347] uppercase tracking-widest">Zrealizowano</div>
            <div class="text-2xl font-black text-[#58b347] mt-1 leading-none">{{ store.tickets.filter(t => t.status === 'Zakończone' || t.status === 'Rozliczone').length }}</div>
            <div class="text-[9px] text-slate-400 mt-1 font-bold">Zakończone zgłoszenia</div>
          </div>
          <!-- Szara Karta -->
          <div class="bg-white border border-slate-200 border-l-4 border-l-slate-500 rounded-lg p-3 min-w-[200px] shadow-sm">
            <div class="text-[10px] font-black text-slate-600 uppercase tracking-widest">Zlecenia (Razem)</div>
            <div class="text-2xl font-black text-slate-700 mt-1 leading-none">{{ baseTicketsCount }}</div>
            <div class="text-[9px] text-slate-400 mt-1 font-bold">Aktywne w aplikacji</div>
          </div>
          <!-- Karta Techników -->
          <div class="bg-white border border-slate-200 border-l-4 border-l-teal-600 rounded-lg p-3 flex-1 min-w-[300px] shadow-sm">
            <div class="text-[10px] font-black text-teal-700 uppercase tracking-widest mb-2">Zlecenia Serwisantów (Aktywne)</div>
            <div class="flex flex-wrap gap-2">
              <!-- Dodano v-if="typeof tech === 'string'" aby zapobiec błędowi tech.split is not a function -->
              <template v-for="tech in store.techList" :key="tech">
                <span v-if="typeof tech === 'string'" class="text-[10px] font-bold text-slate-600 bg-slate-50 border border-slate-200 px-2 py-1 rounded-md flex items-center gap-1.5">
                  {{ tech.split(' ')[0] }} <span class="bg-[#115e59] text-white rounded-full px-1.5 py-0.5 text-[9px]">{{ store.tickets.filter(t => t.technician_id === tech && !isClosedTicket(t)).length }}</span>
                </span>
              </template>
            </div>
          </div>
        </div>

        <!-- Pasek Wyszukiwania v3 -->
        <div class="px-4 py-2 flex items-end gap-4 shrink-0 bg-[#f4f6f8] border-b border-slate-200">
          <div class="flex flex-col flex-1">
            <span class="text-[10px] font-black text-slate-500 mb-1">Szukaj wszędzie (QP, klient, ID, miasto):</span>
            <input 
              type="text" 
              placeholder="Wpisz np. 25034, miasto lub klienta..." 
              class="w-full px-3 py-1.5 text-sm font-bold text-slate-700 bg-white border border-[#58b347]/50 focus:border-[#58b347] focus:ring-1 focus:ring-[#58b347] rounded outline-none shadow-sm"
              :value="store.searchQueriesMain[0]?.text || ''"
              @input="(e) => { if(store.searchQueriesMain.length === 0) store.searchQueriesMain.push({id: 'sq_1', logic: 'AND', text: e.target.value}); else store.searchQueriesMain[0].text = e.target.value; }"
            >
          </div>
          <div class="flex flex-col w-56">
            <span class="text-[10px] font-black text-slate-500 mb-1">Zakres bazy:</span>
            <select class="w-full px-2 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded outline-none shadow-sm">
              <option>Szukaj wszędzie (Bieżące + Archiwum)</option>
            </select>
          </div>
          <div class="flex flex-col w-48">
            <span class="text-[10px] font-black text-slate-500 mb-1">Serwisant:</span>
            <select class="w-full px-2 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded outline-none shadow-sm">
              <option value="ALL">Wszyscy technicy</option>
              <option v-for="tech in store.techList" :key="tech" :value="tech">{{ tech }}</option>
            </select>
          </div>
          <div class="flex flex-col w-48">
            <span class="text-[10px] font-black text-slate-500 mb-1">Status roboczy:</span>
            <select class="w-full px-2 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded outline-none shadow-sm">
              <option value="ALL">Wszystkie statusy</option>
            </select>
          </div>
          <div class="text-[11px] font-black text-slate-600 mb-2 ml-2">
            Widoczne: {{ filteredTickets.length }}
          </div>
        </div>

        <!-- Tabela V3 - Styl arkusza kalkulacyjnego -->
        <div class="flex-1 overflow-auto bg-white custom-scrollbar" @scroll="handleScroll">
          <table class="w-full text-left border-collapse table-fixed min-w-[1400px]">
            <thead class="bg-[#0f4a36] text-white sticky top-0 z-10 shadow-md">
              <tr>
                <th class="py-2.5 px-3 w-[140px] text-[10px] font-black uppercase tracking-widest border-r border-[#1a654c]">STACJA QP</th>
                <th class="py-2.5 px-3 w-[220px] text-[10px] font-black uppercase tracking-widest border-r border-[#1a654c]">KLIENT / MIASTO</th>
                <th class="py-2.5 px-3 w-[120px] text-[10px] font-black uppercase tracking-widest border-r border-[#1a654c]">TECHNIK</th>
                <th class="py-2.5 px-3 w-[100px] text-[10px] font-black uppercase tracking-widest text-center border-r border-[#1a654c]">CZĘŚCI</th>
                <th class="py-2.5 px-3 w-[160px] text-[10px] font-black uppercase tracking-widest text-center border-r border-[#1a654c]">STATUS</th>
                <th class="py-2.5 px-3 w-[100px] text-[10px] font-black uppercase tracking-widest text-center border-r border-[#1a654c]">AKCJA MAG.</th>
                <th class="py-2.5 px-3 w-[120px] text-[10px] font-black uppercase tracking-widest text-center border-r border-[#1a654c]">PLANUJ / RAPORT</th>
                <th class="py-2.5 px-3 text-[10px] font-black uppercase tracking-widest border-r border-[#1a654c]">SZCZEGÓŁOWY OPIS ZGŁOSZENIA</th>
                <th class="py-2.5 px-3 w-[200px] text-[10px] font-black uppercase tracking-widest">NOTATKA I ZAŁĄCZNIKI</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
              <tr v-for="ticket in paginatedTickets" :key="ticket.id" class="bg-white hover:bg-slate-50 transition-colors align-top">
                
                <!-- Kolumna 1: Stacja QP -->
                <td class="py-3 px-3 border-r border-slate-200">
                  <div class="flex items-center gap-1.5 mb-1">
                    <span class="font-black text-slate-800 text-sm cursor-pointer hover:text-blue-600" @click="copyValue(ticket.qp_id || ticket.qp_id_full)">{{ ticket.qp_id || ticket.qp_id_full || '-' }}</span>
                    <span class="text-[8px] px-1 py-0.5 rounded font-black bg-[#58b347] text-white uppercase tracking-wider">Bieżące</span>
                  </div>
                  <div class="text-[9px] text-slate-500 mb-2 font-mono">ID: {{ ticket.id || ticket.ticket_code }}</div>
                  <div class="flex flex-col gap-1 items-start">
                    <span class="inline-flex items-center justify-center bg-[#005274] text-white text-[9px] font-black px-1.5 py-0.5 rounded">
                      <svg class="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg> AC
                    </span>
                    <span v-if="ticket.priority && ticket.priority.toLowerCase().includes('awaria')" class="inline-flex items-center justify-center bg-red-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded uppercase">
                      <svg class="w-3 h-3 mr-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg> Priorytet
                    </span>
                    <span class="inline-flex items-center justify-center bg-[#0ea5e9] text-white text-[8px] font-black px-1.5 py-0.5 rounded uppercase max-w-full truncate">
                      {{ ticket.status || 'Brak' }}
                    </span>
                  </div>
                </td>

                <!-- Kolumna 2: Klient i Miasto -->
                <td class="py-3 px-3 border-r border-slate-200">
                  <div class="font-black text-slate-800 text-xs mb-1 uppercase leading-tight">{{ ticket.client || 'Brak danych klienta' }}</div>
                  <div class="flex items-start text-[10px] font-bold text-slate-500 gap-1 mt-1">
                    <svg class="w-3 h-3 shrink-0 text-slate-400 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                    <span class="leading-tight">{{ ticket.city || 'Brak miasta' }}, {{ ticket.address || 'Brak adresu' }}</span>
                  </div>
                </td>

                <!-- Kolumna 3: Technik -->
                <td class="py-3 px-3 border-r border-slate-200">
                  <div class="font-black text-slate-800 text-xs leading-tight mt-1">{{ ticket.technician_id || 'Brak' }}</div>
                </td>

                <!-- Kolumna 4: Części (Badge) -->
                <td class="py-3 px-3 border-r border-slate-200 text-center">
                  <div class="text-[8px] font-black uppercase tracking-widest px-1.5 py-1 rounded border inline-block w-full"
                       :class="ticket.parts_str && ticket.parts_str.length > 5 ? 'border-amber-400 bg-amber-400 text-white shadow-sm' : 'border-slate-200 bg-white text-slate-400'">
                    {{ ticket.parts_str && ticket.parts_str.length > 5 ? 'Wymagane' : 'Brak' }}
                  </div>
                </td>

                <!-- Kolumna 5: Status (Wbudowany Select) -->
                <td class="py-3 px-3 border-r border-slate-200">
                  <select :value="ticket.ticket_status" @change="(e) => changeStatus(ticket, e.target.value)" class="w-full text-[10px] font-black text-slate-700 border border-slate-300 rounded px-2 py-1.5 bg-slate-50 focus:border-[#58b347] focus:bg-white outline-none uppercase tracking-wider transition-colors">
                    <option value="NOWE">Nowe</option>
                    <option value="OCZEKUJE NA CZĘŚCI">Oczekuje na części</option>
                    <option value="W_REALIZACJI">W realizacji</option>
                    <option value="WYKONANO">Wykonano</option>
                    <option value="ZAKOŃCZONE">Zakończone</option>
                  </select>
                </td>

                <!-- Kolumna 6: Akcja Mag. (Części) -->
                <td class="py-3 px-3 border-r border-slate-200 text-center">
                  <button @click="openDiagnose(ticket.id || ticket.ticket_code)" class="inline-flex w-full items-center justify-center gap-1 border border-orange-300 bg-white hover:bg-orange-50 text-orange-600 font-black text-[9px] uppercase tracking-widest px-2 py-1.5 rounded transition-colors">
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg> Części
                  </button>
                </td>

                <!-- Kolumna 7: Planuj / Raport -->
                <td class="py-3 px-3 border-r border-slate-200">
                  <div class="flex flex-col gap-1.5">
                    <button class="flex items-center justify-center gap-1.5 border border-blue-300 text-blue-600 bg-white hover:bg-blue-50 font-black text-[9px] uppercase tracking-widest px-2 py-1 rounded transition-colors w-full">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg> Planuj
                    </button>
                    <button class="flex items-center justify-center gap-1.5 border border-[#58b347]/50 text-[#499b3a] bg-white hover:bg-[#58b347]/10 font-black text-[9px] uppercase tracking-widest px-2 py-1 rounded transition-colors w-full">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg> Raport
                    </button>
                  </div>
                </td>

                <!-- Kolumna 8: Szczegółowy Opis -->
                <td class="py-3 px-3 border-r border-slate-200">
                  <div class="h-32 overflow-y-auto text-[10px] font-medium text-slate-700 custom-scrollbar pr-2 leading-relaxed border border-slate-200 rounded p-1.5 bg-slate-50/50">
                    <div class="font-mono font-bold text-[9px] text-slate-500 mb-1 border-b border-dashed border-slate-200 pb-1">
                      [TK-{{ ticket.id }}] {{ ticket.title || ticket.subject }}
                    </div>
                    <div class="mb-1.5 mt-1 leading-tight">
                      <span class="font-black text-slate-800">Klient:</span> {{ ticket.client }}<br>
                      <span class="font-black text-slate-800">Kontakt:</span> {{ ticket.contact_person || ticket.contact_name }} | {{ ticket.contact_phone }}<br>
                      <span class="font-black text-slate-800">Kat.:</span> {{ ticket.category }} | <span class="font-black text-slate-800">Prior.:</span> {{ ticket.priority }}
                    </div>
                    <div class="font-black text-slate-800 mt-2 mb-0.5">Opis zgłoszenia:</div>
                    <div class="whitespace-pre-wrap">{{ ticket.description || 'Brak opisu.' }}</div>
                  </div>
                </td>

                <!-- Kolumna 9: Notatki i Załączniki -->
                <td class="py-3 px-3">
                  <textarea placeholder="Wpisz notatkę..." class="w-full h-24 text-[10px] font-medium text-slate-700 rounded bg-[#fefce8] border border-amber-200 p-2 outline-none focus:bg-white focus:border-amber-400 resize-none mb-1.5 placeholder-slate-400"></textarea>
                  <button @click="openAttachmentsList(ticket.attachments_url || [])" class="w-full flex items-center justify-center gap-1.5 border border-orange-300 bg-white hover:bg-orange-50 text-orange-600 font-black text-[9px] uppercase tracking-widest px-2 py-1.5 rounded transition-colors shadow-sm">
                    <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg> + Dodaj zdjęcie
                  </button>
                </td>

              </tr>
              <tr v-if="filteredTickets.length === 0">
                <td colspan="9" class="p-8 text-center text-slate-500 font-bold">Brak wyników do wyświetlenia.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

        <!-- ========================================================================================================================================== -->

    <!-- MODAL 1: TECZKA SPRAWY (GOOGLE DRIVE) -->
    <div v-if="attachmentsModal.show" class="fixed inset-0 z-[30000] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 md:p-6 animate-fadeIn" @click.self="attachmentsModal.show = false">
      <div class="relative w-full max-w-5xl bg-slate-50 rounded-[28px] overflow-hidden shadow-2xl flex flex-col h-[86vh] border border-slate-200">
        
        <!-- Nagłówek Teczki -->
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

          <!-- Pasek akcji Teczki -->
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
              title="Otwórz główną kartotekę stacji QP (Dokumentacja, Oferty, wszystkie Zlecenia)"
            >
              Kartoteka QP ↗
            </a>

            <a
              v-if="attachmentsModal.folderUrl"
              :href="attachmentsModal.folderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-2 rounded-xl text-[11px] font-extrabold uppercase tracking-wider bg-slate-800 hover:bg-slate-900 text-white transition-colors"
              title="Otwórz folder tego zlecenia na Google Drive"
            >
              Folder Zlecenia ↗
            </a>

            <button @click="attachmentsModal.show = false" class="text-slate-400 hover:text-red-500 transition-colors bg-white border border-slate-200 p-2 rounded-xl shadow-sm hover:bg-red-50 ml-1">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </button>
          </div>
        </div>

        <!-- Ukryty input dla szybkiego wgrywania zdjęć / logów / ofert -->
        <input ref="caseGenericFileInput" type="file" multiple class="hidden" @change="handleCaseGenericFiles" />

        <!-- Rozwijany formularz: Dodaj Raport z wizyty -->
        <form v-if="showVisitReportForm" @submit.prevent="submitCaseVisitReport" class="px-6 py-4 bg-emerald-50/70 border-b border-emerald-200 grid grid-cols-1 md:grid-cols-5 gap-3 items-end shrink-0 animate-fadeIn">
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-emerald-900 mb-1">Data wizyty *</label>
            <input type="date" v-model="visitReportForm.date" required class="w-full text-xs font-bold text-slate-700 bg-white border border-emerald-200 rounded-xl px-3 py-2 outline-none focus:border-[#58b347]" />
          </div>
          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-emerald-900 mb-1">Serwisant</label>
            <select v-model="visitReportForm.tech" class="w-full text-xs font-bold text-slate-700 bg-white border border-emerald-200 rounded-xl px-3 py-2 outline-none focus:border-[#58b347]">
              <option value="">-- Wybierz --</option>
              <option v-for="tech in store.techList" :key="tech.name || tech" :value="tech.name || tech">{{ tech.name || tech }}</option>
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

        <!-- Zawartość Teczki -->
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
                  <!-- Podgląd miniatury lub ikony pliku -->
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

                    <!-- Odznaka numeru wizyty dla raportów -->
                    <span v-if="group.key === 'RAPORT'" class="absolute top-2 left-2 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-md shadow">
                      Wizyta #{{ group.items.length - fIdx }}
                    </span>

                    <!-- Przyciski w rogu (Otwórz w Drive / Archiwizuj) -->
                    <div class="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20" @click.stop>
                      <a :href="f.url" target="_blank" rel="noopener noreferrer" class="w-7 h-7 rounded-lg bg-white/95 hover:bg-blue-600 text-slate-700 hover:text-white shadow flex items-center justify-center transition-colors" title="Otwórz w nowej karcie">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                      </a>
                      <button type="button" @click="archiveCaseFile(f)" class="w-7 h-7 rounded-lg bg-white/95 hover:bg-red-600 text-red-600 hover:text-white shadow flex items-center justify-center transition-colors" title="Przenieś do _ARCHIWUM_USUNIETE">
                        <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>
                      </button>
                    </div>
                  </div>

                  <!-- Opis pliku -->
                  <div class="flex-1 p-3 flex flex-col justify-between border-t border-slate-100">
                    <div class="text-[11px] font-bold text-slate-700 truncate group-hover:text-[#58b347]" :title="f.name">{{ f.name }}</div>
                    <div class="flex items-center justify-between text-[9px] font-semibold text-slate-400">
                      <span class="truncate">{{ f.description || f.updated || '' }}</span>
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
      :show="showAddTicketModal" :prefilledQp="prefilledQp"
      @close="showAddTicketModal = false" @save="saveNewTicket"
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

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue' 
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useBillingsStore } from '../../stores/useBillingsStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useSearchFilters } from '../../composables/useSearchFilters'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'

import UniversalKpi from '../../common/UniversalKpi.vue'
import UniversalSearch from '../../common/UniversalSearch.vue'
import TicketsList from './TicketsList.vue'

import UniversalTabModal from '../../common/UniversalTabModal.vue'
import ConfirmModal from '../../common/ConfirmModal.vue'
import TicketsFormModal from '../../modals/TicketsFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'
import DiagnoseModal from '../../modals/DiagnoseModal.vue'
import SettlementModal from '../../modals/SettlementModal.vue'

const store = useTicketsStore()
const billingsStore = useBillingsStore()
const settingsStore = useSettingsStore()
const { checkTicketSearch } = useSearchFilters()

const isClosedTicket = (t) => {
  const check = (str) => {
    const lower = String(str || '').toLowerCase()
    if (
      lower.includes('zakończ') || lower.includes('close') || lower.includes('done') ||
      lower.includes('zrobione') || lower.includes('zamknięt') || lower.includes('anulowan') || lower.includes('cancel')
    ) {
      return true
    }
    if (
      (lower.includes('rozliczone') || lower.includes('poprawione')) &&
      !lower.includes('nierozliczone') &&
      !lower.includes('wstępnie') &&
      !lower.includes('wstepnie')
    ) {
      return true
    }
    return false
  }
  return check(t.status) || check(t.ticket_status) || check(t.settlement_status)
}

// Przygotowanie do użycia SmartKpiFilters
store.getBaseList = () => store.tickets.filter(t => store.activeModule === 'historia' ? isClosedTicket(t) : !isClosedTicket(t))
store.duplicateIds = computed(() => {
  const activeTix = store.tickets.filter(t => !isClosedTicket(t))
  const qpCounts = {}
  activeTix.forEach(t => { 
    const statId = t.qp_id || t.station_id || ''
    if(statId) qpCounts[statId] = (qpCounts[statId] || 0) + 1
  })
  return Object.keys(qpCounts).filter(id => qpCounts[id] > 1)
})

const checkTicketSearchExtended = (t, queryStr) => {
  const raw = String(queryStr || '').trim()
  const upper = raw.toUpperCase()

  if (upper === 'ATTENTION:OPEN') {
    const st = String(t.attention_status || '').toUpperCase().trim()
    return st === 'ACTIVE' || st === 'LATER' || t.requires_attention === true || t.requires_attention === 'TAK'
  }
  if (upper === 'RAPORT:BRAK') {
    const workSt = String(t.ticket_status || '').toLowerCase()
    const sysSt = String(t.status || '').toUpperCase()
    const isDone = workSt.includes('wykonano') || workSt.includes('rozlicz')
    const hasReport = Boolean(t.report_url || t.raport_url || sysSt.includes('REPORT') || sysSt.includes('CLOSED'))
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
  return checkTicketSearch(t, queryStr)
}

// === UŻYCIE NOWEGO, INTELIGENTNEGO COMPOSABLE ===
const { filteredBaseList, tabCounts, evaluateQueries } = useSmartKpiFilters(store, checkTicketSearchExtended)

const baseTicketsCount = computed(() => store.getBaseList().length)

const currentPage = ref(1)
const itemsPerPage = 50
const isColDropdownOpen = ref(false)
const activeInlineDropId = ref(null)
const selectedIds = ref([])
const currentSort = ref({ col: null, dir: 'asc' })
const toast = ref({ show: false, msg: '' })

const attachmentsModal = ref({
  show: false,
  loading: false,
  uploading: false,
  ticketId: '',
  ticketCode: '',
  qp: '',
  tech: '',
  attachmentsUrl: '',
  folderName: '',
  folderUrl: '',
  stationFolderUrl: '',
  files: []
})
const showVisitReportForm = ref(false)
const genericUploadCategory = ref('[DIAGNOZA]')
const caseGenericFileInput = ref(null)
const visitReportFileInput = ref(null)
const visitReportForm = ref({ date: '', tech: '', note: '' })

const RAPORT_GENERATOR_BASE = 'https://script.google.com/a/macros/ekoen.pl/s/AKfycbyutQBrnhgc86izuiNHx1OSJqJMevrPrDd-IVs36IRZ_PsIMnuxggiAcsVvdi09Rv8/exec'

const caseGeneratorUrl = computed(() => {
  if (!attachmentsModal.value.ticketCode && !attachmentsModal.value.qp) return ''
  return `${RAPORT_GENERATOR_BASE}?qp=${encodeURIComponent(attachmentsModal.value.qp || '')}&ticketId=${encodeURIComponent(attachmentsModal.value.ticketCode || '')}${attachmentsModal.value.tech ? '&tech=' + encodeURIComponent(attachmentsModal.value.tech) : ''}`
})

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
const modalForm = ref({ name: "", color: "#58b347", iconPreviewBase64: "", selectedIconName: "" })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: "", onConfirm: null })

const showAddTicketModal = ref(false)
const prefilledQp = ref('')
const showAnalyticsModal = ref(false)
const selectedStationQp = ref('')
const showDiagnoseModal = ref(false)
const selectedTicketIdForDiagnose = ref(null)

const showSettlementModal = ref(false)
const selectedTicketIdForSettlement = ref(null)

// --- ZARZĄDZANIE EKRANEM DETALI (Tylko dla trybu V2) ---
const currentDetailId = ref(null)
const currentDetailTicket = computed(() => store.tickets.find(t => t.id === currentDetailId.value || t.ticket_code === currentDetailId.value))

const openDetailScreen = (ticket) => {
  currentDetailId.value = ticket.id || ticket.ticket_code
}
const closeDetailScreen = () => {
  currentDetailId.value = null
}
// -------------------------------------------------------

const ticketsListRef = ref(null)
const ticketReportsMap = ref({})

// Kompaktowe szerokości dopasowane pod ekran FHD/laptop (opis elastyczny 'auto', prawe przyciski zawsze widoczne)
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

const visibleColumns = computed(() => columns.value.filter(c => c.visible))

// Aplikujemy tylko sortowanie. Filtry KPI i szukajka są wbudowane w filteredBaseList
const filteredTickets = computed(() => {
  let base = [...filteredBaseList.value]
  
  if (currentSort.value.col) {
    base.sort((a, b) => {
      let valA = '', valB = ''
      const col = currentSort.value.col
      if (col === 'station') { valA = a.qp_id || a.station_id || ''; valB = b.qp_id || b.station_id || ''; }
      else if (col === 'tech_parts') { valA = a.technician_id || ''; valB = b.technician_id || ''; }
      else if (col === 'code') { valA = a.ticket_code || a.ticket_number || a.id || ''; valB = b.ticket_code || b.ticket_number || b.id || ''; }
      else if (col === 'used_parts') { valA = String(a.raw_info || '') + String(a.req_status || ''); valB = String(b.raw_info || '') + String(b.req_status || ''); }
      else if (col === 'diagnoza') { valA = String(a.raw_diagnoza || '') + String(a.notes || ''); valB = String(b.raw_diagnoza || '') + String(b.notes || ''); }
      else if (col === 'client_contact') { valA = a.client || ''; valB = b.client || ''; }
      else if (col === 'audit') {
        const getRank = (item) => {
          const st = String(item.attention_status || '').toUpperCase()
          if (st === 'ACTIVE' || item.requires_attention === true || item.requires_attention === 'TAK') return '1'
          if (st === 'LATER') return '2'
          if (st === 'DONE') return '3'
          return '4'
        }
        valA = getRank(a); valB = getRank(b);
      }
      else { valA = a[col] || ''; valB = b[col] || ''; }

      valA = String(valA).toLowerCase(); valB = String(valB).toLowerCase()
      if (valA < valB) return currentSort.value.dir === 'asc' ? -1 : 1
      if (valA > valB) return currentSort.value.dir === 'asc' ? 1 : -1
      return 0
    })
  }
  return base
})

const paginatedTickets = computed(() => filteredTickets.value.slice(0, currentPage.value * itemsPerPage))


// === NOWA FUNKCJA ZARZĄDZAJĄCA MULTI-SELECTEM Z ZACHOWANIEM REAKTYWNOŚCI ===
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
  attachmentsModal.value.files = res.files || []
  attachmentsModal.value.folderName = res.folderName || ''
  attachmentsModal.value.folderUrl = res.folderUrl || ''
  attachmentsModal.value.stationFolderUrl = res.stationFolderUrl || ''

  const key = String(attachmentsModal.value.ticketId || attachmentsModal.value.ticketCode || '').trim()
  const idx = store.tickets.findIndex(t =>
    String(t.id || '').trim() === key ||
    String(t.ticket_code || '').trim() === key ||
    String(t.ticket_number || '').trim() === key
  )
  if (idx > -1) {
    if (res.reportUrl !== undefined) store.tickets[idx].report_url = res.reportUrl
    if (res.folderUrl) store.tickets[idx].attachments_url = res.folderUrl
  }
}

const openAttachmentsList = (ticketOrUrl) => {
  showVisitReportForm.value = false

  // Obsługa przekazanego obiektu zgłoszenia (Teczka Sprawy)
  if (ticketOrUrl && typeof ticketOrUrl === 'object' && !Array.isArray(ticketOrUrl)) {
    const t = ticketOrUrl
    const rawQp = String(t.qp_id || t.station_id || '').trim()
    const shortQp = rawQp.includes('-') ? rawQp.split('-').slice(0, 2).join('-') : rawQp
    const tId = String(t.id || t.ticket_code || t.ticket_number || '').trim()
    const tCode = String(t.ticket_code || t.ticket_number || t.id || '').trim()

    attachmentsModal.value = {
      show: true,
      loading: true,
      uploading: false,
      ticketId: tId,
      ticketCode: tCode,
      qp: shortQp,
      tech: t.technician_id || '',
      attachmentsUrl: t.attachments_url || '',
      folderName: '',
      folderUrl: t.attachments_url || '',
      stationFolderUrl: '',
      files: []
    }

    visitReportForm.value = {
      date: new Date().toISOString().slice(0, 10),
      tech: t.technician_id || '',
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

  // Fallback dla starych wywołań z URL-em lub tablicą
  attachmentsModal.value = {
    show: true, loading: !Array.isArray(ticketOrUrl), uploading: false,
    ticketId: '', ticketCode: 'Załączniki', qp: '', tech: '', attachmentsUrl: '',
    folderName: '', folderUrl: typeof ticketOrUrl === 'string' ? ticketOrUrl : '',
    stationFolderUrl: '',
    files: Array.isArray(ticketOrUrl) ? ticketOrUrl : []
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
  if (!confirm(`Przenieść plik "${file.name}" do podfolderu _ARCHIWUM_USUNIETE?`)) return
  if (typeof google === 'undefined' || !google.script) return

  attachmentsModal.value.loading = true
  google.script.run
    .withSuccessHandler((resRaw) => {
      const res = typeof resRaw === 'string' ? JSON.parse(resRaw) : resRaw
      if (res && res.success) {
        syncCaseResultToTicket(res)
        toast.value = { show: true, msg: 'Przeniesiono plik do archiwum' }
        setTimeout(() => { toast.value.show = false }, 2500)
      }
      attachmentsModal.value.loading = false
    })
    .withFailureHandler(() => { attachmentsModal.value.loading = false })
    .archiveFileInCaseFolder({
      ticketId: attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId,
      internalId: attachmentsModal.value.ticketId,
      attachmentsUrl: attachmentsModal.value.folderUrl || attachmentsModal.value.attachmentsUrl,
      module: store.activeModule,
      fileId: file.id
    })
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
      store.activeModule = localStore.active_module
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

const fetchReportsIndex = () => {
  if (typeof google === 'undefined' || !google.script?.run) return
  google.script.run
    .withSuccessHandler((resStr) => {
      try {
        const res = typeof resStr === 'string' ? JSON.parse(resStr) : resStr
        if (res?.success && res.byKey) {
          ticketReportsMap.value = res.byKey
        }
      } catch (_) {}
    })
    .withFailureHandler(() => {})
    .getTicketReportsIndex()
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
}

const openNativeGeneratorFromCaseFolder = () => {
  const code = attachmentsModal.value.ticketCode || attachmentsModal.value.ticketId
  attachmentsModal.value.show = false
  if (ticketsListRef.value && typeof ticketsListRef.value.openReportGeneratorByCode === 'function') {
    ticketsListRef.value.openReportGeneratorByCode(code)
  }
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
  store.saveTicketToBase(updatedTicket)

  const cleanTicket = { ...updatedTicket }
  delete cleanTicket.parts_operations
  delete cleanTicket.parts_array
  delete cleanTicket.from_diagnose

  const idx = store.tickets.findIndex(x =>
    String(x.id).toLowerCase() === String(cleanTicket.id).toLowerCase() ||
    (cleanTicket.ticket_code && String(x.ticket_code || '').toLowerCase() === String(cleanTicket.ticket_code).toLowerCase())
  )
  if (idx > -1) {
    store.tickets[idx] = cleanTicket
  }

  showDiagnoseModal.value = false
  toast.value = { show: true, msg: 'Zapisano diagnozę i zaktualizowano magazyn!' }
  setTimeout(() => { toast.value.show = false }, 3000)
}

const openSettlementFromDiagnose = (payload) => {
  showDiagnoseModal.value = false
  
  let ticketId = null
  let t = null
  
  if (typeof payload === 'object' && payload !== null) {
    ticketId = payload.id || payload.ticket_code
    t = payload
  } else {
    ticketId = payload
    const reqId = String(ticketId).toLowerCase().trim()
    t = store.tickets.find(x => String(x.id).toLowerCase().trim() === reqId || String(x.ticket_code).toLowerCase().trim() === reqId)
  }

  if (t) {
    const tIdx = store.tickets.findIndex(x => String(x.id) === String(t.id) || String(x.ticket_code) === String(t.ticket_code))
    if (tIdx > -1) store.tickets[tIdx] = t

    const reqId = String(t.id).toLowerCase().trim()
    const reqCode = String(t.ticket_code || t.id).toLowerCase().trim()
    const existsInBillings = billingsStore.billings.find(b => String(b.id).toLowerCase() === reqId || String(b.ticket_id).toLowerCase() === reqCode)
    
    if (!existsInBillings) {
      billingsStore.billings.unshift({
        ...JSON.parse(JSON.stringify(t)),
        billing_state: 'PRE_SETTLED', 
        ticket_status: 'Wstępnie rozliczone',
        status: 'Wstępnie rozliczone',
        total_eur: 0,
        saved_data: {
          raw_diagnoza: t.raw_diagnoza,
          notes: t.notes,
          parts_str: t.parts_str
        }
      })
    } else {
      existsInBillings.saved_data = existsInBillings.saved_data || {}
      existsInBillings.saved_data.raw_diagnoza = t.raw_diagnoza
      existsInBillings.saved_data.notes = t.notes
    }
  }

  selectedTicketIdForSettlement.value = ticketId
  setTimeout(() => {
    showSettlementModal.value = true
  }, 150)
}

const saveSettlement = (payload) => {
  showSettlementModal.value = false
  const tIdx = store.tickets.findIndex(t => String(t.id) === String(payload.raw_id) || String(t.ticket_code) === String(payload.raw_id))
  if (tIdx > -1) {
    store.tickets[tIdx].ticket_status = payload.ticket_status
    store.tickets[tIdx].status = payload.ticket_status
    store.tickets[tIdx].saved_data = JSON.parse(JSON.stringify(payload))
    toast.value = { show: true, msg: `Przekazano zgłoszenie do księgowości!` }
    setTimeout(() => { toast.value.show = false }, 3000)
  }
}

const switchModule = (mod) => {
  store.activeModule = mod
  store.activeTabs = ['ALL']
  currentPage.value = 1
  persistTicketsUiConfig()
  store.fetchTicketsData()
  fetchReportsIndex()
}

const sortBy = (colId) => {
  if (currentSort.value.col === colId) currentSort.value.dir = currentSort.value.dir === 'asc' ? 'desc' : 'asc'
  else { currentSort.value.col = colId; currentSort.value.dir = 'asc' }
  persistTicketsUiConfig()
}

const handleScroll = (e) => {
  const { scrollTop, scrollHeight, clientHeight } = e.target
  if (scrollTop + clientHeight >= scrollHeight - 200) {
    if (filteredTickets.value.length > currentPage.value * itemsPerPage) currentPage.value++
  }
}

const toggleSelectAll = () => {
  if (selectedIds.value.length === filteredTickets.value.length) selectedIds.value = []
  else selectedIds.value = filteredTickets.value.map(t => t.id)
}

const toggleSelectOne = (id) => {
  if (selectedIds.value.includes(id)) selectedIds.value = selectedIds.value.filter(x => x !== id)
  else selectedIds.value.push(id)
}

const changeStatus = (ticket, newStatus) => {
  activeInlineDropId.value = null
  
  const safePlainTicket = JSON.parse(JSON.stringify(ticket))
  safePlainTicket.ticket_status = newStatus
  
  if (['Zakończone', 'Rozliczone', 'Wykonano', 'Wstępnie rozliczone'].includes(newStatus)) {
    safePlainTicket.status = newStatus
  }

  const idx = store.tickets.findIndex(x => String(x.id) === String(ticket.id) || String(x.ticket_code) === String(ticket.ticket_code))
  if (idx > -1) {
    store.tickets[idx].ticket_status = newStatus
    if (['Zakończone', 'Rozliczone', 'Wykonano', 'Wstępnie rozliczone'].includes(newStatus)) {
      store.tickets[idx].status = newStatus
    }
  }

  store.saveTicketToBase(safePlainTicket)
  
  toast.value = { show: true, msg: newStatus ? `Status: ${newStatus}` : 'Wyczyszczono status' }
  setTimeout(() => { toast.value.show = false }, 2500)
}

const changeTechnician = (ticket, newTechName) => {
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
  confirmModal.value = {
    show: true, message: `Czy na pewno chcesz usunąć ${selectedIds.value.length} zgłoszeń?`,
    onConfirm: () => {
      selectedIds.value.forEach(id => store.deleteTicketFromBase(id))
      selectedIds.value = []
    }
  }
}

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const openAddTicketModal = () => {
  prefilledQp.value = ''
  showAddTicketModal.value = true
}

const saveNewTicket = (ticketPayload) => {
  store.saveTicketToBase(ticketPayload)
  showAddTicketModal.value = false
  toast.value = { show: true, msg: 'Utworzono zgłoszenie!' }
  setTimeout(() => { toast.value.show = false }, 3000)
}

const openNewTabModal = () => {
  editingTabId.value = null
  modalForm.value = { name: "", color: "#58b347", iconPreviewBase64: "", selectedIconName: "" }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter !== 'CUSTOM') return
  editingTabId.value = tab.id
  modalForm.value = { name: tab.name, color: tab.color, iconPreviewBase64: tab.icon, selectedIconName: "" }
  searchQueriesModal.value = tab.customQueries ? JSON.parse(JSON.stringify(tab.customQueries)) : [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const confirmDeleteTab = (id) => {
  confirmModal.value = {
    show: true, message: "Usunąć ten filtr (zakładkę)?",
    onConfirm: () => {
      store.kpiTabs = store.kpiTabs.filter(t => t.id !== id)
      if (store.activeTabs && store.activeTabs.includes(id)) {
          store.activeTabs = store.activeTabs.filter(tabId => tabId !== id);
          if (store.activeTabs.length === 0) store.activeTabs = ['ALL']; 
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
    store.kpiTabs.push({ id: "TAB_" + Date.now(), name: form.name, filter: "CUSTOM", color: form.color, icon: form.iconPreviewBase64, customQueries: JSON.parse(JSON.stringify(validQ)) })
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

const saveUserConfig = () => {
  store.saveTabsConfiguration()
  persistTicketsUiConfig()
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadTicketsUiConfig()
})

let silentTicketsTimer = null

onMounted(() => {
  loadTicketsUiConfig()
  store.fetchTicketsData()
  fetchReportsIndex()
  window.addEventListener('keydown', handleKeydown)

  silentTicketsTimer = setInterval(() => {
    const anyModalOpen =
      showAddTicketModal.value ||
      showDiagnoseModal.value ||
      showSettlementModal.value ||
      showAnalyticsModal.value ||
      showTabModal.value ||
      attachmentsModal.value.show ||
      lightbox.value.show ||
      confirmModal.value.show ||
      isColDropdownOpen.value ||
      Boolean(activeInlineDropId.value)

    if (!anyModalOpen) {
      store.fetchTicketsData()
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