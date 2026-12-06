<template>
  <div
    :style="accentCssVars"
    @click="isDispatchDropdownOpen = false"
    class="flex flex-col w-full h-full relative z-10 overflow-hidden font-sans transition-colors duration-300"
    :class="[
      isDark ? 'bg-[#0b1120] text-slate-100' : 'bg-[#f4f6f8] text-slate-800',
      effectWrapperClass
    ]"
  >
    <!-- =================================================================== -->
    <!-- WIDOK A: LISTA WĄTKÓW ZGŁOSZEŃ (STYL V3 — PEŁNA SZEROKOŚĆ EKRANU)   -->
    <!-- =================================================================== -->
    <div
      v-if="!activeThread"
      class="flex-1 min-h-0 overflow-y-auto overflow-x-hidden hotline-scrollbar flex flex-col pb-12"
    >
      <div
        class="sticky top-0 z-30 backdrop-blur-xl border-b px-3.5 sm:px-6 lg:px-8 pt-3.5 sm:pt-5 pb-3 space-y-3 transition-colors"
        :class="isDark ? 'bg-[#0b1120]/95 border-slate-800' : 'bg-[#f4f6f8]/95 border-slate-200/90'"
      >
        <div class="flex items-center justify-between gap-3 flex-wrap">
          <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
            <h1 class="text-base sm:text-2xl font-black tracking-tight" :class="isDark ? 'text-white' : 'text-slate-900'">
              Infolinia <span class="text-[var(--acc)]">• Wątki Zgłoszeń</span>
            </h1>

            <span
              v-if="hotlineStore.deptBadgeCount > 0"
              @click="hotlineStore.activeFilterTab = canDispatch ? 'TRIAGE' : 'MY_DEPT'"
              class="px-2.5 py-1 rounded-xl bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-xs animate-pulse"
            >
              Nowe na Twój dział: {{ hotlineStore.deptBadgeCount }}
            </span>

            <span
              class="px-2.5 py-0.5 rounded-lg border text-[10.5px] font-mono font-black"
              :class="isDark ? 'bg-slate-900 border-slate-800 text-[var(--acc)]' : 'bg-white border-slate-200 text-[var(--acc)]'"
            >
              {{ filteredThreads.length }} / {{ hotlineStore.threads.length }}
            </span>
          </div>

          <div class="flex items-center gap-2 ml-auto shrink-0">
            <button
              type="button"
              :disabled="hotlineStore.isLoading"
              @click="hotlineStore.fetchForumData(false)"
              class="h-9 sm:h-10 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
              title="Odśwież listę wątków"
            >
              ↻
            </button>

            <button
              v-if="canCreateThread"
              type="button"
              @click="openNewThreadModal"
              class="h-9 sm:h-10 px-4 sm:px-5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md flex items-center gap-1.5 cursor-pointer transition-all active:scale-95"
              :style="{ boxShadow: `0 6px 18px ${hexWithAlpha(activeAccentHex, 0.28)}` }"
            >
              <svg class="w-4 h-4 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
              <span>Nowe zgłoszenie</span>
            </button>
          </div>
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            v-for="pill in filterPills"
            :key="pill.id"
            type="button"
            @click="hotlineStore.activeFilterTab = pill.id"
            class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer transition-all"
            :class="hotlineStore.activeFilterTab === pill.id
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300')"
          >
            <span
              v-if="pill.alert && pill.count > 0 && hotlineStore.activeFilterTab !== pill.id"
              class="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0"
            ></span>
            <span>{{ pill.label }}</span>
            <span class="font-mono text-[10px] opacity-85">({{ pill.count }})</span>
          </button>
        </div>

        <div class="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          <div
            class="relative flex-1 min-w-[200px] flex items-center h-10 rounded-xl border transition-colors focus-within:border-[var(--acc)]"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
          >
            <svg class="w-4 h-4 text-slate-400 ml-3.5 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input
              v-model="hotlineStore.searchQuery"
              type="search"
              placeholder="Szukaj po #ZGL, numerze zlecenia, QP, kliencie, telefonie lub treści wpisów..."
              class="w-full h-full pl-2.5 pr-8 bg-transparent border-none text-xs font-bold focus:outline-none"
              :class="isDark ? 'text-slate-100 placeholder:text-slate-500' : 'text-slate-800 placeholder:text-slate-400'"
            />
            <button
              v-if="hotlineStore.searchQuery"
              type="button"
              @click="hotlineStore.searchQuery = ''"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-500 text-xs font-black cursor-pointer"
            >✕</button>
          </div>

          <select
            v-model="hotlineStore.deptFilter"
            class="h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-700 shadow-2xs'"
          >
            <option value="ALL">Wszystkie działy</option>
            <option value="INFOLINIA">Poczekalnia Koordynatora</option>
            <option v-for="d in authStore.ticketTargetDepartments" :key="d.dept_key" :value="d.dept_key">
              Dział: {{ d.name }}
            </option>
          </select>
        </div>
      </div>

      <div class="px-3.5 sm:px-6 lg:px-8 pt-4 flex-1">
        <div
          v-if="hotlineStore.isLoading && hotlineStore.threads.length === 0"
          class="p-12 rounded-2xl border text-center text-xs font-bold text-slate-400 animate-pulse"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
        >
          Wczytywanie wątków zgłoszeń...
        </div>

        <div
          v-else-if="filteredThreads.length === 0"
          class="p-12 rounded-2xl border text-center space-y-1.5"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'"
        >
          <div class="text-sm font-black uppercase tracking-wider">Brak wątków spełniających kryteria</div>
          <p class="text-xs font-semibold text-slate-400">Zmień aktywny filtr powyżej lub utwórz nowe zgłoszenie.</p>
        </div>

        <template v-else>
          <!-- KARTY MOBILNE (< 768px — Z WYRAŹNĄ ZEBRĄ) -->
          <div class="md:hidden space-y-2.5">
            <div
              v-for="(th, mIdx) in filteredThreads"
              :key="'mth_' + th.id"
              @click="openThread(th)"
              class="p-3.5 rounded-2xl border transition-all cursor-pointer space-y-2 shadow-2xs"
              :class="[
                isDark
                  ? (mIdx % 2 === 0 ? 'bg-slate-900 border-slate-800 active:bg-slate-800' : 'bg-[#131d31] border-slate-700/90 active:bg-slate-800')
                  : (mIdx % 2 === 0 ? 'bg-white border-slate-200/95 active:bg-slate-50' : 'bg-[#eaeff5] border-slate-300/85 active:bg-slate-200/70'),
                hotlineStore.isThreadUnreadForMyDept(th) ? 'border-l-4 !border-l-rose-500 ring-1 ring-rose-500/20' : 'border-l-4 !border-l-[var(--acc)]'
              ]"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-1.5 flex-wrap">
                  <span v-if="hotlineStore.isThreadUnreadForMyDept(th)" class="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[8.5px] font-black uppercase">
                    NOWE
                  </span>
                  <span class="font-mono font-black text-xs text-[var(--acc)]">#{{ th.zgl_number }}</span>
                  <span v-if="th.work_order_number" class="px-1.5 py-0.5 rounded bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] font-mono text-[9.5px] font-black">
                    → #{{ th.work_order_number }}
                  </span>
                  <span v-else-if="th.merged_into_code" class="px-1.5 py-0.5 rounded bg-slate-500/15 text-slate-400 font-mono text-[9.5px] font-black">
                    🔗 #{{ th.merged_into_code }}
                  </span>
                </div>
                <span class="px-2 py-0.5 rounded-md border text-[9px] font-black uppercase" :style="getDeptBadgeStyle(th.target_department)">
                  {{ getDeptLabel(th.target_department) }}
                </span>
              </div>

              <div class="text-xs font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
                {{ th.title }}
              </div>

              <div class="flex items-center justify-between gap-2 text-[11px] text-slate-400 font-semibold">
                <span class="truncate">
                  <strong v-if="th.qp" class="font-mono text-[var(--acc)] mr-1.5">{{ th.qp }}</strong>
                  {{ th.client }}
                </span>
                <span class="shrink-0 font-mono text-[10px]">💬 {{ (th.posts || []).length }}</span>
              </div>
            </div>
          </div>

          <!-- TABELA V3 NA DESKTOPIE (>= 768px — KONTRASTOWY NAGŁÓWEK I ZEBRA) -->
          <div
            class="hidden md:block border rounded-2xl shadow-sm overflow-hidden w-full"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300/80'"
          >
            <table class="w-full table-fixed text-left border-collapse text-xs">
              <thead
                class="border-b text-[10px] font-black uppercase tracking-widest text-white"
                :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-300' : 'bg-slate-900 border-slate-800'"
              >
                <tr>
                  <th class="py-3.5 px-4 w-[195px]">Zgłoszenie / Zlecenie</th>
                  <th class="py-3.5 px-3 w-[175px]">Stacja QP / Miasto</th>
                  <th class="py-3.5 px-4">Temat wątku i Zgłaszający</th>
                  <th class="py-3.5 px-3 w-[195px]">Status w obiegu</th>
                  <th class="py-3.5 px-4 w-[225px] text-right">Wpisy / Ostatnia aktywność</th>
                </tr>
              </thead>
              <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200/90'">
                <tr
                  v-for="(th, idx) in filteredThreads"
                  :key="th.id"
                  @click="openThread(th)"
                  class="transition-colors cursor-pointer group"
                  :class="[
                    isDark
                      ? (idx % 2 === 0 ? 'bg-slate-900 hover:bg-slate-800/90' : 'bg-[#131d31] hover:bg-slate-800')
                      : (idx % 2 === 0 ? 'bg-white hover:bg-[var(--acc-soft)]' : 'bg-[#edf2f7] hover:bg-[var(--acc-soft)]'),
                    hotlineStore.isThreadUnreadForMyDept(th) ? 'border-l-4 !border-l-rose-500' : ''
                  ]"
                >
                  <td class="py-3.5 px-4 align-middle">
                    <div class="flex items-center gap-1.5 flex-wrap">
                      <span
                        v-if="hotlineStore.isThreadUnreadForMyDept(th)"
                        class="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0"
                      ></span>
                      <span class="font-mono font-black text-[13px] group-hover:text-[var(--acc)] transition-colors" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        #{{ th.zgl_number }}
                      </span>
                    </div>
                    <div class="mt-1 flex items-center gap-1 flex-wrap">
                      <span
                        v-if="th.work_order_number"
                        class="px-2 py-0.5 rounded-md bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] font-mono text-[9.5px] font-black"
                      >
                        Zlecenie #{{ th.work_order_number }}
                      </span>
                      <span
                        v-else-if="th.merged_into_code"
                        class="px-2 py-0.5 rounded-md border text-[9.5px] font-mono font-bold text-slate-400"
                        :class="isDark ? 'border-slate-700 bg-slate-950' : 'border-slate-200 bg-slate-100'"
                      >
                        🔗 → #{{ th.merged_into_code }}
                      </span>
                      <span v-else class="text-[10px] font-bold uppercase text-slate-400">
                        {{ th.category }}
                      </span>
                    </div>
                  </td>

                  <td class="py-3.5 px-3 align-middle">
                    <div v-if="th.qp" class="font-mono font-black text-sm text-[var(--acc)]">
                      {{ th.qp }}
                    </div>
                    <div v-else class="text-[11px] italic text-slate-400 font-semibold">
                      Bez numeru QP
                    </div>
                    <div class="text-[10.5px] text-slate-400 truncate mt-0.5">
                      {{ [th.city, th.street].filter(Boolean).join(', ') || '-' }}
                    </div>
                  </td>

                  <td class="py-3.5 px-4 align-middle min-w-0">
                    <div class="font-extrabold text-[13px] line-clamp-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ th.title }}
                    </div>
                    <div class="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                      <strong :class="isDark ? 'text-slate-300' : 'text-slate-600'">{{ th.client }}</strong>
                      <span v-if="th.contact_phone" class="font-mono ml-1.5">• {{ th.contact_phone }}</span>
                      <span v-if="getLastPostPreview(th)" class="ml-1.5 opacity-85">— {{ getLastPostPreview(th) }}</span>
                    </div>
                  </td>

                  <td class="py-3.5 px-3 align-middle space-y-1">
                    <span
                      class="inline-block px-2.5 py-0.5 rounded-lg border text-[9.5px] font-black uppercase tracking-wider max-w-full truncate"
                      :style="getDeptBadgeStyle(th.target_department)"
                    >
                      {{ getDeptLabel(th.target_department) }}
                    </span>
                    <div class="text-[10px] font-extrabold uppercase truncate" :class="getThreadStageColor(th)">
                      {{ getThreadStageLabel(th) }}
                    </div>
                  </td>

                  <td class="py-3.5 px-4 align-middle text-right">
                    <div class="inline-flex items-center gap-2 justify-end">
                      <span
                        class="px-2 py-0.5 rounded-lg border font-mono text-[10.5px] font-black"
                        :class="(th.posts || []).length > 0
                          ? 'bg-[var(--acc-soft)] border-[var(--acc-border)] text-[var(--acc)]'
                          : (isDark ? 'border-slate-800 text-slate-500' : 'border-slate-200 text-slate-400')"
                      >
                        💬 {{ (th.posts || []).length }}
                      </span>
                      <span class="font-mono text-[10.5px] font-bold text-slate-400">
                        {{ formatShortStamp(th.last_activity_at || th.created_at) }}
                      </span>
                    </div>
                    <div class="text-[10px] font-semibold text-slate-400 truncate mt-1">
                      {{ getLastActorLabel(th) }}
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </template>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- WIDOK B: WNĘTRZE WĄTKU — PEŁNA SZEROKOŚĆ EKRANU (FORUM 8 + OŚ 4)    -->
    <!-- =================================================================== -->
    <div v-else class="flex-1 min-h-0 flex flex-col overflow-hidden">

      <!-- GÓRNY PASEK NAWIGACJI I AKCJI (Z JEDNYM PRZYCISKIEM DROPDOWN NA DZIAŁY) -->
      <div
        class="px-3.5 sm:px-6 lg:px-8 py-3 border-b flex items-center justify-between gap-2.5 flex-wrap shrink-0 shadow-2xs relative z-40"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        <div class="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            @click="closeActiveThread"
            class="h-9 px-3.5 rounded-xl border text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200 hover:border-[var(--acc)]' : 'bg-slate-100 border-slate-200 text-slate-700 hover:border-[var(--acc)]'"
          >
            <span>← Lista wątków</span>
          </button>

          <button
            v-if="hotlineStore.returnContext"
            type="button"
            @click="returnToOriginModule"
            class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all"
          >
            ← Wróć do {{ hotlineStore.returnContext.returnLabel || 'Zleceń' }}
          </button>

          <div
            class="hidden sm:flex items-center border rounded-xl overflow-hidden h-9"
            :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
          >
            <button
              type="button"
              :disabled="!adjacentThreads.prev"
              @click="adjacentThreads.prev && openThread(adjacentThreads.prev)"
              class="px-2.5 h-full text-xs font-black disabled:opacity-30 cursor-pointer"
            >‹</button>
            <button
              type="button"
              :disabled="!adjacentThreads.next"
              @click="adjacentThreads.next && openThread(adjacentThreads.next)"
              class="px-2.5 h-full border-l text-xs font-black disabled:opacity-30 cursor-pointer"
              :class="isDark ? 'border-slate-700' : 'border-slate-200'"
            >›</button>
          </div>
        </div>

        <!-- Prawa strona: Powiązane Zlecenie + JEDEN PRZYCISK DROPDOWN "PRZEKAŻ NA DZIAŁ ▾" + Podepnij + Zamknij -->
        <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap ml-auto">
          <button
            v-if="activeThread.work_order_number"
            type="button"
            @click="jumpToServiceWorkOrder(activeThread.work_order_number)"
            class="h-9 px-3.5 rounded-xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[11px] font-mono font-black uppercase tracking-wider cursor-pointer transition-colors"
          >
            Zlecenie #{{ activeThread.work_order_number }} ↗
          </button>

          <button
            v-else-if="activeThread.merged_into_code"
            type="button"
            @click="jumpToMergedTarget(activeThread)"
            class="h-9 px-3.5 rounded-xl border text-[11px] font-mono font-black uppercase tracking-wider cursor-pointer transition-colors"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-300 text-slate-700'"
          >
            🔗 Podpięto do #{{ activeThread.merged_into_code }} ↗
          </button>

          <!-- JEDEN PRZYCISK Z DROPDOWNEM WYBORU DZIAŁU DOCELOWEGO -->
          <div
            v-if="canDispatch && !hotlineStore.isThreadClosed(activeThread) && !activeThread.work_order_number"
            class="relative"
            @click.stop
          >
            <button
              type="button"
              :disabled="isMutatingAction"
              @click="toggleDispatchDropdown"
              class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shadow-xs cursor-pointer transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <span>➔ Przekaż na dział</span>
              <span class="text-[10px] opacity-90 transition-transform" :class="isDispatchDropdownOpen ? 'rotate-180' : ''">▾</span>
            </button>

            <div
              v-if="isDispatchDropdownOpen"
              class="absolute right-0 top-full mt-2 w-80 max-w-[92vw] rounded-2xl border shadow-2xl z-[260] p-3 space-y-2.5 animate-fadeIn"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            >
              <div class="flex items-center justify-between px-1 pb-1.5 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">Wybierz dział docelowy</span>
                <span class="text-[10px] font-bold text-[var(--acc)] truncate max-w-[130px]">
                  Teraz: {{ getDeptLabel(activeThread.target_department) }}
                </span>
              </div>

              <input
                v-model="quickDispatchNote"
                type="text"
                placeholder="Notatka przewodnia dla działu (opcjonalnie)..."
                class="w-full h-8 px-2.5 rounded-xl border text-[11px] font-medium focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 border-slate-200 text-slate-800'"
              />

              <div class="space-y-1 max-h-64 overflow-y-auto hotline-scrollbar pr-0.5">
                <button
                  v-for="dept in dispatchDepartmentList"
                  :key="dept.dept_key"
                  type="button"
                  @click="quickSelectDepartment(dept.dept_key)"
                  class="w-full px-3 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2"
                  :class="String(activeThread.target_department).toUpperCase() === dept.dept_key
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)]'
                    : (isDark ? 'border-slate-800 bg-[#0b1120]/60 hover:border-slate-600' : 'border-slate-100 bg-slate-50/70 hover:bg-slate-100')"
                >
                  <div class="flex items-center gap-2.5 min-w-0">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: dept.color_hex || '#58b347' }"></span>
                    <div class="min-w-0">
                      <div class="text-xs font-black truncate">{{ dept.name }}</div>
                      <div v-if="dept.description" class="text-[10px] text-slate-400 truncate">{{ dept.description }}</div>
                    </div>
                  </div>
                  <span class="text-[10px] font-black shrink-0 text-[var(--acc)]">
                    {{ String(activeThread.target_department).toUpperCase() === dept.dept_key ? '✓' : '➔' }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <!-- Serwis: Bezpośrednia akceptacja w Zlecenie #QP-XXX-001 prosto z wątku -->
          <button
            v-if="canApproveIntoServiceOrder(activeThread)"
            type="button"
            @click="approveThreadToServiceOrder(activeThread)"
            :disabled="isMutatingAction"
            class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shadow-xs cursor-pointer disabled:opacity-50 transition-all"
          >
            ✓ Utwórz zlecenie Serwisu
          </button>

          <button
            v-if="canMerge && !hotlineStore.isThreadClosed(activeThread) && !activeThread.work_order_number"
            type="button"
            @click="openMergeModal(activeThread)"
            class="h-9 px-3 rounded-xl border text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
            :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
          >
            🔗 Podepnij pod inne
          </button>

          <button
            v-if="canCloseDeptThread(activeThread)"
            type="button"
            @click="openResolveModal(activeThread)"
            class="h-9 px-3 rounded-xl border text-[11px] font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
            :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-300 hover:border-emerald-500 hover:text-emerald-400' : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500 hover:text-emerald-700'"
          >
            ✓ Zamknij wątek
          </button>
        </div>
      </div>

      <!-- PRZEŁĄCZNIK MOBILNY (< 1024px): DYSKUSJA VS OŚ CZASU -->
      <div
        class="lg:hidden px-3.5 py-2 border-b shrink-0"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50 border-slate-200'"
      >
        <div class="grid grid-cols-2 p-1 rounded-xl border gap-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'">
          <button
            type="button"
            @click="mobileThreadTab = 'FORUM'"
            class="py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            :class="mobileThreadTab === 'FORUM' ? (isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900 shadow-2xs') : 'text-slate-400'"
          >
            1. Dane i Dyskusja ({{ combinedForumPosts.length }})
          </button>
          <button
            type="button"
            @click="mobileThreadTab = 'TIMELINE'"
            class="py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            :class="mobileThreadTab === 'TIMELINE' ? (isDark ? 'bg-slate-800 text-white' : 'bg-white text-slate-900 shadow-2xs') : 'text-slate-400'"
          >
            2. Oś czasu życia ({{ fullLifecycleItems.length }})
          </button>
        </div>
      </div>

      <!-- GŁÓWNY OBSZAR ROBOCZY WĄTKU — PEŁNA SZEROKOŚĆ 12 KOLUMN NA DESKTOPIE -->
      <div class="flex-1 min-h-0 w-full px-3.5 sm:px-6 lg:px-8 py-3.5 sm:py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 overflow-hidden">

        <!-- =============================================================== -->
        <!-- LEWA / GŁÓWNA KOLUMNA (8/12): METRYCZKA + AKORDEON DYSKUSJI     -->
        <!-- =============================================================== -->
        <div
          class="lg:col-span-8 min-h-0 flex flex-col gap-3 overflow-hidden"
          :class="mobileThreadTab !== 'FORUM' ? 'hidden lg:flex' : 'flex'"
        >
          <div ref="threadScrollRef" class="flex-1 min-h-0 overflow-y-auto hotline-scrollbar flex flex-col gap-3.5 pr-1">

            <!-- 1. KONTRASTOWA METRYCZKA ZGŁOSZENIA NA GÓRZE TEMATU -->
            <div
              class="rounded-2xl border border-l-[5px] !border-l-[var(--acc)] overflow-hidden shadow-xs shrink-0"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300/85'"
            >
              <!-- Barwny pasek nagłówkowy z 5 etapami i tytułem -->
              <div
                class="px-4 sm:px-5 pt-4 pb-3.5 border-b space-y-3"
                :class="isDark
                  ? 'bg-gradient-to-r from-emerald-950/35 via-slate-900 to-slate-900 border-slate-800'
                  : 'bg-gradient-to-r from-[#eaf5e8] via-[#f6faf5] to-white border-slate-200/90'"
              >
                <div class="grid grid-cols-5 gap-1.5 pb-2.5 border-b" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/80'">
                  <div v-for="(st, sIdx) in lifecycleMacroSteps" :key="st.key" class="space-y-1 min-w-0">
                    <div
                      class="h-1.5 rounded-full transition-all"
                      :class="st.done
                        ? 'bg-[var(--acc)]'
                        : (st.current ? 'bg-amber-400 animate-pulse' : (isDark ? 'bg-slate-800' : 'bg-slate-300/75'))"
                    ></div>
                    <div
                      class="text-[9px] font-black uppercase tracking-wider truncate"
                      :class="st.done || st.current ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400'"
                    >
                      {{ sIdx + 1 }}. {{ st.label }}
                    </div>
                  </div>
                </div>

                <div class="flex items-start justify-between gap-3 flex-wrap">
                  <div class="space-y-1 min-w-0">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span
                        @click="copyText(activeThread.zgl_number)"
                        class="px-2.5 py-0.5 rounded-lg bg-[var(--acc)] text-white font-mono font-black text-xs cursor-pointer shadow-2xs"
                        title="Skopiuj numer zgłoszenia"
                      >
                        #{{ activeThread.zgl_number }}
                      </span>

                      <span class="px-2 py-0.5 rounded-md border text-[10px] font-black uppercase" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-300 text-slate-700'">
                        {{ activeThread.category }}
                      </span>

                      <span class="text-[11px] font-black uppercase" :class="getThreadStageColor(activeThread)">
                        • {{ getThreadStageLabel(activeThread) }}
                      </span>
                    </div>

                    <h2 class="text-base sm:text-lg font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
                      {{ activeThread.title }}
                    </h2>
                  </div>

                  <div class="text-right text-[10.5px] font-mono text-slate-400 shrink-0">
                    <div>Utworzono: <strong :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ formatFullStamp(activeThread.created_at) }}</strong></div>
                    <div v-if="activeThread.submitted_by">
                      Zgłosił(a): {{ formatAccountName(activeThread.submitted_by) }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Cieniowane kafelki informacyjne + Opis otwierający -->
              <div class="p-4 sm:p-5 space-y-3">
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
                  <div class="p-3 rounded-xl border space-y-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-[#eef2f6] border-slate-300/80'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-500">Stacja ładowania</span>
                    <div class="flex items-center gap-2 flex-wrap">
                      <button
                        v-if="activeThread.qp"
                        type="button"
                        @click="selectedAnalyticsQp = activeThread.qp; showStationAnalytics = true"
                        class="font-mono font-black text-sm text-[var(--acc)] hover:underline cursor-pointer"
                      >
                        {{ activeThread.qp }} ↗
                      </button>
                      <span v-else class="font-semibold italic text-slate-400">Bez numeru QP</span>
                      <a
                        v-if="buildEosUrl(activeThread.qp)"
                        :href="buildEosUrl(activeThread.qp)"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-black"
                      >E<span class="text-[#58b347]">{}</span>S</a>
                    </div>
                    <div class="text-[10.5px] font-semibold text-slate-500 truncate">
                      {{ [activeThread.manufacturer, activeThread.evse && activeThread.evse !== 'ALL' ? `Złącze: ${activeThread.evse}` : ''].filter(Boolean).join(' • ') || 'Model nieokreślony' }}
                    </div>
                  </div>

                  <div class="p-3 rounded-xl border space-y-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-[#eef2f6] border-slate-300/80'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-500">Lokalizacja i Wejście</span>
                    <div class="font-extrabold leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ [activeThread.city, activeThread.street].filter(Boolean).join(', ') || 'Brak podanego adresu' }}
                    </div>
                    <div v-if="activeThread.access_type || activeThread.access_notes" class="text-[10.5px] font-bold text-amber-600 dark:text-amber-400 leading-snug">
                      🔑 {{ [activeThread.access_type, activeThread.access_notes].filter(Boolean).join(' — ') }}
                    </div>
                  </div>

                  <div class="p-3 rounded-xl border space-y-1" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-[#eef2f6] border-slate-300/80'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-500">Klient i Kontakt</span>
                    <div class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                      {{ activeThread.client || 'EKOEN' }}
                    </div>
                    <div v-if="activeThread.contact_person && activeThread.contact_person !== activeThread.client" class="text-[11px] font-semibold text-slate-500 truncate">
                      {{ activeThread.contact_person }}
                    </div>
                    <div class="flex items-center gap-2 flex-wrap text-[11px] font-mono">
                      <a v-if="activeThread.contact_phone" :href="`tel:${String(activeThread.contact_phone).replace(/[^\d+]/g, '')}`" class="font-black text-[var(--acc)] hover:underline">
                        {{ activeThread.contact_phone }}
                      </a>
                      <span v-if="activeThread.contact_email" @click="copyText(activeThread.contact_email)" class="text-slate-500 truncate max-w-[160px] cursor-pointer hover:text-[var(--acc)]">
                        {{ activeThread.contact_email }}
                      </span>
                    </div>
                  </div>

                  <div class="p-3 rounded-xl border space-y-1.5" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-[#eef2f6] border-slate-300/80'">
                    <span class="block text-[9.5px] font-black uppercase tracking-wider text-slate-500">Realizacja i Pliki</span>
                    <div class="text-[11px] font-bold" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                      {{ liveLinkedOrder?.technician ? `Serwisant: ${liveLinkedOrder.technician}` : (liveLinkedOrder?.status || activeThread.ticket_status || 'W obiegu') }}
                    </div>
                    <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <a
                        v-if="activeThread.attachments_url"
                        :href="activeThread.attachments_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-0.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-800 text-[9.5px] font-black uppercase"
                      >
                        📁 Teczka Drive ↗
                      </a>
                      <a
                        v-if="liveLinkedOrder?.reportUrl || activeThread.report_url"
                        :href="liveLinkedOrder?.reportUrl || activeThread.report_url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2.5 py-0.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-[9.5px] font-black uppercase"
                      >
                        📄 Protokół PDF ↗
                      </a>
                    </div>
                  </div>
                </div>

                <!-- Opis otwierający zgłoszenie na wyróżnionym tle akcentowym -->
                <div
                  class="p-3.5 rounded-xl border space-y-1 max-h-28 overflow-y-auto hotline-scrollbar"
                  :class="isDark ? 'bg-emerald-950/20 border-[var(--acc-border)]' : 'bg-[var(--acc-soft)] border-[var(--acc-border)]'"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-[9.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                      Opis otwierający zgłoszenie
                    </span>
                    <button type="button" @click="copyText(activeThread.description)" class="text-[10px] font-bold text-slate-500 hover:text-[var(--acc)] cursor-pointer">
                      Kopiuj opis
                    </button>
                  </div>
                  <div class="text-xs sm:text-[13px] font-semibold whitespace-pre-wrap break-words leading-relaxed" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ activeThread.description || 'Brak opisu tekstowego.' }}
                  </div>
                </div>
              </div>
            </div>

            <!-- 2. ZWIJANY AKORDEON DYSKUSJI (Z ZEBRĄ NA WPISACH I AUTO-SCROLLEM DO NAJNOWSZEJ) -->
            <div
              class="rounded-2xl border overflow-hidden shadow-xs flex flex-col"
              :class="[
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300/85',
                isDiscussionOpen ? 'flex-1 min-h-[250px]' : 'shrink-0'
              ]"
            >
              <!-- Klikalny nagłówek akordeonu -->
              <button
                type="button"
                @click="isDiscussionOpen = !isDiscussionOpen"
                class="w-full px-4 sm:px-5 py-3 border-b flex items-center justify-between gap-3 cursor-pointer select-none transition-colors text-left shrink-0"
                :class="isDark
                  ? 'bg-[#070b14] border-slate-800 hover:bg-slate-950 text-slate-100'
                  : 'bg-slate-800 border-slate-800 hover:bg-slate-900 text-white'"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="w-2 h-2 rounded-full bg-[var(--acc)] shrink-0"></span>
                  <span class="text-[11px] font-black uppercase tracking-widest">
                    Dyskusja w wątku
                  </span>
                  <span class="px-2 py-0.5 rounded-full bg-[var(--acc)] text-white font-mono text-[10px] font-black shrink-0">
                    {{ combinedForumPosts.length }}
                  </span>
                  <span
                    v-if="!isDiscussionOpen && combinedForumPosts.length > 0"
                    class="text-[11px] font-medium text-slate-300 truncate ml-1 hidden sm:inline"
                  >
                    — Ostatni: {{ combinedForumPosts[combinedForumPosts.length - 1].author_name }}: „{{ combinedForumPosts[combinedForumPosts.length - 1].message }}”
                  </span>
                </div>

                <span class="px-2.5 py-1 rounded-lg bg-white/10 text-[10px] font-black uppercase tracking-wider shrink-0">
                  {{ isDiscussionOpen ? 'Zwiń ▲' : 'Rozwiń ▼' }}
                </span>
              </button>

              <!-- Przewijana lista wpisów z wyraźną ZEBRĄ (automatycznie na najnowszym wpisie!) -->
              <div
                v-show="isDiscussionOpen"
                ref="postsScrollRef"
                class="flex-1 min-h-[210px] max-h-[430px] lg:max-h-none overflow-y-auto hotline-scrollbar divide-y"
                :class="isDark ? 'divide-slate-800' : 'divide-slate-200/90'"
              >
                <div
                  v-if="combinedForumPosts.length === 0"
                  class="p-10 text-center text-xs font-bold text-slate-400"
                >
                  Brak wpisów w wątku — napisz wiadomość poniżej i naciśnij Enter.
                </div>

                <div
                  v-for="(post, pIdx) in combinedForumPosts"
                  :key="post.id"
                  class="px-4 sm:px-5 py-3.5 transition-colors"
                  :class="post.post_type !== 'COMMENT'
                    ? (isDark
                      ? 'bg-emerald-950/25 border-l-4 !border-l-[var(--acc)]'
                      : 'bg-[#e8f5e6] border-l-4 !border-l-[var(--acc)]')
                    : (isDark
                      ? (pIdx % 2 === 0 ? 'bg-slate-900' : 'bg-[#131d31]')
                      : (pIdx % 2 === 0 ? 'bg-white' : 'bg-[#e9eff6]'))"
                >
                  <!-- Podpis autora: TYLKO Imię i Nazwisko + Kolorowa Rola (BEZ DZIAŁÓW!) -->
                  <div class="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                    <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
                      <div
                        class="w-7 h-7 rounded-xl text-white font-black text-[11px] flex items-center justify-center shrink-0 shadow-2xs"
                        :style="{ backgroundColor: getRoleColorHex(post.author_role) }"
                      >
                        {{ getInitials(post.author_name) }}
                      </div>

                      <span class="text-xs sm:text-[13px] font-black" :class="isDark ? 'text-white' : 'text-slate-900'">
                        {{ post.author_name }}
                      </span>

                      <span
                        v-if="post.author_role"
                        class="px-2.5 py-0.5 rounded-md border text-[9.5px] font-black uppercase tracking-wider"
                        :style="getRoleBadgeStyle(post.author_role)"
                      >
                        {{ post.author_role }}
                      </span>
                    </div>

                    <div class="flex items-center gap-1.5 text-[10.5px] font-mono font-bold text-slate-400 shrink-0">
                      <span v-if="post.isPending" class="text-[9.5px] italic text-[var(--acc)]">zapisywanie...</span>
                      <span>{{ formatFullStamp(post.created_at) }}</span>
                    </div>
                  </div>

                  <div
                    v-if="post.message"
                    class="text-xs sm:text-[13px] font-medium whitespace-pre-wrap break-words leading-relaxed pl-0 sm:pl-9.5"
                    :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                  >
                    {{ post.message }}
                  </div>

                  <div v-if="post.attachment_url" class="mt-2.5 pl-0 sm:pl-9.5">
                    <img
                      :src="post.attachment_url"
                      :alt="post.attachment_name || 'Załącznik'"
                      @click="lightboxSrc = post.attachment_url"
                      class="max-h-56 rounded-xl border border-black/15 cursor-zoom-in hover:brightness-95 transition-all object-contain bg-black/5"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. COMPOSER WPISU (PODPIS TYLKO IMIĘ I NAZWISKO + ROLA) -->
          <div
            v-if="canReply"
            @paste="handleReplyPaste"
            class="rounded-2xl border p-3 shrink-0 space-y-2 shadow-xs"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-300/85'"
          >
            <div class="flex items-center justify-between gap-2 flex-wrap text-[10.5px]">
              <div class="text-slate-400 font-semibold flex items-center gap-1.5 flex-wrap">
                <span>Podpis wpisu:</span>
                <strong :class="isDark ? 'text-slate-100' : 'text-slate-900'">{{ mySignature.name }}</strong>
                <span>•</span>
                <span
                  class="px-2 py-0.2 rounded border text-[9.5px] font-black uppercase"
                  :style="getRoleBadgeStyle(mySignature.roleLabel)"
                >
                  {{ mySignature.roleLabel }}
                </span>
              </div>

              <div class="hidden xl:flex items-center gap-1 flex-wrap">
                <button
                  v-for="chip in quickReplyChips"
                  :key="chip"
                  type="button"
                  @click="appendChipToReply(chip)"
                  class="px-2 py-0.5 rounded-md border text-[9.5px] font-bold cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-600'"
                >
                  + {{ chip }}
                </button>
              </div>
            </div>

            <div
              v-if="replyAttachment"
              class="p-2 rounded-xl border flex items-center gap-3 w-fit"
              :class="isDark ? 'bg-[#0b1120] border-slate-700' : 'bg-slate-50 border-slate-200'"
            >
              <img :src="replyAttachment.preview" class="w-12 h-12 rounded-lg object-cover border border-black/10" />
              <span class="text-xs font-bold truncate max-w-[200px]">{{ replyAttachment.name }}</span>
              <button type="button" @click="replyAttachment = null" class="w-6 h-6 rounded-lg text-rose-500 font-black cursor-pointer">✕</button>
            </div>

            <div class="flex items-end gap-2">
              <input ref="replyFileInputRef" type="file" accept="image/*" class="hidden" @change="handleReplyFileSelect" />
              <button
                type="button"
                @click="replyFileInputRef?.click()"
                class="h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 cursor-pointer hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                title="Załącz zdjęcie (lub wklej ze schowka przez Ctrl+V)"
              >
                📷
              </button>

              <textarea
                v-model="replyText"
                rows="2"
                @keydown.enter.exact.prevent="submitForumReply"
                placeholder="Wpisz komentarz lub ustalenia... (Enter wysyła, Shift+Enter nowa linia, Ctrl+V wkleja zdjęcie)"
                class="flex-1 px-3.5 py-2 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-300 text-slate-800'"
              ></textarea>

              <button
                type="button"
                :disabled="!replyText.trim() && !replyAttachment"
                @click="submitForumReply"
                class="h-10 px-5 rounded-xl bg-[var(--acc)] hover:brightness-95 disabled:opacity-40 text-white text-xs font-black uppercase tracking-wider shadow-xs cursor-pointer shrink-0 transition-all"
              >
                Dodaj wpis
              </button>
            </div>
          </div>
        </div>

        <!-- =============================================================== -->
        <!-- PRAWA KOLUMNA (4/12): TIMELINE ŻYCIA ZGŁOSZENIA I ZLECENIA      -->
        <!-- =============================================================== -->
        <div
          class="lg:col-span-4 min-h-0 flex flex-col gap-3.5 overflow-y-auto hotline-scrollbar pr-0.5"
          :class="mobileThreadTab !== 'TIMELINE' ? 'hidden lg:flex' : 'flex'"
        >
          <!-- KARTA POWIĄZANEGO ZLECENIA SERWISOWEGO (GDY UTWORZONO ZLECENIE) -->
          <div
            v-if="liveLinkedOrder"
            class="rounded-2xl border p-4 shadow-2xs space-y-2.5 shrink-0"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-black uppercase tracking-widest text-[var(--acc)]">
                Utworzone Zlecenie Serwisowe
              </span>
              <button
                type="button"
                @click="jumpToServiceWorkOrder(liveLinkedOrder.code)"
                class="px-2.5 py-1 rounded-lg bg-[var(--acc)] hover:brightness-95 text-white font-mono text-[10.5px] font-black cursor-pointer"
              >
                #{{ liveLinkedOrder.code }} ↗
              </button>
            </div>

            <div class="grid grid-cols-2 gap-2 text-[11px]">
              <div class="p-2.5 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'">
                <span class="block text-[9px] font-black uppercase text-slate-400">Status zlecenia</span>
                <strong class="font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ liveLinkedOrder.status }}</strong>
              </div>
              <div class="p-2.5 rounded-xl border" :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200/80'">
                <span class="block text-[9px] font-black uppercase text-slate-400">Inżynier serwisu</span>
                <strong class="font-extrabold truncate block" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ liveLinkedOrder.technician || 'Nieprzypisany' }}
                </strong>
              </div>
            </div>

            <div v-if="liveLinkedOrder.plannedVisit || liveLinkedOrder.axonId" class="flex items-center gap-2 flex-wrap text-[10.5px] font-mono font-bold">
              <span v-if="liveLinkedOrder.plannedVisit" class="px-2 py-0.5 rounded bg-sky-500/15 text-sky-500 border border-sky-500/30">
                📅 Wizyta: {{ liveLinkedOrder.plannedVisit }}
              </span>
              <span v-if="liveLinkedOrder.axonId" class="px-2 py-0.5 rounded bg-slate-500/15 text-slate-400">
                AC #{{ liveLinkedOrder.axonId }}
              </span>
            </div>
          </div>

          <!-- PEŁNA OŚ CZASU ŻYCIA ZGŁOSZENIA (#ZGL) ORAZ ZLECENIA (#QP) -->
          <div
            class="rounded-2xl border p-4 sm:p-5 shadow-2xs flex-1"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center justify-between gap-2 pb-3 mb-4 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
              <div>
                <h3 class="text-xs font-black uppercase tracking-widest" :class="isDark ? 'text-white' : 'text-slate-800'">
                  Timeline Życia Sprawy
                </h3>
                <p class="text-[10.5px] font-semibold text-slate-400 mt-0.5">
                  Pełna historia od zgłoszenia #{{ activeThread.zgl_number }} po realizację zlecenia
                </p>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-black bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                {{ fullLifecycleItems.length }}
              </span>
            </div>

            <div
              class="relative pl-5 space-y-3.5 before:content-[''] before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-0.5"
              :class="isDark ? 'before:bg-slate-800' : 'before:bg-slate-200'"
            >
              <div
                v-for="(ev, eIdx) in fullLifecycleItems"
                :key="eIdx"
                class="relative"
              >
                <!-- Kropka etapu na osi -->
                <span
                  class="absolute -left-5 top-1 w-4 h-4 rounded-full border-2 shadow-2xs"
                  :class="[
                    getLifecycleDotClass(ev.stage, eIdx === fullLifecycleItems.length - 1),
                    isDark ? 'border-slate-900' : 'border-white'
                  ]"
                ></span>

                <div
                  class="p-3 rounded-xl border space-y-1 transition-colors"
                  :class="eIdx === fullLifecycleItems.length - 1
                    ? 'bg-[var(--acc-soft)] border-[var(--acc-border)]'
                    : (isDark ? 'bg-[#0b1120]/75 border-slate-800' : 'bg-slate-50/90 border-slate-200/80')"
                >
                  <div class="flex items-center justify-between gap-1.5 flex-wrap">
                    <span
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase tracking-wider"
                      :class="ev.phase === 'ORDER'
                        ? 'bg-[var(--acc)] text-white'
                        : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-200/80 text-slate-700')"
                    >
                      {{ ev.phase === 'ORDER' ? 'ZLECENIE' : 'ZGŁOSZENIE' }}
                    </span>

                    <span v-if="ev.at" class="text-[10px] font-mono font-bold text-slate-400">
                      {{ formatFullStamp(ev.at) }}
                    </span>
                  </div>

                  <div class="text-xs font-black leading-snug" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                    {{ ev.title }}
                  </div>

                  <div v-if="ev.desc" class="text-[11px] font-medium leading-relaxed whitespace-pre-line" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ ev.desc }}
                  </div>

                  <a
                    v-if="ev.pdfUrl"
                    :href="ev.pdfUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="inline-block pt-0.5 text-[10.5px] font-black text-[var(--acc)] hover:underline"
                  >
                    📄 Otwórz dokument PDF ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- =================================================================== -->
    <!-- MODALE POMOCNICZE (PODPIĘCIE POD INNE + ZAMKNIĘCIE WĄTKU)           -->
    <!-- =================================================================== -->
    <Teleport to="body">
      <div
        v-if="mergeModal.show"
        :style="accentCssVars"
        @click.self="mergeModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitMergeModal"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-xl max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-center justify-between border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <div>
              <h3 class="text-sm font-black uppercase tracking-wider">Podepnij #{{ mergeModal.thread?.zgl_number }} pod inną sprawę</h3>
              <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                Dane kontaktowe i opis z tego zgłoszenia zostaną automatycznie dopisane w docelowym wątku / zleceniu.
              </p>
            </div>
            <button type="button" @click="mergeModal.show = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <input
            v-model="mergeModal.search"
            type="search"
            placeholder="Szukaj docelowego #ZGL, zlecenia #QP-XXX-001, stacji QP lub klienta..."
            class="w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
          />

          <div
            class="max-h-56 overflow-y-auto hotline-scrollbar rounded-2xl border divide-y"
            :class="isDark ? 'bg-[#0b1120] border-slate-800 divide-slate-800' : 'bg-slate-50 border-slate-200 divide-slate-200/70'"
          >
            <div v-if="filteredMergeTargets.length === 0" class="p-6 text-center text-xs font-bold text-slate-400">
              Brak pasujących otwartych zgłoszeń lub zleceń.
            </div>
            <label
              v-for="cand in filteredMergeTargets"
              :key="cand.id"
              class="p-3 flex items-center justify-between gap-3 cursor-pointer text-xs transition-colors"
              :class="mergeModal.targetCode === cand.code ? 'bg-[var(--acc-soft)]' : (isDark ? 'hover:bg-slate-900' : 'hover:bg-white')"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <input type="radio" :value="cand.code" v-model="mergeModal.targetCode" class="accent-[var(--acc)] shrink-0" />
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span class="font-mono font-black text-[var(--acc)]">#{{ cand.code }}</span>
                    <span v-if="cand.qp" class="font-mono font-bold text-slate-400">{{ cand.qp }}</span>
                    <span class="px-1.5 py-0.2 rounded border text-[9px] font-black uppercase" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-600'">
                      {{ cand.kind === 'ZLECENIE_EKOEN' ? 'Zlecenie Serwisu' : 'Wątek ZGL' }}
                    </span>
                  </div>
                  <div class="text-[11px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    {{ cand.client }} — {{ cand.title }}
                  </div>
                </div>
              </div>
            </label>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Komentarz przy podpięciu (opcjonalnie)</label>
            <input
              v-model="mergeModal.note"
              type="text"
              placeholder="np. Kolejne zgłoszenie w tej samej sprawie..."
              class="w-full h-10 px-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            />
          </div>

          <div class="pt-2 flex justify-end gap-2">
            <button type="button" @click="mergeModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isMutatingAction || !mergeModal.targetCode" class="h-10 px-6 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50">
              {{ isMutatingAction ? 'Łączenie...' : `🔗 Podepnij pod #${mergeModal.targetCode || '...'}` }}
            </button>
          </div>
        </form>
      </div>

      <div
        v-if="resolveModal.show"
        :style="accentCssVars"
        @click.self="resolveModal.show = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="submitResolveModal"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-md p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <h3 class="text-sm font-black uppercase tracking-wider">Zamknij wątek #{{ resolveModal.thread?.zgl_number }}</h3>
          <textarea
            v-model="resolveModal.note"
            rows="3"
            required
            placeholder="Podsumowanie rozwiązania sprawy (np. udzielono wyjaśnień / zrestartowano zdalnie)..."
            class="w-full p-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-none"
            :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
          ></textarea>
          <div class="flex justify-end gap-2">
            <button type="button" @click="resolveModal.show = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isMutatingAction || !resolveModal.note.trim()" class="h-10 px-5 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50">
              ✓ Zamknij wątek
            </button>
          </div>
        </form>
      </div>

      <div
        v-if="lightboxSrc"
        @click="lightboxSrc = ''"
        class="fixed inset-0 z-[40000] bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out"
      >
        <img :src="lightboxSrc" class="max-w-full max-h-[88vh] rounded-2xl shadow-2xl object-contain" />
      </div>
    </Teleport>

    <TicketsFormModal
      :show="showCreateModal"
      prefilledQp=""
      :editTicket="null"
      :canCreateMassAction="false"
      :defaultSubmissionMode="true"
      @close="showCreateModal = false"
      @save="handleCreatedNewHotlineTicket"
    />

    <StationAnalyticsModal
      :show="showStationAnalytics"
      :stationQp="selectedAnalyticsQp"
      @close="showStationAnalytics = false"
    />

    <div
      v-show="toast.show"
      class="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-[38000] max-w-[92vw] text-white px-6 py-3 rounded-full shadow-xl text-xs font-black uppercase tracking-widest pointer-events-none"
      :style="{ backgroundColor: activeAccentHex }"
    >
      {{ toast.msg }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useAuthStore } from '../../stores/useAuthStore'
