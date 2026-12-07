<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="fixed inset-0 z-[36400] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-2 md:p-4 font-sans animate-fadeIn"
      :style="accentVars"
      @click.self="emit('close')"
    >
      <div
        class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full h-[96dvh] sm:h-full max-w-[1600px] max-h-[96dvh] sm:max-h-[96vh] flex flex-col overflow-hidden transition-colors"
        :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-100' : 'bg-[#f4f6f8] border-slate-200 text-slate-800'"
        @click="closePopovers"
      >
        <!-- ============================================================ -->
        <!-- NAGŁÓWEK MODALA + PASEK PRZEŁĄCZANIA WERSJI OFERTY           -->
        <!-- ============================================================ -->
        <div
          class="px-4 sm:px-6 py-3.5 border-b flex flex-col gap-2.5 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
        >
          <div class="flex items-center justify-between gap-4">
            <div class="flex items-center gap-3.5 min-w-0">
              <div
                class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
                :style="{ backgroundColor: `${activeAccentHex}18`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-sm font-black uppercase tracking-widest truncate" :class="isDark ? 'text-white' : 'text-slate-800'">
                    {{ modalHeading }}
                  </h3>
                  <span
                    class="px-2.5 py-0.5 rounded-lg text-[10.5px] font-mono font-black border"
                    :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                  >
                    {{ form.offerNumber || '-' }}
                  </span>
                  <span
                    v-if="versionChain.length > 1"
                    class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border"
                    :class="isViewingHistorical
                      ? (isDark ? 'bg-amber-500/20 border-amber-500/40 text-amber-300' : 'bg-amber-50 border-amber-300 text-amber-800')
                      : (isDark ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')"
                  >
                    {{ isViewingHistorical ? `Podgląd v${viewingVersionNo}` : `Aktualna v${viewingVersionNo}` }}
                  </span>
                  <span
                    v-if="form.ticketIds"
                    class="px-2 py-0.5 rounded-lg text-[10px] font-mono font-bold border"
                    :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                  >
                    Zgł.: #{{ form.ticketIds }}
                  </span>
                </div>
                <p class="text-[11px] text-slate-400 font-semibold truncate mt-0.5">
                  <template v-if="baselinePrevForm && changedFieldsCount > 0">
                    <span class="text-emerald-500 font-extrabold">● Zielone pola ({{ changedFieldsCount }})</span> oznaczają zmiany względem wersji <strong>v{{ prevVersionNo }}</strong> — najedź kursorem na pole, aby zobaczyć poprzednią treść.
                  </template>
                  <template v-else-if="isEditingExisting && existingHasAssignedNumber && !createNewVersionOnSave">
                    Tryb poprawiania danych — zapis zaktualizuje bieżącą ofertę bez tworzenia nowej wersji.
                  </template>
                  <template v-else>
                    Automatyczne powiązanie z bazą stacji Ekoenergetyka, cennikiem CPQ i Teczką Sprawy
                  </template>
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="emit('close')"
              class="w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 hover:text-rose-500"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-400 hover:bg-slate-100'"
            >✕</button>
          </div>

          <!-- Pasek osi wersji oferty (widoczny gdy oferta posiada historię wersji) -->
          <div
            v-if="versionChain.length > 1"
            class="flex items-center justify-between gap-2 flex-wrap pt-2 border-t"
            :class="isDark ? 'border-slate-800' : 'border-slate-100'"
          >
            <div class="flex items-center gap-1.5 overflow-x-auto creator-scrollbar py-0.5">
              <span class="text-[10px] font-black uppercase tracking-widest text-slate-400 mr-1 shrink-0">Wersje:</span>
              <button
                v-for="node in versionChain"
                :key="node.version_id"
                type="button"
                @click="switchInspectedVersion(node, true)"
                class="px-3 py-1 rounded-xl border text-[10.5px] font-black transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                :class="selectedVersionId === node.version_id
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                  : (isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300 hover:border-emerald-500/50' : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-emerald-400')"
              >
                <span class="font-mono">{{ node.is_current ? `Aktualna (v${node.version_no})` : `v${node.version_no}` }}</span>
                <span class="text-[9.5px] font-mono opacity-80">• {{ formatMoney(node.total_netto) }}</span>
              </button>
            </div>

            <div class="flex items-center gap-2 ml-auto">
              <button
                v-if="!isViewingHistorical && !createNewVersionOnSave && rawBaselinePrevForm"
                type="button"
                @click="showVersionDiffInEdit = !showVersionDiffInEdit"
                class="px-3 py-1 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                :class="showVersionDiffInEdit
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : (isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600')"
              >
                {{ showVersionDiffInEdit ? `Ukryj różnice vs v${prevVersionNo}` : `Porównaj z v${prevVersionNo}` }}
              </button>

              <a
                v-if="isViewingHistorical && activeInspectedNode?.pdf_url"
                :href="activeInspectedNode.pdf_url"
                target="_blank"
                rel="noopener noreferrer"
                class="px-3 py-1 rounded-xl border text-[10px] font-black uppercase tracking-wider"
                :class="isDark ? 'bg-rose-500/15 border-rose-500/35 text-rose-300' : 'bg-rose-50 border-rose-200 text-rose-700'"
              >
                PDF v{{ viewingVersionNo }} ↗
              </a>
            </div>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- PRZEŁĄCZNIK WIDOKU NA TELEFONIE I TABLECIE (< 1024px)        -->
        <!-- ============================================================ -->
        <div
          class="lg:hidden px-3.5 py-2 border-b shrink-0"
          :class="isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-slate-50 border-slate-200'"
        >
          <div
            class="grid grid-cols-2 p-1 rounded-xl border gap-1"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-200/70 border-slate-200'"
          >
            <button
              type="button"
              @click="mobileCreatorTab = 'FORM'"
              class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 truncate"
              :class="mobileCreatorTab === 'FORM'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              <span class="truncate">1. Formularz</span>
              <span
                class="px-1.5 py-0.2 rounded-full text-[9.5px] font-mono text-white shrink-0"
                :style="{ backgroundColor: activeAccentHex }"
              >
                {{ formatMoney(totalNetto) }}
              </span>
            </button>
            <button
              type="button"
              @click="switchToMobilePreview"
              class="py-1.5 px-2.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer truncate"
              :class="mobileCreatorTab === 'PREVIEW'
                ? (isDark ? 'bg-slate-800 text-white shadow-2xs' : 'bg-white text-slate-900 shadow-2xs')
                : 'text-slate-400'"
            >
              2. Podgląd PDF
            </button>
          </div>
        </div>

        <!-- ============================================================ -->
        <!-- CIAŁO 2-KOLUMNOWE                                            -->
        <!-- ============================================================ -->
        <div class="flex-1 flex flex-col lg:grid lg:grid-cols-12 gap-4 p-3 sm:p-4 overflow-hidden min-h-0">

          <!-- LEWA KOLUMNA: FORMULARZ KREATORA -->
          <div
            class="lg:col-span-7 flex-1 min-h-0 overflow-y-auto creator-scrollbar space-y-4 pr-0.5 sm:pr-1"
            :class="mobileCreatorTab !== 'FORM' ? 'hidden lg:block' : 'block'"
          >
            <!-- ALERT BANNER WARUNKÓW STACJI + WYJĄTEK ROZLICZENIOWY PER OFERTA (SLOWNIKI!D:D) -->
            <div
              v-if="form.scopeType === 'STATION' && matchedOfferStationsEntries.length > 0"
              class="rounded-2xl border p-3.5 sm:p-4 space-y-3 animate-fadeIn"
              :class="protectedOfferStations.length > 0
                ? (isDark ? 'bg-amber-950/25 border-amber-500/40' : 'bg-amber-50/90 border-amber-300')
                : (isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200')"
            >
              <div class="space-y-1.5">
                <div
                  v-for="stEnt in matchedOfferStationsEntries.slice(0, 3)"
                  :key="'ban_' + stEnt.qp"
                  class="flex items-center flex-wrap gap-x-2 gap-y-1 text-[11px] leading-snug"
                >
                  <span class="font-mono font-black text-xs" :style="{ color: activeAccentHex }">{{ stEnt.qp }}</span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">Tryb:</strong>
                    <strong class="ml-1" :class="isDark ? 'text-white' : 'text-slate-900'">{{ stEnt.serviceProfile.trybObslugi || 'Standardowy' }}</strong>
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">Gwarancja EEP:</strong>
                    <strong class="ml-1 font-mono" :class="stEnt.serviceProfile.warranty.isOnEepWarranty ? 'text-emerald-500' : (isDark ? 'text-slate-300' : 'text-slate-700')">
                      {{ stEnt.serviceProfile.warranty.badgeLabel }}
                    </strong>
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">Rozliczenie:</strong>
                    <strong class="ml-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ stEnt.serviceProfile.wariantRozliczenia || 'Brak wariantu' }}</strong>
                  </span>
                  <span class="text-slate-400">|</span>
                  <span>
                    <strong class="text-slate-400 uppercase text-[9.5px]">SLA:</strong>
                    <strong class="ml-1" :class="stEnt.serviceProfile.slaAktywne ? 'text-indigo-400' : 'text-slate-400'">
                      {{ stEnt.serviceProfile.slaAktywne ? (stEnt.serviceProfile.slaWariant || 'Aktywne') : 'Brak SLA' }}
                    </strong>
                  </span>
                </div>
                <div v-if="matchedOfferStationsEntries.length > 3" class="text-[10px] font-bold text-slate-400">
                  + {{ matchedOfferStationsEntries.length - 3 }} kolejnych stacji na ofercie
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center pt-2 border-t" :class="isDark ? 'border-slate-800/80' : 'border-amber-200/80'">
                <label class="sm:col-span-5 text-[10px] font-black uppercase tracking-wider" :class="protectedOfferStations.length > 0 ? 'text-amber-600 dark:text-amber-300' : 'text-slate-400'">
                  Wyjątek przy zgłoszeniu / ofercie:
                </label>
                <div class="sm:col-span-7">
                  <select
                    v-model="form.wyjatekPrzyZgloszeniu"
                    :disabled="isViewingHistorical"
                    class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none cursor-pointer"
                    :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                  >
                    <option v-for="opt in offerExceptionOptions" :key="opt" :value="opt">
                      {{ opt }}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <!-- BANER TRYBU HISTORYCZNEGO LUB EDYCJI (+ PODPINANIE SZKICU DO OES) -->
            <div
              v-if="isViewingHistorical"
              class="px-4 py-2.5 rounded-2xl border flex items-center justify-between flex-wrap gap-2"
              :class="isDark ? 'bg-amber-500/10 border-amber-500/35 text-amber-200' : 'bg-amber-50 border-amber-200 text-amber-900'"
            >
              <div class="text-xs font-bold">
                Przeglądasz wersję <span class="font-mono font-black">v{{ viewingVersionNo }}</span>
                <span v-if="activeInspectedNode?.saved_at" class="opacity-80"> ({{ formatShortDateTime(activeInspectedNode.saved_at) }})</span>.
                <span v-if="prevVersionNo" class="text-emerald-600 dark:text-emerald-400 font-extrabold ml-1">
                  Zielone pola to zmiany względem v{{ prevVersionNo }} — najedź, aby zobaczyć poprzedni wpis na czerwono.
                </span>
                <span v-else class="opacity-85 ml-1">
                  To pierwotna wersja bazowa sprzed edycji — przełącz na nowszą wersję, aby zobaczyć porównanie zmian.
                </span>
              </div>
              <button
                type="button"
                @click="switchInspectedVersion(versionChain[0])"
                class="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                Pokaż zmiany w Aktualnej (v{{ versionChain[0]?.version_no }}) →
              </button>
            </div>

            <div
              v-else-if="isEditingExisting"
              class="px-4 py-2.5 rounded-2xl border flex items-center justify-between flex-wrap gap-2.5 transition-colors"
              :class="createNewVersionOnSave
                ? (isDark ? 'bg-emerald-950/35 border-emerald-500/45' : 'bg-emerald-50/90 border-emerald-300')
                : ''"
              :style="!createNewVersionOnSave ? { backgroundColor: `${activeAccentHex}12`, borderColor: `${activeAccentHex}35` } : {}"
            >
              <div class="text-xs font-bold space-y-1" :class="isDark ? 'text-slate-200' : 'text-slate-800'">
                <template v-if="existingHasAssignedNumber">
                  <div v-if="!createNewVersionOnSave" class="flex items-center gap-1.5 flex-wrap">
                    <span>Edycja bieżącej oferty</span>
                    <span class="font-mono font-black" :style="{ color: activeAccentHex }">{{ parentOfferRef?.offer_number }}</span>
                    <span class="text-[11px] font-semibold text-slate-400">
                      (v{{ currentEditingVersionNo }} — poprawki nadpiszą aktualną wycenę bez tworzenia nowej wersji)
                    </span>
                  </div>
                  <div v-else class="flex items-center gap-2 flex-wrap">
                    <span class="text-emerald-600 dark:text-emerald-300 font-black">
                      Tworzysz nową wersję v{{ currentEditingVersionNo + 1 }}
                    </span>
                    <span class="text-[11px] font-semibold text-slate-400">
                      (dotychczasowa v{{ currentEditingVersionNo }} zostanie zachowana w historii)
                    </span>
                    <label class="inline-flex items-center gap-1.5 ml-1 text-[11px] font-bold cursor-pointer select-none">
                      <input type="checkbox" v-model="autoBumpRevisionOnSave" class="rounded" :style="{ accentColor: activeAccentHex }" />
                      <span>Dodaj sufiks <strong class="font-mono">{{ nextRevisionPreview }}</strong> w numerze OES</span>
                    </label>
                  </div>
                </template>
                <template v-else>
                  Edycja szkicu roboczego <span class="font-mono font-black text-amber-500">bez numeru OES</span> — możesz wystawić z niego pierwszą ofertę OES (v1) lub podpiąć pod istniejącą OES.
                </template>
              </div>

              <div class="flex items-center gap-1.5 ml-auto flex-wrap">
                <button
                  v-if="!existingHasAssignedNumber && parentOfferRef"
                  type="button"
                  @click="emit('open-merge', parentOfferRef)"
                  class="px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                  :class="isDark
                    ? 'border-violet-500/50 bg-violet-500/20 hover:bg-violet-500 text-violet-200 hover:text-white'
                    : 'border-violet-300 bg-violet-50 hover:bg-violet-600 text-violet-800 hover:text-white'"
                >
                  Podepnij do istniejącej OES
                </button>

                <template v-if="existingHasAssignedNumber">
                  <button
                    type="button"
                    @click="toggleCreateNewVersionMode"
                    class="px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
                    :class="createNewVersionOnSave
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                      : (isDark ? 'bg-slate-900 border-slate-700 text-emerald-300 hover:border-emerald-500' : 'bg-white border-slate-300 text-emerald-700 hover:border-emerald-500')"
                  >
                    {{ createNewVersionOnSave ? `✓ Nowa wersja (v${currentEditingVersionNo + 1})` : `+ Utwórz nową wersję (v${currentEditingVersionNo + 1})` }}
                  </button>

                  <button
                    type="button"
                    @click="assignFreshNumber"
                    class="px-2.5 py-1.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'"
                  >
                    Nowy nr OES
                  </button>
                </template>
              </div>
            </div>

            <!-- ======================================================== -->
            <!-- SEKCJA 1: DOKUMENT I NABYWCA                             -->
            <!-- ======================================================== -->
            <div
              class="rounded-2xl border p-4 shadow-2xs space-y-3"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between border-b pb-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  1. Dokument i Nabywca
                </span>
                <span
                  v-if="clientAutoFilled"
                  class="px-2 py-0.5 rounded-full border text-[10px] font-black"
                  :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}35`, color: activeAccentHex }"
                >
                  ✓ Pobrano dane klienta
                </span>
              </div>

              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div class="col-span-2 sm:col-span-2">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Numer oferty</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('offerNumber')"
                    @mouseleave="clearHover('offerNumber')"
                    @focusin="focusedKey = 'offerNumber'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.offerNumber"
                      :readonly="isViewingHistorical"
                      @input="manualNumberEdited = true; autoBumpRevisionOnSave = false"
                      type="text"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-black font-mono focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700' : 'bg-slate-50 focus:bg-white border-slate-200',
                        getDiffClass('offerNumber')
                      ]"
                      :style="!hasDiff('offerNumber') ? { color: activeAccentHex } : {}"
                    />
                    <div v-if="isSwapped('offerNumber')" class="ocm-swap-box font-mono font-black" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('offerNumber') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Data wystawienia</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('offerDate')"
                    @mouseleave="clearHover('offerDate')"
                    @focusin="focusedKey = 'offerDate'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.offerDate"
                      :readonly="isViewingHistorical"
                      type="date"
                      class="ocm-input w-full h-9 px-2.5 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getDiffClass('offerDate')
                      ]"
                    />
                    <div v-if="isSwapped('offerDate')" class="ocm-swap-box font-mono font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('offerDate') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Ważność</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('validUntil')"
                    @mouseleave="clearHover('validUntil')"
                    @focusin="focusedKey = 'validUntil'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.validUntil"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="14 dni"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getDiffClass('validUntil')
                      ]"
                    />
                    <div v-if="isSwapped('validUntil')" class="ocm-swap-box font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('validUntil') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <!-- Klient z listą podpowiedzi -->
                <div class="sm:col-span-5 relative" @click.stop>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa klienta *</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('clientName')"
                    @mouseleave="clearHover('clientName')"
                    @focusin="focusedKey = 'clientName'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.clientName"
                      :readonly="isViewingHistorical"
                      @focus="!isViewingHistorical && (showClientDropdown = true)"
                      @input="onClientNameInput"
                      required
                      placeholder="Wybierz z bazy lub wpisz nazwę..."
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800',
                        getDiffClass('clientName')
                      ]"
                    />
                    <div v-if="isSwapped('clientName')" class="ocm-swap-box font-extrabold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('clientName') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>

                  <div
                    v-if="showClientDropdown && !isViewingHistorical && filteredClientsDropdown.length > 0"
                    class="absolute left-0 right-0 top-full mt-1 rounded-2xl border shadow-2xl z-40 max-h-52 overflow-y-auto creator-scrollbar divide-y"
                    :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                  >
                    <button
                      v-for="c in filteredClientsDropdown"
                      :key="c.name"
                      type="button"
                      @mousedown.prevent="applyClientSuggestion(c)"
                      class="w-full px-3 py-2 text-left flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer"
                      :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                    >
                      <div class="min-w-0">
                        <div class="font-extrabold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ c.name }}</div>
                        <div v-if="c.nip || c.address" class="text-[10px] text-slate-400 truncate">
                          {{ [c.nip ? `NIP: ${c.nip}` : '', c.address].filter(Boolean).join(' • ') }}
                        </div>
                      </div>
                      <span v-if="c.stationsCount > 0" class="text-[10px] font-mono font-black shrink-0" :style="{ color: activeAccentHex }">
                        {{ c.stationsCount }} QP
                      </span>
                    </button>
                  </div>
                </div>

                <div class="sm:col-span-3">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">NIP</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('clientNip')"
                    @mouseleave="clearHover('clientNip')"
                    @focusin="focusedKey = 'clientNip'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.clientNip"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="NIP"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold font-mono focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('clientNip')
                      ]"
                    />
                    <div v-if="isSwapped('clientNip')" class="ocm-swap-box font-mono font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('clientNip') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-4">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Sporządził</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('author')"
                    @mouseleave="clearHover('author')"
                    @focusin="focusedKey = 'author'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.author"
                      :readonly="isViewingHistorical"
                      type="text"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('author')
                      ]"
                    />
                    <div v-if="isSwapped('author')" class="ocm-swap-box font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('author') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Adres nabywcy</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('clientAddress')"
                    @mouseleave="clearHover('clientAddress')"
                    @focusin="focusedKey = 'clientAddress'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.clientAddress"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="Ulica, kod pocztowy, miasto"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-semibold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('clientAddress')
                      ]"
                    />
                    <div v-if="isSwapped('clientAddress')" class="ocm-swap-box font-semibold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('clientAddress') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kontakt (Osoba / Email / Tel)</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('clientContact')"
                    @mouseleave="clearHover('clientContact')"
                    @focusin="focusedKey = 'clientContact'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.clientContact"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="serwis@firma.pl, +48..."
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-semibold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('clientContact')
                      ]"
                    />
                    <div v-if="isSwapped('clientContact')" class="ocm-swap-box font-semibold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('clientContact') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ======================================================== -->
            <!-- SEKCJA 2: STACJE QP / TYP ZAKRESU OFERTY I ZAKRES PRAC   -->
            <!-- ======================================================== -->
            <div
              class="rounded-2xl border p-4 shadow-2xs space-y-3"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    2. Przedmiot / Obiekt oferty i Zakres prac
                  </span>
                  <span
                    v-if="form.scopeType === 'STATION'"
                    class="px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border"
                    :class="hasAnyValidQp
                      ? (isDark ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35' : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                      : (isDark ? 'bg-slate-800 text-slate-300 border-slate-700' : 'bg-slate-100 text-slate-600 border-slate-200')"
                  >
                    {{ hasAnyValidQp ? `Stacje QP: ${validStationsCount}` : 'Bez numeru QP (możesz dopisać później)' }}
                  </span>
                </div>

                <div v-if="!isViewingHistorical" class="flex items-center gap-1.5 flex-wrap">
                  <button
                    v-if="form.scopeType === 'STATION' && hasAnyValidQp"
                    type="button"
                    @click="clearStationsToNoQp"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors hover:text-amber-500"
                    :class="isDark ? 'border-slate-700 bg-slate-800 text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'"
                    title="Wyczyść numery QP — zachowaj ofertę bez przypisanej stacji"
                  >
                    Bez QP
                  </button>

                  <button
                    v-if="(form.scopeType === 'CLIENT_LOCATION' || form.scopeType === 'OTHER') && form.clientAddress.trim()"
                    type="button"
                    @click="copyBuyerAddressToScope"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-bold cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-sky-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-sky-700'"
                  >
                    Użyj adresu nabywcy
                  </button>

                  <button
                    v-if="form.scopeType === 'STATION'"
                    type="button"
                    @click="showPasteStations = !showPasteStations"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'"
                  >
                    Wklej z Excela
                  </button>

                  <button
                    type="button"
                    @click="addStationRow()"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
                    :style="{ borderColor: `${activeAccentHex}50`, backgroundColor: `${activeAccentHex}14`, color: activeAccentHex }"
                  >
                    {{ activeScopeMeta.addBtnLabel }}
                  </button>
                </div>
              </div>

              <!-- Pasek wyboru czego dotyczy oferta (5 trybów zakresu) -->
              <div
                class="p-2 rounded-xl border flex items-center justify-between gap-2 flex-wrap transition-colors"
                :class="[
                  hasDiff('scopeType')
                    ? (hoveredKey === 'scopeType' ? swapThemeClass : diffActiveClass)
                    : (isDark ? 'bg-slate-950/70 border-slate-800' : 'bg-slate-50/90 border-slate-200/80')
                ]"
                @mouseenter="setHover('scopeType')"
                @mouseleave="clearHover('scopeType')"
              >
                <span class="text-[10px] font-black uppercase tracking-wider text-slate-400 px-1 shrink-0">
                  {{ isSwapped('scopeType') ? `W v${prevVersionNo}: ${getScopeLabelById(baselinePrevForm?.scopeType)}` : 'Czego dotyczy oferta:' }}
                </span>
                <div class="flex items-center gap-1 flex-wrap">
                  <button
                    v-for="sc in scopeOptions"
                    :key="sc.id"
                    type="button"
                    :disabled="isViewingHistorical"
                    @click="form.scopeType = sc.id"
                    class="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:cursor-default border"
                    :class="form.scopeType === sc.id
                      ? 'text-white shadow-2xs border-transparent'
                      : (isDark ? 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900')"
                    :style="form.scopeType === sc.id ? { backgroundColor: activeAccentHex } : {}"
                  >
                    {{ sc.label }}
                  </button>
                </div>
              </div>

              <!-- Box wklejania stacji z Excela (w trybie Stacje QP) -->
              <div
                v-if="showPasteStations && form.scopeType === 'STATION' && !isViewingHistorical"
                class="p-3 rounded-xl border space-y-2"
                :class="isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'"
              >
                <div class="text-[10px] font-bold text-slate-500">
                  Wklej wiersze z Excela (rozdzielone tabulatorem lub średnikiem): <span class="font-mono" :style="{ color: activeAccentHex }">QP-20536 ; Gdańsk, ul. Morska 4 ; Axon Easy 180</span>
                </div>
                <textarea
                  v-model="pasteStationsRaw"
                  rows="3"
                  placeholder="QP-20536	Gdańsk, ul. Morska 4	Axon Easy 180"
                  class="ocm-input w-full p-2.5 rounded-lg border text-xs font-mono focus:outline-none"
                  :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-800'"
                ></textarea>
                <div class="flex justify-end gap-2">
                  <button type="button" @click="showPasteStations = false" class="px-3 py-1 rounded-lg text-[10px] font-bold text-slate-500 cursor-pointer">Anuluj</button>
                  <button type="button" @click="parsePastedStations" class="px-3 py-1 rounded-lg text-white text-[10px] font-black uppercase cursor-pointer" :style="{ backgroundColor: activeAccentHex }">Załaduj stacje</button>
                </div>
              </div>

              <datalist id="ekoChargerModelsList">
                <option v-for="mName in chargerModelSuggestions" :key="mName" :value="mName" />
              </datalist>

              <!-- Etykiety kolumn dopasowane do wybranego trybu zakresu (PC) -->
              <div class="hidden sm:grid grid-cols-12 gap-2 px-1 text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                <div class="col-span-3">{{ activeScopeMeta.col1Label }}</div>
                <div class="col-span-5">{{ activeScopeMeta.col2Label }}</div>
                <div class="col-span-3">{{ activeScopeMeta.col3Label }}</div>
                <div class="col-span-1"></div>
              </div>

              <!-- Wiersze obiektów / stacji / zakresu (responsywne na mobile i 1:1 na PC) -->
              <div class="space-y-2 sm:space-y-1.5">
                <div
                  v-for="(st, idx) in form.stations"
                  :key="st.uid"
                  class="grid grid-cols-12 gap-2 items-center relative p-2 sm:p-0 rounded-xl sm:rounded-none border sm:border-0"
                  :class="isDark ? 'bg-slate-950/40 sm:bg-transparent border-slate-800' : 'bg-slate-50/70 sm:bg-transparent border-slate-200/70'"
                >
                  <!-- Kolumna 1: QP / Obiekt / Model / Etap / Dotyczy -->
                  <div
                    class="col-span-6 sm:col-span-3 sm:order-1 relative"
                    @click.stop
                    @mouseenter="setHover(`st_${idx}_qp`)"
                    @mouseleave="clearHover(`st_${idx}_qp`)"
                    @focusin="focusedKey = `st_${idx}_qp`"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="st.qp"
                      :readonly="isViewingHistorical"
                      :list="form.scopeType === 'MODEL' ? 'ekoChargerModelsList' : undefined"
                      @focus="!isViewingHistorical && form.scopeType === 'STATION' && (activeStationUid = st.uid)"
                      @input="onStationRowQpInput(st)"
                      type="text"
                      :placeholder="activeScopeMeta.col1Placeholder"
                      class="ocm-input w-full h-8 px-2.5 rounded-lg border text-xs font-extrabold focus:outline-none transition-colors"
                      :class="[
                        form.scopeType === 'STATION' ? 'font-mono font-black' : '',
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:font-sans placeholder:font-semibold placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800 placeholder:font-sans placeholder:font-semibold placeholder:text-slate-400',
                        getStationDiffClass(idx, 'qp')
                      ]"
                      :style="(!hasStationDiff(idx, 'qp') && form.scopeType === 'STATION') ? { color: activeAccentHex } : {}"
                    />
                    <div v-if="isStationSwapped(idx, 'qp')" class="ocm-swap-box h-8 px-2.5 rounded-lg font-mono font-black" :class="swapThemeClass">
                      <span class="truncate">{{ getStationPrevText(idx, 'qp') }}</span>
                    </div>

                    <div
                      v-if="form.scopeType === 'STATION' && activeStationUid === st.uid && !isViewingHistorical && getStationRowSuggestions(st.qp).length > 0"
                      class="absolute left-0 top-full mt-1 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border shadow-2xl z-40 max-h-52 overflow-y-auto creator-scrollbar divide-y"
                      :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                    >
                      <button
                        v-for="cand in getStationRowSuggestions(st.qp)"
                        :key="cand.id || cand.qp"
                        type="button"
                        @mousedown.prevent="applyStationToRow(st, cand)"
                        class="w-full px-3 py-2 text-left transition-colors cursor-pointer"
                        :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                      >
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-mono font-black" :style="{ color: activeAccentHex }">{{ cand.qp }}</span>
                          <span v-if="cand.model && cand.model !== '-'" class="text-[9.5px] font-bold text-slate-400 truncate">{{ cand.model }}</span>
                        </div>
                        <div class="text-[10.5px] font-semibold truncate mt-0.5" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                          {{ [cand.clientName, cand.location].filter(Boolean).join(' • ') }}
                        </div>
                      </button>
                    </div>
                  </div>

                  <!-- Kolumna 3: Model / Szczegóły / Ilość -->
                  <div
                    class="col-span-5 sm:col-span-3 sm:order-3 relative"
                    @mouseenter="setHover(`st_${idx}_model`)"
                    @mouseleave="clearHover(`st_${idx}_model`)"
                    @focusin="focusedKey = `st_${idx}_model`"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="st.model"
                      :readonly="isViewingHistorical"
                      :list="(form.scopeType === 'STATION' || form.scopeType === 'BULK_ACTION') ? 'ekoChargerModelsList' : undefined"
                      type="text"
                      :placeholder="activeScopeMeta.col3Placeholder"
                      class="ocm-input w-full h-8 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600',
                        getStationDiffClass(idx, 'model')
                      ]"
                    />
                    <div v-if="isStationSwapped(idx, 'model')" class="ocm-swap-box h-8 px-2.5 rounded-lg font-semibold" :class="swapThemeClass">
                      <span class="truncate">{{ getStationPrevText(idx, 'model') }}</span>
                    </div>
                  </div>

                  <!-- Przycisk usunięcia wiersza -->
                  <div class="col-span-1 sm:col-span-1 sm:order-4 text-right">
                    <button
                      v-if="!isViewingHistorical"
                      type="button"
                      @click="removeStationRow(idx)"
                      class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer"
                      title="Usuń wiersz"
                    >✕</button>
                  </div>

                  <!-- Kolumna 2: Lokalizacja / Adres / Obszar -->
                  <div
                    class="col-span-12 sm:col-span-5 sm:order-2 relative"
                    @mouseenter="setHover(`st_${idx}_location`)"
                    @mouseleave="clearHover(`st_${idx}_location`)"
                    @focusin="focusedKey = `st_${idx}_location`"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="st.location"
                      :readonly="isViewingHistorical"
                      type="text"
                      :placeholder="activeScopeMeta.col2Placeholder"
                      class="ocm-input w-full h-8 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getStationDiffClass(idx, 'location')
                      ]"
                    />
                    <div v-if="isStationSwapped(idx, 'location')" class="ocm-swap-box h-8 px-2.5 rounded-lg font-semibold" :class="swapThemeClass">
                      <span class="truncate">{{ getStationPrevText(idx, 'location') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>

                  <!-- Informacja dla stacji spoza bazy sys_stations + opcja dopisania do bazy 1 kliknięciem -->
                  <div
                    v-if="!isViewingHistorical && form.scopeType === 'STATION' && isUnregisteredStationCode(st.qp)"
                    class="col-span-12 sm:order-5 flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-dashed text-[10.5px]"
                    :class="isDark ? 'border-amber-500/35 bg-amber-500/10 text-amber-200' : 'border-amber-300 bg-amber-50/80 text-amber-900'"
                  >
                    <span class="font-semibold truncate">
                      Stacji <strong class="font-mono">{{ normalizeManualQpCode(st.qp) }}</strong> nie ma jeszcze w bazie — oferta utworzy się normalnie z wpisaną wyżej lokalizacją i modelem.
                    </span>
                    <button
                      type="button"
                      :disabled="registeringStationUid === st.uid"
                      @click="quickRegisterStationInDb(st)"
                      class="px-2.5 py-0.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white text-[9.5px] font-black uppercase tracking-wider shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      {{ registeringStationUid === st.uid ? 'Zapisywanie...' : '+ Dopisz stację do bazy' }}
                    </button>
                  </div>
                </div>

                <!-- Informacja o usuniętych pozycjach zakresu względem poprzedniej wersji -->
                <div
                  v-if="stationComparison.removed.length > 0"
                  class="px-3 py-1.5 rounded-xl border border-dashed text-[10.5px] font-bold flex items-center gap-2 flex-wrap"
                  :class="isDark ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300' : 'border-emerald-300 bg-emerald-50/70 text-emerald-800'"
                >
                  <span class="uppercase text-[9px] font-black">Usunięto względem v{{ prevVersionNo }}:</span>
                  <span v-for="(remSt, rIdx) in stationComparison.removed" :key="rIdx" class="font-mono line-through opacity-80">
                    {{ remSt.qp }} ({{ remSt.location }})
                  </span>
                </div>
              </div>

              <!-- Tytuł oferty, Zamówienie EEP oraz ID Zgłoszenia -->
              <div class="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
                <div class="sm:col-span-6">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Tytuł oferty / Projekt (nagłówek PDF)</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('projectName')"
                    @mouseleave="clearHover('projectName')"
                    @focusin="focusedKey = 'projectName'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.projectName"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="np. Wymiana przewodu ładowania CCS2 — Axon Easy"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getDiffClass('projectName')
                      ]"
                    />
                    <div v-if="isSwapped('projectName')" class="ocm-swap-box font-extrabold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('projectName') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-3">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Zamówienie EEP / AC</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('eepOrder')"
                    @mouseleave="clearHover('eepOrder')"
                    @focusin="focusedKey = 'eepOrder'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.eepOrder"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="np. 83340"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold font-mono focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('eepOrder')
                      ]"
                    />
                    <div v-if="isSwapped('eepOrder')" class="ocm-swap-box font-mono font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('eepOrder') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-3 relative" @click.stop>
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
                    Powiązane Zgłoszenia / GT
                  </label>
                  <div
                    class="relative"
                    @mouseenter="setHover('ticketIds')"
                    @mouseleave="clearHover('ticketIds')"
                    @focusin="focusedKey = 'ticketIds'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="ticketPickerQuery"
                      :readonly="isViewingHistorical"
                      @focus="!isViewingHistorical && (showTicketDropdown = true)"
                      @input="showTicketDropdown = true"
                      @keydown.enter.prevent="commitManualTicketToken"
                      type="text"
                      :placeholder="linkedTicketTokens.length > 0 ? '+ Dopisz kolejne (#ID / GT)...' : 'Szukaj #ID, QP-XXX-001, GT...'"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold font-mono focus:outline-none transition-colors"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('ticketIds')
                      ]"
                    />
                    <div v-if="isSwapped('ticketIds')" class="ocm-swap-box font-mono font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('ticketIds') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>

                  <!-- Pigułki podpiętych zgłoszeń / akcji GT z przyciskiem odpięcia -->
                  <div v-if="linkedTicketTokens.length > 0" class="flex items-center gap-1 flex-wrap mt-1.5">
                    <span
                      v-for="tok in linkedTicketTokens"
                      :key="tok"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-mono font-black border"
                      :class="/^GT-/i.test(tok)
                        ? (isDark ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' : 'bg-emerald-50 border-emerald-300 text-emerald-800')
                        : (isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700')"
                    >
                      <span>#{{ tok }}</span>
                      <button
                        v-if="!isViewingHistorical"
                        type="button"
                        @click="removeLinkedTicketToken(tok)"
                        class="hover:text-rose-500 font-black ml-0.5 cursor-pointer"
                        title="Odepnij to zgłoszenie od oferty"
                      >✕</button>
                    </span>
                  </div>

                  <div
                    v-if="showTicketDropdown && !isViewingHistorical && ticketSuggestionsList.length > 0"
                    class="absolute right-0 top-full mt-1 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border shadow-2xl z-40 max-h-56 overflow-y-auto creator-scrollbar divide-y"
                    :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                  >
                    <button
                      v-for="tk in ticketSuggestionsList"
                      :key="tk.code"
                      type="button"
                      @mousedown.prevent="applyTicketToOffer(tk)"
                      class="w-full px-3 py-2 text-left transition-colors cursor-pointer"
                      :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                    >
                      <div class="flex items-center justify-between gap-2">
                        <div class="flex items-center gap-1.5">
                          <span class="text-xs font-mono font-black" :class="isDark ? 'text-white' : 'text-slate-800'">#{{ tk.code }}</span>
                          <span
                            v-if="tk.isGt"
                            class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                          >
                            AKCJA GT
                          </span>
                        </div>
                        <span v-if="tk.qp" class="text-[10px] font-mono font-black truncate max-w-[120px]" :style="{ color: activeAccentHex }">{{ tk.qp }}</span>
                      </div>
                      <div class="text-[10.5px] font-semibold text-slate-400 truncate mt-0.5">
                        {{ [tk.clientName, tk.title || tk.location].filter(Boolean).join(' • ') }}
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div class="sm:col-span-7">
                  <label class="block text-[10px] font-black uppercase tracking-wider mb-1" :style="{ color: activeAccentHex }">Opis dla klienta (widoczny na PDF)</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('offerDescription')"
                    @mouseleave="clearHover('offerDescription')"
                    @focusin="focusedKey = 'offerDescription'"
                    @focusout="focusedKey = ''"
                  >
                    <textarea
                      v-model="form.offerDescription"
                      :readonly="isViewingHistorical"
                      rows="2"
                      placeholder="Opis zakresu prac dla klienta..."
                      class="ocm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none transition-colors block"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('offerDescription')
                      ]"
                    ></textarea>
                    <div v-if="isSwapped('offerDescription')" class="ocm-swap-textarea font-medium" :class="swapThemeClass">
                      <span class="line-clamp-2 whitespace-pre-line flex-1">{{ getPrevText('offerDescription') }}</span>
                      <span class="ocm-ver-pill shrink-0">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-5">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-rose-500 mb-1">Notatka wewnętrzna (tylko rejestr)</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('internalNotes')"
                    @mouseleave="clearHover('internalNotes')"
                    @focusin="focusedKey = 'internalNotes'"
                    @focusout="focusedKey = ''"
                  >
                    <textarea
                      v-model="form.internalNotes"
                      :readonly="isViewingHistorical"
                      rows="2"
                      placeholder="Uwagi robocze niewidoczne na PDF..."
                      class="ocm-input w-full p-2.5 rounded-xl border text-xs font-medium focus:outline-none resize-none transition-colors block"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                        getDiffClass('internalNotes')
                      ]"
                    ></textarea>
                    <div v-if="isSwapped('internalNotes')" class="ocm-swap-textarea font-medium" :class="swapThemeClass">
                      <span class="line-clamp-2 whitespace-pre-line flex-1">{{ getPrevText('internalNotes') }}</span>
                      <span class="ocm-ver-pill shrink-0">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ======================================================== -->
            <!-- SEKCJA 3: KOSZTORYS (ZEBRA + ZIELONY DIFF + HOVER SWAP)  -->
            <!-- ======================================================== -->
            <div
              class="rounded-2xl border p-4 shadow-2xs space-y-3"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                  3. Pozycje kosztorysowe (Netto)
                </span>
                <div v-if="!isViewingHistorical" class="flex items-center gap-1.5 flex-wrap">
                  <button
                    v-if="linkedTicketParts.length > 0"
                    type="button"
                    @click="importPartsFromLinkedTicket"
                    class="px-2.5 py-1 rounded-lg border border-amber-400/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                    title="Dodaj części zapisane w diagnozie powiązanego zgłoszenia"
                  >
                    + Części z diagnozy ({{ linkedTicketParts.length }})
                  </button>

                  <button
                    type="button"
                    @click="addItemRow('manual')"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                    :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200' : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'"
                  >
                    + Własna pozycja
                  </button>
                  <button
                    type="button"
                    @click="addItemRow('catalog_search')"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                    :style="{ borderColor: `${activeAccentHex}45`, backgroundColor: `${activeAccentHex}12`, color: activeAccentHex }"
                  >
                    + Z Magazynu / SKU
                  </button>
                  <button
                    type="button"
                    @click="addItemRow('service')"
                    class="px-3 py-1 rounded-lg text-white text-[10px] font-black uppercase tracking-wider cursor-pointer hover:brightness-95 transition-all"
                    :style="{ backgroundColor: activeAccentHex }"
                  >
                    + Z Cennika
                  </button>
                </div>
              </div>

              <div class="hidden sm:grid grid-cols-12 gap-2 px-2 text-[9.5px] font-black uppercase tracking-wider text-slate-400">
                <div class="col-span-5">Nazwa usługi / części</div>
                <div class="col-span-2 text-center">Ilość</div>
                <div class="col-span-2 text-right">Cena jedn.</div>
                <div class="col-span-2 text-right">Łącznie</div>
                <div class="col-span-1"></div>
              </div>

              <div class="space-y-2">
                <div
                  v-for="(item, idx) in form.items"
                  :key="item.uid"
                  class="p-2.5 sm:p-2 rounded-xl border grid grid-cols-12 gap-2 items-center relative transition-colors"
                  :class="getItemRowContainerClass(idx)"
                >
                  <!-- Nazwa pozycji -->
                  <div
                    class="col-span-11 sm:col-span-5 order-1 relative"
                    @mouseenter="setHover(`it_${idx}_name`)"
                    @mouseleave="clearHover(`it_${idx}_name`)"
                    @focusin="focusedKey = `it_${idx}_name`"
                    @focusout="focusedKey = ''"
                    @mousedown="focusedKey = `it_${idx}_name`"
                  >
                    <select
                      v-if="item.mode === 'service' && !isViewingHistorical"
                      :value="item.name"
                      @change="onPickServiceItem(item, $event.target.value)"
                      class="ocm-input w-full h-8 px-2 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getItemDiffClass(idx, 'name')
                      ]"
                    >
                      <option value="">-- Wybierz z cennika --</option>
                      <option v-for="srv in serviceCatalog" :key="srv.id" :value="srv.name">
                        {{ srv.name }} ({{ formatMoney(srv.unit_price_pln) }})
                      </option>
                      <option v-if="item.name && !serviceCatalog.some(s => s.name === item.name)" :value="item.name">
                        {{ item.name }}
                      </option>
                    </select>

                    <div v-else-if="item.mode === 'catalog_search' && !isViewingHistorical" class="relative" @click.stop>
                      <input
                        v-model="item.name"
                        @focus="activeAutocompleteUid = item.uid"
                        @click.stop="activeAutocompleteUid = item.uid"
                        @input="activeAutocompleteUid = item.uid"
                        type="text"
                        placeholder="Wpisz SKU z magazynu lub nazwę części..."
                        class="ocm-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                        :class="[
                          isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                          getItemDiffClass(idx, 'name')
                        ]"
                      />
                      <div
                        v-if="activeAutocompleteUid === item.uid && getCatalogSuggestions(item.name).length > 0"
                        class="absolute left-0 right-0 top-full mt-1 rounded-xl border shadow-xl z-40 max-h-56 overflow-y-auto creator-scrollbar divide-y"
                        :class="isDark ? 'bg-slate-900 border-slate-700 divide-slate-800' : 'bg-white border-slate-200 divide-slate-100'"
                      >
                        <div
                          v-for="cand in getCatalogSuggestions(item.name)"
                          :key="cand.id"
                          @mousedown.prevent="applyCatalogSuggestion(item, cand)"
                          class="px-3 py-2 cursor-pointer flex items-center justify-between gap-2 text-xs transition-colors"
                          :class="isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-50'"
                        >
                          <div class="min-w-0 flex items-center gap-1.5 flex-wrap">
                            <span
                              class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase tracking-wider border shrink-0"
                              :class="cand.item_type === 'WAREHOUSE_PART'
                                ? 'bg-amber-500/15 text-amber-600 border-amber-400/30'
                                : 'bg-emerald-500/15 text-emerald-600 border-emerald-400/30'"
                            >
                              {{ cand.item_type === 'WAREHOUSE_PART' ? 'MAGAZYN' : 'CENNIK' }}
                            </span>
                            <span v-if="cand.code" class="font-mono font-black" :style="{ color: activeAccentHex }">{{ cand.code }}</span>
                            <span class="font-bold truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">{{ cand.name }}</span>
                          </div>
                          <span class="font-mono font-black shrink-0" :style="{ color: activeAccentHex }">{{ formatMoney(cand.unit_price_pln) }}</span>
                        </div>
                      </div>
                    </div>

                    <input
                      v-else
                      v-model="item.name"
                      :readonly="isViewingHistorical"
                      type="text"
                      placeholder="Nazwa pozycji..."
                      class="ocm-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getItemDiffClass(idx, 'name')
                      ]"
                    />

                    <div v-if="isItemSwapped(idx, 'name')" class="ocm-swap-box h-8 px-2.5 rounded-lg font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getItemPrevText(idx, 'name') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>

                  <!-- Ilość -->
                  <div
                    class="col-span-4 sm:col-span-2 order-3 sm:order-2 relative"
                    @mouseenter="setHover(`it_${idx}_qty`)"
                    @mouseleave="clearHover(`it_${idx}_qty`)"
                    @focusin="focusedKey = `it_${idx}_qty`"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model.number="item.qty"
                      :readonly="isViewingHistorical"
                      type="number"
                      min="0.01"
                      step="any"
                      placeholder="Ilość"
                      class="ocm-input w-full h-8 px-2 rounded-lg border text-xs font-black text-center focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getItemDiffClass(idx, 'qty')
                      ]"
                    />
                    <div v-if="isItemSwapped(idx, 'qty')" class="ocm-swap-box h-8 px-2 rounded-lg font-black justify-center text-center" :class="swapThemeClass">
                      <span>{{ getItemPrevText(idx, 'qty') }}</span>
                    </div>
                  </div>

                  <!-- Cena jedn. netto -->
                  <div
                    class="col-span-4 sm:col-span-2 order-4 sm:order-3 relative"
                    @mouseenter="setHover(`it_${idx}_unitPln`)"
                    @mouseleave="clearHover(`it_${idx}_unitPln`)"
                    @focusin="focusedKey = `it_${idx}_unitPln`"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model.number="item.unitPln"
                      :readonly="isViewingHistorical"
                      type="number"
                      step="0.01"
                      placeholder="Cena zł"
                      class="ocm-input w-full h-8 px-2 rounded-lg border text-xs font-black text-right font-mono focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getItemDiffClass(idx, 'unitPln')
                      ]"
                    />
                    <div v-if="isItemSwapped(idx, 'unitPln')" class="ocm-swap-box h-8 px-2 rounded-lg font-mono font-black justify-end text-right" :class="swapThemeClass">
                      <span class="truncate">{{ getItemPrevText(idx, 'unitPln') }}</span>
                    </div>
                  </div>

                  <!-- Łącznie wiersz -->
                  <div
                    class="col-span-4 sm:col-span-2 order-5 sm:order-4 text-right font-mono font-black text-xs whitespace-nowrap"
                    @mouseenter="setHover(`it_${idx}_totalPln`)"
                    @mouseleave="clearHover(`it_${idx}_totalPln`)"
                  >
                    <span
                      class="inline-grid items-center justify-items-end px-2 py-1 rounded-lg transition-colors"
                      :class="hasItemDiff(idx, 'totalPln')
                        ? [isItemSwapped(idx, 'totalPln') ? swapThemeClass : diffActiveClass, 'cursor-pointer']
                        : (isDark ? 'text-slate-100' : 'text-slate-800')"
                    >
                      <span class="col-start-1 row-start-1 transition-opacity duration-150" :class="isItemSwapped(idx, 'totalPln') ? 'opacity-0' : 'opacity-100'">
                        {{ formatMoney((Number(item.qty) || 0) * (Number(item.unitPln) || 0)) }}
                      </span>
                      <span v-if="hasItemDiff(idx, 'totalPln')" class="col-start-1 row-start-1 transition-opacity duration-150" :class="isItemSwapped(idx, 'totalPln') ? 'opacity-100' : 'opacity-0'">
                        {{ getItemPrevText(idx, 'totalPln') }}
                      </span>
                    </span>
                  </div>

                  <div class="col-span-1 sm:col-span-1 order-2 sm:order-5 text-right">
                    <button
                      v-if="!isViewingHistorical"
                      type="button"
                      @click="removeItemRow(idx)"
                      class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer"
                      title="Usuń pozycję"
                    >✕</button>
                  </div>
                </div>

                <!-- Informacja o pozycjach usuniętych względem poprzedniej wersji -->
                <div
                  v-if="itemComparison.removed.length > 0"
                  class="px-3 py-2 rounded-xl border border-dashed text-[10.5px] font-bold flex items-center gap-2 flex-wrap"
                  :class="isDark ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300' : 'border-emerald-300 bg-emerald-50/70 text-emerald-800'"
                >
                  <span class="uppercase text-[9px] font-black">Usunięte pozycje z v{{ prevVersionNo }}:</span>
                  <span v-for="(remIt, rIdx) in itemComparison.removed" :key="rIdx" class="font-mono line-through opacity-85">
                    {{ remIt.name }} ({{ remIt.qty }} × {{ formatMoney(remIt.unitPln) }})
                  </span>
                </div>
              </div>

              <!-- Pasek podsumowania (z podmianą kwoty Netto / Brutto w miejscu na hoverze) -->
              <div
                class="p-3.5 rounded-xl border flex items-center justify-between flex-wrap gap-3"
                :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}35` }"
              >
                <div
                  class="px-2 py-1 -mx-2 rounded-lg transition-colors"
                  :class="hasDiff('isCollectiveInvoice') ? (isDark ? 'bg-emerald-500/20 border border-emerald-500/45' : 'bg-emerald-100/80 border border-emerald-300') : ''"
                  @mouseenter="setHover('isCollectiveInvoice')"
                  @mouseleave="clearHover('isCollectiveInvoice')"
                >
                  <label class="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    <input type="checkbox" :disabled="isViewingHistorical" v-model="form.isCollectiveInvoice" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>
                      {{ isSwapped('isCollectiveInvoice') ? `W v${prevVersionNo}: ${baselinePrevForm.isCollectiveInvoice ? 'TAK (Zbiorcza)' : 'NIE (Pojedyncza)'}` : 'Rozliczenie w FAKTURZE ZBIORCZEJ' }}
                    </span>
                  </label>
                </div>

                <div
                  class="flex items-center gap-4 px-3 py-1.5 rounded-xl transition-colors"
                  :class="hasTotalDiff ? [hoveredKey === 'totalSummary' ? swapThemeClass : diffActiveClass, 'cursor-pointer'] : ''"
                  @mouseenter="setHover('totalSummary')"
                  @mouseleave="clearHover('totalSummary')"
                >
                  <div class="text-xs font-bold" :class="hasTotalDiff ? '' : 'text-slate-500'">
                    Brutto (23%):
                    <span class="inline-grid justify-items-end font-mono" :class="hasTotalDiff ? '' : (isDark ? 'text-slate-200' : 'text-slate-700')">
                      <span class="col-start-1 row-start-1" :class="hoveredKey === 'totalSummary' && hasTotalDiff ? 'opacity-0' : 'opacity-100'">
                        {{ formatMoney(totalBrutto) }}
                      </span>
                      <span v-if="hasTotalDiff" class="col-start-1 row-start-1" :class="hoveredKey === 'totalSummary' ? 'opacity-100' : 'opacity-0'">
                        {{ formatMoney(prevTotalNetto * 1.23) }}
                      </span>
                    </span>
                  </div>

                  <div class="text-sm font-black" :class="hasTotalDiff ? '' : (isDark ? 'text-white' : 'text-slate-900')">
                    RAZEM NETTO:
                    <span class="inline-grid justify-items-end font-mono ml-1" :style="!hasTotalDiff ? { color: activeAccentHex } : {}">
                      <span class="col-start-1 row-start-1" :class="hoveredKey === 'totalSummary' && hasTotalDiff ? 'opacity-0' : 'opacity-100'">
                        {{ formatMoney(totalNetto) }}
                      </span>
                      <span v-if="hasTotalDiff" class="col-start-1 row-start-1" :class="hoveredKey === 'totalSummary' ? 'opacity-100' : 'opacity-0'">
                        {{ formatMoney(prevTotalNetto) }}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <!-- ======================================================== -->
            <!-- SEKCJA 4: WARUNKI HANDLOWE                               -->
            <!-- ======================================================== -->
            <div
              class="rounded-2xl border p-4 shadow-2xs space-y-3"
              :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
            >
              <div class="text-[11px] font-black uppercase tracking-widest border-b pb-2" :class="isDark ? 'border-slate-800 text-slate-200' : 'border-slate-100 text-slate-700'">
                4. Warunki handlowe i realizacja
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div class="sm:col-span-3">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Termin realizacji</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('executionTerm')"
                    @mouseleave="clearHover('executionTerm')"
                    @focusin="focusedKey = 'executionTerm'"
                    @focusout="focusedKey = ''"
                  >
                    <input
                      v-model="form.executionTerm"
                      :readonly="isViewingHistorical"
                      type="text"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getDiffClass('executionTerm')
                      ]"
                    />
                    <div v-if="isSwapped('executionTerm')" class="ocm-swap-box font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('executionTerm') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-4">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status oferty</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('statusOffer')"
                    @mouseleave="clearHover('statusOffer')"
                    @focusin="focusedKey = 'statusOffer'"
                    @focusout="focusedKey = ''"
                    @mousedown="focusedKey = 'statusOffer'"
                  >
                    <select
                      v-model="form.statusOffer"
                      :disabled="isViewingHistorical"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-black focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        getDiffClass('statusOffer')
                      ]"
                    >
                      <option value="OCZEKUJE NA AKCEPTACJE">WYSŁANA / OCZEKUJE</option>
                      <option value="ZAAKCEPTOWANA">ZAAKCEPTOWANA</option>
                      <option value="PRZYGOTOWANIE">PRZYGOTOWANIE</option>
                    </select>
                    <div v-if="isSwapped('statusOffer')" class="ocm-swap-box font-black" :class="swapThemeClass">
                      <span class="truncate">{{ getPrevText('statusOffer') }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>

                <div class="sm:col-span-5">
                  <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Warunki płatności</label>
                  <div
                    class="relative"
                    @mouseenter="setHover('paymentTerms')"
                    @mouseleave="clearHover('paymentTerms')"
                    @focusin="focusedKey = 'paymentTerms'"
                    @focusout="focusedKey = ''"
                    @mousedown="focusedKey = 'paymentTerms'"
                  >
                    <select
                      v-model="form.paymentPreset"
                      :disabled="isViewingHistorical"
                      class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none"
                      :class="[
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800',
                        hasPaymentDiff ? diffActiveClass : ''
                      ]"
                    >
                      <option v-for="opt in PAYMENT_PRESETS" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
                      <option value="CUSTOM">Własny wpis...</option>
                    </select>
                    <div v-if="hasPaymentDiff && hoveredKey === 'paymentTerms' && focusedKey !== 'paymentTerms'" class="ocm-swap-box font-bold" :class="swapThemeClass">
                      <span class="truncate">{{ prevPaymentTermsText }}</span>
                      <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="form.paymentPreset === 'CUSTOM'"
                class="relative"
                @mouseenter="setHover('paymentCustom')"
                @mouseleave="clearHover('paymentCustom')"
                @focusin="focusedKey = 'paymentCustom'"
                @focusout="focusedKey = ''"
              >
                <input
                  v-model="form.paymentCustom"
                  :readonly="isViewingHistorical"
                  type="text"
                  placeholder="Wpisz własne warunki płatności..."
                  class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-semibold focus:outline-none"
                  :class="[
                    isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-800',
                    hasPaymentDiff ? diffActiveClass : ''
                  ]"
                />
                <div v-if="hasPaymentDiff && hoveredKey === 'paymentCustom' && focusedKey !== 'paymentCustom'" class="ocm-swap-box font-semibold" :class="swapThemeClass">
                  <span class="truncate">{{ prevPaymentTermsText }}</span>
                  <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                </div>
              </div>

              <div class="space-y-1.5">
                <div
                  class="px-2 py-1 -mx-2 rounded-lg w-fit transition-colors"
                  :class="hasFlatRateDiff && !form.includeFlatRate ? diffActiveClass : ''"
                  @mouseenter="setHover('flatRateCheck')"
                  @mouseleave="clearHover('flatRateCheck')"
                >
                  <label class="flex items-center gap-2 text-xs font-extrabold cursor-pointer select-none" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                    <input type="checkbox" :disabled="isViewingHistorical" v-model="form.includeFlatRate" class="rounded" :style="{ accentColor: activeAccentHex }" />
                    <span>
                      {{ hasFlatRateDiff && !form.includeFlatRate && hoveredKey === 'flatRateCheck'
                        ? `W v${prevVersionNo}: Klauzula ryczałtu była włączona`
                        : 'Dołącz klauzulę ryczałtu (900 zł do 1h, +300 zł za każdą kolejną RBH)' }}
                    </span>
                  </label>
                </div>

                <div
                  v-if="form.includeFlatRate"
                  class="relative"
                  @mouseenter="setHover('flatRateTerms')"
                  @mouseleave="clearHover('flatRateTerms')"
                  @focusin="focusedKey = 'flatRateTerms'"
                  @focusout="focusedKey = ''"
                >
                  <textarea
                    v-model="form.flatRateTerms"
                    :readonly="isViewingHistorical"
                    rows="2"
                    class="w-full p-2.5 rounded-xl border text-[11px] font-medium focus:outline-none resize-none block"
                    :class="[
                      isDark ? 'bg-amber-500/10 border-amber-500/30 text-slate-200' : 'bg-amber-50/40 border-amber-200 text-slate-700',
                      hasFlatRateDiff ? diffActiveClass : ''
                    ]"
                  ></textarea>
                  <div v-if="hasFlatRateDiff && hoveredKey === 'flatRateTerms' && focusedKey !== 'flatRateTerms'" class="ocm-swap-textarea font-medium" :class="swapThemeClass">
                    <span class="line-clamp-2 whitespace-pre-line flex-1">{{ prevFlatRateText }}</span>
                    <span class="ocm-ver-pill shrink-0">v{{ prevVersionNo }}</span>
                  </div>
                </div>
              </div>

              <div>
                <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Uwagi dodatkowe na dokumencie PDF</label>
                <div
                  class="relative"
                  @mouseenter="setHover('extraNotes')"
                  @mouseleave="clearHover('extraNotes')"
                  @focusin="focusedKey = 'extraNotes'"
                  @focusout="focusedKey = ''"
                >
                  <input
                    v-model="form.extraNotes"
                    :readonly="isViewingHistorical"
                    type="text"
                    class="ocm-input w-full h-9 px-3 rounded-xl border text-xs font-semibold focus:outline-none"
                    :class="[
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700',
                      getDiffClass('extraNotes')
                    ]"
                  />
                  <div v-if="isSwapped('extraNotes')" class="ocm-swap-box font-semibold" :class="swapThemeClass">
                    <span class="truncate">{{ getPrevText('extraNotes') }}</span>
                    <span class="ocm-ver-pill">v{{ prevVersionNo }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- PRAWA KOLUMNA: PODGLĄD DOKUMENTU -->
          <div
            class="lg:col-span-5 flex-1 lg:flex-initial flex-col rounded-2xl border shadow-2xs overflow-hidden min-h-0 lg:min-h-[380px]"
            :class="[
              mobileCreatorTab !== 'PREVIEW' ? 'hidden lg:flex' : 'flex',
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'
            ]"
          >
            <div
              class="px-4 py-3 border-b flex items-center justify-between gap-2 shrink-0"
              :class="isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-100 bg-slate-50/70'"
            >
              <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
                Weryfikacja dokumentu PDF {{ isViewingHistorical ? `(v${viewingVersionNo})` : '' }}
              </span>

              <button
                type="button"
                :disabled="isGeneratingPreview"
                @click="handleGeneratePreview"
                class="px-3.5 py-1.5 rounded-xl border-2 text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
                :style="{ borderColor: activeAccentHex, color: activeAccentHex }"
              >
                <svg class="w-3.5 h-3.5" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                <span>{{ isGeneratingPreview ? 'Generowanie...' : 'Generuj podgląd PDF' }}</span>
              </button>
            </div>

            <div
              class="flex-1 relative overflow-hidden flex items-center justify-center"
              :class="isDark ? 'bg-slate-950/70' : 'bg-slate-100/70'"
            >
              <div v-if="isGeneratingPreview" class="text-center text-xs font-bold text-slate-400 animate-pulse">
                Renderowanie podglądu oferty PDF...
              </div>

              <iframe
                v-else-if="previewMode === 'pdf' && previewPdfSrc"
                :src="previewPdfSrc"
                class="w-full h-full border-0"
              ></iframe>

              <iframe
                v-else-if="previewMode === 'html' && previewHtmlDoc"
                :srcdoc="previewHtmlDoc"
                class="w-full h-full border-0 bg-white"
              ></iframe>

              <div v-else class="text-center px-8 py-6 max-w-sm space-y-2">
                <svg class="w-12 h-12 text-slate-400/50 mx-auto" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
                <div class="text-xs font-extrabold text-slate-500">Kliknij „Generuj podgląd PDF”</div>
                <p class="text-[11px] text-slate-400 leading-relaxed">
                  Sprawdzisz tutaj układ tabeli cenowej, wybranego zakresu oraz danych nabywcy przed zapisaniem dokumentu na Dysku Google.
                </p>
                <p v-if="previewError" class="text-[11px] font-bold text-rose-500 pt-1">{{ previewError }}</p>
              </div>
            </div>
          </div>

        </div>

        <!-- ============================================================ -->
        <!-- STOPKA (ROZDZIELONY ZAPIS SZKICU, OFERTY OES I PLIKU PDF)    -->
        <!-- ============================================================ -->
        <div
          class="px-3.5 sm:px-6 py-3 sm:py-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 shrink-0"
          :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          style="padding-bottom: max(0.875rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="hidden md:block text-xs font-bold text-slate-400">
            <template v-if="isViewingHistorical">
              Tryb podglądu wersji <strong>v{{ viewingVersionNo }}</strong> — kliknij „Przywróć do edycji”, aby zapisać na jej bazie nową wersję.
            </template>
            <template v-else-if="hasAnyValidQp">
              Plik PDF trafi automatycznie do teczki <span class="font-mono" :class="isDark ? 'text-slate-300' : 'text-slate-600'">Stacje / {{ primaryFirstQp }} / Oferty</span>.
            </template>
            <template v-else-if="form.scopeType !== 'STATION'">
              Tryb zakresu: <strong :class="isDark ? 'text-slate-200' : 'text-slate-700'">{{ getScopeLabelById(form.scopeType) }}</strong> — plik PDF trafi do Teczki Sprawy na Dysku Google.
            </template>
            <template v-else>
              Oferta bez przypisanego numeru QP — stację QP możesz dopisać w dowolnym momencie później.
            </template>
          </div>

          <div class="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto sm:ml-auto justify-end flex-wrap">
            <button
              type="button"
              @click="emit('close')"
              class="px-3.5 sm:px-4 py-2.5 rounded-xl border text-[11px] sm:text-xs font-extrabold uppercase tracking-wider cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-300' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'"
            >
              {{ isViewingHistorical ? 'Zamknij' : 'Anuluj' }}
            </button>

            <template v-if="isViewingHistorical">
              <button
                v-if="auth.offerPermissions.canEdit && activeInspectedNode"
                type="button"
                @click="emit('delete-version', { offer: parentOfferRef, version: activeInspectedNode })"
                class="px-3.5 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-[11px] sm:text-xs font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                Usuń v{{ viewingVersionNo }}
              </button>
              <button
                type="button"
                @click="restoreHistoricalVersionToEdit"
                class="px-4 sm:px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-md cursor-pointer transition-all"
              >
                Przywróć v{{ viewingVersionNo }}
              </button>
            </template>

            <template v-else>
              <button
                v-if="!existingHasAssignedNumber"
                type="button"
                :disabled="isSubmitting"
                @click="handleSave('draft')"
                class="px-3.5 py-2.5 rounded-xl border text-[11px] sm:text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
                :class="isDark
                  ? 'border-amber-500/40 bg-amber-500/15 hover:bg-amber-500 hover:text-white text-amber-300'
                  : 'border-amber-300 bg-amber-50 hover:bg-amber-500 hover:text-white text-amber-800'"
                title="Zapisz jako szkic roboczy (PRZYGOTOWANIE) bez nadawania numeru OES"
              >
                Zapisz szkic
              </button>

              <button
                type="button"
                :disabled="isSubmitting"
                @click="handleSave('oes')"
                class="px-3.5 sm:px-4 py-2.5 rounded-xl border text-[11px] sm:text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50 transition-colors"
                :class="isDark ? 'border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200' : 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'"
                title="Zapisz ofertę z numerem OES bez generowania pliku PDF"
              >
                {{ existingHasAssignedNumber ? (createNewVersionOnSave ? `Zapisz jako v${currentEditingVersionNo + 1}` : 'Zapisz zmiany') : 'Zapisz OES' }}
              </button>

              <button
                type="button"
                :disabled="isSubmitting"
                @click="handleSave('pdf')"
                class="flex-1 sm:flex-initial px-4 sm:px-6 py-2.5 rounded-xl text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer disabled:opacity-50 hover:brightness-95 transition-all"
                :style="{ backgroundColor: createNewVersionOnSave ? '#059669' : activeAccentHex }"
              >
                <svg class="w-4 h-4 shrink-0" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><path d="M20 6 9 17l-5-5"/></svg>
                <span class="truncate">
                  {{ isSubmitting ? 'Generowanie...' : (createNewVersionOnSave ? `Zapisz v${currentEditingVersionNo + 1} i generuj PDF` : 'Zapisz i generuj PDF') }}
                </span>
              </button>
            </template>
          </div>
        </div>

        <!-- MODAL POTWIERDZENIA WYSTAWIENIA OFERTY KOMERCYJNEJ DLA STACJI NA GWARANCJI EEP / UMOWIE -->
        <div
          v-if="showOfferWarrantyConfirmModal"
          class="fixed inset-0 z-[37500] bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
          @click.self="showOfferWarrantyConfirmModal = false"
        >
          <div
            class="w-full max-w-lg rounded-3xl border-2 border-amber-500 p-5 sm:p-6 shadow-2xl space-y-4"
            :class="isDark ? 'bg-slate-900 text-slate-100' : 'bg-white text-slate-800'"
          >
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-2xl bg-amber-500 text-white font-black text-lg flex items-center justify-center shrink-0">!</div>
              <div class="space-y-1">
                <h4 class="text-xs sm:text-sm font-black uppercase tracking-wider text-amber-500">
                  Stacja na gwarancji EEP / umowie — czy na pewno wystawiasz ofertę komercyjną?
                </h4>
                <p class="text-xs font-medium leading-relaxed" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                  Stacja <strong class="font-mono font-black">{{ protectedOfferStations.map(s => s.qp).join(', ') }}</strong> posiada aktywną ochronę
                  ({{ protectedOfferStations[0]?.serviceProfile.warranty.isOnEepWarranty ? protectedOfferStations[0]?.serviceProfile.warranty.badgeLabel : protectedOfferStations[0]?.serviceProfile.trybObslugi || 'Aktywna umowa' }}),
                  a pole <strong>Wyjątek przy zgłoszeniu</strong> nie zmienia trybu rozliczenia.
                </p>
              </div>
            </div>

            <div class="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                @click="showOfferWarrantyConfirmModal = false"
                class="px-4 py-2 rounded-xl border text-xs font-extrabold uppercase tracking-wider cursor-pointer"
                :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
              >
                Wróć i wybierz wyjątek
              </button>
              <button
                type="button"
                @click="confirmWarrantyOverrideAndSaveOffer"
                class="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer"
              >
                Tak, wystaw ofertę komercyjną
              </button>
            </div>
          </div>
        </div>

        <!-- WEWNĘTRZNY TOAST MODALA -->
        <div
          v-show="localToast.show"
          class="fixed bottom-6 left-1/2 -translate-x-1/2 z-[2600] max-w-[92vw] text-white px-6 py-3 rounded-full shadow-xl flex items-center gap-2.5 border border-white/15 pointer-events-none"
          :style="{ backgroundColor: activeAccentHex }"
        >
          <span class="text-xs font-black uppercase tracking-widest">{{ localToast.msg }}</span>
        </div>

      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useOffersStore } from '../stores/useOffersStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useGroupTicketsStore } from '../stores/useGroupTicketsStore'
