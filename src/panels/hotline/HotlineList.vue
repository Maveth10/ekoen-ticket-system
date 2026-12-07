<template>
  <div v-if="isLoading && (!threads || threads.length === 0)" class="px-6 pt-6 pb-8 flex-1 flex flex-col gap-3 w-full">
    <SkeletonCard v-for="n in 5" :key="n" />
  </div>

  <div v-else class="px-4 sm:px-6 lg:px-8 pt-2 pb-16 flex-1 flex flex-col relative shrink-0 min-h-0 w-full">

    <!-- =================================================================== -->
    <!-- 1. WIDOK MOBILNY I TABLETOWY (< 1024px — KARTY TERENOWE)            -->
    <!-- =================================================================== -->
    <div class="lg:hidden flex flex-col gap-3">
      <div
        v-if="!threads || threads.length === 0"
        class="border rounded-2xl p-8 text-center text-xs font-bold text-slate-400"
        :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
      >
        Brak wątków zgłoszeń pasujących do wybranych filtrów.
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          v-for="(th, mIdx) in threads"
          :key="'mth_' + th.id"
          @click="$emit('select-thread', th)"
          class="border rounded-2xl p-4 shadow-2xs flex flex-col justify-between gap-3 transition-colors cursor-pointer"
          :class="[
            isDark
              ? (mIdx % 2 === 0 ? 'bg-slate-900 border-slate-800 active:bg-slate-800' : 'bg-slate-800/90 border-slate-700 active:bg-slate-800')
              : (mIdx % 2 === 0 ? 'bg-white border-slate-200/90 active:bg-slate-50' : 'bg-slate-100/90 border-slate-300/80 active:bg-slate-200/70'),
            isUnread(th) ? 'border-l-4 !border-l-rose-500' : ''
          ]"
        >
          <div class="space-y-2">
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span v-if="isUnread(th)" class="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0"></span>
                <span
                  v-if="th.qp"
                  @click.stop="$emit('open-analytics', th.qp)"
                  class="text-sm font-mono font-black text-[#58b347] hover:underline"
                >
                  {{ th.qp }}
                </span>
                <span
                  class="px-2 py-0.5 rounded-md border text-[10.5px] font-mono font-black"
                  :class="isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-100 border-slate-200 text-slate-700'"
                >
                  #{{ th.zgl_number }}
                </span>
                <span
                  v-if="th.work_order_number"
                  class="px-2 py-0.5 rounded-md bg-[#dff1dc] text-slate-900 border border-[#58b347]/50 font-mono text-[9.5px] font-black"
                >
                  → #{{ th.work_order_number }}
                </span>
              </div>

              <span class="px-2 py-0.5 rounded-lg border font-mono text-[10px] font-black shrink-0" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-700'">
                💬 {{ (th.posts || []).length }}
              </span>
            </div>

            <div class="text-xs sm:text-sm font-black leading-snug" :class="isDark ? 'text-white' : 'text-slate-900'">
              {{ th.title }}
            </div>

            <div class="text-[11px] font-semibold text-slate-500 truncate">
              <strong :class="isDark ? 'text-slate-300' : 'text-slate-700'">{{ th.client }}</strong>
              <span v-if="th.city"> • {{ th.city }}</span>
            </div>
          </div>

          <div class="pt-2 border-t flex items-center justify-between gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-200/80'">
            <span class="text-[10px] font-semibold text-slate-400 truncate">
              {{ getLastActorLabel(th) }}
            </span>

            <span
              class="inline-flex items-center justify-center h-6 px-3 rounded-full border text-[9.5px] font-extrabold uppercase tracking-wider whitespace-nowrap leading-none shrink-0"
              :class="getStatusPill(th).cls"
            >
              {{ getStatusPill(th).label }}
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- 2. WIDOK DESKTOPOWY TABELI (>= 1024px — BEZ CZARNYCH PASKÓW)        -->
    <!-- =================================================================== -->
    <div
      class="hidden lg:block border rounded-2xl shadow-sm relative z-10 w-full overflow-hidden transition-colors"
      :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200/80'"
    >
      <table class="w-full table-fixed text-left border-collapse select-none">
        <thead
          class="border-b text-[10px] font-black uppercase tracking-widest sticky top-0 z-[90] shadow-sm transition-colors"
          :class="isDark ? 'bg-[#070b14] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'"
        >
          <tr>
            <th
              class="py-3.5 px-5 w-[185px] border-r cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-800 hover:bg-slate-800/80' : 'border-slate-200/70 hover:bg-slate-200/60'"
              @click="$emit('sort', 'code')"
            >
              <div class="flex items-center justify-between">
                <span>ID Zgłoszenia</span>
                <svg v-if="currentSort.col === 'code'" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/><path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>

            <th
              class="py-3.5 px-4 w-[185px] border-r cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-800 hover:bg-slate-800/80' : 'border-slate-200/70 hover:bg-slate-200/60'"
              @click="$emit('sort', 'station')"
            >
              <div class="flex items-center justify-between">
                <span>Stacja QP / Adres</span>
                <svg v-if="currentSort.col === 'station'" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/><path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>

            <th
              class="py-3.5 px-4 w-[205px] border-r cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-800 hover:bg-slate-800/80' : 'border-slate-200/70 hover:bg-slate-200/60'"
              @click="$emit('sort', 'client')"
            >
              <div class="flex items-center justify-between">
                <span>Klient / Kontakt</span>
                <svg v-if="currentSort.col === 'client'" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/><path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>

            <th
              class="py-3.5 px-4 border-r cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-800 hover:bg-slate-800/80' : 'border-slate-200/70 hover:bg-slate-200/60'"
              @click="$emit('sort', 'title')"
            >
              <div class="flex items-center justify-between">
                <span>Temat Wątku</span>
                <svg v-if="currentSort.col === 'title'" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/><path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>

            <th
              class="py-3.5 px-4 w-[225px] border-r cursor-pointer transition-colors"
              :class="isDark ? 'border-slate-800 hover:bg-slate-800/80' : 'border-slate-200/70 hover:bg-slate-200/60'"
              @click="$emit('sort', 'activity')"
            >
              <div class="flex items-center justify-between">
                <span>Wpisy / Ostatnia aktywność</span>
                <svg v-if="currentSort.col === 'activity'" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/><path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>

            <th
              class="py-3.5 px-5 w-[220px] text-right cursor-pointer transition-colors"
              :class="isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-200/60'"
              @click="$emit('sort', 'status')"
            >
              <div class="flex items-center justify-end gap-1.5">
                <span>Status</span>
                <svg v-if="currentSort.col === 'status'" class="w-3.5 h-3.5 text-[#58b347] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                  <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/><path v-else d="m18 15-6-6-6 6"/>
                </svg>
              </div>
            </th>
          </tr>
        </thead>

        <tbody class="divide-y text-xs" :class="isDark ? 'divide-slate-800 bg-slate-900' : 'divide-slate-200 bg-white'">
          <tr v-if="!threads || threads.length === 0">
            <td colspan="6" class="p-12 text-center text-slate-400 font-bold">
              Brak wątków zgłoszeń pasujących do wybranych filtrów.
            </td>
          </tr>

          <tr
            v-for="(th, idx) in threads"
            :key="th.id"
            @click="$emit('select-thread', th)"
            class="hover:bg-[#eaf5e9]/80 transition-colors cursor-pointer group"
            :class="[
              isDark
                ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/85')
                : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-200/65'),
              isUnread(th) ? 'border-l-4 !border-l-rose-500' : ''
            ]"
          >
            <!-- 1. ID Zgłoszenia + Zlecenie -->
            <td class="py-3.5 px-5 border-r align-middle" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
              <div class="flex items-center gap-1.5">
                <span
                  v-if="isUnread(th)"
                  class="w-2 h-2 rounded-full bg-rose-500 animate-ping shrink-0"
                  title="Nowa aktywność w wątku"
                ></span>
                <span
                  class="font-mono font-black text-[13px] group-hover:text-[#58b347] truncate"
                  :class="isDark ? 'text-slate-100' : 'text-slate-800'"
                >
                  #{{ th.zgl_number }}
                </span>
              </div>
              <div class="flex items-center gap-1.5 mt-0.5 flex-wrap">
                <span
                  v-if="th.work_order_number"
                  class="px-2 py-0.5 rounded-md bg-[#dff1dc] text-slate-900 border border-[#58b347]/50 font-mono text-[9.5px] font-extrabold"
                >
                  Zlecenie #{{ th.work_order_number }}
                </span>
                <span
                  v-else-if="th.merged_into_code"
                  class="px-2 py-0.5 rounded-md border font-mono text-[9.5px] font-bold"
                  :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-300 bg-slate-100 text-slate-800'"
                >
                  🔗 → #{{ th.merged_into_code }}
                </span>
                <span v-else class="text-[10px] font-bold uppercase text-blue-600">
                  {{ th.category || 'AWARIA' }}
                </span>
              </div>
            </td>

            <!-- 2. Stacja QP i Adres -->
            <td class="py-3.5 px-4 border-r align-middle" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
              <div
                v-if="th.qp"
                @click.stop="$emit('open-analytics', th.qp)"
                class="font-mono font-black text-sm text-[#58b347] hover:underline w-fit"
              >
                {{ th.qp }}
              </div>
              <div v-else class="text-[11px] italic text-slate-400 font-semibold">
                Bez numeru QP
              </div>
              <div class="text-[10.5px] text-slate-400 font-medium truncate mt-0.5">
                {{ [th.city, th.street].filter(Boolean).join(', ') || '-' }}
              </div>
            </td>

            <!-- 3. Klient / Kontakt -->
            <td class="py-3.5 px-4 border-r align-middle" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
              <div class="font-extrabold text-xs uppercase line-clamp-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ th.client || 'EKOEN' }}
              </div>
              <div v-if="th.contact_person || th.contact_phone" class="text-[10.5px] text-slate-400 truncate mt-0.5">
                {{ [th.contact_person && th.contact_person.toLowerCase() !== String(th.client || '').toLowerCase() ? th.contact_person : '', th.contact_phone].filter(Boolean).join(' • ') }}
              </div>
            </td>

            <!-- 4. Temat Wątku + podgląd ostatniego wpisu -->
            <td class="py-3.5 px-4 border-r align-middle min-w-0" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
              <div class="font-extrabold text-[13px] line-clamp-1" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                {{ th.title }}
              </div>
              <div class="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                <span v-if="getLastPostPreview(th)" class="text-[#2c6623] dark:text-emerald-400 font-semibold">
                  {{ getLastPostPreview(th) }}
                </span>
                <span v-else-if="th.description">{{ th.description }}</span>
                <span v-else>-</span>
              </div>
            </td>

            <!-- 4. Wpisy i ostatni autor (tylko Imię i Nazwisko + Rola, bez działu) -->
            <td class="py-3.5 px-4 border-r align-middle" :class="isDark ? 'border-slate-800/90' : 'border-slate-200/70'">
              <div class="flex items-center justify-between gap-2">
                <span
                  class="px-2 py-0.5 rounded-full border font-mono text-[10px] font-extrabold"
                  :class="(th.posts || []).length > 0
                    ? (isDark ? 'bg-emerald-500/20 border-emerald-400/40 text-white' : 'bg-[#dff1dc] border-[#58b347]/50 text-slate-900')
                    : (isDark ? 'border-slate-700 text-slate-400' : 'border-slate-200 bg-slate-100 text-slate-600')"
                >
                  💬 {{ (th.posts || []).length }} {{ (th.posts || []).length === 1 ? 'wpis' : 'wpisów' }}
                </span>
                <span class="font-mono text-[10.5px] font-bold text-slate-400">
                  {{ formatShortStamp(th.last_activity_at || th.created_at) }}
                </span>
              </div>
              <div class="text-[10.5px] font-semibold text-slate-500 truncate mt-1">
                {{ getLastActorLabel(th) }}
              </div>
            </td>

            <!-- 5. Równa pigułka statusu z czarnym napisem + strzałka -->
            <td class="py-3.5 px-5 align-middle text-right">
              <div class="inline-flex items-center gap-2.5 justify-end">
                <span
                  class="inline-flex items-center justify-center w-[166px] h-7 px-3 rounded-full border text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap text-center leading-none shadow-2xs"
                  :class="getStatusPill(th).cls"
                >
                  {{ getStatusPill(th).label }}
                </span>
                <svg class="w-4 h-4 text-slate-300 group-hover:text-[#58b347] group-hover:translate-x-0.5 transition-all shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6"><polyline points="9 18 15 12 9 6"/></svg>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

  </div>
</template>

<script setup>
import { useHotlineStore } from '../../stores/useHotlineStore'
import { useTheme } from '../../composables/useTheme'
import { formatAccountName } from '../../composables/userFormat'
import SkeletonCard from '../../common/SkeletonCard.vue'

defineProps({
  threads: { type: Array, default: () => [] },
  isLoading: { type: Boolean, default: false },
  currentSort: { type: Object, default: () => ({ col: 'activity', dir: 'desc' }) }
})

defineEmits(['select-thread', 'sort', 'open-analytics', 'copy'])

const hotlineStore = useHotlineStore()
const { isDark } = useTheme()

const isUnread = (th) => hotlineStore.isThreadUnreadForMyDept(th)

const getStatusPill = (th) => {
  const vs = String(th?.verification_status || '').toUpperCase()
  const dark = isDark.value

  if (th?.work_order_number) {
    return {
      label: 'W realizacji (Serwis)',
      cls: dark ? 'bg-emerald-500/25 text-white border-emerald-400/50' : 'bg-[#dff1dc] text-slate-900 border-[#58b347]/55'
    }
  }
  if (vs === 'MERGED' || th?.merged_into_code) {
    return {
      label: 'Podpięte',
      cls: dark ? 'bg-purple-500/25 text-white border-purple-400/50' : 'bg-purple-100/90 text-slate-900 border-purple-300'
    }
  }
  if (vs === 'REJECTED') {
    return {
      label: 'Odrzucone',
      cls: dark ? 'bg-rose-500/25 text-white border-rose-400/50' : 'bg-rose-100 text-slate-900 border-rose-300'
    }
  }
  if (vs === 'RESOLVED_DEPT') {
    return {
      label: 'Zamknięte',
      cls: dark ? 'bg-emerald-600/30 text-white border-emerald-400/60' : 'bg-emerald-200/85 text-slate-900 border-emerald-400'
    }
  }
  if (vs === 'HOTLINE_TRIAGE') {
    return {
      label: 'Do rozdzielenia',
      cls: dark ? 'bg-amber-500/25 text-white border-amber-400/50' : 'bg-amber-100/95 text-slate-900 border-amber-300'
    }
  }
  if (vs === 'HOTLINE_INFO_REQ' || vs === 'INFO_REQUESTED') {
    return {
      label: 'Do uzupełnienia',
      cls: dark ? 'bg-pink-500/25 text-white border-pink-400/50' : 'bg-pink-100/90 text-slate-900 border-pink-300'
    }
  }
  return {
    label: 'Przekazane dalej',
    cls: dark ? 'bg-sky-500/25 text-white border-sky-400/50' : 'bg-sky-100/90 text-slate-900 border-sky-300'
  }
}

const getLastPostPreview = (th) => {
  const last = th.posts?.length ? th.posts[th.posts.length - 1] : null
  return last?.message ? last.message.replace(/\s+/g, ' ').slice(0, 68) : ''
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
</script>