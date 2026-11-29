<template>
  <div class="bg-white border border-slate-200/80 rounded-2xl shadow-sm relative z-10 w-full min-w-0 pb-8">
    <table class="w-full min-w-[920px] text-left border-collapse table-fixed select-none relative z-10">
      <thead class="bg-slate-50 border-b border-slate-200 text-[10px] font-black text-slate-400 uppercase tracking-widest sticky top-0 z-[100] shadow-sm hover:z-[110]">
        <tr>
          <th v-for="(col, idx) in visibleColumns" :key="col.id" 
              :draggable="!col.locked"
              @dragstart="$emit('drag-start', idx)"
              @dragover.prevent
              @drop="$emit('drop-col', idx)"
              :style="col.width === 'auto' ? '' : `width: ${col.width};`" 
              class="py-3.5 px-3 border-r border-slate-100 last:border-none cursor-pointer hover:bg-slate-100 transition-colors" 
              @click="col.sortable ? $emit('sort', col.id) : null">
            
            <div v-if="col.id === 'actions'" class="flex items-center justify-between w-full">
               <div class="stations-m-tooltip-wrapper inline-flex pointer-events-auto">
                 <div @click.stop="$emit('toggle-select-all')" class="w-1.5 h-5 rounded-full cursor-pointer transition-all" :class="isAllSelected ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-300 hover:bg-slate-400'"></div>
                 <div class="stations-m-tooltip stations-m-tooltip-bottom stations-m-tooltip-left">Zaznacz widoczne</div>
               </div>
               <span class="pointer-events-none truncate mx-1">{{ col.label }}</span>
               <div class="stations-m-tooltip-wrapper inline-flex pointer-events-auto">
                 <button @click.stop="$emit('toggle-mute-all')" class="transition-colors" :class="selectedIds.length > 0 ? 'text-amber-500 hover:text-amber-600' : 'text-slate-300 hover:text-amber-500'">
                   <svg class="w-4 h-4 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                 </button>
                 <div class="stations-m-tooltip stations-m-tooltip-bottom stations-m-tooltip-left">Wycisz / Odwycisz zaznaczone</div>
               </div>
            </div>
            <div v-else class="flex items-center gap-1 justify-between w-full pointer-events-none min-w-0">
              <span class="truncate">{{ col.label }}</span>
              <svg v-if="col.sortable && currentSort.col === col.id" class="w-3.5 h-3.5 text-[#58b347] inline ml-1 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <path v-if="currentSort.dir === 'asc'" d="m6 9 6 6 6-6"/>
                <path v-else d="m18 15-6-6-6 6"/>
              </svg>
              <svg v-else-if="col.sortable" class="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 inline ml-1 shrink-0 transition-colors" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>
            </div>
          </th>
        </tr>
      </thead>
      
      <tbody class="text-xs divide-y divide-slate-100 bg-white">
        <tr v-if="stations.length === 0">
          <td :colspan="visibleColumns.length" class="p-12 text-center text-slate-400 font-bold bg-white">Brak stacji w bazie spełniających zadane kryteria.</td>
        </tr>
        
        <tr v-for="s in stations" :key="s.id" class="hover:bg-slate-50/80 transition-colors group" :class="mutedIds.has(s.id) ? 'opacity-40' : ''">
          <td v-for="col in visibleColumns" :key="col.id" class="py-3 px-3 border-r border-slate-50 last:border-r-0 relative align-middle min-w-0">
            
            <!-- AKCJE -->
            <div v-if="col.id === 'actions'" class="flex items-center gap-2.5 align-middle">
              <div @click.stop="$emit('toggle-select', s.id)" class="w-1.5 h-6 rounded-full cursor-pointer transition-all shrink-0" :class="selectedIds.includes(s.id) ? 'bg-[#58b347] shadow-[0_0_8px_rgba(88,179,71,0.6)] scale-y-110' : 'bg-slate-200 group-hover:bg-slate-300'"></div>
              <div class="flex items-center gap-1.5 text-slate-300">
                <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                  <button @click.stop="jumpToMap(s)" class="hover:text-blue-500 transition-colors"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg></button>
                  <div class="stations-m-tooltip stations-m-tooltip-bottom">Skok do mapy</div>
                </div>
                <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                  <button @click.stop="$emit('open-edit', s.id)" class="hover:text-[#58b347] transition-colors"><svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg></button>
                  <div class="stations-m-tooltip stations-m-tooltip-bottom">Edytuj Stację</div>
                </div>
                <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                  <button @click.stop="$emit('toggle-mute', s.id)" class="transition-colors" :class="mutedIds.has(s.id) ? '' : 'hover:text-amber-500'">
                    <svg v-if="mutedIds.has(s.id)" class="w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>
                    <svg v-else class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
                  </button>
                  <div class="stations-m-tooltip stations-m-tooltip-bottom">{{ mutedIds.has(s.id) ? 'Odwycisz' : 'Wycisz awarię' }}</div>
                </div>
              </div>
            </div>

            <!-- PUBLIC ID -->
            <div v-else-if="col.id === 'public_id'" class="font-black text-slate-800 text-xs align-middle">
              <div class="stations-m-tooltip-wrapper w-full flex items-center min-w-0">
                 <span @click.stop="$emit('open-analytics', getShortId(s.public_id))" class="truncate block w-full cursor-pointer hover:text-[#58b347] transition-colors">{{ getShortId(s.public_id) }}</span>
                 <div class="stations-m-tooltip stations-m-tooltip-left">Otwórz analitykę (Pełne ID: {{ s.public_id || '-' }})</div>
              </div>
            </div>

            <!-- CLIENT -->
            <div v-else-if="col.id === 'client'" class="font-extrabold text-slate-700 text-xs align-middle">
              <div class="stations-m-tooltip-wrapper w-full flex items-center min-w-0">
                 <span class="truncate block w-full">{{ getClientName(s.client_id) }}</span>
                 <div class="stations-m-tooltip">{{ getClientName(s.client_id) }}</div>
              </div>
            </div>

            <!-- LOCATION -->
            <div v-else-if="col.id === 'location'" class="font-medium text-slate-600 text-xs align-middle">
              <div class="flex items-center w-full min-w-0">
                <div class="stations-m-tooltip-wrapper flex-1 flex items-center min-w-0">
                  <span class="truncate w-full">{{ getLocationString(s) }}</span>
                  <div class="stations-m-tooltip stations-m-tooltip-right">{{ getLocationString(s) }}</div>
                </div>
                <div v-if="!s.gps_lat || !s.gps_lng || String(s.gps_lat).trim() === ''" class="stations-m-tooltip-wrapper inline-flex min-w-0">
                  <svg class="w-3.5 h-3.5 text-amber-500 shrink-0 ml-1.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><path d="m16.2 7.8-2 6.3-6.4 2.1 2-6.3z"/></svg>
                  <div class="stations-m-tooltip">Brak koordynatów GPS</div>
                </div>
              </div>
            </div>

            <!-- REGION (Natywny element Vue zamiast v-html) -->
            <div v-else-if="col.id === 'region'" class="align-middle">
              <span
                class="px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase inline-flex items-center gap-1.5 truncate max-w-full border text-slate-700"
                :class="getRegionMeta(s.region || s.country).cls"
                :style="getRegionMeta(s.region || s.country).style"
              >
                <span v-if="getRegionMeta(s.region || s.country).flag" class="text-sm leading-none">{{ getRegionMeta(s.region || s.country).flag }}</span>
                <span v-else-if="getRegionMeta(s.region || s.country).dot" class="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"></span>
                <span class="truncate">{{ getRegionMeta(s.region || s.country).label }}</span>
              </span>
            </div>

            <!-- MODEL -->
            <div v-else-if="col.id === 'model'" class="font-bold text-slate-600 text-xs align-middle">
              <div class="stations-m-tooltip-wrapper w-full flex items-center min-w-0">
                 <span class="truncate block w-full">{{ s.model || '-' }}</span>
                 <div class="stations-m-tooltip">{{ s.model || '-' }}</div>
              </div>
            </div>

            <!-- UDT (Z kontrolą wygasającego terminu) -->
            <div v-else-if="col.id === 'udt'" class="text-xs align-middle">
              <span :class="getUdtMeta(s.inspection_date).cls">{{ getUdtMeta(s.inspection_date).text }}</span>
            </div>

            <!-- ACTIVE TICKETS (Odczyt O(1) ze zbuforowanej mapy) -->
            <div v-else-if="col.id === 'ticket'" class="text-xs text-left">
               <div v-if="getRowTickets(s.id).length === 0" class="text-slate-300 font-bold block">Brak</div>
               <div v-else class="flex flex-col w-full mt-0.5">
                  <div v-for="t in getRowTickets(s.id)" :key="t.display_id" class="stations-m-tooltip-wrapper w-full flex flex-col items-start text-left min-w-0 mb-3 last:mb-0.5">
                     <div class="font-black text-[#58b347] text-[13px] mb-[2px] truncate w-full text-left">{{ t.display_id }}</div>
                     <div class="text-[10px] font-bold text-slate-500 truncate w-full text-left">
                        <span class="text-slate-400 font-medium">Tech:</span> <span class="text-slate-700">{{ t.technician_id || '-' }}</span>
                     </div>
                     <div class="stations-m-tooltip stations-m-tooltip-bottom text-left min-w-[150px]">
                        <div class="mb-1 text-[10px] text-slate-400">ID ZGŁOSZENIA</div>
                        <div class="font-bold text-white mb-2">{{ t.display_id }}</div>
                        <div class="mb-1 text-[10px] text-slate-400">PRZYPISANY TECHNIK</div>
                        <div class="font-bold text-white">{{ t.technician_id || 'Nieprzypisany' }}</div>
                     </div>
                  </div>
               </div>
            </div>

            <!-- TECH -->
            <div v-else-if="col.id === 'tech'" class="align-middle">
               <template v-if="!s.technician_id || s.technician_id === 'Auto (Geo)'">
                  <span class="text-slate-300 font-bold text-[10px]">BRAK OPIEKUNA</span>
               </template>
               <template v-else-if="String(s.technician_id).includes(',')">
                  <div class="stations-m-tooltip-wrapper inline-flex min-w-0">
                    <span class="border px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase truncate max-w-full block w-fit shadow-sm transition-colors cursor-help text-slate-700" style="background-color: rgba(99, 102, 241, 0.24); border-color: rgba(99, 102, 241, 0.6);">
                       KILKU TECHNIKÓW
                    </span>
                    <div class="stations-m-tooltip stations-m-tooltip-bottom flex flex-col text-left text-[11px] font-medium min-w-[140px]">
                      <div class="mb-1 text-[9px] font-extrabold text-slate-400 uppercase tracking-widest border-b border-slate-600 pb-1">PRZYPISANI TECHNICY</div>
                      <span v-for="tn in String(s.technician_id).split(',').map(x=>x.trim()).filter(Boolean)" :key="tn" class="block py-1.5 border-b border-white/10 last:border-0 font-bold text-white">
                        {{ tn }}
                      </span>
                    </div>
                  </div>
               </template>
               <template v-else>
                  <span class="border px-2.5 py-1 rounded-md text-[10px] font-black tracking-wider uppercase truncate max-w-full block w-fit shadow-sm transition-colors text-slate-700" :style="getSingleTechStyle(s.technician_id)">
                     {{ String(s.technician_id).trim() }}
                  </span>
               </template>
            </div>

            <!-- STATUS (Odczyt O(1) ze zbuforowanej mapy) -->
            <div v-else-if="col.id === 'status'" class="text-left">
               <div v-if="getRowTickets(s.id).length === 0" class="flex flex-col items-start text-left w-full mt-0.5">
                 <span class="text-slate-300 font-bold text-[10px]">BRAK</span>
               </div>
               <div v-else class="flex flex-col items-start text-left w-full mt-0.5">
                 <div v-if="mutedIds.has(s.id)" class="stations-m-tooltip-wrapper mb-3 last:mb-0.5">
                    <span class="bg-slate-100 text-slate-500 border border-slate-300 px-3 py-1 rounded-md text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                      <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span> WYCISZONA
                    </span>
                    <div class="stations-m-tooltip stations-m-tooltip-right">Awaria została wyciszona</div>
                 </div>
                 <template v-else>
                   <div v-for="t in getRowTickets(s.id)" :key="t.display_id" class="flex flex-col w-full gap-1 mb-2.5 last:mb-0">
                     <span
                       class="w-max px-2 py-0.5 border rounded-md text-[9px] font-black uppercase tracking-wider truncate max-w-full text-slate-700 shadow-2xs"
                       :style="getTicketCategoryPillStyle(t.category)"
                       title="Kategoria zgłoszenia"
                     >
                       {{ t.category || 'Brak' }}
                     </span>
                     <span
                       class="w-max px-2 py-0.5 border rounded-md text-[9px] font-black uppercase tracking-wider truncate max-w-full text-slate-700 shadow-2xs"
                       :style="getTicketStatusPillStyle(t.status)"
                       title="Status zgłoszenia"
                     >
                       {{ t.status || 'Brak' }}
                     </span>
                   </div>
                 </template>
               </div>
            </div>

          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStationsStore } from '../../stores/useStationsStore'