import { useTicketsStore } from '../../stores/useTicketsStore'
import { useScheduleStore } from '../../stores/useScheduleStore'
import { useTechniciansStore } from '../../stores/useTechniciansStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'
import TicketsFormModal from '../../modals/TicketsFormModal.vue'
import StationAnalyticsModal from '../../modals/StationAnalyticsModal.vue'

const quickReplyChips = [
  'Skontaktowano się z klientem',
  'Zweryfikowano zdalnie w EOS',
  'Wymagany wyjazd serwisanta',
  'Proszę o dopytanie o adres / nr QP'
]

const hotlineStore = useHotlineStore()
const authStore = useAuthStore()
const ticketsStore = useTicketsStore()
const scheduleStore = useScheduleStore()
const techniciansStore = useTechniciansStore()

const { isDark, activeAccentHex, accentCssVars, effectWrapperClass, hexWithAlpha } = useModalIntelligence()

const canCreateThread = computed(() => authStore.isDev || authStore.can('hotline', 'create') || authStore.can('tickets', 'create'))
const canReply = computed(() => authStore.isDev || authStore.can('hotline', 'reply'))
const canDispatch = computed(() => authStore.isDev || authStore.can('hotline', 'dispatch') || authStore.can('tickets', 'hotlineTriage'))
const canMerge = computed(() => authStore.isDev || authStore.can('hotline', 'merge') || canDispatch.value)

