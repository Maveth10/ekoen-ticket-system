<template>
  <div
    @click="openDispatchSubId = ''"
    class="px-3.5 sm:px-6 lg:px-8 pt-2 pb-16 flex-1 flex flex-col gap-3.5 w-full"
  >

    <!-- PUSTY STAN -->
    <div
      v-if="!isLoading && submissions.length === 0"
      class="border rounded-2xl p-10 text-center space-y-1.5 shadow-2xs"
      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
    >
      <div class="text-sm font-black uppercase tracking-wider">Brak zgłoszeń w tym widoku</div>
      <p class="text-xs font-semibold text-slate-400">
        {{ canHotlineTriage
          ? 'Nowe zgłoszenia od konsultantów Call Center pojawią się tutaj do rozdzielenia na odpowiedni dział.'
          : 'Zgłoszenia od Klientów B2B oraz przekazane przez Koordynatora Infolinii pojawią się w tym miejscu.'
        }}
      </p>
    </div>

    <template v-else>
      <!-- =============================================================== -->
      <!-- 1. WIDOK MOBILNY I TABLETOWY (< 1024px — ZWARTE KARTY TERENOWE) -->
      <!-- =============================================================== -->
      <div class="lg:hidden grid grid-cols-1 md:grid-cols-2 gap-3 items-start">
        <div
          v-for="(sub, idx) in submissions"
          :key="'msub_' + sub.id"
          class="border rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3 transition-colors"
          :class="[
            isDark
              ? (idx % 2 === 0 ? 'bg-slate-900 border-slate-800' : 'bg-slate-800/90 border-slate-700')
              : (idx % 2 === 0 ? 'bg-white border-slate-200/90' : 'bg-slate-100/90 border-slate-300/80'),
            getLeftBorderClass(sub)
          ]"
        >
          <div class="space-y-2.5">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  v-if="sub.station_id || sub.qp_id"
                  type="button"
                  @click="$emit('open-analytics', sub.station_id || sub.qp_id)"
                  class="text-base font-black font-mono text-[#58b347] hover:underline cursor-pointer"
                >
                  {{ sub.station_id || sub.qp_id }}
                </button>
                <span
                  @click="$emit('copy', sub.ticket_number || sub.ekoen_code)"
                  class="px-2 py-0.5 rounded-md border text-[10.5px] font-mono font-black cursor-pointer"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                >
                  #{{ sub.ticket_number || sub.ekoen_code }}
                </span>
                <span class="text-[10px] font-extrabold uppercase text-blue-600">
                  {{ sub.priority || sub.category || 'AWARIA' }}
                </span>
              </div>

              <button
                type="button"
                @click="openInHotlineForum(sub)"
                class="h-7 px-2.5 rounded-lg border border-[#58b347]/40 bg-[#f0f7f1] text-[#2c6623] text-[9.5px] font-black uppercase cursor-pointer shrink-0"
              >
                💬 Wątek ↗
              </button>
            </div>

            <div class="text-xs font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
              {{ getMeta(sub).company_name || sub.client || sub.contact_name || 'Nieokreślony klient' }}
            </div>

            <div class="p-2.5 rounded-xl border text-xs" :class="isDark ? 'bg-slate-950/60 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200/70 text-slate-600'">
              <div class="font-black mb-0.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ sub.subject || sub.title || 'Zgłoszenie' }}</div>
              <div class="text-[11px] whitespace-pre-line line-clamp-3">{{ sub.description || '-' }}</div>
            </div>
          </div>

          <div class="space-y-2 pt-2 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2.5 py-1 rounded-full border text-[9.5px] font-extrabold uppercase" :class="getStatusMeta(sub).pillClass">
                {{ getStatusMeta(sub).label }}
              </span>
              <div class="flex items-center gap-1">
                <button type="button" @click="$emit('open-attachments', sub)" class="h-8 px-2.5 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-black uppercase cursor-pointer">📁</button>
                <button v-if="String(sub.verification_status).toUpperCase() !== 'REJECTED'" type="button" @click="openSupplementModal(sub)" class="h-8 px-2.5 rounded-xl border text-[10px] font-black uppercase cursor-pointer" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'">✎ Dane</button>
              </div>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-if="!isHotlineStage(sub) && canVerifyInTargetDept(sub)"
                type="button"
                @click="openApproveModal(sub)"
                class="flex-1 h-9 px-3 rounded-xl bg-[#58b347] text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
              >
                ✓ Akceptuj → Zlecenie
              </button>
              <button
                v-if="canHotlineTriage && String(sub.verification_status).toUpperCase() !== 'REJECTED'"
                type="button"
                @click="openDispatchModal(sub)"
                class="flex-1 h-9 px-3 rounded-xl bg-[#58b347] text-white text-[10px] font-black uppercase tracking-wider cursor-pointer"
              >
                ➔ Przekaż na dział
              </button>
              <button
                v-if="(canHotlineTriage || canVerifyInTargetDept(sub)) && String(sub.verification_status).toUpperCase() !== 'REJECTED'"
                type="button"
                @click="openDecisionModal(sub, 'REJECT')"
                class="h-9 px-3 rounded-xl border border-red-200 bg-red-50 text-red-600 text-[10px] font-black uppercase cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- =============================================================== -->
      <!-- 2. WIDOK DESKTOPOWY TABELI (>= 1024px — SPÓJNY Z TICKETSLIST)   -->
      <!-- =============================================================== -->
      <div
        class="hidden lg:block border rounded-2xl shadow-sm relative z-10 w-full pb-12 min-h-[300px] transition-colors"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
      >
        <table class="w-full text-left border-collapse table-fixed select-none relative z-10">
          <thead
            class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[100] shadow-sm transition-colors"
            :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
          >
            <tr>
              <th class="py-3.5 px-3 w-[162px] border-r rounded-tl-2xl" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">Zgłoszenie i Źródło</th>
              <th class="py-3.5 px-3 w-[182px] border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">QP / Produkt / Adres</th>
              <th class="py-3.5 px-3 w-[195px] border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">Klient / Kontakt</th>
              <th class="py-3.5 px-3 border-r" style="min-width: 220px;" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">Opis Zgłoszenia</th>
              <th class="py-3.5 px-3 w-[172px] border-r" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">Obieg / Status</th>
              <th class="py-3.5 px-3 w-[196px] rounded-tr-2xl">Decyzja / Weryfikacja</th>
            </tr>
          </thead>

          <tbody class="text-xs divide-y" :class="isDark ? 'divide-slate-800 bg-slate-900' : 'divide-slate-200 bg-white'">
            <tr
              v-for="(sub, idx) in submissions"
              :key="sub.id"
              class="transition-colors border-b hover:bg-[#eaf5e9]/80"
              :class="[
                isDark ? 'border-slate-800' : 'border-slate-200/90',
                isDark
                  ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85')
                  : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65')
              ]"
            >
              <!-- 1. ZGŁOSZENIE I ŹRÓDŁO -->
              <td class="py-3 px-3 border-r align-top" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
                <div class="h-[136px] flex flex-col pt-0.5">
                  <div
                    @click="$emit('copy', sub.ticket_number || sub.ekoen_code)"
                    class="font-black tracking-wider text-[13px] cursor-pointer hover:text-[#58b347] transition-colors mb-1"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    title="Kliknij, aby skopiować numer zgłoszenia"
                  >
                    {{ sub.ticket_number || sub.ekoen_code }}
                  </div>

                  <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate mb-0.5">
                    {{ getShortSourceName(sub) }}
                  </div>

                  <div class="text-[10px] font-bold text-blue-600 uppercase tracking-wider mb-0.5">
                    {{ sub.priority || sub.category || 'AWARIA' }}
                  </div>

                  <div class="text-[10px] font-mono font-semibold text-slate-400">
                    {{ formatStamp(sub.created_at) }}
                  </div>

                  <button
                    type="button"
                    @click.stop="openInHotlineForum(sub)"
                    class="mt-auto mb-0.5 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-[#f0f7f1] text-slate-600 hover:text-[#2c6623] px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#58b347]/50 transition-all active:scale-95 w-fit cursor-pointer group"
                    title="Otwórz pełny wątek i oś czasu w Infolinii"
                  >
                    <span class="text-[9px] font-black tracking-[0.1em] uppercase leading-none">WĄTEK</span>
                    <svg class="w-2.5 h-2.5 opacity-60 group-hover:opacity-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  </button>
                </div>
              </td>

              <!-- 2. QP / PRODUKT / ADRES -->
              <td class="py-3 px-3 border-r align-top" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
                <div class="h-[136px] flex flex-col pt-0.5">
                  <div class="flex items-center justify-between gap-1 mb-1">
                    <span
                      v-if="sub.station_id || sub.qp_id"
                      @click.stop="$emit('open-analytics', sub.station_id || sub.qp_id)"
                      class="font-black text-[13px] cursor-pointer hover:text-[#58b347] transition-colors truncate"
                      :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                    >
                      {{ sub.station_id || sub.qp_id }}
                    </span>
                    <span v-else class="text-[11px] font-bold italic text-amber-600">Brak QP</span>

                    <span
                      class="px-1.5 py-0.5 rounded text-[8.5px] font-black uppercase border shrink-0"
                      :class="matchStationInDb(sub)
                        ? 'bg-[#f0f7f1] text-[#2c6623] border-[#58b347]/35'
                        : 'bg-amber-50 text-amber-800 border-amber-200'"
                    >
                      {{ matchStationInDb(sub) ? '✓ Baza' : 'Sprawdź' }}
                    </span>
                  </div>

                  <div class="text-[10px] font-bold text-slate-500 uppercase tracking-wider truncate mb-1">
                    {{ sub.manufacturer || getMeta(sub).station_model || matchStationInDb(sub)?.model || 'Brak modelu' }}
                  </div>

                  <div class="text-[10px] text-slate-400 leading-tight line-clamp-2">
                    {{ [sub.city, sub.street || sub.address].filter(Boolean).join(', ') || matchStationInDb(sub)?.location || 'Brak adresu' }}
                  </div>

                  <a
                    v-if="buildEosUrl(sub.station_id || sub.qp_id)"
                    :href="buildEosUrl(sub.station_id || sub.qp_id)"
                    target="_blank"
                    rel="noopener noreferrer"
                    @click.stop
                    class="mt-auto mb-0.5 inline-flex items-center gap-1.5 bg-slate-50 hover:bg-[#f0f7f1] text-slate-600 hover:text-[#2c6623] px-2.5 py-1 rounded-lg border border-slate-200 hover:border-[#58b347]/50 transition-all w-fit group"
                  >
                    <span class="text-[10px] font-black tracking-wider leading-none">
                      E<span class="font-mono font-bold text-slate-400">{</span><span class="font-mono font-bold text-[#58b347]">}</span>S
                    </span>
                    <svg class="w-2.5 h-2.5 opacity-50 group-hover:opacity-100" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M7 17L17 7M17 7H7M17 7v10"/></svg>
                  </a>
                </div>
              </td>

              <!-- 3. KLIENT / KONTAKT -->
              <td class="py-3 px-3 border-r align-top" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
                <div class="h-[136px] overflow-y-auto sub-scrollbar pr-1 flex flex-col pt-0.5 select-text">
                  <div
                    @click.stop="$emit('copy', getMeta(sub).company_name || sub.client || sub.contact_name)"
                    class="text-[10px] font-bold uppercase tracking-wider mb-1.5 cursor-pointer hover:text-[#58b347] leading-snug"
                    :class="isDark ? 'text-slate-200' : 'text-slate-700'"
                  >
                    {{ getMeta(sub).company_name || sub.client || sub.contact_name || matchStationInDb(sub)?.clientName || 'Brak klienta' }}
                  </div>

                  <div class="text-[10px] text-slate-500 font-medium leading-relaxed space-y-0.5">
                    <span v-if="getMeta(sub).contact_person || sub.contact_person" class="block truncate">
                      <strong class="font-bold">Osoba:</strong> {{ getMeta(sub).contact_person || sub.contact_person }}
                    </span>
                    <span v-if="sub.contact_phone" @click.stop="$emit('copy', sub.contact_phone)" class="block cursor-pointer hover:text-blue-600">
                      <strong class="font-bold">Tel:</strong> {{ sub.contact_phone }}
                    </span>
                    <span v-if="sub.contact_email" @click.stop="$emit('copy', sub.contact_email)" class="block truncate cursor-pointer hover:text-blue-600">
                      <strong class="font-bold">Email:</strong> {{ sub.contact_email }}
                    </span>
                    <span v-if="getMeta(sub).access_type || getMeta(sub).access_notes" class="block text-amber-700 dark:text-amber-400 pt-0.5">
                      <strong class="font-bold">Wejście:</strong> {{ [getMeta(sub).access_type, getMeta(sub).access_notes].filter(Boolean).join(' — ') }}
                    </span>
                  </div>
                </div>
              </td>

              <!-- 4. OPIS ZGŁOSZENIA -->
              <td class="py-3 px-3 border-r align-top" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
                <div class="h-[136px] overflow-y-auto sub-scrollbar pr-1 flex flex-col pt-0.5 select-text">
                  <span class="block font-black text-[11px] uppercase tracking-wider mb-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ sub.subject || sub.title || 'Zgłoszenie serwisowe' }}
                  </span>
                  <div class="text-[11px] font-medium whitespace-pre-wrap break-words leading-relaxed" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ sub.description || 'Brak opisu szczegółowego.' }}
                  </div>

                  <div
                    v-if="sub.verification_note"
                    class="mt-2 p-2 rounded-xl border text-[10px] font-semibold leading-snug"
                    :class="String(sub.verification_status).toUpperCase() === 'REJECTED'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'"
                  >
                    <strong class="uppercase text-[8.5px] font-black block mb-0.5">Uwaga weryfikacji:</strong>
                    {{ sub.verification_note }}
                  </div>
                </div>
              </td>

              <!-- 5. OBIEG / STATUS -->
              <td class="py-3 px-3 border-r align-top" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
                <div class="h-[136px] flex flex-col gap-1.5 pt-0.5">
                  <!-- Równa pigułka działu docelowego -->
                  <span
                    class="w-full px-2.5 py-1.5 rounded-full border text-[9.5px] font-extrabold uppercase tracking-wider text-center truncate block"
                    :style="getTargetDeptStyle(sub)"
                  >
                    {{ getTargetDeptLabel(sub) }}
                  </span>

                  <!-- Równa pigułka statusu z czarnym napisem -->
                  <span
                    class="w-full px-2.5 py-1.5 rounded-xl border text-[9px] font-extrabold uppercase tracking-wider text-center truncate block"
                    :class="getStatusMeta(sub).pillClass"
                  >
                    {{ getStatusMeta(sub).shortLabel }}
                  </span>

                  <!-- Uzupełnij dane + Teczka (jak w kolumnach TicketsList) -->
                  <div class="mt-auto flex items-center gap-1 w-full">
                    <button
                      v-if="String(sub.verification_status).toUpperCase() !== 'REJECTED'"
                      type="button"
                      @click.stop="openSupplementModal(sub)"
                      class="flex-1 min-w-0 rounded-xl px-2 py-1.5 text-[9px] font-extrabold uppercase tracking-wider border transition-colors cursor-pointer truncate"
                      :class="isInfoRequestStatus(sub)
                        ? 'bg-amber-100 text-slate-900 border-amber-300 hover:bg-amber-200'
                        : (isDark ? 'bg-slate-900 border-dashed border-slate-700 text-slate-400 hover:border-[#58b347] hover:text-[#58b347]' : 'bg-white border-dashed border-slate-300 text-slate-500 hover:border-[#58b347] hover:text-[#58b347]')"
                    >
                      + Uzupełnij
                    </button>

                    <button
                      type="button"
                      @click.stop="$emit('open-attachments', sub)"
                      class="w-7 h-[27px] rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                      :class="sub.attachments_url
                        ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-700'"
                      title="Otwórz załączniki zgłoszenia"
                    >
                      <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                    </button>
                  </div>
                </div>
              </td>

              <!-- 6. DECYZJA / WERYFIKACJA (STOS PIGUŁEK 1:1 JAK W RAPORT/OFERTA/UWAGI) -->
              <td class="py-3 px-3 align-top">
                <div class="h-[136px] flex flex-col justify-between py-0.5 gap-1 relative">

                  <!-- 1. Dropdown Przekaż na dział -->
                  <div
                    v-if="canHotlineTriage && String(sub.verification_status).toUpperCase() !== 'REJECTED'"
                    class="relative w-full"
                    @click.stop
                  >
                    <button
                      type="button"
                      :disabled="isMutating"
                      @click="toggleSubDispatchDrop(sub.id)"
                      class="w-full rounded-xl px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-wider border flex items-center justify-between gap-1 transition-colors cursor-pointer"
                      :class="isHotlineStage(sub)
                        ? 'bg-[#58b347] hover:bg-[#499b3a] text-white border-[#499b3a] shadow-2xs'
                        : (isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[#58b347]' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#58b347]')"
                    >
                      <span class="truncate">➔ Przekaż na dział</span>
                      <span>▾</span>
                    </button>

                    <div
                      v-if="openDispatchSubId === sub.id"
                      class="absolute right-0 top-full mt-1.5 w-72 rounded-2xl border shadow-2xl z-[260] p-2.5 space-y-2 animate-fadeIn text-left"
                      :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                    >
                      <input
                        v-model="quickSubDispatchNote"
                        type="text"
                        placeholder="Notatka dla działu (opcjonalnie)..."
                        class="w-full h-8 px-2.5 rounded-xl border text-[11px] font-medium focus:outline-none focus:border-[var(--acc)]"
                        :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
                      />
                      <div class="space-y-1 max-h-52 overflow-y-auto sub-scrollbar">
                        <button
                          v-for="dept in dropdownDepartmentOptions"
                          :key="dept.dept_key"
                          type="button"
                          @click="quickDispatchFromCard(sub, dept.dept_key)"
                          class="w-full px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2"
                          :class="isDark ? 'border-slate-800 bg-[#0b1120]/60 hover:border-slate-600' : 'border-slate-100 bg-slate-50 hover:bg-slate-100'"
                        >
                          <div class="flex items-center gap-2 min-w-0">
                            <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: dept.color_hex || '#58b347' }"></span>
                            <span class="text-xs font-black truncate">{{ dept.name }}</span>
                          </div>
                          <span class="text-[10px] font-black text-[#58b347]">➔</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <!-- 2. Akceptacja w Zlecenie Serwisowe -->
                  <button
                    v-if="!isHotlineStage(sub) && canVerifyInTargetDept(sub)"
                    type="button"
                    @click.stop="openApproveModal(sub)"
                    class="w-full rounded-xl px-2.5 py-1.5 text-[9px] font-extrabold uppercase tracking-wider border border-[#499b3a] bg-[#58b347] hover:bg-[#499b3a] text-white flex items-center justify-between gap-1 shadow-2xs transition-colors cursor-pointer"
                  >
                    <span class="truncate">✓ Akceptuj → Zlecenie</span>
                    <span>+</span>
                  </button>

                  <!-- 3. Prośba o uzupełnienie -->
                  <button
                    v-if="!isHotlineStage(sub) && canVerifyInTargetDept(sub) && String(sub.verification_status).toUpperCase() !== 'REJECTED'"
                    type="button"
                    @click.stop="openDecisionModal(sub, 'REQUEST_INFO')"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 flex items-center justify-between gap-1 transition-colors cursor-pointer"
                  >
                    <span class="truncate">? Do uzupełnienia</span>
                    <span>!</span>
                  </button>

                  <!-- 4. Odrzucenie zgłoszenia -->
                  <button
                    v-if="(canHotlineTriage || canVerifyInTargetDept(sub)) && String(sub.verification_status).toUpperCase() !== 'REJECTED'"
                    type="button"
                    @click.stop="openDecisionModal(sub, 'REJECT')"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-between gap-1 transition-colors cursor-pointer mt-auto"
                  >
                    <span class="truncate">✕ Odrzuć zgłoszenie</span>
                  </button>

                  <div
                    v-if="String(sub.verification_status).toUpperCase() === 'REJECTED'"
                    class="w-full rounded-xl px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest border border-slate-200 text-slate-400 text-center mt-auto"
                  >
                    Zamknięte (Odrzucone)
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <!-- =================================================================== -->
      <!-- 1. WIDOK MOBILNY I TABLETOWY (< 1024px — ZWARTE KARTY TERENOWE) -->
    <!-- =================================================================== -->
    <Teleport to="body">
      <div
        v-if="dispatchModal.show"
        :style="accentCssVars"
        @click.self="dispatchModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitDispatchToDept"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[92dvh] overflow-y-auto sub-scrollbar p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-start justify-between gap-3 border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <h3 class="text-sm font-black uppercase tracking-wider">Przekaż zgłoszenie #{{ dispatchModal.sub?.ticket_number }} na dział</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Wybierz dział docelowy — po wybraniu <strong>Serwisu</strong> zgłoszenie pojawi się w zakładce Zgłoszenia działu Serwis.
              </p>
            </div>
            <button type="button" @click="dispatchModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <!-- Kafelki dostępnych działów docelowych -->
          <div class="space-y-1.5">
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">1. Wybierz dział docelowy *</label>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                v-for="dept in targetDepartmentOptions"
                :key="dept.dept_key"
                type="button"
                @click="dispatchForm.targetDept = dept.dept_key"
                class="p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-start gap-2.5"
                :class="dispatchForm.targetDept === dept.dept_key
                  ? 'border-[var(--acc)] bg-[var(--acc-soft)] shadow-2xs'
                  : (isDark ? 'bg-[#0b1120] border-slate-800 hover:border-slate-700' : 'bg-slate-50 border-slate-200 hover:bg-white')"
              >
                <span class="w-3 h-3 rounded-full mt-0.5 shrink-0" :style="{ backgroundColor: dept.color_hex || '#58b347' }"></span>
                <div class="min-w-0">
                  <div class="text-xs font-black truncate" :class="dispatchForm.targetDept === dept.dept_key ? 'text-[var(--acc)]' : ''">
                    {{ dept.name }}
                  </div>
                  <div class="text-[10px] text-slate-400 font-medium line-clamp-2 mt-0.5">
                    {{ dept.description || dept.dept_key }}
                  </div>
                </div>
              </button>
            </div>
          </div>

          <!-- Szybka korekta QP / Adresu przed przekazaniem -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Stacja QP</label>
              <input v-model="dispatchForm.qp_id" type="text" placeholder="np. QP-20536" class="w-full h-10 px-3 rounded-xl border font-mono text-xs font-black uppercase focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Miasto</label>
              <input v-model="dispatchForm.city" type="text" class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kategoria</label>
              <select v-model="dispatchForm.category" class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'">
                <option value="AWARIA">AWARIA</option>
                <option value="URUCHOMIENIE">URUCHOMIENIE</option>
                <option value="PRZEGLAD">PRZEGLĄD</option>
                <option value="OFERTA">OFERTA / WYCENA</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Tytuł zgłoszenia</label>
            <input v-model="dispatchForm.title" type="text" required class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Uwaga Koordynatora dla działu docelowego (opcjonalnie)</label>
            <textarea
              v-model="dispatchForm.note"
              rows="2"
              placeholder="Dodatkowe ustalenia z rozmowy z klientem..."
              class="w-full p-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            ></textarea>
          </div>

          <div class="pt-3 border-t flex items-center justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="dispatchModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button
              type="submit"
              :disabled="isMutating || !dispatchForm.targetDept"
              class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50"
            >
              {{ isMutating ? 'Przekazywanie...' : `➔ Przekaż do: ${getDeptDisplayName(dispatchForm.targetDept)}` }}
            </button>
          </div>
        </form>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL B: AKCEPTACJA W DZIALE I UTWORZENIE ZLECENIA EKOEN          -->
      <!-- ================================================================= -->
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
              <select v-model="approveForm.category" class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'">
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

          <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div class="sm:col-span-5">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient / Operator</label>
              <input v-model="approveForm.client_name" type="text" placeholder="np. ORLEN / EKOEN" class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div class="sm:col-span-7">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Tytuł zlecenia *</label>
              <input v-model="approveForm.title" type="text" required class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Notatka wewnętrzna dla technika</label>
              <input v-model="approveForm.notes" type="text" placeholder="Uwagi realizacyjne..." class="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komunikat dla klienta (opcjonalnie)</label>
              <input v-model="approveForm.clientNote" type="text" placeholder="Widoczny w Portalu..." class="w-full h-10 px-3 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'" />
            </div>
          </div>

          <div class="pt-3 border-t flex items-center justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="approveModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isMutating" class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50">
              {{ isMutating ? 'Tworzenie...' : `✓ Utwórz zlecenie #${predictedWorkOrderCode}` }}
            </button>
          </div>
        </form>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL C: ZWROT DO CALL CENTER / DO UZUPEŁNIENIA / ODRZUCENIE      -->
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
                {{ decisionModal.mode === 'REJECT'
                  ? 'Odrzucenie zgłoszenia'
                  : (decisionModal.mode === 'REQUEST_HOTLINE_INFO' ? 'Zwrot do Call Center o uzupełnienie' : 'Prośba o uzupełnienie informacji')
                }}
              </h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Zgłoszenie <strong class="font-mono">#{{ decisionModal.sub?.ticket_number }}</strong>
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
              {{ decisionModal.mode === 'REJECT' ? 'Powód odrzucenia *' : 'Co należy uzupełnić lub dopytać? *' }}
            </label>
            <textarea
              v-model="decisionModal.note"
              rows="4"
              required
              placeholder="Wpisz treść wiadomości..."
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
              {{ isMutating ? 'Zapisywanie...' : (decisionModal.mode === 'REJECT' ? '✕ Odrzuć zgłoszenie' : 'Wyślij do uzupełnienia') }}
            </button>
          </div>
        </form>
      </div>

      <!-- ================================================================= -->
      <!-- MODAL D: UZUPEŁNIENIE DANYCH PRZEZ CALL CENTER / INFOLINIĘ        -->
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
              <h3 class="text-sm font-black uppercase tracking-wider">Uzupełnienie danych #{{ supplementModal.sub?.ticket_number }}</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                {{ isHotlineStage(supplementModal.sub)
                  ? 'Po zapisaniu zgłoszenie wróci bezpośrednio do Koordynatora Infolinii.'
                  : 'Po zapisaniu zgłoszenie wróci do weryfikacji w dziale docelowym.'
                }}
              </p>
            </div>
            <button type="button" @click="supplementModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <div
            v-if="supplementModal.sub?.verification_note"
            class="p-3.5 rounded-2xl border border-amber-500/40 bg-amber-500/10 text-xs font-bold"
            :class="isDark ? 'text-amber-200' : 'text-amber-900'"
          >
            <span class="block text-[9.5px] font-black uppercase tracking-wider opacity-80 mb-0.5">Do wyjaśnienia:</span>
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

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Klient / Firma</label>
              <input v-model="supplementForm.client_name" type="text" placeholder="Nazwa firmy..." class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Osoba kontaktowa</label>
              <input v-model="supplementForm.contact_name" type="text" placeholder="Imię i nazwisko..." class="w-full h-10 px-3 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Telefon kontaktowy</label>
              <input v-model="supplementForm.contact_phone" type="text" class="w-full h-10 px-3 rounded-xl border font-mono text-xs font-bold focus:outline-none focus:border-[var(--acc)]" :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'" />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ustalenia / Uzupełnione informacje *</label>
            <textarea
              v-model="supplementForm.replyText"
              rows="3"
              required
              placeholder="Wpisz ustalone z klientem informacje..."
              class="w-full p-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-y"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
            ></textarea>
          </div>

          <div class="pt-3 border-t flex items-center justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="supplementModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isMutating || !supplementForm.replyText.trim()" class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50">
              {{ isMutating ? 'Wysyłanie...' : '✓ Zapisz i przekaż dalej' }}
            </button>
          </div>
        </form>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import {
  useTicketsStore,
  parseSubmissionMeta,
  isHotlineTriageStage,
  getSubmissionTargetDept
} from '../../stores/useTicketsStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'