import { useMapStore } from '../../stores/useMapStore'
import { useClientsStore } from '../../stores/useClientsStore'
import { useSettingsStore } from '../../stores/useSettingsStore'

const props = defineProps({
  stations: { type: Array, default: () => [] },
  isLoading: Boolean,
  visibleColumns: { type: Array, default: () => [] },
  selectedIds: { type: Array, default: () => [] },
  mutedIds: { type: Object, default: () => new Set() },
  currentSort: { type: Object, default: () => ({}) }
})

const emit = defineEmits([
  'sort', 'toggle-select-all', 'toggle-select', 'toggle-mute-all', 'toggle-mute',
  'drag-start', 'drop-col', 'open-analytics', 'open-edit'
])

const store = useStationsStore()
const mapStore = useMapStore()
const clientsStore = useClientsStore()
const settingsStore = useSettingsStore()

const isAllSelected = computed(() =>
  props.stations && props.stations.length > 0 && props.stations.every(s => props.selectedIds.includes(s.id))
)

const getShortId = (fullId) => {
  if (!fullId || fullId === '-') return '-'
  return fullId.split('-').slice(0, 2).join('-')
}

// 1. Słownik O(1) nazw klientów (łączy dane ze stacji oraz żywe zmiany z panelu Klientów)
const clientNameMap = computed(() => {
  const map = new Map()
  ;(store.clients || []).forEach(c => {
    if (c?.id) map.set(String(c.id).toLowerCase(), c.name)
    if (c?.name) map.set(String(c.name).toLowerCase(), c.name)
  })
  ;(clientsStore.clients || []).forEach(c => {
    if (c?.id) map.set(String(c.id).toLowerCase(), c.name)
    if (c?.name) map.set(String(c.name).toLowerCase(), c.name)
  })
  return map
})

