<template>
  <!-- ================================================================ -->
  <!-- WARIANT 1: EKRAN LOGOWANIA (2 linie na telefonie, 1 linia na PC) -->
  <!-- ================================================================ -->
  <div
    v-if="variant === 'login'"
    @click="isTouchExpanded = !isTouchExpanded"
    :class="{ 'is-expanded': isTouchExpanded }"
    class="credits-trigger flex flex-col sm:inline-flex sm:flex-row items-center justify-center gap-1 sm:gap-1.5 py-1 max-w-full select-none cursor-default"
  >
    <span
      class="text-[9px] sm:text-[9.5px] font-extrabold uppercase tracking-[0.16em] whitespace-nowrap shrink-0 transition-colors duration-300"
      :class="isDark ? 'text-slate-500' : 'text-slate-400/80'"
    >
      © DESIGNED &amp; DEVELOPED BY
    </span>

    <span class="credits-names text-[9px] sm:text-[9.5px] font-black uppercase tracking-[0.06em] sm:tracking-[0.12em] shrink-0">
      <span class="init-char">J</span><span class="unfold-box u-1"><span class="unfold-txt">OANNA&nbsp;</span></span><span class="init-char">D</span><span class="unfold-box u-2"><span class="unfold-txt">ANKOWSKA</span></span>
      <span class="mx-[5px] opacity-60 shrink-0">&amp;</span>
      <span class="init-char">P</span><span class="unfold-box u-3"><span class="unfold-txt">AWEŁ&nbsp;</span></span><span class="init-char">S</span><span class="unfold-box u-4"><span class="unfold-txt">AGAJDAKOW</span></span>
    </span>
  </div>

  <!-- ================================================================ -->
  <!-- WARIANT 2: SIDEBAR (Dyskretne JD·PS -> pełna animacja po najazd.)-->
  <!-- ================================================================ -->
  <div
    v-else-if="variant === 'sidebar'"
    class="relative w-full pt-2 pb-0.5 select-none cursor-default overflow-hidden"
  >
    <!-- Widok przy zwiniętym pasku (72px) -->
    <div
      class="w-[72px] text-center text-[8.5px] font-black uppercase tracking-widest group-hover:opacity-0 transition-opacity duration-150 pointer-events-none"
      :class="isDark ? 'text-slate-600' : 'text-slate-300'"
    >
      JD<span class="mx-[1px] text-[#58b347]/70">·</span>PS
    </div>

    <!-- Widok po rozwinięciu paska bocznego -->
    <div class="credits-trigger hidden group-hover:flex flex-col pl-5 pr-2 py-0.5 animate-fadeIn">
      <span
        class="text-[7.5px] font-extrabold uppercase tracking-[0.15em] leading-none mb-1 whitespace-nowrap"
        :class="isDark ? 'text-slate-500' : 'text-slate-400/75'"
      >
        © DESIGNED &amp; DEVELOPED BY
      </span>

      <span class="credits-names text-[8.5px] font-black uppercase tracking-[0.035em] leading-tight">
        <span class="init-char">J</span><span class="unfold-box u-1"><span class="unfold-txt">OANNA&nbsp;</span></span><span class="init-char">D</span><span class="unfold-box u-2"><span class="unfold-txt">ANKOWSKA</span></span>
        <span class="mx-[3.5px] opacity-60 shrink-0">&amp;</span>
        <span class="init-char">P</span><span class="unfold-box u-3"><span class="unfold-txt">AWEŁ&nbsp;</span></span><span class="init-char">S</span><span class="unfold-box u-4"><span class="unfold-txt">AGAJDAKOW</span></span>
      </span>
    </div>
  </div>

  <!-- ================================================================ -->
  <!-- WARIANT 3: USTAWIENIA (Cichy podpis na dole lewej kolumny)       -->
  <!-- ================================================================ -->
  <div
    v-else
    @click="isTouchExpanded = !isTouchExpanded"
    :class="{ 'is-expanded': isTouchExpanded }"
    class="credits-trigger flex flex-col px-3 py-2 select-none cursor-default"
  >
    <span
      class="text-[8px] font-extrabold uppercase tracking-[0.15em] leading-none mb-1.5 whitespace-nowrap"
      :class="isDark ? 'text-slate-500' : 'text-slate-400/75'"
    >
      © DESIGNED &amp; DEVELOPED BY
    </span>

    <span class="credits-names text-[8.5px] font-black uppercase tracking-[0.035em] leading-tight">
      <span class="init-char">J</span><span class="unfold-box u-1"><span class="unfold-txt">OANNA&nbsp;</span></span><span class="init-char">D</span><span class="unfold-box u-2"><span class="unfold-txt">ANKOWSKA</span></span>
      <span class="mx-[4px] opacity-60 shrink-0">&amp;</span>
      <span class="init-char">P</span><span class="unfold-box u-3"><span class="unfold-txt">AWEŁ&nbsp;</span></span><span class="init-char">S</span><span class="unfold-box u-4"><span class="unfold-txt">AGAJDAKOW</span></span>
    </span>
  </div>