const REQUEST_INFO_TEMPLATES = [
  'Prosimy o dopytanie klienta o dokładny numer stacji QP z tabliczki znamionowej.',
  'Niezrozumiały opis usterki — prosimy o doprecyzowanie objawów lub kod błędu z ekranu.',
  'Niezgodność adresu lokalizacji ze wskazanym numerem stacji QP.',
  'Prosimy o podanie numeru telefonu do osoby na obiekcie oraz zasad wjazdu.'
]

const REJECT_TEMPLATES = [
  'Sprawa rozwiązana zdalnie podczas rozmowy / restartu OCPP — wizyta niewymagana.',
  'Duplikat — dla tej stacji prowadzone jest już aktywne zlecenie.',
  'Wskazana stacja nie jest objęta obsługą EKOEN.',
  'Zgłoszenie anulowane przez zgłaszającego.'
]

const props = defineProps({
  submissions: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  canVerify: { type: Boolean, default: false },
  canHotlineTriage: { type: Boolean, default: false },
  departments: { type: Array, default: () => [] },
  userDepartment: { type: String, default: 'SERWIS' },
  techList: { type: Array, default: () => [] }
})

const emit = defineEmits(['open-attachments', 'open-analytics', 'copy', 'notify', 'jump-to-order'])

const store = useTicketsStore()
const authStore = useAuthStore()
const hotlineStore = useHotlineStore()