const getClientName = (clientId) => {
  if (!clientId) return '-'
  return clientNameMap.value.get(String(clientId).toLowerCase().trim()) || clientId
}

// 2. Słownik O(1) aktywnych zgłoszeń dla aktualnie wyrenderowanych wierszy (eliminuje 4x skanowanie na wiersz)
const rowTicketsMap = computed(() => {
  // Jawna zależność od store.tickets gwarantuje natychmiastowe przeliczenie po aktualizacji zgłoszeń
  void store.tickets
  const map = new Map()
  ;(props.stations || []).forEach(s => {
    map.set(s.id, store.getStationActiveTickets(s) || [])
  })
  return map
})

const getRowTickets = (stationId) => rowTicketsMap.value.get(stationId) || []

// 3. Słownik O(1) stylów kolorystycznych techników
const hexToRgba = (hex, alpha) => {
  if (!hex || !hex.startsWith('#')) return `rgba(var(--ekoen-primary-rgb), ${alpha})`
  const c = hex.substring(1)
  const num = parseInt(c.length === 3 ? c.split('').map(x => x + x).join('') : c, 16)
  return `rgba(${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}, ${alpha})`
}

const techStyleMap = computed(() => {
  const colorByTech = new Map()

  ;(store.techList || []).forEach(t => {
    const name = typeof t === 'string' ? t : t?.name
    const color = typeof t === 'object' ? (t.zone_color || t.color) : ''
    if (name && color) colorByTech.set(name.trim().toLowerCase(), color)
  })

  ;(mapStore.techs || []).forEach(t => {
    const name = t?.name
    const color = t?.zone_color || t?.color
    if (name && color) colorByTech.set(name.trim().toLowerCase(), color)
  })

  const styleMap = new Map()
  colorByTech.forEach((color, key) => {
    styleMap.set(
      key,
      `background-color: ${hexToRgba(color, 0.26)}; border-color: ${hexToRgba(color, 0.65)};`
    )
  })
  return styleMap
})

