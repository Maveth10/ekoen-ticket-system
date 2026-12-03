<template>
  <Teleport to="body">
    <div
      v-if="show && (authStore.isDev || String(authStore.user?.role || '').toUpperCase() === 'DEV')"
      :style="accentCssVars"
      @mousedown.self="emit('close')"
      class="fixed inset-0 z-[2147483200] bg-slate-950/75 backdrop-blur-sm flex items-start justify-center p-2 sm:p-5 md:pt-8 font-sans animate-fadeIn"
    >
      <div
        class="w-full max-w-[1380px] rounded-3xl border shadow-2xl overflow-hidden flex flex-col transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
        style="height: min(88vh, 880px);"
      >
        <!-- ================================================================ -->
        <!-- GÓRNY PASEK WYSZUKIWANIA OMNI-SEARCH + FILTRY KATEGORII          -->
        <!-- ================================================================ -->
        <div
          class="px-4 sm:px-6 pt-4 pb-3 border-b shrink-0 space-y-3"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50/90 border-slate-200/80'"
        >
          <div class="flex items-center gap-3">
            <div
              class="h-10 px-3 rounded-xl flex items-center gap-2 shrink-0 border font-mono text-[11px] font-black uppercase tracking-wider"
              :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}45`, color: activeAccentHex }"
            >
              <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              <span>DEV 360°</span>
            </div>

            <div class="relative flex-1 min-w-0">
              <input
                ref="searchInputRef"
                v-model="searchQuery"
                @keydown="onSearchInputKeydown"
                type="text"
                placeholder="Szukaj stacji QP, klienta, #zlecenia, oferty OES, SKU części, technika lub treści prywatnej notatki..."
                class="w-full h-11 pl-4 pr-20 rounded-2xl border text-sm font-bold focus:outline-none focus:border-[var(--acc)] transition-colors"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder:text-slate-400'"
              />
              <button
                v-if="searchQuery"
                type="button"
                @click="searchQuery = ''; focusSearchInput()"
                class="absolute right-3 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-lg text-[10px] font-black uppercase text-slate-400 hover:text-rose-500 cursor-pointer"
              >
                Wyczyść
              </button>
            </div>

            <button
              type="button"
              @click="emit('close')"
              class="h-10 px-3 rounded-xl border text-[11px] font-mono font-black text-slate-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
              :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200'"
              title="Zamknij (Esc / Ctrl+Space)"
            >
              ESC
            </button>
          </div>

          <!-- Pigułki szybkiego zawężania typów obiektów -->
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              <button
                v-for="cat in categoryTabs"
                :key="cat.id"
                type="button"
                @click="activeCategory = cat.id"
                class="px-3 py-1 rounded-xl text-[10.5px] font-black uppercase tracking-wider border transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5"
                :class="activeCategory === cat.id
                  ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
                  : (isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900')"
              >
                <span>{{ cat.label }}</span>
                <span
                  v-if="cat.count !== null"
                  class="px-1.5 py-0.1 rounded-md font-mono text-[9.5px]"
                  :class="activeCategory === cat.id ? 'bg-black/20 text-white' : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-500')"
                >
                  {{ cat.count }}
                </span>
              </button>
            </div>

            <div class="hidden xl:flex items-center gap-3 text-[10px] font-bold text-slate-400">
              <span><strong class="font-mono">↑↓</strong> wybór obiektu</span>
              <span><strong class="font-mono">Ctrl+Space</strong> zamknij</span>
              <span v-if="copiedToast" class="text-[var(--acc)] font-black">{{ copiedToast }}</span>
            </div>
          </div>
        </div>

        <!-- ================================================================ -->
        <!-- DWUKOLUMNOWE WNĘTRZE: LISTA WYNIKÓW (LEWO) + RENTGEN 360° (PRAWO)-->
        <!-- ================================================================ -->
        <div class="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0 overflow-hidden">

          <!-- LEWA KOLUMNA: WYNIKI WYSZUKIWANIA I PRZYPIĘTE OBIEKTY Z NOTATKAMI -->
          <div
            class="lg:col-span-4 border-b lg:border-b-0 lg:border-r flex flex-col min-h-0 max-h-[34vh] lg:max-h-none"
            :class="isDark ? 'border-slate-800 bg-[#0b1120]' : 'border-slate-200/80 bg-slate-50/50'"
          >
            <div
              class="px-4 py-2 border-b text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center justify-between shrink-0"
              :class="isDark ? 'border-slate-800/80 bg-slate-900/40' : 'border-slate-200/60 bg-slate-100/70'"
            >
              <span>{{ searchQuery.trim() ? `Wyniki (${filteredEntities.length})` : 'Brudnopis DEV, Notatki i Aktywne' }}</span>
              <span class="font-mono text-[9.5px]">🔒 Tylko DEV</span>
            </div>

            <div ref="resultsListRef" class="flex-1 overflow-y-auto spotlight-scroll divide-y" :class="isDark ? 'divide-slate-800/80' : 'divide-slate-200/70'">
              <div v-if="filteredEntities.length === 0" class="p-8 text-center space-y-2">
                <div class="text-xs font-black text-slate-400">Brak dopasowanych obiektów w bazie</div>
                <button
                  v-if="searchQuery.trim()"
                  type="button"
                  @click="createAdHocEntityFromQuery"
                  class="px-3.5 py-2 rounded-xl bg-[var(--acc)] text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer hover:brightness-95"
                >
                  + Utwórz prywatną notatkę DEV dla „{{ searchQuery.trim() }}”
                </button>
              </div>

              <button
                v-for="(item, idx) in filteredEntities"
                :key="item.key"
                type="button"
                :data-spot-idx="idx"
                @click="selectEntity(item, false)"
                class="w-full px-3.5 py-3 text-left transition-colors cursor-pointer flex items-start justify-between gap-2.5"
                :class="selectedEntity?.key === item.key
                  ? 'bg-[var(--acc-soft)] border-l-4 border-l-[var(--acc)]'
                  : (isDark ? 'hover:bg-slate-900/90' : 'hover:bg-white')"
              >
                <div class="min-w-0 flex-1">
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <span
                      class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase tracking-wider border shrink-0"
                      :class="getTypeBadgeClass(item.type)"
                    >
                      {{ item.badge }}
                    </span>
                    <span
                      class="text-xs font-black truncate"
                      :class="[
                        item.isMono ? 'font-mono' : '',
                        selectedEntity?.key === item.key ? 'text-[var(--acc)]' : (isDark ? 'text-slate-100' : 'text-slate-800')
                      ]"
                    >
                      {{ item.title }}
                    </span>
                  </div>
                  <div class="text-[11px] font-semibold text-slate-400 truncate mt-0.5">
                    {{ item.subtitle || '-' }}
                  </div>
                </div>

                <div class="flex flex-col items-end gap-1 shrink-0">
                  <span
                    v-if="getNotesCount(item.key) > 0"
                    class="px-1.5 py-0.5 rounded-md text-[9.5px] font-mono font-black bg-amber-500/15 text-amber-500 border border-amber-500/35"
                    title="Liczba prywatnych notatek DEV"
                  >
                    📝 {{ getNotesCount(item.key) }}
                  </span>
                  <span
                    v-if="item.alertTag"
                    class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-rose-500/15 text-rose-500 border border-rose-500/30"
                  >
                    {{ item.alertTag }}
                  </span>
                </div>
              </button>
            </div>
          </div>

          <!-- PRAWA KOLUMNA: KOMPLET INFORMACJI 360° + PRYWATNE NOTATKI DEV -->
          <div class="lg:col-span-8 overflow-y-auto spotlight-scroll p-4 sm:p-6 space-y-5 min-h-0" :class="isDark ? 'bg-[#0b1120]' : 'bg-white'">
            <template v-if="selectedEntity">

              <!-- Pasek powrotu po zagłębieniu (pivot) wewnątrz Spotlight -->
              <div v-if="historyStack.length > 0" class="flex items-center gap-2">
                <button
                  type="button"
                  @click="goBackInSpotlight"
                  class="px-3 py-1 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
                  :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
                >
                  <span>← Wróć do: {{ historyStack[historyStack.length - 1].title }}</span>
                </button>
              </div>

              <!-- NAGŁÓWEK WYBRANEGO OBIEKTU + SZYBKIE PRZEJŚCIA 1-KLIK -->
              <div
                class="p-4 sm:p-5 rounded-2xl border space-y-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/90 border-slate-200/90'"
              >
                <div class="flex items-start justify-between gap-3 flex-wrap">
                  <div class="min-w-0 space-y-1">
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase tracking-wider border" :class="getTypeBadgeClass(selectedEntity.type)">
                        {{ selectedEntity.badge }}
                      </span>
                      <h2
                        @click="copyText(selectedEntity.copyVal || selectedEntity.title)"
                        class="text-lg sm:text-xl font-black tracking-tight cursor-pointer hover:text-[var(--acc)] transition-colors"
                        :class="selectedEntity.isMono ? 'font-mono' : ''"
                        title="Kliknij, aby skopiować identyfikator"
                      >
                        {{ selectedEntity.title }}
                      </h2>
                      <span
                        v-if="selectedEntity.statusLabel"
                        class="px-2 py-0.5 rounded-lg text-[10px] font-black uppercase border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)]"
                      >
                        {{ selectedEntity.statusLabel }}
                      </span>
                    </div>
                    <p class="text-xs font-semibold text-slate-400">
                      {{ selectedEntity.subtitle }}
                    </p>
                  </div>

                  <!-- Przyciski natychmiastowego skoku do modułów -->
                  <div class="flex items-center gap-1.5 flex-wrap">
                    <button
                      v-for="act in activeDossier.actions"
                      :key="act.label"
                      type="button"
                      @click="act.run()"
                      class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer"
                      :class="act.primary
                        ? 'bg-[var(--acc)] text-white border-[var(--acc)] hover:brightness-95 shadow-xs'
                        : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200 hover:border-[var(--acc)] hover:text-[var(--acc)]' : 'bg-white border-slate-200 text-slate-700 hover:border-[var(--acc)] hover:text-[var(--acc)]')"
                    >
                      <span>{{ act.label }}</span>
                    </button>
                  </div>
                </div>

                <!-- Kafelki podsumowania 360° (dla obiektów operacyjnych) -->
                <div v-if="activeDossier.kpis.length > 0" class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                  <div
                    v-for="kpi in activeDossier.kpis"
                    :key="kpi.label"
                    class="p-3 rounded-xl border"
                    :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200/80'"
                  >
                    <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400 truncate">{{ kpi.label }}</div>
                    <div class="text-sm font-mono font-black mt-0.5 truncate" :class="kpi.alert ? 'text-rose-500' : 'text-[var(--acc)]'">
                      {{ kpi.value }}
                    </div>
                    <div v-if="kpi.sub" class="text-[10px] font-semibold text-slate-400 truncate mt-0.5">{{ kpi.sub }}</div>
                  </div>
                </div>
              </div>

              <!-- ========================================================== -->
              <!-- SEKCJA PRYWATNYCH NOTATEK DEV (WIDOCZNA TYLKO W TRYBIE DEV) -->
              <!-- ========================================================== -->
              <div
                class="p-4 sm:p-5 rounded-2xl border space-y-3.5"
                :class="isDark ? 'bg-slate-900/90 border-amber-500/30' : 'bg-amber-50/35 border-amber-200/90'"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div class="flex items-center gap-2">
                    <span class="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-500 border border-amber-500/35 text-[9.5px] font-mono font-black uppercase">
                      🔒 Prywatne Notatki DEV
                    </span>
                    <span class="text-xs font-extrabold" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      {{ selectedEntity.type === 'GLOBAL' ? 'Wszystkie notatki i brudnopis systemowy' : `Przypięte do: ${selectedEntity.title}` }}
                    </span>
                  </div>
                  <span class="text-[10px] font-semibold text-slate-400">
                    Niewidoczne dla Adminów, Techników ani Klientów
                  </span>
                </div>

                <!-- Kompozytor nowej / edytowanej notatki DEV -->
                <div
                  class="p-3 rounded-2xl border space-y-2.5"
                  :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200'"
                >
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <div class="flex items-center gap-1 flex-wrap">
                      <button
                        v-for="tg in NOTE_TAGS"
                        :key="tg.id"
                        type="button"
                        @click="noteForm.tag = tg.id"
                        class="px-2.5 py-1 rounded-lg text-[9.5px] font-black uppercase tracking-wider border transition-all cursor-pointer"
                        :class="noteForm.tag === tg.id
                          ? tg.activeClass
                          : (isDark ? 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200' : 'border-slate-200 bg-slate-50 text-slate-500 hover:text-slate-800')"
                      >
                        {{ tg.label }}
                      </button>
                    </div>

                    <label class="flex items-center gap-1.5 text-[10.5px] font-extrabold cursor-pointer select-none text-slate-400 hover:text-[var(--acc)]">
                      <input type="checkbox" v-model="noteForm.is_pinned" class="rounded accent-[var(--acc)]" />
                      <span>📌 Przypnij na górze</span>
                    </label>
                  </div>

                  <textarea
                    v-model="noteForm.content"
                    @keydown.ctrl.enter.prevent="submitDevNote"
                    @keydown.meta.enter.prevent="submitDevNote"
                    rows="2"
                    :placeholder="`Dodaj prywatną notatkę DEV dla ${selectedEntity.title}... (Ctrl+Enter zapisuje)`"
                    class="w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)] resize-y"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800'"
                  ></textarea>

                  <div class="flex items-center justify-between gap-2">
                    <span class="text-[10px] font-semibold text-slate-400">
                      {{ noteForm.id ? 'Tryb edycji istniejącej notatki' : 'Zapis 0 ms w sys_dev_notes' }}
                    </span>
                    <div class="flex items-center gap-2">
                      <button
                        v-if="noteForm.id"
                        type="button"
                        @click="resetNoteForm"
                        class="px-3 py-1.5 rounded-xl border text-[10.5px] font-bold cursor-pointer"
                        :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'"
                      >
                        Anuluj edycję
                      </button>
                      <button
                        type="button"
                        :disabled="!noteForm.content.trim()"
                        @click="submitDevNote"
                        class="px-4 py-1.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer disabled:opacity-45 transition-all"
                      >
                        {{ noteForm.id ? 'Zapisz zmiany' : '+ Dodaj notatkę DEV' }}
                      </button>
                    </div>
                  </div>
                </div>

                <!-- Lista zapisanych notatek dla wybranego kontekstu -->
                <div v-if="displayedNotes.length > 0" class="space-y-2">
                  <div
                    v-for="nt in displayedNotes"
                    :key="nt.id"
                    class="p-3 rounded-xl border transition-colors"
                    :class="isDark ? 'bg-[#0b1120]/90 border-slate-800' : 'bg-white border-slate-200'"
                  >
                    <div class="flex items-center justify-between gap-2 flex-wrap mb-1.5">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span v-if="nt.is_pinned" class="text-xs" title="Przypięta notatka">📌</span>
                        <span class="px-2 py-0.2 rounded text-[9px] font-black uppercase border" :class="getNoteTagBadgeClass(nt.tag)">
                          {{ nt.tag }}
                        </span>
                        <button
                          v-if="selectedEntity.type === 'GLOBAL' && nt.entity_key !== 'GLOBAL'"
                          type="button"
                          @click="jumpToEntityByKey(nt.entity_key, nt.entity_type, nt.entity_label)"
                          class="px-2 py-0.2 rounded-md bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] font-mono text-[10px] font-black hover:brightness-95 cursor-pointer"
                        >
                          {{ nt.entity_label }} →
                        </button>
                        <span class="text-[10px] font-mono text-slate-400">
                          {{ nt.updated_at?.slice(0, 16) }} • {{ nt.author }}
                        </span>
                      </div>

                      <div class="flex items-center gap-1">
                        <button
                          type="button"
                          @click="devNotesStore.togglePinNote(nt)"
                          class="px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-[var(--acc)] cursor-pointer"
                          title="Przypnij / odepnij"
                        >
                          {{ nt.is_pinned ? 'Odepnij' : 'Przypnij' }}
                        </button>
                        <button
                          type="button"
                          @click="startEditNote(nt)"
                          class="px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-sky-400 cursor-pointer"
                        >
                          Edytuj
                        </button>
                        <button
                          type="button"
                          @click="devNotesStore.deleteNote(nt.id)"
                          class="px-2 py-0.5 rounded-lg text-[10px] font-bold text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          Usuń
                        </button>
                      </div>
                    </div>

                    <div class="text-xs font-medium whitespace-pre-wrap leading-relaxed" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                      {{ nt.content }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- ========================================================== -->
              <!-- SZCZEGÓŁOWE SEKCJE PRZEKROJU 360° POWIĄZANYCH DANYCH       -->
              <!-- ========================================================== -->

              <!-- Atrybuty / metadane wybranego obiektu -->
              <div
                v-if="activeDossier.fields.length > 0"
                class="rounded-2xl border p-4 space-y-3"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-slate-50/70 border-slate-200'"
              >
                <div class="text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]">
                  Dane podstawowe i techniczne
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                  <div
                    v-for="fld in activeDossier.fields"
                    :key="fld.label"
                    class="p-2.5 rounded-xl border text-xs"
                    :class="[
                      fld.wide ? 'sm:col-span-2 xl:col-span-3' : '',
                      isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-white border-slate-200/80'
                    ]"
                  >
                    <div class="text-[9.5px] font-black uppercase tracking-wider text-slate-400">{{ fld.label }}</div>
                    <button
                      v-if="fld.pivotKey"
                      type="button"
                      @click="jumpToEntityByKey(fld.pivotKey)"
                      class="mt-0.5 font-extrabold text-[var(--acc)] hover:underline cursor-pointer text-left"
                    >
                      {{ fld.value || '-' }} →
                    </button>
                    <div
                      v-else
                      class="mt-0.5 font-bold whitespace-pre-wrap break-words"
                      :class="fld.mono ? 'font-mono' : ''"
                    >
                      {{ fld.value || '-' }}
                    </div>
                  </div>
                </div>
              </div>

              <!-- Stacje ładowania (np. dla Klienta lub Technika) -->
              <div
                v-if="activeDossier.stations.length > 0"
                class="rounded-2xl border overflow-hidden"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
              >
                <div class="px-4 py-2.5 border-b text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)] flex justify-between" :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'">
                  <span>Powiązane stacje ładowania ({{ activeDossier.stations.length }})</span>
                </div>
                <div class="divide-y max-h-56 overflow-y-auto spotlight-scroll" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                  <div
                    v-for="st in activeDossier.stations.slice(0, 40)"
                    :key="st.qp"
                    class="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[var(--acc-soft)] transition-colors"
                  >
                    <div class="min-w-0">
                      <button type="button" @click="jumpToEntityByKey(`STATION:${st.qp}`)" class="font-mono font-black text-[var(--acc)] hover:underline cursor-pointer">
                        {{ st.qp }}
                      </button>
                      <span class="ml-2 font-bold">{{ st.model }}</span>
                      <span class="ml-2 text-slate-400">{{ st.location }}</span>
                    </div>
                    <span
                      class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase shrink-0"
                      :class="st.hasFault ? 'bg-rose-500/15 text-rose-500' : 'bg-emerald-500/15 text-emerald-500'"
                    >
                      {{ st.hasFault ? `Awaria #${st.activeTicket}` : 'Sprawna' }}
                    </span>
                  </div>
                </div>
              </div>

              <!-- Zgłoszenia serwisowe Axon + EKOEN -->
              <div
                v-if="activeDossier.tickets.length > 0"
                class="rounded-2xl border overflow-hidden"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
              >
                <div class="px-4 py-2.5 border-b text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)] flex justify-between" :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'">
                  <span>Zgłoszenia serwisowe Axon & EKOEN ({{ activeDossier.tickets.length }})</span>
                </div>
                <div class="divide-y max-h-64 overflow-y-auto spotlight-scroll" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                  <div
                    v-for="tk in activeDossier.tickets.slice(0, 35)"
                    :key="tk.code + tk.module"
                    class="px-4 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[var(--acc-soft)] transition-colors"
                  >
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center gap-2 flex-wrap">
                        <button type="button" @click="jumpToEntityByKey(`TICKET:${tk.code.toUpperCase()}`)" class="font-mono font-black text-[var(--acc)] hover:underline cursor-pointer">
                          #{{ tk.code }}
                        </button>
                        <span class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase border" :class="tk.module === 'ekoen' ? 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' : 'bg-sky-500/15 text-sky-400 border-sky-500/30'">
                          {{ tk.module === 'ekoen' ? 'EKOEN' : 'AXON' }}
                        </span>
                        <span v-if="tk.qp" class="font-mono font-bold text-slate-400">{{ tk.qp }}</span>
                        <span class="text-[10.5px] font-semibold text-slate-400">{{ tk.date }} • {{ tk.tech || 'Nieprzypisany' }}</span>
                      </div>
                      <div class="text-[11px] font-medium truncate mt-0.5 opacity-85">
                        {{ tk.title || tk.description || '-' }}
                      </div>
                    </div>

                    <div class="flex items-center gap-1.5 shrink-0">
                      <span class="px-2 py-0.5 rounded text-[9.5px] font-black uppercase border" :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-700'">
                        {{ tk.workStatus || tk.status }}
                      </span>
                      <a
                        v-if="tk.reportUrl"
                        :href="tk.reportUrl"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 text-[9.5px] font-black uppercase hover:brightness-95"
                        title="Otwórz Raport PDF"
                      >
                        PDF ↗
                      </a>
                      <button
                        type="button"
                        @click="jumpToTicketInApp(tk)"
                        class="px-2 py-0.5 rounded bg-[var(--acc)] text-white text-[9.5px] font-black uppercase cursor-pointer hover:brightness-95"
                        title="Otwórz w Centrum Zgłoszeń"
                      >
                        ↗
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Wizyty w Harmonogramie -->
              <div
                v-if="activeDossier.events.length > 0"
                class="rounded-2xl border overflow-hidden"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
              >
                <div class="px-4 py-2.5 border-b text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]" :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'">
                  Wizyty w Harmonogramie ({{ activeDossier.events.length }})
                </div>
                <div class="divide-y max-h-48 overflow-y-auto spotlight-scroll" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                  <div
                    v-for="ev in activeDossier.events.slice(0, 25)"
                    :key="ev.id"
                    class="px-4 py-2 flex items-center justify-between gap-3 text-xs"
                  >
                    <div class="min-w-0">
                      <span class="font-mono font-black text-[var(--acc)]">{{ ev.dateStr }}</span>
                      <span class="ml-2 font-bold">{{ ev.tech }}</span>
                      <span class="ml-2 text-slate-400">{{ ev.title }}</span>
                    </div>
                    <span v-if="ev.ticketId" class="font-mono text-[10.5px] font-bold text-slate-400 shrink-0">#{{ ev.ticketId }}</span>
                  </div>
                </div>
              </div>

              <!-- Oferty Handlowe CPQ oraz Rozliczenia Bilingowe -->
              <div
                v-if="activeDossier.offers.length > 0 || activeDossier.billings.length > 0"
                class="grid grid-cols-1 xl:grid-cols-2 gap-4"
              >
                <div
                  v-if="activeDossier.offers.length > 0"
                  class="rounded-2xl border overflow-hidden"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                >
                  <div class="px-4 py-2.5 border-b text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]" :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'">
                    Oferty Handlowe CPQ ({{ activeDossier.offers.length }})
                  </div>
                  <div class="divide-y max-h-52 overflow-y-auto spotlight-scroll" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                    <div v-for="off in activeDossier.offers.slice(0, 20)" :key="off.id" class="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <button type="button" @click="jumpToOfferInApp(off.id)" class="font-mono font-black text-[var(--acc)] hover:underline cursor-pointer">
                          {{ off.offer_number && off.offer_number !== '-' ? off.offer_number : 'SZKIC ROBOCZY' }} ↗
                        </button>
                        <div class="text-[10.5px] text-slate-400 truncate">{{ off.project_name || off.station_qp }}</div>
                      </div>
                      <div class="text-right shrink-0">
                        <div class="font-mono font-black">{{ Number(off.total_netto || 0).toFixed(2) }} PLN</div>
                        <div class="text-[9.5px] font-black uppercase text-slate-400">{{ off.status_offer }}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  v-if="activeDossier.billings.length > 0"
                  class="rounded-2xl border overflow-hidden"
                  :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
                >
                  <div class="px-4 py-2.5 border-b text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]" :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'">
                    Rozliczenia w sys_billings ({{ activeDossier.billings.length }})
                  </div>
                  <div class="divide-y max-h-52 overflow-y-auto spotlight-scroll" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                    <div v-for="bl in activeDossier.billings.slice(0, 20)" :key="bl.id" class="px-4 py-2.5 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <div class="font-mono font-black">#{{ bl.ticket_id || bl.id }} <span class="text-slate-400 font-normal">• {{ bl.closed_date || '-' }}</span></div>
                        <div class="text-[10.5px] text-slate-400 truncate">{{ bl.items_str || bl.technician || '-' }}</div>
                      </div>
                      <div class="text-right shrink-0">
                        <div class="font-mono font-black text-[var(--acc)]">
                          {{ bl.settlement_mode === 'EKOEN' ? `${Number(bl.total_pln || 0).toFixed(2)} PLN` : `${Number(bl.total_eur || 0).toFixed(2)} €` }}
                        </div>
                        <div class="text-[9.5px] font-black uppercase text-slate-400">{{ bl.ticket_status || bl.status }}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Operacje magazynowe / części -->
              <div
                v-if="activeDossier.logs.length > 0"
                class="rounded-2xl border overflow-hidden"
                :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
              >
                <div class="px-4 py-2.5 border-b text-[10.5px] font-black uppercase tracking-widest text-[var(--acc)]" :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'">
                  Historia części i operacji magazynowych ({{ activeDossier.logs.length }})
                </div>
                <div class="divide-y max-h-48 overflow-y-auto spotlight-scroll" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
                  <div v-for="(lg, lIdx) in activeDossier.logs.slice(0, 25)" :key="lg.id || lIdx" class="px-4 py-2 flex items-center justify-between gap-2 text-xs">
                    <div class="min-w-0">
                      <span class="font-mono font-black text-[var(--acc)]">{{ lg.part_sku }}</span>
                      <span class="ml-2 font-bold">×{{ lg.quantity }}</span>
                      <span class="ml-2 text-slate-400 truncate">{{ lg.notes }}</span>
                    </div>
                    <span class="font-mono text-[10px] text-slate-400 shrink-0">{{ String(lg.date || '').slice(0, 10) }}</span>
                  </div>
                </div>
              </div>

            </template>
          </div>

        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useDevNotesStore } from '../stores/useDevNotesStore'
