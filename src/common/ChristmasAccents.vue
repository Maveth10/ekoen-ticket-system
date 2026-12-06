<template>
  <!-- ===================================================================== -->
  <!-- WARIANT 1: CZAPKA MIKOŁAJA (SIDEBAR, BENTO, LOGO LOGOWANIA)           -->
  <!-- ===================================================================== -->
  <div
    v-if="variant === 'hat'"
    class="xmas-hat-wrap pointer-events-none select-none absolute z-30"
    :class="hatSizeClass"
    aria-hidden="true"
  >
    <svg viewBox="0 0 64 64" class="w-full h-full overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.28)]" fill="none">
      <defs>
        <linearGradient :id="`hatRed_${uid}`" x1="10" y1="10" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ff5252" />
          <stop offset="55%" stop-color="#dc2626" />
          <stop offset="100%" stop-color="#991b1b" />
        </linearGradient>
        <linearGradient :id="`hatFur_${uid}`" x1="8" y1="40" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stop-color="#ffffff" />
          <stop offset="100%" stop-color="#dbeafe" />
        </linearGradient>
      </defs>

      <!-- Czerwony korpus czapki -->
      <path
        d="M11 44 C13 19, 27 7, 41 10 C51 12, 57 20, 55 30 C50 24, 44 25, 42 32 L48 44 Z"
        :fill="`url(#hatRed_${uid})`"
      />
      <!-- Subtelny połysk na czapce -->
      <path
        d="M17 38 C19 22, 28 13, 39 14"
        stroke="rgba(255,255,255,0.35)"
        stroke-width="2.5"
        stroke-linecap="round"
      />

      <!-- Puszyste białe futerko na dole -->
      <rect x="7" y="41" width="43" height="12" rx="6" :fill="`url(#hatFur_${uid})`" />
      <circle cx="14" cy="47" r="6" :fill="`url(#hatFur_${uid})`" />
      <circle cx="24" cy="47.5" r="6.5" :fill="`url(#hatFur_${uid})`" />
      <circle cx="34" cy="47.5" r="6.5" :fill="`url(#hatFur_${uid})`" />
      <circle cx="43" cy="47" r="6" :fill="`url(#hatFur_${uid})`" />

      <!-- Bujający się pompon -->
      <g class="xmas-pom-bobble">
        <circle cx="55" cy="32" r="6.5" :fill="`url(#hatFur_${uid})`" />
        <circle cx="53" cy="30" r="2" fill="#ffffff" />
      </g>
    </svg>
  </div>

  <!-- ===================================================================== -->
  <!-- WARIANT 2: TŁO ŚNIEŻNE EKRANU LOGOWANIA                               -->
  <!-- ===================================================================== -->
  <div
    v-else-if="variant === 'login-backdrop'"
    class="absolute inset-0 overflow-hidden pointer-events-none select-none z-[1]"
    aria-hidden="true"
  >
    <div
      v-for="f in loginSnowflakes"
      :key="f.id"
      class="xmas-snowflake absolute -top-6"
      :style="{
        left: f.left,
        width: f.size,
        height: f.size,
        opacity: f.opacity,
        animationDuration: f.duration,
        animationDelay: f.delay,
        '--drift': f.drift
      }"
    >
      <svg v-if="f.crystal" viewBox="0 0 24 24" class="w-full h-full xmas-spin-slow" :class="isDark ? 'text-white' : 'text-sky-400'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <line x1="4.9" y1="4.9" x2="19.1" y2="19.1" />
        <line x1="19.1" y1="4.9" x2="4.9" y2="19.1" />
      </svg>
      <span
        v-else
        class="block w-full h-full rounded-full"
        :class="isDark ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-sky-300/90 shadow-[0_0_6px_rgba(56,189,248,0.65)]'"
      ></span>
    </div>

    <!-- Miękka zaspa śnieżna na dole ekranu -->
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" class="absolute bottom-0 inset-x-0 w-full h-14 sm:h-20 opacity-80">
      <path
        d="M0,64 C240,115 480,20 720,68 C960,112 1200,30 1440,72 L1440,120 L0,120 Z"
        :fill="isDark ? 'rgba(30, 41, 59, 0.55)' : 'rgba(226, 232, 240, 0.75)'"
      />
      <path
        d="M0,88 C320,45 640,115 980,76 C1180,52 1320,85 1440,90 L1440,120 L0,120 Z"
        :fill="isDark ? 'rgba(51, 65, 85, 0.45)' : 'rgba(255, 255, 255, 0.92)'"
      />
    </svg>
  </div>

  <!-- ===================================================================== -->
  <!-- WARIANT 3: DEKORACJE KARTY LOGOWANIA (GIRLANDA + CHOINKA + BAŁWANEK)  -->
  <!-- ===================================================================== -->
  <div
    v-else-if="variant === 'login-card-decor'"
    class="pointer-events-none select-none"
  >
    <!-- Świąteczna girlanda lampek LED wzdłuż górnej krawędzi karty -->
    <div class="absolute inset-x-7 -top-2.5 h-6 flex items-start justify-between z-20">
      <svg viewBox="0 0 360 22" preserveAspectRatio="none" class="absolute inset-x-0 top-1.5 w-full h-4 opacity-55">
        <path d="M0,2 Q45,16 90,2 T180,2 T270,2 T360,2" fill="none" :stroke="isDark ? '#475569' : '#94a3b8'" stroke-width="1.8" />
      </svg>
      <span
        v-for="(bulb, bIdx) in garlandBulbs"
        :key="bIdx"
        class="xmas-bulb relative w-2.5 h-3.5 rounded-full mt-1.5"
        :style="{
          backgroundColor: bulb.color,
          boxShadow: `0 0 10px ${bulb.color}`,
          animationDelay: `${bIdx * 0.22}s`,
          transform: `translateY(${bIdx % 2 === 0 ? '2px' : '6px'})`
        }"
      ></span>
    </div>

    <!-- INTERAKTYWNA CHOINKA (po lewej na desktopie, kompaktowa u góry po lewej na mobile) -->
    <div
      @click.stop="cycleTreeMode"
      class="pointer-events-auto cursor-pointer group/tree absolute z-20 transition-transform active:scale-95
             w-16 -top-14 left-2 md:w-36 md:top-auto md:bottom-1 md:-left-36"
      :class="treeBounce ? 'scale-105' : ''"
      title="Kliknij choinkę, aby zmienić tryb lampek!"
    >
      <svg viewBox="0 0 120 150" class="w-full h-auto overflow-visible xmas-tree-sway drop-shadow-[0_12px_20px_rgba(16,185,129,0.22)]">
        <defs>
          <linearGradient :id="`pine1_${uid}`" x1="60" y1="18" x2="60" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#4ade80" />
            <stop offset="100%" stop-color="#15803d" />
          </linearGradient>
          <linearGradient :id="`pine2_${uid}`" x1="60" y1="38" x2="60" y2="96" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#22c55e" />
            <stop offset="100%" stop-color="#166534" />
          </linearGradient>
          <linearGradient :id="`pine3_${uid}`" x1="60" y1="62" x2="60" y2="128" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#16a34a" />
            <stop offset="100%" stop-color="#14532d" />
          </linearGradient>
        </defs>

        <!-- Cień i pień -->
        <ellipse cx="60" cy="142" rx="34" ry="5.5" :fill="isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)'" />
        <rect x="52" y="120" width="16" height="20" rx="3" fill="#78350f" />

        <!-- Prezenty pod choinką -->
        <g>
          <rect x="26" y="125" width="20" height="15" rx="2.5" fill="#ef4444" />
          <rect x="34.5" y="125" width="3" height="15" fill="#fde047" />
          <rect x="26" y="131" width="20" height="3" fill="#fde047" />
          <rect x="74" y="128" width="17" height="12" rx="2" fill="#0ea5e9" />
          <rect x="81" y="128" width="2.5" height="12" fill="#ffffff" />
        </g>

        <!-- 3 piętra gałęzi -->
        <path d="M60 60 L15 123 Q60 133 105 123 Z" :fill="`url(#pine3_${uid})`" />
        <path d="M60 36 L24 91 Q60 100 96 91 Z" :fill="`url(#pine2_${uid})`" />
        <path d="M60 15 L33 61 Q60 68 87 61 Z" :fill="`url(#pine1_${uid})`" />

        <!-- Złote łańcuchy -->
        <path d="M38 52 Q60 63 82 50" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 3" opacity="0.85" />
        <path d="M29 82 Q60 96 90 79" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 3" opacity="0.85" />
        <path d="M21 112 Q60 127 98 109" fill="none" stroke="#fde047" stroke-width="2" stroke-dasharray="3 3" opacity="0.85" />

        <!-- Świecące bombki -->
        <circle
          v-for="(orn, oIdx) in activeTreeOrnaments"
          :key="oIdx"
          :cx="orn.cx"
          :cy="orn.cy"
          :r="orn.r"
          :fill="orn.color"
          class="xmas-bulb"
          :style="{ animationDelay: `${oIdx * 0.27}s`, filter: `drop-shadow(0 0 5px ${orn.color})` }"
        />

        <!-- Pulsująca gwiazda betlejemska na czubku -->
        <g class="xmas-star-pulse">
          <circle cx="60" cy="14" r="11" fill="rgba(250, 204, 21, 0.32)" />
          <polygon
            points="60,2 63.5,10 72,11 65.5,16.5 67.5,25 60,20.5 52.5,25 54.5,16.5 48,11 56.5,10"
            fill="#facc15"
            stroke="#fef08a"
            stroke-width="1"
          />
        </g>
      </svg>
    </div>

    <!-- INTERAKTYWNY BAŁWANEK (po prawej na desktopie, kompaktowy u góry po prawej na mobile) -->
    <div
      @click.stop="pokeSnowman"
      class="pointer-events-auto cursor-pointer absolute z-20
             w-14 -top-12 right-3 md:w-32 md:top-auto md:bottom-1 md:-right-32"
      title="Kliknij bałwanka!"
    >
      <!-- Dymek z życzeniami po kliknięciu -->
      <div
        v-if="snowmanGreeting"
        class="absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-xl text-[10px] font-black whitespace-nowrap shadow-lg border animate-fadeIn z-30"
        :class="isDark ? 'bg-slate-800 border-slate-700 text-emerald-300' : 'bg-white border-slate-200 text-[#2c6623]'"
      >
        {{ snowmanGreeting }}
      </div>

      <svg
        viewBox="0 0 120 145"
        class="w-full h-auto overflow-visible drop-shadow-[0_10px_18px_rgba(15,23,42,0.18)]"
        :class="snowmanJumping ? 'xmas-snowman-jump' : 'xmas-snowman-idle'"
      >
        <defs>
          <radialGradient :id="`snowSphere_${uid}`" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="72%" stop-color="#f1f5f9" />
            <stop offset="100%" stop-color="#cbd5e1" />
          </radialGradient>
        </defs>

        <ellipse cx="60" cy="137" rx="31" ry="5.5" :fill="isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)'" />

        <!-- Dolna i środkowa kula -->
        <circle cx="60" cy="106" r="27" :fill="`url(#snowSphere_${uid})`" />
        <circle cx="60" cy="68" r="20" :fill="`url(#snowSphere_${uid})`" />

        <!-- Lewa gałązka -->
        <path d="M42 65 L19 52 M26 56 L21 46" stroke="#78350f" stroke-width="3.2" stroke-linecap="round" />

        <!-- Prawa gałązka — macha na powitanie! -->
        <g class="xmas-wave-arm">
          <path d="M78 65 L103 43 M96 49 L101 38 M96 49 L106 48" stroke="#78350f" stroke-width="3.2" stroke-linecap="round" />
        </g>

        <!-- Guziczki z węgielków -->
        <circle cx="60" cy="64" r="2.3" fill="#1e293b" />
        <circle cx="60" cy="74" r="2.3" fill="#1e293b" />
        <circle cx="60" cy="96" r="2.6" fill="#1e293b" />
        <circle cx="60" cy="108" r="2.6" fill="#1e293b" />

        <!-- Głowa -->
        <circle cx="60" cy="37" r="15.5" :fill="`url(#snowSphere_${uid})`" />

        <!-- Mrugające oczy + rumieńce + marchewka + uśmiech -->
        <g class="xmas-blink-eyes">
          <circle cx="54.5" cy="34" r="2.1" fill="#0f172a" />
          <circle cx="65.5" cy="34" r="2.1" fill="#0f172a" />
        </g>
        <circle cx="49.5" cy="38.5" r="2.8" fill="#fda4af" opacity="0.65" />
        <circle cx="70.5" cy="38.5" r="2.8" fill="#fda4af" opacity="0.65" />
        <polygon points="60,35.5 75,38.5 60,40.5" fill="#f97316" />
        <path d="M54 43 Q60 47.5 66 43" fill="none" stroke="#1e293b" stroke-width="1.8" stroke-linecap="round" />

        <!-- Szalik powiewający na wietrze -->
        <rect x="44" y="48" width="32" height="7.5" rx="3.8" fill="#dc2626" />
        <path d="M51 48 L51 55.5 M59 48 L59 55.5 M67 48 L67 55.5" stroke="#58b347" stroke-width="2.2" />
        <g class="xmas-scarf-tail">
          <rect x="65" y="52" width="8" height="18" rx="3.5" fill="#dc2626" />
          <line x1="65" y1="62" x2="73" y2="62" stroke="#58b347" stroke-width="2.5" />
        </g>

        <!-- Cylinder z ostrokrzewem -->
        <g transform="rotate(6 60 21)">
          <rect x="42" y="20" width="36" height="4.5" rx="2.2" fill="#1e293b" />
          <rect x="48" y="6" width="24" height="15" rx="3" fill="#1e293b" />
          <rect x="48" y="16" width="24" height="3.5" fill="#58b347" />
          <circle cx="68" cy="17" r="2.4" fill="#ef4444" />
          <circle cx="71" cy="18.5" r="1.8" fill="#ef4444" />
        </g>
      </svg>
    </div>
  </div>

  <!-- ===================================================================== -->
  <!-- WARIANT 4: AMBIENTOWY ŚNIEG NA PULPICIE BENTO                         -->
  <!-- ===================================================================== -->
  <div
    v-else-if="variant === 'bento-ambient'"
    class="absolute inset-0 overflow-hidden pointer-events-none select-none z-[1]"
    aria-hidden="true"
  >
    <span
      v-for="f in bentoSnowflakes"
      :key="f.id"
      class="xmas-snowflake absolute -top-4 rounded-full block"
      :class="isDark ? 'bg-white/75 shadow-[0_0_6px_rgba(255,255,255,0.5)]' : 'bg-white shadow-[0_0_6px_rgba(14,165,233,0.45)]'"
      :style="{
        left: f.left,
        width: f.size,
        height: f.size,
        opacity: f.opacity,
        animationDuration: f.duration,
        animationDelay: f.delay,
        '--drift': f.drift
      }"
    ></span>
  </div>

  <!-- ===================================================================== -->
  <!-- WARIANT 5: MINI CHOINKA / MINI BAŁWANEK NA KAFLACH BENTO              -->
  <!-- ===================================================================== -->
  <div
    v-else-if="variant === 'mini-tree'"
    class="absolute bottom-2.5 right-3.5 w-11 h-14 pointer-events-none select-none z-20 opacity-90 group-hover:scale-110 transition-transform duration-300"
    aria-hidden="true"
  >
    <svg viewBox="0 0 80 100" class="w-full h-full overflow-visible xmas-tree-sway">
      <rect x="35" y="80" width="10" height="12" rx="2" fill="#78350f" />
      <path d="M40 38 L10 82 Q40 88 70 82 Z" fill="#15803d" />
      <path d="M40 22 L17 60 Q40 66 63 60 Z" fill="#16a34a" />
      <path d="M40 8 L24 38 Q40 43 56 38 Z" fill="#22c55e" />
      <circle cx="32" cy="48" r="3" fill="#ef4444" class="xmas-bulb" />
      <circle cx="49" cy="54" r="3" fill="#facc15" class="xmas-bulb" style="animation-delay: 0.4s" />
      <circle cx="26" cy="72" r="3.2" fill="#38bdf8" class="xmas-bulb" style="animation-delay: 0.8s" />
      <circle cx="52" cy="74" r="3.2" fill="#fb7185" class="xmas-bulb" style="animation-delay: 1.1s" />
      <polygon points="40,0 42.5,6 49,6.5 44,11 45.5,17 40,13.5 34.5,17 36,11 31,6.5 37.5,6" fill="#fde047" class="xmas-star-pulse" />
    </svg>
  </div>

  <div
    v-else-if="variant === 'mini-snowman'"
    class="absolute bottom-2 right-3.5 w-11 h-13 pointer-events-none select-none z-20 opacity-95 group-hover:scale-110 transition-transform duration-300"
    aria-hidden="true"
  >
    <svg viewBox="0 0 90 105" class="w-full h-full overflow-visible xmas-snowman-idle">
      <circle cx="45" cy="78" r="20" fill="#f8fafc" />
      <circle cx="45" cy="50" r="14.5" fill="#ffffff" />
      <g class="xmas-wave-arm" style="transform-origin: 58px 48px">
        <path d="M58 48 L78 32 M72 37 L77 28" stroke="#fde047" stroke-width="2.8" stroke-linecap="round" />
      </g>
      <circle cx="45" cy="26" r="11.5" fill="#ffffff" />
      <g class="xmas-blink-eyes" style="transform-origin: 45px 24px">
        <circle cx="41" cy="24" r="1.7" fill="#0f172a" />
        <circle cx="49" cy="24" r="1.7" fill="#0f172a" />
      </g>
      <polygon points="45,25.5 56,28 45,29.5" fill="#f97316" />
      <rect x="33" y="35" width="24" height="5.5" rx="2.8" fill="#ef4444" />
      <rect x="35" y="10" width="20" height="4" rx="2" fill="#0f172a" />
      <rect x="38" y="1" width="14" height="10" rx="2" fill="#0f172a" />
    </svg>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  variant: { type: String, default: 'hat' },
  size: { type: String, default: 'sm' },
  isDark: { type: Boolean, default: false }
})