const mySignature = computed(() => hotlineStore.resolveMySignature())
const activeThread = computed(() => hotlineStore.activeThread)

const mobileThreadTab = ref('FORUM')
const isDiscussionOpen = ref(true)
const isDispatchDropdownOpen = ref(false)
const quickDispatchNote = ref('')

const showCreateModal = ref(false)
const showStationAnalytics = ref(false)
const selectedAnalyticsQp = ref('')
const lightboxSrc = ref('')
const isMutatingAction = ref(false)

const replyText = ref('')
const replyAttachment = ref(null)
const replyFileInputRef = ref(null)
const threadScrollRef = ref(null)
const postsScrollRef = ref(null)

const getRoleColorHex = (roleStr) => {
  const clean = String(roleStr || '').trim().toLowerCase()
  if (!clean) return activeAccentHex.value || '#58b347'
  const matched = (authStore.rolesList || []).find(
    r => String(r.label || '').toLowerCase() === clean || String(r.role_key || '').toLowerCase() === clean
  )
  if (matched?.color_hex) {
    return matched.role_key === 'DEV' ? (activeAccentHex.value || '#58b347') : matched.color_hex
  }
  if (clean.includes('koordynator') || clean.includes('call') || clean.includes('infolinia')) return '#d97706'
  if (clean.includes('admin')) return '#0284c7'
  if (clean.includes('dyspozytor')) return '#2563eb'
  if (clean.includes('manager')) return '#7c3aed'
  if (clean.includes('technik') || clean.includes('inżynier')) return '#10b981'
  return activeAccentHex.value || '#58b347'
}

