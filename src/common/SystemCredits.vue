<template>
  <!-- ===================================================================== -->
  <!-- WARIANT 1: EKRAN LOGOWANIA (2 CZYSTE LINIE NA MOBILE, HOVER NA PC)    -->
  <!-- ===================================================================== -->
  <div
    v-if="variant === 'login'"
    class="select-none flex justify-center px-2"
  >
    <!-- Widok mobilny (< 640px): wyśrodkowana kapsułka, pełne imiona i nazwiska -->
    <div
      class="sm:hidden flex flex-col items-center gap-1 px-4 py-2 rounded-2xl border backdrop-blur-md shadow-2xs text-center"
      :class="isDark
        ? 'bg-slate-900/80 border-slate-800/90 text-slate-400'
        : 'bg-white/85 border-slate-200/80 text-slate-500'"
    >
      <span class="text-[8.5px] font-extrabold uppercase tracking-[0.2em] leading-none">
        © Designed &amp; Developed by
      </span>
      <span class="text-[10px] font-black uppercase tracking-[0.06em] whitespace-nowrap leading-tight">
        <span :style="{ color: activeAccentHex }">Joanna Dankowska</span>
        <span class="mx-1 text-slate-400 font-bold">&amp;</span>
        <span :style="{ color: activeAccentHex }">Paweł Sagajdakow</span>
      </span>
    </div>

    <!-- Widok desktopowy (>= 640px): 1 linia z płynnym rozwinięciem JD & PS -->
    <div
      class="hidden sm:inline-flex items-center gap-2 px-4 py-1.5 rounded-full border backdrop-blur-md shadow-2xs group/cred cursor-default transition-all duration-300"
      :class="isDark
        ? 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-400'
        : 'bg-white/85 border-slate-200/80 hover:border-slate-300 text-slate-500'"
    >
      <span class="text-[9.5px] font-extrabold uppercase tracking-[0.18em] whitespace-nowrap">
        © Designed &amp; Developed by
      </span>

      <span class="inline-flex items-baseline text-[10.5px] font-black uppercase tracking-[0.08em] whitespace-nowrap">
        <span :style="{ color: activeAccentHex }">J</span><span
          class="inline-block overflow-hidden align-bottom max-w-0 opacity-0 group-hover/cred:max-w-[95px] group-hover/cred:opacity-100 transition-all duration-300 ease-out"
          :style="{ color: activeAccentHex }"
        >oanna&nbsp;</span><span :style="{ color: activeAccentHex }">D</span><span
          class="inline-block overflow-hidden align-bottom max-w-0 opacity-0 group-hover/cred:max-w-[125px] group-hover/cred:opacity-100 transition-all duration-300 ease-out"
          :style="{ color: activeAccentHex }"
        >ankowska</span>

        <span class="mx-1.5 text-slate-400 font-bold">&amp;</span>

        <span :style="{ color: activeAccentHex }">P</span><span
          class="inline-block overflow-hidden align-bottom max-w-0 opacity-0 group-hover/cred:max-w-[85px] group-hover/cred:opacity-100 transition-all duration-300 ease-out"
          :style="{ color: activeAccentHex }"
        >aweł&nbsp;</span><span :style="{ color: activeAccentHex }">S</span><span
          class="inline-block overflow-hidden align-bottom max-w-0 opacity-0 group-hover/cred:max-w-[135px] group-hover/cred:opacity-100 transition-all duration-300 ease-out"
          :style="{ color: activeAccentHex }"
        >agajdakow</span>
      </span>
    </div>
  </div>

  <!-- ===================================================================== -->
  <!-- WARIANT 2: PASEK BOCZNY (SIDEBAR — ZWINIĘTY 72px -> ROZWINIĘTY 256px) -->
  <!-- ===================================================================== -->
  <div
    v-else-if="variant === 'sidebar'"
    class="pt-2 mt-1 border-t mx-2 select-none overflow-hidden"
    :class="isDark ? 'border-slate-800/80' : 'border-slate-100'"
  >
    <div class="flex items-center pl-3 py-1.5 min-w-max">
      <div
        class="w-8 h-6 rounded-lg flex items-center justify-center text-[11px] font-black shrink-0"
        :style="{ color: activeAccentHex }"
      >
        ©
      </div>
      <div class="ml-3 flex flex-col opacity-0 group-hover:opacity-100 transition-opacity duration-300 delay-75 leading-tight">
        <span class="text-[8px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
          Designed &amp; Developed by
        </span>
        <span class="text-[10px] font-black tracking-wide mt-0.5" :style="{ color: activeAccentHex }">
          J. Dankowska &amp; P. Sagajdakow
        </span>
      </div>
    </div>
  </div>

  <!-- ===================================================================== -->
  <!-- WARIANT 3: KARTA W USTAWIENIACH (SETTINGS — KOLUMNA BOCZNA)           -->
  <!-- ===================================================================== -->
  <div
    v-else
    class="p-3.5 rounded-2xl border select-none text-center space-y-1"
    :class="isDark ? 'bg-[#0b1120]/70 border-slate-800 text-slate-400' : 'bg-slate-50/90 border-slate-200/80 text-slate-500'"
  >
    <div class="text-[8.5px] font-extrabold uppercase tracking-[0.18em]">
      © Designed &amp; Developed by
    </div>
    <div class="text-[10.5px] font-black tracking-wide leading-snug" :style="{ color: activeAccentHex }">
      Joanna Dankowska &amp; Paweł Sagajdakow
    </div>
  </div>
</template>

<script setup>
import { useModalIntelligence } from '../composables/useModalIntelligence'

defineProps({
  variant: { type: String, default: 'login' }
})

const { isDark, activeAccentHex } = useModalIntelligence()
</script>