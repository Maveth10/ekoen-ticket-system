<template>
  <div class="space-y-4 font-sans" :style="accentVars">

    <!-- ================================================================== -->
    <!-- NAGŁÓWEK POMIARÓW + MIERNIKI Z MAGAZYNU I UKŁAD SIECI              -->
    <!-- ================================================================== -->
    <div
      class="rounded-2xl border p-4 shadow-2xs space-y-3.5 transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200/90 text-slate-800'"
    >
      <!-- Datalisty obwodów Ekoenergetyka -->
      <datalist id="rmsPePointsList">
        <option v-for="pt in EKO_PE_POINTS" :key="pt" :value="pt" />
      </datalist>
      <datalist id="rmsRisoOutputsList">
        <option v-for="ro in EKO_RISO_OUTPUTS" :key="ro" :value="ro" />
      </datalist>
      <datalist id="rmsRcdNamesList">
        <option v-for="rc in EKO_RCD_CIRCUITS" :key="rc" :value="rc" />
      </datalist>
      <datalist id="rmsSwzObjectsList">
        <option v-for="sw in EKO_SWZ_OBJECTS" :key="sw" :value="sw" />
      </datalist>

      <div class="flex items-center justify-between border-b pb-2.5 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <div>
          <span class="text-[11px] font-black uppercase tracking-widest" :style="{ color: activeAccentHex }">
            Załącznik 5.3 — Tabele pomiarowe stacji ładowania
          </span>
          <p class="text-[10px] font-semibold text-slate-400 mt-0.5">
            Niewykorzystane wiersze powyżej dodanej liczby punktów są automatycznie pomijane w dokumencie PDF.
          </p>
        </div>

        <button
          type="button"
          @click="showResetConfirm = true"
          class="px-3 py-1.5 rounded-xl border text-[10px] font-black uppercase tracking-wider cursor-pointer transition-all"
          :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
        >
          ↻ Wstaw standardowe wartości
        </button>
      </div>

      <!-- Układ sieci i napięcie z szybkimi podpowiedziami -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div class="col-span-1 sm:col-span-2">
          <div class="flex items-center justify-between mb-1">
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">Układ sieci</label>
            <div class="flex items-center gap-1">
              <button
                v-for="gs in ['TN-S', 'TN-C-S', 'TT']"
                :key="gs"
                type="button"
                @click="measurements.gridSystem = gs"
                class="px-1.5 py-0.2 rounded text-[9px] font-mono font-black border cursor-pointer transition-colors"
                :style="measurements.gridSystem === gs ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex, color: '#ffffff' } : {}"
                :class="measurements.gridSystem === gs ? '' : (isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500')"
              >{{ gs }}</button>
            </div>
          </div>
          <input
            v-model="measurements.gridSystem"
            type="text"
            placeholder="TN-C-S"
            class="rms-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
            :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          />
        </div>

        <div class="col-span-1 sm:col-span-2">
          <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Napięcie znamionowe Uf</label>
          <input
            v-model="measurements.gridVoltage"
            type="text"
            placeholder="230/400 V"
            class="rms-input w-full h-9 px-3 rounded-xl border text-xs font-bold focus:outline-none transition-colors"
            :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          />
        </div>
      </div>

      <!-- Przyrządy pomiarowe (Zintegrowane z Magazynem Narzędzi + pamięcią lokalną) -->
      <div
        class="p-3.5 rounded-xl border space-y-3"
        :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50 border-slate-200/90'"
      >
        <div class="flex items-center justify-between flex-wrap gap-2">
          <span class="text-[10px] font-black uppercase tracking-wider text-slate-400">
            Przyrządy pomiarowe i świadectwa wzorcowania
          </span>
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              @click="saveMetersToStorage"
              class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              :style="metersSavedFlash ? { backgroundColor: activeAccentHex, borderColor: activeAccentHex, color: '#ffffff' } : {}"
              :class="metersSavedFlash ? '' : (isDark ? 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700' : 'bg-white hover:bg-slate-100 text-slate-600 border-slate-200')"
              title="Zapamiętaj wpisane mierniki jako domyślne dla kolejnych protokołów"
            >
              {{ metersSavedFlash ? '✓ Zapamiętano miernik' : 'Zapamiętaj miernik' }}
            </button>

            <button
              v-if="!showSecondMeter"
              type="button"
              @click="showSecondMeter = true"
              class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
            >
              + Drugi miernik
            </button>
          </div>
        </div>

        <!-- Szybkie pigułki mierników wykrytych w Magazynie (kategoria: Narzędzia) -->
        <div v-if="warehouseMeters.length > 0" class="flex items-center gap-1.5 flex-wrap">
          <span class="text-[9px] font-black uppercase tracking-wider text-slate-400 mr-1">Z magazynu:</span>
          <button
            v-for="wm in warehouseMeters"
            :key="wm.key"
            type="button"
            @click="applyWarehouseMeter(wm)"
            class="rms-chip px-2 py-0.5 rounded-md border text-[9.5px] font-bold transition-colors cursor-pointer"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'"
            :title="`Wstaw ${wm.name} (${wm.serial || 'brak S/N'})`"
          >
            + {{ wm.name }}{{ wm.serial ? ` • ${wm.serial}` : '' }}
          </button>
        </div>

        <!-- Miernik 1 -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label class="block text-[9.5px] font-bold uppercase text-slate-400 mb-0.5">Przyrząd pomiarowy 1</label>
            <input
              v-model="measurements.meterName"
              list="rmsMeterModelsList"
              type="text"
              placeholder="np. Sonel MPI-540"
              class="rms-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
            <datalist id="rmsMeterModelsList">
              <option value="Sonel MPI-540" />
              <option value="Sonel MPI-540-PV" />
              <option value="Sonel EVSE-01" />
              <option value="Sonel MIC-2511" />
              <option value="Metrel MI 3155 EurotestXD" />
            </datalist>
          </div>
          <div>
            <label class="block text-[9.5px] font-bold uppercase text-slate-400 mb-0.5">Nr seryjny miernika 1</label>
            <input
              v-model="measurements.meterSerial"
              type="text"
              placeholder="Nr seryjny S/N"
              class="rms-input w-full h-8 px-2.5 rounded-lg border text-xs font-mono font-bold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>
          <div>
            <label class="block text-[9.5px] font-bold uppercase text-slate-400 mb-0.5">Świadectwo wzorcowania 1</label>
            <input
              v-model="measurements.meterCert"
              type="text"
              placeholder="Nr świadectwa"
              class="rms-input w-full h-8 px-2.5 rounded-lg border text-xs font-mono font-bold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>
        </div>

        <!-- Miernik 2 (opcjonalny, np. adapter EVSE) -->
        <div v-if="showSecondMeter" class="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2.5 border-t items-end" :class="isDark ? 'border-slate-800' : 'border-slate-200/70'">
          <div class="sm:col-span-4">
            <label class="block text-[9.5px] font-bold uppercase text-sky-500 mb-0.5">Przyrząd / Adapter 2</label>
            <input
              v-model="measurements.meterName2"
              list="rmsMeterModelsList"
              type="text"
              placeholder="np. Sonel EVSE-01"
              class="rms-input w-full h-8 px-2.5 rounded-lg border text-xs font-bold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>
          <div class="sm:col-span-4">
            <label class="block text-[9.5px] font-bold uppercase text-sky-500 mb-0.5">Nr seryjny 2</label>
            <input
              v-model="measurements.meterSerial2"
              type="text"
              placeholder="Nr seryjny 2"
              class="rms-input w-full h-8 px-2.5 rounded-lg border text-xs font-mono font-bold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>
          <div class="sm:col-span-3">
            <label class="block text-[9.5px] font-bold uppercase text-sky-500 mb-0.5">Świadectwo 2</label>
            <input
              v-model="measurements.meterCert2"
              type="text"
              placeholder="Nr świadectwa 2"
              class="rms-input w-full h-8 px-2.5 rounded-lg border text-xs font-mono font-bold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>
          <div class="sm:col-span-1 text-right">
            <button
              type="button"
              @click="clearSecondMeter"
              class="h-8 w-8 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-xs font-black cursor-pointer"
              title="Usuń drugi miernik"
            >✕</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ================================================================== -->
    <!-- TABELA 1: CIĄGŁOŚĆ PRZEWODÓW OCHRONNYCH (PE) (MAX 10)              -->
    <!-- ================================================================== -->
    <div
      class="rounded-2xl border p-4 shadow-2xs space-y-2.5 transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
    >
      <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
          1. Ciągłość przewodów ochronnych PE ({{ measurements.peRows.length }}/10)
        </span>
        <button
          type="button"
          :disabled="measurements.peRows.length >= 10"
          @click="addPeRow"
          class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer disabled:opacity-40 transition-all"
          :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
        >
          + Dodaj punkt PE
        </button>
      </div>

      <!-- Karty mobilne PE (< 768px) -->
      <div class="md:hidden space-y-2">
        <div
          v-for="(row, idx) in measurements.peRows"
          :key="'mpe_' + idx"
          class="p-3 rounded-xl border space-y-2"
          :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200'"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10.5px] font-mono font-black" :style="{ color: activeAccentHex }">Punkt PE #{{ idx + 1 }}</span>
            <button
              v-if="measurements.peRows.length > 1"
              type="button"
              @click="measurements.peRows.splice(idx, 1)"
              class="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 font-black text-xs cursor-pointer"
            >✕</button>
          </div>
          <div class="grid grid-cols-1 gap-1.5">
            <input
              v-model="row.p1"
              list="rmsPePointsList"
              type="text"
              placeholder="Punkt pomiarowy nr 1"
              class="rms-input w-full h-9 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
            <input
              v-model="row.p2"
              list="rmsPePointsList"
              type="text"
              placeholder="Punkt pomiarowy nr 2"
              class="rms-input w-full h-9 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
            <input
              v-model="row.val"
              type="text"
              placeholder="Ocena (<1Ω / nieprzerwany)"
              class="rms-input w-full h-9 px-2.5 rounded-lg border text-xs font-bold text-center focus:outline-none"
              :style="{ backgroundColor: `${activeAccentHex}12`, color: activeAccentHex }"
              :class="isDark ? 'border-slate-700' : 'border-slate-200'"
            />
          </div>
        </div>
      </div>

      <!-- Tabela PE na tabletach i komputerach (>= 768px) -->
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full min-w-[560px] border-collapse text-xs">
          <thead>
            <tr
              class="text-[10px] font-black uppercase border-b"
              :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}30` }"
              :class="isDark ? 'text-slate-200' : 'text-slate-700'"
            >
              <th class="py-2 px-2 w-9 text-center">Nr</th>
              <th class="py-2 px-2 text-left">Punkt pomiarowy nr 1</th>
              <th class="py-2 px-2 text-left">Punkt pomiarowy nr 2</th>
              <th class="py-2 px-2 w-44 text-center">Ocena [&lt;1Ω / nieprzerwany]</th>
              <th class="py-2 px-1 w-8"></th>
            </tr>
          </thead>
          <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
            <tr v-for="(row, idx) in measurements.peRows" :key="idx">
              <td class="py-1.5 px-2 text-center font-mono font-black text-slate-400">{{ idx + 1 }}.</td>
              <td class="py-1.5 px-1.5">
                <input
                  v-model="row.p1"
                  list="rmsPePointsList"
                  type="text"
                  class="rms-input w-full h-7 px-2 rounded-md border text-xs font-semibold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                />
              </td>
              <td class="py-1.5 px-1.5">
                <input
                  v-model="row.p2"
                  list="rmsPePointsList"
                  type="text"
                  class="rms-input w-full h-7 px-2 rounded-md border text-xs font-semibold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                />
              </td>
              <td class="py-1.5 px-1.5">
                <input
                  v-model="row.val"
                  type="text"
                  class="rms-input w-full h-7 px-2 rounded-md border text-xs font-bold text-center focus:outline-none"
                  :style="{ backgroundColor: `${activeAccentHex}10`, color: activeAccentHex }"
                  :class="isDark ? 'border-slate-700' : 'border-slate-200'"
                />
              </td>
              <td class="py-1.5 px-1 text-center">
                <button
                  v-if="measurements.peRows.length > 1"
                  type="button"
                  @click="measurements.peRows.splice(idx, 1)"
                  class="w-6 h-6 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black cursor-pointer"
                >✕</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Dodatkowe uwagi (Ciągłość PE)</label>
        <input
          v-model="measurements.notesPE"
          type="text"
          class="rms-input w-full h-8 px-3 rounded-lg border text-xs font-medium focus:outline-none"
          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
        />
      </div>
    </div>

    <!-- ================================================================== -->
    <!-- TABELA 2: REZYSTANCJA IZOLACJI ELEKTRYCZNEJ (RISO)                 -->
    <!-- ================================================================== -->
    <div
      class="rounded-2xl border p-4 shadow-2xs space-y-3 transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
    >
      <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
          2. Rezystancja izolacji RISO (Wejście AC + Wyjścia {{ measurements.riso.outputs.length }}/6)
        </span>
        <button
          type="button"
          :disabled="measurements.riso.outputs.length >= 6"
          @click="addRisoOutput"
          class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer disabled:opacity-40 transition-all"
          :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
        >
          + Dodaj obwód wyjściowy
        </button>
      </div>

      <!-- Obwód 1: Wejściowy AC -->
      <div
        class="p-3 rounded-xl border space-y-2.5"
        :style="{ backgroundColor: `${activeAccentHex}08`, borderColor: `${activeAccentHex}30` }"
      >
        <div class="flex items-center justify-between gap-3 flex-wrap">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-2 py-0.5 rounded text-white text-[10px] font-black" :style="{ backgroundColor: activeAccentHex }">
              Obwód 1 (AC)
            </span>
            <input
              v-model="measurements.riso.RISO_NAZWA_1"
              type="text"
              class="rms-input h-7 w-44 px-2.5 rounded-md border text-xs font-extrabold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
            <div class="flex items-center gap-1 text-[10.5px] font-bold text-slate-400">
              <span>Napięcie:</span>
              <input
                v-model="measurements.riso.RISO_NAPIECIE_1"
                type="text"
                class="rms-input h-7 w-20 px-2 rounded-md border text-xs font-mono font-black text-center focus:outline-none"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
          </div>
          <span class="text-[10px] font-black uppercase" :style="{ color: activeAccentHex }">Wymagana: ≥ 1 MΩ</span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
          <div v-for="fld in RISO_AC_FIELDS" :key="fld.key">
            <label class="block text-[9.5px] font-black text-center mb-0.5" :class="fld.pe ? 'text-sky-500' : 'text-slate-400'">
              {{ fld.label }}
            </label>
            <input
              v-model="measurements.riso[fld.key]"
              type="text"
              class="rms-input w-full h-7 px-2 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
          </div>
        </div>
      </div>

      <!-- Obwód 2: Dynamiczne wyjścia DC / AC (1..6) -->
      <div
        class="p-3 rounded-xl border space-y-2.5"
        :class="isDark ? 'bg-slate-950/50 border-slate-800' : 'bg-slate-50/70 border-slate-200'"
      >
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-2">
            <span
              class="px-2 py-0.5 rounded text-[10px] font-black border"
              :class="isDark ? 'bg-slate-800 border-slate-700 text-slate-200' : 'bg-slate-800 border-slate-800 text-white'"
            >
              Obwód 2 (Wyjścia DC)
            </span>
            <input
              v-model="measurements.riso.RISO_NAZWA_WYJ"
              type="text"
              class="rms-input h-7 w-40 px-2.5 rounded-md border text-xs font-extrabold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              title="Nazwa sekcji wyjściowej w tabeli protokołu"
            />
          </div>
          <span class="text-[10px] font-black text-slate-400 uppercase">Wymagana: ≥ 1 MΩ</span>
        </div>

        <div class="space-y-2">
          <div
            v-for="(out, oIdx) in measurements.riso.outputs"
            :key="oIdx"
            class="p-2.5 rounded-xl border grid grid-cols-12 gap-2 items-end"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="col-span-8 sm:col-span-4">
              <label class="block text-[9px] font-black uppercase text-slate-400 mb-0.5">Wyjście {{ oIdx + 1 }}</label>
              <input
                v-model="out.name"
                list="rmsRisoOutputsList"
                type="text"
                class="rms-input w-full h-7 px-2 rounded-md border text-xs font-bold focus:outline-none"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
            <div class="col-span-4 sm:col-span-2">
              <label class="block text-[9px] font-black uppercase text-slate-400 mb-0.5">Napięcie</label>
              <input
                v-model="out.voltage"
                type="text"
                class="rms-input w-full h-7 px-1.5 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
            <div class="col-span-4 sm:col-span-2">
              <label class="block text-[9px] font-black uppercase text-sky-500 mb-0.5 text-center">DC+ - DC-</label>
              <input
                v-model="out.dcdc"
                type="text"
                class="rms-input w-full h-7 px-1.5 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
            <div class="col-span-4 sm:col-span-2">
              <label class="block text-[9px] font-black uppercase text-sky-500 mb-0.5 text-center">PE - DC+</label>
              <input
                v-model="out.pedcp"
                type="text"
                class="rms-input w-full h-7 px-1.5 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
            <div class="col-span-3 sm:col-span-1">
              <label class="block text-[9px] font-black uppercase text-sky-500 mb-0.5 text-center">PE - DC-</label>
              <input
                v-model="out.pedcm"
                type="text"
                class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
                :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>
            <div class="col-span-1 text-right">
              <button
                v-if="measurements.riso.outputs.length > 1"
                type="button"
                @click="measurements.riso.outputs.splice(oIdx, 1)"
                class="w-7 h-7 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black text-xs cursor-pointer"
                title="Usuń wyjście"
              >✕</button>
            </div>
          </div>
        </div>
      </div>

      <div>
        <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Dodatkowe uwagi (RISO)</label>
        <input
          v-model="measurements.notesRISO"
          type="text"
          class="rms-input w-full h-8 px-3 rounded-lg border text-xs font-medium focus:outline-none"
          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
        />
      </div>
    </div>

    <!-- ================================================================== -->
    <!-- TABELA 3: WYŁĄCZNIKI RÓŻNICOWOPRĄDOWE (RCD) (MAX 10)              -->
    <!-- ================================================================== -->
    <div
      class="rounded-2xl border p-4 shadow-2xs space-y-2.5 transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
    >
      <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
          3. Badanie wyłączników różnicowoprądowych RCD ({{ measurements.rcdRows.length }}/10)
        </span>
        <button
          type="button"
          :disabled="measurements.rcdRows.length >= 10"
          @click="addRcdRow"
          class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer disabled:opacity-40 transition-all"
          :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
        >
          + Dodaj punkt RCD
        </button>
      </div>

      <!-- Karty mobilne RCD (< 768px) -->
      <div class="md:hidden space-y-2.5">
        <div
          v-for="(r, idx) in measurements.rcdRows"
          :key="'mrcd_' + idx"
          class="p-3 rounded-xl border space-y-2"
          :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200'"
        >
          <div class="flex items-center gap-2">
            <span class="font-mono font-black text-xs shrink-0" :style="{ color: activeAccentHex }">{{ idx + 1 }}.</span>
            <input
              v-model="r.name"
              list="rmsRcdNamesList"
              type="text"
              placeholder="Rodzaj zabezpieczenia / Obwód"
              class="rms-input flex-1 min-w-0 h-9 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
            <button
              v-if="measurements.rcdRows.length > 1"
              type="button"
              @click="measurements.rcdRows.splice(idx, 1)"
              class="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 font-black text-xs shrink-0 cursor-pointer"
            >✕</button>
          </div>

          <div class="grid grid-cols-4 gap-1.5">
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">ΔIn [A]</label>
              <input v-model="r.din" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">IΔ [mA]</label>
              <input v-model="r.prad" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">tA [ms]</label>
              <input v-model="r.czas" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Ub [V]</label>
              <input v-model="r.ub" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
          </div>

          <div class="grid grid-cols-3 gap-1.5">
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Re [Ω]</label>
              <input v-model="r.re" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Przycisk TEST</label>
              <select
                v-model="r.test"
                class="w-full h-8 px-1 rounded-md border text-[11px] font-black text-center cursor-pointer"
                :class="[isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200', r.test === 'NIE' ? 'text-rose-500' : 'text-emerald-500']"
              >
                <option value="TAK">TAK</option>
                <option value="NIE">NIE</option>
              </select>
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Ocena</label>
              <select
                v-model="r.ocena"
                class="w-full h-8 px-1 rounded-md border text-[11px] font-black text-center cursor-pointer"
                :class="[isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200', r.ocena === 'NIE' ? 'text-rose-500' : 'text-emerald-500']"
              >
                <option value="TAK">TAK</option>
                <option value="NIE">NIE</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- Tabela RCD na tabletach i komputerach (>= 768px) -->
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full min-w-[680px] border-collapse text-xs">
          <thead>
            <tr
              class="text-[9.5px] font-black uppercase border-b"
              :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}30` }"
              :class="isDark ? 'text-slate-200' : 'text-slate-700'"
            >
              <th class="py-2 px-1.5 w-8 text-center">Nr</th>
              <th class="py-2 px-2 text-left">Rodzaj zabezpieczenia / Obwód</th>
              <th class="py-2 px-1.5 w-16 text-center">ΔIn [A]</th>
              <th class="py-2 px-1.5 w-20 text-center">IΔ [mA]</th>
              <th class="py-2 px-1.5 w-20 text-center">tA [ms]</th>
              <th class="py-2 px-1.5 w-20 text-center">Ub [V]</th>
              <th class="py-2 px-1.5 w-16 text-center">Re [Ω]</th>
              <th class="py-2 px-1.5 w-16 text-center">TEST</th>
              <th class="py-2 px-1.5 w-20 text-center">Ocena</th>
              <th class="py-2 px-1 w-7"></th>
            </tr>
          </thead>
          <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
            <tr v-for="(r, idx) in measurements.rcdRows" :key="idx">
              <td class="py-1.5 px-1.5 text-center font-mono font-black text-slate-400">{{ idx + 1 }}.</td>
              <td class="py-1.5 px-1">
                <input
                  v-model="r.name"
                  list="rmsRcdNamesList"
                  type="text"
                  class="rms-input w-full h-7 px-2 rounded-md border text-xs font-semibold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input v-model="r.din" type="text" class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
              </td>
              <td class="py-1.5 px-1">
                <input v-model="r.prad" type="text" class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
              </td>
              <td class="py-1.5 px-1">
                <input v-model="r.czas" type="text" class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
              </td>
              <td class="py-1.5 px-1">
                <input v-model="r.ub" type="text" class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
              </td>
              <td class="py-1.5 px-1">
                <input v-model="r.re" type="text" class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
              </td>
              <td class="py-1.5 px-1">
                <select
                  v-model="r.test"
                  class="w-full h-7 px-1 rounded-md border text-[10.5px] font-black text-center cursor-pointer"
                  :class="[
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-200',
                    r.test === 'NIE' ? 'text-rose-500' : 'text-emerald-500'
                  ]"
                >
                  <option value="TAK">TAK</option>
                  <option value="NIE">NIE</option>
                </select>
              </td>
              <td class="py-1.5 px-1">
                <select
                  v-model="r.ocena"
                  class="w-full h-7 px-1 rounded-md border text-[10.5px] font-black text-center cursor-pointer"
                  :class="[
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-200',
                    r.ocena === 'NIE' ? 'text-rose-500' : 'text-emerald-500'
                  ]"
                >
                  <option value="TAK">TAK</option>
                  <option value="NIE">NIE</option>
                </select>
              </td>
              <td class="py-1.5 px-1 text-center">
                <button
                  v-if="measurements.rcdRows.length > 1"
                  type="button"
                  @click="measurements.rcdRows.splice(idx, 1)"
                  class="w-6 h-6 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black cursor-pointer"
                >✕</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Dodatkowe uwagi (RCD)</label>
        <input
          v-model="measurements.notesRCD"
          type="text"
          class="rms-input w-full h-8 px-3 rounded-lg border text-xs font-medium focus:outline-none"
          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
        />
      </div>
    </div>

    <!-- ================================================================== -->
    <!-- TABELA 4: SAMOCZYNNE WYŁĄCZENIE ZASILANIA (SWZ) + AUTO Ik / Zdop   -->
    <!-- ================================================================== -->
    <div
      class="rounded-2xl border p-4 shadow-2xs space-y-2.5 transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/90'"
    >
      <div class="flex items-center justify-between border-b pb-2 flex-wrap gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
        <div>
          <span class="text-[11px] font-black uppercase tracking-widest" :class="isDark ? 'text-slate-200' : 'text-slate-700'">
            4. Test samoczynnego wyłączenia zasilania SWZ ({{ measurements.swzRows.length }}/10)
          </span>
          <span class="ml-2 text-[10px] font-bold text-slate-400">Automatyczne wyliczanie IA, Ik oraz Zdop</span>
        </div>
        <button
          type="button"
          :disabled="measurements.swzRows.length >= 10"
          @click="addSwzRow"
          class="px-3 py-1 rounded-lg border text-[10px] font-black uppercase cursor-pointer disabled:opacity-40 transition-all"
          :style="{ backgroundColor: `${activeAccentHex}14`, borderColor: `${activeAccentHex}38`, color: activeAccentHex }"
        >
          + Dodaj punkt SWZ
        </button>
      </div>

      <!-- Karty mobilne SWZ (< 768px) z auto-przeliczaniem IA, Ik i Zdop -->
      <div class="md:hidden space-y-2.5">
        <div
          v-for="(s, idx) in measurements.swzRows"
          :key="'mswz_' + idx"
          class="p-3 rounded-xl border space-y-2"
          :class="isDark ? 'bg-slate-950/60 border-slate-800' : 'bg-slate-50/80 border-slate-200'"
        >
          <div class="flex items-center gap-2">
            <span class="font-mono font-black text-xs shrink-0" :style="{ color: activeAccentHex }">{{ idx + 1 }}.</span>
            <input
              v-model="s.obiekt"
              list="rmsSwzObjectsList"
              type="text"
              placeholder="Obiekt pomiarowy"
              class="rms-input flex-1 min-w-0 h-9 px-2.5 rounded-lg border text-xs font-semibold focus:outline-none"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
            />
            <button
              v-if="measurements.swzRows.length > 1"
              type="button"
              @click="measurements.swzRows.splice(idx, 1)"
              class="w-8 h-8 rounded-lg text-slate-400 hover:text-rose-500 font-black text-xs shrink-0 cursor-pointer"
            >✕</button>
          </div>

          <div class="grid grid-cols-4 gap-1.5">
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Zab.</label>
              <input v-model="s.typ" @input="recalcSwzProtection(s)" type="text" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono uppercase text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">In [A]</label>
              <input v-model="s.inVal" @input="recalcSwzProtection(s)" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">tA [s]</label>
              <input v-model="s.ta" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">IA [A]</label>
              <input v-model="s.ia" @input="recalcSwzZdopFromIa(s)" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
          </div>

          <div class="grid grid-cols-4 gap-1.5">
            <div>
              <label class="block text-[8.5px] font-black uppercase text-center mb-0.5" :style="{ color: activeAccentHex }">Zpom [Ω]</label>
              <input
                v-model="s.zpom"
                @input="recalcSwzIk(s)"
                type="text"
                inputmode="decimal"
                class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
                :style="{ borderColor: `${activeAccentHex}55`, backgroundColor: `${activeAccentHex}10` }"
                :class="isDark ? 'text-slate-100' : 'text-slate-900'"
              />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Ik [A]</label>
              <input v-model="s.ik" type="text" inputmode="numeric" class="w-full h-8 px-1 rounded-md border text-xs font-mono font-black text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-700'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Zdop [Ω]</label>
              <input v-model="s.zdop" @input="evaluateSwzPass(s)" type="text" inputmode="decimal" class="rms-input w-full h-8 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
            </div>
            <div>
              <label class="block text-[8.5px] font-black uppercase text-slate-400 text-center mb-0.5">Ocena</label>
              <select
                v-model="s.ocena"
                class="w-full h-8 px-1 rounded-md border text-[11px] font-black text-center cursor-pointer"
                :class="[isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200', s.ocena === 'NIE' ? 'text-rose-500' : 'text-emerald-500']"
              >
                <option value="TAK">TAK</option>
                <option value="NIE">NIE</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <!-- Tabela SWZ na tabletach i komputerach (>= 768px) -->
      <div class="hidden md:block overflow-x-auto">
        <table class="w-full min-w-[720px] border-collapse text-xs">
          <thead>
            <tr
              class="text-[9.5px] font-black uppercase border-b"
              :style="{ backgroundColor: `${activeAccentHex}10`, borderColor: `${activeAccentHex}30` }"
              :class="isDark ? 'text-slate-200' : 'text-slate-700'"
            >
              <th class="py-2 px-1.5 w-8 text-center">Nr</th>
              <th class="py-2 px-2 text-left">Obiekt pomiarowy</th>
              <th class="py-2 px-1 w-14 text-center">Zab.</th>
              <th class="py-2 px-1 w-14 text-center">In [A]</th>
              <th class="py-2 px-1 w-14 text-center">tA [s]</th>
              <th class="py-2 px-1 w-16 text-center">IA [A]</th>
              <th class="py-2 px-1.5 w-20 text-center">Zpom [Ω]</th>
              <th class="py-2 px-1.5 w-20 text-center">Ik [A]</th>
              <th class="py-2 px-1.5 w-20 text-center">Zdop [Ω]</th>
              <th class="py-2 px-1.5 w-20 text-center">Ocena</th>
              <th class="py-2 px-1 w-7"></th>
            </tr>
          </thead>
          <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-100'">
            <tr v-for="(s, idx) in measurements.swzRows" :key="idx">
              <td class="py-1.5 px-1.5 text-center font-mono font-black text-slate-400">{{ idx + 1 }}.</td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.obiekt"
                  list="rmsSwzObjectsList"
                  type="text"
                  class="rms-input w-full h-7 px-2 rounded-md border text-xs font-semibold focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.typ"
                  @input="recalcSwzProtection(s)"
                  type="text"
                  class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono uppercase text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.inVal"
                  @input="recalcSwzProtection(s)"
                  type="text"
                  class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input v-model="s.ta" type="text" class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none" :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'" />
              </td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.ia"
                  @input="recalcSwzZdopFromIa(s)"
                  type="text"
                  class="rms-input w-full h-7 px-1 rounded-md border text-xs font-mono text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.zpom"
                  @input="recalcSwzIk(s)"
                  type="text"
                  class="rms-input w-full h-7 px-1.5 rounded-md border text-xs font-mono font-bold text-center focus:outline-none"
                  :style="{ borderColor: `${activeAccentHex}55`, backgroundColor: `${activeAccentHex}10` }"
                  :class="isDark ? 'text-slate-100' : 'text-slate-900'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.ik"
                  type="text"
                  class="w-full h-7 px-1.5 rounded-md border text-xs font-mono font-black text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700'"
                />
              </td>
              <td class="py-1.5 px-1">
                <input
                  v-model="s.zdop"
                  @input="evaluateSwzPass(s)"
                  type="text"
                  class="rms-input w-full h-7 px-1.5 rounded-md border text-xs font-mono text-center focus:outline-none"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-100' : 'bg-white border-slate-200'"
                />
              </td>
              <td class="py-1.5 px-1">
                <select
                  v-model="s.ocena"
                  class="w-full h-7 px-1 rounded-md border text-[10.5px] font-black text-center cursor-pointer"
                  :class="[
                    isDark ? 'bg-slate-950 border-slate-700' : 'bg-white border-slate-200',
                    s.ocena === 'NIE' ? 'text-rose-500' : 'text-emerald-500'
                  ]"
                >
                  <option value="TAK">TAK</option>
                  <option value="NIE">NIE</option>
                </select>
              </td>
              <td class="py-1.5 px-1 text-center">
                <button
                  v-if="measurements.swzRows.length > 1"
                  type="button"
                  @click="measurements.swzRows.splice(idx, 1)"
                  class="w-6 h-6 rounded text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 font-black cursor-pointer"
                >✕</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div>
        <label class="block text-[9.5px] font-black uppercase tracking-wider text-slate-400 mb-1">Dodatkowe uwagi (SWZ)</label>
        <input
          v-model="measurements.notesSWZ"
          type="text"
          class="rms-input w-full h-8 px-3 rounded-lg border text-xs font-medium focus:outline-none"
          :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 focus:bg-white border-slate-200 text-slate-700'"
        />
      </div>
    </div>

    <!-- Potwierdzenie przywrócenia wartości standardowych -->
    <ConfirmModal
      :show="showResetConfirm"
      variant="primary"
      title="Wartości standardowe"
      confirmText="Wstaw wartości"
      message="Czy przywrócić domyślne wzorcowe wartości w tabelach pomiarowych PE, RISO, RCD oraz SWZ?"
      @cancel="showResetConfirm = false"
      @confirm="confirmResetDefaults"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useStorageStore } from '../stores/useStorageStore'