const getRoleBadgeStyle = (roleStr) => {
  const hex = getRoleColorHex(roleStr)
  return {
    backgroundColor: hexWithAlpha(hex, isDark.value ? 0.22 : 0.14),
    borderColor: hexWithAlpha(hex, isDark.value ? 0.50 : 0.38),
    color: isDark.value ? '#f8fafc' : hex
  }
}

const toast = ref({ show: false, msg: '' })
const showToast = (msg, ms = 2600) => {
  toast.value = { show: true, msg }
  setTimeout(() => { toast.value.show = false }, ms)
}

const copyText = (val) => {
  if (!val) return
  navigator.clipboard?.writeText(String(val)).then(() => showToast(`Skopiowano: ${val}`, 1800))
}

const getDeptColorHex = (deptKey) => {
  const k = String(deptKey || '').toUpperCase()
  if (k === 'INFOLINIA') return '#d97706'
  return authStore.departmentsMap?.[k]?.color_hex || activeAccentHex.value || '#58b347'
}

const getDeptLabel = (deptKey) => {
  const k = String(deptKey || '').toUpperCase()
  if (!k || k === 'INFOLINIA') return 'Koordynator Infolinii'
  return authStore.departmentsMap?.[k]?.name || k
}

const getDeptBadgeStyle = (deptKey) => {
  const hex = getDeptColorHex(deptKey)
  return {
    backgroundColor: hexWithAlpha(hex, 0.15),
    borderColor: hexWithAlpha(hex, 0.42),
    color: hex
  }
}