const uid = Math.random().toString(36).slice(2, 8)

const hatSizeClass = computed(() => {
  if (props.size === 'lg') return 'w-10 h-10 -top-4 -left-3 -rotate-[18deg]'
  if (props.size === 'md') return 'w-8 h-8 -top-3.5 -left-2.5 -rotate-[18deg]'
  return 'w-7 h-7 -top-2.5 -left-1.5 -rotate-[18deg]'
})

// Deterministyczny rozkład płatków śniegu (płynne 60 FPS bez losowych skoków przy re-renderze)
const buildSnowflakes = (count, includeCrystals = false) =>
  Array.from({ length: count }, (_, i) => {
    const sizePx = 4 + ((i * 7) % 7)
    const crystal = includeCrystals && i % 5 === 0
    return {
      id: `sf_${i}`,
      left: `${(i * (100 / count) + ((i * 13) % 7)) % 98}%`,
      size: `${crystal ? sizePx + 7 : sizePx}px`,
      opacity: (0.35 + ((i * 3) % 6) * 0.1).toFixed(2),
      duration: `${8 + ((i * 5) % 9)}s`,
      delay: `-${((i * 2.3) % 12).toFixed(1)}s`,
      drift: `${(i % 2 === 0 ? 1 : -1) * (16 + ((i * 9) % 24))}px`,
      crystal
    }
  })