import { useAuthStore } from '../stores/useAuthStore'
import { useSettingsStore } from '../stores/useSettingsStore'
import { useTheme } from '../composables/useTheme'
import ConfirmModal from '../common/ConfirmModal.vue'

const METERS_STORAGE_KEY = 'ekoen_saved_meters_v1'

const EKO_PE_POINTS = [
  'Główna szyna PE stacji',
  'Drzwi szafy ładowarki (strona lewa)',
  'Drzwi szafy ładowarki (strona prawa)',
  'Obudowa metalowa stacji Axon Easy',
  'Obudowa szafy mocy Power Unit (Axon Side)',
  'Obudowa satelity SAT',
  'Styk PE złącza CCS2 nr 1',
  'Styk PE złącza CCS2 nr 2',
  'Styk PE gniazda AC Type 2',
  'Konstrukcja wsporcza / fundament'
]

const EKO_RISO_OUTPUTS = [
  'Wyjście DC: Złącze CCS2 nr 1',
  'Wyjście DC: Złącze CCS2 nr 2',
  'Wyjście AC: Gniazdo Type 2',
  'Linia DC: Power Unit → Satelita SAT 1',
  'Linia DC: Power Unit → Satelita SAT 2',
  'Wyjście DC: Pantograf'
]

const EKO_RCD_CIRCUITS = [
  'RCD Obwód potrzeb własnych stacji',
  'RCD Gniazdo serwisowe 230V',
  'RCD Złącze AC Type 2 (Typ B)',
  'RCD Grzałka / Wentylacja szafy'
]