// Lista działów w pojedynczym przycisku Dropdown "Przekaż na dział ▾"
const dispatchDepartmentList = computed(() => {
  const base = [...(authStore.ticketTargetDepartments || [])]
  if (!base.some(d => d.dept_key === 'SERWIS')) {
    base.unshift({ dept_key: 'SERWIS', name: 'Dział Serwisu i Techniki', color_hex: '#10b981', description: 'Weryfikacja i zlecenia EKOEN' })
  }
  base.push({
    dept_key: 'INFOLINIA',
    name: 'Zwrot do Call Center (Infolinia)',
    color_hex: '#d97706',
    description: 'Cofnij do konsultanta o dopytanie klienta'
  })
  return base
})

const toggleDispatchDropdown = () => {
  isDispatchDropdownOpen.value = !isDispatchDropdownOpen.value
  if (isDispatchDropdownOpen.value) quickDispatchNote.value = ''
}

const quickSelectDepartment = async (deptKey) => {
  const th = activeThread.value
  if (!th || !deptKey || isMutatingAction.value) return
  const note = quickDispatchNote.value.trim()
  isDispatchDropdownOpen.value = false
  quickDispatchNote.value = ''
  isMutatingAction.value = true
  try {
    await hotlineStore.dispatchThreadToDepartment({
      threadId: th.id,
      targetDepartment: deptKey,
      note
    })
    showToast(`Przekazano wątek na: ${getDeptLabel(deptKey)}!`)
  } catch (err) {
    showToast(err?.message || 'Błąd przekazywania wątku.')
  } finally {
    isMutatingAction.value = false
  }
}