import { useTicketsStore } from '../stores/useTicketsStore'
import { useOffersStore } from '../stores/useOffersStore'
import { useBillingsStore } from '../stores/useBillingsStore'
import { useScheduleStore } from '../stores/useScheduleStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useMapStore } from '../stores/useMapStore'
import { useStorageStore } from '../stores/useStorageStore'
import { useTechniciansStore } from '../stores/useTechniciansStore'
import { useAnalyticsStore } from '../stores/useAnalyticsStore'
import { useModalIntelligence, normalizeShortQp } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'

const NOTE_TAGS = [
  { id: 'TODO', label: 'TODO', activeClass: 'bg-sky-500 text-white border-sky-500' },
  { id: 'PILNE', label: 'PILNE', activeClass: 'bg-rose-600 text-white border-rose-600' },
  { id: 'BUG', label: 'BUG / DANE', activeClass: 'bg-amber-500 text-white border-amber-500' },
  { id: 'USTALENIA', label: 'USTALENIA', activeClass: 'bg-violet-600 text-white border-violet-600' },
  { id: 'INFO', label: 'INFO', activeClass: 'bg-emerald-600 text-white border-emerald-600' }
]

const props = defineProps({
  show: { type: Boolean, default: false }
})

const emit = defineEmits(['close', 'navigate'])