const EKO_SWZ_OBJECTS = [
  'Obudowa stacji ładowania (Zasilanie główne)',
  'Gniazdo serwisowe 230V wewnątrz stacji',
  'Obwód potrzeb własnych 230V',
  'Złącze AC Type 2',
  'Szafa prostownikowa Power Unit'
]

const RISO_AC_FIELDS = [
  { key: 'RISO_L1_L2', label: 'L1 - L2', pe: false },
  { key: 'RISO_L1_L3', label: 'L1 - L3', pe: false },
  { key: 'RISO_L2_L3', label: 'L2 - L3', pe: false },
  { key: 'RISO_L1_N', label: 'L1 - N', pe: false },
  { key: 'RISO_L2_N', label: 'L2 - N', pe: false },
  { key: 'RISO_L3_N', label: 'L3 - N', pe: false },
  { key: 'RISO_L1_PE', label: 'L1 - PE', pe: true },
  { key: 'RISO_L2_PE', label: 'L2 - PE', pe: true },
  { key: 'RISO_L3_PE', label: 'L3 - PE', pe: true },
  { key: 'RISO_N_PE', label: 'N - PE', pe: false }
]

const props = defineProps({
  measurements: { type: Object, required: true }
})

const emit = defineEmits(['reset-defaults'])

