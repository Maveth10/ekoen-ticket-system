<template>
  <div class="flex flex-col h-full bg-[#f4f6f8] relative z-10 overflow-y-auto custom-scrollbar" @click="closeAllDropdowns" @scroll="handleStorageScroll">
    
    <!-- AKTUALNY WIDOK (Wersja 1) -->
    <template v-if="settingsStore.warehouseViewMode === 'v1'">
      <!-- GÓRNA SEKCJA: KPI i WYSZUKIWARKA -->
      <div class="shrink-0">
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
              <input type="number" min="0" max="99" v-model.number="store.lowStockThreshold" @click.stop @change="saveUserConfig" class="w-6 text-center font-black text-xs text-red-600 bg-transparent border-b border-red-200 hover:border-red-400 py-0 focus:outline-none shadow-none shrink-0 appearance-none m-0 transition-colors" title="Zmień limit" />
              <p class="text-[10px] font-black uppercase tracking-widest pointer-events-none shrink-0" :class="tabCounts[tab.id] > 0 ? 'text-red-400' : 'text-slate-400'">)</p>
            </div>
            <p class="text-3xl font-black pointer-events-none" :class="tabCounts[tab.id] > 0 ? 'text-red-600 animate-pulse' : 'text-slate-800'">{{ tabCounts[tab.id] }}</p>
          </div>
        </template>
      </UniversalKpi>

      <UniversalSearch 
        :queries="store.searchQueriesMain"
        placeholder="Szukaj części po nazwie, kodzie lub kategorii..."
        @add-row="store.searchQueriesMain.push({ id: 'sq_' + Date.now(), logic: 'AND', text: '' })"
        @remove-row="(id) => store.searchQueriesMain = store.searchQueriesMain.filter(q => q.id !== id)"
      >
        <template #actions>
          <div class="bg-slate-50 border border-slate-200/80 rounded-xl px-4 text-[11px] font-black tracking-wider uppercase text-slate-500 shadow-sm flex items-center gap-2 h-[42px] mr-2">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
            WIDOCZNYCH: <span class="text-[#58b347] font-black text-sm ml-1">{{ visibleCount }} / {{ store.activeModule === 'logs' ? store.logs.length : store.parts.length }}</span>
          </div>

          <button v-if="store.activeModule !== 'logs'" @click.stop="openAddPartModal(null)" class="bg-[#58b347] text-white font-extrabold px-5 py-2.5 rounded-xl text-[13px] hover:bg-[#499b3a] shadow-md shadow-[#58b347]/20 transition-all flex items-center gap-2 h-[42px]">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg> Nowa Część
          </button>
        </template>
      </UniversalSearch>
    </div>

    <!-- DOLNA SEKCJA -->
    <div class="px-8 pt-6 pb-8 w-full flex items-stretch gap-6 relative">
      
      <!-- SZKIELET ŁADOWANIA (Tylko przy absolutnie pustej bazie na start) -->
      <div v-if="store.isLoading && store.parts.length === 0 && store.logs.length === 0" class="w-full flex gap-6">
        <div class="flex-1 flex flex-col gap-3">
          <div class="w-full bg-white border border-slate-100 rounded-2xl p-4 shadow-sm animate-pulse flex flex-col gap-4" v-for="n in 5" :key="n">
             <div class="h-10 bg-slate-200 rounded-xl w-full"></div>
          </div>
        </div>
        <div class="w-[360px] xl:w-[420px] shrink-0 bg-white border border-slate-100 rounded-2xl p-4 shadow-sm animate-pulse"></div>
      </div>

      <!-- WŁAŚCIWY INTERFEJS PO ZAŁADOWANIU DANYCH -->
      <template v-else>
        <!-- LEWA KOLUMNA (TABELA CENTRALNA/MOBILNA) -->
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

        <!-- WIDOK: HISTORIA ZMIAN (LOGI — PRZEFILTROWANE I STRONICOWANE) -->
        <div v-if="store.activeModule === 'logs'" class="w-full bg-white/95 backdrop-blur-sm border border-slate-200/80 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col h-max overflow-hidden flex-1">
          <div class="p-5 border-b border-slate-100/60 flex justify-between items-center bg-white shrink-0 sticky top-0 z-20">
            <h2 class="font-bold text-sm text-slate-800 uppercase tracking-widest">Rejestr Operacji Magazynowych</h2>
            <span class="text-[11px] font-black font-mono text-slate-400">Wyświetlono: {{ paginatedLogs.length }} / {{ filteredLogs.length }}</span>
          </div>
          <div class="flex-1 overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50/80 backdrop-blur-sm border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-widest sticky top-0 z-10">
                <tr>
                  <th class="px-6 py-4 w-1/6">Data operacji</th>
                  <th class="px-6 py-4 w-1/6">Typ</th>
                  <th class="px-6 py-4 w-1/3">Asortyment (SKU)</th>
                  <th class="px-6 py-4 w-1/12 text-center">Ilość</th>
                  <th class="px-6 py-4 w-1/6">Lokalizacja / Technik</th>
                  <th class="px-6 py-4 w-1/4">Szczegóły / Zlecenie</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100/60 text-xs">
                <tr v-for="(log, lIdx) in paginatedLogs" :key="log.id || lIdx" class="hover:bg-slate-50/80 transition-colors">
                  
                  <td class="px-6 py-4 text-[11px] font-bold text-slate-400 font-mono whitespace-nowrap uppercase tracking-wider">
                    {{ formatLogDate(log.date || log.created_at || log.timestamp) }}
                  </td>
                  
                  <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-[9px] font-bold px-2.5 py-1 rounded-md border uppercase tracking-widest"
                          :class="{
                            'border-[#58b347]/50 text-[#499b3a] bg-[#58b347]/10': normalizeOpType(log.operation_type) === 'DOSTAWA',
                            'border-blue-300 text-blue-600 bg-blue-50': normalizeOpType(log.operation_type) === 'PRZESUNIĘCIE',
                            'border-orange-300 text-orange-600 bg-orange-50': normalizeOpType(log.operation_type) === 'ZUŻYCIE',
                            'border-slate-300 text-slate-600 bg-slate-100': !['DOSTAWA', 'PRZESUNIĘCIE', 'ZUŻYCIE'].includes(normalizeOpType(log.operation_type))
                          }">
                      {{ normalizeOpType(log.operation_type) }}
                    </span>
                  </td>
                  
                  <td class="px-6 py-4">
                    <div class="text-slate-800 font-bold text-sm leading-tight">{{ getPartName(log.part_sku || log.sku || log.part_id) }}</div>
                    <div class="text-[10px] font-bold text-slate-400 font-mono mt-1 uppercase tracking-wider">{{ log.part_sku || log.sku || log.part_id || '-' }}</div>
                  </td>
                  
                  <td class="px-6 py-4 font-bold text-slate-800 text-center text-sm tabular-nums">
                    {{ log.quantity }} <span class="font-bold text-[9px] text-slate-400 uppercase">{{ getPartUnit(log.part_sku || log.sku || log.part_id) }}</span>
                  </td>
                  
                  <td class="px-6 py-4 text-xs font-bold text-slate-700">
                    {{ formatLogRoute(log) }}
                  </td>

                  <td class="px-6 py-4 text-xs">
                    <div v-if="log.ticket_id || log.ticket_code" class="text-[10px] font-bold font-mono text-orange-600 bg-orange-50 border border-orange-200 px-2 py-0.5 rounded w-max mb-1">
                      {{ log.ticket_id || log.ticket_code }}
                    </div>
                    <div class="text-slate-500 font-medium leading-relaxed max-w-xs">{{ log.notes || '' }}</div>
                  </td>

                </tr>
                <tr v-if="filteredLogs.length === 0">
                  <td colspan="6" class="text-center p-12 text-slate-400 font-bold">Brak operacji spełniających kryteria wyszukiwania.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- PRAWY PANEL (Szczegóły - Widoczny tylko poza logami) -->
        <div v-show="store.activeModule !== 'logs'" class="w-[360px] xl:w-[420px] shrink-0 relative">
          <div class="sticky top-6 flex flex-col bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden transition-all" style="height: calc(100vh - 120px);">  

            <template v-if="!activePartDetails">
                <div class="flex flex-col items-center justify-center h-full p-8 text-center text-slate-400 bg-slate-50/50">
                  <div class="w-16 h-16 bg-white border border-[#58b347]/20 rounded-2xl shadow-sm flex items-center justify-center text-[#58b347] mb-4">
                    <svg class="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                  </div>
                  <p class="text-sm font-bold text-slate-600">Szczegóły elementu</p>
                  <p class="mt-2 text-xs font-medium max-w-[200px] leading-relaxed">Najedź kursorem na część na liście, aby zobaczyć stany na oddziałach i w autach. Kliknij wiersz, aby go zablokować.</p>
                </div>
            </template>
              
            <template v-else>
                <div class="flex flex-col h-full bg-white relative">
                  <div class="p-8 border-b border-slate-100 bg-slate-50/50 shrink-0 flex flex-col justify-center items-center text-center">
                    <div class="absolute top-4 right-4 flex items-center gap-2">
                      <button @click="openAddPartModal(activePartDetails)" class="text-slate-400 hover:text-[#58b347] bg-white border border-slate-200 p-2 rounded-xl shadow-sm transition-colors" title="Edytuj Część">
                         <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
                      </button>
                    </div>
                    <div class="w-12 h-12 bg-white rounded-xl border border-[#58b347]/20 shadow-sm flex items-center justify-center text-[#58b347] mb-4">
                      <svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                    </div>
                    <div class="text-[9px] font-extrabold text-[#58b347] uppercase tracking-widest mb-2">{{ activePartDetails.category || 'Inne' }}</div>
                    <h2 class="text-[15px] font-black text-slate-900 leading-snug px-4">{{ activePartDetails.name }}</h2>
                    <div class="text-[10px] font-bold font-mono text-slate-500 bg-white border border-slate-200 px-4 py-1.5 rounded-full uppercase tracking-wider mt-4 shadow-sm">{{ activePartDetails.id_sku || activePartDetails.sku }}</div>
                  </div>

                  <div class="p-6 border-b border-slate-100 shrink-0 bg-white grid grid-cols-2 gap-2 text-center">
                    <div class="border border-slate-200 rounded-xl p-2 bg-slate-50">
                      <p class="text-[9px] font-extrabold text-slate-400 uppercase tracking-widest mb-1">Magazyn Centralny</p>
                      <p class="text-lg font-black text-slate-800">{{ parseInt(activePartDetails.zg_stock) || 0 }}</p>
                    </div>
                    <div class="border border-red-200 rounded-xl p-2 bg-red-50">
                      <p class="text-[9px] font-extrabold text-red-400 uppercase tracking-widest mb-1">Zużyte łącznie</p>
                      <p class="text-lg font-black text-red-600">{{ parseInt(activePartDetails.used_stock) > 0 ? parseInt(activePartDetails.used_stock) : '-' }}</p>
                    </div>
                  </div>

                  <div class="flex-1 overflow-y-auto bg-slate-50/50 custom-scrollbar">
                    <div class="px-6 py-4 bg-slate-50 text-[10px] font-extrabold text-slate-400 uppercase border-b border-slate-100 tracking-widest sticky top-0 z-10 shadow-sm">Zapas w autach ({{ totalMobileStock }} szt.):</div>
                    <div class="flex flex-col">
                      <div v-if="mobileBreakdown.length === 0" class="p-8 text-center text-xs font-bold text-slate-400">Brak wyposażenia u techników.</div>
                      <div v-else v-for="mob in mobileBreakdown" :key="mob.techId" class="flex items-start justify-between px-6 py-4 hover:bg-slate-50 transition-colors border-b border-slate-100 last:border-none">
                        <div class="flex items-center gap-3">
                          <div class="w-10 h-10 rounded-[12px] text-white font-black text-sm flex items-center justify-center shadow-sm shrink-0" :style="`background-color: ${mob.color}`">{{ getInitials(mob.techName) }}</div>
                          <div class="flex flex-col text-[11px] font-black text-slate-800 uppercase tracking-widest leading-tight">
                            <span>{{ mob.firstName }}</span>
                            <span>{{ mob.lastName }}</span>
                          </div>
                        </div>
                        <div class="flex flex-col items-end gap-2">
                          <div class="text-[12px] font-black text-slate-700 bg-white border border-slate-200 px-3 py-1 rounded-xl shadow-sm">
                            {{ mob.qty }} <span class="text-[9px] uppercase text-slate-400 font-bold">{{ activePartDetails.unit || 'szt.' }}</span>
                          </div>
                          <!-- ZMIANA PRZYCISKÓW W PRAWYM PANELU -->
                          <div class="flex gap-1.5 mt-1">
                             <button @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'PRZESUNIĘCIE', mob.techId, 'ZG')" class="text-[9px] font-extrabold border border-[#58b347]/30 bg-white text-[#499b3a] px-2.5 py-1.5 rounded-lg hover:bg-[#58b347]/10 shadow-sm uppercase tracking-widest flex items-center gap-1 transition-colors">
                                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M17 3v18"/><path d="m21 7-4-4-4 4"/><path d="M7 21V3"/><path d="m3 17 4 4 4-4"/></svg> ZWRÓĆ
                             </button>
                             <button @click.stop="openMovementModal((activePartDetails.id_sku || activePartDetails.sku), 'ZUŻYCIE', mob.techId, null)" class="text-[9px] font-extrabold border border-[#58b347]/30 bg-white text-[#499b3a] px-2.5 py-1.5 rounded-lg hover:bg-[#58b347]/10 shadow-sm uppercase tracking-widest flex items-center gap-1 transition-colors">
                                <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg> ZUŻYCIE
                             </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
            </template>
          </div>
        </div>
      </template>
    </div> <!-- Zakończenie <div class="px-8 pt-6 pb-8..."> -->
    </template> <!-- Zakończenie głównego v-if dla widoku v1 -->

<!-- ================================================================================================================================================ -->


    <!-- ========================================================================= -->
    <!-- ALTERNATYWNY WIDOK MAGAZYNU (Wersja v2 - Układ Skonsolidowany) -->
    <!-- ========================================================================= -->
    <div v-else class="flex flex-col h-full bg-[#f4f6f8] relative z-10 overflow-hidden w-full">
      
      <!-- NAGŁÓWEK V2 (Zastępuje UniversalKpi w tym trybie) -->
      <div class="px-8 pt-8 pb-4 shrink-0 bg-[#f4f6f8]">
        <h1 class="text-2xl font-black text-slate-900 tracking-tight">Magazyn Części & Ewidencja (EEP / Własne)</h1>
        
        <!-- Pasek zakładek nawigacyjnych v2 (Akcje Szybkie) -->
        <div class="flex items-center gap-2 mt-6">
          <button class="px-4 py-2 text-xs font-bold rounded-lg border border-[#58b347]/30 bg-[#58b347]/10 text-[#499b3a] transition-colors flex items-center gap-2 shadow-sm">
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
            Stan Magazynu & Wydanie
          </button>
          <button @click="openMovementModal('', 'ZUŻYCIE', '', '')" class="px-4 py-2 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            Zużycie na zleceniu (QP)
          </button>
          <button @click="openAddPartModal(null)" class="px-4 py-2 text-xs font-bold rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors flex items-center gap-2 shadow-sm">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            Przyjęcie dostawy
          </button>
        </div>
      </div>

      <!-- OBSZAR ROBOCZY V2 (Tabela Skonsolidowana + Dziennik) -->
      <div class="px-8 pb-8 flex-1 flex flex-col gap-6 overflow-hidden">
        
        <!-- Główna Tabela Magazynu -->
        <div class="flex-1 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
          
          <!-- Pasek narzędzi tabeli -->
          <div class="px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
            <div>
              <h2 class="text-sm font-black text-slate-800 flex items-center gap-2">
                <svg class="w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
                Stan Magazynowy Skonsolidowany
              </h2>
              <p class="text-[10px] font-bold text-slate-400 mt-0.5">Wszystkie części z EEP i Magazynu Centralnego. Wartości 0 oznaczone na czerwono.</p>
            </div>
            
            <div class="flex items-center gap-3">
              <div class="relative">
                <input type="text" placeholder="Szukaj kodu lub nazwy..." class="pl-9 pr-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-lg w-64 focus:outline-none focus:border-blue-500 transition-colors">
                <svg class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              </div>
              <select class="py-2 pl-3 pr-8 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg appearance-none outline-none focus:border-blue-500">
                <option>Wszystkie źródła</option>
                <option>Tylko EEP</option>
                <option>Tylko Własne</option>
              </select>
              <select class="py-2 pl-3 pr-8 text-xs font-bold text-slate-600 bg-white border border-slate-200 rounded-lg appearance-none outline-none focus:border-blue-500">
                <option>Wszystkie stany</option>
                <option>Na wyczerpaniu</option>
                <option>Dostępne</option>
              </select>
            </div>
          </div>

          <!-- Tabela z poziomym scrollem, jeśli dużo techników -->
          <div class="flex-1 overflow-auto custom-scrollbar">
            <table class="w-full text-left border-collapse min-w-[1200px]">
              <thead class="bg-white sticky top-0 z-10 shadow-[0_1px_2px_rgba(0,0,0,0.05)] text-[10px] font-black text-slate-500 uppercase tracking-wider">
                <tr>
                  <th class="py-3 px-4 w-16 text-center border-b border-slate-200">Źródło</th>
                  <th class="py-3 px-4 w-40 border-b border-slate-200">Indeks</th>
                  <th class="py-3 px-4 border-b border-slate-200">Nazwa części</th>
                  <th class="py-3 px-4 w-24 text-center border-b border-slate-200 bg-slate-50">Magazyn<br>Centralny (ZG)</th>
                  <!-- Dynamiczni technicy w nagłówku -->
                  <th v-for="tech in store.techs" :key="tech.id" class="py-3 px-3 w-20 text-center border-b border-slate-200 leading-tight">
                    {{ tech.name.split(' ')[0] }}<br>{{ tech.name.split(' ').slice(1).join(' ') }}
                  </th>
                  <th class="py-3 px-4 w-28 text-center border-b border-slate-200 bg-slate-50">Suma w<br>obiegu</th>
                  <th class="py-3 px-4 w-24 text-center border-b border-slate-200">Akcja</th>
                </tr>
              </thead>
              <tbody class="text-[11px] font-bold divide-y divide-slate-100">
                <tr v-for="part in filteredParts" :key="part.id" class="hover:bg-slate-50 transition-colors">
                  <td class="py-3 px-4 text-center">
                    <span class="text-[9px] px-1.5 py-0.5 rounded border border-[#58b347]/30 text-[#499b3a] bg-[#58b347]/10">EEP</span>
                  </td>
                  <td class="py-3 px-4 text-slate-500 font-mono tracking-wider">{{ part.id_sku || part.sku }}</td>
                  <td class="py-3 px-4 text-slate-800 leading-tight pr-8">{{ part.name }}</td>
                  
                  <td class="py-3 px-4 text-center text-sm font-black bg-slate-50/50" :class="(parseInt(part.zg_stock)||0) === 0 ? 'text-red-500' : 'text-[#499b3a]'">
                    <span v-if="(parseInt(part.zg_stock)||0) === 0" class="inline-block px-2 rounded bg-red-50 border border-red-100 text-[11px] py-0.5">0</span>
                    <span v-else>{{ parseInt(part.zg_stock) || 0 }}</span>
                  </td>
                  
                  <td v-for="tech in store.techs" :key="tech.id" class="py-3 px-3 text-center">
                     <span v-if="(parseInt(part[tech.name])||0) === 0" class="inline-block px-1.5 rounded bg-red-50 border border-red-100 text-red-500 font-black text-[10px]">0</span>
                     <span v-else class="text-[#499b3a] font-black text-sm">{{ parseInt(part[tech.name]) || 0 }}</span>
                  </td>
                  
                  <td class="py-3 px-4 text-center bg-slate-50/50">
                    <div class="inline-flex items-center gap-1 border border-amber-200 bg-amber-50 text-amber-700 px-2.5 py-1 rounded font-black text-xs">
                      {{ (parseInt(part.zg_stock)||0) + store.techs.reduce((sum, t) => sum + (parseInt(part[t.name])||0), 0) }}
                      <span class="text-[9px] font-bold uppercase text-amber-600/70">{{ part.unit || 'szt.' }}</span>
                    </div>
                  </td>
                  
                  <td class="py-3 px-4 text-center">
                    <button @click="openMovementModal(part.id_sku || part.sku)" class="text-[9px] uppercase tracking-widest font-black text-white bg-teal-600 hover:bg-teal-700 px-3 py-1.5 rounded flex items-center justify-center gap-1.5 mx-auto transition-colors shadow-sm">
                      <svg class="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m21 16-4 4-4-4"/><path d="M17 20V4"/><path d="m3 8 4-4 4 4"/><path d="M7 4v16"/></svg> Prześlij
                    </button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Dolny Dziennik Operacji (Zintegrowany) -->
        <div class="h-64 shrink-0 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
          <div class="px-6 py-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50 shrink-0">
            <svg class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <h3 class="text-xs font-black text-slate-700 uppercase tracking-widest">Dziennik Operacji Magazynowych (Ostatnie 50)</h3>
          </div>
          <div class="flex-1 overflow-auto custom-scrollbar">
            <table class="w-full text-left border-collapse table-fixed">
              <thead class="bg-white sticky top-0 shadow-[0_1px_0_rgba(0,0,0,0.05)] text-[9px] font-black text-slate-500 uppercase tracking-wider">
                <tr>
                  <th class="py-2.5 px-4 w-[110px] border-b border-slate-100">Data</th>
                  <th class="py-2.5 px-4 w-[110px] border-b border-slate-100">Operacja</th>
                  <th class="py-2.5 px-4 w-[60px] text-center border-b border-slate-100">Źródło</th>
                  <th class="py-2.5 px-4 border-b border-slate-100">Indeks & Nazwa</th>
                  <th class="py-2.5 px-4 w-[60px] text-center border-b border-slate-100">Ilość</th>
                  <th class="py-2.5 px-4 w-[150px] border-b border-slate-100">Wydający</th>
                  <th class="py-2.5 px-4 w-[150px] border-b border-slate-100">Odbiorca</th>
                  <th class="py-2.5 px-4 w-[110px] border-b border-slate-100">Zlecenie</th>
                </tr>
              </thead>
              <tbody class="text-[10px] font-bold divide-y divide-slate-50">
                <tr v-for="log in store.logs.slice(0, 50)" :key="log.id" class="hover:bg-slate-50/50 transition-colors">
                  <td class="py-2 px-4 text-slate-400 font-mono">{{ log.date ? new Date(log.date).toLocaleString('pl-PL') : '-' }}</td>
                  <td class="py-2 px-4">
                    <span class="px-2 py-0.5 rounded text-white uppercase tracking-wider"
                          :class="{
                            'bg-teal-500': log.operation_type === 'DOSTAWA',
                            'bg-blue-500': log.operation_type === 'PRZESUNIĘCIE',
                            'bg-orange-500': log.operation_type === 'ZUŻYCIE',
                            'bg-slate-500': !['DOSTAWA', 'PRZESUNIĘCIE', 'ZUŻYCIE'].includes(log.operation_type)
                          }">
                      {{ log.operation_type }}
                    </span>
                  </td>
                  <td class="py-2 px-4 text-center">
                    <span class="px-1.5 py-0.5 rounded border border-[#58b347]/30 text-[#499b3a] bg-[#58b347]/10">EEP</span>
                  </td>
                  <td class="py-2 px-4">
                    <div class="truncate w-full" :title="getPartName(log.part_sku)">
                       <span class="text-slate-800 font-black">{{ log.part_sku }}</span> <span class="text-slate-500 font-medium">- {{ getPartName(log.part_sku) }}</span>
                    </div>
                  </td>
                  <td class="py-2 px-4 text-center text-slate-800 font-black text-sm">{{ log.quantity }}</td>
                  <!-- Poniżej wywołujemy funkcję formatLocation, aby omijało surowe identyfikatory -->
                  <td class="py-2 px-4 text-slate-600 break-words">{{ log.operation_type === 'DOSTAWA' ? 'Dostawca Zewnętrzny' : (formatLocation(log.technician_id).split('➔')[0] || formatLocation(log.technician_id)) }}</td>
                  <td class="py-2 px-4 text-slate-600 break-words">{{ log.operation_type === 'ZUŻYCIE' ? 'Klient (Montaż)' : (formatLocation(log.technician_id).split('➔')[1] || formatLocation(log.technician_id)) }}</td>
                  <td class="py-2 px-4 text-orange-500 font-mono truncate">{{ log.ticket_id || '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>

    <!-- ================================================================================================================================================ -->


    <!-- POWIADOMIENIE TOAST -->
    <div v-show="toast.show" class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[9999] bg-[#58b347] text-white px-8 py-3.5 rounded-full shadow-[0_10px_30px_rgba(88,179,71,0.5)] flex items-center justify-center gap-3 border border-[#499b3a] transition-all duration-300">
      <svg class="w-5 h-5 shrink-0 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="text-[13px] font-black uppercase tracking-widest whitespace-nowrap">{{ toast.msg }}</span>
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

    <!-- MODAL TWORZENIA / EDYCJI (ASORTYMENT/FLOTA) -->
    <StorageFormModal 
      :show="showAddPartModal"
      :isEditing="!!partToEditData"
      :initialData="partToEditData"
      @close="closeAddPartModal"
      @save="handleSavePart"
    />

    <!-- MODAL RUCHÓW MAGAZYNOWYCH -->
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
import { useStorageStore } from '../../stores/useStorageStore'
import { useSettingsStore } from '../../stores/useSettingsStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useSmartKpiFilters } from '../../composables/useSmartKpiFilters'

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

const logsPage = ref(1)
const LOGS_PER_PAGE = 80

const toast = ref({ show: false, msg: '' })
const showTabModal = ref(false)
const editingTabId = ref(null)
const modalForm = ref({ name: "", color: "#58b347", iconPreviewBase64: "", selectedIconName: "" })
const searchQueriesModal = ref([{ id: 'd_' + Date.now(), logic: 'AND', text: '' }])
const confirmModal = ref({ show: false, message: "", onConfirm: null })

const showToast = (msg, duration = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, duration)
}

// --- SŁOWNIKI O(1) DLA ASORTYMENTU I LOKALIZACJI / TECHNIKÓW ---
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

// Połączona, żywa lista otwartych zgłoszeń z innych zakładek do modala zużycia części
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
  partToEditData.value = part ? JSON.parse(JSON.stringify(part)) : null
  showAddPartModal.value = true
}

const closeAddPartModal = () => {
  showAddPartModal.value = false
  partToEditData.value = null
}

const openMovementModal = (sku = '', defaultType = 'PRZESUNIĘCIE', from = '', to = '') => {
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

// --- POMOCNICZE FUNKCJE O(1) DLA WIDOKU HISTORII (LOGÓW) ---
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

// --- NATYCHMIASTOWY (OPTYMISTYCZNY) ZAPIS DO BAZY BEZ MROŻENIA EKRANU ---
const resolveStockFieldForLoc = (locKey) => {
  const k = String(locKey || '').trim()
  if (!k) return ''
  if (k === 'ZG') return 'zg_stock'
  if (k === 'WA' || k === 'WAW') return 'warsaw_stock'
  const tech = techsLookupMap.value.get(k.toLowerCase())
  return tech ? tech.name : k
}

const handleSavePart = (payload) => {
  closeAddPartModal()

  // Natychmiastowa aktualizacja lokalna (0ms)
  const key = String(payload.id_sku || payload.sku || payload.id || '').trim().toLowerCase()
  const existingIdx = (store.parts || []).findIndex(p =>
    (p.id && payload.id && String(p.id) === String(payload.id)) ||
    (key && (String(p.id_sku || '').toLowerCase() === key || String(p.sku || '').toLowerCase() === key))
  )

  const updatedList = [...(store.parts || [])]
  if (existingIdx > -1) {
    updatedList[existingIdx] = { ...updatedList[existingIdx], ...payload }
  } else {
    updatedList.unshift({
      id: payload.id || ('part_' + Date.now()),
      zg_stock: 0,
      warsaw_stock: 0,
      used_stock: 0,
      ...payload
    })
  }
  store.parts = updatedList
  showToast('Asortyment zapisany!')

  if (typeof google !== 'undefined' && google.script?.run) {
    google.script.run
      .withSuccessHandler(() => loadAllStorageData(true))
      .withFailureHandler((err) => {
        loadAllStorageData(true)
        alert('Błąd podczas zapisywania w arkuszu: ' + (err?.message || err))
      })
      .savePartToBase(payload)
  }
}

const handleSaveMovement = (payload) => {
  showMovementModal.value = false

  // Optymistyczne przeliczenie stanów i dopisanie logu (0ms)
  const skuRaw = payload.part_sku || payload.sku || payload.part_id || ''
  const qty = Math.max(0, parseInt(payload.quantity ?? payload.qty, 10) || 0)
  const opNorm = normalizeOpType(payload.operation_type || payload.type)
  const srcRaw = payload.source || payload.from || ''
  const dstRaw = payload.destination || payload.to || ''

  if (skuRaw && qty > 0) {
    const pIdx = (store.parts || []).findIndex(p =>
      String(p.id_sku || p.sku || p.id).trim().toLowerCase() === String(skuRaw).trim().toLowerCase()
    )
    if (pIdx > -1) {
      const copyPart = { ...store.parts[pIdx] }
      const srcField = resolveStockFieldForLoc(srcRaw)
      const dstField = resolveStockFieldForLoc(dstRaw)

      if (opNorm === 'DOSTAWA' && dstField) {
        copyPart[dstField] = (parseInt(copyPart[dstField], 10) || 0) + qty
      } else if (opNorm === 'PRZESUNIĘCIE') {
        if (srcField) copyPart[srcField] = Math.max(0, (parseInt(copyPart[srcField], 10) || 0) - qty)
        if (dstField) copyPart[dstField] = (parseInt(copyPart[dstField], 10) || 0) + qty
      } else if (opNorm === 'ZUŻYCIE') {
        if (srcField) copyPart[srcField] = Math.max(0, (parseInt(copyPart[srcField], 10) || 0) - qty)
        copyPart.used_stock = (parseInt(copyPart.used_stock, 10) || 0) + qty
      }

      const nextParts = [...store.parts]
      nextParts[pIdx] = copyPart
      store.parts = nextParts
    }

    const locCombined = opNorm === 'PRZESUNIĘCIE' && srcRaw && dstRaw
      ? `${srcRaw} -> ${dstRaw}`
      : (srcRaw || dstRaw || payload.technician_id || '')

    store.logs = [
      {
        id: 'log_temp_' + Date.now(),
        date: new Date().toISOString(),
        operation_type: opNorm,
        part_sku: skuRaw,
        quantity: qty,
        technician_id: locCombined,
        source: srcRaw,
        destination: dstRaw,
        ticket_id: payload.ticket_id || '',
        notes: payload.notes || ''
      },
      ...(store.logs || [])
    ]
  }

  showToast('Operacja zapisana i przeliczona!')

  if (typeof google !== 'undefined' && google.script?.run) {
    google.script.run
      .withSuccessHandler(() => loadAllStorageData(true))
      .withFailureHandler((err) => {
        loadAllStorageData(true)
        alert('Błąd zapisu operacji: ' + (err?.message || err))
      })
      .saveStorageOperation(payload)
  }
}

// Pełne wyszukiwanie O(1) po częściach ORAZ po logach (uwzględnia nazwę części z SKU, nazwisko technika, zlecenie i notatki)
const checkStorageSearch = (item, queryText) => {
  const q = String(queryText || '').toLowerCase().trim()
  if (!q) return true

  const skuRef = item.part_sku || item.id_sku || item.sku || item.part_id || ''
  const resolvedPartName = item.name || (skuRef ? getPartName(skuRef) : '')
  const resolvedLoc = item.technician_id ? formatLocation(item.technician_id) : ''

  const superString = [
    resolvedPartName,
    skuRef,
    item.category,
    item.serial_number,
    item.operation_type,
    normalizeOpType(item.operation_type),
    resolvedLoc,
    item.source,
    item.destination,
    item.ticket_id,
    item.ticket_code,
    item.notes
  ].filter(Boolean).join(' | ').toLowerCase()

  return superString.includes(q)
}

store.getBaseList = () => store.activeModule === 'logs' ? store.logs : store.parts
store.duplicateIds = []
const { evaluateQueries } = useSmartKpiFilters(store, checkStorageSearch)

const visibleKpiTabs = computed(() => {
  if (!store.kpiTabs) return []
  if (store.activeModule === 'logs') {
    return store.kpiTabs.filter(t => t.id !== 'LOW_STOCK')
  }
  return store.kpiTabs
})

const evaluateStorageTab = (item, tab) => {
  if (tab.filter === 'ALL') return true

  if (tab.filter === 'LOW_STOCK') {
    const threshold = store.lowStockThreshold !== undefined ? Number(store.lowStockThreshold) : 3
    if (store.activeModule === 'mobile') {
      const techNames = (store.techs || []).map(t => t.name)
      const totalInField = techNames.reduce((sum, tn) => sum + (parseInt(item[tn]) || 0), 0)
      return totalInField > 0 && totalInField <= threshold
    }
    return (parseInt(item.zg_stock) || 0) <= threshold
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
        const techNames = (store.techs || []).map(t => t.name)
        counts[tab.id] = partsToCount.filter(p => {
          const sum = techNames.reduce((acc, tn) => acc + (parseInt(p[tn]) || 0), 0)
          return sum > 0 && sum <= threshold
        }).length
      } else {
        counts[tab.id] = partsToCount.filter(p => (parseInt(p.zg_stock) || 0) <= threshold).length
      }
      return
    }

    const activeTabsIds = store.activeTabs || ['ALL']
    const activeTabObjs = activeTabsIds.filter(id => id !== 'ALL' && id !== 'LOW_STOCK').map(id => store.kpiTabs.find(t => t.id === id)).filter(Boolean)
    let simulatedGroup = [...activeTabObjs, tab]
    simulatedGroup = simulatedGroup.filter((value, index, self) => index === self.findIndex((t) => t.id === value.id))

    const filtered = searchFilteredBase.filter(item => simulatedGroup.every(t => evaluateStorageTab(item, t)))

    if (store.activeModule === 'mobile') {
      const techNames = (store.techs || []).map(t => t.name)
      counts[tab.id] = filtered.filter(p => techNames.some(tn => (parseInt(p[tn]) || 0) > 0)).length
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

const filteredParts = computed(() => {
  if (store.activeModule === 'logs') return []
  return getBaseFilteredItems(false)
})

const filteredLogs = computed(() => {
  if (store.activeModule !== 'logs') return []
  return getBaseFilteredItems(true)
})

const paginatedLogs = computed(() =>
  filteredLogs.value.slice(0, logsPage.value * LOGS_PER_PAGE)
)

const handleStorageScroll = (e) => {
  if (store.activeModule !== 'logs') return
  const t = e.target
  if (t.scrollTop + t.clientHeight >= t.scrollHeight - 220) {
    if (filteredLogs.value.length > logsPage.value * LOGS_PER_PAGE) {
      logsPage.value++
    }
  }
}

const visibleCount = computed(() => {
  if (store.activeModule === 'logs') return filteredLogs.value.length
  if (store.activeModule === 'mobile') {
    const techNames = (store.techs || []).map(t => t.name)
    return filteredParts.value.reduce((sum, p) => sum + techNames.reduce((tSum, tn) => tSum + (parseInt(p[tn]) || 0), 0), 0)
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
        const qty = parseInt(p[tech.name]) || 0
        if (qty > 0) {
          if (!allMobileItemsMap.has(p.id)) {
            allMobileItemsMap.set(p.id, { ...p, stockOverride: qty })
          } else {
            allMobileItemsMap.get(p.id).stockOverride += qty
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

    ;(store.techs || []).forEach(tech => {
      const items = filteredParts.value
        .filter(p => (parseInt(p[tech.name]) || 0) > 0)
        .map(p => ({ ...p, stockOverride: parseInt(p[tech.name]) || 0 }))

      groups.push({
        id: tech.id,
        name: tech.name,
        color: tech.zone_color || tech.color || '#94a3b8',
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

// --- SYNCHRONIZACJA PREFERENCJI MAGAZYNU Z CHMURĄ (sys_users) ---
const loadStorageUiConfig = () => {
  try {
    const saved = JSON.parse(localStorage.getItem('EKOEN_STORAGE_UI')) || {}
    if (saved.active_module) store.activeModule = saved.active_module
    if (saved.low_stock_threshold !== undefined) store.lowStockThreshold = Number(saved.low_stock_threshold)
    if (Array.isArray(saved.active_tabs) && saved.active_tabs.length > 0) store.activeTabs = saved.active_tabs
    if (Array.isArray(saved.expanded_zg)) store.expandedCategoriesZG = saved.expanded_zg
    if (Array.isArray(saved.expanded_mobile)) store.expandedCategoriesMobile = saved.expanded_mobile
    if (Array.isArray(saved.storage_tabs) && saved.storage_tabs.length > 0) store.kpiTabs = saved.storage_tabs
  } catch (_) {}
}

const persistStorageUiConfig = () => {
  try {
    const payload = {
      active_module: store.activeModule || 'zg_central',
      low_stock_threshold: store.lowStockThreshold !== undefined ? Number(store.lowStockThreshold) : 3,
      active_tabs: store.activeTabs || ['ALL'],
      expanded_zg: store.expandedCategoriesZG || [],
      expanded_mobile: store.expandedCategoriesMobile || [],
      storage_tabs: store.kpiTabs || []
    }
    settingsStore.syncModuleState('storageUi', payload, 'EKOEN_STORAGE_UI')
  } catch (_) {}
}

const toggleCategory = (id) => {
  const targetArr = store.activeModule === 'zg_central' ? store.expandedCategoriesZG : store.expandedCategoriesMobile
  if (targetArr) {
    const idx = targetArr.indexOf(id)
    if (idx > -1) targetArr.splice(idx, 1)
    else targetArr.push(id)
    localStorage.setItem(`EKOEN_EXPANDED_${store.activeModule}`, JSON.stringify(targetArr))
    persistStorageUiConfig()
  }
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
    const qty = parseInt(activePartDetails.value[tech.name]) || 0
    if (qty > 0) {
      const nameParts = tech.name.trim().split(/\s+/)
      breakdown.push({
        techId: tech.id,
        techName: tech.name,
        firstName: nameParts[0] || '',
        lastName: nameParts.slice(1).join(' ') || '',
        color: tech.zone_color || tech.color || '#58b347',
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
  persistStorageUiConfig()
  loadAllStorageData(true)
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
  modalForm.value = { name: "", color: "#58b347", iconPreviewBase64: "", selectedIconName: "" }
  searchQueriesModal.value = [{ id: 'd_' + Date.now(), logic: 'AND', text: '' }]
  showTabModal.value = true
}

const editTab = (tab) => {
  if (tab.filter === 'ALL' || tab.filter === 'LOW_STOCK') return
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

const executeConfirm = () => {
  if (confirmModal.value.onConfirm) confirmModal.value.onConfirm()
  confirmModal.value.show = false
}

const saveUserConfig = () => {
  store.saveTabsConfiguration()
  persistStorageUiConfig()
}

watch(() => settingsStore.cloudSyncVersion, () => {
  loadStorageUiConfig()
})

watch(() => JSON.stringify(store.searchQueriesMain), () => {
  logsPage.value = 1
})

let refreshInterval = null

const loadAllStorageData = (silent = false) => {
  if (typeof google === 'undefined' || !google.script?.run) {
    store.isLoading = false
    return
  }

  if (!silent && store.parts.length === 0) store.isLoading = true

  google.script.run
    .withSuccessHandler((response) => {
      try {
        const res = typeof response === 'string' ? JSON.parse(response) : response
        if (res && res.success) {
          store.parts = res.parts || []
          store.techs = res.techs || []
          store.logs = res.logs || []
          store.openTickets = res.open_tickets || []
        }
      } catch (e) {
        console.warn("Błąd parsowania bazy magazynu:", e)
      } finally {
        store.isLoading = false
      }
    })
    .withFailureHandler((err) => {
      store.isLoading = false
      console.error("Błąd pobierania danych magazynu:", err)
    })
    .getStorageData()
}

const performSilentRefresh = () => {
  if (showAddPartModal.value || showMovementModal.value || showTabModal.value || confirmModal.value.show) {
    return
  }
  loadAllStorageData(true)
}

onMounted(() => {
  loadStorageUiConfig()

  const newBoxIcon = `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`
  const newAlertIcon = `<svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`

  if (!store.kpiTabs || store.kpiTabs.length === 0) {
    store.kpiTabs = [
      { id: 'ALL', name: 'Katalog Magazynu', filter: 'ALL', color: '#58b347', icon: newBoxIcon },
      { id: 'LOW_STOCK', name: 'Niski Stan', filter: 'LOW_STOCK', color: '#ef4444', icon: newAlertIcon }
    ]
    saveUserConfig()
  } else {
    let changed = false
    const allTab = store.kpiTabs.find(t => t.id === 'ALL')
    if (allTab && allTab.icon !== newBoxIcon) { allTab.icon = newBoxIcon; changed = true }
    const lowStockTab = store.kpiTabs.find(t => t.id === 'LOW_STOCK')
    if (lowStockTab && lowStockTab.icon !== newAlertIcon) { lowStockTab.icon = newAlertIcon; changed = true }
    if (changed) saveUserConfig()
  }

  if (!store.activeTabs || store.activeTabs.length === 0) {
    store.activeTabs = ['ALL']
  }

  // Błyskawiczne zasilenie listy techników z Kadr (jeśli już pobrane)
  if ((!store.techs || store.techs.length === 0) && Array.isArray(techniciansStore.technicians) && techniciansStore.technicians.length > 0) {
    store.techs = [...techniciansStore.technicians]
  }

  loadAllStorageData(store.parts && store.parts.length > 0)

  refreshInterval = setInterval(() => {
    performSilentRefresh()
  }, 60000)
})

onUnmounted(() => {
  if (refreshInterval) {
    clearInterval(refreshInterval)
  }
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(88, 179, 71, 0.8); }
</style>