const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const devNotesStore = useDevNotesStore()
const ticketsStore = useTicketsStore()
const offersStore = useOffersStore()
const billingsStore = useBillingsStore()
const scheduleStore = useScheduleStore()
const stationsStore = useStationsStore()
const mapStore = useMapStore()
const storageStore = useStorageStore()
const techniciansStore = useTechniciansStore()
const analyticsStore = useAnalyticsStore()

const { isDark, activeAccentHex, accentCssVars } = useModalIntelligence()

const searchInputRef = ref(null)
const resultsListRef = ref(null)
const searchQuery = ref('')
const activeCategory = ref('ALL')
const selectedEntity = ref(null)
const historyStack = ref([])
const copiedToast = ref('')

const noteForm = ref({
  id: '',
  tag: 'TODO',
  content: '',
  is_pinned: false
})

const focusSearchInput = () => {
  nextTick(() => searchInputRef.value?.focus({ preventScroll: true }))
}

const copyText = (val) => {
  const clean = String(val || '').trim()
  if (!clean) return
  navigator.clipboard?.writeText(clean).then(() => {
    copiedToast.value = `Skopiowano: ${clean}`
    setTimeout(() => { copiedToast.value = '' }, 2000)
  })
}

const resetNoteForm = () => {
  noteForm.value = { id: '', tag: 'TODO', content: '', is_pinned: false }
}