const openInHotlineForum = (sub) => {
  hotlineStore.openThreadFromExternal({
    codeOrId: sub.id || sub.ticket_number || sub.ekoen_code,
    fromView: 'tickets',
    returnModule: 'zgloszenia',
    returnLabel: 'Weryfikacji Serwisu'
  })
}
const { isDark, accentCssVars, ensureReferenceData, findStationByQp, suggestStations, hexWithAlpha } = useModalIntelligence()

const isMutating = ref(false)
const showApproveQpDrop = ref(false)
const openDispatchSubId = ref('')
const quickSubDispatchNote = ref('')

const dropdownDepartmentOptions = computed(() => targetDepartmentOptions.value)

const toggleSubDispatchDrop = (subId) => {
  openDispatchSubId.value = openDispatchSubId.value === subId ? '' : subId
  quickSubDispatchNote.value = ''
}

const quickDispatchFromCard = async (sub, deptKey) => {
  if (!sub || !deptKey || isMutating.value) return
  const note = quickSubDispatchNote.value.trim()
  openDispatchSubId.value = ''
  quickSubDispatchNote.value = ''
  isMutating.value = true
  try {
    if (deptKey === 'INFOLINIA') {
      await store.reviewSubmission({
        ticketId: sub.id,
        action: 'REQUEST_HOTLINE_INFO',
        note: note || 'Prośba o dopytanie i uzupełnienie danych w Call Center'
      })
      emit('notify', `Zwrócono zgłoszenie #${sub.ticket_number} do Call Center!`)
    } else {
      await hotlineStore.dispatchThreadToDepartment({
        threadId: sub.id,
        targetDepartment: deptKey,
        note
      })
      emit('notify', `Przekazano zgłoszenie #${sub.ticket_number} na dział: ${getDeptDisplayName(deptKey)}!`)
    }
  } catch (err) {
    emit('notify', err?.message || 'Błąd przekazywania zgłoszenia.')
  } finally {
    isMutating.value = false
  }
}