const storageStore = useStorageStore()
const authStore = useAuthStore()
const settingsStore = useSettingsStore()
const { isDark, primaryColor } = useTheme()

const activeAccentHex = computed(() => {
  if (!authStore.isDev) return '#58b347'
  const c = primaryColor?.value || settingsStore.mainColor || '#58b347'
  return /^#[0-9A-Fa-f]{6}$/.test(c) ? c : '#58b347'
})

const accentVars = computed(() => ({
  '--rms-accent': activeAccentHex.value,
  '--rms-accent-soft': `${activeAccentHex.value}16`
}))

const showSecondMeter = ref(false)
const metersSavedFlash = ref(false)
const showResetConfirm = ref(false)

// Żywe pobieranie przyrządów pomiarowych z modułu Magazyn (kategoria: Narzędzia)
const warehouseMeters = computed(() => {
  const list = []
  ;(storageStore.parts || []).forEach(p => {
    const isTool = p.category === 'Narzędzia' || /sonel|mpi|evse|metrel|fluke|miernik|tester/i.test(String(p.name || ''))
    if (!isTool || p.vehicle_plate) return
    list.push({
      key: p.id_sku || p.sku || p.name,
      name: p.name || '',
      serial: p.serial_number || p.id_sku || '',
      cert: p.notes || (p.inspection_date ? `Ważne do: ${String(p.inspection_date).slice(0, 10)}` : '')
    })
  })
  return list.slice(0, 6)
})