const startEditNote = (nt) => {
  noteForm.value = {
    id: nt.id,
    tag: nt.tag || 'INFO',
    content: nt.content || '',
    is_pinned: Boolean(nt.is_pinned)
  }
}

const getNotesCount = (key) => devNotesStore.getNotesForKey(key).length

// Cicha inicjalizacja buforów danych po otwarciu Spotlight
let storesBootstrapped = false
const ensureSpotlightDataReady = () => {
  if (!authStore.isDev) return
  devNotesStore.fetchDevNotes(true)
  if (storesBootstrapped) return
  storesBootstrapped = true

  if (!stationsStore.stations?.length && !mapStore.stations?.length) stationsStore.fetchStationsData?.(true)
  if (!ticketsStore.tickets?.length) ticketsStore.fetchTicketsData?.(true)
  if (!offersStore.offers?.length) offersStore.fetchOffersData?.(true)
  if (!billingsStore.billings?.length) billingsStore.fetchBillingsData?.(true)
  if (!scheduleStore.events?.length) scheduleStore.fetchScheduleData?.(true)
  if (!storageStore.parts?.length) storageStore.fetchStorageData?.(true)
  if (!techniciansStore.technicians?.length) techniciansStore.fetchTechniciansData?.(true)
  if (!analyticsStore.rawDatasets?.TICKETS?.length) analyticsStore.fetchAnalyticsData?.(true)
}

// =========================================================================
// ZUNIFIKOWANA PULA DANYCH ZE WSZYSTKICH MODUŁÓW + BUFORÓW IDB (0 ms)
// =========================================================================
const unifiedStations = computed(() => {
  const pool = stationsStore.stations?.length ? stationsStore.stations : (mapStore.stations || [])
  const byQp = new Map()
  pool.forEach((s) => {
    const qp = normalizeShortQp(s.public_id || s.id)
    if (!qp) return
    const loc = [s.city, [s.street, s.street_number].filter(Boolean).join(' ')].filter(Boolean).join(', ')
    byQp.set(qp, {
      qp,
      id: s.id || qp,
      client: String(s.client_name || s.client_id || '').trim(),
      model: String(s.model || '-').trim(),
      status: String(s.status || 'Działa').trim(),
      location: loc || String(s.region || '-'),
      city: String(s.city || '').trim(),
      tech: formatAccountName(s.technician_id || '') || String(s.technician_id || ''),
      inspectionDate: String(s.inspection_date || '').slice(0, 10),
      activeTicket: String(s.active_ticket_id || '').trim(),
      hasFault: Boolean(s.active_ticket_id),
      gpsLat: s.gps_lat,
      gpsLng: s.gps_lng,
      raw: s
    })
  })
  return Array.from(byQp.values())
})