const getMeta = (sub) => parseSubmissionMeta(sub)
const isHotlineStage = (sub) => isHotlineTriageStage(sub)
const isInfoRequestStatus = (sub) => {
  const vs = String(sub?.verification_status || '').toUpperCase()
  return vs === 'INFO_REQUESTED' || vs === 'HOTLINE_INFO_REQ'
}

const targetDepartmentOptions = computed(() => {
  if (props.departments && props.departments.length > 0) return props.departments
  return [{ dept_key: 'SERWIS', name: 'Dział Serwisu i Techniki', color_hex: '#10b981', description: 'Weryfikacja techniczna i zlecenia EKOEN.' }]
})

const getDeptDisplayName = (deptKey) => {
  const k = String(deptKey || 'INFOLINIA').toUpperCase()
  return authStore.departmentsMap?.[k]?.name || k
}

const getTargetDeptLabel = (sub) => {
  if (isHotlineStage(sub)) return getDeptDisplayName('INFOLINIA')
  return getDeptDisplayName(getSubmissionTargetDept(sub))
}

const buildEosUrl = (rawQp) => {
  const shortQp = String(rawQp || '').trim().split('-').slice(0, 2).join('-')
  if (!shortQp || !/^QP-\d+/i.test(shortQp)) return ''
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(shortQp)}`
}

const getTargetDeptStyle = (sub) => {
  const hex = isHotlineStage(sub)
    ? '#f59e0b'
    : (authStore.departmentsMap?.[getSubmissionTargetDept(sub)]?.color_hex || '#58b347')
  return {
    backgroundColor: hexWithAlpha(hex, isDark.value ? 0.26 : 0.24),
    borderColor: hexWithAlpha(hex, 0.55),
    color: isDark.value ? '#f8fafc' : '#0f172a'
  }
}

const canVerifyInTargetDept = (sub) => {
  if (authStore.isDev) return true
  if (!props.canVerify) return false
  const tgt = getSubmissionTargetDept(sub)
  return !props.userDepartment || props.userDepartment === tgt
}

const matchStationInDb = (sub) => {
  const qp = String(sub?.station_id || sub?.qp_id || '').trim()
  if (!qp) return null
  return findStationByQp(qp)
}

const getShortSourceName = (sub) => {
  const m = getMeta(sub)
  if (m.source === 'PORTAL_KLIENTA' || sub?.portal_user) return 'PORTAL KLIENTA'
  if (String(sub?.source_department || '').toUpperCase() === 'INFOLINIA' || m.source === 'CALL_CENTER' || m.source === 'INFOLINIA') {
    return 'CALL CENTER'
  }
  return 'WEWNĘTRZNE'
}

const getStatusMeta = (sub) => {
  const vs = String(sub?.verification_status || 'PENDING').toUpperCase()
  const supCount = Number(getMeta(sub).supplement_count) || 0
  const dark = isDark.value

  if (vs === 'REJECTED') {
    return {
      label: 'Odrzucone',
      shortLabel: 'Odrzucone',
      pillClass: dark ? 'bg-rose-500/25 border-rose-400/50 text-white' : 'bg-rose-100 border-rose-300 text-slate-900'
    }
  }
  if (vs === 'HOTLINE_INFO_REQ') {
    return {
      label: 'Zwrot do Call Center',
      shortLabel: 'Zwrot do CC',
      pillClass: dark ? 'bg-amber-500/25 border-amber-400/50 text-white' : 'bg-amber-100 border-amber-300 text-slate-900'
    }
  }
  if (vs === 'HOTLINE_TRIAGE') {
    return {
      label: supCount > 0 ? `Uzupełniono (${supCount})` : 'Do rozdzielenia',
      shortLabel: supCount > 0 ? `Uzupełniono (${supCount})` : 'Do rozdzielenia',
      pillClass: dark ? 'bg-amber-500/20 border-amber-400/45 text-white' : 'bg-amber-100/90 border-amber-300 text-slate-900'
    }
  }
  if (vs === 'INFO_REQUESTED') {
    return {
      label: 'Czeka na uzupełnienie',
      shortLabel: 'Do uzupełnienia',
      pillClass: dark ? 'bg-amber-500/25 border-amber-400/50 text-white' : 'bg-amber-100 border-amber-300 text-slate-900'
    }
  }
  if (supCount > 0) {
    return {
      label: `Uzupełniono (${supCount})`,
      shortLabel: `Uzupełniono (${supCount})`,
      pillClass: dark ? 'bg-sky-500/25 border-sky-400/50 text-white' : 'bg-sky-100 border-sky-300 text-slate-900'
    }
  }
  return {
    label: 'Do weryfikacji',
    shortLabel: 'Do weryfikacji',
    pillClass: dark ? 'bg-emerald-500/25 border-emerald-400/50 text-white' : 'bg-[#dff1dc] border-[#58b347]/55 text-slate-900'
  }
}

const getLeftBorderClass = (sub) => {
  const vs = String(sub?.verification_status || 'PENDING').toUpperCase()
  if (vs === 'REJECTED') return 'border-l-[5px] !border-l-rose-500 opacity-80'
  if (vs === 'INFO_REQUESTED' || vs === 'HOTLINE_INFO_REQ' || vs === 'HOTLINE_TRIAGE') return 'border-l-[5px] !border-l-amber-500'
  if ((Number(getMeta(sub).supplement_count) || 0) > 0) return 'border-l-[5px] !border-l-sky-500'
  return 'border-l-[5px] !border-l-[var(--acc)]'
}

const formatStamp = (raw) => {
  if (!raw) return '-'
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16).replace('T', ' ')
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// --- A. MODAL PRZEKAZANIA NA DZIAŁ (KOORDYNATOR INFOLINII) ---
const dispatchModal = ref({ show: false, sub: null })
const dispatchForm = ref({
  targetDept: 'SERWIS',
  qp_id: '',
  city: '',
  category: 'AWARIA',
  title: '',
  note: ''
})

const openDispatchModal = (sub) => {
  ensureReferenceData()
  const curTarget = getSubmissionTargetDept(sub)
  const defaultDept = (curTarget && curTarget !== 'INFOLINIA')
    ? curTarget
    : (targetDepartmentOptions.value[0]?.dept_key || 'SERWIS')

  dispatchModal.value = { show: true, sub }
  dispatchForm.value = {
    targetDept: defaultDept,
    qp_id: sub.station_id || sub.qp_id || '',
    city: sub.city || '',
    category: String(sub.priority || sub.category || 'AWARIA').toUpperCase(),
    title: sub.subject || sub.title || '',
    note: ''
  }
}

const submitDispatchToDept = async () => {
  const sub = dispatchModal.value.sub
  if (!sub || !dispatchForm.value.targetDept || isMutating.value) return
  isMutating.value = true
  try {
    await store.reviewSubmission({
      ticketId: sub.id,
      action: 'DISPATCH_DEPT',
      targetDepartment: dispatchForm.value.targetDept,
      note: dispatchForm.value.note.trim(),
      overrides: {
        qp_id: dispatchForm.value.qp_id.trim().toUpperCase(),
        city: dispatchForm.value.city.trim(),
        category: dispatchForm.value.category,
        title: dispatchForm.value.title.trim()
      }
    })
    const deptName = getDeptDisplayName(dispatchForm.value.targetDept)
    dispatchModal.value.show = false
    emit('notify', `Przekazano zgłoszenie #${sub.ticket_number} do działu: ${deptName}!`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd przekazywania zgłoszenia na dział.')
  } finally {
    isMutating.value = false
  }
}