const loginSnowflakes = buildSnowflakes(28, true)
const bentoSnowflakes = buildSnowflakes(18, false)

const garlandBulbs = [
  { color: '#ef4444' },
  { color: '#facc15' },
  { color: '#58b347' },
  { color: '#38bdf8' },
  { color: '#ef4444' },
  { color: '#facc15' },
  { color: '#58b347' },
  { color: '#38bdf8' },
  { color: '#ef4444' }
]

const TREE_PALETTES = [
  ['#ef4444', '#facc15', '#38bdf8', '#fb7185', '#fde047', '#ef4444', '#38bdf8'],
  ['#58b347', '#86efac', '#facc15', '#4ade80', '#fef08a', '#22c55e', '#fde047'],
  ['#f43f5e', '#a855f7', '#06b6d4', '#eab308', '#ec4899', '#3b82f6', '#10b981']
]

const treeModeIdx = ref(0)
const treeBounce = ref(false)

const activeTreeOrnaments = computed(() => {
  const pal = TREE_PALETTES[treeModeIdx.value]
  const coords = [
    { cx: 48, cy: 44, r: 3.6 },
    { cx: 70, cy: 49, r: 3.6 },
    { cx: 40, cy: 73, r: 4 },
    { cx: 63, cy: 70, r: 4 },
    { cx: 79, cy: 81, r: 3.8 },
    { cx: 31, cy: 105, r: 4.3 },
    { cx: 74, cy: 108, r: 4.3 }
  ]
  return coords.map((c, idx) => ({ ...c, color: pal[idx % pal.length] }))
})