const getSingleTechStyle = (techName) => {
  if (!techName) return ''
  const tName = String(techName).split(',')[0].trim().toLowerCase()
  return techStyleMap.value.get(tName) || `background-color: rgba(var(--ekoen-primary-rgb), 0.22); border-color: rgba(var(--ekoen-primary-rgb), 0.6);`
}

const getLocationString = (s) => {
  if (!s) return '-'
  const parts = [s.city, s.street, s.street_number].map(x => String(x || '').trim()).filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : '-'
}

const getUdtMeta = (isoString) => {
  if (!isoString || String(isoString).trim() === '' || isoString === '-') {
    return { text: '-', cls: 'font-medium text-slate-400' }
  }
  const d = new Date(isoString)
  if (isNaN(d.getTime())) return { text: String(isoString), cls: 'font-medium text-slate-500' }

  const formatted = d.toLocaleDateString('pl-PL', { year: 'numeric', month: '2-digit', day: '2-digit' })
  const diffDays = (d.getTime() - Date.now()) / 86400000
  if (diffDays < 0) return { text: `${formatted} !`, cls: 'font-black text-red-600' }
  if (diffDays <= 30) return { text: formatted, cls: 'font-extrabold text-amber-600' }
  return { text: formatted, cls: 'font-medium text-slate-500' }
}