// --- B. AKCEPTACJA W DZIALE -> UTWORZENIE ZLECENIA EKOEN ---
const approveModal = ref({ show: false, sub: null })
const resolveAllowedApproveTech = (rawTech) => {
  const cand = String(rawTech || '').split(/[,;/]+/)[0].trim()
  if (!cand) return ''
  const existsInActive = (props.techList || []).some(
    t => String(t?.name || t || '').trim().toLowerCase() === cand.toLowerCase()
  )
  return existsInActive ? cand : ''
}

const approveForm = ref({
  qp_id: '',
  client_name: '',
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
    client_name: sub.client_name || getMeta(sub).company_name || sub.client || dbSt?.clientName || sub.contact_name || '',
    technician_id: resolveAllowedApproveTech(sub.technician_id) || resolveAllowedApproveTech(dbSt?.techName),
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
    if (!approveForm.value.client_name && hit.clientName) approveForm.value.client_name = hit.clientName
    if (!approveForm.value.city && hit.city) approveForm.value.city = hit.city
    if (!approveForm.value.street && hit.street) approveForm.value.street = hit.street
    if (!approveForm.value.manufacturer && hit.model && hit.model !== '-') approveForm.value.manufacturer = hit.model
    const activeTech = resolveAllowedApproveTech(hit.techName)
    if (!approveForm.value.technician_id && activeTech) approveForm.value.technician_id = activeTech
  }
}