const cycleTreeMode = () => {
  treeModeIdx.value = (treeModeIdx.value + 1) % TREE_PALETTES.length
  treeBounce.value = true
  setTimeout(() => { treeBounce.value = false }, 260)
}

const GREETINGS = [
  'Wesołych Świąt! 🎄',
  'Ho, ho, ho! 🎅',
  'Spokojnej zmiany! ⛄',
  '100% sprawnych QP! ⚡'
]
const snowmanGreeting = ref('')
const snowmanJumping = ref(false)
let greetingIdx = 0
let greetingTimer = null

const pokeSnowman = () => {
  snowmanJumping.value = true
  snowmanGreeting.value = GREETINGS[greetingIdx % GREETINGS.length]
  greetingIdx++
  setTimeout(() => { snowmanJumping.value = false }, 550)
  if (greetingTimer) clearTimeout(greetingTimer)
  greetingTimer = setTimeout(() => { snowmanGreeting.value = '' }, 2600)
}
</script>

<style scoped>
@keyframes xmasSnowfall {
  0% {
    transform: translate3d(0, -20px, 0);
  }
  50% {
    transform: translate3d(var(--drift, 20px), 52vh, 0);
  }
  100% {
    transform: translate3d(0, 106vh, 0);
  }
}

@keyframes xmasSpinSlow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

