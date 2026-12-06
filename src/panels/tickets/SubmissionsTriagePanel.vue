<template>
  <div class="px-3.5 sm:px-6 lg:px-8 pt-2 pb-16 flex-1 flex flex-col gap-3.5 w-full">

    <!-- PUSTY STAN -->
    <div
      v-if="!isLoading && submissions.length === 0"
      class="border rounded-2xl p-10 text-center space-y-1.5 shadow-2xs"
      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
    >
      <div class="text-sm font-black uppercase tracking-wider">Brak zgłoszeń w wybranym widoku weryfikacji</div>
      <p class="text-xs font-semibold text-slate-400">
        Nowe zgłoszenia od klientów z Portalu B2B oraz z Infolinii pojawią się w tym miejscu przed przekształceniem w zlecenie serwisowe.
      </p>
    </div>

    <!-- SIATKA KART ZGŁOSZEŃ DO WERYFIKACJI -->
    <div v-else class="grid grid-cols-1 xl:grid-cols-2 gap-3.5 items-start">
      <div
        v-for="sub in submissions"
        :key="sub.id"
        class="border rounded-2xl overflow-hidden shadow-xs transition-all flex flex-col justify-between"
        :class="[
          isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90',
          getLeftBorderClass(sub)
        ]"
      >
        <div class="p-4 sm:p-5 space-y-3.5">
          <!-- Wiersz 1: Numer ZGL + Status Weryfikacji + Źródło + Data -->
          <div class="flex items-start justify-between gap-2.5 flex-wrap">
            <div class="flex items-center gap-2 flex-wrap">
              <span
                @click="$emit('copy', sub.ticket_number || sub.ekoen_code)"
                class="px-2.5 py-1 rounded-lg border font-mono font-black text-xs cursor-pointer hover:border-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-slate-100 border-slate-200 text-slate-800'"
                title="Kliknij, aby skopiować numer zgłoszenia"
              >
                #{{ sub.ticket_number || sub.ekoen_code }}
              </span>

              <span
                class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider"
                :class="getStatusMeta(sub).badgeClass"
              >
                {{ getStatusMeta(sub).label }}
              </span>

              <span
                class="px-2 py-0.5 rounded-md border text-[9.5px] font-extrabold uppercase tracking-wider"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
              >
                {{ getSourceLabel(sub) }}
              </span>

              <span class="px-2 py-0.5 rounded-md bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] text-[9.5px] font-black uppercase">
                {{ sub.priority || sub.category || 'AWARIA' }}
              </span>
            </div>

            <span class="text-[11px] font-mono font-bold text-slate-400 shrink-0">
              {{ formatStamp(sub.created_at) }}
            </span>
          </div>

          <!-- Wiersz 2: Tytuł zgłoszenia -->
          <div>
            <h3 class="text-sm sm:text-base font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
              {{ sub.subject || sub.title || 'Zgłoszenie serwisowe' }}
            </h3>
          </div>

          <!-- Wiersz 3: Ustrukturyzowane dane od Klienta / Infolinii (Stacja + Zgłaszający + Dostęp) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <!-- Boks A: Stacja i Zakres -->
            <div
              class="p-3 rounded-xl border space-y-1.5"
              :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Stacja / Lokalizacja</span>
                <span
                  v-if="matchStationInDb(sub)"
                  class="text-[9px] font-black uppercase text-[var(--acc)]"
                >
                  ✓ W bazie QP
                </span>
                <span
                  v-else
                  class="text-[9px] font-black uppercase text-amber-500"
                >
                  ⚠ Sprawdź QP
                </span>
              </div>

              <div class="flex items-center gap-2 flex-wrap">
                <button
                  v-if="sub.station_id || sub.qp_id"
                  type="button"
                  @click="$emit('open-analytics', sub.station_id || sub.qp_id)"
                  class="font-mono font-black text-sm text-[var(--acc)] hover:underline cursor-pointer"
                  title="Sprawdź historię stacji w bazie"
                >
                  {{ sub.station_id || sub.qp_id }}
                </button>
                <span v-else class="text-xs font-bold italic text-amber-500">Brak podanego numeru QP</span>

                <span v-if="getMeta(sub).evse && getMeta(sub).evse !== 'ALL'" class="px-1.5 py-0.5 rounded border text-[9.5px] font-extrabold" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-700'">
                  {{ getMeta(sub).evse }}
                </span>
              </div>

              <div class="text-[11px] font-semibold text-slate-400 leading-snug">
                {{ [sub.city, sub.street || sub.address].filter(Boolean).join(', ') || matchStationInDb(sub)?.location || 'Brak podanego adresu' }}
              </div>

              <div v-if="sub.manufacturer || getMeta(sub).station_model || matchStationInDb(sub)?.model" class="text-[10.5px] font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                Model: {{ sub.manufacturer || getMeta(sub).station_model || matchStationInDb(sub)?.model }}
              </div>

              <div v-if="getMeta(sub).preferred_date" class="text-[10.5px] font-mono font-black text-sky-500">
                Preferowany termin: {{ getMeta(sub).preferred_date }}
              </div>
            </div>

            <!-- Boks B: Klient, Kontakt i Zasady Wejścia -->
            <div
              class="p-3 rounded-xl border space-y-1.5"
              :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'"
            >
              <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">Zgłaszający i Kontakt</div>
              <div class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ getMeta(sub).company_name || sub.client || sub.contact_name || matchStationInDb(sub)?.clientName || 'Nieokreślony klient' }}
              </div>

              <div v-if="getMeta(sub).contact_person || sub.contact_person" class="text-[11px] font-bold" :class="isDark ? 'text-slate-300' : 'text-slate-700'">
                Osoba: {{ getMeta(sub).contact_person || sub.contact_person }}
              </div>

              <div class="flex items-center gap-2 flex-wrap text-[11px] font-mono">
                <a
                  v-if="sub.contact_phone"
                  :href="`tel:${String(sub.contact_phone).replace(/[^\d+]/g, '')}`"
                  class="font-black text-[var(--acc)] hover:underline"
                >
                  📞 {{ sub.contact_phone }}
                </a>
                <span
                  v-if="sub.contact_email"
                  @click="$emit('copy', sub.contact_email)"
                  class="text-slate-400 truncate max-w-[190px] cursor-pointer hover:text-[var(--acc)]"
                >
                  ✉ {{ sub.contact_email }}
                </span>
              </div>

              <div
                v-if="getMeta(sub).access_type || getMeta(sub).access_notes"
                class="pt-1 border-t text-[10.5px] font-semibold leading-snug"
                :class="isDark ? 'border-slate-800 text-amber-300/90' : 'border-slate-200/80 text-amber-800'"
              >
                🔑 {{ [getMeta(sub).access_type, getMeta(sub).access_notes].filter(Boolean).join(' — ') }}
              </div>
            </div>
          </div>

          <!-- Wiersz 4: Pełny opis zgłoszenia -->
          <div
            class="p-3 rounded-xl border text-xs whitespace-pre-wrap break-words leading-relaxed max-h-40 overflow-y-auto sub-scrollbar"
            :class="isDark ? 'bg-slate-950/75 border-slate-800 text-slate-200' : 'bg-slate-50/70 border-slate-200/80 text-slate-700'"
          >
            {{ sub.description || 'Brak opisu szczegółowego.' }}
          </div>

          <!-- Wiersz 5: Komunikat weryfikacyjny (Powód odrzucenia lub Prośba o uzupełnienie + Historia) -->
          <div
            v-if="sub.verification_note || (getMeta(sub).history && getMeta(sub).history.length > 1)"
            class="p-3 rounded-xl border text-xs space-y-1.5"
            :class="String(sub.verification_status).toUpperCase() === 'REJECTED'
              ? (isDark ? 'bg-rose-500/10 border-rose-500/35 text-rose-200' : 'bg-rose-50 border-rose-200 text-rose-900')
              : (String(sub.verification_status).toUpperCase() === 'INFO_REQUESTED'
                ? (isDark ? 'bg-amber-500/10 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900')
                : (isDark ? 'bg-sky-500/10 border-sky-500/35 text-sky-200' : 'bg-sky-50 border-sky-200 text-sky-900'))"
          >
            <div v-if="sub.verification_note" class="font-bold">
              <span class="uppercase text-[9.5px] font-black tracking-wider block opacity-80 mb-0.5">
                {{ String(sub.verification_status).toUpperCase() === 'REJECTED' ? 'Powód odrzucenia:' : 'Ostatnia uwaga weryfikatora:' }}
              </span>
              {{ sub.verification_note }}
            </div>

            <div v-if="getMeta(sub).history && getMeta(sub).history.length > 1" class="pt-1.5 border-t border-current/15 space-y-1 text-[10.5px] opacity-90">
              <div v-for="(h, hIdx) in getMeta(sub).history.slice(-3)" :key="hIdx" class="flex items-baseline gap-1.5">
                <span class="font-mono text-[9.5px] opacity-75 shrink-0">{{ h.at }}</span>
                <span class="font-semibold">{{ h.text }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- DOLNY PASEK DECYZJI WERYFIKACYJNYCH -->
        <div
          class="px-4 sm:px-5 py-3 border-t flex items-center justify-between gap-2 flex-wrap"
          :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'"
        >
          <div class="flex items-center gap-1.5">
            <button
              type="button"
              @click="$emit('open-attachments', sub)"
              class="h-9 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-amber-300 hover:border-amber-400' : 'bg-white border-slate-200 text-amber-700 hover:bg-amber-50'"
              title="Podgląd zdjęć i plików załączonych do zgłoszenia"
            >
              <span>📁 Załączniki</span>
            </button>

            <button
              v-if="String(sub.verification_status).toUpperCase() !== 'REJECTED'"
              type="button"
              @click="openSupplementModal(sub)"
              class="h-9 px-3 rounded-xl border text-[10.5px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
              :class="String(sub.verification_status).toUpperCase() === 'INFO_REQUESTED'
                ? 'bg-amber-500 text-white border-amber-500 hover:bg-amber-600 shadow-xs'
                : (isDark ? 'bg-slate-900 border-slate-700 text-slate-300 hover:border-[var(--acc)]' : 'bg-white border-slate-200 text-slate-700 hover:border-[var(--acc)]')"
            >
              ✎ Uzupełnij dane
            </button>
          </div>

          <!-- Trzy główne akcje weryfikatora (Akceptuj / Poproś o uzupełnienie / Odrzuć) -->
          <div v-if="canVerify" class="flex items-center gap-1.5 ml-auto flex-wrap">
            <button
              v-if="String(sub.verification_status).toUpperCase() !== 'REJECTED'"
              type="button"
              @click="openDecisionModal(sub, 'REJECT')"
              class="h-9 px-3 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
            >
              ✕ Odrzuć
            </button>

            <button
              v-if="String(sub.verification_status).toUpperCase() !== 'REJECTED'"
              type="button"
              @click="openDecisionModal(sub, 'REQUEST_INFO')"
              class="h-9 px-3 rounded-xl border border-amber-500/40 bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-300 hover:text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
            >
              ? Do uzupełnienia
            </button>

            <button
              type="button"
              @click="openApproveModal(sub)"
              class="h-9 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
            >
              <span>✓ Akceptuj → Zlecenie</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- MODAL 1: AKCEPTACJA ZGŁOSZENIA I UTWORZENIE ZLECENIA EKOEN          -->
    <!-- =================================================================== -->
    <Teleport to="body">
      <div
        v-if="approveModal.show"
        :style="accentCssVars"
        @click.self="approveModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitApprove"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[92dvh] overflow-y-auto sub-scrollbar p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-start justify-between gap-3 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="text-sm font-black uppercase tracking-wider">Akceptacja i utworzenie Zlecenia</h3>
                <span class="px-2 py-0.5 rounded-lg bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] font-mono text-xs font-black">
                  → #{{ predictedWorkOrderCode }}
                </span>
              </div>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Zgłoszenie <strong class="font-mono">#{{ approveModal.sub?.ticket_number }}</strong> zmieni się w oficjalne zlecenie w zakładce Ekoen.
              </p>
            </div>
            <button type="button" @click="approveModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <!-- Stacja QP z podpowiedziami z bazy -->
            <div class="relative">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Stacja QP (weryfikacja)</label>
              <input
                v-model="approveForm.qp_id"
                @focus="showApproveQpDrop = true"
                @input="onApproveQpInput"
                type="text"
                placeholder="np. QP-20536 (puste = BEZ-QP)"
                class="w-full h-10 px-3.5 rounded-xl border font-mono text-xs font-black uppercase focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
              />
              <div
                v-if="showApproveQpDrop && approveQpSuggestions.length > 0"
                class="absolute left-0 right-0 top-full mt-1 rounded-2xl border shadow-2xl z-50 max-h-44 overflow-y-auto sub-scrollbar divide-y"
                :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
              >
                <button
                  v-for="cand in approveQpSuggestions"
                  :key="cand.qp"
                  type="button"
                  @mousedown.prevent="pickApproveStation(cand)"
                  class="w-full px-3 py-2 text-left text-xs hover:bg-[var(--acc-soft)] cursor-pointer flex items-center justify-between gap-2"
                >
                  <span class="font-mono font-black text-[var(--acc)]">{{ cand.qp }}</span>
                  <span class="text-[10.5px] text-slate-400 truncate">{{ [cand.clientName, cand.city].filter(Boolean).join(' • ') }}</span>
                </button>
              </div>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Przypisz Serwisanta (opcjonalnie)</label>
              <select
                v-model="approveForm.technician_id"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="">-- Pula otwarta (Przypisz później) --</option>
                <option v-for="t in techList" :key="t.id || t.name || t" :value="t.name || t">
                  {{ t.name || t }}
                </option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kategoria</label>
              <select
                v-model="approveForm.category"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="AWARIA">AWARIA</option>
                <option value="URUCHOMIENIE">URUCHOMIENIE</option>
                <option value="PRZEGLAD">PRZEGLĄD</option>
                <option value="JAKOSC">JAKOŚĆ / REWORK</option>
                <option value="OFERTA">OFERTA</option>
              </select>
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miasto</label>
              <input v-model="approveForm.city" type="text" class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ulica</label>
              <input v-model="approveForm.street" type="text" class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Tytuł zlecenia *</label>
            <input
              v-model="approveForm.title"
              type="text"
              required
              class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Notatka wewnętrzna dla technika</label>
              <input
                v-model="approveForm.notes"
                type="text"
                placeholder="Uwagi realizacyjne (tylko dla serwisu)..."
                class="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komunikat dla klienta (opcjonalnie)</label>
              <input
                v-model="approveForm.clientNote"
                type="text"
                placeholder="Widoczny na osi czasu w Portalu..."
                class="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              />
            </div>
          </div>

          <div class="pt-3 border-t flex items-center justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="approveModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button
              type="submit"
              :disabled="isMutating"
              class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
            >
              {{ isMutating ? 'Tworzenie...' : `✓ Utwórz zlecenie #${predictedWorkOrderCode}` }}
            </button>
          </div>
        </form>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL 2: PROŚBA O UZUPEŁNIENIE LUB ODRZUCENIE ZGŁOSZENIA          -->
      <!-- ================================================================= -->
      <div
        v-if="decisionModal.show"
        :style="accentCssVars"
        @click.self="decisionModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitDecision"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-lg max-h-[90dvh] overflow-y-auto sub-scrollbar p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-start justify-between gap-3 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <h3 class="text-sm font-black uppercase tracking-wider" :class="decisionModal.mode === 'REJECT' ? 'text-rose-500' : 'text-amber-500'">
                {{ decisionModal.mode === 'REJECT' ? 'Odrzucenie zgłoszenia' : 'Prośba o uzupełnienie informacji' }}
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Zgłoszenie <strong class="font-mono">#{{ decisionModal.sub?.ticket_number }}</strong> — wpisana wiadomość trafi do klienta / infolinii.
              </p>
            </div>
            <button type="button" @click="decisionModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <div class="space-y-1.5">
            <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">Szybkie szablony wiadomości:</span>
            <div class="flex flex-wrap gap-1.5">
              <button
                v-for="tpl in activeDecisionTemplates"
                :key="tpl"
                type="button"
                @click="decisionModal.note = tpl"
                class="px-2.5 py-1.5 rounded-xl border text-[10.5px] font-bold text-left cursor-pointer transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-slate-500' : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'"
              >
                + {{ tpl }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
              {{ decisionModal.mode === 'REJECT' ? 'Powód odrzucenia (widoczny dla klienta / infolinii) *' : 'Co należy uzupełnić lub wyjaśnić? *' }}
            </label>
            <textarea
              v-model="decisionModal.note"
              rows="4"
              required
              :placeholder="decisionModal.mode === 'REJECT'
                ? 'Opisz powód odrzucenia zgłoszenia...'
                : 'Napisz dokładnie jakich danych brakuje lub co się nie zgadza...'"
              class="w-full p-3.5 rounded-xl border text-xs font-medium focus:outline-none resize-y"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 focus:border-[var(--acc)]' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800 focus:border-[var(--acc)]'"
            ></textarea>
          </div>

          <div class="pt-3 border-t flex items-center justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="decisionModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button
              type="submit"
              :disabled="isMutating || !decisionModal.note.trim()"
              class="h-10 px-6 rounded-xl text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
              :class="decisionModal.mode === 'REJECT' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-500 hover:bg-amber-600'"
            >
              {{ isMutating ? 'Zapisywanie...' : (decisionModal.mode === 'REJECT' ? '✕ Odrzuć zgłoszenie' : 'Wyślij prośbę o uzupełnienie') }}
            </button>
          </div>
        </form>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL 3: UZUPEŁNIENIE DANYCH PRZEZ INFOLINIĘ / BIURO              -->
      <!-- ================================================================= -->
      <div
        v-if="supplementModal.show"
        :style="accentCssVars"
        @click.self="supplementModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitSupplement"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[92dvh] overflow-y-auto sub-scrollbar p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-start justify-between gap-3 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <h3 class="text-sm font-black uppercase tracking-wider">Uzupełnienie danych zgłoszenia #{{ supplementModal.sub?.ticket_number }}</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">Po zapisaniu zgłoszenie wróci do kolejki weryfikacji ze znacznikiem „Uzupełniono”.</p>
            </div>
            <button type="button" @click="supplementModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <div
            v-if="supplementModal.sub?.verification_note"
            class="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-xs font-bold"
            :class="isDark ? 'text-amber-200' : 'text-amber-900'"
          >
            <span class="block text-[9.5px] font-black uppercase tracking-wider opacity-80 mb-0.5">Pytanie od weryfikatora:</span>
            {{ supplementModal.sub.verification_note }}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Numer QP</label>
              <input v-model="supplementForm.qp" type="text" placeholder="np. QP-20536" class="w-full h-10 px-3 rounded-xl border font-mono text-xs font-black uppercase focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miasto</label>
              <input v-model="supplementForm.city" type="text" class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ulica</label>
              <input v-model="supplementForm.street" type="text" class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Osoba kontaktowa / Firma</label>
              <input v-model="supplementForm.contact_name" type="text" class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Telefon kontaktowy</label>
              <input v-model="supplementForm.contact_phone" type="text" class="w-full h-10 px-3 rounded-xl border font-mono text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Wyjaśnienie / Dodatkowe informacje *</label>
            <textarea
              v-model="supplementForm.replyText"
              rows="3"
              required
              placeholder="Wpisz brakujące dane lub odpowiedź dla dyspozytora..."
              class="w-full p-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-y"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
            ></textarea>
          </div>

          <div class="pt-3 border-t flex items-center justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="supplementModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button
              type="submit"
              :disabled="isMutating || !supplementForm.replyText.trim()"
              class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
            >
              {{ isMutating ? 'Wysyłanie...' : '✓ Zapisz i przekaż do weryfikacji' }}
            </button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useTicketsStore, parseSubmissionMeta } from '../../stores/useTicketsStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

const REQUEST_INFO_TEMPLATES = [
  'Prosimy o weryfikację numeru stacji QP z tabliczki znamionowej.',
  'Niezrozumiały opis usterki — prosimy o doprecyzowanie objawów lub zdjęcie ekranu ładowarki.',
  'Niezgodność adresu lokalizacji ze wskazanym numerem stacji QP.',
  'Prosimy o podanie numeru telefonu do osoby na obiekcie oraz zasad wjazdu.'
]

const REJECT_TEMPLATES = [
  'Usterka rozwiązana zdalnie (wykonano restart i diagnostykę OCPP — stacja sprawna).',
  'Duplikat — dla tej stacji prowadzone jest już aktywne zlecenie serwisowe.',
  'Wskazana stacja nie jest objęta obsługą serwisową / gwarancyjną EKOEN.',
  'Zgłoszenie anulowane po uzgodnieniu ze zgłaszającym.'
]

defineProps({
  submissions: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  canVerify: { type: Boolean, default: false },
  techList: { type: Array, default: () => [] }
})

const emit = defineEmits(['open-attachments', 'open-analytics', 'copy', 'notify', 'jump-to-order'])

const store = useTicketsStore()
const { isDark, accentCssVars, ensureReferenceData, findStationByQp, suggestStations } = useModalIntelligence()

const isMutating = ref(false)
const showApproveQpDrop = ref(false)

const getMeta = (sub) => parseSubmissionMeta(sub)

const matchStationInDb = (sub) => {
  const qp = String(sub?.station_id || sub?.qp_id || '').trim()
  if (!qp) return null
  return findStationByQp(qp)
}

const getSourceLabel = (sub) => {
  const m = getMeta(sub)
  if (m.source === 'PORTAL_KLIENTA' || sub?.portal_user) {
    return `Portal Klienta${sub?.portal_user ? ' • ' + sub.portal_user : ''}`
  }
  return `Infolinia${sub?.submitted_by ? ' • ' + sub.submitted_by : ''}`
}

const getStatusMeta = (sub) => {
  const vs = String(sub?.verification_status || 'PENDING').toUpperCase()
  const supCount = Number(getMeta(sub).supplement_count) || 0

  if (vs === 'REJECTED') {
    return {
      label: 'Odrzucone',
      badgeClass: isDark.value ? 'bg-rose-500/20 border-rose-500/45 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'
    }
  }
  if (vs === 'INFO_REQUESTED') {
    return {
      label: 'Czeka na uzupełnienie',
      badgeClass: isDark.value ? 'bg-amber-500/20 border-amber-500/45 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800'
    }
  }
  if (supCount > 0) {
    return {
      label: `Uzupełniono (${supCount}) • Do weryfikacji`,
      badgeClass: isDark.value ? 'bg-sky-500/20 border-sky-500/45 text-sky-300' : 'bg-sky-50 border-sky-300 text-sky-800'
    }
  }
  return {
    label: 'Nowe • Do weryfikacji',
    badgeClass: 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
  }
}

const getLeftBorderClass = (sub) => {
  const vs = String(sub?.verification_status || 'PENDING').toUpperCase()
  if (vs === 'REJECTED') return 'border-l-[5px] !border-l-rose-500 opacity-80'
  if (vs === 'INFO_REQUESTED') return 'border-l-[5px] !border-l-amber-500'
  if ((Number(getMeta(sub).supplement_count) || 0) > 0) return 'border-l-[5px] !border-l-sky-500'
  return 'border-l-[5px] !border-l-[var(--acc)]'
}

const formatStamp = (raw) => {
  if (!raw) return '-'
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16).replace('T', ' ')
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// --- 1. AKCEPTACJA I TWORZENIE ZLECENIA ---
const approveModal = ref({ show: false, sub: null })
const approveForm = ref({
  qp_id: '',
  technician_id: '',
  category: 'AWARIA',
  city: '',
  street: '',
  manufacturer: '',
  title: '',
  notes: '',
  clientNote: ''
})

const predictedWorkOrderCode = computed(() =>
  store.computeNextStationTicketNumber(approveForm.value.qp_id)
)

const approveQpSuggestions = computed(() =>
  suggestStations(approveForm.value.qp_id, '', 7)
)

const openApproveModal = (sub) => {
  ensureReferenceData()
  const dbSt = matchStationInDb(sub)
  approveModal.value = { show: true, sub }
  approveForm.value = {
    qp_id: sub.station_id || sub.qp_id || dbSt?.qp || '',
    technician_id: sub.technician_id || dbSt?.techName || '',
    category: String(sub.priority || sub.category || 'AWARIA').toUpperCase(),
    city: sub.city || dbSt?.city || '',
    street: sub.street || sub.address || dbSt?.street || '',
    manufacturer: sub.manufacturer || getMeta(sub).station_model || dbSt?.model || '',
    title: sub.subject || sub.title || '',
    notes: sub.notes || '',
    clientNote: ''
  }
  showApproveQpDrop.value = false
}

const onApproveQpInput = () => {
  showApproveQpDrop.value = true
  const hit = findStationByQp(approveForm.value.qp_id)
  if (hit) {
    if (!approveForm.value.city && hit.city) approveForm.value.city = hit.city
    if (!approveForm.value.street && hit.street) approveForm.value.street = hit.street
    if (!approveForm.value.manufacturer && hit.model && hit.model !== '-') approveForm.value.manufacturer = hit.model
    if (!approveForm.value.technician_id && hit.techName) approveForm.value.technician_id = hit.techName
  }
}

const pickApproveStation = (cand) => {
  approveForm.value.qp_id = cand.qp
  if (cand.city) approveForm.value.city = cand.city
  if (cand.street) approveForm.value.street = cand.street
  if (cand.model && cand.model !== '-') approveForm.value.manufacturer = cand.model
  if (!approveForm.value.technician_id && cand.techName) approveForm.value.technician_id = cand.techName
  showApproveQpDrop.value = false
}

const submitApprove = async () => {
  if (!approveModal.value.sub || isMutating.value) return
  isMutating.value = true
  try {
    const sub = approveModal.value.sub
    const res = await store.reviewSubmission({
      ticketId: sub.id,
      action: 'APPROVE',
      note: approveForm.value.clientNote.trim(),
      overrides: {
        qp_id: approveForm.value.qp_id.trim().toUpperCase(),
        technician_id: approveForm.value.technician_id,
        category: approveForm.value.category,
        city: approveForm.value.city.trim(),
        street: approveForm.value.street.trim(),
        manufacturer: approveForm.value.manufacturer.trim(),
        title: approveForm.value.title.trim(),
        notes: approveForm.value.notes.trim()
      }
    })
    approveModal.value.show = false
    const code = res?.ticketNumber || predictedWorkOrderCode.value
    emit('notify', `Zaakceptowano zgłoszenie → utworzono zlecenie #${code}!`)
    emit('jump-to-order', code)
  } catch (err) {
    emit('notify', err?.message || 'Błąd akceptacji zgłoszenia.')
  } finally {
    isMutating.value = false
  }
}

// --- 2. PROŚBA O UZUPEŁNIENIE / ODRZUCENIE ---
const decisionModal = ref({ show: false, mode: 'REQUEST_INFO', sub: null, note: '' })

const activeDecisionTemplates = computed(() =>
  decisionModal.value.mode === 'REJECT' ? REJECT_TEMPLATES : REQUEST_INFO_TEMPLATES
)

const openDecisionModal = (sub, mode) => {
  decisionModal.value = {
    show: true,
    mode,
    sub,
    note: ''
  }
}

const submitDecision = async () => {
  const { sub, mode, note } = decisionModal.value
  if (!sub || !note.trim() || isMutating.value) return
  isMutating.value = true
  try {
    await store.reviewSubmission({
      ticketId: sub.id,
      action: mode,
      note: note.trim()
    })
    decisionModal.value.show = false
    emit('notify', mode === 'REJECT'
      ? `Odrzucono zgłoszenie #${sub.ticket_number} z informacją zwrotną.`
      : `Wysłano prośbę o uzupełnienie dla #${sub.ticket_number}!`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu decyzji.')
  } finally {
    isMutating.value = false
  }
}

// --- 3. UZUPEŁNIENIE DANYCH PRZEZ INFOLINIĘ / BIURO ---
const supplementModal = ref({ show: false, sub: null })
const supplementForm = ref({
  qp: '',
  city: '',
  street: '',
  contact_name: '',
  contact_phone: '',
  replyText: ''
})

const openSupplementModal = (sub) => {
  supplementModal.value = { show: true, sub }
  supplementForm.value = {
    qp: sub.station_id || sub.qp_id || '',
    city: sub.city || '',
    street: sub.street || sub.address || '',
    contact_name: sub.contact_name || sub.client || '',
    contact_phone: sub.contact_phone || '',
    replyText: ''
  }
}

const submitSupplement = async () => {
  if (!supplementModal.value.sub || !supplementForm.value.replyText.trim() || isMutating.value) return
  isMutating.value = true
  try {
    const sub = supplementModal.value.sub
    await store.supplementSubmission({
      ticketId: sub.id,
      qp: supplementForm.value.qp.trim().toUpperCase(),
      city: supplementForm.value.city.trim(),
      street: supplementForm.value.street.trim(),
      contact_name: supplementForm.value.contact_name.trim(),
      contact_phone: supplementForm.value.contact_phone.trim(),
      replyText: supplementForm.value.replyText.trim()
    })
    supplementModal.value.show = false
    emit('notify', `Uzupełniono dane zgłoszenia #${sub.ticket_number} — przekazano do weryfikacji!`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu uzupełnienia.')
  } finally {
    isMutating.value = false
  }
}
</script>

<style scoped>
.sub-scrollbar::-webkit-scrollbar { width: 5px; height: 5px; }
.sub-scrollbar::-webkit-scrollbar-track { background: transparent; }
.sub-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
</style>