import { useStationsStore } from '../stores/useStationsStore'
import { useTheme } from '../composables/useTheme'
import { useModalIntelligence, isNoBillingExceptionSelected } from '../composables/useModalIntelligence'
import { formatAccountName } from '../composables/userFormat'
import { parseOfferSnapshotSafe, normalizeOfferDateIso, formatOfferDatePl, isAlreadyInitializedOffer } from '../composables/offerVersioning'

const DEFAULT_FLAT_RATE = 'Oferta obejmuje ryczałt za wykonanie usługi w kwocie 900 zł (przy czasie pracy do 1 godz.). W przypadku przekroczenia tego czasu, za każdą kolejną rozpoczętą roboczogodzinę (RBH) doliczana jest opłata 300 zł. Wycena dotyczy wyłącznie wskazanego zakresu prac – prace dodatkowe wymagają odrębnych ustaleń.'

const PAYMENT_PRESETS = [
  {
    label: 'Przelew 14 dni po wykonaniu prac',
    value: 'Kwota płatna przelewem w terminie 14 dni od daty wystawienia faktury końcowej po wykonaniu prac.'
  },
  {
    label: 'Przedpłata 100% proforma',
    value: 'Kwota płatna w formie przedpłaty (100% wartości zamówienia) na podstawie faktury proforma, przed rozpoczęciem realizacji prac.'
  }
]