@keyframes xmasHatSway {
  0%, 100% { transform: rotate(0deg) translateY(0); }
  50% { transform: rotate(-4deg) translateY(-1px); }
}

@keyframes xmasPomBobble {
  0%, 100% { transform: rotate(0deg); }
  45% { transform: rotate(9deg) translateY(1.5px); }
}

@keyframes xmasBulbTwinkle {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.45; transform: scale(0.84); }
}

@keyframes xmasStarPulse {
  0%, 100% { transform: scale(1); filter: drop-shadow(0 0 6px rgba(250, 204, 21, 0.85)); }
  50% { transform: scale(1.12); filter: drop-shadow(0 0 14px rgba(250, 204, 21, 1)); }
}

@keyframes xmasTreeSway {
  0%, 100% { transform: rotate(-1.2deg); }
  50% { transform: rotate(1.4deg); }
}

@keyframes xmasArmWave {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-18deg); }
  50% { transform: rotate(6deg); }
  75% { transform: rotate(-14deg); }
}

@keyframes xmasEyeBlink {
  0%, 92%, 100% { transform: scaleY(1); }
  95% { transform: scaleY(0.1); }
}

@keyframes xmasScarfWave {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-10deg); }
}

@keyframes xmasSnowmanIdle {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-2.5px); }
}