const getRegionMeta = (region) => {
  const rUp = region ? String(region).trim().toUpperCase() : 'POLSKA'
  if (rUp === 'POLSKA' || rUp === 'PL') {
    return { label: 'POLSKA', flag: '🇵🇱', dot: false, cls: 'bg-slate-100/80 border-slate-200/60', style: '' }
  }
  if (rUp === 'SŁOWACJA' || rUp === 'SK' || rUp === 'SVK') {
    return { label: 'SŁOWACJA', flag: '🇸🇰', dot: false, cls: 'bg-slate-100/80 border-slate-200/60', style: '' }
  }
  if (rUp === 'CZECHY' || rUp === 'CZ') {
    return { label: 'CZECHY', flag: '🇨🇿', dot: false, cls: 'bg-slate-100/80 border-slate-200/60', style: '' }
  }
  if (rUp === 'POZA REGIONEM') {
    return {
      label: 'POZA REGIONEM',
      flag: '',
      dot: true,
      cls: '',
      style: 'background-color: rgba(239, 68, 68, 0.22); border-color: rgba(239, 68, 68, 0.58);'
    }
  }
  return {
    label: rUp,
    flag: '',
    dot: false,
    cls: '',
    style: 'background-color: rgba(59, 130, 246, 0.22); border-color: rgba(59, 130, 246, 0.58);'
  }
}