const applyWarehouseMeter = (wm) => {
  if (!props.measurements.meterName || props.measurements.meterName === wm.name) {
    props.measurements.meterName = wm.name
    if (wm.serial) props.measurements.meterSerial = wm.serial
    if (wm.cert) props.measurements.meterCert = wm.cert
  } else {
    showSecondMeter.value = true
    props.measurements.meterName2 = wm.name
    if (wm.serial) props.measurements.meterSerial2 = wm.serial
    if (wm.cert) props.measurements.meterCert2 = wm.cert
  }
}

const loadSavedMetersIfEmpty = () => {
  try {
    const raw = localStorage.getItem(METERS_STORAGE_KEY)
    if (!raw) return
    const saved = JSON.parse(raw)
    if (!props.measurements.meterName && saved.meterName) props.measurements.meterName = saved.meterName
    if (!props.measurements.meterSerial && saved.meterSerial) props.measurements.meterSerial = saved.meterSerial
    if (!props.measurements.meterCert && saved.meterCert) props.measurements.meterCert = saved.meterCert
    if (!props.measurements.meterName2 && saved.meterName2) props.measurements.meterName2 = saved.meterName2
    if (!props.measurements.meterSerial2 && saved.meterSerial2) props.measurements.meterSerial2 = saved.meterSerial2
    if (!props.measurements.meterCert2 && saved.meterCert2) props.measurements.meterCert2 = saved.meterCert2

    if (props.measurements.meterName2 || props.measurements.meterSerial2 || props.measurements.meterCert2) {
      showSecondMeter.value = true
    }
  } catch (_) {}
}