@keyframes xmasSnowmanJump {
  0%, 100% { transform: translateY(0) scale(1); }
  35% { transform: translateY(-14px) scale(1.05); }
  65% { transform: translateY(0) scale(0.96, 1.04); }
}

.xmas-snowflake {
  animation-name: xmasSnowfall;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  will-change: transform;
}

.xmas-spin-slow {
  animation: xmasSpinSlow 9s linear infinite;
}

.xmas-hat-wrap svg {
  animation: xmasHatSway 3.4s ease-in-out infinite;
  transform-origin: 28px 46px;
}

:global(.group:hover) .xmas-hat-wrap svg {
  animation-duration: 0.9s;
}

.xmas-pom-bobble {
  transform-origin: 52px 26px;
  animation: xmasPomBobble 2.2s ease-in-out infinite;
}

.xmas-bulb {
  animation: xmasBulbTwinkle 1.9s ease-in-out infinite;
}

.xmas-star-pulse {
  transform-origin: 60px 14px;
  animation: xmasStarPulse 2.4s ease-in-out infinite;
}

.xmas-tree-sway {
  transform-origin: 60px 138px;
  animation: xmasTreeSway 4.2s ease-in-out infinite;
}

.xmas-wave-arm {
  transform-origin: 78px 65px;
  animation: xmasArmWave 2.6s ease-in-out infinite;
}

.xmas-blink-eyes {
  transform-origin: 60px 34px;
  animation: xmasEyeBlink 4.4s ease-in-out infinite;
}

.xmas-scarf-tail {
  transform-origin: 68px 52px;
  animation: xmasScarfWave 2.8s ease-in-out infinite;
}

.xmas-snowman-idle {
  animation: xmasSnowmanIdle 3.2s ease-in-out infinite;
}

.xmas-snowman-jump {
  animation: xmasSnowmanJump 0.55s cubic-bezier(0.22, 1, 0.36, 1);
}
</style>