const unifiedTickets = computed(() => {
  const byCode = new Map()
  const addTicket = (t, fallbackMod = 'axon') => {
    if (!t) return
    const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.code || t.id || '').replace(/^#/, '').trim()
    if (!code) return
    const isEko = fallbackMod === 'ekoen' || /^(EKO-|EE_|GT-|BEZ-QP-|(?:QP|ST)-\d+-\d{3})/i.test(code) || String(t.module || '').toLowerCase().includes('ekoen')
    const key = code.toUpperCase()
    const prev = byCode.get(key) || {}
    const qp = normalizeShortQp(t.qp_id || t.station_id || t.qp || prev.qp)
    byCode.set(key, {
      id: t.id || prev.id || code,
      code,
      module: isEko ? 'ekoen' : 'axon',
      qp: qp || '',
      client: String(t.client || t.contact_name || prev.client || '').trim(),
      city: String(t.city || prev.city || '').trim(),
      address: String(t.address || t.street || prev.address || '').trim(),
      title: String(t.title || t.subject || prev.title || '').trim(),
      description: String(t.description || prev.description || '').trim(),
      diagnosis: String(t.raw_diagnoza || prev.diagnosis || '').trim(),
      notes: String(t.notes || prev.notes || '').trim(),
      partsStr: String(t.parts_str || prev.partsStr || '').trim(),
      tech: formatAccountName(t.technician_id || t.tech || prev.tech || ''),
      status: String(t.status || t.status_sys || prev.status || '').trim(),
      workStatus: String(t.ticket_status || t.status_work || prev.workStatus || '').trim(),
      date: String(t.created_at || t.date || prev.date || '').slice(0, 10),
      reportUrl: String(t.report_url || prev.reportUrl || '').trim(),
      axonId: !isEko ? code : String(t.axon_ticket_id || prev.axonId || '').replace(/^#/, '').trim(),
      attentionNote: String(t.attention_note || prev.attentionNote || '').trim(),
      raw: t
    })
  }

  ;(analyticsStore.rawDatasets?.TICKETS || []).forEach(t => addTicket(t))
  try {
    const cAx = JSON.parse(localStorage.getItem('CACHE_TICKETS_axon') || 'null')
    ;(Array.isArray(cAx) ? cAx : cAx?.tickets || []).forEach(t => addTicket(t, 'axon'))
    const cEk = JSON.parse(localStorage.getItem('CACHE_TICKETS_ekoen') || 'null')
    ;(Array.isArray(cEk) ? cEk : cEk?.tickets || []).forEach(t => addTicket(t, 'ekoen'))
  } catch (_) {}
  ;(ticketsStore.moduleMemory?.axon || []).forEach(t => addTicket(t, 'axon'))
  ;(ticketsStore.moduleMemory?.ekoen || []).forEach(t => addTicket(t, 'ekoen'))
  ;(ticketsStore.tickets || []).forEach(t => addTicket(t, ticketsStore.activeModule))

  return Array.from(byCode.values())
})

const unifiedClients = computed(() => {
  const byLow = new Map()
  const ensure = (nameRaw, extra = {}) => {
    const clean = String(nameRaw || '').trim()
    if (!clean || clean === '-' || clean.toLowerCase() === 'brak danych') return
    const key = clean.toLowerCase()
    const prev = byLow.get(key) || { name: clean, contact: '', email: '', phone: '', sla: '', notes: '' }
    byLow.set(key, {
      ...prev,
      contact: extra.contact_person || prev.contact,
      email: extra.email || prev.email,
      phone: extra.phone || prev.phone,
      sla: extra.sla_hours || prev.sla,
      notes: extra.notes || prev.notes
    })
  }

  ;[...(stationsStore.clients || []), ...(offersStore.clients || []), ...(mapStore.clients || [])].forEach(c => ensure(c?.name, c))
  unifiedStations.value.forEach(s => ensure(s.client))
  ;(offersStore.offers || []).forEach(o => ensure(o?.client_name))
  return Array.from(byLow.values())
})

const unifiedTechs = computed(() => {
  const byLow = new Map()
  ;[...(techniciansStore.technicians || []), ...(scheduleStore.techList || []), ...(storageStore.techs || [])].forEach((t) => {
    if (!t?.name) return
    const nm = formatAccountName(t.name)
    if (!nm) return
    const k = nm.toLowerCase()
    byLow.set(k, { ...(byLow.get(k) || {}), ...t, name: nm })
  })
  return Array.from(byLow.values())
})

// Budowa głównego indeksu obiektów do wyszukiwarki
const allSearchableEntities = computed(() => {
  const items = []
  const seenKeys = new Set()

  const globalItem = {
    key: 'GLOBAL',
    type: 'GLOBAL',
    badge: 'BRUDNOPIS',
    title: 'Ogólny Brudnopis DEV',
    subtitle: `Wszystkie prywatne notatki systemowe (${devNotesStore.notes.length})`,
    statusLabel: 'Tylko DEV',
    isMono: false,
    haystack: 'global brudnopis dev notatki todo bug pilne ustalenia',
    raw: null
  }
  items.push(globalItem)
  seenKeys.add('GLOBAL')

  unifiedStations.value.forEach((st) => {
    const key = `STATION:${st.qp}`
    seenKeys.add(key)
    items.push({
      key,
      type: 'STATION',
      badge: 'STACJA QP',
      title: st.qp,
      copyVal: st.qp,
      subtitle: [st.client, st.location, st.model].filter(Boolean).join(' • '),
      statusLabel: st.status,
      alertTag: st.hasFault ? 'AWARIA' : '',
      isMono: true,
      haystack: `${st.qp} ${st.client} ${st.location} ${st.model} ${st.tech} ${st.activeTicket}`.toLowerCase(),
      raw: st
    })
  })

  unifiedClients.value.forEach((cl) => {
    const key = `CLIENT:${cl.name.toLowerCase()}`
    seenKeys.add(key)
    items.push({
      key,
      type: 'CLIENT',
      badge: 'KLIENT',
      title: cl.name,
      copyVal: cl.name,
      subtitle: [cl.contact, cl.email, cl.phone].filter(Boolean).join(' • ') || 'Kontrahent w bazie EKOEN',
      statusLabel: cl.sla ? `SLA ${cl.sla}h` : '',
      isMono: false,
      haystack: `${cl.name} ${cl.contact} ${cl.email} ${cl.phone} ${cl.notes}`.toLowerCase(),
      raw: cl
    })
  })

  unifiedTickets.value.forEach((tk) => {
    const key = `TICKET:${tk.code.toUpperCase()}`
    seenKeys.add(key)
    items.push({
      key,
      type: 'TICKET',
      badge: tk.module === 'ekoen' ? 'EKOEN' : 'AXON',
      title: `#${tk.code}`,
      copyVal: tk.code,
      subtitle: [tk.qp, tk.client, tk.title || tk.description].filter(Boolean).join(' • '),
      statusLabel: tk.workStatus || tk.status,
      alertTag: tk.attentionNote ? 'UWAGA' : '',
      isMono: true,
      haystack: `${tk.code} ${tk.qp} ${tk.client} ${tk.city} ${tk.tech} ${tk.title} ${tk.description} ${tk.diagnosis} ${tk.workStatus}`.toLowerCase(),
      raw: tk
    })
  })

  ;(offersStore.offers || []).forEach((off) => {
    const refCode = (off.offer_number && off.offer_number !== '-') ? off.offer_number : off.id
    const key = `OFFER:${String(refCode).toUpperCase()}`
    seenKeys.add(key)
    items.push({
      key,
      type: 'OFFER',
      badge: 'OFERTA CPQ',
      title: off.offer_number && off.offer_number !== '-' ? off.offer_number : `SZKIC (${off.station_qp || off.client_name || off.id})`,
      copyVal: off.offer_number && off.offer_number !== '-' ? off.offer_number : off.id,
      subtitle: `${off.client_name || '-'} • ${Number(off.total_netto || 0).toFixed(2)} PLN • ${off.project_name || off.station_qp || ''}`,
      statusLabel: off.status_offer,
      isMono: true,
      haystack: `${off.offer_number} ${off.client_name} ${off.station_qp} ${off.ticket_ids} ${off.project_name} ${off.description}`.toLowerCase(),
      raw: off
    })
  })

  ;(storageStore.parts || []).filter(p => !p.vehicle_plate).forEach((pt) => {
    const sku = String(pt.id_sku || pt.sku || pt.name || '').trim()
    if (!sku) return
    const key = `PART:${sku.toUpperCase()}`
    if (seenKeys.has(key)) return
    seenKeys.add(key)
    const zg = parseInt(pt.zg_stock, 10) || 0
    items.push({
      key,
      type: 'PART',
      badge: 'MAGAZYN SKU',
      title: sku,
      copyVal: sku,
      subtitle: `${pt.name || '-'} • ZG: ${zg} szt.`,
      statusLabel: pt.category || 'Część',
      alertTag: zg <= 2 ? 'NISKI STAN' : '',
      isMono: true,
      haystack: `${sku} ${pt.name} ${pt.category} ${pt.notes || ''}`.toLowerCase(),
      raw: pt
    })
  })

  unifiedTechs.value.forEach((tc) => {
    const key = `TECH:${tc.name.toLowerCase()}`
    seenKeys.add(key)
    items.push({
      key,
      type: 'TECH',
      badge: 'SERWISANT',
      title: tc.name,
      copyVal: tc.phone || tc.name,
      subtitle: [tc.phone, tc.car_plate ? `Auto: ${tc.car_plate}` : ''].filter(Boolean).join(' • ') || 'Zespół serwisowy',
      statusLabel: String(tc.is_active || 'TAK').toUpperCase() === 'NIE' ? 'Archiwalny' : 'Aktywny',
      isMono: false,
      haystack: `${tc.name} ${tc.phone || ''} ${tc.car_plate || ''}`.toLowerCase(),
      raw: tc
    })
  })

  // Dopisanie obiektów ad-hoc, które mają prywatne notatki DEV, a jeszcze nie doładowały się ze store'ów
  devNotesStore.notes.forEach((nt) => {
    if (!nt.entity_key || seenKeys.has(nt.entity_key)) return
    seenKeys.add(nt.entity_key)
    items.push({
      key: nt.entity_key,
      type: nt.entity_type || 'CUSTOM',
      badge: nt.entity_type || 'NOTATKA',
      title: nt.entity_label || nt.entity_key,
      copyVal: nt.entity_label,
      subtitle: `Wpis własny z notatką DEV (${nt.tag})`,
      statusLabel: 'Notatka DEV',
      isMono: false,
      haystack: `${nt.entity_key} ${nt.entity_label} ${nt.content}`.toLowerCase(),
      raw: null
    })
  })

  return items
})

const categoryTabs = computed(() => [
  { id: 'ALL', label: 'Wszystko', count: null },
  { id: 'NOTES', label: 'Z notatką DEV', count: devNotesStore.notes.length },
  { id: 'STATION', label: 'Stacje QP', count: unifiedStations.value.length || null },
  { id: 'CLIENT', label: 'Klienci', count: unifiedClients.value.length || null },
  { id: 'TICKET', label: 'Zgłoszenia', count: unifiedTickets.value.length || null },
  { id: 'OFFER', label: 'Oferty', count: offersStore.offers?.length || null },
  { id: 'PART', label: 'Magazyn SKU', count: null },
  { id: 'TECH', label: 'Technicy', count: unifiedTechs.value.length || null }
])

const filteredEntities = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  const tokens = q ? q.split(/\s+/).filter(Boolean) : []

  let pool = allSearchableEntities.value.filter((it) => {
    if (activeCategory.value === 'NOTES') {
      return it.key === 'GLOBAL' || getNotesCount(it.key) > 0
    }
    if (activeCategory.value !== 'ALL' && it.type !== activeCategory.value) return false
    if (tokens.length === 0) return true

    // Wyszukiwanie obejmuje również treść prywatnych notatek DEV przypiętych do tego obiektu!
    const notesText = devNotesStore.getNotesForKey(it.key).map(n => `${n.tag} ${n.content}`).join(' ').toLowerCase()
    const fullHay = notesText ? `${it.haystack} ${notesText}` : it.haystack
    return tokens.every(tok => fullHay.includes(tok))
  })

  if (tokens.length === 0) {
    // Bez wpisanej frazy: najpierw Brudnopis DEV, potem obiekty z przypiętymi notatkami DEV, potem awarie i najnowsze zgłoszenia
    pool = pool
      .filter((it, idx) => it.key === 'GLOBAL' || getNotesCount(it.key) > 0 || it.alertTag || idx < 60)
      .sort((a, b) => {
        if (a.key === 'GLOBAL') return -1
        if (b.key === 'GLOBAL') return 1
        const nA = getNotesCount(a.key)
        const nB = getNotesCount(b.key)
        if ((nA > 0) !== (nB > 0)) return nA > 0 ? -1 : 1
        if (Boolean(a.alertTag) !== Boolean(b.alertTag)) return a.alertTag ? -1 : 1
        return 0
      })
    return pool.slice(0, 65)
  }

  const firstTok = tokens[0]
  pool.sort((a, b) => {
    const exactA = a.title.toLowerCase().replace(/^#/, '') === firstTok.replace(/^#/, '') ? 1 : 0
    const exactB = b.title.toLowerCase().replace(/^#/, '') === firstTok.replace(/^#/, '') ? 1 : 0
    if (exactA !== exactB) return exactB - exactA

    const startA = a.title.toLowerCase().includes(firstTok) ? 1 : 0
    const startB = b.title.toLowerCase().includes(firstTok) ? 1 : 0
    if (startA !== startB) return startB - startA

    return getNotesCount(b.key) - getNotesCount(a.key)
  })

  return pool.slice(0, 80)
})

watch(filteredEntities, (list) => {
  if (!list.length) return
  if (!selectedEntity.value || !list.some(x => x.key === selectedEntity.value.key)) {
    selectedEntity.value = list[0]
    resetNoteForm()
  }
})

watch(() => props.show, (visible) => {
  if (visible) {
    ensureSpotlightDataReady()
    historyStack.value = []
    if (!selectedEntity.value && filteredEntities.value.length > 0) {
      selectedEntity.value = filteredEntities.value[0]
    }
    focusSearchInput()
  }
}, { immediate: true })

const selectEntity = (item, pushHistory = false) => {
  if (!item) return
  if (pushHistory && selectedEntity.value && selectedEntity.value.key !== item.key) {
    historyStack.value.push(selectedEntity.value)
  } else if (!pushHistory) {
    historyStack.value = []
  }
  selectedEntity.value = item
  resetNoteForm()
}

const goBackInSpotlight = () => {
  const prev = historyStack.value.pop()
  if (prev) {
    selectedEntity.value = prev
    resetNoteForm()
  }
}

const jumpToEntityByKey = (targetKey, fallbackType = 'CUSTOM', fallbackLabel = '') => {
  if (!targetKey) return
  const found = allSearchableEntities.value.find(x => x.key.toLowerCase() === String(targetKey).toLowerCase())
  if (found) {
    selectEntity(found, true)
    return
  }
  selectEntity({
    key: targetKey,
    type: fallbackType,
    badge: fallbackType,
    title: fallbackLabel || targetKey,
    subtitle: 'Obiekt powiązany',
    statusLabel: '',
    isMono: true,
    raw: null
  }, true)
}

const createAdHocEntityFromQuery = () => {
  const q = searchQuery.value.trim()
  if (!q) return
  const qpMatch = normalizeShortQp(q)
  const isQp = /^QP-\d+$/i.test(qpMatch)
  const item = {
    key: isQp ? `STATION:${qpMatch}` : `CUSTOM:${q.toUpperCase()}`,
    type: isQp ? 'STATION' : 'CUSTOM',
    badge: isQp ? 'STACJA QP' : 'WPIS WŁASNY',
    title: isQp ? qpMatch : q,
    copyVal: isQp ? qpMatch : q,
    subtitle: 'Obiekt utworzony pod prywatną notatkę DEV',
    statusLabel: 'Ad-hoc',
    isMono: isQp,
    raw: null
  }
  searchQuery.value = ''
  selectEntity(item, false)
}

const displayedNotes = computed(() => {
  if (!selectedEntity.value) return []
  if (selectedEntity.value.key === 'GLOBAL') {
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return devNotesStore.notes
    return devNotesStore.notes.filter(n =>
      `${n.entity_label} ${n.tag} ${n.content}`.toLowerCase().includes(q)
    )
  }
  return devNotesStore.getNotesForKey(selectedEntity.value.key)
})

const submitDevNote = async () => {
  if (!selectedEntity.value || !noteForm.value.content.trim()) return
  const ent = selectedEntity.value
  await devNotesStore.saveNote({
    id: noteForm.value.id || '',
    entity_type: ent.type || 'GLOBAL',
    entity_key: ent.key || 'GLOBAL',
    entity_label: ent.title || 'Ogólny Brudnopis DEV',
    tag: noteForm.value.tag,
    content: noteForm.value.content,
    is_pinned: noteForm.value.is_pinned
  })
  resetNoteForm()
}

// =========================================================================
// AKCJE SKOKU 1-KLIK DO DOCELOWYCH MODUŁÓW APLIKACJI
// =========================================================================
const jumpToTicketInApp = (tk) => {
  ticketsStore.requestTicketJump({
    ticketCode: tk.code,
    qp: tk.qp,
    targetModule: tk.module === 'ekoen' ? 'ekoen' : 'axon',
    fromView: 'spotlight'
  })
  emit('close')
}

const jumpToOfferInApp = (offerId) => {
  offersStore.openOfferInPanel(offerId)
  emit('close')
}

const jumpToStationOnMap = (stObj) => {
  if (!stObj?.raw) return
  settingsStore.requestMapJump(stObj.raw)
  emit('close')
}

const navigateToPanelWithFilter = (viewName, filterQuery = '') => {
  emit('navigate', { view: viewName, query: filterQuery })
  emit('close')
}

// =========================================================================
// AGREGATOR PRZEKROJU 360° DLA AKTYWNEGO OBIEKTU
// =========================================================================
const activeDossier = computed(() => {
  const empty = { kpis: [], fields: [], actions: [], stations: [], tickets: [], events: [], offers: [], billings: [], logs: [] }
  const ent = selectedEntity.value
  if (!ent || ent.type === 'GLOBAL') return empty

  const allEvents = (scheduleStore.events || []).map((ev) => ({
    id: ev.id,
    ticketId: String(ev.ticket_id || '').replace(/^#/, '').trim(),
    tech: formatAccountName(ev.extendedProps?.technicianName || ev.technician_id || ''),
    title: String(ev.title || ev.event_subtype || ''),
    dateStr: String(ev.start_time || '').slice(0, 16).replace('T', ' '),
    isAbsence: String(ev.event_type || '').toLowerCase() === 'absence'
  }))

  // 1. STACJA ŁADOWANIA QP
  if (ent.type === 'STATION') {
    const qp = ent.title.toUpperCase()
    const st = ent.raw || unifiedStations.value.find(s => s.qp === qp)
    const tks = unifiedTickets.value.filter(t => t.qp.toUpperCase() === qp)
    const tkCodesSet = new Set(tks.map(t => t.code.toLowerCase()))

    const evs = allEvents.filter(e => !e.isAbsence && (e.title.toUpperCase().includes(qp) || (e.ticketId && tkCodesSet.has(e.ticketId.toLowerCase()))))
    const offs = (offersStore.offers || []).filter(o => String(o.station_qp || '').toUpperCase().includes(qp) || String(o.ticket_ids || '').toLowerCase().split(/[,;\s]+/).some(x => tkCodesSet.has(x.replace(/^#/, ''))))
    const bills = (billingsStore.billings || []).filter(b => String(b.qp || '').toUpperCase().includes(qp) || tkCodesSet.has(String(b.ticket_id || b.id || '').replace(/^#/, '').toLowerCase()))
    const lgs = (storageStore.logs || []).filter(l => String(l.notes || '').toUpperCase().includes(qp) || tkCodesSet.has(String(l.ticket_id || '').replace(/^#/, '').toLowerCase()))

    const sumEur = bills.reduce((a, b) => a + (b.settlement_mode !== 'EKOEN' ? (Number(b.total_eur) || 0) : 0), 0)
    const sumPln = bills.reduce((a, b) => a + (b.settlement_mode === 'EKOEN' ? (Number(b.total_pln) || 0) : 0), 0)
    const sumOffPln = offs.filter(o => o.status_offer !== 'ANULOWANE').reduce((a, o) => a + (Number(o.total_netto) || 0), 0)

    return {
      ...empty,
      actions: [
        ...(st?.raw ? [{ label: 'Pokaż na Mapie ↗', primary: true, run: () => jumpToStationOnMap(st) }] : []),
        { label: 'Baza Stacji ↗', run: () => navigateToPanelWithFilter('stations', qp) },
        { label: 'Zgłoszenia QP ↗', run: () => navigateToPanelWithFilter('tickets', qp) }
      ],
      kpis: [
        { label: 'Zgłoszenia (Axon + EKOEN)', value: `${tks.length} szt.`, sub: st?.hasFault ? `Aktywne: #${st.activeTicket}` : 'Brak aktywnej awarii', alert: st?.hasFault },
        { label: 'Wizyty w grafiku', value: `${evs.length} wiz.`, sub: evs[0]?.dateStr || 'Brak wpisów' },
        { label: 'Oferty CPQ (Netto)', value: `${sumOffPln.toFixed(0)} PLN`, sub: `Pozycji: ${offs.length}` },
        { label: 'Rozliczenia', value: sumEur > 0 ? `${sumEur.toFixed(0)} €` : `${sumPln.toFixed(0)} PLN`, sub: sumEur > 0 && sumPln > 0 ? `+ ${sumPln.toFixed(0)} PLN` : `Rekordów: ${bills.length}` }
      ],
      fields: st ? [
        { label: 'Klient / Operator', value: st.client, pivotKey: st.client ? `CLIENT:${st.client.toLowerCase()}` : '' },
        { label: 'Model ładowarki', value: st.model },
        { label: 'Serwisant rejonu', value: st.tech, pivotKey: st.tech ? `TECH:${st.tech.toLowerCase()}` : '' },
        { label: 'Lokalizacja', value: st.location },
        { label: 'Badanie / Przegląd UDT', value: st.inspectionDate || '-' },
        { label: 'Współrzędne GPS', value: st.gpsLat && st.gpsLng ? `${st.gpsLat}, ${st.gpsLng}` : '-', mono: true }
      ] : [],
      tickets: tks,
      events: evs,
      offers: offs,
      billings: bills,
      logs: lgs
    }
  }

  // 2. KLIENT / KONTRAHENT
  if (ent.type === 'CLIENT') {
    const clLow = ent.title.toLowerCase()
    const cl = ent.raw || {}
    const sts = unifiedStations.value.filter(s => s.client.toLowerCase() === clLow)
    const faultCnt = sts.filter(s => s.hasFault).length
    const qpSet = new Set(sts.map(s => s.qp))
    const tks = unifiedTickets.value.filter(t => t.client.toLowerCase() === clLow || (t.qp && qpSet.has(t.qp)))
    const offs = (offersStore.offers || []).filter(o => String(o.client_name || '').trim().toLowerCase() === clLow)
    const bills = (billingsStore.billings || []).filter(b => String(b.client || '').trim().toLowerCase() === clLow)

    const offNetto = offs.filter(o => o.status_offer !== 'ANULOWANE').reduce((a, o) => a + (Number(o.total_netto) || 0), 0)
    const billEur = bills.reduce((a, b) => a + (b.settlement_mode !== 'EKOEN' ? (Number(b.total_eur) || 0) : 0), 0)
    const billPln = bills.reduce((a, b) => a + (b.settlement_mode === 'EKOEN' ? (Number(b.total_pln) || 0) : 0), 0)

    return {
      ...empty,
      actions: [
        { label: 'Otwórz w CRM ↗', primary: true, run: () => navigateToPanelWithFilter('clients', ent.title) },
        { label: 'Stacje klienta ↗', run: () => navigateToPanelWithFilter('stations', ent.title) },
        { label: 'Oferty klienta ↗', run: () => navigateToPanelWithFilter('offers', ent.title) }
      ],
      kpis: [
        { label: 'Stacje ładowania', value: `${sts.length} szt.`, sub: faultCnt > 0 ? `W awarii: ${faultCnt}` : 'Wszystkie sprawne', alert: faultCnt > 0 },
        { label: 'Zgłoszenia łącznie', value: `${tks.length} zgł.` },
        { label: 'Portfel ofert CPQ', value: `${offNetto.toFixed(0)} PLN`, sub: `Ofert: ${offs.length}` },
        { label: 'Rozliczenia', value: billPln > 0 ? `${billPln.toFixed(0)} PLN` : `${billEur.toFixed(0)} €`, sub: billEur > 0 && billPln > 0 ? `+ ${billEur.toFixed(0)} €` : `Wpisów: ${bills.length}` }
      ],
      fields: [
        { label: 'Osoba kontaktowa', value: cl.contact },
        { label: 'E-mail / Telefon', value: [cl.email, cl.phone].filter(Boolean).join(' • '), mono: true },
        { label: 'Kontraktowe SLA', value: cl.sla ? `${cl.sla} h` : '-' },
        ...(cl.notes ? [{ label: 'Notatki CRM', value: cl.notes, wide: true }] : [])
      ],
      stations: sts,
      tickets: tks,
      offers: offs,
      billings: bills
    }
  }

  // 3. ZGŁOSZENIE SERWISOWE (AXON / EKOEN)
  if (ent.type === 'TICKET' && ent.raw) {
    const tk = ent.raw
    const codeLow = tk.code.toLowerCase()
    const evs = allEvents.filter(e => e.ticketId.toLowerCase() === codeLow)
    const offs = offersStore.getOffersForTicket ? offersStore.getOffersForTicket([tk.code, tk.id, tk.axonId]) : []
    const bills = (billingsStore.billings || []).filter(b => [b.id, b.ticket_id].some(x => String(x || '').replace(/^#/, '').toLowerCase() === codeLow))
    const lgs = (storageStore.logs || []).filter(l => String(l.ticket_id || '').replace(/^#/, '').toLowerCase() === codeLow)
    const axonUrl = tk.axonId ? `https://axon-connect.ekoenergetyka.com.pl/partner/service-jobs/${encodeURIComponent(tk.axonId)}` : ''

    return {
      ...empty,
      actions: [
        { label: 'Otwórz w Zgłoszeniach ↗', primary: true, run: () => jumpToTicketInApp(tk) },
        ...(axonUrl ? [{ label: 'Axon Connect ↗', run: () => window.open(axonUrl, '_blank', 'noopener') }] : []),
        ...(tk.reportUrl ? [{ label: 'Raport PDF ↗', run: () => window.open(tk.reportUrl, '_blank', 'noopener') }] : [])
      ],
      kpis: [
        { label: 'Stacja QP', value: tk.qp || '-' },
        { label: 'Status roboczy', value: tk.workStatus || tk.status || '-' },
        { label: 'Wizyty w grafiku', value: `${evs.length} wiz.` },
        { label: 'Oferty / Biling', value: `${offs.length} of. / ${bills.length} rozl.` }
      ],
      fields: [
        { label: 'Stacja QP (kliknij, aby przejść)', value: tk.qp, pivotKey: tk.qp ? `STATION:${tk.qp}` : '' },
        { label: 'Klient', value: tk.client, pivotKey: tk.client ? `CLIENT:${tk.client.toLowerCase()}` : '' },
        { label: 'Przypisany serwisant', value: tk.tech || 'Nieprzypisany', pivotKey: tk.tech ? `TECH:${tk.tech.toLowerCase()}` : '' },
        { label: 'Lokalizacja', value: [tk.city, tk.address].filter(Boolean).join(', ') },
        { label: 'Data utworzenia', value: tk.date, mono: true },
        { label: 'Użyte części (ze zlecenia)', value: tk.partsStr || '-' },
        ...(tk.description ? [{ label: 'Opis zgłoszenia', value: tk.description, wide: true }] : []),
        ...(tk.diagnosis ? [{ label: 'Diagnoza i ustalenia technika', value: tk.diagnosis, wide: true }] : []),
        ...(tk.notes ? [{ label: 'Notatki operacyjne', value: tk.notes, wide: true }] : [])
      ],
      events: evs,
      offers: offs,
      billings: bills,
      logs: lgs
    }
  }

  // 4. OFERTA HANDLOWA CPQ
  if (ent.type === 'OFFER' && ent.raw) {
    const off = ent.raw
    const tTokens = String(off.ticket_ids || '').split(/[,;\s]+/).map(s => s.replace(/^#/, '').trim().toLowerCase()).filter(Boolean)
    const tks = unifiedTickets.value.filter(t => tTokens.includes(t.code.toLowerCase()) || tTokens.includes(String(t.id).toLowerCase()))

    return {
      ...empty,
      actions: [
        { label: 'Otwórz w Ofertach CPQ ↗', primary: true, run: () => jumpToOfferInApp(off.id) },
        ...(off.pdf_url ? [{ label: 'Otwórz PDF Oferty ↗', run: () => window.open(off.pdf_url, '_blank', 'noopener') }] : [])
      ],
      kpis: [
        { label: 'Wartość Netto', value: `${Number(off.total_netto || 0).toFixed(2)} PLN`, sub: `Brutto: ${(Number(off.total_netto || 0) * 1.23).toFixed(2)} PLN` },
        { label: 'Status oferty', value: off.status_offer || '-' },
        { label: 'Realizacja', value: off.status_exec || '-' },
        { label: 'Fakturowanie', value: off.status_billing || '-' }
      ],
      fields: [
        { label: 'Klient', value: off.client_name, pivotKey: off.client_name ? `CLIENT:${off.client_name.toLowerCase()}` : '' },
        { label: 'Stacje QP', value: off.station_qp, mono: true },
        { label: 'Autor / Data', value: `${off.author || '-'} • ${off.offer_date || '-'}` },
        ...(off.project_name ? [{ label: 'Przedmiot oferty', value: off.project_name, wide: true }] : []),
        ...(off.internal_notes ? [{ label: 'Notatki wewnętrzne oferty', value: off.internal_notes, wide: true }] : [])
      ],
      tickets: tks
    }
  }

  // 5. CZĘŚĆ MAGAZYNOWA SKU
  if (ent.type === 'PART' && ent.raw) {
    const pt = ent.raw
    const skuLow = ent.title.toLowerCase()
    const zg = parseInt(pt.zg_stock, 10) || 0
    const waw = parseInt(pt.warsaw_stock, 10) || 0
    const used = parseInt(pt.used_stock, 10) || 0
    const vanBreakdown = []
    let vansTotal = 0
    ;(storageStore.techs || []).forEach((t) => {
      const q = parseInt(pt[t.name], 10) || 0
      if (q > 0) {
        vansTotal += q
        vanBreakdown.push(`${t.name}: ${q} szt.`)
      }
    })
    const lgs = (storageStore.logs || []).filter(l => String(l.part_sku || '').toLowerCase() === skuLow)

    return {
      ...empty,
      actions: [
        { label: 'Otwórz w Magazynie ↗', primary: true, run: () => navigateToPanelWithFilter('storage', ent.title) }
      ],
      kpis: [
        { label: 'Magazyn Centralny ZG', value: `${zg} szt.`, alert: zg <= 2 },
        { label: 'Magazyn WAW', value: `${waw} szt.` },
        { label: 'W autach serwisantów', value: `${vansTotal} szt.` },
        { label: 'Zużyte łącznie', value: `${used} szt.`, sub: pt.price ? `Cena: ${pt.price} PLN` : '' }
      ],
      fields: [
        { label: 'Pełna nazwa części', value: pt.name, wide: true },
        { label: 'Kategoria', value: pt.category || '-' },
        { label: 'Rozkład po autach techników', value: vanBreakdown.join(' • ') || 'Brak na autach', wide: true }
      ],
      logs: lgs
    }
  }

  // 6. SERWISANT / TECHNIK
  if (ent.type === 'TECH' && ent.raw) {
    const tc = ent.raw
    const nmLow = ent.title.toLowerCase()
    const sts = unifiedStations.value.filter(s => s.tech.toLowerCase().includes(nmLow))
    const tks = unifiedTickets.value.filter(t => t.tech.toLowerCase().includes(nmLow))
    const evs = allEvents.filter(e => e.tech.toLowerCase().includes(nmLow))
    const bills = (billingsStore.billings || []).filter(b => String(b.technician || '').toLowerCase().includes(nmLow))

    return {
      ...empty,
      actions: [
        { label: 'Karta w Kadrach ↗', primary: true, run: () => navigateToPanelWithFilter('technicians', ent.title) },
        { label: 'Grafik serwisanta ↗', run: () => navigateToPanelWithFilter('schedule', ent.title) },
        { label: 'Zgłoszenia technika ↗', run: () => navigateToPanelWithFilter('tickets', ent.title) }
      ],
      kpis: [
        { label: 'Stacje w rejonie', value: `${sts.length} szt.` },
        { label: 'Przypisane zgłoszenia', value: `${tks.length} zgł.` },
        { label: 'Wpisy w grafiku', value: `${evs.length} poz.` },
        { label: 'Rozliczone zlecenia', value: `${bills.length} poz.` }
      ],
      fields: [
        { label: 'Telefon służbowy', value: tc.phone || '-', mono: true },
        { label: 'Pojazd służbowy', value: tc.car_plate ? `${tc.car_plate} (${tc.car_category || 'Auto'})` : '-', mono: true },
        { label: 'Ważność uprawnień SEP', value: String(tc.sep_expiry || '-').slice(0, 10), mono: true }
      ],
      stations: sts,
      tickets: tks,
      events: evs,
      billings: bills
    }
  }

  return empty
})

// Nawigacja klawiaturą po liście wyników (Strzałki Góra/Dół)
const onSearchInputKeydown = (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    const list = filteredEntities.value
    if (!list.length) return
    e.preventDefault()
    const curIdx = list.findIndex(x => x.key === selectedEntity.value?.key)
    const nextIdx = e.key === 'ArrowDown'
      ? (curIdx + 1) % list.length
      : (curIdx - 1 + list.length) % list.length
    selectEntity(list[nextIdx], false)
    nextTick(() => {
      const btn = resultsListRef.value?.querySelector(`[data-spot-idx="${nextIdx}"]`)
      btn?.scrollIntoView?.({ block: 'nearest' })
    })
  }
}

const getTypeBadgeClass = (type) => {
  const dark = isDark.value
  if (type === 'GLOBAL') return dark ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-amber-50 text-amber-800 border-amber-300'
  if (type === 'STATION') return 'bg-[var(--acc-soft)] text-[var(--acc)] border-[var(--acc-border)]'
  if (type === 'CLIENT') return dark ? 'bg-violet-500/15 text-violet-300 border-violet-500/35' : 'bg-violet-50 text-violet-700 border-violet-200'
  if (type === 'TICKET') return dark ? 'bg-sky-500/15 text-sky-300 border-sky-500/35' : 'bg-sky-50 text-sky-700 border-sky-200'
  if (type === 'OFFER') return dark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
  if (type === 'PART') return dark ? 'bg-orange-500/15 text-orange-300 border-orange-500/35' : 'bg-orange-50 text-orange-800 border-orange-200'
  return dark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-700 border-slate-200'
}

const getNoteTagBadgeClass = (tag) => {
  const t = String(tag || '').toUpperCase()
  if (t === 'PILNE') return 'bg-rose-500/15 text-rose-500 border-rose-500/35'
  if (t === 'BUG') return 'bg-amber-500/15 text-amber-500 border-amber-500/35'
  if (t === 'USTALENIA') return 'bg-violet-500/15 text-violet-400 border-violet-500/35'
  if (t === 'TODO') return 'bg-sky-500/15 text-sky-400 border-sky-500/35'
  return 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'
}
</script>

<style scoped>
.spotlight-scroll::-webkit-scrollbar { width: 6px; height: 6px; }
.spotlight-scroll::-webkit-scrollbar-track { background: transparent; }
.spotlight-scroll::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.spotlight-scroll::-webkit-scrollbar-thumb:hover { background: var(--acc); }
.no-scrollbar::-webkit-scrollbar { display: none; }
</style>