const saveMetersToStorage = () => {
  try {
    const payload = {
      meterName: props.measurements.meterName || '',
      meterSerial: props.measurements.meterSerial || '',
      meterCert: props.measurements.meterCert || '',
      meterName2: props.measurements.meterName2 || '',
      meterSerial2: props.measurements.meterSerial2 || '',
      meterCert2: props.measurements.meterCert2 || ''
    }
    localStorage.setItem(METERS_STORAGE_KEY, JSON.stringify(payload))
    metersSavedFlash.value = true
    setTimeout(() => { metersSavedFlash.value = false }, 2200)
  } catch (_) {}
}

const clearSecondMeter = () => {
  props.measurements.meterName2 = ''
  props.measurements.meterSerial2 = ''
  props.measurements.meterCert2 = ''
  showSecondMeter.value = false
}

const addPeRow = () => {
  if (props.measurements.peRows.length >= 10) return
  props.measurements.peRows.push({
    p1: 'Główna szyna PE stacji',
    p2: 'Obudowa / punkt PE',
    val: '<1Ω Nieprzerwany'
  })
}

const addRisoOutput = () => {
  if (props.measurements.riso.outputs.length >= 6) return
  const nextNum = props.measurements.riso.outputs.length + 1
  props.measurements.riso.outputs.push({
    name: `Wyjście DC: Złącze CCS2 nr ${nextNum}`,
    voltage: '1000 V',
    dcdc: '>3 GΩ',
    pedcp: '>3 GΩ',
    pedcm: '>3 GΩ'
  })
}