// Żywe powiązanie z utworzonym zleceniem w ticketsStore / scheduleStore (0 ms aktualizacji)
const liveLinkedOrder = computed(() => {
  const th = activeThread.value
  if (!th?.work_order_number) return null
  const codeLow = String(th.work_order_number).toLowerCase()
  const pools = [
    ...(ticketsStore.tickets || []),
    ...(ticketsStore.moduleMemory?.ekoen || []),
    ...(ticketsStore.moduleMemory?.historia || [])
  ]
  const hit = pools.find(t =>
    String(t?.ticket_number || t?.ekoen_code || '').toLowerCase() === codeLow ||
    String(t?.id || '') === String(th.id)
  )

  const calHit = (scheduleStore.events || [])
    .filter(ev => String(ev?.ticket_id || '').replace(/^#/, '').toLowerCase() === codeLow)
    .sort((a, b) => String(b.start_time).localeCompare(String(a.start_time)))[0]

  return {
    code: th.work_order_number,
    status: hit?.ticket_status || th.ticket_status || 'Nowe',
    technician: formatAccountName(hit?.technician_id || th.technician_id || ''),
    axonId: hit?.axon_ticket_id || th.axon_ticket_id || '',
    reportUrl: hit?.report_url || th.report_url || '',
    plannedVisit: calHit ? String(calHit.start_time || '').slice(0, 10) : (th.planned_visit_date || '')
  }
})

// Łączy wpisy uzupełnień z historii metadanych oraz podpisane posty z sys_hotline_posts (nic nie znika po 1. wpisie!)
const combinedForumPosts = computed(() => {
  const th = activeThread.value
  if (!th) return []

  const posts = Array.isArray(th.posts) ? [...th.posts] : []
  const legacySupplements = (th.history || [])
    .filter(h => h && (h.type === 'SUPPLEMENTED' || h.type === 'INFO_REQUESTED' || h.type === 'HOTLINE_INFO_REQ'))
    .filter(h => !posts.some(p => p.message && h.text && p.message.includes(h.text)))
    .map((h, i) => ({
      id: `leg_sup_${i}`,
      author_name: formatAccountName(h.actor || 'Infolinia'),
      author_role: h.type === 'SUPPLEMENTED' ? 'Uzupełnienie danych' : 'Prośba o dane',
      author_dept: 'INFOLINIA',
      post_type: h.type === 'SUPPLEMENTED' ? 'COMMENT' : 'SYSTEM_STATUS',
      message: h.text,
      created_at: h.at
    }))

  return [...legacySupplements, ...posts].sort((a, b) =>
    String(a.created_at || '').localeCompare(String(b.created_at || ''))
  )
})

// Pełna Oś Czasu Życia Zgłoszenia i Zlecenia (prawa kolumna)
const fullLifecycleItems = computed(() => {
  const th = activeThread.value
  if (!th) return []

  if (Array.isArray(th.lifecycle) && th.lifecycle.length > 0) {
    const items = [...th.lifecycle]
    const liveOrd = liveLinkedOrder.value
    if (liveOrd?.technician && !items.some(x => x.stage === 'TECH_ASSIGNED')) {
      items.push({
        stage: 'TECH_ASSIGNED',
        phase: 'ORDER',
        title: `Przypisano serwisanta: ${liveOrd.technician}`,
        desc: `Status roboczy: ${liveOrd.status}`,
        at: th.last_activity_at || ''
      })
    }
    if (liveOrd?.plannedVisit && !items.some(x => x.stage === 'VISIT_SCHEDULED')) {
      items.push({
        stage: 'VISIT_SCHEDULED',
        phase: 'ORDER',
        title: `Wizyta w grafiku: ${liveOrd.plannedVisit}`,
        desc: liveOrd.technician ? `Serwisant: ${liveOrd.technician}` : '',
        at: ''
      })
    }
    return items
  }

  // Fallback dla świeżo utworzonego wątku przed pierwszym odświeżeniem z GAS
  const fallback = [{
    stage: 'SUBMITTED',
    phase: 'ZGL',
    title: `Utworzono zgłoszenie #${th.zgl_number}`,
    desc: th.submitted_by ? `Zgłosił(a): ${formatAccountName(th.submitted_by)}` : 'Zarejestrowano w systemie',
    at: th.created_at
  }]
  ;(th.history || []).forEach(h => {
    if (h.type && h.type !== 'SUBMITTED') {
      fallback.push({
        stage: h.type,
        phase: h.type === 'APPROVED' ? 'ORDER' : 'ZGL',
        title: h.text || h.type,
        desc: h.actor ? `Wykonał(a): ${formatAccountName(h.actor)}` : '',
        at: h.at
      })
    }
  })
  return fallback
})

const lifecycleMacroSteps = computed(() => {
  const th = activeThread.value
  if (!th) return []
  const vs = String(th.verification_status || '').toUpperCase()
  const stages = new Set(fullLifecycleItems.value.map(i => i.stage))

  const routed = vs !== 'HOTLINE_TRIAGE' && vs !== 'HOTLINE_INFO_REQ'
  const hasOrder = Boolean(th.work_order_number)
  const hasFieldWork = hasOrder && (
    Boolean(liveLinkedOrder.value?.plannedVisit) ||
    stages.has('VISIT_SCHEDULED') ||
    stages.has('DIAGNOSIS') ||
    stages.has('PARTS_USED') ||
    Boolean(th.raw_diagnoza)
  )
  const isFinished = hotlineStore.isThreadClosed(th) ||
    stages.has('REPORT_PDF') ||
    stages.has('BILLED') ||
    stages.has('RESOLVED')

  const raw = [
    { key: 'S1', label: 'Zgłoszenie ZGL', reached: true },
    { key: 'S2', label: routed ? getDeptLabel(th.target_department) : 'Koordynator', reached: routed },
    { key: 'S3', label: hasOrder ? `Zlecenie #${th.work_order_number}` : 'Zlecenie', reached: hasOrder },
    { key: 'S4', label: 'Wizyta i Serwis', reached: hasFieldWork },
    { key: 'S5', label: 'Raport / Finał', reached: isFinished }
  ]

  let lastIdx = 0
  raw.forEach((r, idx) => { if (r.reached) lastIdx = idx })
  return raw.map((r, idx) => ({
    ...r,
    done: isFinished ? true : idx < lastIdx,
    current: !isFinished && idx === lastIdx
  }))
})

const getLifecycleDotClass = (stage, isLast) => {
  const s = String(stage || '')
  if (s === 'REJECTED') return 'bg-rose-500'
  if (s.includes('INFO_REQ')) return 'bg-amber-500'
  if (s === 'APPROVED' || s === 'APPROVED_TO_ORDER' || s === 'REPORT_PDF' || s === 'BILLED' || s === 'RESOLVED' || s === 'RESOLVED_DEPT') {
    return 'bg-[var(--acc)]'
  }
  if (s === 'VISIT_SCHEDULED' || s === 'DIAGNOSIS' || s === 'PARTS_USED') return 'bg-sky-500'
  return isLast ? 'bg-[var(--acc)]' : 'bg-slate-400'
}

const getThreadStageLabel = (th) => {
  const vs = String(th?.verification_status || '').toUpperCase()
  if (th?.work_order_number) return `Zlecenie #${th.work_order_number}`
  if (vs === 'MERGED' || th?.merged_into_code) return `Podpięto → #${th.merged_into_code}`
  if (vs === 'REJECTED') return 'Odrzucone'
  if (vs === 'RESOLVED_DEPT') return 'Obsłużone w dziale'
  if (vs === 'HOTLINE_TRIAGE') return 'U Koordynatora'
  if (vs === 'HOTLINE_INFO_REQ') return 'Zwrot do Call Center'
  if (vs === 'INFO_REQUESTED') return 'Czeka na uzupełnienie'
  return 'W dziale docelowym'
}

const getThreadStageColor = (th) => {
  const vs = String(th?.verification_status || '').toUpperCase()
  if (th?.work_order_number || vs === 'RESOLVED_DEPT') return 'text-[var(--acc)]'
  if (vs === 'REJECTED') return 'text-rose-500'
  if (vs === 'MERGED') return 'text-slate-400'
  if (vs === 'HOTLINE_TRIAGE' || vs === 'HOTLINE_INFO_REQ' || vs === 'INFO_REQUESTED') return 'text-amber-500'
  return 'text-sky-500'
}

const filterPills = computed(() => {
  const all = hotlineStore.threads || []
  const myDept = authStore.userDepartment || 'SERWIS'
  const deptLabel = authStore.activeDepartmentDef?.name || myDept

  const triageCnt = all.filter(t => String(t.verification_status).toUpperCase() === 'HOTLINE_TRIAGE').length
  const myDeptCnt = all.filter(t => !hotlineStore.isThreadClosed(t) && String(t.target_department).toUpperCase() === myDept && String(t.verification_status).toUpperCase() !== 'HOTLINE_TRIAGE').length
  const infoCnt = all.filter(t => ['HOTLINE_INFO_REQ', 'INFO_REQUESTED'].includes(String(t.verification_status).toUpperCase())).length
  const openCnt = all.filter(t => !hotlineStore.isThreadClosed(t)).length
  const closedCnt = all.filter(t => hotlineStore.isThreadClosed(t)).length

  const pills = [{ id: 'ALL', label: 'Wszystkie wątki', count: all.length, alert: false }]
  if (canDispatch.value || myDept === 'INFOLINIA') {
    pills.push({ id: 'TRIAGE', label: 'Do rozdzielenia (CC)', count: triageCnt, alert: triageCnt > 0 })
  }
  if (myDept !== 'INFOLINIA' && myDept !== 'SYSTEM') {
    pills.push({ id: 'MY_DEPT', label: `Na Twój dział (${deptLabel})`, count: myDeptCnt, alert: hotlineStore.deptBadgeCount > 0 })
  }
  pills.push(
    { id: 'NEEDS_INFO', label: 'Do uzupełnienia', count: infoCnt, alert: myDept === 'INFOLINIA' && infoCnt > 0 },
    { id: 'OPEN', label: 'Otwarte / W toku', count: openCnt, alert: false },
    { id: 'CLOSED', label: 'Zamknięte / Podpięte', count: closedCnt, alert: false }
  )
  return pills
})

const filteredThreads = computed(() => {
  const tab = hotlineStore.activeFilterTab
  const dFlt = hotlineStore.deptFilter
  const q = hotlineStore.searchQuery.trim().toLowerCase()
  const myDept = authStore.userDepartment || 'SERWIS'

  return (hotlineStore.threads || []).filter(th => {
    const vs = String(th.verification_status || '').toUpperCase()
    const closed = hotlineStore.isThreadClosed(th)

    if (tab === 'TRIAGE' && vs !== 'HOTLINE_TRIAGE') return false
    if (tab === 'MY_DEPT' && (closed || String(th.target_department).toUpperCase() !== myDept || vs === 'HOTLINE_TRIAGE')) return false
    if (tab === 'NEEDS_INFO' && vs !== 'HOTLINE_INFO_REQ' && vs !== 'INFO_REQUESTED') return false
    if (tab === 'OPEN' && closed) return false
    if (tab === 'CLOSED' && !closed) return false

    if (dFlt !== 'ALL') {
      if (dFlt === 'INFOLINIA') {
        if (vs !== 'HOTLINE_TRIAGE' && vs !== 'HOTLINE_INFO_REQ' && String(th.target_department).toUpperCase() !== 'INFOLINIA') return false
      } else if (String(th.target_department).toUpperCase() !== dFlt) {
        return false
      }
    }

    if (q) {
      const postsTxt = (th.posts || []).map(p => `${p.author_name} ${p.message}`).join(' ')
      const hay = `${th.zgl_number} ${th.work_order_number} ${th.merged_into_code} ${th.qp} ${th.city} ${th.street} ${th.client} ${th.contact_person} ${th.contact_phone} ${th.title} ${th.description} ${postsTxt}`.toLowerCase()
      if (!hay.includes(q)) return false
    }

    return true
  })
})

const adjacentThreads = computed(() => {
  if (!activeThread.value) return { prev: null, next: null }
  const idx = filteredThreads.value.findIndex(t => t.id === activeThread.value.id)
  return {
    prev: idx > 0 ? filteredThreads.value[idx - 1] : null,
    next: idx > -1 && idx < filteredThreads.value.length - 1 ? filteredThreads.value[idx + 1] : null
  }
})

const scrollToNewestPost = (smooth = false) => {
  if (!isDiscussionOpen.value) return
  nextTick(() => {
    requestAnimationFrame(() => {
      const box = postsScrollRef.value
      if (!box) return
      if (smooth && typeof box.scrollTo === 'function') {
        box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' })
      } else {
        box.scrollTop = box.scrollHeight
      }
    })
  })
}

const openThread = (th) => {
  if (!th) return
  mobileThreadTab.value = 'FORUM'
  isDiscussionOpen.value = true
  isDispatchDropdownOpen.value = false
  hotlineStore.activeThreadId = th.id
  hotlineStore.markThreadSeen(th)
  scrollToNewestPost(false)
}

const closeActiveThread = () => {
  isDispatchDropdownOpen.value = false
  hotlineStore.activeThreadId = ''
  hotlineStore.returnContext = null
}

const returnToOriginModule = () => {
  const ctx = hotlineStore.returnContext
  isDispatchDropdownOpen.value = false
  hotlineStore.activeThreadId = ''
  hotlineStore.returnContext = null
  if (ctx?.returnModule) ticketsStore.activeModule = ctx.returnModule
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: ctx?.fromView || 'tickets' }))
}

