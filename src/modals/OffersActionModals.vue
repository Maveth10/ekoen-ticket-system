<template>
  <Teleport to="body">
    <!-- ========================================================== -->
    <!-- 1. MODAL: SZYBKIE ZLECENIE ROBOCZE / SZKIC                 -->
    <!-- ========================================================== -->
    <div
      v-if="showDraft"
      @click.self="$emit('close-draft')"
      class="fixed inset-0 z-[36350] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[92vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        @click="activeDraftDrop = ''"
      >
        <!-- Nagłówek -->
        <div
          class="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                Szybkie zlecenie robocze (Do wyceny)
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5 truncate">
                <template v-if="detectedDraftModel && draftForm.scope_type === 'STATION'">
                  Wykryty model stacji: <span class="font-bold" :style="{ color: activeAccentHex }">{{ detectedDraftModel }}</span>
                </template>
                <template v-else>Wybierz czego dotyczy szkic — stację QP możesz też dopisać później</template>
              </p>
            </div>
          </div>
          <button
            type="button"
            @click="$emit('close-draft')"
            class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <!-- Formularz -->
        <form
          @submit.prevent="submitDraftForm"
          class="p-5 sm:p-6 space-y-4 overflow-y-auto modal-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <!-- Klient z podpowiedziami -->
          <div class="relative" @click.stop>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Klient / Operator *</label>
            <input
              ref="draftClientInputRef"
              v-model="draftForm.client_name"
              @focus="activeDraftDrop = 'client'"
              @input="activeDraftDrop = 'client'"
              required
              placeholder="Wybierz z bazy klientów lub wpisz..."
              class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
            />
            <div
              v-if="activeDraftDrop === 'client' && clientSuggestions.length > 0"
              class="absolute left-0 right-0 top-full mt-1 rounded-2xl border shadow-2xl z-40 max-h-48 overflow-y-auto modal-scrollbar divide-y"
              :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
            >
              <button
                v-for="c in clientSuggestions"
                :key="c.name"
                type="button"
                @mousedown.prevent="pickDraftClient(c)"
                class="w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                :class="isDark ? 'hover:bg-slate-800 text-slate-200' : 'hover:bg-slate-50 text-slate-700'"
              >
                <span class="font-extrabold truncate">{{ c.name }}</span>
                <span v-if="c.stationsCount > 0" class="text-[10px] font-mono font-black shrink-0" :style="{ color: activeAccentHex }">{{ c.stationsCount }} QP</span>
              </button>
            </div>
          </div>

          <!-- Wybór typu przedmiotu wyceny (5 opcji) -->
          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Czego dotyczy szkic?</label>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="sc in (store.OFFER_SCOPE_TYPES || [])"
                :key="sc.id"
                type="button"
                @click="draftForm.scope_type = sc.id"
                class="px-2.5 py-1 rounded-xl border text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer"
                :class="draftForm.scope_type === sc.id
                  ? 'text-white border-transparent shadow-2xs'
                  : (isDark ? 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900')"
                :style="draftForm.scope_type === sc.id ? { backgroundColor: activeAccentHex } : {}"
              >
                {{ sc.label }}
              </button>
            </div>
          </div>

          <datalist id="draftChargerModelsList">
            <option v-for="mName in chargerModelSuggestions" :key="mName" :value="mName" />
          </datalist>

          <!-- Dynamiczne pola Obiektu / Stacji QP / Lokalizacji / Modelu / Akcji -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="relative" @click.stop>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                {{ activeDraftScopeMeta.col1Label }}
              </label>
              <input
                v-model="draftForm.station_qp"
                :list="draftForm.scope_type === 'MODEL' ? 'draftChargerModelsList' : undefined"
                @focus="draftForm.scope_type === 'STATION' && (activeDraftDrop = 'qp')"
                @input="onDraftQpInput"
                type="text"
                :placeholder="activeDraftScopeMeta.col1Placeholder"
                class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none transition-colors"
                :class="[
                  draftForm.scope_type === 'STATION' ? 'font-mono font-black' : '',
                  isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:font-sans placeholder:font-semibold placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder:font-sans placeholder:font-semibold placeholder:text-slate-400'
                ]"
              />
              <div
                v-if="draftForm.scope_type === 'STATION' && activeDraftDrop === 'qp' && stationSuggestions.length > 0"
                class="absolute left-0 top-full mt-1 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border shadow-2xl z-40 max-h-52 overflow-y-auto modal-scrollbar divide-y"
                :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
              >
                <button
                  v-for="st in stationSuggestions"
                  :key="st.id || st.qp"
                  type="button"
                  @mousedown.prevent="pickDraftStation(st)"
                  class="w-full px-3 py-2 text-left transition-colors cursor-pointer"
                  :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-mono font-black" :style="{ color: activeAccentHex }">{{ st.qp }}</span>
                    <span v-if="st.model && st.model !== '-'" class="text-[9.5px] font-bold text-slate-400 truncate">{{ st.model }}</span>
                  </div>
                  <div class="text-[10.5px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ [st.clientName, st.location].filter(Boolean).join(' • ') }}
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">
                {{ activeDraftScopeMeta.col2Label }}
              </label>
              <input
                v-model="draftForm.station_location"
                type="text"
                :placeholder="activeDraftScopeMeta.col2Placeholder"
                class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
          </div>

          <div
            v-if="draftForm.scope_type === 'STATION' && isUnregisteredDraftStation"
            class="px-3 py-2 rounded-xl border border-dashed flex items-center justify-between gap-2 flex-wrap text-[10.5px]"
            :class="isDark ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50 text-amber-950'"
          >
            <span class="font-semibold">
              Stacji <strong class="font-mono font-black">{{ normalizedDraftManualQp }}</strong> nie ma w bazie — szkic zapisze się normalnie z podaną lokalizacją.
            </span>
            <button
              type="button"
              :disabled="isSavingDraftStation"
              @click="quickRegisterDraftStationInDb"
              class="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[9.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50"
            >
              {{ isSavingDraftStation ? 'Zapis...' : '+ Dopisz stację do bazy' }}
            </button>
          </div>

          <!-- ALERT BANNER Z KARTY STACJI + WYJĄTEK ROZLICZENIOWY W SZKICU OFERTY -->
          <div
            v-if="draftForm.scope_type === 'STATION' && draftMatchedStationEntry"
            class="p-3 rounded-xl border space-y-2 text-[11px]"
            :class="draftMatchedStationEntry.serviceProfile.requiresCommercialOfferWarning
              ? (isDark ? 'bg-amber-950/25 border-amber-500/40' : 'bg-amber-50/90 border-amber-300')
              : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200')"
          >
            <div class="flex items-center flex-wrap gap-x-2 gap-y-0.5 leading-snug">
              <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ draftMatchedStationEntry.qp }}</span>
              <span class="text-slate-400">|</span>
              <span><strong>Tryb:</strong> {{ draftMatchedStationEntry.serviceProfile.trybObslugi || 'Standardowy' }}</span>
              <span class="text-slate-400">|</span>
              <span>
                <strong>Gwarancja EEP:</strong>
                <strong class="ml-1 font-mono" :class="draftMatchedStationEntry.serviceProfile.warranty.isOnEepWarranty ? 'text-emerald-500' : ''">
                  {{ draftMatchedStationEntry.serviceProfile.warranty.badgeLabel }}
                </strong>
              </span>
              <span class="text-slate-400">|</span>
              <span><strong>Rozliczenie:</strong> {{ draftMatchedStationEntry.serviceProfile.wariantRozliczenia || '-' }}</span>
              <span class="text-slate-400">|</span>
              <span><strong>SLA:</strong> {{ draftMatchedStationEntry.serviceProfile.slaAktywne ? (draftMatchedStationEntry.serviceProfile.slaWariant || 'TAK') : 'Brak SLA' }}</span>
            </div>

            <div class="pt-1.5 border-t" :class="isDark ? 'border-slate-800' : 'border-amber-200/70'">
              <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">
                Wyjątek rozliczeniowy dla tej sprawy (SLOWNIKI)
              </label>
              <select
                v-model="draftForm.wyjatek_przy_zgloszeniu"
                class="aux-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none cursor-pointer"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-for="opt in draftExceptionOptions" :key="opt" :value="opt">{{ opt }}</option>
              </select>
            </div>

            <div
              v-if="showDraftWarrantyWarning"
              class="p-2.5 rounded-xl border border-amber-500 bg-amber-500/15 flex items-center justify-between gap-2 flex-wrap"
            >
              <span class="text-[11px] font-bold">
                Stacja na gwarancji EEP / umowie — czy na pewno wystawiasz szkic oferty komercyjnej?
              </span>
              <div class="flex items-center gap-1.5 ml-auto">
                <button type="button" @click="showDraftWarrantyWarning = false" class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer" :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'">
                  Anuluj
                </button>
                <button type="button" @click="confirmDraftWarrantyOverride" class="px-3 py-1 rounded-lg bg-amber-500 text-white text-[10px] font-black uppercase cursor-pointer">
                  Tak, kontynuuj
                </button>
              </div>
            </div>
          </div>

          <!-- Powiązane zgłoszenie + Zamówienie EEP -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="relative" @click.stop>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Powiązane zgłoszenie (ID)</label>
              <input
                v-model="draftForm.ticket_ids"
                @focus="activeDraftDrop = 'ticket'"
                @input="onDraftTicketInput"
                type="text"
                placeholder="np. QP-20536-001 lub GT-001"
                class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold font-mono focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              />
              <div
                v-if="activeDraftDrop === 'ticket' && ticketSuggestions.length > 0"
                class="absolute left-0 top-full mt-1 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border shadow-2xl z-40 max-h-52 overflow-y-auto modal-scrollbar divide-y"
                :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
              >
                <button
                  v-for="tk in ticketSuggestions"
                  :key="tk.code"
                  type="button"
                  @mousedown.prevent="pickDraftTicket(tk)"
                  class="w-full px-3 py-2 text-left transition-colors cursor-pointer"
                  :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span class="text-xs font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-800'">#{{ tk.code }}</span>
                    <span v-if="tk.qp" class="text-[10px] font-mono font-black" :style="{ color: activeAccentHex }">{{ tk.qp }}</span>
                  </div>
                  <div class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">
                    {{ tk.title || tk.clientName || tk.location }}
                  </div>
                </button>
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Zamówienie EEP / AC</label>
              <input
                v-model="draftForm.eep_order"
                type="text"
                placeholder="Opcjonalnie"
                class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold font-mono focus:outline-none transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
          </div>

          <!-- Tytuł prac + Szybkie chipy -->
          <div>
            <div class="flex items-center justify-between mb-1.5">
              <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400">Tytuł / Przedmiot prac</label>
            </div>
            <input
              v-model="draftForm.project_name"
              type="text"
              placeholder="np. Wymiana przewodu CCS2 — Axon Easy"
              class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
            />
            <div class="flex flex-wrap gap-1.5 mt-2">
              <button
                v-for="chip in DRAFT_QUICK_SCOPES"
                :key="chip"
                type="button"
                @click="draftForm.project_name = draftForm.station_qp ? `${chip} — ${draftForm.station_qp}` : chip"
                class="px-2 py-0.5 rounded-md border text-[9.5px] font-bold transition-colors cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white hover:border-slate-600' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800 hover:border-slate-300'"
              >
                + {{ chip }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1.5">Opis zakresu prac</label>
            <textarea
              v-model="draftForm.description"
              rows="2"
              placeholder="Opis usterki, potrzebnych części i pomiarów..."
              class="aux-input w-full p-3 rounded-xl border text-xs font-medium focus:outline-none resize-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
            ></textarea>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1.5">Notatka wewnętrzna</label>
            <input
              v-model="draftForm.internal_notes"
              type="text"
              placeholder="Uwagi robocze dla działu wycen..."
              class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-700'"
            />
          </div>

          <label class="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none" :style="{ color: activeAccentHex }">
            <input type="checkbox" v-model="draftForm.is_collective" class="rounded" :style="{ accentColor: activeAccentHex }" />
            <span>Rozliczenie w fakturze zbiorczej</span>
          </label>
        </form>

        <!-- Stopka -->
        <div
          class="px-4 sm:px-6 py-3.5 sm:py-4 border-t flex items-center justify-between gap-2 flex-wrap shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            v-if="authStore.offerPermissions.canGeneratePdf"
            type="button"
            @click="openDraftInFullCreator"
            class="px-3 py-2.5 rounded-xl border text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors"
            :style="{ borderColor: `${activeAccentHex}55`, color: activeAccentHex }"
            title="Przenieś wpisane dane od razu do pełnego Kreatora Oferty PDF"
          >
            Pełna wycena PDF →
          </button>

          <div class="flex items-center gap-2 ml-auto">
            <button
              type="button"
              @click="$emit('close-draft')"
              class="px-4 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
            >
              Anuluj
            </button>
            <button
              type="button"
              :disabled="!draftForm.client_name.trim()"
              @click="submitDraftForm"
              class="px-5 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-45 hover:brightness-95 transition-all"
              :style="{ backgroundColor: activeAccentHex }"
            >
              Zapisz szkic
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- 2. MODAL: PODPIĘCIE SZKICU DO ISTNIEJĄCEJ OFERTY OES       -->
    <!-- ========================================================== -->
    <div
      v-if="showMerge"
      @click.self="$emit('close-merge')"
      class="fixed inset-0 z-[36360] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-2xl overflow-hidden flex flex-col max-h-[90dvh] sm:max-h-[88vh] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
      >
        <div
          class="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
        >
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>
            </div>
            <div>
              <h3 class="text-sm font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                Podepnij szkic / zlecenie do oferty OES
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Dołączy obiekty/stacje oraz powiązane zgłoszenia do wybranej oferty OES
              </p>
            </div>
          </div>

          <button
            type="button"
            @click="$emit('close-merge')"
            class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <div
          class="p-5 sm:p-6 space-y-4 overflow-y-auto modal-scrollbar flex-1"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <div
            v-if="mergeDraftOffer"
            class="p-3.5 rounded-2xl border text-xs"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <span class="text-slate-400 font-black uppercase text-[9.5px] tracking-wider block mb-0.5">Podpinany szkic / pozycja:</span>
            <span class="font-black" :class="isDark ? 'text-white' : 'text-slate-800'">{{ mergeDraftOffer.client_name || 'Brak klienta' }}</span>
            <span v-if="mergeDraftOffer.project_name" class="ml-2 text-slate-400 font-bold">• {{ mergeDraftOffer.project_name }}</span>
            <span class="ml-2 font-mono font-black" :style="{ color: activeAccentHex }">{{ formatCandidateStations(mergeDraftOffer) }}</span>
            <span v-if="mergeDraftOffer.ticket_ids" class="ml-2 font-mono font-bold text-sky-500">#{{ mergeDraftOffer.ticket_ids }}</span>
          </div>

          <input
            v-model="mergeSearchQuery"
            type="text"
            placeholder="Filtruj oferty docelowe po numerze OES, kliencie, zakresie lub QP..."
            class="aux-input w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
          />

          <div
            class="border rounded-2xl divide-y max-h-72 overflow-y-auto modal-scrollbar"
            :class="isDark ? 'bg-slate-900 border-slate-800 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
          >
            <div v-if="mergeCandidates.length === 0" class="py-8 text-center text-xs font-bold text-slate-400">
              Brak aktywnych ofert z nadanym numerem OES.
            </div>
            <label
              v-for="cand in mergeCandidates"
              :key="cand.id"
              class="p-3.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
              :style="selectedMergeTargetId === cand.id ? { backgroundColor: `${activeAccentHex}14` } : {}"
              :class="selectedMergeTargetId === cand.id ? '' : (isDark ? 'hover:bg-slate-800/70' : 'hover:bg-slate-50')"
            >
              <div class="flex items-start gap-2.5 min-w-0">
                <input
                  type="radio"
                  name="mergeTargetRadio"
                  :value="cand.id"
                  v-model="selectedMergeTargetId"
                  class="mt-1"
                  :style="{ accentColor: activeAccentHex }"
                />
                <div class="min-w-0">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-black font-mono text-xs" :class="isDark ? 'text-white' : 'text-slate-800'">{{ cand.offer_number }}</span>
                    <span
                      v-if="isSameMergeClient(cand)"
                      class="px-2 py-0.2 rounded-full text-[9.5px] font-black uppercase"
                      :style="{ backgroundColor: `${activeAccentHex}20`, color: activeAccentHex }"
                    >
                      Ten sam klient
                    </span>
                  </div>
                  <div class="text-[11px] text-slate-400 font-semibold truncate mt-0.5">
                    {{ cand.client_name }} • <span class="font-mono" :style="{ color: activeAccentHex }">{{ formatCandidateStations(cand) }}</span> • {{ cand.offer_date || '-' }}
                  </div>
                </div>
              </div>
              <div class="font-mono font-black text-xs shrink-0" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                {{ formatMoney(cand.total_netto) }}
              </div>
            </label>
          </div>
        </div>

        <div
          class="px-5 sm:px-6 py-4 border-t flex justify-end gap-2.5 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <button
            type="button"
            @click="$emit('close-merge')"
            class="px-5 py-2.5 rounded-xl border text-xs font-extrabold uppercase tracking-wider cursor-pointer"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            Anuluj
          </button>
          <button
            type="button"
            :disabled="!selectedMergeTargetId"
            @click="confirmMergeOffer"
            class="px-6 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-45 hover:brightness-95 transition-all"
            :style="{ backgroundColor: activeAccentHex }"
          >
            Podepnij pod wybraną ofertę
          </button>
        </div>
      </div>
    </div>

    <!-- ========================================================== -->
    <!-- 3. MODAL: TECZKA SPRAWY Z POZIOMU OFERT (0 MS + DRAG&DROP) -->
    <!-- ========================================================== -->
    <div
      v-if="showCaseFolder"
      @click.self="$emit('close-case-folder')"
      @paste="handleOfferCasePaste"
      class="fixed inset-0 z-[36360] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      :style="accentVars"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-2xl overflow-hidden flex flex-col max-h-[90dvh] sm:max-h-[88vh] transition-all"
        :class="[
          isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
          isOfferCaseDragOver ? 'ring-4 ring-[var(--aux-accent)]' : ''
        ]"
        @dragover.prevent="isOfferCaseDragOver = true"
        @dragleave.prevent="isOfferCaseDragOver = false"
        @drop.prevent="handleOfferCaseDrop"
      >
        <div
          class="px-5 sm:px-6 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          :class="isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-100 bg-white'"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
            >
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
            </div>
            <div class="min-w-0">
              <h3 class="text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                Teczka Oferty: {{ caseOffer?.offer_number && caseOffer?.offer_number !== '-' ? caseOffer.offer_number : (caseOffer?.pdf_name || caseOffer?.client_name || 'Szkic') }}
              </h3>
              <div class="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                {{ caseState.folderName || 'Ładowanie ścieżki na Dysku Google...' }}
              </div>
            </div>
          </div>
          <button
            type="button"
            @click="$emit('close-case-folder')"
            class="w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white' : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-700 hover:bg-slate-100'"
          >✕</button>
        </div>

        <div
          class="px-5 sm:px-6 py-3 border-b flex items-center justify-between flex-wrap gap-2 shrink-0"
          :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50 border-slate-200/80'"
        >
          <input
            ref="offerPdfQuickInputRef"
            type="file"
            class="hidden"
            accept=".pdf,application/pdf"
            @change="onQuickOfferPdfSelected"
          />
          <input
            ref="caseFileInputRef"
            type="file"
            multiple
            class="hidden"
            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
            @change="onCaseFileSelected"
          />

          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="triggerQuickOfferPdfInFolder"
              class="h-8 px-3.5 rounded-xl text-white text-[10px] font-black uppercase tracking-wider cursor-pointer hover:brightness-95 transition-all flex items-center gap-1.5 shadow-2xs"
              :style="{ backgroundColor: activeAccentHex }"
              title="Wgraj plik PDF oferty z dysku (0 ms + zapis w tle)"
            >
              <span>+ Dodaj Ofertę (PDF)</span>
            </button>

            <div
              class="flex items-center border rounded-xl overflow-hidden h-8 shadow-2xs"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-white border-slate-300'"
            >
              <select
                v-model="offerCaseUploadCategory"
                class="h-full text-[9.5px] font-black uppercase tracking-wider px-2 border-r outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                title="W Teczce Oferty tryb Auto odczytuje każdy plik PDF jako Ofertę"
              >
                <option value="[AUTO]">Auto (PDF = Oferta)</option>
                <option value="[OFERTA]">Oferta PDF</option>
                <option value="[RAPORT]">Raport PDF</option>
                <option value="[DIAGNOZA]">Foto / Diagnoza</option>
                <option value="[INNE]">Inny plik</option>
              </select>
              <button
                type="button"
                @click="triggerCaseUpload()"
                class="h-full px-2.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-600 hover:bg-sky-500/10 transition-colors cursor-pointer"
              >
                + Plik
              </button>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <a
              v-if="caseState.ofertyFolderUrl"
              :href="caseState.ofertyFolderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200' : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'"
            >
              Folder Ofert QP
            </a>
            <a
              v-if="caseState.folderUrl"
              :href="caseState.folderUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider flex items-center transition-colors"
              :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
            >
              Dysk Google ↗
            </a>
          </div>
        </div>

        <div
          class="p-5 sm:p-6 flex-1 overflow-y-auto modal-scrollbar space-y-2"
          :class="isDark ? 'bg-[#0b1120]/60' : 'bg-[#f8fafc]'"
        >
          <div v-if="caseState.loading && displayedOfferCaseFiles.length === 0" class="py-12 text-center text-xs font-bold text-slate-400 animate-pulse">
            Pobieranie zawartości teczki z Dysku Google...
          </div>

          <div v-else-if="caseState.error" class="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-bold text-rose-500">
            {{ caseState.error }}
          </div>

          <div v-else-if="displayedOfferCaseFiles.length === 0" class="py-12 text-center space-y-1">
            <div class="text-xs font-black uppercase tracking-wider text-slate-400">Teczka oferty jest pusta</div>
            <div class="text-[11px] font-medium text-slate-400">
              Upuść tutaj plik PDF (zostanie odczytany jako Oferta), kliknij „+ Dodaj Ofertę (PDF)” lub wklej zrzut ekranu (Ctrl+V).
            </div>
          </div>

          <div
            v-else
            v-for="f in displayedOfferCaseFiles"
            :key="f.id"
            class="p-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors"
            :class="isDark ? 'bg-slate-900 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300'"
          >
            <div class="flex items-center gap-3 min-w-0">
              <img
                v-if="f.thumbSrc"
                :src="f.thumbSrc"
                alt=""
                class="w-10 h-10 rounded-lg object-cover border shrink-0"
                :class="isDark ? 'border-slate-700' : 'border-slate-200'"
              />
              <div
                v-else
                class="w-10 h-10 rounded-lg flex items-center justify-center text-[9.5px] font-black shrink-0 border"
                :class="f.category === 'OFERTA'
                  ? 'bg-rose-500/10 text-rose-500 border-rose-500/30'
                  : (f.category === 'RAPORT' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' : (isDark ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200'))"
              >
                {{ f.category }}
              </div>

              <div class="min-w-0">
                <a
                  :href="f.url"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click="openDocUrlSafe(f.url, $event)"
                  class="font-extrabold text-xs truncate block transition-colors"
                  :class="isDark ? 'text-slate-100 hover:text-white' : 'text-slate-800 hover:text-slate-950'"
                >
                  {{ f.name }}
                </a>
                <div class="text-[10px] font-semibold text-slate-400 mt-0.5 flex items-center gap-1.5">
                  <span>{{ f.category }}</span>
                  <span>•</span>
                  <span v-if="f.isOptimistic" class="text-sky-500 font-bold animate-pulse">Zapis w tle (dostępny od razu)</span>
                  <span v-else>{{ f.updated || '-' }}</span>
                </div>
              </div>
            </div>

            <div class="flex items-center gap-1.5 shrink-0">
              <a
                :href="f.url"
                target="_blank"
                rel="noopener noreferrer"
                @click="openDocUrlSafe(f.url, $event)"
                class="px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase transition-colors"
                :class="isDark ? 'border-slate-700 text-slate-200 hover:bg-slate-800' : 'border-slate-200 text-slate-700 hover:bg-slate-50'"
              >
                Otwórz
              </a>
              <button
                v-if="canDeleteRecords && !f.isOptimistic"
                type="button"
                @click="removeOfferCaseFile(f)"
                class="px-2.5 py-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-[10px] font-black uppercase cursor-pointer transition-colors"
                title="Usuń plik z Teczki Oferty (przenieś do _ARCHIWUM_USUNIETE)"
              >
                Usuń
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useOffersStore } from '../stores/useOffersStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useGroupTicketsStore } from '../stores/useGroupTicketsStore'
import { useTheme } from '../composables/useTheme'
import {
  useModalIntelligence,
  isNoBillingExceptionSelected,
  caseFolderSyncVersion,
  mergeServerAndOptimisticCaseFiles,
  removeOptimisticCaseFile,
  enqueueSyncTask
} from '../composables/useModalIntelligence'