const pickApproveStation = (cand) => {
  approveForm.value.qp_id = cand.qp
  if (cand.clientName) approveForm.value.client_name = cand.clientName
  if (cand.city) approveForm.value.city = cand.city
  if (cand.street) approveForm.value.street = cand.street
  if (cand.model && cand.model !== '-') approveForm.value.manufacturer = cand.model
  const activeTech = resolveAllowedApproveTech(cand.techName)
  if (!approveForm.value.technician_id && activeTech) approveForm.value.technician_id = activeTech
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
        client_name: approveForm.value.client_name.trim(),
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

// --- C. ZWROT DO CALL CENTER / DO UZUPEŁNIENIA / ODRZUCENIE ---
const decisionModal = ref({ show: false, mode: 'REQUEST_INFO', sub: null, note: '' })

const activeDecisionTemplates = computed(() =>
  decisionModal.value.mode === 'REJECT' ? REJECT_TEMPLATES : REQUEST_INFO_TEMPLATES
)

const openDecisionModal = (sub, mode) => {
  decisionModal.value = { show: true, mode, sub, note: '' }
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
      ? `Odrzucono zgłoszenie #${sub.ticket_number}.`
      : (mode === 'REQUEST_HOTLINE_INFO'
        ? `Zwrócono zgłoszenie #${sub.ticket_number} do Call Center o uzupełnienie.`
        : `Wysłano prośbę o uzupełnienie dla #${sub.ticket_number}!`))
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu decyzji.')
  } finally {
    isMutating.value = false
  }
}

// --- D. UZUPEŁNIENIE DANYCH PRZEZ CALL CENTER / INFOLINIĘ ---
const supplementModal = ref({ show: false, sub: null })
const supplementForm = ref({
  qp: '',
  city: '',
  street: '',
  client_name: '',
  contact_name: '',
  contact_phone: '',
  replyText: ''
})

const openSupplementModal = (sub) => {
  const curClient = sub.client_name || getMeta(sub).company_name || sub.client || ''
  const rawPerson = getMeta(sub).contact_person || sub.contact_person || sub.contact_name || ''
  supplementModal.value = { show: true, sub }
  supplementForm.value = {
    qp: sub.station_id || sub.qp_id || '',
    city: sub.city || '',
    street: sub.street || sub.address || '',
    client_name: curClient,
    contact_name: rawPerson.toLowerCase() !== curClient.toLowerCase() ? rawPerson : '',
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
      client_name: supplementForm.value.client_name.trim(),
      contact_name: supplementForm.value.contact_name.trim(),
      contact_phone: supplementForm.value.contact_phone.trim(),
      replyText: supplementForm.value.replyText.trim()
    })
    supplementModal.value.show = false
    emit('notify', `Zapisano uzupełnione informacje w #${sub.ticket_number}!`)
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