watch(
  () => [activeThread.value?.id, combinedForumPosts.value.length],
  ([tId]) => {
    if (activeThread.value) hotlineStore.markThreadSeen(activeThread.value)
    if (tId) scrollToNewestPost(false)
  },
  { immediate: true }
)

watch(isDiscussionOpen, (open) => {
  if (open) scrollToNewestPost(false)
})

watch(mobileThreadTab, (tab) => {
  if (tab === 'FORUM') scrollToNewestPost(false)
})

const jumpToServiceWorkOrder = (orderCode) => {
  if (!orderCode) return
  ticketsStore.requestTicketJump({
    ticketCode: orderCode,
    targetModule: 'ekoen',
    fromView: 'hotline'
  })
  window.dispatchEvent(new CustomEvent('ekoen:switch-view', { detail: 'tickets' }))
}

const jumpToMergedTarget = (th) => {
  const code = th.merged_into_code
  if (!code) return
  const targetThread = hotlineStore.threads.find(x =>
    String(x.zgl_number).toUpperCase() === code.toUpperCase() ||
    String(x.work_order_number).toUpperCase() === code.toUpperCase()
  )
  if (targetThread) openThread(targetThread)
  else jumpToServiceWorkOrder(code)
}

const appendChipToReply = (chip) => {
  replyText.value = replyText.value.trim() ? `${replyText.value.trim()} — ${chip}` : chip
}

const compressAttachment = (file) =>
  new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxW = 1280
        let w = img.width
        let h = img.height
        if (w > maxW) { h = Math.round((h * maxW) / w); w = maxW }
        canvas.width = w
        canvas.height = h
        canvas.getContext('2d').drawImage(img, 0, 0, w, h)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8)
        resolve({ name: file.name || `watek_${Date.now()}.jpg`, mimeType: 'image/jpeg', data: dataUrl, preview: dataUrl })
      }
      img.onerror = () => resolve({ name: file.name, mimeType: file.type, data: ev.target.result, preview: ev.target.result })
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  })

const handleReplyFileSelect = async (e) => {
  const f = e.target.files?.[0]
  if (f && String(f.type).startsWith('image/')) {
    replyAttachment.value = await compressAttachment(f)
  }
  e.target.value = ''
}

const handleReplyPaste = async (e) => {
  const items = e.clipboardData?.items
  if (!items) return
  for (let i = 0; i < items.length; i++) {
    if (items[i].kind === 'file' && items[i].type.startsWith('image/')) {
      const f = items[i].getAsFile()
      if (f) {
        replyAttachment.value = await compressAttachment(f)
        break
      }
    }
  }
}