const DRAFT_QUICK_SCOPES = [
  'Wymiana przewodu CCS2',
  'Moduł mocy DC',
  'Pomiary UDT',
  'Przegląd roczny',
  'Uszkodzenie mechaniczne'
]

const props = defineProps({
  showDraft: Boolean,
  draftPrefill: { type: Object, default: null },
  showMerge: Boolean,
  mergeDraftOffer: { type: Object, default: null },
  showCaseFolder: Boolean,
  caseOffer: { type: Object, default: null }
})

const emit = defineEmits([
  'close-draft', 'draft-saved',
  'close-merge', 'merge-saved',
  'close-case-folder', 'notify'
])

const store = useOffersStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const stationsStore = useStationsStore()
const gtStore = useGroupTicketsStore()
const { isDark, primaryColor } = useTheme()
const {
  canDeleteRecords,
  ensureReferenceData,
  chargerModelSuggestions,
  suggestClients,
  suggestStations,
  findStationByQp,
  suggestTickets,
  findTicketByCode,
  systemDictionaries
} = useModalIntelligence()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--aux-accent': activeAccentHex.value }))

const formatMoney = (val) =>
  (Number(val) || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'

// 1. Szkic roboczy + 5 typów przedmiotu wyceny + inteligentne podpowiedzi
const draftClientInputRef = ref(null)
const activeDraftDrop = ref('')
const detectedDraftModel = ref('')

const draftForm = ref({
  client_name: '',
  scope_type: 'STATION',
  wyjatek_przy_zgloszeniu: '',
  station_qp: '',
  station_location: '',
  ticket_ids: '',
  eep_order: '',
  project_name: '',
  description: '',
  internal_notes: '',
  is_collective: false
})

const activeDraftScopeMeta = computed(() => {
  const sc = draftForm.value.scope_type || 'STATION'
  if (sc === 'CLIENT_LOCATION') {
    return {
      col1Label: 'Obiekt / Miejscowość',
      col1Placeholder: 'np. Gruczno / Zajezdnia MPK...',
      col2Label: 'Adres / Miejsce prac',
      col2Placeholder: 'Ulica, miasto...'
    }
  }
  if (sc === 'MODEL') {
    return {
      col1Label: 'Model / Sprzęt',
      col1Placeholder: 'np. Axon Easy 180 / Mobilka / SPM1B',
      col2Label: 'Lokalizacja / Dostawa',
      col2Placeholder: 'np. Wrocław / Magazyn klienta...'
    }
  }
  if (sc === 'BULK_ACTION') {
    return {
      col1Label: 'Etap / Zakres akcji',
      col1Placeholder: 'np. Etap I — 4 stacje / Przegląd sieci',
      col2Label: 'Obszar / Region',
      col2Placeholder: 'np. Polska / woj. mazowieckie...'
    }
  }
  if (sc === 'OTHER') {
    return {
      col1Label: 'Dotyczy (opcjonalnie)',
      col1Placeholder: 'np. Części zamienne / Wysyłka / Custom',
      col2Label: 'Miejsce dostawy / Szczegóły',
      col2Placeholder: 'Opcjonalnie...'
    }
  }
  return {
    col1Label: 'Stacja QP (opcjonalnie)',
    col1Placeholder: 'Brak QP (dopisz później)...',
    col2Label: 'Lokalizacja stacji',
    col2Placeholder: 'Miasto, ulica'
  }
})

const clientSuggestions = computed(() => suggestClients(draftForm.value.client_name, 8))
const stationSuggestions = computed(() =>
  draftForm.value.scope_type === 'STATION'
    ? suggestStations(draftForm.value.station_qp, draftForm.value.client_name, 8)
    : []
)
const isSavingDraftStation = ref(false)
const normalizedDraftManualQp = computed(() => {
  const raw = String(draftForm.value.station_qp || '').trim()
  if (!raw || raw === '-') return ''
  return /^\d{3,6}$/.test(raw) ? `QP-${raw}` : raw.toUpperCase()
})

const isUnregisteredDraftStation = computed(() => {
  if (draftForm.value.scope_type !== 'STATION') return false
  const code = normalizedDraftManualQp.value
  if (!code || code.length < 3) return false
  return !findStationByQp(code)
})

const quickRegisterDraftStationInDb = async () => {
  const qpCode = normalizedDraftManualQp.value
  if (!qpCode || isSavingDraftStation.value) return
  isSavingDraftStation.value = true
  try {
    const rawLoc = String(draftForm.value.station_location || '').trim()
    const cIdx = rawLoc.indexOf(',')
    const city = cIdx > -1 ? rawLoc.slice(0, cIdx).trim() : rawLoc
    const street = cIdx > -1 ? rawLoc.slice(cIdx + 1).trim() : ''
    const rec = {
      id: `st_${Date.now()}`,
      public_id: qpCode,
      client_id: draftForm.value.client_name.trim() || 'EKOEN',
      status: 'Działa',
      model: '',
      country: 'Polska',
      city,
      street
    }
    if (Array.isArray(stationsStore.stations)) stationsStore.stations = [rec, ...stationsStore.stations]
    if (typeof google !== 'undefined' && google.script?.run) {
      await new Promise((resolve, reject) => {
        google.script.run.withSuccessHandler(resolve).withFailureHandler(reject).saveStationToBase(rec)
      })
    }
    draftForm.value.station_qp = qpCode
    emit('notify', `Dopisano stację ${qpCode} do bazy sys_stations!`)
  } catch (err) {
    emit('notify', `Błąd zapisu stacji: ${err?.message || err}`)
  } finally {
    isSavingDraftStation.value = false
  }
}

const isDraftAxonCandidate = (tkOrCode) => {
  if (tkOrCode && typeof tkOrCode === 'object') {
    const mod = String(tkOrCode.module || tkOrCode.source || tkOrCode.sourceType || '').toLowerCase()
    if (mod === 'axon') return true
    if (tkOrCode.raw && !tkOrCode.raw.ekoen_code && !tkOrCode.raw.ticket_number && !tkOrCode.raw.gt_id) return true
    return /^(?:\d+|AC-\d{4}-\d+)$/i.test(String(tkOrCode.code || '').replace(/^#/, '').trim())
  }
  return /^(?:\d+|AC-\d{4}-\d+)$/i.test(String(tkOrCode || '').replace(/^#/, '').trim())
}

const ticketSuggestions = computed(() => {
  const qLow = String(draftForm.value.ticket_ids || '').trim().replace(/^#/, '').toLowerCase()
  const baseHits = suggestTickets(draftForm.value.ticket_ids, draftForm.value.scope_type === 'STATION' ? draftForm.value.station_qp : '', 16)
    .filter(tk => !isDraftAxonCandidate(tk))
  const gtHits = (gtStore.groups || [])
    .filter(g => {
      if (!g?.gt_number) return false
      if (!qLow) return !draftForm.value.client_name || String(g.client_name || '').toLowerCase().includes(draftForm.value.client_name.trim().toLowerCase())
      return `${g.gt_number} ${g.title || ''} ${g.client_name || ''}`.toLowerCase().includes(qLow)
    })
    .slice(0, 4)
    .map(g => ({
      code: g.gt_number,
      qp: `${(g.items || []).length} stacji`,
      title: g.title || '',
      clientName: g.client_name || '',
      description: g.description || ''
    }))
  return [...gtHits, ...baseHits].slice(0, 10)
})

const pickDraftClient = (c) => {
  draftForm.value.client_name = c.name
  activeDraftDrop.value = ''
}

const pickDraftStation = (st) => {
  draftForm.value.scope_type = 'STATION'
  draftForm.value.station_qp = st.qp
  if (st.location) draftForm.value.station_location = st.location
  if (!draftForm.value.client_name && st.clientName) draftForm.value.client_name = st.clientName
  detectedDraftModel.value = (st.model && st.model !== '-') ? st.model : ''
  if (!draftForm.value.ticket_ids && st.activeTicketId) {
    draftForm.value.ticket_ids = String(st.activeTicketId)
  }
  activeDraftDrop.value = ''
}

const onDraftQpInput = () => {
  if (draftForm.value.scope_type !== 'STATION') {
    detectedDraftModel.value = ''
    return
  }
  activeDraftDrop.value = 'qp'
  const exact = findStationByQp(draftForm.value.station_qp)
  if (exact) {
    if (!draftForm.value.station_location && exact.location) draftForm.value.station_location = exact.location
    if (!draftForm.value.client_name && exact.clientName) draftForm.value.client_name = exact.clientName
    detectedDraftModel.value = (exact.model && exact.model !== '-') ? exact.model : ''
  } else {
    detectedDraftModel.value = ''
  }
}

const pickDraftTicket = (tk) => {
  draftForm.value.ticket_ids = tk.code
  if (tk.qp && /(?:QP|ST)-\d+/i.test(tk.qp)) {
    draftForm.value.scope_type = 'STATION'
    draftForm.value.station_qp = tk.qp
  }
  if (tk.location) draftForm.value.station_location = tk.location
  if (!draftForm.value.client_name && tk.clientName) draftForm.value.client_name = tk.clientName
  if (!draftForm.value.eep_order && tk.eepOrder) draftForm.value.eep_order = tk.eepOrder
  if (!draftForm.value.project_name && tk.title) draftForm.value.project_name = tk.title
  if (!draftForm.value.description) {
    draftForm.value.description = [tk.description, tk.diagnosis ? `Diagnoza: ${tk.diagnosis}` : '', tk.partsStr ? `Części: ${tk.partsStr}` : '']
      .filter(Boolean)
      .join('\n')
  }
  detectedDraftModel.value = (tk.model && tk.model !== '-') ? tk.model : detectedDraftModel.value
  activeDraftDrop.value = ''
}

const onDraftTicketInput = () => {
  activeDraftDrop.value = 'ticket'
  const hit = findTicketByCode(draftForm.value.ticket_ids)
  if (hit) {
    if (!draftForm.value.station_qp && hit.qp && /(?:QP|ST)-\d+/i.test(hit.qp)) {
      draftForm.value.scope_type = 'STATION'
      draftForm.value.station_qp = hit.qp
    }
    if (!draftForm.value.station_location && hit.location) draftForm.value.station_location = hit.location
    if (!draftForm.value.client_name && hit.clientName) draftForm.value.client_name = hit.clientName
    if (!draftForm.value.project_name && hit.title) draftForm.value.project_name = hit.title
  }
}

watch(
  () => props.showDraft,
  (isOpen) => {
    if (!isOpen) return
    ensureReferenceData()
    activeDraftDrop.value = ''
    const p = props.draftPrefill || {}
    const initScope = p.scope_type ? String(p.scope_type).toUpperCase() : 'STATION'
    const stHit = (initScope === 'STATION' && p.station_qp) ? findStationByQp(p.station_qp) : null
    detectedDraftModel.value = (stHit?.model && stHit.model !== '-') ? stHit.model : ''

    showDraftWarrantyWarning.value = false
    draftWarrantyConfirmed.value = false

    draftForm.value = {
      client_name: p.client_name || stHit?.clientName || '',
      scope_type: initScope,
      wyjatek_przy_zgloszeniu: p.wyjatek_przy_zgloszeniu || systemDictionaries.value?.wyjatek_przy_zgloszeniu?.[0] || 'Brak (zgodnie z kartą stacji)',
      station_qp: p.station_qp || '',
      station_location: p.station_location || stHit?.location || '',
      ticket_ids: p.ticket_ids || '',
      eep_order: p.eep_order || '',
      project_name: p.project_name || '',
      description: p.description || '',
      internal_notes: p.internal_notes || '',
      is_collective: false
    }
    nextTick(() => draftClientInputRef.value?.focus())
  }
)

const normalizeDraftPayload = () => {
  const copy = { ...draftForm.value }
  if (copy.scope_type === 'STATION' && /^\d{3,6}$/.test(String(copy.station_qp || '').trim())) {
    copy.station_qp = `QP-${String(copy.station_qp).trim()}`
  }
  if (copy.ticket_ids) {
    const validEkoTokens = String(copy.ticket_ids)
      .split(/[,;\s]+/)
      .map(s => s.replace(/^#/, '').trim())
      .filter(tok => tok && !isDraftAxonCandidate(tok))
    copy.ticket_ids = validEkoTokens.join(', ')
  }
  copy.ticket_module = 'ekoen'
  return copy
}

const draftMatchedStationEntry = computed(() =>
  draftForm.value.scope_type === 'STATION' && draftForm.value.station_qp
    ? findStationByQp(draftForm.value.station_qp)
    : null
)

const draftExceptionOptions = computed(() => {
  const list = Array.isArray(systemDictionaries.value?.wyjatek_przy_zgloszeniu)
    ? [...systemDictionaries.value.wyjatek_przy_zgloszeniu]
    : ['Brak (zgodnie z kartą stacji)']
  const cur = String(draftForm.value.wyjatek_przy_zgloszeniu || '').trim()
  if (cur && !list.includes(cur)) list.push(cur)
  return list
})

const showDraftWarrantyWarning = ref(false)
const draftWarrantyConfirmed = ref(false)
const pendingDraftAction = ref('SAVE')

const needsDraftWarrantyCheck = () =>
  Boolean(
    draftForm.value.scope_type === 'STATION' &&
    draftMatchedStationEntry.value?.serviceProfile?.requiresCommercialOfferWarning &&
    isNoBillingExceptionSelected(draftForm.value.wyjatek_przy_zgloszeniu) &&
    !draftWarrantyConfirmed.value
  )

const confirmDraftWarrantyOverride = () => {
  draftWarrantyConfirmed.value = true
  showDraftWarrantyWarning.value = false
  if (pendingDraftAction.value === 'CREATOR') openDraftInFullCreator()
  else submitDraftForm()
}

const openDraftInFullCreator = () => {
  if (needsDraftWarrantyCheck()) {
    pendingDraftAction.value = 'CREATOR'
    showDraftWarrantyWarning.value = true
    return
  }
  const prefill = normalizeDraftPayload()
  emit('close-draft')
  store.openNewOfferFromTicket(prefill)
}

const submitDraftForm = async () => {
  if (!draftForm.value.client_name.trim()) return
  if (needsDraftWarrantyCheck()) {
    pendingDraftAction.value = 'SAVE'
    showDraftWarrantyWarning.value = true
    return
  }
  const res = await store.requestOfferFromTicket(normalizeDraftPayload())
  if (res && res.success) {
    emit('draft-saved')
    emit('close-draft')
  } else {
    emit('notify', res?.error || 'Nie udało się zapisać szkicu.')
  }
}

// 2. Podpięcie szkicu pod istniejącą ofertę OES
const mergeSearchQuery = ref('')
const selectedMergeTargetId = ref('')

watch(
  () => props.showMerge,
  (isOpen) => {
    if (!isOpen) return
    mergeSearchQuery.value = ''
    selectedMergeTargetId.value = ''
  }
)

const isSameMergeClient = (cand) => {
  const srcClient = String(props.mergeDraftOffer?.client_name || '').trim().toLowerCase()
  if (!srcClient) return false
  return String(cand.client_name || '').trim().toLowerCase() === srcClient
}

const formatCandidateStations = (cand) => {
  const scType = store.resolveOfferScopeType(cand)
  const scLabel = (store.OFFER_SCOPE_TYPES || []).find(s => s.id === scType)?.shortBadge || ''
  const pairs = store.extractOfferStationsPairs(cand)
  const labels = pairs.map(p => p.qp || p.location).filter(Boolean)
  if (labels.length === 0) return scType === 'STATION' ? 'Bez QP' : scLabel
  const base = labels.length <= 2 ? labels.join(', ') : `${labels[0]}, ${labels[1]} (+${labels.length - 2})`
  return scType !== 'STATION' ? `[${scLabel}] ${base}` : base
}

const mergeCandidates = computed(() => {
  const q = mergeSearchQuery.value.toLowerCase().trim()
  const draftId = props.mergeDraftOffer?.id

  const list = (store.offers || []).filter(x =>
    x.id !== draftId &&
    x.offer_number &&
    x.offer_number !== '-' &&
    x.status_offer !== 'ANULOWANE'
  )

  const filtered = q
    ? list.filter(x => `${x.offer_number} ${x.client_name} ${x.station_qp} ${x.project_name || ''} ${x.offer_date}`.toLowerCase().includes(q))
    : list

  return [...filtered].sort((a, b) => (isSameMergeClient(b) ? 1 : 0) - (isSameMergeClient(a) ? 1 : 0))
})

const confirmMergeOffer = async () => {
  if (!props.mergeDraftOffer || !selectedMergeTargetId.value) return
  const res = await store.mergeOfferIntoExisting(props.mergeDraftOffer.id, selectedMergeTargetId.value)
  if (res && res.success) {
    emit('merge-saved')
    emit('close-merge')
  } else {
    emit('notify', res?.error || 'Nie udało się połączyć ofert.')
  }
}

// 3. Teczka Sprawy Oferty (0 ms + FIFO + Auto PDF = [OFERTA])
const caseFileInputRef = ref(null)
const offerPdfQuickInputRef = ref(null)
const offerCaseUploadCategory = ref('[AUTO]')
const isOfferCaseDragOver = ref(false)
const caseState = ref({
  loading: false,
  error: '',
  folderName: '',
  folderUrl: '',
  ofertyFolderUrl: '',
  files: []
})

const offerCaseKeys = computed(() => {
  if (!props.caseOffer) return []
  const tTokens = String(props.caseOffer.ticket_ids || '')
    .split(/[,;\s]+/)
    .map(s => s.replace(/^#/, '').trim())
    .filter(Boolean)
  return [props.caseOffer.id, ...tTokens].filter(Boolean)
})

const resolveOfferCaseFileCategory = (f) => {
  const cat = String(f?.category || '').toUpperCase()
  if (['OFERTA', 'RAPORT', 'DIAGNOZA', 'INNE'].includes(cat)) return cat
  const tag = String(f?.categoryTag || f?.name || '').toUpperCase()
  if (tag.includes('[OFERTA') || tag.includes('OFERTA') || tag.includes('OES')) return 'OFERTA'
  if (tag.includes('[RAPORT') || tag.includes('RAPORT') || tag.includes('PROTOK')) return 'RAPORT'
  if (tag.includes('[DIAGNOZ') || String(f?.mimeType || '').startsWith('image/')) return 'DIAGNOZA'
  return 'INNE'
}

const displayedOfferCaseFiles = computed(() => {
  void caseFolderSyncVersion.value
  const merged = mergeServerAndOptimisticCaseFiles(offerCaseKeys.value, caseState.value.files || [])
  return merged.map(f => ({
    ...f,
    category: resolveOfferCaseFileCategory(f),
    thumbSrc: f.thumbUrl || (String(f.thumbnailUrl || '').startsWith('data:') ? f.thumbnailUrl : '')
  }))
})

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

watch(
  () => [props.showCaseFolder, props.caseOffer?.id],
  async ([isOpen, offId]) => {
    if (!isOpen || !offId) return
    offerCaseUploadCategory.value = '[AUTO]'
    caseState.value = {
      loading: true,
      error: '',
      folderName: '',
      folderUrl: '',
      ofertyFolderUrl: '',
      files: []
    }
    const res = await store.fetchOfferCaseFolder(offId)
    caseState.value.loading = false
    if (res && res.success) {
      caseState.value.folderName = res.folderName || ''
      caseState.value.folderUrl = res.folderUrl || ''
      caseState.value.ofertyFolderUrl = res.ofertyFolderUrl || ''
      caseState.value.files = res.files || []
    } else {
      caseState.value.error = res?.error || 'Nie udało się pobrać zawartości teczki.'
    }
  }
)

const triggerQuickOfferPdfInFolder = () => {
  if (offerPdfQuickInputRef.value) {
    offerPdfQuickInputRef.value.value = ''
    offerPdfQuickInputRef.value.click()
  }
}

const triggerCaseUpload = () => {
  if (caseFileInputRef.value) {
    caseFileInputRef.value.value = ''
    caseFileInputRef.value.click()
  }
}

const readLocalFileAsDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (ev) => resolve(String(ev.target?.result || ''))
    reader.onerror = (err) => reject(err)
    reader.readAsDataURL(file)
  })

const uploadFilesToOfferCase = async (filesList, forcedTag = '') => {
  const arr = Array.from(filesList || []).filter(Boolean)
  if (!props.caseOffer || arr.length === 0) return

  caseState.value.error = ''
  const chosenCat = forcedTag || offerCaseUploadCategory.value || '[AUTO]'
  let attachedOfferName = ''

  for (const file of arr) {
    const isPdf = String(file.type || '').toLowerCase().includes('pdf') || /\.pdf$/i.test(file.name)
    const treatAsOfferPdf = isPdf && (chosenCat === '[AUTO]' || chosenCat === '[OFERTA]')

    if (treatAsOfferPdf) {
      attachedOfferName = file.name
      await store.attachOfferPdfFromFile({
        file,
        offerId: props.caseOffer.id
      })
    } else {
      const dataUrl = await readLocalFileAsDataUrl(file)
      const res = await store.uploadFileToOfferFolder({
        offerId: props.caseOffer.id,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        base64Data: dataUrl,
        categoryTag: chosenCat,
        explicitCategory: chosenCat !== '[AUTO]'
      })
      if (res && Array.isArray(res.files)) {
        caseState.value.files = res.files
      }
    }
  }

  emit(
    'notify',
    attachedOfferName
      ? `Dodano ofertę PDF (${attachedOfferName}) — zapis na Dysku w tle!`
      : `Dodano pliki (${arr.length}) do Teczki Oferty — zapis w tle!`
  )
}

const onQuickOfferPdfSelected = async (e) => {
  const files = Array.from(e.target?.files || [])
  if (e.target) e.target.value = ''
  await uploadFilesToOfferCase(files, '[OFERTA]')
}

const onCaseFileSelected = async (e) => {
  const files = Array.from(e.target?.files || [])
  if (e.target) e.target.value = ''
  await uploadFilesToOfferCase(files)
}

const handleOfferCaseDrop = async (e) => {
  isOfferCaseDragOver.value = false
  const files = Array.from(e.dataTransfer?.files || [])
  await uploadFilesToOfferCase(files)
}

const handleOfferCasePaste = async (e) => {
  const items = e.clipboardData?.items
  if (!items) return
  const pasted = []
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file') {
      const f = items[i].getAsFile()
      if (f) pasted.push(f)
    }
  }
  if (pasted.length > 0) await uploadFilesToOfferCase(pasted)
}

const removeOfferCaseFile = (file) => {
  if (!canDeleteRecords.value || !props.caseOffer || !file) return
  const targetOffer = props.caseOffer
  const prevFiles = [...caseState.value.files]
  const prevPdfUrl = targetOffer.pdf_url
  const prevPdfName = targetOffer.pdf_name

  caseState.value.files = prevFiles.filter(x => x.id !== file.id && x.url !== file.url)
  removeOptimisticCaseFile(offerCaseKeys.value, file.id)

  if (targetOffer.pdf_url && (targetOffer.pdf_url === file.url || (file.id && String(targetOffer.pdf_url).includes(file.id)))) {
    targetOffer.pdf_url = ''
    targetOffer.pdf_name = ''
  }
  emit('notify', `Usunięto plik "${file.name}" z Teczki Oferty!`)

  if (typeof google === 'undefined' || !google.script?.run?.archiveFileInCaseFolder) return

  const firstTicket = String(targetOffer.ticket_ids || '').split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim()).filter(Boolean)[0] || targetOffer.id
  enqueueSyncTask('case_files', () =>
    new Promise((resolve, reject) => {
      google.script.run
        .withSuccessHandler((raw) => {
          const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
          if (parsed && parsed.success === false) reject(new Error(parsed.error || 'Błąd usuwania pliku'))
          else resolve(parsed)
        })
        .withFailureHandler(reject)
        .archiveFileInCaseFolder({
          ticketId: firstTicket,
          internalId: targetOffer.id,
          qpId: String(targetOffer.station_qp || '').split(/[\n,;]+/)[0]?.trim() || '',
          module: targetOffer.ticket_module || 'ekoen',
          fileId: file.id,
          fileUrl: file.url || ''
        })
    }),
  {
    onRollback: () => {
      caseState.value.files = prevFiles
      targetOffer.pdf_url = prevPdfUrl
      targetOffer.pdf_name = prevPdfName
      emit('notify', 'Błąd usuwania pliku na Dysku Google — przywrócono wpis.')
    }
  })
}

const closeTopAuxModal = () => {
  if (props.showDraft) { emit('close-draft'); return true }
  if (props.showMerge) { emit('close-merge'); return true }
  if (props.showCaseFolder) { emit('close-case-folder'); return true }
  return false
}

const handleKeydown = (e) => {
  if (e.key === 'Escape') closeTopAuxModal()
}

const handleAuxMobileBack = (e) => {
  if (closeTopAuxModal()) {
    e.preventDefault()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleAuxMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleAuxMobileBack)
})
</script>

<style scoped>
.aux-input:focus {
  border-color: var(--aux-accent);
}
.modal-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.modal-scrollbar::-webkit-scrollbar-track { background: transparent; }
.modal-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>