const addRcdRow = () => {
  if (props.measurements.rcdRows.length >= 10) return
  props.measurements.rcdRows.push({
    name: 'RCD Obwód potrzeb własnych stacji',
    din: '0.03',
    prad: '21.0',
    czas: '18',
    ub: '0.01',
    re: '0.39',
    test: 'TAK',
    ocena: 'TAK'
  })
}

const addSwzRow = () => {
  if (props.measurements.swzRows.length >= 10) return
  props.measurements.swzRows.push({
    obiekt: 'Obwód potrzeb własnych 230V',
    typ: 'B',
    inVal: '16',
    ta: '0.4',
    ia: '80',
    zpom: '0.120',
    ik: '1917',
    zdop: '2.87',
    ocena: 'TAK'
  })
}

const evaluateSwzPass = (row) => {
  const zp = parseFloat(String(row.zpom || '').replace(',', '.'))
  const zd = parseFloat(String(row.zdop || '').replace(',', '.'))
  if (!isNaN(zp) && !isNaN(zd) && zd > 0) {
    row.ocena = zp <= zd ? 'TAK' : 'NIE'
  }
}

const recalcSwzIk = (row) => {
  const z = parseFloat(String(row.zpom || '').replace(',', '.'))
  row.ik = (!isNaN(z) && z > 0) ? String(Math.round(230 / z)) : '-'
  evaluateSwzPass(row)
}