const getTicketCategoryPillStyle = (category) => {
  const cat = String(category || '').toLowerCase()
  if (cat.includes('awaria') || cat.includes('napraw') || cat.includes('repair')) {
    return 'background-color: rgba(239, 68, 68, 0.16); border-color: rgba(239, 68, 68, 0.45);'
  }
  if (cat.includes('przegl') || cat.includes('inspect') || cat.includes('udt')) {
    return 'background-color: rgba(14, 165, 233, 0.16); border-color: rgba(14, 165, 233, 0.45);'
  }
  if (cat.includes('uruchom') || cat.includes('commission')) {
    return 'background-color: rgba(245, 158, 11, 0.18); border-color: rgba(245, 158, 11, 0.48);'
  }
  return 'background-color: rgba(148, 163, 184, 0.16); border-color: rgba(148, 163, 184, 0.42);'
}

const getTicketStatusPillStyle = (status) => {
  const st = String(status || '').toLowerCase()
  if (st.includes('części') || st.includes('czesci') || st.includes('parts') || st.includes('wstrzym')) {
    return 'background-color: rgba(245, 158, 11, 0.26); border-color: rgba(245, 158, 11, 0.62);'
  }
  if (st.includes('realizac') || st.includes('nowe') || st.includes('open') || st.includes('awaria')) {
    return 'background-color: rgba(239, 68, 68, 0.24); border-color: rgba(239, 68, 68, 0.60);'
  }
  if (st.includes('wykonan') || st.includes('zrealizowan') || st.includes('rozlicz') || st.includes('closed')) {
    return 'background-color: rgba(16, 185, 129, 0.24); border-color: rgba(16, 185, 129, 0.60);'
  }
  return 'background-color: rgba(99, 102, 241, 0.24); border-color: rgba(99, 102, 241, 0.60);'
}

const jumpToMap = (s) => {
  if (!s) return
  if (!s.gps_lat || !s.gps_lng || String(s.gps_lat).trim() === '') {
    alert('Ta stacja nie posiada jeszcze przypisanych współrzędnych GPS.')
    return
  }
  settingsStore.requestMapJump(s)
}
</script>

<style scoped>
:deep(.stations-m-tooltip-wrapper) { position: relative; display: inline-flex; align-items: center; justify-content: flex-start; cursor: help; min-width: 0; }
:deep(.stations-m-tooltip) { 
  visibility: hidden; opacity: 0; transition: all 0.2s ease; 
  pointer-events: none; position: absolute; 
  bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%) translateY(4px); 
  z-index: 99999; white-space: nowrap; background: #1e293b; color: #fff; 
  padding: 6px 12px; border-radius: 8px; font-size: 11px; 
  box-shadow: 0 10px 25px -5px rgba(0,0,0,0.2); font-weight: 600; 
}
:deep(.stations-m-tooltip::after) {
  content: ''; position: absolute; top: 100%; left: 50%; transform: translateX(-50%);
  border-width: 5px; border-style: solid; border-color: #1e293b transparent transparent transparent;
}
:deep(.stations-m-tooltip-right) { left: auto; right: 0; transform: translateX(0) translateY(4px); }
:deep(.stations-m-tooltip-right::after) { left: auto; right: 15px; transform: translateX(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip) { visibility: visible; opacity: 1; transform: translateX(-50%) translateY(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-right) { transform: translateX(0) translateY(0); }

:deep(.stations-m-tooltip.stations-m-tooltip-bottom) {
  top: calc(100% + 6px); bottom: auto; transform: translateX(-50%) translateY(-4px);
}
:deep(.stations-m-tooltip-bottom::after) {
  bottom: 100%; top: auto; border-color: transparent transparent #1e293b transparent;
}
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-bottom) { transform: translateX(-50%) translateY(0); }

:deep(.stations-m-tooltip-left) { left: 0; right: auto; transform: translateX(0) translateY(4px); }
:deep(.stations-m-tooltip-left::after) { left: 15px; transform: translateX(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-left) { transform: translateX(0) translateY(0); }
:deep(.stations-m-tooltip-wrapper:hover > .stations-m-tooltip.stations-m-tooltip-bottom.stations-m-tooltip-left) { transform: translateX(0) translateY(0); }
</style>