const props = defineProps({
  show: { type: Boolean, default: false },
  initialOffer: { type: Object, default: null },
  isCopy: { type: Boolean, default: false },
  prefillTicket: { type: Object, default: null }
})

const emit = defineEmits(['close', 'saved', 'delete-version', 'open-merge'])

const store = useOffersStore()
const auth = useAuthStore()
const settingsStore = useSettingsStore()
const gtStore = useGroupTicketsStore()
const stationsStore = useStationsStore()
const { isDark, primaryColor } = useTheme()
const {
  ensureReferenceData,
  chargerModelSuggestions,
  suggestClients,
  findClientByName,
  suggestStations,
  findStationByQp,
  suggestTickets,
  findTicketByCode,
  broadcastClientUpdate,
  systemDictionaries
} = useModalIntelligence()

const localToast = ref({ show: false, msg: '' })
const notifyLocal = (msg, ms = 2500) => {
  localToast.value = { show: true, msg }
  setTimeout(() => { localToast.value.show = false }, ms)
}

const activeAccentHex = computed(() => {
  if (!auth.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({ '--ocm-accent': activeAccentHex.value }))

let uidCounter = 1
const nextUid = () => `uid_${Date.now()}_${uidCounter++}`

const form = ref({
  id: '',
  seqNum: 0,
  offerNumber: '',
  offerDate: '',
  validUntil: '14 dni',
  author: '',
  clientId: '',
  clientName: '',
  clientNip: '',
  clientAddress: '',
  clientContact: '',
  scopeType: 'STATION',
  wyjatekPrzyZgloszeniu: '',
  stations: [],
  projectName: '',
  eepOrder: '',
  ticketIds: '',
  ticketModule: '',
  offerDescription: '',
  internalNotes: '',
  items: [],
  isCollectiveInvoice: false,
  executionTerm: '14 dni',
  statusOffer: 'OCZEKUJE NA AKCEPTACJE',
  paymentPreset: PAYMENT_PRESETS[0].value,
  paymentCustom: '',
  includeFlatRate: true,
  flatRateTerms: DEFAULT_FLAT_RATE,
  extraNotes: 'Brak.'
})

// ============================================================================
// STANY OSI WERSJI ORAZ PODMIANY ZAWARTOŚCI PÓL NA HOVERZE (BEZ DYMKÓW)
// ============================================================================
const parentOfferRef = ref(null)
const versionChain = ref([])
const selectedVersionId = ref('')
const isViewingHistorical = ref(false)
const viewingVersionNo = ref(1)
const prevVersionNo = ref(null)
const rawBaselinePrevForm = ref(null)
const showVersionDiffInEdit = ref(false)
const createNewVersionOnSave = ref(false)

const currentEditingVersionNo = computed(() =>
  Number(parentOfferRef.value?.current_version_no) || ((parentOfferRef.value?.versions?.length || 0) + 1)
)

// Zielone/czerwone porównanie pól działa tylko w podglądzie historii, przy jawnym porównaniu lub podczas tworzenia nowej wersji
const baselinePrevForm = computed(() => {
  if (isViewingHistorical.value) return rawBaselinePrevForm.value
  if (createNewVersionOnSave.value || showVersionDiffInEdit.value) return rawBaselinePrevForm.value
  return null
})

const hoveredKey = ref('')
const focusedKey = ref('')

const setHover = (key) => { hoveredKey.value = key }
const clearHover = (key) => { if (hoveredKey.value === key) hoveredKey.value = '' }

const activeInspectedNode = computed(() =>
  versionChain.value.find(n => n.version_id === selectedVersionId.value) || null
)

const diffActiveClass = computed(() =>
  isDark.value ? 'ocm-diff-green-dark' : 'ocm-diff-green-light'
)

const swapThemeClass = computed(() =>
  isDark.value ? 'ocm-diff-red-dark' : 'ocm-diff-red-light'
)

const normStr = (v) => String(v === null || v === undefined ? '' : v).replace(/\r\n/g, '\n').trim()

const formatShortDateTime = (raw) => {
  const d = new Date(raw)
  if (isNaN(d.getTime())) return String(raw || '').slice(0, 16)
  return d.toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// Normalizuje dowolny rekord oferty lub węzeł historyczny do struktury formularza (z obsługą 5 typów zakresu)
const normalizeRecordToFormModel = (rec, pre = null, allowLookupFill = false) => {
  const snap = parseOfferSnapshotSafe(rec?.snapshot || rec?.snapshot_json)
  const defaultAuthor = formatAccountName(auth.user?.username || auth.user?.email) || 'Biuro EKOEN'

  const resolvedScopeType = rec
    ? store.resolveOfferScopeType(rec)
    : (pre?.scope_type ? String(pre.scope_type).toUpperCase() : 'STATION')
  const isStationMode = resolvedScopeType === 'STATION'

  let clientName = snap?.clientName || rec?.client_name || pre?.client_name || ''
  const stationsList = []

  const extractedPairs = store.extractOfferStationsPairs(
    rec || pre || {},
    allowLookupFill && isStationMode ? findStationByQp : null
  )

  extractedPairs.forEach(p => {
    const dbSt = allowLookupFill && isStationMode && p.qp ? findStationByQp(p.qp) : null
    if (!clientName && dbSt?.clientName) clientName = dbSt.clientName
    stationsList.push({
      uid: nextUid(),
      qp: p.qp && p.qp !== '-' ? p.qp : '',
      location: p.location && p.location !== '-' ? p.location : (dbSt?.location || ''),
      model: p.model && p.model !== '-' ? p.model : (dbSt?.model && dbSt.model !== '-' ? dbSt.model : '')
    })
  })

  if (stationsList.length === 0) {
    stationsList.push({ uid: nextUid(), qp: '', location: '', model: '' })
  }

  const itemsList = []
  if (snap?.items && snap.items.length > 0) {
    snap.items.forEach(it => {
      const q = Number(it.qty) || 1
      const u = it.unitPln != null ? Number(it.unitPln) : ((Number(it.totalPln) || 0) / q)
      itemsList.push({ uid: nextUid(), mode: 'manual', name: it.name || '', qty: q, unitPln: u })
    })
  } else if (rec && (Number(rec.total_netto) || 0) > 0) {
    itemsList.push({
      uid: nextUid(),
      mode: 'manual',
      name: rec.project_name || rec.description || 'Usługa serwisowa',
      qty: 1,
      unitPln: Number(rec.total_netto) || 0
    })
  } else {
    itemsList.push({ uid: nextUid(), mode: 'service', name: '', qty: 1, unitPln: 0 })
  }

  let paymentPreset = PAYMENT_PRESETS[0].value
  let paymentCustom = ''
  const savedPay = snap?.paymentTerms || ''
  if (savedPay) {
    if (PAYMENT_PRESETS.some(p => p.value === savedPay)) paymentPreset = savedPay
    else { paymentPreset = 'CUSTOM'; paymentCustom = savedPay }
  }

  const hasSavedFlatRate = snap ? Boolean(snap.flatRateTerms) : true

  return {
    id: rec?.id || '',
    seqNum: Number(rec?.seq_num) || 0,
    offerNumber: snap?.offerNumber || (rec?.offer_number && rec.offer_number !== '-' ? rec.offer_number : ''),
    offerDate: normalizeOfferDateIso(snap?.offerDate || rec?.offer_date) || (store.today || new Date().toISOString().split('T')[0]),
    validUntil: snap?.validUntil || rec?.valid_until || '14 dni',
    author: formatAccountName(snap?.author || rec?.author) || defaultAuthor,
    clientId: rec?.client_id || '',
    clientName,
    clientNip: snap?.clientNip || rec?.client_nip || pre?.clientNip || '',
    clientAddress: snap?.clientAddress || rec?.client_address || pre?.clientAddress || '',
    clientContact: snap?.clientContact || rec?.client_contact || pre?.clientContact || '',
    scopeType: resolvedScopeType,
    wyjatekPrzyZgloszeniu: String(
      rec?.wyjatek_przy_zgloszeniu ||
      snap?.wyjatekPrzyZgloszeniu ||
      pre?.wyjatek_przy_zgloszeniu ||
      systemDictionaries.value?.wyjatek_przy_zgloszeniu?.[0] ||
      'Brak (zgodnie z kartą stacji)'
    ).trim(),
    stations: stationsList,
    projectName: snap?.projectName || rec?.project_name || pre?.project_name || '',
    eepOrder: snap?.eepOrder || rec?.eep_order || pre?.eep_order || '',
    ticketIds: rec?.ticket_ids || pre?.ticket_ids || '',
    ticketModule: rec?.ticket_module || pre?.ticket_module || '',
    offerDescription: snap?.offerDescription || rec?.description || pre?.description || '',
    internalNotes: snap?.internalNotes || rec?.internal_notes || pre?.internal_notes || '',
    items: itemsList,
    isCollectiveInvoice: Boolean(snap?.isCollectiveInvoice ?? rec?.is_collective),
    executionTerm: snap?.executionTerm || '14 dni',
    statusOffer: (rec?.status_offer && rec.status_offer !== 'PRZYGOTOWANIE')
      ? rec.status_offer
      : 'OCZEKUJE NA AKCEPTACJE',
    paymentPreset,
    paymentCustom,
    includeFlatRate: hasSavedFlatRate,
    flatRateTerms: snap?.flatRateTerms || DEFAULT_FLAT_RATE,
    extraNotes: snap?.extraNotes || 'Brak.'
  }
}

// --- PORÓWNYWANIE PÓL SKALARNYCH, STACJI ORAZ POZYCJI KOSZTORYSU ---
const hasDiff = (fieldKey) => {
  if (!baselinePrevForm.value) return false
  if (fieldKey === 'isCollectiveInvoice') {
    return Boolean(form.value.isCollectiveInvoice) !== Boolean(baselinePrevForm.value.isCollectiveInvoice)
  }
  return normStr(form.value[fieldKey]) !== normStr(baselinePrevForm.value[fieldKey])
}

const getDiffClass = (fieldKey) => (hasDiff(fieldKey) ? diffActiveClass.value : '')

const isSwapped = (fieldKey) =>
  hasDiff(fieldKey) && hoveredKey.value === fieldKey && focusedKey.value !== fieldKey

const getPrevText = (fieldKey) => {
  if (!baselinePrevForm.value) return '-'
  if (fieldKey === 'offerDate') {
    return formatOfferDatePl(baselinePrevForm.value.offerDate) || '-'
  }
  const raw = normStr(baselinePrevForm.value[fieldKey])
  return raw !== '' && raw !== '-' ? raw : '-'
}

const resolvePaymentText = (f) =>
  f.paymentPreset === 'CUSTOM' ? normStr(f.paymentCustom) : normStr(f.paymentPreset)

const hasPaymentDiff = computed(() =>
  Boolean(baselinePrevForm.value && resolvePaymentText(form.value) !== resolvePaymentText(baselinePrevForm.value))
)

const prevPaymentTermsText = computed(() => {
  if (!baselinePrevForm.value) return '-'
  const raw = resolvePaymentText(baselinePrevForm.value)
  const hit = PAYMENT_PRESETS.find(p => p.value === raw)
  return hit ? hit.label : (raw || '-')
})

const resolveFlatRateText = (f) => (f.includeFlatRate ? normStr(f.flatRateTerms) : '')

const hasFlatRateDiff = computed(() =>
  Boolean(baselinePrevForm.value && resolveFlatRateText(form.value) !== resolveFlatRateText(baselinePrevForm.value))
)

const prevFlatRateText = computed(() => {
  if (!baselinePrevForm.value) return '-'
  const raw = resolveFlatRateText(baselinePrevForm.value)
  return raw || '-'
})

// Dopasowanie i porównanie wierszy stacji QP
const stationComparison = computed(() => {
  if (!baselinePrevForm.value) return { byIdx: {}, removed: [] }
  const prevList = (baselinePrevForm.value.stations || []).filter(s => normStr(s.qp) || normStr(s.location))

  const byIdx = {}
  const usedPrev = new Set()

  ;(form.value.stations || []).forEach((st, idx) => {
    if (!normStr(st.qp) && !normStr(st.location) && prevList.length === 0) return
    const curQp = normStr(st.qp).toUpperCase()
    let pIdx = prevList.findIndex((ps, i) => !usedPrev.has(i) && curQp && normStr(ps.qp).toUpperCase() === curQp)
    if (pIdx === -1 && idx < prevList.length && !usedPrev.has(idx)) pIdx = idx

    if (pIdx === -1) {
      byIdx[idx] = {
        isAdded: true,
        qp: { changed: true, prev: '-' },
        location: { changed: true, prev: '-' },
        model: { changed: true, prev: '-' }
      }
      return
    }

    usedPrev.add(pIdx)
    const pst = prevList[pIdx]
    byIdx[idx] = {
      isAdded: false,
      qp: { changed: normStr(st.qp) !== normStr(pst.qp), prev: normStr(pst.qp) || '-' },
      location: { changed: normStr(st.location) !== normStr(pst.location), prev: normStr(pst.location) || '-' },
      model: { changed: normStr(st.model) !== normStr(pst.model), prev: normStr(pst.model) || '-' }
    }
  })

  const removed = prevList.filter((_, i) => !usedPrev.has(i))
  return { byIdx, removed }
})

const hasStationDiff = (idx, field) => Boolean(stationComparison.value.byIdx[idx]?.[field]?.changed)
const getStationDiffClass = (idx, field) => (hasStationDiff(idx, field) ? diffActiveClass.value : '')
const isStationSwapped = (idx, field) => {
  const k = `st_${idx}_${field}`
  return hasStationDiff(idx, field) && hoveredKey.value === k && focusedKey.value !== k
}
const getStationPrevText = (idx, field) => stationComparison.value.byIdx[idx]?.[field]?.prev || '—'

// Dopasowanie i porównanie pozycji kosztorysowych (3-etapowe: nazwa -> indeks -> nowa pozycja)
const itemComparison = computed(() => {
  if (!baselinePrevForm.value) return { byIdx: {}, removed: [] }
  const curItems = form.value.items || []
  const prevItems = (baselinePrevForm.value.items || []).filter(it => normStr(it.name) || (Number(it.unitPln) || 0) > 0)

  const byIdx = {}
  const usedPrev = new Set()
  const matchedPrevForCur = new Array(curItems.length).fill(-1)

  // Krok 1: Dopasowanie po identycznej nazwie pozycji
  curItems.forEach((cit, cIdx) => {
    const cName = normStr(cit.name).toLowerCase()
    if (!cName) return
    const exactIdx = prevItems.findIndex((pit, pIdx) => !usedPrev.has(pIdx) && normStr(pit.name).toLowerCase() === cName)
    if (exactIdx !== -1) {
      usedPrev.add(exactIdx)
      matchedPrevForCur[cIdx] = exactIdx
    }
  })

  // Krok 2: Dopasowanie po pozycji wiersza (gdy zmieniono nazwę usługi/części w istniejącym wierszu)
  curItems.forEach((cit, cIdx) => {
    if (matchedPrevForCur[cIdx] !== -1) return
    if (!normStr(cit.name) && !(Number(cit.unitPln) || 0)) return
    if (cIdx < prevItems.length && !usedPrev.has(cIdx)) {
      usedPrev.add(cIdx)
      matchedPrevForCur[cIdx] = cIdx
    }
  })

  // Krok 3: Wyliczenie różnic dla każdego pola wiersza
  curItems.forEach((cit, cIdx) => {
    const hasContent = Boolean(normStr(cit.name) || (Number(cit.unitPln) || 0) > 0)
    if (!hasContent && prevItems.length === 0) return

    const pIdx = matchedPrevForCur[cIdx]
    if (pIdx === -1) {
      if (!hasContent) return
      byIdx[cIdx] = {
        isAdded: true,
        anyChanged: true,
        name: { changed: true, prev: '-' },
        qty: { changed: true, prev: '-' },
        unitPln: { changed: true, prev: '-' },
        totalPln: { changed: true, prev: '-' }
      }
      return
    }

    const pit = prevItems[pIdx]
    const cQty = Number(cit.qty) || 0
    const pQty = Number(pit.qty) || 0
    const cUnit = Math.round((Number(cit.unitPln) || 0) * 100) / 100
    const pUnit = Math.round((Number(pit.unitPln) || 0) * 100) / 100
    const cTot = Math.round(cQty * cUnit * 100) / 100
    const pTot = Math.round(pQty * pUnit * 100) / 100
    const nameChanged = normStr(cit.name) !== normStr(pit.name)

    byIdx[cIdx] = {
      isAdded: false,
      anyChanged: nameChanged || cQty !== pQty || cUnit !== pUnit || cTot !== pTot,
      name: { changed: nameChanged, prev: normStr(pit.name) || '— puste —' },
      qty: { changed: cQty !== pQty, prev: String(pQty) },
      unitPln: { changed: cUnit !== pUnit, prev: formatMoney(pUnit) },
      totalPln: { changed: cTot !== pTot, prev: formatMoney(pTot) }
    }
  })

  const removed = prevItems.filter((_, i) => !usedPrev.has(i))
  return { byIdx, removed }
})

const hasItemDiff = (idx, field) => Boolean(itemComparison.value.byIdx[idx]?.[field]?.changed)
const getItemDiffClass = (idx, field) => (hasItemDiff(idx, field) ? diffActiveClass.value : '')
const isItemSwapped = (idx, field) => {
  const k = `it_${idx}_${field}`
  return hasItemDiff(idx, field) && hoveredKey.value === k && focusedKey.value !== k
}
const getItemPrevText = (idx, field) => itemComparison.value.byIdx[idx]?.[field]?.prev || '—'

const getItemRowContainerClass = (idx) => {
  if (itemComparison.value.byIdx[idx]?.isAdded) {
    return isDark.value
      ? 'bg-emerald-950/35 border-emerald-500/45'
      : 'bg-emerald-50/70 border-emerald-300'
  }
  if (isDark.value) {
    return idx % 2 === 0 ? 'bg-slate-950/65 border-slate-800' : 'bg-slate-800/75 border-slate-700'
  }
  return idx % 2 === 0 ? 'bg-slate-50/70 border-slate-200/90' : 'bg-slate-200/55 border-slate-300/80'
}

const totalNetto = computed(() =>
  (form.value.items || []).reduce((sum, it) => sum + ((Number(it.qty) || 0) * (Number(it.unitPln) || 0)), 0)
)

const totalBrutto = computed(() => totalNetto.value * 1.23)

const prevTotalNetto = computed(() => {
  if (!baselinePrevForm.value) return 0
  return (baselinePrevForm.value.items || []).reduce((sum, it) => sum + ((Number(it.qty) || 0) * (Number(it.unitPln) || 0)), 0)
})

const hasTotalDiff = computed(() =>
  Boolean(baselinePrevForm.value && Math.round(totalNetto.value * 100) !== Math.round(prevTotalNetto.value * 100))
)

const changedFieldsCount = computed(() => {
  if (!baselinePrevForm.value) return 0
  const scalarKeys = [
    'offerNumber', 'offerDate', 'validUntil', 'clientName', 'clientNip',
    'author', 'clientAddress', 'clientContact', 'scopeType', 'projectName', 'eepOrder',
    'ticketIds', 'offerDescription', 'internalNotes', 'isCollectiveInvoice',
    'executionTerm', 'statusOffer', 'extraNotes'
  ]
  let cnt = scalarKeys.filter(k => hasDiff(k)).length
  if (hasPaymentDiff.value) cnt++
  if (hasFlatRateDiff.value) cnt++
  Object.values(stationComparison.value.byIdx).forEach(st => {
    if (st.qp.changed || st.location.changed || st.model.changed) cnt++
  })
  cnt += stationComparison.value.removed.length
  Object.values(itemComparison.value.byIdx).forEach(it => {
    if (it.anyChanged) cnt++
  })
  cnt += itemComparison.value.removed.length
  return cnt
})

// ============================================================================
// POZOSTAŁA LOGIKA KREATORA OFERT + 5 TYPÓW ZAKRESU + ZAPIS SZKICU / OES / PDF
// ============================================================================
const isEditingExisting = ref(false)
const existingHasAssignedNumber = ref(false)
const autoBumpRevisionOnSave = ref(false)
const manualNumberEdited = ref(false)
const assignNewNumberFlag = ref(true)
const clientAutoFilled = ref(false)

const showPasteStations = ref(false)
const pasteStationsRaw = ref('')
const activeAutocompleteUid = ref('')
const activeStationUid = ref('')
const showClientDropdown = ref(false)
const showTicketDropdown = ref(false)

const mobileCreatorTab = ref('FORM')
const isGeneratingPreview = ref(false)
const isSubmitting = ref(false)
const previewMode = ref('')
const previewPdfSrc = ref('')
const previewHtmlDoc = ref('')
const previewError = ref('')

const switchToMobilePreview = () => {
  mobileCreatorTab.value = 'PREVIEW'
  if (!previewMode.value && form.value.clientName.trim() && !isGeneratingPreview.value) {
    handleGeneratePreview()
  }
}

const closePopovers = () => {
  activeAutocompleteUid.value = ''
  activeStationUid.value = ''
  showClientDropdown.value = false
  showTicketDropdown.value = false
}

const scopeOptions = computed(() => store.OFFER_SCOPE_TYPES || [
  { id: 'STATION', label: 'Stacje QP', col1Label: 'Numer QP', col2Label: 'Lokalizacja stacji', col3Label: 'Model ładowarki' },
  { id: 'CLIENT_LOCATION', label: 'Lokalizacja klienta', col1Label: 'Obiekt / Miejscowość', col2Label: 'Adres / Miejsce prac', col3Label: 'Szczegóły' },
  { id: 'MODEL', label: 'Model / Sprzęt', col1Label: 'Model / Urządzenie', col2Label: 'Lokalizacja / Dostawa', col3Label: 'Ilość / Wersja' },
  { id: 'BULK_ACTION', label: 'Masowa akcja', col1Label: 'Etap / Zakres akcji', col2Label: 'Obszar / Region', col3Label: 'Model / Szczegóły' },
  { id: 'OTHER', label: 'Inne / Części', col1Label: 'Dotyczy (np. Części)', col2Label: 'Miejsce dostawy / Opis', col3Label: 'Uwagi' }
])

const getScopeLabelById = (typeId) =>
  scopeOptions.value.find(s => s.id === typeId)?.label || 'Stacje QP'

const activeScopeMeta = computed(() => {
  const sc = form.value.scopeType || 'STATION'
  if (sc === 'CLIENT_LOCATION') {
    return {
      id: 'CLIENT_LOCATION',
      addBtnLabel: '+ Lokalizacja',
      col1Label: 'Obiekt / Miejscowość',
      col2Label: 'Adres / Miejsce prac',
      col3Label: 'Szczegóły',
      col1Placeholder: 'np. Gruczno / Zajezdnia MPK / Baza...',
      col2Placeholder: 'Adres lub miejsce wykonania prac',
      col3Placeholder: 'Szczegóły / Uwagi'
    }
  }
  if (sc === 'MODEL') {
    return {
      id: 'MODEL',
      addBtnLabel: '+ Urządzenie',
      col1Label: 'Model / Urządzenie',
      col2Label: 'Lokalizacja / Dostawa',
      col3Label: 'Ilość / Wersja',
      col1Placeholder: 'np. Axon Easy 180 / Mobilka / SPM1B',
      col2Placeholder: 'Lokalizacja / Miejsce dostawy',
      col3Placeholder: 'Ilość / Konfiguracja'
    }
  }
  if (sc === 'BULK_ACTION') {
    return {
      id: 'BULK_ACTION',
      addBtnLabel: '+ Etap akcji',
      col1Label: 'Etap / Zakres akcji',
      col2Label: 'Obszar / Region',
      col3Label: 'Modele / Szczegóły',
      col1Placeholder: 'np. Etap I — 4 stacje / Przegląd sieci',
      col2Placeholder: 'Obszar / Kraj / Region (np. Polska)',
      col3Placeholder: 'Modele / Szczegóły'
    }
  }
  if (sc === 'OTHER') {
    return {
      id: 'OTHER',
      addBtnLabel: '+ Pozycja zakresu',
      col1Label: 'Dotyczy (np. Części)',
      col2Label: 'Miejsce dostawy / Opis',
      col3Label: 'Uwagi',
      col1Placeholder: 'np. Części zamienne / Wysyłka / Custom',
      col2Placeholder: 'Miejsce dostawy / Dodatkowy opis',
      col3Placeholder: 'Uwagi (opcjonalnie)'
    }
  }
  return {
    id: 'STATION',
    addBtnLabel: '+ Stacja',
    col1Label: 'Numer QP (opcjonalnie)',
    col2Label: 'Lokalizacja stacji',
    col3Label: 'Model ładowarki',
    col1Placeholder: 'Brak QP (opcjonalnie)',
    col2Placeholder: 'Lokalizacja stacji (Miasto, ulica)',
    col3Placeholder: 'np. Axon Easy 180'
  }
})

const modalHeading = computed(() => {
  if (props.isCopy && props.initialOffer) return 'Nowa Oferta na bazie poprzedniej'
  if (isViewingHistorical.value) return `Wersja historyczna v${viewingVersionNo.value}`
  if (isEditingExisting.value) return existingHasAssignedNumber.value ? 'Edycja Oferty Handlowej' : 'Wycena Szkicu Roboczego'
  return 'Kreator Oferty Handlowej EKOEN'
})

const serviceCatalog = computed(() =>
  (store.catalog || []).filter(c => c.item_type !== 'PART')
)

const formatMoney = (val) =>
  (Number(val) || 0).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' zł'

const buildDynamicOfferNumber = (clientName) => {
  const base = store.baseOfferNumber || `OES/001/${new Date().getFullYear()}`
  const cleanClient = String(clientName || '')
    .trim()
    .replace(/[\/\\?%*:|"<>]/g, '_')
    .replace(/\s+/g, '_')
    .toUpperCase()
  return cleanClient ? `${base}/${cleanClient}` : base
}

const incrementRevisionString = (existingNum) => {
  const clean = String(existingNum || '').trim()
  const m = clean.match(/^(.*)_v(\d+)$/i)
  if (m) return `${m[1]}_v${parseInt(m[2], 10) + 1}`
  return `${clean}_v2`
}

const nextRevisionPreview = computed(() =>
  incrementRevisionString(form.value.offerNumber)
)

const toggleCreateNewVersionMode = () => {
  createNewVersionOnSave.value = !createNewVersionOnSave.value
  if (createNewVersionOnSave.value) {
    autoBumpRevisionOnSave.value = true
    if (parentOfferRef.value) {
      prevVersionNo.value = currentEditingVersionNo.value
      rawBaselinePrevForm.value = normalizeRecordToFormModel(parentOfferRef.value, null, false)
    }
  } else {
    autoBumpRevisionOnSave.value = false
    const chainIdx = versionChain.value.findIndex(n => n.is_current)
    const olderNode = (chainIdx !== -1 && chainIdx + 1 < versionChain.value.length)
      ? versionChain.value[chainIdx + 1]
      : null
    if (olderNode?.data) {
      prevVersionNo.value = olderNode.version_no
      rawBaselinePrevForm.value = normalizeRecordToFormModel(olderNode.data, null, false)
    } else {
      prevVersionNo.value = null
      rawBaselinePrevForm.value = null
    }
  }
}

const switchInspectedVersion = (node, enableDiffView = false) => {
  if (!node) return
  hoveredKey.value = ''
  focusedKey.value = ''
  previewMode.value = ''
  previewPdfSrc.value = ''
  previewHtmlDoc.value = ''

  selectedVersionId.value = node.version_id
  viewingVersionNo.value = node.version_no || 1
  isViewingHistorical.value = !node.is_current
  if (node.is_current && enableDiffView) {
    showVersionDiffInEdit.value = true
  }

  const chainIdx = versionChain.value.findIndex(n => n.version_id === node.version_id)
  const olderNode = (chainIdx !== -1 && chainIdx + 1 < versionChain.value.length)
    ? versionChain.value[chainIdx + 1]
    : null

  if (!isViewingHistorical.value && createNewVersionOnSave.value && parentOfferRef.value) {
    prevVersionNo.value = currentEditingVersionNo.value
    rawBaselinePrevForm.value = normalizeRecordToFormModel(parentOfferRef.value, null, false)
  } else if (olderNode && olderNode.data) {
    prevVersionNo.value = olderNode.version_no
    rawBaselinePrevForm.value = normalizeRecordToFormModel(olderNode.data, null, false)
  } else {
    prevVersionNo.value = null
    rawBaselinePrevForm.value = null
  }

  const sourceRec = node.is_current ? parentOfferRef.value : { ...parentOfferRef.value, ...(node.data || {}) }
  const hydrated = normalizeRecordToFormModel(sourceRec, null, false)
  hydrated.id = parentOfferRef.value?.id || hydrated.id
  if (!hydrated.offerNumber && !node.is_current) {
    hydrated.offerNumber = node.offer_number || '-'
  }
  form.value = hydrated
}

const restoreHistoricalVersionToEdit = () => {
  if (!parentOfferRef.value) return
  const restoredNum = parentOfferRef.value.offer_number && parentOfferRef.value.offer_number !== '-'
    ? parentOfferRef.value.offer_number
    : form.value.offerNumber

  isViewingHistorical.value = false
  createNewVersionOnSave.value = Boolean(existingHasAssignedNumber.value)
  autoBumpRevisionOnSave.value = Boolean(existingHasAssignedNumber.value)

  const currentHeadNode = versionChain.value[0]
  if (currentHeadNode) {
    selectedVersionId.value = currentHeadNode.version_id
    viewingVersionNo.value = currentHeadNode.version_no
    prevVersionNo.value = currentHeadNode.version_no
    rawBaselinePrevForm.value = normalizeRecordToFormModel(parentOfferRef.value, null, false)
  }
  form.value.id = parentOfferRef.value.id
  form.value.offerNumber = restoredNum
  notifyLocal('Przywrócono dane starszej wersji — zapis utworzy nową wersję (możesz też wyłączyć „Nowa wersja”, aby nadpisać aktualną).', 3600)
}

// --- PODPOWIEDZI KLIENTA ---
const filteredClientsDropdown = computed(() => suggestClients(form.value.clientName, 10))

const fillClientDetailsIfMatched = (nameStr) => {
  const matched = findClientByName(nameStr)
  if (matched) {
    form.value.clientId = matched.id || form.value.clientId
    if (matched.nip) form.value.clientNip = matched.nip
    if (matched.address) form.value.clientAddress = matched.address
    if (matched.contactSummary) form.value.clientContact = matched.contactSummary
    clientAutoFilled.value = true
  } else {
    clientAutoFilled.value = false
  }
}

const onClientNameInput = () => {
  showClientDropdown.value = true
  if (!existingHasAssignedNumber.value && !manualNumberEdited.value) {
    form.value.offerNumber = buildDynamicOfferNumber(form.value.clientName)
  }
  fillClientDetailsIfMatched(form.value.clientName)
}

const applyClientSuggestion = (cand) => {
  form.value.clientName = cand.name
  showClientDropdown.value = false
  if (!existingHasAssignedNumber.value && !manualNumberEdited.value) {
    form.value.offerNumber = buildDynamicOfferNumber(cand.name)
  }
  fillClientDetailsIfMatched(cand.name)
}

const assignFreshNumber = () => {
  existingHasAssignedNumber.value = false
  createNewVersionOnSave.value = false
  autoBumpRevisionOnSave.value = false
  manualNumberEdited.value = false
  assignNewNumberFlag.value = true
  form.value.offerNumber = buildDynamicOfferNumber(form.value.clientName)
}

// --- STACJE QP I ZAKRES PRZEDMIOTOWY ---
const validStationsCount = computed(() => {
  if (form.value.scopeType !== 'STATION') return 0
  return (form.value.stations || []).filter(s => {
    const q = String(s?.qp || '').trim()
    return Boolean(q && q !== '-')
  }).length
})

const hasAnyValidQp = computed(() => validStationsCount.value > 0)

const clearStationsToNoQp = () => {
  form.value.stations = [{
    uid: nextUid(),
    qp: '',
    location: form.value.stations[0]?.location || '',
    model: form.value.stations[0]?.model || ''
  }]
}

const copyBuyerAddressToScope = () => {
  const addr = form.value.clientAddress.trim()
  if (!addr) return
  if (form.value.stations.length === 0) addStationRow()
  const first = form.value.stations[0]
  if (!first.location) first.location = addr
  if (!first.qp && form.value.clientName.trim()) {
    first.qp = `Obiekt — ${form.value.clientName.trim()}`
  }
}

const addStationRow = (qp = '', location = '', model = '') => {
  form.value.stations.push({ uid: nextUid(), qp, location, model: model === '-' ? '' : model })
}

const removeStationRow = (idx) => {
  form.value.stations.splice(idx, 1)
  if (form.value.stations.length === 0) addStationRow()
}

const getStationRowSuggestions = (qpQuery) => {
  if (form.value.scopeType !== 'STATION') return []
  return suggestStations(qpQuery, form.value.clientName, 8)
}

const applyStationToRow = (rowObj, st) => {
  rowObj.qp = st.qp
  if (st.location) rowObj.location = st.location
  if (st.model && st.model !== '-') rowObj.model = st.model
  activeStationUid.value = ''

  if (!form.value.clientName && st.clientName) {
    applyClientSuggestion({ name: st.clientName })
  }
  if (!form.value.ticketIds && st.activeTicketId) {
    form.value.ticketIds = String(st.activeTicketId)
  }
}

const onStationRowQpInput = (rowObj) => {
  if (form.value.scopeType !== 'STATION') return
  activeStationUid.value = rowObj.uid
  const hit = findStationByQp(rowObj.qp)
  if (hit) {
    if (!rowObj.location && hit.location) rowObj.location = hit.location
    if ((!rowObj.model || rowObj.model === '-') && hit.model && hit.model !== '-') rowObj.model = hit.model
    if (!form.value.clientName && hit.clientName) {
      applyClientSuggestion({ name: hit.clientName })
    }
  }
}

const parsePastedStations = () => {
  const raw = pasteStationsRaw.value.trim()
  if (!raw) {
    showPasteStations.value = false
    return
  }
  form.value.scopeType = 'STATION'
  const lines = raw.replace(/\r/g, '').split('\n').map(l => l.trim()).filter(Boolean)
  if (form.value.stations.length === 1 && !form.value.stations[0].qp && !form.value.stations[0].location) {
    form.value.stations = []
  }
  lines.forEach(line => {
    const cols = line.includes('\t') ? line.split('\t') : line.split(';')
    const qpVal = (cols[0] || '').trim()
    const dbHit = findStationByQp(qpVal)
    addStationRow(
      dbHit?.qp || qpVal,
      (cols[1] || '').trim() || dbHit?.location || '',
      (cols[2] || '').trim() || dbHit?.model || ''
    )
  })
  pasteStationsRaw.value = ''
  showPasteStations.value = false
}

// --- OBSŁUGA STACJI SPOZA sys_stations + SZYBKIE DOPISYWANIE DO BAZY ---
const registeringStationUid = ref('')

const normalizeManualQpCode = (rawVal) => {
  const clean = String(rawVal || '').trim()
  if (!clean || clean === '-') return ''
  if (/^\d{3,6}$/.test(clean)) return `QP-${clean}`
  return clean.toUpperCase()
}

const isUnregisteredStationCode = (rawVal) => {
  const norm = normalizeManualQpCode(rawVal)
  if (!norm || norm.length < 3) return false
  return !findStationByQp(norm)
}

const quickRegisterStationInDb = async (rowObj) => {
  const normQp = normalizeManualQpCode(rowObj?.qp)
  if (!normQp || registeringStationUid.value) return
  rowObj.qp = normQp

  const rawLoc = String(rowObj.location || '').trim()
  let cityPart = ''
  let streetPart = ''
  if (rawLoc.includes(',')) {
    const idx = rawLoc.indexOf(',')
    cityPart = rawLoc.slice(0, idx).trim()
    streetPart = rawLoc.slice(idx + 1).trim()
  } else {
    cityPart = rawLoc
  }

  const newStationPayload = {
    id: `st_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    public_id: normQp,
    client_id: form.value.clientName.trim() || 'EKOEN',
    status: 'Działa',
    model: String(rowObj.model || '').trim(),
    city: cityPart,
    street: streetPart,
    country: 'Polska'
  }

  registeringStationUid.value = rowObj.uid
  try {
    if (Array.isArray(stationsStore.stations)) {
      stationsStore.stations = [newStationPayload, ...stationsStore.stations]
    }
    if (typeof google !== 'undefined' && google.script?.run) {
      await new Promise((resolve, reject) => {
        google.script.run
          .withSuccessHandler(resolve)
          .withFailureHandler(reject)
          .saveStationToBase(newStationPayload)
      })
    }
    notifyLocal(`Dopisano stację ${normQp} do bazy sys_stations!`)
  } catch (err) {
    notifyLocal(`Nie udało się zapisać stacji: ${err?.message || err}`, 3200)
  } finally {
    registeringStationUid.value = ''
  }
}

// --- WIELOKROTNE POWIĄZANIA ZE ZGŁOSZENIAMI / ZLECENIAMI / AKCJAMI GT ---
const ticketPickerQuery = ref('')

const linkedTicketTokens = computed(() =>
  String(form.value.ticketIds || '')
    .split(/[,;\s]+/)
    .map(s => s.replace(/^#/, '').trim())
    .filter(Boolean)
)

const isAxonTicketCandidate = (tkOrCode) => {
  if (tkOrCode && typeof tkOrCode === 'object') {
    const mod = String(tkOrCode.module || tkOrCode.source || tkOrCode.sourceType || '').toLowerCase()
    if (mod === 'axon') return true
    if (tkOrCode.raw && !tkOrCode.raw.ekoen_code && !tkOrCode.raw.ticket_number && !tkOrCode.raw.gt_id) return true
    const c = String(tkOrCode.code || '').replace(/^#/, '').trim()
    return /^(?:\d+|AC-\d{4}-\d+)$/i.test(c)
  }
  return /^(?:\d+|AC-\d{4}-\d+)$/i.test(String(tkOrCode || '').replace(/^#/, '').trim())
}

const addLinkedTicketToken = (rawCode) => {
  const clean = String(rawCode || '').replace(/^#/, '').trim()
  if (!clean) return
  if (isAxonTicketCandidate(clean)) {
    notifyLocal('Oferty wiążemy wyłącznie ze zleceniami EKOEN lub Akcjami GT (nr AC wpisz w polu Zamówienie EEP / AC).', 3400)
    return
  }
  const list = [...linkedTicketTokens.value]
  if (!list.some(t => t.toLowerCase() === clean.toLowerCase())) {
    list.push(clean)
    form.value.ticketIds = list.join(', ')
  }
}

const removeLinkedTicketToken = (codeToRemove) => {
  const low = String(codeToRemove || '').toLowerCase()
  form.value.ticketIds = linkedTicketTokens.value
    .filter(t => t.toLowerCase() !== low)
    .join(', ')
}

const commitManualTicketToken = () => {
  const raw = ticketPickerQuery.value.trim()
  if (!raw) return
  raw.split(/[,;\s]+/).forEach(tok => addLinkedTicketToken(tok))
  ticketPickerQuery.value = ''
  showOfferWarrantyConfirmModal.value = false
  offerWarrantyOverrideConfirmed.value = false
  showTicketDropdown.value = false
}

const primaryFirstQp = computed(() =>
  form.value.scopeType === 'STATION' ? (form.value.stations[0]?.qp || '') : ''
)

const ticketSuggestionsList = computed(() => {
  const q = ticketPickerQuery.value.trim()
  const qLow = q.toLowerCase().replace(/^#/, '')
  const alreadyLinked = new Set(linkedTicketTokens.value.map(t => t.toLowerCase()))

  const singleHits = suggestTickets(q, primaryFirstQp.value, 18)
    .filter(tk => tk?.code && !isAxonTicketCandidate(tk) && !alreadyLinked.has(String(tk.code).toLowerCase()))

  const gtHits = (gtStore.groups || [])
    .filter(g => {
      const gCode = String(g.gt_number || '').trim()
      if (!gCode || alreadyLinked.has(gCode.toLowerCase())) return false
      if (!qLow) {
        return !form.value.clientName || String(g.client_name || '').toLowerCase().includes(form.value.clientName.trim().toLowerCase())
      }
      const qpsStr = (g.items || []).map(it => it.station_qp).join(' ')
      return `${gCode} ${g.title || ''} ${g.client_name || ''} ${qpsStr}`.toLowerCase().includes(qLow)
    })
    .slice(0, 5)
    .map(g => ({
      code: g.gt_number,
      isGt: true,
      qp: `${(g.items || []).length} stacji`,
      title: g.title || '',
      clientName: g.client_name || '',
      description: g.description || '',
      gtItems: g.items || []
    }))

  return [...gtHits, ...singleHits].slice(0, 12)
})

const applyTicketToOffer = (tk) => {
  addLinkedTicketToken(tk.code)
  ticketPickerQuery.value = ''
  showOfferWarrantyConfirmModal.value = false
  offerWarrantyOverrideConfirmed.value = false
  showTicketDropdown.value = false

  if (tk.eepOrder && !form.value.eepOrder) form.value.eepOrder = tk.eepOrder
  if (tk.title && !form.value.projectName) form.value.projectName = tk.title
  if (!form.value.offerDescription && tk.description) form.value.offerDescription = tk.description
  if (!form.value.clientName && tk.clientName) applyClientSuggestion({ name: tk.clientName })

  if (tk.isGt && Array.isArray(tk.gtItems) && tk.gtItems.length > 0) {
    form.value.scopeType = 'STATION'
    if (form.value.stations.length === 1 && !form.value.stations[0].qp && !form.value.stations[0].location) {
      form.value.stations = []
    }
    tk.gtItems.forEach(gi => {
      const q = String(gi.station_qp || '').trim()
      if (q && !form.value.stations.some(s => s.qp.toUpperCase() === q.toUpperCase())) {
        addStationRow(q, [gi.city, gi.street].filter(Boolean).join(', '), gi.model || '')
      }
    })
    return
  }

  if (tk.qp) {
    form.value.scopeType = 'STATION'
    const stHit = findStationByQp(tk.qp)
    const firstRow = form.value.stations[0]
    if (firstRow && !firstRow.qp) {
      firstRow.qp = tk.qp
      firstRow.location = tk.location || stHit?.location || ''
      firstRow.model = (tk.model && tk.model !== '-') ? tk.model : (stHit?.model && stHit.model !== '-' ? stHit.model : '')
    } else if (!form.value.stations.some(s => s.qp.toUpperCase() === tk.qp.toUpperCase())) {
      addStationRow(tk.qp, tk.location || stHit?.location || '', tk.model || stHit?.model || '')
    }
  }
}

const allSearchableItems = computed(() => {
  const catItems = store.catalog || []
  const seenCodes = new Set(catItems.map(c => String(c.code || '').trim().toLowerCase()).filter(Boolean))
  const whItems = (store.warehouseParts || []).filter(wp => {
    const codeKey = String(wp.code || '').trim().toLowerCase()
    return !codeKey || !seenCodes.has(codeKey)
  })
  return [...whItems, ...catItems]
})

const linkedTicketParts = computed(() => {
  const tk = findTicketByCode(form.value.ticketIds)
  if (!tk?.partsStr) return []
  const lines = tk.partsStr
    .replace(/---\s*WIZYTA[^-]+---/gi, '')
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean)

  const parsed = []
  lines.forEach(line => {
    const m = line.match(/^(?:\[([^\]]+)\]\s*)?(.+?)\s+x(\d+)/i)
    if (m) {
      parsed.push({
        sku: (m[1] || '').trim(),
        name: m[2].trim(),
        qty: parseInt(m[3], 10) || 1
      })
    }
  })
  return parsed
})

const importPartsFromLinkedTicket = () => {
  if (!linkedTicketParts.value.length) return
  if (form.value.items.length === 1 && !form.value.items[0].name && !form.value.items[0].unitPln) {
    form.value.items = []
  }

  linkedTicketParts.value.forEach(pt => {
    const skuLow = pt.sku.toLowerCase()
    const nameLow = pt.name.toLowerCase()
    const catalogHit = allSearchableItems.value.find(c =>
      (skuLow && String(c.code || '').toLowerCase() === skuLow) ||
      String(c.name || '').toLowerCase() === nameLow
    )
    const displayName = pt.sku && !pt.name.includes(pt.sku) ? `${pt.sku} - ${pt.name}` : pt.name
    addItemRow('manual', {
      name: displayName,
      qty: pt.qty,
      unitPln: Number(catalogHit?.unit_price_pln) || 0
    })
  })
}

// --- POZYCJE KOSZTORYSOWE ---
const addItemRow = (mode = 'service', defaults = null) => {
  form.value.items.push({
    uid: nextUid(),
    mode,
    name: defaults?.name || '',
    qty: defaults?.qty != null ? Number(defaults.qty) : 1,
    unitPln: defaults?.unitPln != null ? Number(defaults.unitPln) : 0
  })
}

const removeItemRow = (idx) => {
  form.value.items.splice(idx, 1)
  if (form.value.items.length === 0) addItemRow('service')
}

const onPickServiceItem = (item, name) => {
  item.name = name
  const found = serviceCatalog.value.find(s => s.name === name)
  if (found) item.unitPln = Number(found.unit_price_pln) || 0
}

const getCatalogSuggestions = (query) => {
  const q = String(query || '').toLowerCase().trim()
  const source = allSearchableItems.value
  if (!q) return source.slice(0, 15)
  return source
    .filter(c => `${c.code || ''} ${c.name || ''} ${c.category || ''}`.toLowerCase().includes(q))
    .slice(0, 15)
}

const applyCatalogSuggestion = (item, cand) => {
  const isPart = cand.item_type === 'PART' || cand.item_type === 'WAREHOUSE_PART'
  const codeStr = String(cand.code || '').trim()
  const nameStr = String(cand.name || '').trim()

  item.name = (isPart && codeStr && !nameStr.toLowerCase().includes(codeStr.toLowerCase()))
    ? `${codeStr} - ${nameStr}`
    : (nameStr || codeStr)

  item.unitPln = Number(cand.unit_price_pln) || 0
  activeAutocompleteUid.value = ''
}

// --- INICJALIZACJA PRZY OTWARCIU ---
const initForm = () => {
  ensureReferenceData()
  ticketPickerQuery.value = ''
  showOfferWarrantyConfirmModal.value = false
  offerWarrantyOverrideConfirmed.value = false
  if (!gtStore.hasLoaded) gtStore.fetchGroupTickets(true)
  mobileCreatorTab.value = 'FORM'
  hoveredKey.value = ''
  focusedKey.value = ''
  previewMode.value = ''
  previewPdfSrc.value = ''
  previewHtmlDoc.value = ''
  previewError.value = ''
  showPasteStations.value = false
  pasteStationsRaw.value = ''
  closePopovers()
  clientAutoFilled.value = false
  manualNumberEdited.value = false

  const inspection = store.activeVersionInspection
  const o = inspection?.parentOffer || props.initialOffer
  const pre = props.prefillTicket

  parentOfferRef.value = (o && !props.isCopy) ? o : null
  isEditingExisting.value = Boolean(o && !props.isCopy)

  const hasNum = Boolean(o && !props.isCopy && o.offer_number && o.offer_number !== '-')
  existingHasAssignedNumber.value = hasNum
  createNewVersionOnSave.value = false
  autoBumpRevisionOnSave.value = false
  showVersionDiffInEdit.value = Boolean(inspection?.explicitVersionInspect)
  assignNewNumberFlag.value = !hasNum

  if (o && !props.isCopy && Array.isArray(o.versions) && o.versions.length > 0) {
    const chain = inspection?.chain?.length ? inspection.chain : store.getOfferVersionChain(o)
    versionChain.value = chain
    const targetNode = (inspection?.selectedVersionId && chain.find(n => n.version_id === inspection.selectedVersionId)) || chain[0]
    switchInspectedVersion(targetNode, Boolean(inspection?.explicitVersionInspect))
    return
  }

  versionChain.value = []
  selectedVersionId.value = ''
  isViewingHistorical.value = false
  viewingVersionNo.value = 1

  const hydrated = normalizeRecordToFormModel(props.isCopy ? { ...o, id: '', offer_number: '' } : o, pre, true)
  if (props.isCopy || !hasNum) {
    hydrated.id = props.isCopy ? '' : (o?.id || '')
    hydrated.seqNum = 0
    hydrated.offerNumber = buildDynamicOfferNumber(hydrated.clientName)
  }

  form.value = hydrated
  prevVersionNo.value = null
  rawBaselinePrevForm.value = null

  if (hydrated.clientName && (!hydrated.clientNip || !hydrated.clientAddress || !hydrated.clientContact)) {
    fillClientDetailsIfMatched(hydrated.clientName)
  }
}

watch(() => props.show, (visible) => {
  if (visible) initForm()
})

const handleKeydown = (e) => {
  if (props.show && e.key === 'Escape') emit('close')
}

const handleCreatorMobileBack = (e) => {
  if (!props.show) return
  e.preventDefault()
  if (mobileCreatorTab.value === 'PREVIEW') {
    mobileCreatorTab.value = 'FORM'
    return
  }
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('ekoen:mobile-back', handleCreatorMobileBack)
})
onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('ekoen:mobile-back', handleCreatorMobileBack)
})

const sanitizeSingleStationLine = (val) =>
  String(val || '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim()

const buildPayload = (saveAsDraft = false, applyRevisionBump = false) => {
  const scopeType = String(form.value.scopeType || 'STATION').toUpperCase()

  if (ticketPickerQuery.value.trim()) {
    commitManualTicketToken()
  }

  const cleanStations = form.value.stations
    .map(s => {
      const rawQ = sanitizeSingleStationLine(s.qp)
      const normQ = (scopeType === 'STATION' && /^\d{3,6}$/.test(rawQ)) ? `QP-${rawQ}` : rawQ
      return {
        qp: normQ,
        location: sanitizeSingleStationLine(s.location),
        model: sanitizeSingleStationLine(s.model)
      }
    })
    .filter(s => (s.qp && s.qp !== '-') || (s.location && s.location !== '-') || (s.model && s.model !== '-'))
    .map(s => ({
      qp: s.qp || '-',
      location: s.location || '-',
      model: s.model || '-'
    }))

  const cleanItems = form.value.items
    .filter(it => String(it.name || '').trim() || (Number(it.unitPln) || 0) > 0 || !saveAsDraft)
    .map(it => {
      const q = Number(it.qty) || 1
      const u = Number(it.unitPln) || 0
      return {
        name: String(it.name || '').trim() || 'Usługa serwisowa',
        qty: q,
        unitPln: u,
        totalPln: q * u
      }
    })

  const paymentTerms = form.value.paymentPreset === 'CUSTOM'
    ? form.value.paymentCustom.trim()
    : form.value.paymentPreset

  const flatRateTerms = form.value.includeFlatRate ? form.value.flatRateTerms.trim() : ''
  const stationQpStr = cleanStations.some(s => s.qp !== '-') ? cleanStations.map(s => s.qp).join('\n') : ''
  const stationLocStr = cleanStations.some(s => s.location !== '-') ? cleanStations.map(s => s.location).join('\n') : ''
  const stationModStr = cleanStations.map(s => s.model).join('\n')
  const sumNetto = totalNetto.value

  const resolvedOesNum = form.value.offerNumber.trim() || buildDynamicOfferNumber(form.value.clientName)
  const shouldCreateNewVer = Boolean(
    !saveAsDraft &&
    createNewVersionOnSave.value &&
    isEditingExisting.value &&
    existingHasAssignedNumber.value
  )
  const finalOfferNum = saveAsDraft
    ? '-'
    : ((applyRevisionBump && shouldCreateNewVer && autoBumpRevisionOnSave.value && !manualNumberEdited.value)
        ? incrementRevisionString(resolvedOesNum)
        : resolvedOesNum)

  const cleanException = String(form.value.wyjatekPrzyZgloszeniu || '').trim()

  const snapshotObj = {
    offerNumber: finalOfferNum,
    offerDate: form.value.offerDate,
    validUntil: form.value.validUntil.trim() || '14 dni',
    author: form.value.author.trim(),
    clientName: form.value.clientName.trim(),
    clientNip: form.value.clientNip.trim(),
    clientAddress: form.value.clientAddress.trim(),
    clientContact: form.value.clientContact.trim(),
    scopeType,
    wyjatekPrzyZgloszeniu: cleanException,
    stations: cleanStations,
    projectName: form.value.projectName.trim(),
    eepOrder: form.value.eepOrder.trim(),
    offerDescription: form.value.offerDescription.trim(),
    internalNotes: form.value.internalNotes.trim(),
    items: cleanItems,
    isCollectiveInvoice: form.value.isCollectiveInvoice,
    executionTerm: form.value.executionTerm.trim() || '14 dni',
    paymentTerms,
    flatRateTerms,
    extraNotes: form.value.extraNotes.trim() || 'Brak.',
    totalNetto: sumNetto
  }

  return {
    id: form.value.id || '',
    seq_num: (assignNewNumberFlag.value || saveAsDraft) ? 0 : form.value.seqNum,
    offer_number: finalOfferNum,
    offer_date: form.value.offerDate,
    valid_until: snapshotObj.validUntil,
    status_offer: saveAsDraft ? 'PRZYGOTOWANIE' : (form.value.statusOffer === 'PRZYGOTOWANIE' ? 'OCZEKUJE NA AKCEPTACJE' : form.value.statusOffer),
    is_collective: form.value.isCollectiveInvoice,
    client_id: form.value.clientId || '',
    client_name: snapshotObj.clientName,
    client_nip: snapshotObj.clientNip,
    client_address: snapshotObj.clientAddress,
    client_contact: snapshotObj.clientContact,
    scope_type: scopeType,
    wyjatek_przy_zgloszeniu: cleanException,
    station_qp: stationQpStr,
    station_location: stationLocStr,
    ticket_ids: form.value.ticketIds.trim(),
    ticket_module: form.value.ticketModule || '',
    eep_order: snapshotObj.eepOrder,
    project_name: snapshotObj.projectName,
    description: snapshotObj.offerDescription,
    internal_notes: snapshotObj.internalNotes,
    total_netto: sumNetto,
    snapshot_json: JSON.stringify(snapshotObj),
    author: snapshotObj.author,
    assignNewNumber: assignNewNumberFlag.value && !manualNumberEdited.value && !saveAsDraft,
    createNewVersion: shouldCreateNewVer,
    bumpRevision: false,
    saveAsDraft,
    ...snapshotObj,
    stationQp: stationQpStr,
    stationLocation: stationLocStr,
    stationModel: stationModStr
  }
}

const esc = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const buildLocalPreviewHtml = (p) => {
  const scType = String(p.scopeType || p.scope_type || 'STATION').toUpperCase()
  const hdrMap = {
    STATION: { title: 'Obiekty / Stacje objęte ofertą', c1: 'Numer QP', c2: 'Lokalizacja', c3: 'Model / Uwagi', mono: true },
    CLIENT_LOCATION: { title: 'Miejsce realizacji / Lokalizacja klienta', c1: 'Obiekt / Miejsce', c2: 'Adres / Lokalizacja', c3: 'Szczegóły', mono: false },
    MODEL: { title: 'Urządzenia / Modele objęte ofertą', c1: 'Model / Sprzęt', c2: 'Lokalizacja / Dostawa', c3: 'Ilość / Wersja', mono: false },
    BULK_ACTION: { title: 'Zakres akcji zbiorczej / Projekt', c1: 'Etap / Zakres akcji', c2: 'Obszar / Region', c3: 'Model / Uwagi', mono: false },
    OTHER: { title: 'Zakres podmiotowy / Dotyczy', c1: 'Dotyczy', c2: 'Miejsce dostawy / Szczegóły', c3: 'Uwagi', mono: false }
  }[scType] || { title: 'Obiekty / Stacje objęte ofertą', c1: 'Numer QP', c2: 'Lokalizacja', c3: 'Model / Uwagi', mono: true }

  const hasRows = Array.isArray(p.stations) && p.stations.length > 0
  const stRows = (hasRows ? p.stations : [{ qp: scType === 'STATION' ? 'Do ustalenia' : '-', location: '-', model: '-' }]).map(s => {
    const col1Val = scType === 'STATION' && (!s.qp || s.qp === '-') ? 'Do ustalenia' : (s.qp || '-')
    const col1Style = hdrMap.mono ? 'padding:5px 7px;border:1px solid #cbd5e1;font-family:monospace;font-weight:700;' : 'padding:5px 7px;border:1px solid #cbd5e1;font-weight:700;'
    return `<tr><td style="${col1Style}">${esc(col1Val)}</td><td style="padding:5px 7px;border:1px solid #cbd5e1;">${esc(s.location)}</td><td style="padding:5px 7px;border:1px solid #cbd5e1;">${esc(s.model)}</td></tr>`
  }).join('')

  const scopeTableHtml = (scType === 'OTHER' && !hasRows)
    ? ''
    : `<div class="st">${esc(hdrMap.title)}</div><table class="t"><thead><tr><th>${esc(hdrMap.c1)}</th><th>${esc(hdrMap.c2)}</th><th>${esc(hdrMap.c3)}</th></tr></thead><tbody>${stRows}</tbody></table>`

  const itRows = p.items.map((it, i) =>
    `<tr><td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${i + 1}</td><td style="padding:6px;border:1px solid #cbd5e1;">${esc(it.name)}</td><td style="padding:6px;border:1px solid #cbd5e1;text-align:center;">${it.qty}</td><td style="padding:6px;border:1px solid #cbd5e1;text-align:right;white-space:nowrap;">${formatMoney(it.unitPln)}</td><td style="padding:6px;border:1px solid #cbd5e1;text-align:right;font-weight:700;white-space:nowrap;">${formatMoney(it.totalPln)}</td></tr>`
  ).join('')

  const brutto = p.totalNetto * 1.23

  return `<meta charset="utf-8"><style>
    body{font-family:Arial,sans-serif;color:#0f172a;font-size:11.5px;line-height:1.45;margin:20px;}
    .hd{display:flex;justify-content:space-between;border-bottom:3px solid #16a34a;padding-bottom:10px;margin-bottom:14px;}
    .br{font-size:18px;font-weight:800;}.br span{color:#16a34a;}
    table.g{width:100%;border-collapse:collapse;margin-bottom:12px;}
    table.g td{width:50%;vertical-align:top;padding:8px;border:1px solid #e2e8f0;background:#f8fafc;}
    .st{font-size:10px;font-weight:800;text-transform:uppercase;color:#16a34a;margin:12px 0 5px;}
    table.t{width:100%;border-collapse:collapse;margin-bottom:10px;}
    table.t th{background:#0f172a;color:#fff;padding:6px;border:1px solid #0f172a;text-align:left;font-size:10px;}
    table.tot{width:240px;margin-left:auto;border-collapse:collapse;}
    table.tot td{padding:5px 7px;border-bottom:1px solid #e2e8f0;}
    table.tot tr.gr td{font-weight:800;background:#f0fdf4;border-top:2px solid #16a34a;border-bottom:2px solid #16a34a;}
  </style><div class="offer-preview-root">
    <div class="hd">
      <div><div class="br">EKOEN <span>SERWIS</span></div><div style="font-size:10px;color:#64748b;">Oferta handlowo-serwisowa</div></div>
      <div style="text-align:right;font-size:10.5px;">
        <div style="font-size:13px;font-weight:800;">${esc(p.offerNumber)}</div>
        <div>Data: <strong>${esc(p.offerDate)}</strong> • Ważność: <strong>${esc(p.validUntil)}</strong></div>
      </div>
    </div>
    <table class="g"><tr>
      <td><div style="font-size:9px;font-weight:800;color:#64748b;text-transform:uppercase;">Nabywca</div><div style="font-weight:800;">${esc(p.clientName || '-')}</div>${p.clientNip ? `<div>NIP: ${esc(p.clientNip)}</div>` : ''}${p.clientAddress ? `<div>${esc(p.clientAddress)}</div>` : ''}${p.clientContact ? `<div style="color:#475569;">${esc(p.clientContact)}</div>` : ''}</td>
      <td><div style="font-size:9px;font-weight:800;color:#64748b;text-transform:uppercase;">Sporządzający</div><div style="font-weight:800;">${esc(p.author)}</div><div>EKOEN Sp. z o.o. • serwis@ekoen.pl</div></td>
    </tr></table>
    ${p.projectName ? `<div style="font-size:13px;font-weight:800;margin-bottom:6px;">Przedmiot: ${esc(p.projectName)}</div>` : ''}
    ${p.offerDescription ? `<div style="padding:8px 10px;background:#f8fafc;border-left:4px solid #16a34a;white-space:pre-line;margin-bottom:10px;">${esc(p.offerDescription)}</div>` : ''}
    ${scopeTableHtml}
    <div class="st">Wycena pozycji</div>
    <table class="t"><thead><tr><th>Lp.</th><th>Pozycja</th><th>Ilość</th><th style="text-align:right;">Cena jedn.</th><th style="text-align:right;">Wartość netto</th></tr></thead><tbody>${itRows}</tbody></table>
    <table class="tot">
      <tr><td>Suma netto:</td><td style="text-align:right;font-weight:700;">${formatMoney(p.totalNetto)}</td></tr>
      <tr><td>VAT (23%):</td><td style="text-align:right;">${formatMoney(brutto - p.totalNetto)}</td></tr>
      <tr class="gr"><td>Razem brutto:</td><td style="text-align:right;color:#15803d;">${formatMoney(brutto)}</td></tr>
    </table>
    <div style="margin-top:12px;font-size:10.5px;">
      <div><strong>Termin realizacji:</strong> ${esc(p.executionTerm)}</div>
      ${p.paymentTerms ? `<div style="margin-top:3px;"><strong>Płatność:</strong> ${esc(p.paymentTerms)}</div>` : ''}
      ${p.flatRateTerms ? `<div style="margin-top:6px;padding:6px 8px;background:#fffbeb;border:1px solid #fde68a;font-size:10px;"><strong>Ryczałt:</strong> ${esc(p.flatRateTerms)}</div>` : ''}
      ${p.extraNotes && p.extraNotes !== 'Brak.' ? `<div style="margin-top:4px;"><strong>Uwagi:</strong> ${esc(p.extraNotes)}</div>` : ''}
    </div>
  </div>`
}

const handleGeneratePreview = async () => {
  if (!form.value.clientName.trim()) {
    notifyLocal('Wpisz nazwę klienta, aby wygenerować podgląd.')
    return
  }

  isGeneratingPreview.value = true
  previewError.value = ''
  const payload = buildPayload(false, !isViewingHistorical.value && createNewVersionOnSave.value)

  try {
    if (typeof google !== 'undefined' && google.script && google.script.run) {
      const res = await store.previewPdf(payload)
      if (res && res.success && res.base64) {
        previewPdfSrc.value = `data:application/pdf;base64,${res.base64}`
        previewMode.value = 'pdf'
      } else {
        previewError.value = res?.error || 'Nie udało się wygenerować podglądu PDF.'
      }
    } else {
      previewHtmlDoc.value = buildLocalPreviewHtml(payload)
      previewMode.value = 'html'
    }
  } catch (err) {
    previewError.value = err?.message || String(err)
  } finally {
    isGeneratingPreview.value = false
  }
}

const matchedOfferStationsEntries = computed(() => {
  if (form.value.scopeType !== 'STATION') return []
  const seen = new Set()
  const out = []
  ;(form.value.stations || []).forEach(st => {
    const q = String(st?.qp || '').trim()
    if (!q || q === '-') return
    const hit = findStationByQp(q)
    if (hit && !seen.has(hit.qp)) {
      seen.add(hit.qp)
      out.push(hit)
    }
  })
  return out
})

const protectedOfferStations = computed(() =>
  matchedOfferStationsEntries.value.filter(e => e?.serviceProfile?.requiresCommercialOfferWarning)
)

const offerExceptionOptions = computed(() => {
  const list = Array.isArray(systemDictionaries.value?.wyjatek_przy_zgloszeniu)
    ? [...systemDictionaries.value.wyjatek_przy_zgloszeniu]
    : ['Brak (zgodnie z kartą stacji)']
  const cur = String(form.value.wyjatekPrzyZgloszeniu || '').trim()
  if (cur && !list.includes(cur)) list.push(cur)
  return list
})

const showOfferWarrantyConfirmModal = ref(false)
const offerWarrantyOverrideConfirmed = ref(false)
const pendingOfferSaveMode = ref('pdf')

const confirmWarrantyOverrideAndSaveOffer = () => {
  offerWarrantyOverrideConfirmed.value = true
  showOfferWarrantyConfirmModal.value = false
  handleSave(pendingOfferSaveMode.value)
}

const handleSave = async (saveMode = 'pdf') => {
  if (isViewingHistorical.value) return
  if (!form.value.clientName.trim()) {
    notifyLocal('Podaj nazwę klienta!')
    return
  }

  if (
    form.value.scopeType === 'STATION' &&
    protectedOfferStations.value.length > 0 &&
    isNoBillingExceptionSelected(form.value.wyjatekPrzyZgloszeniu) &&
    !offerWarrantyOverrideConfirmed.value
  ) {
    pendingOfferSaveMode.value = saveMode
    showOfferWarrantyConfirmModal.value = true
    return
  }

  broadcastClientUpdate({
    id: form.value.clientId,
    name: form.value.clientName.trim(),
    nip: form.value.clientNip.trim(),
    address: form.value.clientAddress.trim(),
    contact_person: form.value.clientContact.trim()
  })

  const isDraftSave = saveMode === 'draft'
  const withPdf = saveMode === 'pdf'

  if (!withPdf) {
    const payload = buildPayload(isDraftSave, !isDraftSave)
    const res = await store.saveOffer(payload)
    if (res && res.success) {
      emit('saved', res)
      emit('close')
    } else {
      notifyLocal(res?.error || 'Nie udało się zapisać oferty.', 3400)
    }
    return
  }

  isSubmitting.value = true
  try {
    const payload = buildPayload(false, true)
    const res = await store.generatePdf(payload)
    if (res && res.success) {
      if (res.pdfUrl) window.open(res.pdfUrl, '_blank')
      emit('saved', res)
      emit('close')
    } else {
      notifyLocal(res?.error || 'Nie udało się wygenerować oferty PDF.', 3400)
    }
  } finally {
    isSubmitting.value = false
  }
}
</script>

<style scoped>
.ocm-input:focus {
  border-color: var(--ocm-accent);
}
.creator-scrollbar::-webkit-scrollbar { width: 6px; height: 6px; }
.creator-scrollbar::-webkit-scrollbar-track { background: transparent; }
.creator-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.35); border-radius: 10px; }
.creator-scrollbar::-webkit-scrollbar-thumb:hover { background: var(--ocm-accent); }

/* Zielony stan zmienionego pola (lewy pasek akcentu) */
.ocm-diff-green-dark {
  background-color: rgba(16, 185, 129, 0.15) !important;
  border: 1px solid rgba(34, 197, 94, 0.26) !important;
  border-left: 3.5px solid #22c55e !important;
  color: #4ade80 !important;
}
.ocm-diff-green-light {
  background-color: rgba(16, 185, 129, 0.12) !important;
  border: 1px solid rgba(22, 163, 74, 0.26) !important;
  border-left: 3.5px solid #16a34a !important;
  color: #15803d !important;
}

/* Czerwony stan na hoverze z poprzednim wpisem (lewy pasek czerwony) */
.ocm-diff-red-dark {
  background-color: #2c1618 !important;
  border: 1px solid rgba(239, 68, 68, 0.32) !important;
  border-left: 3.5px solid #ef4444 !important;
  color: #f87171 !important;
}
.ocm-diff-red-light {
  background-color: #fef2f2 !important;
  border: 1px solid rgba(239, 68, 68, 0.32) !important;
  border-left: 3.5px solid #ef4444 !important;
  color: #dc2626 !important;
}

.ocm-swap-box {
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  align-items: center;
  padding: 0 10px;
  border-radius: 0.75rem;
  font-size: 12px;
  z-index: 15;
  animation: swapFadeIn 0.12s ease-out;
}

.ocm-swap-textarea {
  position: absolute;
  inset: 0;
  pointer-events: none;
  display: flex;
  align-items: flex-start;
  padding: 10px;
  border-radius: 0.75rem;
  font-size: 11.5px;
  line-height: 1.4;
  z-index: 15;
  overflow: hidden;
  animation: swapFadeIn 0.12s ease-out;
}

.ocm-ver-pill {
  display: none;
}

@keyframes swapFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>