</template>

<script>
let consoleSignaturePrinted = false
</script>

<script setup>
import { ref, onMounted } from 'vue'
import { useTheme } from '../composables/useTheme'

defineProps({
  variant: {
    type: String,
    default: 'card' // 'login' | 'sidebar' | 'card'
  }
})

const { isDark } = useTheme()
const isTouchExpanded = ref(false)

onMounted(() => {
  if (!consoleSignaturePrinted && typeof console !== 'undefined') {
    consoleSignaturePrinted = true
    console.log(
      '%c EKOEN FSM %c Designed & Developed by Joanna Dankowska & Paweł Sagajdakow ',
      'background:#58b347;color:#ffffff;font-weight:900;padding:4px 8px;border-radius:6px 0 0 6px;',
      'background:#0f172a;color:#7ce368;font-weight:700;padding:4px 10px;border-radius:0 6px 6px 0;'
    )
  }
})
</script>

<style scoped>
.credits-names {
  display: inline-flex;
  align-items: baseline;
  white-space: nowrap;
  color: var(--acc, var(--ekoen-primary, #58b347));
  opacity: 0.78;
  transition: opacity 0.3s ease;
}

.init-char {
  display: inline-block;
  flex-shrink: 0;
}

/* Kontener 0fr -> 1fr płynnie rozsuwa sąsiednie inicjały na dokładną szerokość liter bez ucinania */
.unfold-box {
  display: inline-grid;
  grid-template-columns: 0fr;
  flex-shrink: 0;
  transition: grid-template-columns 0.46s cubic-bezier(0.22, 1, 0.36, 1);
}

.unfold-txt {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  opacity: 0;
  transform: translateX(-5px);
  transition:
    opacity 0.28s ease,
    transform 0.46s cubic-bezier(0.22, 1, 0.36, 1);
}

/* Rozwinięcie na urządzeniach z myszką (hover) oraz po stuknięciu na ekranach dotykowych (.is-expanded) */
@media (hover: hover) {
  .credits-trigger:hover .credits-names {
    opacity: 1;
  }
  .credits-trigger:hover .unfold-box {
    grid-template-columns: 1fr;
  }
  .credits-trigger:hover .unfold-txt {
    opacity: 1;
    transform: translateX(0);
  }
}

.credits-trigger.is-expanded .credits-names {
  opacity: 1;
}

.credits-trigger.is-expanded .unfold-box {
  grid-template-columns: 1fr;
}

.credits-trigger.is-expanded .unfold-txt {
  opacity: 1;
  transform: translateX(0);
}

/* Lekkie kaskadowe opóźnienie wysuwania dla kolejnych członów */
.u-2, .u-2 .unfold-txt { transition-delay: 25ms; }
.u-3, .u-3 .unfold-txt { transition-delay: 50ms; }
.u-4, .u-4 .unfold-txt { transition-delay: 75ms; }

.animate-fadeIn {
  animation: fadeIn 0.2s ease-out;
}
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>