const submitForumReply = async () => {
  if (!activeThread.value || (!replyText.value.trim() && !replyAttachment.value)) return
  const msg = replyText.value.trim()
  const att = replyAttachment.value
  replyText.value = ''
  replyAttachment.value = null
  isDiscussionOpen.value = true
  scrollToNewestPost(true)

  try {
    await hotlineStore.addPostOptimistic({
      threadId: activeThread.value.id,
      message: msg,
      attachment: att
    })
    scrollToNewestPost(true)
  } catch (err) {
    showToast(err?.message || 'Błąd zapisu wpisu.', 3200)
  }
}

const mergeModal = ref({ show: false, thread: null, search: '', targetCode: '', note: '' })
const resolveModal = ref({ show: false, thread: null, note: '' })

const openMergeModal = (th) => {
  mergeModal.value = { show: true, thread: th, search: th.qp || '', targetCode: '', note: '' }
}

const filteredMergeTargets = computed(() => {
  const srcId = mergeModal.value.thread?.id
  const q = mergeModal.value.search.trim().toLowerCase()
  return (hotlineStore.mergeCandidates || [])
    .filter(c => c.id !== srcId)
    .filter(c => !q || `${c.code} ${c.zgl_number} ${c.qp} ${c.client} ${c.title}`.toLowerCase().includes(q))
    .slice(0, 35)
})

const submitMergeModal = async () => {
  if (!mergeModal.value.thread || !mergeModal.value.targetCode || isMutatingAction.value) return
  isMutatingAction.value = true
  try {
    await hotlineStore.mergeThreadIntoAnother({
      sourceThreadId: mergeModal.value.thread.id,
      targetCodeOrId: mergeModal.value.targetCode,
      note: mergeModal.value.note.trim()
    })
    const tgt = mergeModal.value.targetCode
    mergeModal.value.show = false
    showToast(`Podpięto wątek pod sprawę #${tgt}!`)
  } catch (err) {
    showToast(err?.message || 'Błąd podpinania zgłoszenia.')
  } finally {
    isMutatingAction.value = false
  }
}

const canApproveIntoServiceOrder = (th) => {
  if (!th || th.work_order_number || hotlineStore.isThreadClosed(th)) return false
  if (String(th.target_department).toUpperCase() !== 'SERWIS') return false
  return authStore.isDev || (authStore.userDepartment === 'SERWIS' && authStore.can('tickets', 'verify'))
}

const approveThreadToServiceOrder = async (th) => {
  if (isMutatingAction.value) return
  isMutatingAction.value = true
  try {
    const res = await ticketsStore.reviewSubmission({
      ticketId: th.id,
      action: 'APPROVE',
      note: 'Zaakceptowano z poziomu wątku Infolinii'
    })
    const newCode = res?.ticketNumber || ticketsStore.computeNextStationTicketNumber(th.qp)
    th.work_order_number = newCode
    th.verification_status = 'APPROVED'
    th.lifecycle = [
      ...(th.lifecycle || []),
      {
        stage: 'APPROVED',
        phase: 'ORDER',
        title: `Utworzono Zlecenie Serwisowe #${newCode}`,
        desc: `Zaakceptował(a): ${mySignature.value.name}`,
        at: new Date().toISOString()
      }
    ]
    await hotlineStore.addPostOptimistic({
      threadId: th.id,
      message: `Zaakceptowano zgłoszenie do realizacji serwisowej — utworzono zlecenie #${newCode}.`
    })
    showToast(`Utworzono zlecenie serwisowe #${newCode}!`)
  } catch (err) {
    showToast(err?.message || 'Błąd tworzenia zlecenia.')
  } finally {
    isMutatingAction.value = false
  }
}

const canCloseDeptThread = (th) => {
  if (!th || hotlineStore.isThreadClosed(th) || th.work_order_number) return false
  if (authStore.isDev || canDispatch.value) return true
  return String(th.target_department).toUpperCase() === (authStore.userDepartment || '')
}

const openResolveModal = (th) => {
  resolveModal.value = { show: true, thread: th, note: '' }
}

const submitResolveModal = async () => {
  if (!resolveModal.value.thread || !resolveModal.value.note.trim() || isMutatingAction.value) return
  isMutatingAction.value = true
  try {
    await hotlineStore.resolveDepartmentThread({
      threadId: resolveModal.value.thread.id,
      note: resolveModal.value.note.trim()
    })
    resolveModal.value.show = false
    showToast('Zamknięto wątek jako obsłużony!')
  } catch (err) {
    showToast(err?.message || 'Błąd zamykania wątku.')
  } finally {
    isMutatingAction.value = false
  }
}

const openNewThreadModal = () => {
  showCreateModal.value = true
}

const handleCreatedNewHotlineTicket = (payload) => {
  const zglCode = ticketsStore.computeNextSubmissionNumber()
  payload.ticket_number = zglCode
  payload.ekoen_code = zglCode
  ticketsStore.saveTicketToBase(payload)
  showCreateModal.value = false

  const sig = mySignature.value
  const nowIso = new Date().toISOString()
  const optimisticThread = {
    id: payload.id || `tmp_${Date.now()}`,
    zgl_number: zglCode,
    ticket_number: zglCode,
    work_order_number: '',
    merged_into_code: '',
    qp: payload.qp_id || '',
    city: payload.city || '',
    street: payload.street || '',
    manufacturer: payload.manufacturer || '',
    client: payload.client || 'EKOEN',
    contact_person: payload.contact_person || '',
    contact_phone: payload.contact_phone || '',
    contact_email: payload.contact_email || '',
    evse: payload.evse || 'ALL',
    access_notes: payload.access_notes || '',
    category: payload.category || 'AWARIA',
    title: payload.title || 'Nowe zgłoszenie',
    description: payload.description || '',
    source_department: payload.source_department || sig.deptKey,
    target_department: payload.target_department || 'INFOLINIA',
    verification_status: payload.verification_status || 'HOTLINE_TRIAGE',
    status: payload.status || 'WERYFIKACJA_INFOLINIA',
    ticket_status: payload.ticket_status || 'Weryfikacja Koordynatora',
    submitted_by: sig.email,
    created_at: nowIso,
    last_activity_at: nowIso,
    history: [],
    lifecycle: [
      { stage: 'SUBMITTED', phase: 'ZGL', title: `Utworzono zgłoszenie #${zglCode}`, desc: `Zgłosił(a): ${sig.name}`, at: nowIso }
    ],
    posts: []
  }

  hotlineStore.threads.unshift(optimisticThread)
  openThread(optimisticThread)
  showToast(`Utworzono wątek zgłoszenia #${zglCode}!`)
  setTimeout(() => hotlineStore.fetchForumData(true), 2200)
}

const buildEosUrl = (qp) => {
  if (!qp || !/^QP-\d+/i.test(qp)) return ''
  return `https://sm-eos.ocpps.ekoenergetyka.com.pl/management/chargepoint?chargePointId=${encodeURIComponent(qp)}`
}

const getInitials = (nameStr) => {
  const parts = String(nameStr || 'U').trim().split(/\s+/)
  return parts.length >= 2 ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase() : String(nameStr || 'U').slice(0, 2).toUpperCase()
}

const getLastPostPreview = (th) => {
  const last = th.posts?.length ? th.posts[th.posts.length - 1] : null
  return last?.message ? last.message.replace(/\s+/g, ' ').slice(0, 75) : ''
}

const getLastActorLabel = (th) => {
  const last = th.posts?.length ? th.posts[th.posts.length - 1] : null
  if (last) return last.author_role ? `${last.author_name} • ${last.author_role}` : last.author_name
  return th.submitted_by ? `Zgłosił: ${formatAccountName(th.submitted_by)}` : 'Zgłoszenie początkowe'
}

const formatShortStamp = (raw) => {
  if (!raw) return '-'
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16)
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

const formatFullStamp = (raw) => {
  if (!raw) return '-'
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw).slice(0, 16).replace('T', ' ')
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

const handleKeydown = (e) => {
  if (e.key === 'Escape' && isDispatchDropdownOpen.value) {
    isDispatchDropdownOpen.value = false
  }
}

const handleHotlineMobileBack = (e) => {
  if (e.defaultPrevented) return
  if (isDispatchDropdownOpen.value) { e.preventDefault(); isDispatchDropdownOpen.value = false; return }
  if (lightboxSrc.value) { e.preventDefault(); lightboxSrc.value = ''; return }
  if (mergeModal.value.show) { e.preventDefault(); mergeModal.value.show = false; return }
  if (resolveModal.value.show) { e.preventDefault(); resolveModal.value.show = false; return }
  if (showCreateModal.value) { e.preventDefault(); showCreateModal.value = false; return }
  if (hotlineStore.activeThreadId) {
    e.preventDefault()
    if (hotlineStore.returnContext) returnToOriginModule()
    else closeActiveThread()
  }
}

let pollTimer = null

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleHotlineMobileBack)
  if (!techniciansStore.technicians?.length) techniciansStore.fetchTechniciansData?.(true)
  if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData?.(true)
  hotlineStore.fetchForumData(hotlineStore.threads.length > 0)

  if (!hotlineStore.activeThreadId) {
    if (canDispatch.value) hotlineStore.activeFilterTab = 'TRIAGE'
    else if (authStore.userDepartment !== 'INFOLINIA' && authStore.userDepartment !== 'SYSTEM') {
      hotlineStore.activeFilterTab = hotlineStore.deptBadgeCount > 0 ? 'MY_DEPT' : 'ALL'
    }
  }

  pollTimer = setInterval(() => {
    if (!isDispatchDropdownOpen.value && !mergeModal.value.show && !showCreateModal.value) {
      hotlineStore.fetchForumData(true)
    }
  }, 45000)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleHotlineMobileBack)
  if (pollTimer) clearInterval(pollTimer)
})
</script>

<style scoped>
.hotline-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.hotline-scrollbar::-webkit-scrollbar-track { background: transparent; }
.hotline-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.hotline-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>