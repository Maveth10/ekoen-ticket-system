import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './useAuthStore'
import { useSettingsStore } from './useSettingsStore'
import { useBillingsStore } from './useBillingsStore'
import { useOffersStore } from './useOffersStore'
import { useTicketsStore } from './useTicketsStore'
import { useScheduleStore, canViewTechAbsenceDetails, resolveAbsenceDisplayMeta } from './useScheduleStore'
import { useStationsStore } from './useStationsStore'
import { useMapStore } from './useMapStore'
import { useStorageStore } from './useStorageStore'
import { enqueueSyncTask, isChannelBusy, normalizeShortQp } from '../composables/useModalIntelligence'
import { idbGetCache, idbSetCache } from '../composables/storageShield'
import { formatAccountName } from '../composables/userFormat'

const LOCAL_MODELS_KEY = 'ekoen_custom_analytics_models_v2'
const HUB_CACHE_KEY = 'CACHE_ANALYTICS_HUB_V2'
export const ANALYTICS_UI_KEY = 'EKOEN_ANALYTICS_UI'

const isInternalEkoenCode = (code) =>
  /^(EE_|EKO[-_]|OES[/_]|SERWIS[/_]|BEZ-QP[-_]|GT[-_]|(?:QP|ST)-\d+-\d{3})/i.test(String(code || '').replace(/^#/, '').trim())

const inferChargerPowerKw = (modelStr, explicitVal = 0) => {
  const num = Number(explicitVal) || 0
  if (num > 0) return num
  const s = String(modelStr || '').toUpperCase()
  const mNum = s.match(/\b(1500|720|600|400|360|350|300|240|200|180|150|120|90|60|50|40|22|11)\b/)
  return mNum ? Number(mNum[1]) : 0
}

export const COLOR_THEMES = {
  EKOEN: { label: 'Ekoen Zielony', colors: ['#58b347', '#0284c7', '#0d9488', '#8b5cf6', '#f59e0b', '#2563eb', '#059669', '#e11d48', '#4f46e5', '#64748b'] },
  OCEAN: { label: 'Oceaniczny Błękit', colors: ['#0284c7', '#2563eb', '#0891b2', '#4f46e5', '#0d9488', '#38bdf8', '#1d4ed8', '#6366f1', '#06b6d4', '#475569'] },
  SPECTRUM: { label: 'Kontrastowe Spektrum', colors: ['#2563eb', '#58b347', '#f59e0b', '#e11d48', '#8b5cf6', '#0d9488', '#ea580c', '#4f46e5', '#db2777', '#64748b'] },
  VIOLET: { label: 'Nowoczesny Fiolet', colors: ['#7c3aed', '#4f46e5', '#9333ea', '#2563eb', '#c026d3', '#6366f1', '#db2777', '#0284c7', '#a855f7', '#64748b'] },
  AMBER: { label: 'Energia / Finanse', colors: ['#d97706', '#ea580c', '#f59e0b', '#58b347', '#dc2626', '#ca8a04', '#0284c7', '#b45309', '#16a34a', '#57534e'] },
  ROSE: { label: 'Audyt / Alerty', colors: ['#e11d48', '#dc2626', '#f97316', '#f59e0b', '#9333ea', '#0284c7', '#be123c', '#58b347', '#fb7185', '#64748b'] }
}

export const CHART_TYPES_META = [
  { id: 'BAR', label: 'Słupkowy', desc: 'Klasyczne zestawienie pionowe' },
  { id: 'STACKED_BAR', label: 'Skumulowany 2D', desc: 'Słupki podzielone wg podgrupy' },
  { id: 'GROUPED_BAR', label: 'Grupowany 2D', desc: 'Porównanie serii obok siebie' },
  { id: 'HBAR', label: 'Ranking poziomy', desc: 'Czytelny ranking Top N' },
  { id: 'PARETO', label: 'Pareto 80/20', desc: 'Słupki + krzywa skumulowana %' },
  { id: 'COMBO', label: 'Combo (2 osie)', desc: 'Słupki (Oś 1) + Linia (Oś 2)' },
  { id: 'LINE', label: 'Liniowy', desc: 'Trend zmian w czasie' },
  { id: 'AREA', label: 'Powierzchniowy', desc: 'Wypełniony wykres wolumenu' },
  { id: 'DONUT', label: 'Pierścieniowy', desc: 'Struktura procentowa całości' },
  { id: 'FUNNEL', label: 'Lejek procesowy', desc: 'Konwersja między etapami' },
  { id: 'TREEMAP', label: 'Mapa drzewa', desc: 'Kafelki proporcjonalne do wagi' },
  { id: 'HEATMAP', label: 'Mapa ciepła 2D', desc: 'Tabela przestawna z kolorami' }
]

export const DYNAMIC_PERIODS = [
  { id: 'ALL', label: 'Cały dostępny okres' },
  { id: 'THIS_MONTH', label: 'Bieżący miesiąc (Dynamiczny)' },
  { id: 'PREV_MONTH', label: 'Poprzedni miesiąc (Dynamiczny)' },
  { id: 'LAST_30_DAYS', label: 'Ostatnie 30 dni (Dynamiczny)' },
  { id: 'LAST_90_DAYS', label: 'Ostatnie 90 dni (Dynamiczny)' },
  { id: 'THIS_QUARTER', label: 'Bieżący kwartał (Dynamiczny)' },
  { id: 'YTD', label: 'Od początku roku — YTD (Dynamiczny)' },
  { id: 'LAST_12_MONTHS', label: 'Ostatnie 12 miesięcy (Dynamiczny)' },
  { id: 'CUSTOM', label: 'Własny przedział dat (Od – Do)' }
]

export const CATEGORY_TABS = [
  { id: 'KSIĘGOWOŚĆ', label: 'Księgowość i Rozliczenia' },
  { id: 'FINANSE', label: 'Finanse i Marża' },
  { id: 'SERWIS', label: 'Serwis i Zgłoszenia' },
  { id: 'ZESPÓŁ', label: 'Zespół i Grafik' },
  { id: 'OFERTY', label: 'Oferty Handlowe CPQ' },
  { id: 'MAGAZYN_STACJE', label: 'Infrastruktura i Magazyn' },
  { id: 'MOJE RAPORTY', label: '★ Moje Modele' }
]

export const DATASET_SCHEMAS = {
  BILLINGS: {
    id: 'BILLINGS',
    label: 'Rozliczenia i Księgowość (EEP EUR + EKOEN PLN)',
    dateField: 'date',
    dimensions: [
      { key: 'month', label: 'Miesiąc realizacji (RRRR-MM)' },
      { key: 'quarter', label: 'Kwartał realizacji (RRRR-Q)' },
      { key: 'year', label: 'Rok realizacji' },
      { key: 'mode', label: 'Tryb rozliczenia (EEP vs EKOEN)' },
      { key: 'client', label: 'Klient / Płatnik' },
      { key: 'tech', label: 'Serwisant realizujący' },
      { key: 'visit_info', label: 'Numer wizyty (Wizyta I, II, III...)' },
      { key: 'status', label: 'Status bilingu' },
      { key: 'invoice_issued', label: 'Wystawiono fakturę (TAK / NIE)' },
      { key: 'qp', label: 'Stacja QP' },
      { key: 'revisit', label: 'Wymagana ponowna wizyta' },
      { key: 'lodging', label: 'Nocleg w trasie' },
      { key: 'has_report_flag', label: 'Posiada podpięty Raport PDF' }
    ],
    metrics: [
      { key: 'total_revenue_pln', label: 'Łączny przychód w PLN (EEP wg NBP + EKOEN)', agg: 'sum', unit: 'PLN' },
      { key: 'net_margin_pln', label: 'Szacowana marża po kosztach (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'total_costs_pln', label: 'Łączne koszty własne i robocze (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'eur', label: 'Suma kwot EEP (EUR)', agg: 'sum', unit: 'EUR' },
      { key: 'pln', label: 'Suma kwot EKOEN do FV (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'internal_pln', label: 'Zlecenia wewnętrzne bez FV (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'labor_pln', label: 'Koszty robocze EKOEN (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'order_cost_eur', label: 'Dodatkowe koszty EEP (EUR)', agg: 'sum', unit: 'EUR' },
      { key: 'avg_revenue_pln', label: 'Średni przychód na zlecenie (PLN)', field: 'total_revenue_pln', agg: 'avg', distinctField: 'order_key', unit: 'PLN' },
      { key: 'avg_visit_revenue_pln', label: 'Średni przychód na wizytę (PLN)', field: 'total_revenue_pln', agg: 'avg', unit: 'PLN' },
      { key: 'settled_count', label: 'Liczba rozliczonych zleceń', field: 'settled_order_key', agg: 'distinct', unit: 'rozl.' },
      { key: 'count', label: 'Wszystkie zlecenia w puli bilingu', field: 'order_key', agg: 'distinct', unit: 'zlec.' },
      { key: 'visits_count', label: 'Suma odbytych wizyt', agg: 'sum', unit: 'wiz.' },
      { key: 'rbh', label: 'Suma roboczogodzin (RBH)', agg: 'sum', unit: 'h' },
      { key: 'km', label: 'Przejechane kilometry', agg: 'sum', unit: 'km' }
    ],
    columns: [
      { key: 'id', label: 'Nr zlecenia', type: 'code' },
      { key: 'visit_info', label: 'Wizyta', type: 'badge' },
      { key: 'mode', label: 'Tryb', type: 'badge' },
      { key: 'month', label: 'Miesiąc', type: 'text' },
      { key: 'date', label: 'Data realizacji', type: 'text' },
      { key: 'client', label: 'Klient', type: 'text' },
      { key: 'qp', label: 'Stacja QP', type: 'code' },
      { key: 'tech', label: 'Serwisant', type: 'text' },
      { key: 'status', label: 'Status', type: 'badge' },
      { key: 'offer_number', label: 'Nr oferty OES', type: 'code' },
      { key: 'invoice_issued', label: 'FV?', type: 'badge' },
      { key: 'eur', label: 'Kwota EEP (EUR)', type: 'money_eur' },
      { key: 'pln', label: 'Kwota EKOEN (PLN)', type: 'money_pln' },
      { key: 'total_revenue_pln', label: 'Przychód łącznie (PLN)', type: 'money_pln' },
      { key: 'total_costs_pln', label: 'Koszty łącznie (PLN)', type: 'money_pln' },
      { key: 'net_margin_pln', label: 'Marża netto (PLN)', type: 'money_pln' },
      { key: 'internal_pln', label: 'Wew. bez FV (PLN)', type: 'money_pln' },
      { key: 'labor_pln', label: 'Koszt roboczy (PLN)', type: 'money_pln' },
      { key: 'rbh', label: 'RBH', type: 'number' },
      { key: 'route', label: 'Trasa', type: 'text' },
      { key: 'km', label: 'Km', type: 'number' },
      { key: 'lodging', label: 'Nocleg', type: 'badge' },
      { key: 'revisit', label: 'Ponowna wiz.', type: 'badge' },
      { key: 'items_summary', label: 'Zakres / Pozycje', type: 'text' },
      { key: 'report_url', label: 'Raport PDF', type: 'link' }
    ]
  },

  OFFERS: {
    id: 'OFFERS',
    label: 'Oferty Handlowe i Wyceny (CPQ)',
    dateField: 'date',
    dimensions: [
      { key: 'month', label: 'Miesiąc oferty (RRRR-MM)' },
      { key: 'quarter', label: 'Kwartał oferty' },
      { key: 'status_offer', label: '1. Etap oferty' },
      { key: 'status_exec', label: '2. Etap realizacji' },
      { key: 'status_billing', label: '3. Etap fakturowania' },
      { key: 'client', label: 'Klient' },
      { key: 'is_collective', label: 'Faktura zbiorcza (TAK / NIE)' },
      { key: 'author', label: 'Autor oferty' },
      { key: 'qp', label: 'Stacja QP' }
    ],
    metrics: [
      { key: 'total_netto', label: 'Suma wartości netto (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'total_brutto', label: 'Suma wartości brutto (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'vat_pln', label: 'Suma podatku VAT 23% (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'avg_netto', label: 'Średnia wartość oferty netto (PLN)', field: 'total_netto', agg: 'avg', unit: 'PLN' },
      { key: 'max_netto', label: 'Najwyższa oferta netto (PLN)', field: 'total_netto', agg: 'max', unit: 'PLN' },
      { key: 'count', label: 'Liczba ofert', agg: 'count', unit: 'ofert' }
    ],
    columns: [
      { key: 'offer_number', label: 'Numer oferty', type: 'code' },
      { key: 'date', label: 'Data', type: 'text' },
      { key: 'month', label: 'Miesiąc', type: 'text' },
      { key: 'client', label: 'Klient', type: 'text' },
      { key: 'qp', label: 'Stacje QP', type: 'code' },
      { key: 'project_name', label: 'Przedmiot oferty', type: 'text' },
      { key: 'author', label: 'Autor', type: 'text' },
      { key: 'status_offer', label: 'Status oferty', type: 'badge' },
      { key: 'status_exec', label: 'Realizacja', type: 'badge' },
      { key: 'status_billing', label: 'Fakturowanie', type: 'badge' },
      { key: 'is_collective', label: 'FV zbiorcza', type: 'badge' },
      { key: 'total_netto', label: 'Kwota netto (PLN)', type: 'money_pln' },
      { key: 'total_brutto', label: 'Kwota brutto (PLN)', type: 'money_pln' },
      { key: 'pdf_url', label: 'PDF', type: 'link' }
    ]
  },

  TICKETS: {
    id: 'TICKETS',
    label: 'Zgłoszenia Serwisowe (Axon EEP + Własne EKOEN)',
    dateField: 'date',
    dimensions: [
      { key: 'module', label: 'Źródło (Axon EEP vs EKOEN)' },
      { key: 'status_work', label: 'Status operacyjny' },
      { key: 'is_open_state', label: 'Stan (Otwarte vs Zakończone)' },
      { key: 'status_sys', label: 'Status systemowy' },
      { key: 'tech', label: 'Przypisany serwisant' },
      { key: 'client', label: 'Klient' },
      { key: 'month', label: 'Miesiąc utworzenia' },
      { key: 'quarter', label: 'Kwartał utworzenia' },
      { key: 'category', label: 'Kategoria zlecenia' },
      { key: 'has_report', label: 'Posiada raport PDF (TAK / NIE)' },
      { key: 'audit_alert', label: 'Audyt raportu (OK vs BRAK RAPORTU!)' },
      { key: 'city', label: 'Miasto' },
      { key: 'qp', label: 'Stacja QP' }
    ],
    metrics: [
      { key: 'count', label: 'Liczba zgłoszeń', agg: 'count', unit: 'zgł.' },
      { key: 'distinct_qp', label: 'Liczba unikalnych stacji QP', field: 'qp', agg: 'distinct', unit: 'stacji' }
    ],
    columns: [
      { key: 'code', label: 'ID Zgłoszenia', type: 'code' },
      { key: 'module', label: 'Źródło', type: 'badge' },
      { key: 'date', label: 'Data', type: 'text' },
      { key: 'qp', label: 'Stacja QP', type: 'code' },
      { key: 'client', label: 'Klient', type: 'text' },
      { key: 'city', label: 'Lokalizacja', type: 'text' },
      { key: 'category', label: 'Kategoria', type: 'text' },
      { key: 'tech', label: 'Serwisant', type: 'text' },
      { key: 'status_work', label: 'Status roboczy', type: 'badge' },
      { key: 'has_report', label: 'Raport?', type: 'badge' },
      { key: 'audit_alert', label: 'Audyt', type: 'badge' },
      { key: 'report_url', label: 'Plik PDF', type: 'link' }
    ]
  },

  SCHEDULE: {
    id: 'SCHEDULE',
    label: 'Harmonogram i Czas Pracy w Terenie',
    dateField: 'date',
    dimensions: [
      { key: 'tech', label: 'Serwisant' },
      { key: 'month', label: 'Miesiąc (RRRR-MM)' },
      { key: 'day_of_week', label: 'Dzień tygodnia (Pon–Nd)' },
      { key: 'event_type', label: 'Rodzaj wpisu (Wizyta vs Urlop)' },
      { key: 'subtype', label: 'Podtyp zadania' },
      { key: 'qp', label: 'Stacja QP' }
    ],
    metrics: [
      { key: 'hours', label: 'Suma zaplanowanych godzin', agg: 'sum', unit: 'h' },
      { key: 'count', label: 'Liczba wpisów / wizyt', agg: 'count', unit: 'wiz.' },
      { key: 'avg_hours', label: 'Średni czas trwania wizyty (h)', field: 'hours', agg: 'avg', unit: 'h' }
    ],
    columns: [
      { key: 'date', label: 'Data wizyty', type: 'text' },
      { key: 'day_of_week', label: 'Dzień tyg.', type: 'text' },
      { key: 'tech', label: 'Serwisant', type: 'text' },
      { key: 'event_type', label: 'Typ', type: 'badge' },
      { key: 'subtype', label: 'Podtyp', type: 'text' },
      { key: 'qp', label: 'Stacja QP', type: 'code' },
      { key: 'ticket_id', label: 'Zgłoszenie', type: 'code' },
      { key: 'title', label: 'Tytuł w kalendarzu', type: 'text' },
      { key: 'hours', label: 'Czas (h)', type: 'number' }
    ]
  },

  STATIONS: {
    id: 'STATIONS',
    label: 'Baza Stacji Ładowania (Infrastruktura)',
    dateField: '',
    dimensions: [
      { key: 'client', label: 'Klient / Operator' },
      { key: 'has_fault', label: 'Stan sprawności (Sprawna vs Awaria)' },
      { key: 'model', label: 'Model ładowarki' },
      { key: 'power_segment', label: 'Klasa mocy ładowarki' },
      { key: 'tech', label: 'Technik rejonu' },
      { key: 'city', label: 'Miasto' },
      { key: 'status', label: 'Status w bazie' }
    ],
    metrics: [
      { key: 'count', label: 'Liczba stacji ładowania', agg: 'count', unit: 'stacji' },
      { key: 'power_kw', label: 'Łączna moc zainstalowana (kW)', agg: 'sum', unit: 'kW' },
      { key: 'avg_power_kw', label: 'Średnia moc stacji (kW)', field: 'power_kw', agg: 'avg', unit: 'kW' }
    ],
    columns: [
      { key: 'qp', label: 'Numer QP', type: 'code' },
      { key: 'client', label: 'Klient', type: 'text' },
      { key: 'city', label: 'Miasto', type: 'text' },
      { key: 'model', label: 'Model', type: 'text' },
      { key: 'power_segment', label: 'Klasa mocy', type: 'badge' },
      { key: 'power_kw', label: 'Moc (kW)', type: 'number' },
      { key: 'tech', label: 'Technik rejonu', type: 'text' },
      { key: 'has_fault', label: 'Stan', type: 'badge' },
      { key: 'active_ticket_id', label: 'Aktywne zgłoszenie', type: 'code' }
    ]
  },

  PARTS: {
    id: 'PARTS',
    label: 'Magazyn Części (Stany i Wycena)',
    dateField: '',
    dimensions: [
      { key: 'category', label: 'Kategoria części' },
      { key: 'stock_alert', label: 'Status zapasu (Niski stan vs W normie)' },
      { key: 'name', label: 'Nazwa części' },
      { key: 'sku', label: 'Indeks SKU' }
    ],
    metrics: [
      { key: 'stock_value_pln', label: 'Łączna wartość magazynowa netto (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'zg_value_pln', label: 'Wartość w Magazynie Centralnym ZG (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'field_value_pln', label: 'Wartość w autach techników (PLN)', agg: 'sum', unit: 'PLN' },
      { key: 'total_stock', label: 'Suma sztuk w obiegu (ZG + Auta)', agg: 'sum', unit: 'szt.' },
      { key: 'zg_stock', label: 'Stan w Magazynie Centralnym ZG', agg: 'sum', unit: 'szt.' },
      { key: 'field_stock', label: 'Stan w autach serwisantów', agg: 'sum', unit: 'szt.' },
      { key: 'used_stock', label: 'Łącznie zużyte sztuki', agg: 'sum', unit: 'szt.' },
      { key: 'count', label: 'Liczba indeksów SKU', agg: 'count', unit: 'SKU' }
    ],
    columns: [
      { key: 'sku', label: 'Indeks SKU', type: 'code' },
      { key: 'name', label: 'Nazwa części', type: 'text' },
      { key: 'category', label: 'Kategoria', type: 'badge' },
      { key: 'stock_alert', label: 'Alert ZG', type: 'badge' },
      { key: 'zg_stock', label: 'Magazyn ZG', type: 'number' },
      { key: 'field_stock', label: 'W autach', type: 'number' },
      { key: 'total_stock', label: 'W obiegu', type: 'number' },
      { key: 'used_stock', label: 'Zużyte', type: 'number' },
      { key: 'unit_price', label: 'Cena jedn. (PLN)', type: 'money_pln' },
      { key: 'stock_value_pln', label: 'Wartość (PLN)', type: 'money_pln' }
    ]
  },

  STORAGE_LOGS: {
    id: 'STORAGE_LOGS',
    label: 'Operacje i Zużycia Magazynowe (Logi)',
    dateField: 'date',
    dimensions: [
      { key: 'operation_type', label: 'Typ operacji (DOSTAWA / PRZESUNIĘCIE / ZUŻYCIE)' },
      { key: 'month', label: 'Miesiąc operacji' },
      { key: 'location', label: 'Technik / Lokalizacja' },
      { key: 'part_name', label: 'Część zamienna' },
      { key: 'ticket_id', label: 'Powiązane zlecenie' }
    ],
    metrics: [
      { key: 'quantity', label: 'Suma sztuk w operacjach', agg: 'sum', unit: 'szt.' },
      { key: 'count', label: 'Liczba operacji magazynowych', agg: 'count', unit: 'oper.' }
    ],
    columns: [
      { key: 'date', label: 'Data', type: 'text' },
      { key: 'operation_type', label: 'Operacja', type: 'badge' },
      { key: 'part_sku', label: 'SKU', type: 'code' },
      { key: 'part_name', label: 'Nazwa części', type: 'text' },
      { key: 'quantity', label: 'Ilość', type: 'number' },
      { key: 'location', label: 'Lokalizacja / Technik', type: 'text' },
      { key: 'ticket_id', label: 'Zlecenie', type: 'code' },
      { key: 'notes', label: 'Uwagi', type: 'text' }
    ]
  },

  REPORTS: {
    id: 'REPORTS',
    label: 'Archiwum Wygenerowanych Raportów i Protokołów PDF',
    dateField: 'date',
    dimensions: [
      { key: 'doc_type', label: 'Typ dokumentu (EEP / EKOEN / 5.1–5.5)' },
      { key: 'tech', label: 'Serwisant' },
      { key: 'month', label: 'Miesiąc wizyty' },
      { key: 'client', label: 'Klient' },
      { key: 'qp', label: 'Stacja QP' }
    ],
    metrics: [
      { key: 'count', label: 'Liczba wygenerowanych dokumentów PDF', agg: 'count', unit: 'dok.' }
    ],
    columns: [
      { key: 'date', label: 'Data wizyty', type: 'text' },
      { key: 'doc_type', label: 'Typ dokumentu', type: 'badge' },
      { key: 'order_id', label: 'Nr zlecenia', type: 'code' },
      { key: 'qp', label: 'Stacja QP', type: 'code' },
      { key: 'client', label: 'Klient', type: 'text' },
      { key: 'tech', label: 'Serwisant', type: 'text' },
      { key: 'visit_nr', label: 'Wizyta #', type: 'number' },
      { key: 'file_name', label: 'Nazwa pliku', type: 'text' },
      { key: 'pdf_url', label: 'Otwórz PDF', type: 'link' }
    ]
  }
}

const mkPreset = (id, category, name, isDynamic, cfg) => ({
  id,
  category,
  name,
  isBuiltIn: true,
  isDynamic,
  config: {
    dataset: 'BILLINGS',
    chartType: 'BAR',
    colorTheme: 'EKOEN',
    groupBy: 'month',
    subGroupBy: '',
    metricKey: 'total_revenue_pln',
    secondaryMetricKey: 'count',
    dynamicPeriod: 'ALL',
    dateFrom: '',
    dateTo: '',
    filterLogic: 'AND',
    filters: [],
    sortBy: 'VAL_DESC',
    limit: 15,
    groupOthers: true,
    cumulative: false,
    showDataLabels: true,
    showGrid: true,
    targetLine: null,
    targetLabel: '',
    visibleColumns: [],
    ...cfg
  }
})

export const DEFAULT_ANALYTICS_MODELS = [
  mkPreset('ACC_1', 'KSIĘGOWOŚĆ', 'Miesięczne rozliczenia EEP + EKOEN (2D)', false, {
    dataset: 'BILLINGS', chartType: 'STACKED_BAR', colorTheme: 'EKOEN',
    groupBy: 'month', subGroupBy: 'mode', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count', sortBy: 'KEY_ASC', limit: 24
  }),
  mkPreset('ACC_2', 'KSIĘGOWOŚĆ', 'Bieżący miesiąc: Zestawienie do faktur', true, {
    dataset: 'BILLINGS', chartType: 'BAR', colorTheme: 'OCEAN', dynamicPeriod: 'THIS_MONTH',
    groupBy: 'client', subGroupBy: 'mode', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count'
  }),
  mkPreset('ACC_3', 'KSIĘGOWOŚĆ', 'Poprzedni miesiąc: Zamknięcie księgowe', true, {
    dataset: 'BILLINGS', chartType: 'GROUPED_BAR', colorTheme: 'SPECTRUM', dynamicPeriod: 'PREV_MONTH',
    groupBy: 'mode', subGroupBy: 'status', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count'
  }),
  mkPreset('ACC_4', 'KSIĘGOWOŚĆ', 'Alarm FV: EKOEN bez wystawionej faktury (FV: NIE)', false, {
    dataset: 'BILLINGS', chartType: 'HBAR', colorTheme: 'ROSE',
    groupBy: 'client', metricKey: 'pln', secondaryMetricKey: 'count',
    filters: [{ id: 'f1', field: 'mode', op: 'eq', value: 'EKOEN' }, { id: 'f2', field: 'invoice_issued', op: 'eq', value: 'NIE' }]
  }),
  mkPreset('ACC_5', 'KSIĘGOWOŚĆ', 'Kolejka weryfikacji: Wstępnie rozliczone', false, {
    dataset: 'BILLINGS', chartType: 'BAR', colorTheme: 'AMBER',
    groupBy: 'tech', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count',
    filters: [{ id: 'f1', field: 'status', op: 'contains', value: 'Wstępnie' }]
  }),
  mkPreset('ACC_6', 'KSIĘGOWOŚĆ', 'Zlecenia wewnętrzne bez FV i koszty robocze', false, {
    dataset: 'BILLINGS', chartType: 'COMBO', colorTheme: 'VIOLET',
    groupBy: 'month', metricKey: 'internal_pln', secondaryMetricKey: 'labor_pln', sortBy: 'KEY_ASC', limit: 24
  }),
  mkPreset('ACC_7', 'KSIĘGOWOŚĆ', 'Logistyka rozliczeń: Kilometry i noclegi', false, {
    dataset: 'BILLINGS', chartType: 'COMBO', colorTheme: 'OCEAN',
    groupBy: 'month', metricKey: 'km', secondaryMetricKey: 'visits_count', sortBy: 'KEY_ASC', limit: 24
  }),

  mkPreset('FIN_1', 'FINANSE', 'Ostatnie 12 mies.: Trend przychodów (PLN)', true, {
    dataset: 'BILLINGS', chartType: 'AREA', colorTheme: 'EKOEN', dynamicPeriod: 'LAST_12_MONTHS',
    groupBy: 'month', metricKey: 'total_revenue_pln', secondaryMetricKey: 'net_margin_pln', sortBy: 'KEY_ASC', limit: 24
  }),
  mkPreset('FIN_2', 'FINANSE', 'YTD: Przychód narastająco od początku roku', true, {
    dataset: 'BILLINGS', chartType: 'LINE', colorTheme: 'OCEAN', dynamicPeriod: 'YTD', cumulative: true,
    groupBy: 'month', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count', sortBy: 'KEY_ASC', limit: 12
  }),
  mkPreset('FIN_3', 'FINANSE', 'Przychód vs Koszty własne (Analiza marży)', false, {
    dataset: 'BILLINGS', chartType: 'COMBO', colorTheme: 'EKOEN',
    groupBy: 'month', metricKey: 'total_revenue_pln', secondaryMetricKey: 'total_costs_pln', sortBy: 'KEY_ASC', limit: 24
  }),
  mkPreset('FIN_4', 'FINANSE', 'Pareto 80/20: Koncentracja przychodów wg Klientów', false, {
    dataset: 'BILLINGS', chartType: 'PARETO', colorTheme: 'AMBER',
    groupBy: 'client', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count', limit: 15
  }),
  mkPreset('FIN_5', 'FINANSE', 'Macierz przychodów: Klient × Miesiąc (Pivot)', false, {
    dataset: 'BILLINGS', chartType: 'HEATMAP', colorTheme: 'EKOEN',
    groupBy: 'client', subGroupBy: 'month', metricKey: 'total_revenue_pln', limit: 15
  }),
  mkPreset('FIN_6', 'FINANSE', 'Struktura walutowa: EEP (EUR) vs EKOEN (PLN)', false, {
    dataset: 'BILLINGS', chartType: 'DONUT', colorTheme: 'SPECTRUM',
    groupBy: 'mode', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count'
  }),
  mkPreset('FIN_7', 'FINANSE', 'Top 20 najbardziej dochodowych stacji QP', false, {
    dataset: 'BILLINGS', chartType: 'HBAR', colorTheme: 'EKOEN',
    groupBy: 'qp', metricKey: 'total_revenue_pln', secondaryMetricKey: 'net_margin_pln', limit: 20
  }),

  mkPreset('SRV_1', 'SERWIS', 'Ostatnie 30 dni: Zgłoszenia wg statusów', true, {
    dataset: 'TICKETS', chartType: 'BAR', colorTheme: 'OCEAN', dynamicPeriod: 'LAST_30_DAYS',
    groupBy: 'status_work', metricKey: 'count', secondaryMetricKey: 'distinct_qp'
  }),
  mkPreset('SRV_2', 'SERWIS', 'Lejek operacyjny wszystkich zgłoszeń', false, {
    dataset: 'TICKETS', chartType: 'FUNNEL', colorTheme: 'SPECTRUM',
    groupBy: 'status_work', metricKey: 'count'
  }),
  mkPreset('SRV_3', 'SERWIS', 'Napływ zgłoszeń: Axon EEP vs Własne EKOEN', false, {
    dataset: 'TICKETS', chartType: 'STACKED_BAR', colorTheme: 'EKOEN',
    groupBy: 'month', subGroupBy: 'module', metricKey: 'count', sortBy: 'KEY_ASC', limit: 24
  }),
  mkPreset('SRV_4', 'SERWIS', 'Audyt: Zrealizowane zlecenia BEZ raportu PDF!', false, {
    dataset: 'TICKETS', chartType: 'HBAR', colorTheme: 'ROSE',
    groupBy: 'tech', metricKey: 'count',
    filters: [{ id: 'f_aud', field: 'audit_alert', op: 'eq', value: 'BRAK RAPORTU!' }]
  }),
  mkPreset('SRV_5', 'SERWIS', 'Pareto awaryjności: Najczęściej zgłaszane QP', false, {
    dataset: 'TICKETS', chartType: 'PARETO', colorTheme: 'ROSE',
    groupBy: 'qp', metricKey: 'count', limit: 20
  }),
  mkPreset('SRV_6', 'SERWIS', 'Zlecenia wymagające ponownej wizyty (Revisit)', false, {
    dataset: 'BILLINGS', chartType: 'HBAR', colorTheme: 'AMBER',
    groupBy: 'qp', metricKey: 'count', secondaryMetricKey: 'visits_count',
    filters: [{ id: 'f_rev', field: 'revisit', op: 'eq', value: 'TAK' }]
  }),
  mkPreset('SRV_7', 'SERWIS', 'Mapa ciepła serwisu: Serwisant × Status roboczy', false, {
    dataset: 'TICKETS', chartType: 'HEATMAP', colorTheme: 'OCEAN',
    groupBy: 'tech', subGroupBy: 'status_work', metricKey: 'count', limit: 15
  }),

  mkPreset('TEA_1', 'ZESPÓŁ', 'Przerób finansowy i liczba zleceń na technika', false, {
    dataset: 'BILLINGS', chartType: 'COMBO', colorTheme: 'EKOEN',
    groupBy: 'tech', metricKey: 'total_revenue_pln', secondaryMetricKey: 'count', limit: 15
  }),
  mkPreset('TEA_2', 'ZESPÓŁ', 'Bieżący miesiąc: Godziny w terenie wg techników', true, {
    dataset: 'SCHEDULE', chartType: 'BAR', colorTheme: 'OCEAN', dynamicPeriod: 'THIS_MONTH',
    groupBy: 'tech', metricKey: 'hours', secondaryMetricKey: 'count',
    filters: [{ id: 'f_vis', field: 'event_type', op: 'eq', value: 'Wizyta serwisowa' }]
  }),
  mkPreset('TEA_3', 'ZESPÓŁ', 'Bilans czasu zespołu: Wizyty serwisowe vs Urlopy', false, {
    dataset: 'SCHEDULE', chartType: 'STACKED_BAR', colorTheme: 'SPECTRUM',
    groupBy: 'tech', subGroupBy: 'event_type', metricKey: 'hours', secondaryMetricKey: 'count'
  }),
  mkPreset('TEA_4', 'ZESPÓŁ', 'Macierz obłożenia: Serwisant × Miesiąc (Godziny)', false, {
    dataset: 'SCHEDULE', chartType: 'HEATMAP', colorTheme: 'VIOLET',
    groupBy: 'tech', subGroupBy: 'month', metricKey: 'hours', limit: 15
  }),
  mkPreset('TEA_5', 'ZESPÓŁ', 'Rozkład wizyt serwisowych w dni tygodnia', false, {
    dataset: 'SCHEDULE', chartType: 'BAR', colorTheme: 'EKOEN',
    groupBy: 'day_of_week', metricKey: 'count', secondaryMetricKey: 'hours', sortBy: 'KEY_ASC'
  }),
  mkPreset('TEA_6', 'ZESPÓŁ', 'Mobilność: Przejechane km oraz RBH na serwisanta', false, {
    dataset: 'BILLINGS', chartType: 'COMBO', colorTheme: 'AMBER',
    groupBy: 'tech', metricKey: 'km', secondaryMetricKey: 'rbh'
  }),
  mkPreset('TEA_7', 'ZESPÓŁ', 'Wygenerowane protokoły PDF wg techników (5.1–5.5)', false, {
    dataset: 'REPORTS', chartType: 'STACKED_BAR', colorTheme: 'OCEAN',
    groupBy: 'tech', subGroupBy: 'doc_type', metricKey: 'count'
  }),

  mkPreset('OFF_1', 'OFERTY', 'Lejek konwersji ofert handlowych (Wartość netto)', false, {
    dataset: 'OFFERS', chartType: 'FUNNEL', colorTheme: 'EKOEN',
    groupBy: 'status_offer', metricKey: 'total_netto', secondaryMetricKey: 'count'
  }),
  mkPreset('OFF_2', 'OFERTY', 'Miesięczna wartość ofert wg statusu akceptacji', false, {
    dataset: 'OFFERS', chartType: 'STACKED_BAR', colorTheme: 'SPECTRUM',
    groupBy: 'month', subGroupBy: 'status_offer', metricKey: 'total_netto', sortBy: 'KEY_ASC', limit: 24
  }),
  mkPreset('OFF_3', 'OFERTY', 'Ostatnie 90 dni: Trend nowych wycen CPQ', true, {
    dataset: 'OFFERS', chartType: 'AREA', colorTheme: 'OCEAN', dynamicPeriod: 'LAST_90_DAYS',
    groupBy: 'month', metricKey: 'total_netto', secondaryMetricKey: 'count', sortBy: 'KEY_ASC'
  }),
  mkPreset('OFF_4', 'OFERTY', 'Pareto 80/20: Portfel ofertowy wg Klientów', false, {
    dataset: 'OFFERS', chartType: 'PARETO', colorTheme: 'VIOLET',
    groupBy: 'client', metricKey: 'total_netto', secondaryMetricKey: 'count', limit: 15
  }),
  mkPreset('OFF_5', 'OFERTY', 'Zaakceptowane oferty oczekujące na rozliczenie FV', false, {
    dataset: 'OFFERS', chartType: 'HBAR', colorTheme: 'EKOEN',
    groupBy: 'client', metricKey: 'total_netto', secondaryMetricKey: 'count',
    filters: [
      { id: 'fo1', field: 'status_offer', op: 'eq', value: 'ZAAKCEPTOWANA' },
      { id: 'fo2', field: 'status_billing', op: 'eq', value: 'NIEROZLICZONE' }
    ]
  }),
  mkPreset('OFF_6', 'OFERTY', 'Pule faktur zbiorczych wg Klientów (Mapa drzewa)', false, {
    dataset: 'OFFERS', chartType: 'TREEMAP', colorTheme: 'VIOLET',
    groupBy: 'client', metricKey: 'total_netto', secondaryMetricKey: 'count',
    filters: [{ id: 'fo_col', field: 'is_collective', op: 'eq', value: 'TAK' }]
  }),
  mkPreset('OFF_7', 'OFERTY', 'Skuteczność handlowa: Wartość i liczba ofert wg autora', false, {
    dataset: 'OFFERS', chartType: 'COMBO', colorTheme: 'AMBER',
    groupBy: 'author', metricKey: 'total_netto', secondaryMetricKey: 'count'
  }),

  mkPreset('INF_1', 'MAGAZYN_STACJE', 'Mapa drzewa wartości magazynu wg kategorii (PLN)', false, {
    dataset: 'PARTS', chartType: 'TREEMAP', colorTheme: 'EKOEN',
    groupBy: 'category', metricKey: 'stock_value_pln', secondaryMetricKey: 'total_stock'
  }),
  mkPreset('INF_2', 'MAGAZYN_STACJE', 'Alarm magazynowy: Niski stan w ZG (≤ 3 szt.)', false, {
    dataset: 'PARTS', chartType: 'HBAR', colorTheme: 'ROSE',
    groupBy: 'name', metricKey: 'zg_stock', secondaryMetricKey: 'field_stock', limit: 25,
    filters: [{ id: 'fp_low', field: 'stock_alert', op: 'contains', value: 'Niski' }]
  }),
  mkPreset('INF_3', 'MAGAZYN_STACJE', 'Alokacja części: Magazyn Centralny ZG vs Auta', false, {
    dataset: 'PARTS', chartType: 'COMBO', colorTheme: 'OCEAN',
    groupBy: 'category', metricKey: 'zg_stock', secondaryMetricKey: 'field_stock'
  }),
  mkPreset('INF_4', 'MAGAZYN_STACJE', 'YTD: Operacje magazynowe wg typu (Dostawy/Zużycia)', true, {
    dataset: 'STORAGE_LOGS', chartType: 'STACKED_BAR', colorTheme: 'SPECTRUM', dynamicPeriod: 'YTD',
    groupBy: 'month', subGroupBy: 'operation_type', metricKey: 'quantity', sortBy: 'KEY_ASC'
  }),
  mkPreset('INF_5', 'MAGAZYN_STACJE', 'Pareto rotacji: Najczęściej zużywane części SKU', false, {
    dataset: 'PARTS', chartType: 'PARETO', colorTheme: 'AMBER',
    groupBy: 'name', metricKey: 'used_stock', secondaryMetricKey: 'total_stock', limit: 15
  }),
  mkPreset('INF_6', 'MAGAZYN_STACJE', 'Sprawność stacji u Klientów (Sprawne vs Awarie)', false, {
    dataset: 'STATIONS', chartType: 'STACKED_BAR', colorTheme: 'EKOEN',
    groupBy: 'client', subGroupBy: 'has_fault', metricKey: 'count', limit: 15
  }),
  mkPreset('INF_7', 'MAGAZYN_STACJE', 'Struktura floty ładowarek wg modeli i mocy kW', false, {
    dataset: 'STATIONS', chartType: 'DONUT', colorTheme: 'OCEAN',
    groupBy: 'model', metricKey: 'count', secondaryMetricKey: 'power_kw'
  })
]

const cloneDeep = (obj) => JSON.parse(JSON.stringify(obj))

// Dodaje nieenumerowalny indeks tekstowy O(1) (przyspiesza wielokrotne liczenie kafelków KPI bez psucia eksportu CSV)
const attachFastHaystack = (rows) => {
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    if (r && typeof r === 'object' && r._hay === undefined) {
      Object.defineProperty(r, '_hay', {
        value: Object.values(r).join(' | ').toLowerCase(),
        enumerable: false,
        configurable: true
      })
    }
  }
  return rows
}

const toQuarterLabel = (isoDate) => {
  if (!isoDate || isoDate.length < 7) return 'Brak daty'
  const y = isoDate.slice(0, 4)
  const m = parseInt(isoDate.slice(5, 7), 10)
  if (isNaN(m)) return 'Brak daty'
  return `${y}-Q${Math.floor((m - 1) / 3) + 1}`
}

const toWeekdayLabel = (isoDate) => {
  if (!isoDate || isoDate.length < 10) return 'Brak daty'
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00`)
  if (isNaN(d.getTime())) return 'Brak daty'
  const names = ['7. Niedziela', '1. Poniedziałek', '2. Wtorek', '3. Środa', '4. Czwartek', '5. Piątek', '6. Sobota']
  return names[d.getDay()]
}

export const resolveDynamicDateBounds = (cfg) => {
  const mode = cfg?.dynamicPeriod || 'ALL'
  if (mode === 'ALL') return { from: '', to: '' }
  if (mode === 'CUSTOM') return { from: cfg?.dateFrom || '', to: cfg?.dateTo || '' }

  const now = new Date()
  const pad = n => String(n).padStart(2, '0')
  const fmt = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  const todayIso = fmt(now)

  if (mode === 'THIS_MONTH') {
    return {
      from: `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`,
      to: fmt(new Date(now.getFullYear(), now.getMonth() + 1, 0))
    }
  }
  if (mode === 'PREV_MONTH') {
    return {
      from: fmt(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
      to: fmt(new Date(now.getFullYear(), now.getMonth(), 0))
    }
  }
  if (mode === 'LAST_30_DAYS') {
    return { from: fmt(new Date(now.getTime() - 30 * 86400000)), to: todayIso }
  }
  if (mode === 'LAST_90_DAYS') {
    return { from: fmt(new Date(now.getTime() - 90 * 86400000)), to: todayIso }
  }
  if (mode === 'THIS_QUARTER') {
    const qMonth = Math.floor(now.getMonth() / 3) * 3
    return {
      from: `${now.getFullYear()}-${pad(qMonth + 1)}-01`,
      to: fmt(new Date(now.getFullYear(), qMonth + 3, 0))
    }
  }
  if (mode === 'YTD') {
    return { from: `${now.getFullYear()}-01-01`, to: todayIso }
  }
  if (mode === 'LAST_12_MONTHS') {
    return { from: fmt(new Date(now.getFullYear(), now.getMonth() - 11, 1)), to: todayIso }
  }
  return { from: '', to: '' }
}

const ROMAN_VISIT_LABELS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X']

const parseSingleAnalyticsDateToken = (tok) => {
  if (!tok) return ''
  const pad = n => String(n).padStart(2, '0')
  if (tok instanceof Date && !isNaN(tok.getTime())) {
    return `${tok.getFullYear()}-${pad(tok.getMonth() + 1)}-${pad(tok.getDate())}`
  }
  const clean = String(tok).replace(/\([^)]*\)/g, '').trim()
  if (!clean || clean === '-' || clean.toLowerCase() === 'brak daty') return ''

  const mIso = clean.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/)
  if (mIso) return `${mIso[1]}-${pad(mIso[2])}-${pad(mIso[3])}`

  const mPl = clean.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/)
  if (mPl) return `${mPl[3]}-${pad(mPl[2])}-${pad(mPl[1])}`

  const d = new Date(clean)
  if (!isNaN(d.getTime())) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  }
  return ''
}

const normalizeAnalyticsIsoDate = (rawVal) => {
  if (!rawVal) return ''
  if (rawVal instanceof Date) return parseSingleAnalyticsDateToken(rawVal)
  const str = String(rawVal).trim()
  if (!str || str === '-' || str.toLowerCase() === 'brak daty') return ''

  const tokens = str.split(/[,;\n|]+/)
  let latest = ''
  for (let i = 0; i < tokens.length; i++) {
    const iso = parseSingleAnalyticsDateToken(tokens[i])
    if (iso && (!latest || iso >= latest)) latest = iso
  }
  return latest || parseSingleAnalyticsDateToken(str)
}

const reconcileAnalyticsVisitAmounts = (rawAmounts, targetTotal) => {
  const n = rawAmounts.length
  if (n === 0) return []
  const total = Math.round((Number(targetTotal) || 0) * 100) / 100
  if (total <= 0) {
    return rawAmounts.map(v => Math.round((Number(v) || 0) * 100) / 100)
  }
  const sumRaw = rawAmounts.reduce((acc, v) => acc + (Number(v) || 0), 0)
  if (Math.abs(sumRaw - total) <= 0.05) {
    return rawAmounts.map(v => Math.round((Number(v) || 0) * 100) / 100)
  }
  if (sumRaw === 0) {
    const evenShare = Math.floor((total / n) * 100) / 100
    let accEven = 0
    return rawAmounts.map((_, idx) => {
      const val = idx === n - 1 ? Math.round((total - accEven) * 100) / 100 : evenShare
      accEven += val
      return val
    })
  }
  const zeroIndices = []
  rawAmounts.forEach((v, idx) => {
    if ((Number(v) || 0) === 0) zeroIndices.push(idx)
  })
  if (total > sumRaw && zeroIndices.length > 0) {
    const rem = total - sumRaw
    const zShare = Math.floor((rem / zeroIndices.length) * 100) / 100
    let zAcc = 0
    return rawAmounts.map((v, idx) => {
      const cur = Number(v) || 0
      if (cur > 0) return Math.round(cur * 100) / 100
      const isLastZero = idx === zeroIndices[zeroIndices.length - 1]
      const addVal = isLastZero ? Math.round((rem - zAcc) * 100) / 100 : zShare
      zAcc += addVal
      return addVal
    })
  }
  const ratio = total / sumRaw
  let accScaled = 0
  return rawAmounts.map((v, idx) => {
    const sc = idx === n - 1
      ? Math.round((total - accScaled) * 100) / 100
      : Math.round((Number(v) || 0) * ratio * 100) / 100
    accScaled += sc
    return sc
  })
}

const computeMetricValue = (rows, metricDef) => {
  if (!metricDef || !rows.length) return 0
  if (metricDef.agg === 'count') return rows.length
  const fieldName = metricDef.field || metricDef.key

  if (metricDef.agg === 'distinct') {
    const s = new Set()
    rows.forEach(r => {
      const v = String(r[fieldName] ?? '').trim()
      if (v && v !== '-') s.add(v)
    })
    return s.size
  }

  const nums = rows.map(r => Number(r[fieldName]) || 0)
  if (metricDef.agg === 'max') return Math.round(Math.max(...nums) * 100) / 100
  if (metricDef.agg === 'min') return Math.round(Math.min(...nums) * 100) / 100

  const sum = nums.reduce((a, b) => a + b, 0)
  if (metricDef.agg === 'avg') {
    let denom = rows.length
    if (metricDef.distinctField) {
      const ds = new Set()
      rows.forEach(r => {
        const dv = String(r[metricDef.distinctField] ?? '').trim()
        if (dv && dv !== '-') ds.add(dv)
      })
      if (ds.size > 0) denom = ds.size
    }
    return Math.round((sum / denom) * 100) / 100
  }
  return Math.round(sum * 100) / 100
}

export const useAnalyticsStore = defineStore('analytics', () => {
  const auth = useAuthStore()
  const settingsStore = useSettingsStore()

  const rawDatasets = ref({
    BILLINGS: [],
    OFFERS: [],
    TICKETS: [],
    SCHEDULE: [],
    STATIONS: [],
    PARTS: [],
    STORAGE_LOGS: [],
    REPORTS: []
  })

  const readInitialNbpRate = () => {
    try {
      const aUi = JSON.parse(localStorage.getItem(ANALYTICS_UI_KEY) || '{}')
      if (Number(aUi?.nbp_rate) > 0) return Number(aUi.nbp_rate)
      const bUi = JSON.parse(localStorage.getItem('EKOEN_BILLINGS_UI') || '{}')
      if (Number(bUi?.nbpRate) > 0) return Number(bUi.nbpRate)
    } catch (_) {}
    return 4.30
  }

  const customModels = ref([])
  const nbpRate = ref(readInitialNbpRate())
  const generatedAt = ref('')
  const lastSyncTime = ref('')
  const isLoading = ref(false)
  const isSyncingBackground = ref(false)
  const isExportingSheet = ref(false)
  const isSavingModel = ref(false)

  const workspaceMode = ref('dashboard')
  const activeCategory = ref('KSIĘGOWOŚĆ')
  const activeModelId = ref('ACC_1')
  const quickSearch = ref('')
  const searchQueriesMain = ref([{ id: 'aq_' + Date.now(), logic: 'AND', text: '' }])
  const activeConfig = ref(cloneDeep(DEFAULT_ANALYTICS_MODELS[0].config))

  let inflightFetch = null
  let activeModelWrites = 0
  let modelWriteVersion = 0

  const isGasEnv = () => typeof google !== 'undefined' && Boolean(google.script?.run)

  const runGas = (fnName, ...args) =>
    new Promise((resolve, reject) => {
      if (!isGasEnv()) {
        resolve({ success: true, __mockSkipped: true })
        return
      }
      const runner = google.script.run
        .withSuccessHandler(res => {
          const parsed = typeof res === 'string'
            ? (() => { try { return JSON.parse(res) } catch (_) { return { success: false, error: res } } })()
            : (res || { success: false })
          if (parsed && parsed.success === false) {
            reject(new Error(parsed.error || parsed.message || `Błąd GAS (${fnName})`))
            return
          }
          resolve(parsed)
        })
        .withFailureHandler(err => reject(err))

      const fnRef = runner[fnName]
      if (typeof fnRef !== 'function') {
        resolve({ success: true, __mockSkipped: true })
        return
      }
      fnRef(...args)
    })

  const loadLocalModels = () => {
    try {
      const raw = localStorage.getItem(LOCAL_MODELS_KEY)
      if (raw) customModels.value = JSON.parse(raw) || []
    } catch (_) {}
  }

  const persistLocalModels = () => {
    try {
      localStorage.setItem(LOCAL_MODELS_KEY, JSON.stringify(customModels.value))
    } catch (_) {}
  }

  const hydrateHubFromCache = async () => {
    try {
      let parsed = await idbGetCache(HUB_CACHE_KEY)
      if (!parsed) {
        const legacyRaw = localStorage.getItem('CACHE_ANALYTICS_HUB_V1')
        if (legacyRaw) {
          parsed = JSON.parse(legacyRaw)
          try { localStorage.removeItem('CACHE_ANALYTICS_HUB_V1') } catch (_) {}
        }
      }
      if (!parsed) return false

      if (parsed.datasets) {
        Object.entries(parsed.datasets).forEach(([dsKey, arr]) => {
          if (Array.isArray(arr)) {
            datasetSignatures[dsKey] = JSON.stringify(arr)
          }
        })
        rawDatasets.value = { ...rawDatasets.value, ...parsed.datasets }
      }
      if (parsed.generatedAt) generatedAt.value = parsed.generatedAt
      if (parsed.nbpRate && Number(parsed.nbpRate) > 0) nbpRate.value = Number(parsed.nbpRate)
      return Object.values(rawDatasets.value).some(arr => Array.isArray(arr) && arr.length > 0)
    } catch (_) {
      return false
    }
  }

  const persistHubCache = () => {
    try { localStorage.removeItem('CACHE_ANALYTICS_HUB_V1') } catch (_) {}
    idbSetCache(HUB_CACHE_KEY, {
      datasets: rawDatasets.value,
      generatedAt: generatedAt.value,
      nbpRate: nbpRate.value
    })
  }

  const loadAnalyticsUiConfig = () => {
    loadLocalModels()
    try {
      const saved = JSON.parse(localStorage.getItem(ANALYTICS_UI_KEY) || '{}') || {}
      if (saved.workspace_mode && ['dashboard', 'sheet', 'gallery'].includes(saved.workspace_mode)) {
        workspaceMode.value = saved.workspace_mode
      }
      if (saved.active_category) activeCategory.value = saved.active_category
      if (saved.nbp_rate && Number(saved.nbp_rate) > 0) nbpRate.value = Number(saved.nbp_rate)
      if (saved.active_model_id) {
        const found = [...DEFAULT_ANALYTICS_MODELS, ...customModels.value].find(m => m.id === saved.active_model_id)
        if (found) {
          activeModelId.value = found.id
          activeConfig.value = cloneDeep({ ...DEFAULT_ANALYTICS_MODELS[0].config, ...found.config })
        }
      }
    } catch (_) {}
  }

  const persistAnalyticsUiConfig = () => {
    try {
      const existing = JSON.parse(localStorage.getItem(ANALYTICS_UI_KEY) || '{}') || {}
      const payload = {
        ...existing,
        workspace_mode: workspaceMode.value,
        active_category: activeCategory.value,
        active_model_id: activeModelId.value,
        nbp_rate: nbpRate.value
      }
      localStorage.setItem(ANALYTICS_UI_KEY, JSON.stringify(payload))
      settingsStore.syncModuleState('analyticsUi', payload, ANALYTICS_UI_KEY)
    } catch (_) {}
  }

  let lastNbpFetchTs = 0
  const datasetSignatures = {}
  let lastSavedModelsSig = ''

  const hasInMemoryData = () =>
    Object.values(rawDatasets.value).some(arr => Array.isArray(arr) && arr.length > 0)

  const fetchNbpRate = (force = false) => {
    if (!force && Date.now() - lastNbpFetchTs < 1800000) return
    lastNbpFetchTs = Date.now()
    fetch('https://api.nbp.pl/api/exchangerates/rates/a/eur/?format=json')
      .then(r => r.json())
      .then(d => {
        const nextMid = Number(d?.rates?.[0]?.mid)
        if (nextMid > 0 && Math.abs((Number(nbpRate.value) || 0) - nextMid) > 0.00005) {
          nbpRate.value = nextMid
          persistHubCache()
        }
      })
      .catch(() => {})
  }

  const fetchAnalyticsData = async (silent = false) => {
    if (customModels.value.length === 0) loadLocalModels()

    if (!hasInMemoryData()) {
      if (!silent) isLoading.value = true
      const hadCache = await hydrateHubFromCache()
      if (hadCache) {
        isLoading.value = false
        isSyncingBackground.value = true
      }
    } else {
      isSyncingBackground.value = true
    }

    fetchNbpRate(!silent && !lastNbpFetchTs)

    if (silent && (activeModelWrites > 0 || isChannelBusy('analytics_models'))) {
      isSyncingBackground.value = false
      return
    }
    if (inflightFetch) return inflightFetch

    const fetchStartModelVer = modelWriteVersion

    inflightFetch = (async () => {
      try {
        if (isGasEnv()) {
          const res = await runGas('getAnalyticsHubData')
          if (res && !res.__mockSkipped && res.success !== false) {
            const incoming = res.datasets || {}
            let anyDatasetChanged = false
            const nextDatasets = { ...rawDatasets.value }

            Object.keys(incoming).forEach(dsKey => {
              const nextArr = Array.isArray(incoming[dsKey]) ? incoming[dsKey] : []
              const sig = JSON.stringify(nextArr)
              if (datasetSignatures[dsKey] !== sig) {
                datasetSignatures[dsKey] = sig
                nextDatasets[dsKey] = nextArr
                anyDatasetChanged = true
              }
            })

            if (anyDatasetChanged) {
              rawDatasets.value = nextDatasets
              if (res.generatedAt) generatedAt.value = res.generatedAt
              persistHubCache()
            }

            if (Array.isArray(res.savedModels) && activeModelWrites === 0 && modelWriteVersion === fetchStartModelVer) {
              const modelsSig = JSON.stringify(res.savedModels)
              if (modelsSig !== lastSavedModelsSig) {
                lastSavedModelsSig = modelsSig
                customModels.value = res.savedModels
                persistLocalModels()
              }
            }
          }
        } else if (!generatedAt.value) {
          generatedAt.value = new Date().toISOString().slice(0, 16).replace('T', ' ')
        }
      } catch (err) {
        console.error('[useAnalyticsStore] Błąd synchronizacji danych analitycznych:', err)
      } finally {
        isLoading.value = false
        isSyncingBackground.value = false
        inflightFetch = null
      }
    })()

    return inflightFetch
  }

  // Żywe scalanie danych chmurowych ze świeżymi operacjami z otwartych store'ów (0 ms opóźnienia między panelami)
  const enrichedDatasets = computed(() => {
    const rate = Number(nbpRate.value) || 4.30

    const billingsStore = useBillingsStore()
    const offersStore = useOffersStore()
    const ticketsStore = useTicketsStore()
    const scheduleStore = useScheduleStore()
    const stationsStore = useStationsStore()
    const mapStore = useMapStore()
    const storageStore = useStorageStore()

    // 1. BILLINGS (rozbicie wielowizytowych rozliczeń per technik i data wizyty + 0 ms live sync)
    const techNameLookup = new Map()
    ;[...(scheduleStore.techList || []), ...(storageStore.techs || [])].forEach(t => {
      const nm = String(t?.name || '').trim()
      const tid = String(t?.id || '').trim()
      if (nm) {
        techNameLookup.set(nm.toLowerCase(), nm)
        if (tid) techNameLookup.set(tid.toLowerCase(), nm)
      }
    })
    const resolveAnalyticsTech = (rawTech) => {
      const s = String(rawTech || '').trim()
      if (!s) return 'Nieprzypisany'
      return techNameLookup.get(s.toLowerCase()) || s
    }

    const billRowsByOrder = new Map()
    ;(rawDatasets.value.BILLINGS || []).forEach((r, idx) => {
      if (!r?.id && !r?.order_key) return
      const ordKey = String(r.order_key || r.id || '').replace(/^#/, '').trim().toLowerCase()
      if (!ordKey) return
      const cleanDate = normalizeAnalyticsIsoDate(r.date)
      const isSettledFlag = Number(r.is_settled_num) > 0 || r.status === 'Rozliczone'
      const normalizedRow = {
        ...r,
        row_uid: r.row_uid || `${ordKey}__v${r.visit_nr || (idx + 1)}`,
        order_key: ordKey,
        settled_order_key: r.settled_order_key !== undefined ? r.settled_order_key : (isSettledFlag ? ordKey : ''),
        visit_info: r.visit_info || (Number(r.visits_count) > 1 ? `Wizyty (${r.visits_count})` : 'Wizyta I'),
        date: cleanDate,
        month: cleanDate ? cleanDate.slice(0, 7) : 'Brak daty',
        tech: resolveAnalyticsTech(r.tech),
        visits_count: r.row_uid ? (Number(r.visits_count) || 1) : (Number(r.visits_count) || 1)
      }
      if (!billRowsByOrder.has(ordKey)) billRowsByOrder.set(ordKey, [])
      billRowsByOrder.get(ordKey).push(normalizedRow)
    })

    ;(billingsStore.billings || []).forEach(b => {
      const tid = String(b.ticket_id || b.id || '').trim()
      if (!tid) return
      const ordKey = tid.replace(/^#/, '').toLowerCase()
      const existingRows = billRowsByOrder.get(ordKey) || []
      const prev = existingRows[existingRows.length - 1] || {}

      const sd = (typeof b.saved_data === 'string'
        ? (() => { try { return JSON.parse(b.saved_data) } catch (_) { return {} } })()
        : b.saved_data) || {}

      const visitsArr = Array.isArray(sd.visits_array) ? sd.visits_array : []

      if (existingRows.length > 1 && visitsArr.length === 0 && b.billing_state !== 'UNSETTLED') {
        return
      }
      if (existingRows.length > 0 && visitsArr.length === 0 && !b.billing_state) {
        return
      }

      const mode = sd.settlement_mode || b.settlement_mode || prev.mode || (isInternalEkoenCode(tid) ? 'EKOEN' : 'EEP')
      const stTxt = String(sd.status_rozliczenia || b.ticket_status || b.status || prev.status || '').toLowerCase()
      const isUnsettledExplicit = b.billing_state === 'UNSETTLED' && visitsArr.length === 0
      const isPre = !isUnsettledExplicit && (stTxt.includes('wstępn') || stTxt.includes('wstepn') || b.billing_state === 'PRE_SETTLED')
      const rootEur = mode === 'EEP' ? (Number(sd.total_eur ?? b.total_eur ?? (isUnsettledExplicit ? 0 : prev.eur)) || 0) : 0
      const rootOrdCostEur = mode === 'EEP' ? (Number(sd.order_cost_eur ?? (isUnsettledExplicit ? 0 : prev.order_cost_eur)) || 0) : 0
      const rootPln = mode === 'EKOEN' ? (Number(sd.total_pln ?? b.total_pln ?? (isUnsettledExplicit ? 0 : prev.pln)) || 0) : 0
      const rootIntPln = mode === 'EKOEN' ? (Number(sd.internal_cost_pln ?? (isUnsettledExplicit ? 0 : prev.internal_pln)) || 0) : 0
      const rootLabPln = mode === 'EKOEN' ? (Number(sd.labor_cost_pln ?? (isUnsettledExplicit ? 0 : prev.labor_pln)) || 0) : 0
      const rootRbh = Number(sd.rbh ?? (isUnsettledExplicit ? 0 : prev.rbh)) || 0
      const rootKm = Number(sd.km ?? (isUnsettledExplicit ? 0 : prev.km)) || 0

      const hasMoney = (rootEur > 0 || rootPln > 0 || rootIntPln > 0) && !isPre && !isUnsettledExplicit
      const isSet = !isUnsettledExplicit && !isPre && (
        b.billing_state === 'SETTLED' ||
        b.billing_state === 'CORRECTED' ||
        stTxt.includes('poprawion') ||
        (stTxt.includes('rozlicz') && !stTxt.includes('nierozlicz')) ||
        hasMoney
      )

      const statusLabel = isPre ? 'Wstępnie rozliczone' : (isSet ? 'Rozliczone' : 'Do rozliczenia')
      const baseDateIso = normalizeAnalyticsIsoDate(
        sd.date || (visitsArr.length > 0 ? visitsArr[visitsArr.length - 1]?.date : '') || b.closed_date || prev.date
      )
      const baseMonth = baseDateIso ? baseDateIso.slice(0, 7) : 'Brak daty'
      const baseClient = sd.client || b.client || prev.client || 'EKOEN'
      const baseQp = normalizeShortQp(sd.qp || b.qp || prev.qp) || '-'
      const baseTech = resolveAnalyticsTech(sd.tech || b.technician || prev.tech)
      const baseOffer = sd.offer_number || b.offer_number || prev.offer_number || '-'
      const baseFv = mode === 'EKOEN' ? (String(sd.invoice_issued || b.invoice_issued || 'NIE').toUpperCase() === 'TAK' ? 'TAK' : 'NIE') : 'N/D (EEP)'
      const baseRevisit = (sd.status_revisit === 'TAK' || sd.status_revisit === true) ? 'TAK' : (prev.revisit || 'NIE')
      const baseRoute = sd.route || prev.route || ''
      const baseLodging = String(sd.lodging || prev.lodging || 'NIE').toUpperCase() === 'TAK' ? 'TAK' : 'NIE'
      const baseItems = String(sd.items_str || b.items_str || prev.items_summary || '-').replace(/---\s*WIZYTA[^-]+---\n?/gi, '').replace(/\n+/g, ' | ').trim()
      const baseRepUrl = sd.report_url || b.report_url || prev.report_url || ''

      if (visitsArr.length > 1) {
        const vTotal = visitsArr.length
        const rawVEurs = []
        const rawVOrdCosts = []
        const rawVPlns = []
        const rawVIntPlns = []
        const rawVLabPlns = []
        const rawVRbhs = []
        const rawVKms = []
        const rawVSummaries = []

        visitsArr.forEach(v => {
          const vMode = String(v?.settlement_mode || mode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
          const vRbh = Number(v?.rbg_qty ?? v?.rbh) || 0
          const vKm = Number(v?.travel_km ?? v?.km) || 0
          rawVRbhs.push(vRbh)
          rawVKms.push(vKm)

          if (vMode === 'EEP') {
            let svcSum = 0
            const svcNames = []
            ;(v?.selected_services || []).forEach(s => {
              svcSum += Number(s?.price) || 0
              if (s?.lp || s?.name) svcNames.push(String(s.lp || s.name))
            })
            const rbhEur = vRbh * (Number(v?.rbg_rate) || 60)
            const trEur = v?.travel_type === 'km'
              ? vKm * (Number(v?.travel_rate) || 0.60)
              : (Number(v?.travel_flat) || 0)
            rawVEurs.push(Math.round((svcSum + rbhEur + trEur) * 100) / 100)
            rawVOrdCosts.push(Number(v?.order_cost_eur) || 0)
            rawVPlns.push(0)
            rawVIntPlns.push(0)
            rawVLabPlns.push(0)

            const scopeParts = []
            if (svcNames.length) scopeParts.push(svcNames.join(', '))
            if (vRbh > 0) scopeParts.push(`${vRbh} RBH`)
            if (trEur > 0) scopeParts.push(`Dojazd: ${trEur.toFixed(0)} €`)
            rawVSummaries.push(scopeParts.join(' + ') || baseItems || '-')
          } else {
            rawVEurs.push(0)
            rawVOrdCosts.push(0)
            rawVPlns.push(Number(v?.total_pln) || 0)
            rawVIntPlns.push(Number(v?.internal_cost_pln) || 0)
            rawVLabPlns.push(Number(v?.labor_cost_pln) || 0)
            const vOff = v?.offer_number || baseOffer
            const vRt = v?.route || baseRoute
            rawVSummaries.push([`Oferta: ${vOff}`, vRt ? `Trasa: ${vRt}` : ''].filter(Boolean).join(' | '))
          }
        })

        const adjEurs = mode === 'EEP' ? reconcileAnalyticsVisitAmounts(rawVEurs, rootEur) : rawVEurs
        const adjOrdCosts = mode === 'EEP' ? reconcileAnalyticsVisitAmounts(rawVOrdCosts, rootOrdCostEur) : rawVOrdCosts
        const adjPlns = mode === 'EKOEN' ? reconcileAnalyticsVisitAmounts(rawVPlns, rootPln) : rawVPlns
        const adjIntPlns = mode === 'EKOEN' ? reconcileAnalyticsVisitAmounts(rawVIntPlns, rootIntPln) : rawVIntPlns
        const adjLabPlns = mode === 'EKOEN' ? reconcileAnalyticsVisitAmounts(rawVLabPlns, rootLabPln) : rawVLabPlns
        const adjRbhs = reconcileAnalyticsVisitAmounts(rawVRbhs, rootRbh)
        const adjKms = reconcileAnalyticsVisitAmounts(rawVKms, rootKm)

        const expandedVisitRows = visitsArr.map((v, vIdx) => {
          const vLabel = v?.label || ROMAN_VISIT_LABELS[vIdx] || String(vIdx + 1)
          const vIso = normalizeAnalyticsIsoDate(v?.date) || baseDateIso
          const vMode = String(v?.settlement_mode || mode).toUpperCase() === 'EKOEN' ? 'EKOEN' : 'EEP'
          const vFv = vMode === 'EKOEN'
            ? (String(v?.invoice_issued || baseFv).toUpperCase() === 'TAK' ? 'TAK' : 'NIE')
            : 'N/D (EEP)'

          return {
            ...prev,
            row_uid: `${ordKey}__v${vIdx + 1}`,
            order_key: ordKey,
            settled_order_key: isSet ? ordKey : '',
            id: tid,
            visit_nr: vIdx + 1,
            visits_total: vTotal,
            visit_info: `Wizyta ${vLabel} (${vIdx + 1}/${vTotal})`,
            date: vIso,
            month: vIso ? vIso.slice(0, 7) : baseMonth,
            mode: vMode,
            status: statusLabel,
            is_settled_num: isSet ? (1 / vTotal) : 0,
            client: v?.client || baseClient,
            qp: baseQp,
            tech: v?.tech ? resolveAnalyticsTech(v.tech) : baseTech,
            offer_number: v?.offer_number || baseOffer,
            eur: adjEurs[vIdx] || 0,
            order_cost_eur: adjOrdCosts[vIdx] || 0,
            pln: adjPlns[vIdx] || 0,
            internal_pln: adjIntPlns[vIdx] || 0,
            labor_pln: adjLabPlns[vIdx] || 0,
            invoice_issued: vFv,
            revisit: (v?.status_revisit === true || String(v?.status_revisit).toUpperCase() === 'TAK') ? 'TAK' : baseRevisit,
            rbh: adjRbhs[vIdx] || 0,
            km: adjKms[vIdx] || 0,
            route: v?.route || baseRoute,
            lodging: String(v?.lodging || '').toUpperCase() === 'TAK' ? 'TAK' : baseLodging,
            visits_count: 1,
            items_summary: rawVSummaries[vIdx] || baseItems || '-',
            report_url: v?.report_url || baseRepUrl
          }
        })

        billRowsByOrder.set(ordKey, expandedVisitRows)
      } else {
        const singleV = visitsArr[0] || null
        const singleIso = normalizeAnalyticsIsoDate(singleV?.date) || baseDateIso
        const singleTech = singleV?.tech ? resolveAnalyticsTech(singleV.tech) : baseTech

        billRowsByOrder.set(ordKey, [{
          ...prev,
          row_uid: `${ordKey}__v1`,
          order_key: ordKey,
          settled_order_key: isSet ? ordKey : '',
          id: tid,
          visit_nr: 1,
          visits_total: 1,
          visit_info: statusLabel === 'Do rozliczenia' ? 'Do rozliczenia' : 'Wizyta I',
          date: singleIso,
          month: singleIso ? singleIso.slice(0, 7) : baseMonth,
          mode,
          status: statusLabel,
          is_settled_num: isSet ? 1 : 0,
          client: singleV?.client || baseClient,
          qp: baseQp,
          tech: singleTech,
          offer_number: singleV?.offer_number || baseOffer,
          eur: rootEur,
          order_cost_eur: rootOrdCostEur,
          pln: rootPln,
          internal_pln: rootIntPln,
          labor_pln: rootLabPln,
          invoice_issued: baseFv,
          revisit: baseRevisit,
          rbh: rootRbh,
          km: rootKm,
          route: singleV?.route || baseRoute,
          lodging: baseLodging,
          visits_count: 1,
          items_summary: baseItems || '-',
          report_url: singleV?.report_url || baseRepUrl
        }])
      }
    })

    const billings = attachFastHaystack(Array.from(billRowsByOrder.values()).flat().map(r => {
      const eur = Number(r.eur) || 0
      const pln = Number(r.pln) || 0
      const ordCostEur = Number(r.order_cost_eur) || 0
      const laborPln = Number(r.labor_pln) || 0
      const internalPln = Number(r.internal_pln) || 0

      const eurInPln = Math.round(eur * rate * 100) / 100
      const totalRevPln = Math.round((eurInPln + pln) * 100) / 100
      const totalCostsPln = Math.round(((ordCostEur * rate) + laborPln + internalPln) * 100) / 100
      const netMarginPln = Math.round((totalRevPln - ((ordCostEur * rate) + laborPln)) * 100) / 100

      return {
        ...r,
        quarter: toQuarterLabel(r.date),
        year: r.date ? r.date.slice(0, 4) : 'Brak',
        has_report_flag: r.report_url ? 'Z raportem PDF' : 'Brak raportu PDF',
        eur_in_pln: eurInPln,
        total_revenue_pln: totalRevPln,
        total_costs_pln: totalCostsPln,
        net_margin_pln: netMarginPln
      }
    }))

    // 2. OFFERS (identyczny schemat pól dla chmury i lokalnego offersStore — zero przeskakiwania przy tle Sidebara)
    const offersById = new Map()
    ;(rawDatasets.value.OFFERS || []).forEach((ro, idx) => {
      const oid = String(ro.id || ro.offer_number || `off_${idx}`)
      const dIso = normalizeAnalyticsIsoDate(ro.date || ro.offer_date)
      const netto = Number(ro.total_netto) || 0
      offersById.set(oid, {
        ...ro,
        id: oid,
        offer_number: ro.offer_number && ro.offer_number !== '-' ? ro.offer_number : 'Szkic roboczy',
        date: dIso,
        month: dIso ? dIso.slice(0, 7) : 'Brak daty',
        client: ro.client || ro.client_name || 'Brak klienta',
        qp: normalizeShortQp(ro.qp || ro.station_qp) || (String(ro.qp || ro.station_qp || '').trim() || '-'),
        author: formatAccountName(ro.author) || ro.author || '-',
        total_netto: netto,
        total_brutto: Math.round(netto * 1.23 * 100) / 100
      })
    })
    ;(offersStore.offers || []).forEach(o => {
      const oid = String(o.id || '')
      if (!oid) return
      const prev = offersById.get(oid) || {}
      const dIso = normalizeAnalyticsIsoDate(o.offer_date || o.created_at || prev.date)
      const netto = Number(o.total_netto) || 0
      const cleanQp = normalizeShortQp(o.station_qp) || String(o.station_qp || '').replace(/\n+/g, ', ').trim() || prev.qp || '-'
      offersById.set(oid, {
        ...prev,
        id: oid,
        offer_number: o.offer_number && o.offer_number !== '-' ? o.offer_number : 'Szkic roboczy',
        date: dIso,
        month: dIso ? dIso.slice(0, 7) : 'Brak daty',
        client: o.client_name || prev.client || 'Brak klienta',
        qp: cleanQp,
        project_name: String(o.project_name || o.description || prev.project_name || '').slice(0, 120),
        status_offer: String(o.status_offer || 'PRZYGOTOWANIE').toUpperCase(),
        status_exec: String(o.status_exec || 'OCZEKUJE').toUpperCase(),
        status_billing: String(o.status_billing || 'NIEROZLICZONE').toUpperCase(),
        is_collective: o.is_collective ? 'TAK' : 'NIE',
        author: formatAccountName(o.author) || prev.author || '-',
        total_netto: netto,
        total_brutto: Math.round(netto * 1.23 * 100) / 100,
        pdf_url: o.pdf_url || prev.pdf_url || ''
      })
    })

    const offers = attachFastHaystack(
      Array.from(offersById.values())
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || String(b.id || '').localeCompare(String(a.id || '')))
        .map(o => ({
          ...o,
          quarter: toQuarterLabel(o.date),
          year: o.date ? o.date.slice(0, 4) : 'Brak',
          vat_pln: Math.round(((Number(o.total_brutto) || 0) - (Number(o.total_netto) || 0)) * 100) / 100
        }))
    )

    // 3. TICKETS (żywe scalanie chmury ze zmianami w ticketsStore w 0 ms + obsługa QP-XXX-001)
    const ticketByKey = new Map()
    ;(rawDatasets.value.TICKETS || []).forEach(rt => {
      if (rt?.code) ticketByKey.set(String(rt.code).replace(/^#/, '').trim().toLowerCase(), rt)
    })
    ;(ticketsStore.tickets || []).forEach(t => {
      const code = String(t.ekoen_code || t.ticket_code || t.ticket_number || t.id || '').trim()
      if (!code) return
      const key = code.replace(/^#/, '').toLowerCase()
      const prev = ticketByKey.get(key) || {}
      const dIso = normalizeAnalyticsIsoDate(t.created_at || prev.date)
      const isEko = isInternalEkoenCode(code) || String(t.module || '').toLowerCase() === 'ekoen'
      const hasClosedDate = [t.closed_at, t.completed_at, t.cancelled_at].some(d => d && String(d).trim() !== '' && String(d).trim() !== '-')
      ticketByKey.set(key, {
        ...prev,
        code,
        module: isEko ? 'EKOEN (Własne / Komercyjne)' : 'AXON (Producent EEP)',
        date: dIso,
        month: dIso ? dIso.slice(0, 7) : 'Brak daty',
        qp: normalizeShortQp(t.qp_id || t.station_id || prev.qp) || '-',
        client: t.client || t.contact_name || prev.client || 'EKOEN',
        city: t.city || prev.city || '-',
        category: t.category || prev.category || 'SERWIS',
        status_sys: hasClosedDate ? 'CLOSED' : (t.status || prev.status_sys || 'OPEN'),
        status_work: t.ticket_status || prev.status_work || 'Nowe',
        tech: t.technician_id || prev.tech || 'Nieprzypisany',
        has_report: (t.report_url || prev.report_url) ? 'TAK' : 'NIE',
        report_url: t.report_url || prev.report_url || ''
      })
    })

    const tickets = attachFastHaystack(Array.from(ticketByKey.values()).map(t => {
      const wLow = String(t.status_work || '').toLowerCase()
      const sLow = String(t.status_sys || '').toLowerCase()
      const isDone =
        wLow.includes('zrealizowano') ||
        wLow.includes('wykonano') ||
        (wLow.includes('rozlicz') && !wLow.includes('nierozlicz') && !wLow.includes('wstępn') && !wLow.includes('wstepn')) ||
        sLow.includes('close') ||
        sLow.includes('complete') ||
        sLow.includes('cancel') ||
        sLow.includes('zakończ') ||
        sLow.includes('zamknięt')
      return {
        ...t,
        quarter: toQuarterLabel(t.date),
        year: t.date ? t.date.slice(0, 4) : 'Brak',
        is_open_state: isDone ? 'Zakończone' : 'Otwarte (W toku)',
        audit_alert: (isDone && t.has_report === 'NIE') ? 'BRAK RAPORTU!' : 'OK'
      }
    }))

    // 4. SCHEDULE (z uwzględnieniem widoczności powodów nieobecności wg roli i właściciela)
    void auth.user?.role
    void auth.user?.username
    void auth.user?.email

    const liveScheduleSource = (scheduleStore.events && scheduleStore.events.length > 0)
      ? scheduleStore.events.map(ev => {
          const dIso = String(ev.start_time || '').slice(0, 10)
          const isAbs = String(ev.event_type || ev.extendedProps?.event_type || '').toLowerCase() === 'absence'
          let hrs = 2
          if (ev.all_day === 'TAK' || ev.extendedProps?.all_day) hrs = 8
          else if (ev.start_time && ev.end_time) {
            const sMs = new Date(String(ev.start_time).replace(' ', 'T')).getTime()
            const eMs = new Date(String(ev.end_time).replace(' ', 'T')).getTime()
            if (!isNaN(sMs) && !isNaN(eMs) && eMs > sMs) hrs = Math.round(((eMs - sMs) / 3600000) * 10) / 10
          }
          const techLabel = ev.extendedProps?.technicianName || ev.technician_id || 'Nieprzypisany'
          const absMeta = isAbs ? resolveAbsenceDisplayMeta(ev, scheduleStore.techList, techLabel) : null
          const qpMatch = !isAbs ? String(ev.title || '').match(/QP-\d+/i) : null
          return {
            id: ev.id,
            date: dIso,
            month: dIso ? dIso.slice(0, 7) : 'Brak daty',
            tech: techLabel,
            event_type: isAbs ? 'Urlop / Nieobecność' : 'Wizyta serwisowa',
            subtype: isAbs ? absMeta.subtype : (ev.event_subtype || 'Serwis'),
            qp: qpMatch ? qpMatch[0].toUpperCase() : '-',
            ticket_id: isAbs ? '-' : (ev.ticket_id || '-'),
            title: isAbs ? absMeta.title : (ev.title || ''),
            hours: hrs
          }
        })
      : (rawDatasets.value.SCHEDULE || []).map(r => {
          const evTypeLow = String(r.event_type || '').toLowerCase()
          const isAbsRow = evTypeLow.includes('urlop') || evTypeLow.includes('nieobec')
          if (!isAbsRow) return r
          const canSee = canViewTechAbsenceDetails(r.tech, scheduleStore.techList, r.tech)
          if (canSee) return r
          return {
            ...r,
            subtype: 'Nieobecność',
            title: 'Nieobecność'
          }
        })

    const schedule = attachFastHaystack(liveScheduleSource.map(s => ({
      ...s,
      quarter: toQuarterLabel(s.date),
      day_of_week: toWeekdayLabel(s.date)
    })))

    // 5. STATIONS (scalanie z zachowaniem mocy kW i nazw klientów z backendu — zero zerowania mocy po doładowaniu mapy)
    const clientNameLookup = new Map()
    ;[...(stationsStore.clients || []), ...(mapStore.clients || [])].forEach(c => {
      if (c?.id && c?.name) clientNameLookup.set(String(c.id).trim().toLowerCase(), String(c.name).trim())
    })

    const stationsByQp = new Map()
    ;(rawDatasets.value.STATIONS || []).forEach((rs, idx) => {
      const qKey = normalizeShortQp(rs.qp || rs.public_id || rs.id) || `st_${idx}`
      stationsByQp.set(qKey, {
        ...rs,
        qp: qKey,
        power_kw: inferChargerPowerKw(rs.model, rs.power_kw)
      })
    })

    const liveStationsPool = stationsStore.stations?.length ? stationsStore.stations : (mapStore.stations || [])
    liveStationsPool.forEach(s => {
      const qKey = normalizeShortQp(s.public_id || s.id)
      if (!qKey) return
      const prev = stationsByQp.get(qKey) || {}
      const rawCl = String(s.client_name || s.client_id || '').trim()
      const resolvedClient = clientNameLookup.get(rawCl.toLowerCase()) ||
        ((rawCl && !/^[0-9a-f-]{24,}$/i.test(rawCl)) ? rawCl : '') ||
        prev.client ||
        'Brak klienta'
      const mdl = s.model || prev.model || 'Ekoenergetyka'

      stationsByQp.set(qKey, {
        ...prev,
        qp: qKey,
        client: resolvedClient,
        city: s.city || prev.city || 'Nieznane miasto',
        status: s.status || prev.status || 'Działa',
        model: mdl,
        tech: resolveAnalyticsTech(s.technician_id || prev.tech),
        power_kw: inferChargerPowerKw(mdl, s.power_kw || s.power || prev.power_kw),
        has_fault: s.active_ticket_id ? 'Awaria / Zgłoszenie' : 'Sprawna',
        active_ticket_id: s.active_ticket_id || '-'
      })
    })

    const baseStations = Array.from(stationsByQp.values())

    const stations = attachFastHaystack(baseStations.map(st => {
      const kw = Number(st.power_kw) || 0
      const powerSegment = kw >= 150 ? 'DC High Power (≥150 kW)' : (kw >= 50 ? 'DC Standard (50–149 kW)' : (kw > 0 ? 'AC / Mniejsze (<50 kW)' : 'Brak danych kW'))
      return { ...st, power_segment: powerSegment }
    }))

    // 6. PARTS
    const baseParts = (storageStore.parts && storageStore.parts.length > 0)
      ? storageStore.parts.filter(p => !p.vehicle_plate).map(p => {
          const zg = parseInt(p.zg_stock, 10) || 0
          const waw = parseInt(p.warsaw_stock, 10) || 0
          let field = waw
          ;(storageStore.techs || []).forEach(t => {
            if (t?.name && p[t.name] !== undefined) field += (parseInt(p[t.name], 10) || 0)
          })
          const tot = zg + field
          const uPrice = parseFloat(String(p.price || '0').replace(',', '.')) || 0
          return {
            sku: p.id_sku || p.sku || '-',
            name: p.name || '-',
            category: p.category || 'Inne',
            zg_stock: zg,
            field_stock: field,
            total_stock: tot,
            used_stock: parseInt(p.used_stock, 10) || 0,
            unit_price: uPrice,
            stock_value_pln: Math.round(tot * uPrice * 100) / 100,
            stock_alert: zg <= (storageStore.lowStockThreshold || 3) ? 'Niski stan (≤3)' : 'W normie'
          }
        })
      : (rawDatasets.value.PARTS || [])

    const parts = attachFastHaystack(baseParts.map(p => {
      const price = Number(p.unit_price) || 0
      return {
        ...p,
        zg_value_pln: Math.round((Number(p.zg_stock) || 0) * price * 100) / 100,
        field_value_pln: Math.round((Number(p.field_stock) || 0) * price * 100) / 100
      }
    }))

    const storageLogs = attachFastHaystack((rawDatasets.value.STORAGE_LOGS || []).map(x => ({ ...x })))
    const reports = attachFastHaystack((rawDatasets.value.REPORTS || []).map(x => ({ ...x })))

    return {
      BILLINGS: billings,
      OFFERS: offers,
      TICKETS: tickets,
      SCHEDULE: schedule,
      STATIONS: stations,
      PARTS: parts,
      STORAGE_LOGS: storageLogs,
      REPORTS: reports
    }
  })

  const evaluateConfig = (cfg, searchOverride = '', multiQueries = []) => {
    const schema = DATASET_SCHEMAS[cfg.dataset] || DATASET_SCHEMAS.BILLINGS
    const sourceRows = enrichedDatasets.value[schema.id] || []
    const bounds = resolveDynamicDateBounds(cfg)
    const dateKey = schema.dateField
    const q = String(searchOverride || '').toLowerCase().trim()

    const validFilters = (cfg.filters || []).filter(f => {
      if (!f.field) return false
      if (f.op === 'empty' || f.op === 'not_empty') return true
      return String(f.value ?? '').trim() !== ''
    })

    const validMulti = (multiQueries || [])
      .map(mq => ({ logic: mq?.logic || 'AND', needle: String(mq?.text || '').toLowerCase().trim() }))
      .filter(mq => mq.needle !== '')

    const testSingleFilter = (row, f) => {
      const rawCell = row[f.field]
      const cellStr = String(rawCell ?? '').trim()
      const cellLow = cellStr.toLowerCase()
      const targetLow = String(f.value ?? '').toLowerCase().trim()

      if (f.op === 'empty') return !cellStr || cellStr === '-'
      if (f.op === 'not_empty') return Boolean(cellStr && cellStr !== '-')
      if (f.op === 'eq') return cellLow === targetLow
      if (f.op === 'neq') return cellLow !== targetLow
      if (f.op === 'contains') return cellLow.includes(targetLow)
      if (f.op === 'not_contains') return !cellLow.includes(targetLow)
      if (f.op === 'gt') return Number(rawCell) > Number(f.value)
      if (f.op === 'gte') return Number(rawCell) >= Number(f.value)
      if (f.op === 'lt') return Number(rawCell) < Number(f.value)
      if (f.op === 'lte') return Number(rawCell) <= Number(f.value)
      return true
    }

    const filteredRows = sourceRows.filter(row => {
      if (dateKey && (bounds.from || bounds.to)) {
        const dVal = String(row[dateKey] || '')
        if (!dVal) return false
        if (bounds.from && dVal < bounds.from) return false
        if (bounds.to && dVal > bounds.to) return false
      }

      if (validFilters.length > 0) {
        const isOr = cfg.filterLogic === 'OR'
        const pass = isOr
          ? validFilters.some(f => testSingleFilter(row, f))
          : validFilters.every(f => testSingleFilter(row, f))
        if (!pass) return false
      }

      if (q || validMulti.length > 0) {
        const hay = row._hay !== undefined ? row._hay : Object.values(row).join(' | ').toLowerCase()
        if (q && !hay.includes(q)) return false

        if (validMulti.length > 0) {
          let mPass = hay.includes(validMulti[0].needle)
          if (validMulti[0].logic === 'NOT') mPass = !mPass
          for (let mi = 1; mi < validMulti.length; mi++) {
            const hit = hay.includes(validMulti[mi].needle)
            if (validMulti[mi].logic === 'AND') mPass = mPass && hit
            else if (validMulti[mi].logic === 'OR') mPass = mPass || hit
            else if (validMulti[mi].logic === 'NOT') mPass = mPass && !hit
          }
          if (!mPass) return false
        }
      }

      return true
    })

    const pDef = schema.metrics.find(m => m.key === cfg.metricKey) || schema.metrics[0]
    const sDef = cfg.secondaryMetricKey ? (schema.metrics.find(m => m.key === cfg.secondaryMetricKey) || null) : null
    const groupKey = cfg.groupBy || schema.dimensions[0]?.key

    const needs2D = ['STACKED_BAR', 'GROUPED_BAR', 'HEATMAP'].includes(cfg.chartType)
    let subKeyField = cfg.subGroupBy || ''
    if (needs2D && !subKeyField) {
      const fallbackDim = schema.dimensions.find(d => d.key !== groupKey)
      subKeyField = fallbackDim ? fallbackDim.key : ''
    }

    let subSeriesKeys = []
    if (subKeyField) {
      const subTotals = new Map()
      filteredRows.forEach(r => {
        const sk = String(r[subKeyField] ?? '').trim() || 'Brak'
        subTotals.set(sk, (subTotals.get(sk) || 0) + 1)
      })
      const sortedSub = Array.from(subTotals.keys())
      if (subKeyField === 'month' || subKeyField === 'quarter' || subKeyField === 'date') {
        sortedSub.sort((a, b) => a.localeCompare(b, 'pl'))
        subSeriesKeys = sortedSub.slice(-12)
      } else {
        sortedSub.sort((a, b) => (subTotals.get(b) || 0) - (subTotals.get(a) || 0))
        subSeriesKeys = sortedSub.slice(0, 8)
      }
    }

    const buckets = new Map()
    filteredRows.forEach(row => {
      const gLabel = String(row[groupKey] ?? '').trim() || 'Brak / Nieokreślone'
      if (!buckets.has(gLabel)) buckets.set(gLabel, [])
      buckets.get(gLabel).push(row)
    })

    let list = []
    buckets.forEach((gRows, label) => {
      let breakdown = []
      if (subKeyField && subSeriesKeys.length > 0) {
        const bySub = new Map()
        gRows.forEach(r => {
          const rawSk = String(r[subKeyField] ?? '').trim() || 'Brak'
          const sk = subSeriesKeys.includes(rawSk) ? rawSk : 'Pozostałe'
          if (!bySub.has(sk)) bySub.set(sk, [])
          bySub.get(sk).push(r)
        })
        const keysWithOther = bySub.has('Pozostałe') && !subSeriesKeys.includes('Pozostałe')
          ? [...subSeriesKeys, 'Pozostałe']
          : subSeriesKeys

        breakdown = keysWithOther.map(sk => ({
          subKey: sk,
          value: computeMetricValue(bySub.get(sk) || [], pDef),
          count: (bySub.get(sk) || []).length
        }))
      }

      list.push({
        label,
        count: gRows.length,
        value: computeMetricValue(gRows, pDef),
        secondaryValue: sDef ? computeMetricValue(gRows, sDef) : null,
        breakdown
      })
    })

    if (cfg.chartType === 'PARETO') {
      list.sort((a, b) => b.value - a.value)
    } else if (cfg.sortBy === 'KEY_ASC' || ((groupKey === 'month' || groupKey === 'date' || groupKey === 'quarter' || groupKey === 'day_of_week') && cfg.sortBy !== 'KEY_DESC' && cfg.sortBy !== 'VAL_DESC')) {
      list.sort((a, b) => a.label.localeCompare(b.label, 'pl'))
    } else if (cfg.sortBy === 'KEY_DESC') {
      list.sort((a, b) => b.label.localeCompare(a.label, 'pl'))
    } else if (cfg.sortBy === 'VAL_ASC') {
      list.sort((a, b) => a.value - b.value)
    } else {
      list.sort((a, b) => b.value - a.value)
    }

    const maxItems = Number(cfg.limit) || 20
    if (list.length > maxItems && maxItems < 900) {
      const head = list.slice(0, maxItems)
      if (cfg.groupOthers !== false && groupKey !== 'month') {
        const tail = list.slice(maxItems)
        const restVal = Math.round(tail.reduce((a, x) => a + x.value, 0) * 100) / 100
        const restCnt = tail.reduce((a, x) => a + x.count, 0)
        const restSec = sDef ? Math.round(tail.reduce((a, x) => a + (x.secondaryValue || 0), 0) * 100) / 100 : null
        head.push({ label: `Pozostałe (${tail.length})`, count: restCnt, value: restVal, secondaryValue: restSec, breakdown: [] })
      }
      list = head
    }

    if (cfg.cumulative && list.length > 1) {
      let runVal = 0
      let runSec = 0
      list = list.map(it => {
        runVal = Math.round((runVal + it.value) * 100) / 100
        if (sDef && it.secondaryValue !== null) {
          runSec = Math.round((runSec + it.secondaryValue) * 100) / 100
        }
        return { ...it, value: runVal, secondaryValue: sDef ? runSec : null }
      })
    }

    const totalPositive = list.reduce((acc, it) => acc + Math.max(0, it.value), 0)
    let cumShare = 0
    const finalSeries = list.map(it => {
      const sharePct = totalPositive > 0 ? Math.round((Math.max(0, it.value) / totalPositive) * 1000) / 10 : 0
      cumShare = Math.min(100, Math.round((cumShare + sharePct) * 10) / 10)
      return { ...it, sharePct, cumulativePct: cumShare }
    })

    const hasOtherSub = finalSeries.some(s => (s.breakdown || []).some(b => b.subKey === 'Pozostałe'))
    const finalSubKeys = hasOtherSub && !subSeriesKeys.includes('Pozostałe')
      ? [...subSeriesKeys, 'Pozostałe']
      : subSeriesKeys

    const visKeys = Array.isArray(cfg.visibleColumns) && cfg.visibleColumns.length > 0
      ? cfg.visibleColumns
      : schema.columns.map(c => c.key)
    const orderedCols = visKeys
      .map(k => schema.columns.find(c => c.key === k))
      .filter(Boolean)

    return {
      schema,
      dateBounds: bounds,
      primaryMetricDef: pDef,
      secondaryMetricDef: sDef,
      subKeyField,
      subSeriesKeys: finalSubKeys,
      filteredRows,
      series: finalSeries,
      tableColumns: orderedCols.length > 0 ? orderedCols : schema.columns,
      totals: {
        rowCount: filteredRows.length,
        primaryTotal: computeMetricValue(filteredRows, pDef),
        secondaryTotal: sDef ? computeMetricValue(filteredRows, sDef) : null
      }
    }
  }

  const allModels = computed(() => [...DEFAULT_ANALYTICS_MODELS, ...customModels.value])

  const activeEvaluation = computed(() =>
    evaluateConfig(activeConfig.value, quickSearch.value, searchQueriesMain.value)
  )

  const applyModel = (model) => {
    if (!model || !model.config) return
    activeModelId.value = model.id
    if (model.category) activeCategory.value = model.category
    activeConfig.value = cloneDeep({
      ...DEFAULT_ANALYTICS_MODELS[0].config,
      ...model.config
    })
    persistAnalyticsUiConfig()
  }

  const setCategory = (catId) => {
    activeCategory.value = catId
    const inCat = catId === 'MOJE RAPORTY'
      ? customModels.value
      : allModels.value.filter(m => m.category === catId)
    if (inCat.length > 0 && !inCat.some(m => m.id === activeModelId.value)) {
      applyModel(inCat[0])
    } else {
      persistAnalyticsUiConfig()
    }
  }

  const applyAdHocConfig = (newCfg) => {
    activeConfig.value = cloneDeep(newCfg)
    activeModelId.value = 'ADHOC_CUSTOM'
  }

  // Optymistyczny zapis własnego modelu w 0 ms + kolejka FIFO z rollbackiem w tle
  const saveModel = async ({ id, name, category, config }) => {
    const cleanName = String(name || '').trim()
    if (!cleanName) return { success: false, error: 'Podaj nazwę raportu / wykresu.' }

    modelWriteVersion++
    const modelId = id || `MOD_${Date.now()}`
    const entry = {
      id: modelId,
      name: cleanName,
      category: category || 'MOJE RAPORTY',
      isBuiltIn: false,
      isDynamic: Boolean(config.dynamicPeriod && config.dynamicPeriod !== 'ALL' && config.dynamicPeriod !== 'CUSTOM'),
      author: formatAccountName(auth.user?.username || auth.user?.email),
      isShared: true,
      config: cloneDeep(config)
    }

    const prevModels = [...customModels.value]
    const nextList = [...customModels.value]
    const idx = nextList.findIndex(m => m.id === modelId)
    if (idx > -1) nextList[idx] = entry
    else nextList.push(entry)

    customModels.value = nextList
    persistLocalModels()
    activeModelId.value = modelId
    activeCategory.value = entry.category
    activeConfig.value = cloneDeep(config)
    persistAnalyticsUiConfig()

    if (isGasEnv()) {
      activeModelWrites++
      isSavingModel.value = true
      enqueueSyncTask('analytics_models', () => runGas('saveAnalyticsModelToCloud', entry), {
        onRollback: () => {
          modelWriteVersion++
          customModels.value = prevModels
          persistLocalModels()
        }
      }).finally(() => {
        activeModelWrites = Math.max(0, activeModelWrites - 1)
        isSavingModel.value = activeModelWrites > 0
      })
    }

    return { success: true, id: modelId }
  }

  const deleteUserModel = async (modelId) => {
    modelWriteVersion++
    const prevModels = [...customModels.value]
    customModels.value = customModels.value.filter(m => m.id !== modelId)
    persistLocalModels()

    if (activeModelId.value === modelId) {
      applyModel(DEFAULT_ANALYTICS_MODELS[0])
    }

    if (isGasEnv()) {
      activeModelWrites++
      enqueueSyncTask('analytics_models', () => runGas('deleteAnalyticsModelFromCloud', modelId), {
        onRollback: () => {
          modelWriteVersion++
          customModels.value = prevModels
          persistLocalModels()
        }
      }).finally(() => {
        activeModelWrites = Math.max(0, activeModelWrites - 1)
      })
    }
  }

  const exportEvaluationToCsv = (evalObj, mode = 'DETAILS', reportTitle = 'Raport_EKOEN') => {
    const esc = (val) => {
      if (val === null || val === undefined) return ''
      if (typeof val === 'number') return String(val).replace('.', ',')
      const str = String(val).replace(/"/g, '""').replace(/\r?\n/g, ' ')
      return str.includes(';') || str.includes('"') ? `"${str}"` : str
    }

    const lines = []
    if (mode === 'SUMMARY') {
      const headers = ['Grupa', evalObj.primaryMetricDef?.label || 'Wartość']
      if (evalObj.secondaryMetricDef) headers.push(evalObj.secondaryMetricDef.label)
      if (evalObj.subSeriesKeys?.length) {
        evalObj.subSeriesKeys.forEach(sk => headers.push(`[Podgrupa] ${sk}`))
      }
      headers.push('Liczba rekordów', 'Udział (%)')
      lines.push(headers.map(esc).join(';'))

      evalObj.series.forEach(s => {
        const row = [s.label, s.value]
        if (evalObj.secondaryMetricDef) row.push(s.secondaryValue ?? 0)
        if (evalObj.subSeriesKeys?.length) {
          evalObj.subSeriesKeys.forEach(sk => {
            const hit = (s.breakdown || []).find(b => b.subKey === sk)
            row.push(hit ? hit.value : 0)
          })
        }
        row.push(s.count, s.sharePct)
        lines.push(row.map(esc).join(';'))
      })
    } else {
      const cols = evalObj.tableColumns || []
      lines.push(cols.map(c => esc(c.label)).join(';'))
      evalObj.filteredRows.forEach(r => {
        lines.push(cols.map(c => esc(r[c.key])).join(';'))
      })
    }

    const csvContent = '\uFEFF' + lines.join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${reportTitle.replace(/[^\wąćęłńóśźżĄĆĘŁŃÓŚŹŻ-]/g, '_')}_${mode === 'SUMMARY' ? 'Grupy' : 'Dane'}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const copyEvaluationToClipboard = async (evalObj, mode = 'DETAILS') => {
    const lines = []
    if (mode === 'SUMMARY') {
      lines.push(['Grupa', evalObj.primaryMetricDef?.label || 'Wartość', 'Rekordy', 'Udział %'].join('\t'))
      evalObj.series.forEach(s => {
        lines.push([s.label, String(s.value).replace('.', ','), s.count, `${s.sharePct}%`].join('\t'))
      })
    } else {
      const cols = evalObj.tableColumns || []
      lines.push(cols.map(c => c.label).join('\t'))
      evalObj.filteredRows.forEach(r => {
        lines.push(cols.map(c => {
          const v = r[c.key]
          return typeof v === 'number' ? String(v).replace('.', ',') : String(v ?? '').replace(/\r?\n/g, ' ')
        }).join('\t'))
      })
    }
    await navigator.clipboard?.writeText(lines.join('\n'))
    return lines.length - 1
  }

  const exportEvaluationToGoogleSheet = async (evalObj, exportType = 'CUSTOM', customTitle = '') => {
    if (!isGasEnv()) {
      exportEvaluationToCsv(evalObj, 'DETAILS', customTitle || 'Zestawienie_EKOEN')
      return { success: true, fallbackCsv: true }
    }

    isExportingSheet.value = true
    try {
      if (exportType === 'ACCOUNTING_PACK') {
        const billRows = activeConfig.value.dataset === 'BILLINGS'
          ? evalObj.filteredRows
          : (enrichedDatasets.value.BILLINGS || [])
        const b = evalObj.dateBounds || { from: '', to: '' }
        const periodLabel = (b.from || b.to) ? `${b.from || 'start'}_${b.to || 'dzis'}` : 'Pelny_okres'

        return await runGas('exportAnalyticsReportSheet', {
          exportType: 'ACCOUNTING_PACK',
          periodLabel,
          nbpRate: nbpRate.value,
          rows: billRows
        })
      }

      const summaryHeaders = ['Grupa', `${evalObj.primaryMetricDef?.label || 'Wartość'} (${evalObj.primaryMetricDef?.unit || ''})`]
      if (evalObj.secondaryMetricDef) summaryHeaders.push(evalObj.secondaryMetricDef.label)
      if (evalObj.subSeriesKeys?.length) {
        evalObj.subSeriesKeys.forEach(sk => summaryHeaders.push(sk))
      }
      summaryHeaders.push('Liczba rekordów', 'Udział %')

      const summaryRows = evalObj.series.map(s => {
        const row = [s.label, s.value]
        if (evalObj.secondaryMetricDef) row.push(s.secondaryValue ?? 0)
        if (evalObj.subSeriesKeys?.length) {
          evalObj.subSeriesKeys.forEach(sk => {
            const hit = (s.breakdown || []).find(b => b.subKey === sk)
            row.push(hit ? hit.value : 0)
          })
        }
        row.push(s.count, `${s.sharePct}%`)
        return row
      })

      const cols = evalObj.tableColumns || []
      return await runGas('exportAnalyticsReportSheet', {
        exportType: 'CUSTOM',
        title: customTitle || 'Raport_Analityczny_EKOEN',
        datasetLabel: evalObj.schema.label,
        nbpRate: nbpRate.value,
        summaryHeaders,
        summaryRows,
        detailHeaders: cols.map(c => c.label),
        detailRows: evalObj.filteredRows.map(r => cols.map(c => r[c.key] ?? ''))
      })
    } catch (err) {
      return { success: false, error: err?.message || String(err) }
    } finally {
      isExportingSheet.value = false
    }
  }

  return {
    rawDatasets,
    enrichedDatasets,
    customModels,
    allModels,
    nbpRate,
    generatedAt,
    lastSyncTime,
    isLoading,
    isSyncingBackground,
    isExportingSheet,
    isSavingModel,
    workspaceMode,
    activeCategory,
    activeModelId,
    quickSearch,
    searchQueriesMain,
    activeConfig,
    activeEvaluation,
    loadAnalyticsUiConfig,
    persistAnalyticsUiConfig,
    fetchAnalyticsData,
    evaluateConfig,
    applyModel,
    setCategory,
    applyAdHocConfig,
    saveModel,
    deleteUserModel,
    exportEvaluationToCsv,
    copyEvaluationToClipboard,
    exportEvaluationToGoogleSheet
  }
})