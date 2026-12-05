<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[36000] flex items-end sm:items-center justify-center bg-slate-950/65 backdrop-blur-sm p-0 sm:p-4 animate-fadeIn font-sans"
      :style="accentVars"
      @click.self="closeModal"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden border flex flex-col max-h-[93dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="closePopovers"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK Z PRZEŁĄCZNIKIEM OPERACJI                           -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 pt-4 sm:pt-5 pb-3.5 sm:pb-4 border-b flex flex-col gap-3.5 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
        >
          <div class="flex justify-between items-center gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
                :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>
              </div>
              <div class="min-w-0">
                <h3 class="text-xs sm:text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                  Operacja magazynowa
                </h3>
                <p class="text-[10.5px] sm:text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                  Centrala ZG, Filia WAW i auta serwisantów
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="closeModal"
              class="w-9 h-9 sm:w-8 sm:h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
            >✕</button>
          </div>

          <div
            class="flex p-1 rounded-2xl border gap-1"
            :class="isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-100 border-slate-200/70'"
          >
            <button
              v-for="opTab in availableOperationTabs"
              :key="opTab"
              type="button"
              @click="switchOperationType(opTab)"
              class="flex-1 py-2 text-[10.5px] font-black uppercase tracking-widest rounded-xl transition-all cursor-pointer"
              :class="form.type === opTab
                ? (isDark ? 'bg-slate-800 shadow-xs' : 'bg-white shadow-xs')
                : 'text-slate-400 hover:text-slate-600'"
              :style="form.type === opTab ? { color: activeAccentHex } : {}"
            >
              {{ opTab }}
            </button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- CIAŁO FORMULARZA                                             -->
        <!-- ============================================================ -->
        <form
          @submit.prevent="handleSubmit"
          class="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto custom-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- WSPÓLNE: WYSZUKIWARKA ASORTYMENTU + ILOŚĆ + PODGLĄD STANÓW -->
          <div
            class="p-4 border rounded-2xl shadow-2xs space-y-3"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
          >
            <div class="grid grid-cols-12 gap-4">
              <!-- Wyszukiwarka części z podglądem stanów -->
              <div class="col-span-12 sm:col-span-8 relative" @click.stop>
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                  Asortyment / Część (SKU lub nazwa) *
                </label>
                <div class="relative">
                  <input
                    type="text"
                    v-model="partSearchText"
                    @focus="isPartListOpen = true"
                    @input="isPartListOpen = true"
                    placeholder="Szukaj części po nazwie lub indeksie SKU..."
                    class="som-input w-full h-[42px] pl-3.5 pr-9 border rounded-xl text-xs font-extrabold focus:outline-none transition-colors"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  />
                  <button
                    v-if="partSearchText"
                    type="button"
                    @click="clearSelectedPart"
                    class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-black cursor-pointer"
                  >✕</button>
                </div>

                <div
                  v-if="isPartListOpen && filteredPartsList.length > 0"
                  class="absolute left-0 right-0 top-full mt-1.5 rounded-2xl border shadow-2xl z-50 max-h-60 overflow-y-auto custom-scrollbar divide-y"
                  :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                >
                  <button
                    v-for="p in filteredPartsList"
                    :key="p.id_sku || p.sku"
                    type="button"
                    @mousedown.prevent="pickPart(p)"
                    class="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                  >
                    <div class="min-w-0">
                      <div class="text-xs font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ p.name }}</div>
                      <div class="text-[10px] font-mono font-bold text-slate-400">
                        {{ p.id_sku || p.sku }} • {{ p.category || 'Asortyment' }}
                      </div>
                    </div>
                    <div class="text-[10px] font-mono font-black shrink-0 flex items-center gap-1.5">
                      <span class="px-1.5 py-0.5 rounded border" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                        ZG: {{ Number(p.zg_stock) || 0 }}
                      </span>
                      <span class="px-1.5 py-0.5 rounded border" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                        WAW: {{ Number(p.warsaw_stock) || 0 }}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <!-- Ilość z dotykowym stepperem − / + -->
              <div class="col-span-12 sm:col-span-4">
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Ilość *</label>
                  <span v-if="selectedPartObj && form.type !== 'DOSTAWA'" class="text-[10px] font-mono font-black" :class="exceedsSourceStock ? 'text-rose-500' : 'text-slate-400'">
                    Dostępne: {{ currentSourceStock }}
                  </span>
                </div>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    @click="stepQuantity(-1)"
                    class="w-10 h-[42px] rounded-xl border font-black text-base flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'"
                  >−</button>
                  <input
                    type="number"
                    inputmode="numeric"
                    v-model.number="form.quantity"
                    required
                    min="1"
                    :max="form.type !== 'DOSTAWA' && currentSourceStock > 0 ? currentSourceStock : undefined"
                    class="som-input flex-1 min-w-0 h-[42px] px-2 border rounded-xl text-sm font-black font-mono text-center focus:outline-none transition-colors"
                    :class="[
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                      exceedsSourceStock ? '!border-rose-500 !text-rose-500' : ''
                    ]"
                  />
                  <button
                    type="button"
                    @click="stepQuantity(1)"
                    class="w-10 h-[42px] rounded-xl border font-black text-base flex items-center justify-center shrink-0 active:scale-95 transition-all cursor-pointer"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-300 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'"
                  >+</button>
                </div>
              </div>
            </div>

            <!-- Pasek informacyjny wybranej części -->
            <div
              v-if="selectedPartObj"
              class="px-3 py-2 rounded-xl border flex items-center justify-between flex-wrap gap-2 text-[11px]"
              :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}30` }"
            >
              <span class="font-bold truncate">
                Wybrano: <strong class="font-mono" :style="{ color: activeAccentHex }">{{ form.part_sku }}</strong> — {{ selectedPartObj.name }}
              </span>
              <span class="font-mono font-bold text-slate-500">
                ZG: {{ Number(selectedPartObj.zg_stock) || 0 }} | WAW: {{ Number(selectedPartObj.warsaw_stock) || 0 }} {{ selectedPartObj.unit || 'szt.' }}
              </span>
            </div>
          </div>

          <!-- ========================================================== -->
          <!-- ZAKŁADKA 1: PRZESUNIĘCIE                                   -->
          <!-- ========================================================== -->
          <div v-show="form.type === 'PRZESUNIĘCIE'" class="grid grid-cols-12 gap-4 items-end animate-fadeIn">
            <div class="col-span-12 sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Skąd pobrać? *</label>
              <select
                v-model="form.from"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-for="loc in availableLocations" :key="loc.id" :value="loc.id" :disabled="loc.id === form.to">
                  {{ loc.name }} ({{ getStockAtLocation(selectedPartObj, loc.id) }})
                </option>
              </select>
            </div>

            <!-- Szybka zamiana kierunków ⇄ -->
            <div class="col-span-12 sm:col-span-2 flex justify-center">
              <button
                type="button"
                @click="swapTransferLocations"
                class="h-[42px] w-full sm:w-11 rounded-xl border flex items-center justify-center font-black text-sm transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:bg-slate-50'"
                title="Zamień źródło z celem"
              >⇄</button>
            </div>

            <div class="col-span-12 sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Dokąd wysłać? *</label>
              <select
                v-model="form.to"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-for="loc in availableLocations" :key="loc.id" :value="loc.id" :disabled="loc.id === form.from">
                  {{ loc.name }} ({{ getStockAtLocation(selectedPartObj, loc.id) }})
                </option>
              </select>
            </div>

            <div class="col-span-12 sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Sposób przekazania</label>
              <select
                v-model="form.shipping_type"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="Odbiór osobisty">Odbiór osobisty</option>
                <option value="Wysyłka">Wysyłka (Kurier / Paczkomat)</option>
              </select>
            </div>

            <div v-if="form.shipping_type === 'Wysyłka'" class="col-span-12 sm:col-span-7">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Numer listu przewozowego *</label>
              <input
                type="text"
                v-model="form.tracking_number"
                placeholder="Nr przesyłki kurierskiej..."
                class="som-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold font-mono focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
          </div>

          <!-- ========================================================== -->
          <!-- ZAKŁADKA 2: DOSTAWA                                        -->
          <!-- ========================================================== -->
          <div v-show="form.type === 'DOSTAWA'" class="grid grid-cols-12 gap-4 animate-fadeIn">
            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Źródło / Dostawca</label>
              <input
                type="text"
                v-model="form.source_supplier"
                list="somSuppliersDatalist"
                placeholder="np. Ekoenergetyka-Polska..."
                class="som-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
              <datalist id="somSuppliersDatalist">
                <option v-for="sup in supplierSuggestions" :key="sup" :value="sup" />
              </datalist>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Numer Faktury / WZ</label>
              <input
                type="text"
                v-model="form.invoice"
                placeholder="np. FV/2026/11/..."
                class="som-input w-full h-[42px] px-3.5 border rounded-xl text-xs font-bold font-mono focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Stan asortymentu</label>
              <select
                v-model="form.item_condition"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="Nowe">Nowe / Fabryczne</option>
                <option value="Używane / Regenerowane">Używane / Regenerowane</option>
              </select>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Magazyn Docelowy *</label>
              <select
                v-model="form.to"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="ZG">Centrala (Zielona Góra)</option>
                <option value="WA">Filia (Warszawa)</option>
              </select>
            </div>
          </div>

          <!-- ========================================================== -->
          <!-- ZAKŁADKA 3: ZUŻYCIE                                        -->
          <!-- ========================================================== -->
          <div v-show="form.type === 'ZUŻYCIE'" class="grid grid-cols-12 gap-4 animate-fadeIn">
            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Serwisant meldujący zużycie *</label>
              <select
                v-model="form.technician_id"
                :disabled="isTechnician"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer disabled:opacity-80 disabled:cursor-default"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-if="!isTechnician" value="" disabled>-- Wybierz serwisanta --</option>
                <option v-for="t in selectableReportingTechs" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </div>

            <div class="col-span-12 sm:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Z jakiego zasobu pobrano? *</label>
              <select
                v-model="form.from"
                class="som-input w-full h-[42px] px-3 border rounded-xl text-xs font-bold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-for="loc in availableLocations" :key="loc.id" :value="loc.id">
                  {{ loc.name }} ({{ getStockAtLocation(selectedPartObj, loc.id) }})
                </option>
              </select>
            </div>

            <!-- Wyszukiwarka zleceń i wizyt -->
            <div class="col-span-12 relative" @click.stop>
              <div class="flex justify-between items-center mb-1.5">
                <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Powiązane zlecenie i wizyta *</label>
                <span v-if="allSuggestionsCount > 0" class="text-[10px] font-mono font-bold" :style="{ color: activeAccentHex }">
                  Aktywnych zleceń: {{ allSuggestionsCount }}
                </span>
              </div>

              <div class="relative">
                <input
                  type="text"
                  v-model="form.ticket_number"
                  @focus="isDropdownOpen = true"
                  @input="isDropdownOpen = true"
                  placeholder="Szukaj po nr zlecenia, QP lub kliencie..."
                  class="som-input w-full h-[42px] pl-3.5 pr-9 border rounded-xl text-xs font-extrabold uppercase focus:outline-none transition-colors"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
                />
                <button
                  type="button"
                  @click.stop="isDropdownOpen = !isDropdownOpen"
                  class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
                >
                  <svg class="w-4 h-4 transition-transform" :class="isDropdownOpen ? 'rotate-180' : ''" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="6 9 12 15 18 9"/></svg>
                </button>
              </div>

              <div
                v-if="isDropdownOpen"
                class="absolute z-50 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto border rounded-2xl shadow-2xl divide-y custom-scrollbar"
                :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
              >
                <template v-if="filteredSuggestions.length > 0">
                  <button
                    v-for="item in filteredSuggestions"
                    :key="item.key"
                    type="button"
                    @mousedown.prevent="selectTicket(item.value)"
                    class="w-full p-3 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                  >
                    <div class="min-w-0">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span class="text-xs font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-800'">#{{ item.ticket_id }}</span>
                        <span
                          class="text-[9.5px] font-black uppercase px-2 py-0.5 rounded-md border"
                          :style="{ backgroundColor: `${activeAccentHex}16`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                        >
                          {{ item.visit_title }}
                        </span>
                        <span v-if="item.isAssignedTech" class="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                          Przypisane
                        </span>
                      </div>
                      <div class="text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                        {{ [item.qp, item.client, !item.isAssignedTech ? item.tech : ''].filter(Boolean).join(' • ') }}
                      </div>
                    </div>
                  </button>
                </template>
                <div v-else class="p-5 text-center text-xs font-bold text-slate-400">
                  Brak pasujących zleceń na liście — możesz wpisać numer ręcznie powyżej.
                </div>
              </div>
            </div>
          </div>

          <!-- Notatka -->
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Dodatkowe Notatki</label>
            <textarea
              v-model="form.notes"
              rows="2"
              placeholder="Opcjonalny komentarz do operacji magazynowej..."
              class="som-input w-full p-3 border rounded-xl text-xs font-medium focus:outline-none resize-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
            ></textarea>
          </div>

          <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-500">
            {{ errorMsg }}
          </div>
        </form>

        <!-- ============================================================ -->
        <!-- STOPKA                                                       -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-t flex justify-end gap-2.5 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            type="button"
            @click="closeModal"
            class="px-4 sm:px-6 py-2.5 border font-extrabold rounded-xl text-xs uppercase tracking-wider transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            Anuluj
          </button>
          <button
            type="button"
            :disabled="!form.part_sku || exceedsSourceStock"
            @click="handleSubmit"
            class="flex-1 sm:flex-initial px-5 sm:px-7 py-2.5 text-white font-black rounded-xl text-xs uppercase tracking-widest shadow-md transition-all cursor-pointer disabled:opacity-45 hover:brightness-95"
            :style="{ backgroundColor: activeAccentHex }"
          >
            Zatwierdź operację
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, watch, computed, onMounted, onUnmounted } from 'vue'
import { useStorageStore } from '../stores/useStorageStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence } from '../composables/useModalIntelligence'

const props = defineProps({
  show: { type: Boolean, default: false },
  initialPartSku: { type: String, default: '' },
  initialType: { type: String, default: 'PRZESUNIĘCIE' },
  initialSource: { type: String, default: '' },
  initialDest: { type: String, default: '' },
  initialTicketNumber: { type: String, default: '' },
  initialTechnicianId: { type: String, default: '' },
  openTickets: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'save'])

const store = useStorageStore()
const ticketsStore = useTicketsStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()
const {
  isTechnician,
  myTechRecord,
  myTechId,
  myTechName,
  isMyTechRecord,
  ensureReferenceData,
  unifiedTickets
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--som-accent': activeAccentHex.value }))

const normalizeLocCode = (raw, fallback = '') => {
  const s = String(raw || '').trim()
  if (!s) return fallback
  if (s.toUpperCase() === 'WAW') return 'WA'
  return s
}

const stepQuantity = (delta) => {
  const cur = Number(form.value.quantity) || 1
  const maxAllowed = (form.value.type !== 'DOSTAWA' && currentSourceStock.value > 0) ? currentSourceStock.value : 9999
  form.value.quantity = Math.max(1, Math.min(maxAllowed, cur + delta))
}

const defaultForm = () => ({
  type: props.initialType || 'PRZESUNIĘCIE',
  part_sku: props.initialPartSku || '',
  quantity: 1,
  from: normalizeLocCode(props.initialSource, 'ZG'),
  to: normalizeLocCode(props.initialDest, 'WA'),
  shipping_type: 'Odbiór osobisty',
  tracking_number: '',
  source_supplier: '',
  item_condition: 'Nowe',
  invoice: '',
  technician_id: '',
  ticket_number: '',
  notes: ''
})

const form = ref(defaultForm())
const partSearchText = ref('')
const isPartListOpen = ref(false)
const isDropdownOpen = ref(false)
const errorMsg = ref('')

const closePopovers = () => {
  isPartListOpen.value = false
  isDropdownOpen.value = false
}

const selectedPartObj = computed(() => {
  if (!form.value.part_sku) return null
  const needle = String(form.value.part_sku).toLowerCase()
  return (store.parts || []).find(p => String(p.id_sku || p.sku || '').toLowerCase() === needle) || null
})

const filteredPartsList = computed(() => {
  const q = partSearchText.value.toLowerCase().trim()
  const all = store.parts || []
  if (!q || (selectedPartObj.value && q.includes(String(form.value.part_sku).toLowerCase()))) {
    return all.slice(0, 25)
  }
  return all
    .filter(p => `${p.id_sku || p.sku || ''} ${p.name || ''} ${p.category || ''}`.toLowerCase().includes(q))
    .slice(0, 25)
})

const pickPart = (p) => {
  const sku = p.id_sku || p.sku || ''
  form.value.part_sku = sku
  partSearchText.value = `[${sku}] ${p.name}`
  isPartListOpen.value = false
  errorMsg.value = ''
}

const clearSelectedPart = () => {
  form.value.part_sku = ''
  partSearchText.value = ''
  isPartListOpen.value = true
}

const availableOperationTabs = computed(() =>
  isTechnician.value ? ['PRZESUNIĘCIE', 'ZUŻYCIE'] : ['PRZESUNIĘCIE', 'DOSTAWA', 'ZUŻYCIE']
)

const selectableReportingTechs = computed(() => {
  if (!isTechnician.value) return store.techs || []
  const ownInStore = (store.techs || []).filter(t => isMyTechRecord(t))
  if (ownInStore.length > 0) return ownInStore
  if (myTechId.value && myTechName.value) {
    return [{ id: myTechId.value, name: myTechName.value }]
  }
  return []
})

const ownStorageTechId = computed(() =>
  selectableReportingTechs.value[0]?.id || myTechId.value || ''
)

const availableLocations = computed(() => {
  const locs = [
    { id: 'ZG', name: 'Centrala (Zielona Góra)' },
    { id: 'WA', name: 'Filia (Warszawa)' }
  ]
  const techPool = isTechnician.value ? selectableReportingTechs.value : (store.techs || [])
  techPool.forEach(t => {
    locs.push({ id: t.id, name: `Auto: ${t.name}`, techName: t.name })
  })
  return locs
})

const getStockAtLocation = (part, locId) => {
  if (!part || !locId) return 0
  if (locId === 'ZG') return parseInt(part.zg_stock, 10) || 0
  if (locId === 'WA') return parseInt(part.warsaw_stock, 10) || 0

  const tech = (store.techs || []).find(t => String(t.id) === String(locId)) ||
    (myTechRecord.value && String(myTechRecord.value.id) === String(locId) ? myTechRecord.value : null)
  if (!tech?.name) return 0
  const tLow = tech.name.toLowerCase().trim()
  const colKey = Object.keys(part).find(k => k.toLowerCase().trim() === tLow)
  return colKey ? (parseInt(part[colKey], 10) || 0) : 0
}

const currentSourceStock = computed(() =>
  getStockAtLocation(selectedPartObj.value, form.value.from)
)

const exceedsSourceStock = computed(() => {
  if (form.value.type === 'DOSTAWA' || !selectedPartObj.value) return false
  return (Number(form.value.quantity) || 0) > currentSourceStock.value
})

const supplierSuggestions = computed(() => {
  const set = new Set(['Ekoenergetyka-Polska', 'TME', 'Farnell', 'TIM S.A.', 'Würth'])
  ;(store.parts || []).forEach(p => {
    if (p.origin && String(p.origin).trim()) set.add(String(p.origin).trim())
  })
  return Array.from(set)
})

const swapTransferLocations = () => {
  const tmp = form.value.from
  form.value.from = form.value.to
  form.value.to = tmp
}

const switchOperationType = (nextType) => {
  if (isTechnician.value && nextType === 'DOSTAWA') return
  form.value.type = nextType
  errorMsg.value = ''

  if (isTechnician.value) {
    const ownId = ownStorageTechId.value
    const allowed = ['ZG', 'WA', ownId].filter(Boolean)
    if (nextType === 'ZUŻYCIE') {
      form.value.technician_id = ownId
      if (!allowed.includes(form.value.from)) form.value.from = ownId || 'ZG'
    } else if (nextType === 'PRZESUNIĘCIE' && ownId) {
      if (!allowed.includes(form.value.from)) form.value.from = 'ZG'
      if (!allowed.includes(form.value.to) || (form.value.from !== ownId && form.value.to !== ownId)) {
        form.value.to = form.value.from === ownId ? 'ZG' : ownId
      }
    }
    return
  }

  if (nextType === 'DOSTAWA' && !['ZG', 'WA'].includes(form.value.to)) {
    form.value.to = 'ZG'
  }
}

// Połączenie otwartych zleceń z Magazynu oraz bieżących zgłoszeń w pamięci RAM (0 ms)
const ticketSuggestions = computed(() => {
  const basePool = (props.openTickets && props.openTickets.length) ? props.openTickets : (store.openTickets || [])
  const mergedTicketsMap = new Map()

  basePool.forEach(t => {
    if (t?.id) mergedTicketsMap.set(String(t.id).toLowerCase(), t)
  })

  unifiedTickets.value.list.forEach(ut => {
    const k = String(ut.code || '').toLowerCase()
    const stLow = String(ut.status || '').toLowerCase()
    const isClosed = stLow.includes('zamknięt') || stLow.includes('zakończ') || stLow.includes('anulow') || stLow.includes('closed')
    if (k && !isClosed && !mergedTicketsMap.has(k)) {
      mergedTicketsMap.set(k, {
        id: ut.code,
        qp: ut.qp,
        client: ut.clientName,
        tech: ut.raw?.technician_id || '',
        visits: []
      })
    }
  })

  const selectedTechObj = (store.techs || []).find(t => String(t.id) === String(form.value.technician_id))
  const selectedTechName = selectedTechObj ? selectedTechObj.name.toLowerCase() : ''
  const list = []

  mergedTicketsMap.forEach(t => {
    const isAssigned = Boolean(selectedTechName && t.tech && String(t.tech).toLowerCase().includes(selectedTechName))

    if (t.visits && t.visits.length > 0) {
      t.visits.forEach(v => {
        list.push({
          key: `${t.id}_V${v.visit_number}`,
          ticket_id: t.id,
          visit_title: `Wizyta ${v.visit_number}`,
          qp: t.qp,
          client: t.client,
          tech: v.tech || t.tech,
          isAssignedTech: isAssigned,
          value: `${t.id} (Wizyta ${v.visit_number})`
        })
      })
      const nextNum = t.visits.length + 1
      list.push({
        key: `${t.id}_V${nextNum}_NEW`,
        ticket_id: t.id,
        visit_title: `Wizyta ${nextNum} (Nowa)`,
        qp: t.qp,
        client: t.client,
        tech: t.tech,
        isAssignedTech: isAssigned,
        value: `${t.id} (Wizyta ${nextNum})`
      })
    } else {
      list.push({
        key: `${t.id}_V1`,
        ticket_id: t.id,
        visit_title: 'Wizyta 1',
        qp: t.qp,
        client: t.client,
        tech: t.tech,
        isAssignedTech: isAssigned,
        value: `${t.id} (Wizyta 1)`
      })
    }
  })

  return list.sort((a, b) => Number(b.isAssignedTech) - Number(a.isAssignedTech) || String(a.ticket_id).localeCompare(String(b.ticket_id)))
})

const allSuggestionsCount = computed(() => ticketSuggestions.value.length)

const filteredSuggestions = computed(() => {
  const query = String(form.value.ticket_number || '').trim().toLowerCase()
  if (!query) return ticketSuggestions.value.slice(0, 30)
  return ticketSuggestions.value
    .filter(s => `${s.value} ${s.qp || ''} ${s.client || ''} ${s.tech || ''}`.toLowerCase().includes(query))
    .slice(0, 30)
})

const selectTicket = (val) => {
  form.value.ticket_number = val
  isDropdownOpen.value = false
}

watch(() => props.show, (newVal) => {
  if (!newVal) return
  ensureReferenceData()
  form.value = defaultForm()
  errorMsg.value = ''
  closePopovers()

  if (form.value.part_sku && selectedPartObj.value) {
    partSearchText.value = `[${form.value.part_sku}] ${selectedPartObj.value.name}`
  } else {
    partSearchText.value = form.value.part_sku || ''
  }

  if (isTechnician.value) {
    const ownId = ownStorageTechId.value
    if (form.value.type === 'DOSTAWA') form.value.type = 'PRZESUNIĘCIE'
    form.value.technician_id = ownId

    const allowed = ['ZG', 'WA', ownId].filter(Boolean)
    const explicitCentralSource = props.initialSource === 'ZG' || props.initialSource === 'WA'

    if (form.value.type === 'ZUŻYCIE') {
      if (explicitCentralSource) {
        form.value.from = props.initialSource
      } else if (ownId && (!selectedPartObj.value || getStockAtLocation(selectedPartObj.value, ownId) > 0)) {
        form.value.from = ownId
      } else if (selectedPartObj.value && getStockAtLocation(selectedPartObj.value, 'ZG') > 0) {
        form.value.from = 'ZG'
      } else if (selectedPartObj.value && getStockAtLocation(selectedPartObj.value, 'WA') > 0) {
        form.value.from = 'WA'
      } else {
        form.value.from = ownId || 'ZG'
      }
    } else {
      if (!allowed.includes(form.value.from)) form.value.from = 'ZG'
      if (!allowed.includes(form.value.to) || (ownId && form.value.from !== ownId && form.value.to !== ownId)) {
        form.value.to = form.value.from === ownId ? 'ZG' : (ownId || 'WA')
      }
    }
  } else if (props.initialTechnicianId) {
    const techNeedle = String(props.initialTechnicianId).trim().toLowerCase()
    const matchedTech = (store.techs || []).find(
      t => String(t.id || '').toLowerCase() === techNeedle || String(t.name || '').toLowerCase() === techNeedle
    )
    if (matchedTech) {
      form.value.technician_id = matchedTech.id
      if (form.value.type === 'ZUŻYCIE' && !['ZG', 'WA'].includes(props.initialSource)) {
        form.value.from = matchedTech.id
      }
    }
  } else if (form.value.type === 'ZUŻYCIE' && form.value.from && !['ZG', 'WA'].includes(form.value.from)) {
    form.value.technician_id = form.value.from
  }

  if (props.initialTicketNumber) {
    const rawT = String(props.initialTicketNumber).replace(/^#/, '').trim()
    const matchedSug = ticketSuggestions.value.find(
      s => String(s.ticket_id || '').replace(/^#/, '').toLowerCase() === rawT.toLowerCase()
    )
    form.value.ticket_number = matchedSug ? matchedSug.value : `${rawT} (Wizyta 1)`
  }
})

watch(() => form.value.technician_id, (newTech) => {
  if (!isTechnician.value && form.value.type === 'ZUŻYCIE' && newTech && !['ZG', 'WA'].includes(form.value.from)) {
    form.value.from = newTech
  }
})

const closeModal = () => emit('close')

// Natychmiastowa aktualizacja katalogu części wewnątrz Zgłoszeń (0 ms dla DiagnoseModal)
const syncDeltaToTicketsCatalog = () => {
  const catPart = (ticketsStore.partsCatalog || []).find(
    c => String(c.sku || '').toLowerCase() === String(form.value.part_sku).toLowerCase()
  )
  if (!catPart?.stocks) return
  const qty = Number(form.value.quantity) || 0

  const adjustLoc = (locId, delta) => {
    if (locId === 'ZG') catPart.stocks.zg_stock = (Number(catPart.stocks.zg_stock) || 0) + delta
    else if (locId === 'WA') catPart.stocks.warsaw_stock = (Number(catPart.stocks.warsaw_stock) || 0) + delta
    else {
      const tech = (store.techs || []).find(t => String(t.id) === String(locId)) ||
        (myTechRecord.value && String(myTechRecord.value.id) === String(locId) ? myTechRecord.value : null)
      if (tech?.name) {
        const key = Object.keys(catPart.stocks).find(k => k.toLowerCase() === tech.name.toLowerCase()) || tech.name.toLowerCase()
        catPart.stocks[key] = (Number(catPart.stocks[key]) || 0) + delta
      }
    }
  }

  if (form.value.type === 'DOSTAWA') adjustLoc(form.value.to, qty)
  else if (form.value.type === 'PRZESUNIĘCIE') {
    adjustLoc(form.value.from, -qty)
    adjustLoc(form.value.to, qty)
  } else if (form.value.type === 'ZUŻYCIE') {
    adjustLoc(form.value.from, -qty)
    catPart.used_total = (Number(catPart.used_total) || 0) + qty
  }
}

const handleSubmit = () => {
  errorMsg.value = ''
  if (!form.value.part_sku) {
    errorMsg.value = 'Wybierz część lub pojazd z listy asortymentu.'
    return
  }
  if ((Number(form.value.quantity) || 0) <= 0) {
    errorMsg.value = 'Podaj prawidłową ilość większą od zera.'
    return
  }
  if (isTechnician.value) {
    const ownId = ownStorageTechId.value
    const allowed = ['ZG', 'WA', ownId].filter(Boolean)
    if (form.value.type === 'DOSTAWA') {
      errorMsg.value = 'Rejestracja zewnętrznych dostaw jest dostępna wyłącznie dla administracji magazynu.'
      return
    }
    if (!allowed.includes(form.value.from)) {
      errorMsg.value = 'Możesz pobierać części wyłącznie z własnego auta lub magazynu ZG / WAW.'
      return
    }
    if (form.value.type === 'PRZESUNIĘCIE') {
      if (!allowed.includes(form.value.to) || !ownId || (form.value.from !== ownId && form.value.to !== ownId)) {
        errorMsg.value = 'Możesz przesuwać części wyłącznie pomiędzy magazynem głównym (ZG / WAW) a własnym autem.'
        return
      }
    }
    if (form.value.type === 'ZUŻYCIE' && ownId) {
      form.value.technician_id = ownId
    }
  }
  if (exceedsSourceStock.value) {
    errorMsg.value = `Brak wystarczającej ilości w wybranym źródle (dostępne: ${currentSourceStock.value}).`
    return
  }
  if (form.value.type === 'PRZESUNIĘCIE' && form.value.from === form.value.to) {
    errorMsg.value = 'Lokalizacja źródłowa i docelowa muszą być różne.'
    return
  }
  if (form.value.type === 'ZUŻYCIE' && (!form.value.technician_id || !form.value.ticket_number.trim())) {
    errorMsg.value = 'Wskaż serwisanta oraz powiązane zlecenie dla zużycia części.'
    return
  }

  syncDeltaToTicketsCatalog()
  emit('save', { ...form.value })
}

const handleKeydown = (e) => {
  if (!props.show || e.key !== 'Escape') return
  if (isPartListOpen.value || isDropdownOpen.value) {
    closePopovers()
    return
  }
  closeModal()
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<style scoped>
.som-input:focus {
  border-color: var(--som-accent);
}
.custom-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 10px; }
</style>