const recalcSwzZdopFromIa = (row) => {
  const ia = parseFloat(String(row.ia || '').replace(',', '.'))
  if (!isNaN(ia) && ia > 0) {
    row.zdop = (230 / ia).toFixed(2)
    evaluateSwzPass(row)
  }
}

// Automatyczne wyliczenie krotności IA oraz Zdop po zmianie charakterystyki (B/C/D) lub prądu In
const recalcSwzProtection = (row) => {
  const inNum = parseFloat(String(row.inVal || '').replace(',', '.'))
  if (isNaN(inNum) || inNum <= 0) return
  const tUp = String(row.typ || '').trim().toUpperCase()
  let mult = 5
  if (tUp === 'C') mult = 10
  else if (tUp === 'D') mult = 20
  else if (tUp.includes('GG') || tUp.includes('WT')) mult = 5

  const ia = Math.round(inNum * mult)
  row.ia = String(ia)
  row.zdop = (230 / ia).toFixed(2)
  evaluateSwzPass(row)
}

const confirmResetDefaults = () => {
  showResetConfirm.value = false
  emit('reset-defaults')
}

onMounted(() => {
  if (!storageStore.parts?.length && storageStore.fetchStorageData) {
    storageStore.fetchStorageData(true)
  }
  loadSavedMetersIfEmpty()
  if (props.measurements.meterName2 || props.measurements.meterSerial2 || props.measurements.meterCert2) {
    showSecondMeter.value = true
  }
})
</script>

<style scoped>
.rms-input:focus {
  border-color: var(--rms-accent);
}
.rms-chip:hover {
  border-color: var(--rms-accent);
  background-color: var(--rms-accent-soft);
  color: var(--rms-accent);
}
</style>