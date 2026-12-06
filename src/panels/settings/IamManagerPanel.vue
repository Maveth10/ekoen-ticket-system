<template>
  <div class="p-4 sm:p-8 animate-fadeIn space-y-5">
    <!-- NAGŁÓWEK MODUŁU IAM (PEŁNA WŁADZA DEV: DZIAŁY + ROLE + KONTA) -->
    <div class="flex items-start justify-between gap-3 flex-wrap">
      <div>
        <h2 class="text-base sm:text-lg font-black flex items-center gap-2.5" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
          <svg class="w-5 h-5 text-[var(--acc)] shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          <span>Działy, Role i Matryca Uprawnień (IAM)</span>
        </h2>
        <p class="text-xs text-slate-400 font-semibold mt-1">
          Twórz działy firmy, przypisuj im własne role i niezależnych Adminów Działów oraz testuj widoczność paneli jednym kliknięciem.
        </p>
      </div>

      <div class="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
        <div
          class="flex p-1 rounded-xl border flex-1 sm:flex-initial"
          :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-100 border-slate-200'"
        >
          <button
            type="button"
            @click="activeSubTab = 'roles'"
            class="flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
            :class="activeSubTab === 'roles' ? 'bg-[var(--acc)] text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'"
          >
            Działy ({{ authStore.departmentsList.length }}) i Role ({{ authStore.rolesList.length }})
          </button>
          <button
            type="button"
            @click="activeSubTab = 'users'"
            class="flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[10.5px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap"
            :class="activeSubTab === 'users' ? 'bg-[var(--acc)] text-white shadow-2xs' : 'text-slate-400 hover:text-slate-200'"
          >
            Użytkownicy ({{ authStore.iamUsers.length }})
          </button>
        </div>

        <button
          type="button"
          :disabled="authStore.isIamLoading"
          @click="authStore.fetchIamData(false)"
          class="h-9 px-3 rounded-xl border text-xs font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer shrink-0"
          :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
          title="Odśwież działy, role i użytkowników z bazy"
        >
          ↻
        </button>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- ZAKŁADKA A: DZIAŁY ORGANIZACJI, KREATOR RÓL I MATRYCA 10 PANELI     -->
    <!-- =================================================================== -->
    <div v-if="activeSubTab === 'roles'" class="space-y-4">

      <!-- PASEK DZIAŁÓW NA GÓRZE (+ NOWY DZIAŁ / EDYCJA WYBRANEGO DZIAŁU) -->
      <div
        class="p-3.5 rounded-2xl border space-y-2.5"
        :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50/90 border-slate-200'"
      >
        <div class="flex items-center justify-between gap-2 flex-wrap">
          <div class="flex items-center gap-2">
            <span class="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Działy w aplikacji:
            </span>
            <span v-if="selectedDeptObj" class="text-[11px] font-semibold text-slate-400 hidden sm:inline truncate max-w-md">
              • {{ selectedDeptObj.description }}
            </span>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              v-if="selectedDeptObj"
              type="button"
              @click="openDepartmentModal(selectedDeptObj)"
              class="h-8 px-3 rounded-xl border text-[10px] font-black uppercase tracking-wider hover:border-[var(--acc)] hover:text-[var(--acc)] transition-colors cursor-pointer"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
            >
              ✎ Edytuj dział ({{ selectedDeptObj.name }})
            </button>
            <button
              type="button"
              @click="openDepartmentModal(null)"
              class="h-8 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider shadow-2xs cursor-pointer"
            >
              + Nowy dział
            </button>
          </div>
        </div>

        <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          <button
            type="button"
            @click="selectedDeptFilter = 'ALL'"
            class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-all"
            :class="selectedDeptFilter === 'ALL'
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300')"
          >
            Wszystkie działy ({{ authStore.rolesList.length }})
          </button>

          <button
            v-for="dept in authStore.departmentsList"
            :key="dept.dept_key"
            type="button"
            @click="selectDepartmentFilter(dept.dept_key)"
            class="h-8 px-3 rounded-xl border text-[10.5px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 cursor-pointer transition-all flex items-center gap-1.5"
            :class="selectedDeptFilter === dept.dept_key
              ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
              : (isDark ? 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300')"
          >
            <span
              class="w-2 h-2 rounded-full shrink-0"
              :style="{ backgroundColor: selectedDeptFilter === dept.dept_key ? '#ffffff' : (dept.color_hex || '#58b347') }"
            ></span>
            <span>{{ dept.name }}</span>
            <span class="text-[9.5px] font-mono opacity-80">({{ countRolesInDept(dept.dept_key) }})</span>
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:gap-5 items-start">

        <!-- LEWA KOLUMNA (POZIOME PIGUŁKI NA MOBILE I TABLECIE <1280px, KOLUMNA NA >=1280px) -->
        <div class="xl:col-span-4 space-y-3 min-w-0">
          <div class="flex items-center justify-between gap-1.5 flex-wrap">
            <span class="text-[10.5px] font-black uppercase tracking-widest text-slate-400">
              Role ({{ visibleDeptRoleGroups.reduce((s, g) => s + g.roles.length, 0) }})
            </span>

            <div class="flex items-center gap-1.5">
              <button
                type="button"
                @click="startCreateDeptAdmin()"
                class="px-2.5 py-1.5 rounded-xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                title="Utwórz nowego niezależnego Admina dla wybranego działu"
              >
                + Admin działu
              </button>
              <button
                type="button"
                @click="startCreateNewRole()"
                class="px-3 py-1.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10px] font-black uppercase tracking-wider cursor-pointer shadow-xs"
              >
                + Nowa rola
              </button>
            </div>
          </div>

          <!-- Lista grup działowych -->
          <div class="space-y-3">
            <div
              v-for="grp in visibleDeptRoleGroups"
              :key="grp.dept.dept_key"
              class="space-y-1.5"
            >
              <div class="px-1 flex items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 min-w-0">
                  <span class="w-2 h-2 rounded-full shrink-0" :style="{ backgroundColor: grp.dept.color_hex || '#58b347' }"></span>
                  <span class="text-[10px] font-black uppercase tracking-widest truncate" :class="isDark ? 'text-slate-300' : 'text-slate-600'">
                    {{ grp.dept.name }}
                  </span>
                  <span
                    v-if="grp.dept.is_ticket_target === 'TAK' && grp.dept.dept_key !== 'INFOLINIA'"
                    class="px-1.5 py-0.2 rounded text-[8.5px] font-black uppercase bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)] shrink-0"
                    title="Koordynator Infolinii może przekazywać zgłoszenia na ten dział"
                  >
                    Odbiera ZGL
                  </span>
                </div>

                <button
                  type="button"
                  @click="openDepartmentModal(grp.dept)"
                  class="text-[9.5px] font-extrabold text-slate-400 hover:text-[var(--acc)] cursor-pointer shrink-0"
                >
                  ✎ Dział
                </button>
              </div>

              <div v-if="grp.roles.length === 0" class="p-3 rounded-xl border border-dashed text-[11px] font-semibold text-slate-400" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
                Brak ról w tym dziale — kliknij „+ Nowa rola”.
              </div>

              <div class="flex xl:flex-col gap-2 overflow-x-auto xl:overflow-visible no-scrollbar pb-1 xl:pb-0">
                <div
                  v-for="r in grp.roles"
                  :key="r.role_key"
                  @click="handleSelectRoleCard(r)"
                  class="min-w-[215px] xl:min-w-0 p-3 rounded-2xl border cursor-pointer transition-all flex items-center justify-between gap-2.5 shrink-0"
                  :class="roleDraft.role_key === r.role_key && !isCreatingNewRole
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)] shadow-2xs'
                    : (isDark ? 'bg-[#0b1120]/70 border-slate-800 hover:border-slate-700' : 'bg-white border-slate-200 hover:border-slate-300')"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="w-2.5 h-2.5 rounded-full shrink-0" :style="{ backgroundColor: r.color_hex || grp.dept.color_hex || '#58b347' }"></span>
                      <span class="text-xs font-black truncate" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                        {{ r.label }}
                      </span>
                      <span
                        v-if="Number(r.level) === 1"
                        class="px-1.5 py-0.2 rounded bg-[var(--acc)] text-white text-[8px] font-black uppercase shrink-0"
                      >
                        ADMIN
                      </span>
                    </div>
                    <div class="flex items-center gap-1.5 mt-1 text-[10px] font-mono text-slate-400">
                      <span class="font-bold truncate max-w-[115px]">{{ r.role_key }}</span>
                      <span>•</span>
                      <span>L{{ r.level ?? 6 }}</span>
                      <span>•</span>
                      <span>{{ countUsersWithRole(r.role_key) }} kont</span>
                    </div>
                  </div>

                  <button
                    v-if="r.role_key !== 'DEV'"
                    type="button"
                    @click.stop="triggerDiscordPreview({ role: r.role_key })"
                    class="px-2.5 py-1 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[9.5px] font-black uppercase tracking-wider shrink-0 transition-colors cursor-pointer"
                    :title="`Podejrzyj aplikację jako rola ${r.label} (${grp.dept.name})`"
                  >
                    Podgląd
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- PRAWA KOLUMNA: EDYTOR WYBRANEJ ROLI I MATRYCA PANELI (100% SZEROKOŚCI NA TABLECIE!) -->
        <div
          class="xl:col-span-8 rounded-2xl border p-4 sm:p-5 space-y-5 min-w-0"
          :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50/70 border-slate-200'"
        >
          <!-- Pasek tytułowy edytora roli -->
          <div class="flex items-center justify-between gap-3 flex-wrap pb-3.5 border-b" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
            <div class="flex items-center gap-2.5 min-w-0">
              <input
                type="color"
                v-model="roleDraft.color_hex"
                :disabled="isEditingLockedDev"
                class="w-9 h-9 rounded-xl border-0 p-0.5 cursor-pointer bg-transparent shrink-0"
                title="Wybierz kolor plakietki roli"
              />
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-sm sm:text-base font-black truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
                    {{ isCreatingNewRole ? (roleDraft.label || 'Nowa rola w dziale') : roleDraft.label }}
                  </h3>
                  <span class="px-2 py-0.5 rounded-md border font-mono text-[10px] font-black" :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'">
                    {{ roleDraft.role_key || 'NOWA_ROLA' }}
                  </span>
                  <span
                    class="px-2 py-0.5 rounded-md text-[9.5px] font-black uppercase border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)]"
                  >
                    Dział: {{ getDeptName(roleDraft.department_key) }}
                  </span>
                </div>
                <p class="text-[11px] font-semibold text-slate-400 mt-0.5">
                  {{ isEditingLockedDev
                    ? 'Rola nadrzędna Poziomu 0 (DEV) — posiada pełną władzę nad wszystkimi działami, rolami i modułami.'
                    : 'Każda rola (również Admin Działu L1) widzi wyłącznie te panele i opcje, które zaznaczysz w matrycy poniżej.'
                  }}
                </p>
              </div>
            </div>

            <div class="flex items-center gap-2 flex-wrap ml-auto">
              <button
                v-if="!isCreatingNewRole && !isEditingLockedDev"
                type="button"
                @click="triggerDiscordPreview({ role: roleDraft.role_key })"
                class="h-9 px-3.5 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[11px] font-black uppercase tracking-wider shadow-sm cursor-pointer transition-all flex items-center gap-1.5"
              >
                <span>👁 Podgląd jako: {{ roleDraft.label }}</span>
              </button>

              <button
                v-if="!isCreatingNewRole"
                type="button"
                @click="cloneCurrentRole"
                class="h-9 px-3 rounded-xl border text-[11px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] cursor-pointer transition-colors"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              >
                Klonuj
              </button>

              <!-- DEV może usunąć dowolną rolę poza swoim własnym DEV -->
              <button
                v-if="!isCreatingNewRole && !isEditingLockedDev"
                type="button"
                @click="promptDeleteRole"
                class="h-9 px-3 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-[11px] font-black uppercase cursor-pointer transition-colors"
              >
                Usuń rolę
              </button>
            </div>
          </div>

          <!-- Pola podstawowe roli (z wyborem Działu — wygodne 2 kolumny na tablecie!) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-12 gap-3">
            <div class="xl:col-span-4">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Dział macierzysty *</label>
              <select
                v-model="roleDraft.department_key"
                :disabled="isEditingLockedDev"
                @change="onRoleDeptChange(); scheduleAutoSaveRole()"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-for="d in authStore.departmentsList" :key="d.dept_key" :value="d.dept_key">
                  {{ d.name }} ({{ d.dept_key }})
                </option>
              </select>
            </div>

            <div class="xl:col-span-4">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa wyświetlana roli *</label>
              <input
                v-model="roleDraft.label"
                :disabled="isEditingLockedDev"
                @input="onRoleLabelInput"
                @change="scheduleAutoSaveRole()"
                type="text"
                placeholder="np. Admin Infolinii / Koordynator"
                class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              />
            </div>

            <div class="xl:col-span-4">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kod systemowy</label>
              <input
                v-model="roleDraft.role_key"
                :disabled="!isCreatingNewRole"
                type="text"
                placeholder="np. INFOLINIA_ADMIN"
                class="w-full h-10 px-3 rounded-xl border font-mono text-xs font-black uppercase focus:outline-none focus:border-[var(--acc)] disabled:opacity-60"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
              />
            </div>

            <div class="xl:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Poziom w dziale (1 = Admin Działu)</label>
              <select
                v-model.number="roleDraft.level"
                :disabled="isEditingLockedDev"
                @change="scheduleAutoSaveRole()"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option v-if="isEditingLockedDev" :value="0">L0 — Developer (Pełny system)</option>
                <option :value="1">L1 — Admin Działu</option>
                <option :value="2">L2 — Manager / Kierownik Działu</option>
                <option :value="3">L3 — Koordynator / Dyspozytor</option>
                <option :value="4">L4 — Specjalista / Audytor</option>
                <option :value="5">L5 — Konsultant / Technik</option>
                <option :value="6">L6 — Pracownik / Podwykonawca</option>
                <option :value="10">L10 — Klient B2B VIP</option>
                <option :value="12">L12 — Klient B2B Standard</option>
              </select>
            </div>

            <div class="xl:col-span-6">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Typ interfejsu po zalogowaniu</label>
              <select
                v-model="roleDraft.portal_type"
                :disabled="isEditingLockedDev"
                @change="scheduleAutoSaveRole()"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
                :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
              >
                <option value="INTERNAL">Aplikacja wewnętrzna (Panele z matrycy)</option>
                <option value="CLIENT_PORTAL">Zewnętrzny Portal Klienta B2B</option>
              </select>
            </div>
          </div>

          <!-- Szybkie odcinanie / włączanie widoczności paneli i szablony + wskaźnik auto-zapisu -->
          <div
            v-if="!isEditingLockedDev && roleDraft.portal_type !== 'CLIENT_PORTAL'"
            class="p-3 rounded-xl border flex items-center justify-between gap-2 flex-wrap"
            :class="isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'"
          >
            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                @click="setAllPanelsVisibility(false)"
                class="h-8 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                ✕ Odłącz wszystkie panele (0)
              </button>
              <button
                type="button"
                @click="setAllPanelsVisibility(true)"
                class="h-8 px-3 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] hover:bg-[var(--acc)] text-[var(--acc)] hover:text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
              >
                ✓ Włącz wszystkie panele
              </button>
              <span v-if="isSavingRole" class="text-[10px] font-black uppercase text-amber-500 animate-pulse ml-1">
                Zapisywanie...
              </span>
              <span v-else-if="lastSavedBadge" class="text-[10px] font-black uppercase text-[var(--acc)] ml-1">
                ✓ Zapisano w bazie
              </span>
            </div>

            <div class="flex items-center gap-1.5 flex-wrap">
              <button
                v-for="pr in [
                  { id: 'KOORDYNATOR', label: 'Koordynator' },
                  { id: 'CALL_CENTER', label: 'Call Center' },
                  { id: 'DISPATCHER', label: 'Dyspozytor' },
                  { id: 'TECHNICIAN', label: 'Technik' },
                  { id: 'AUDITOR', label: 'Tylko wgląd' }
                ]"
                :key="pr.id"
                type="button"
                @click="applyPresetToDraft(pr.id)"
                class="h-7 px-2.5 rounded-lg border text-[10px] font-extrabold cursor-pointer transition-colors hover:border-[var(--acc)] hover:text-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-600'"
              >
                {{ pr.label }}
              </button>
            </div>
          </div>

          <div
            v-if="roleDraft.portal_type === 'CLIENT_PORTAL'"
            class="p-4 rounded-2xl border border-[var(--acc-border)] bg-[var(--acc-soft)] text-xs font-bold leading-relaxed"
            :class="isDark ? 'text-slate-200' : 'text-slate-800'"
          >
            Konto z typem <strong>Portal Klienta B2B</strong> po zalogowaniu widzi wyłącznie Portal Klienta — a założone przez klienta zgłoszenie trafia bezpośrednio do działu <strong>Serwis</strong>.
          </div>

          <!-- MATRYCA WIDOCZNOŚCI I MOŻLIWOŚCI W KAŻDYM Z 11 PANELI -->
          <div v-else class="space-y-2.5">
            <div
              v-for="mod in SYSTEM_MODULES_SCHEMA"
              :key="mod.key"
              class="rounded-2xl border p-3.5 transition-all"
              :class="roleDraft.permissions?.[mod.key]?.view
                ? (isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200 shadow-2xs')
                : (isDark ? 'bg-slate-950/60 border-slate-800/70' : 'bg-slate-100/85 border-slate-200/70')"
            >
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div class="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    :disabled="isEditingLockedDev"
                    @click="toggleModuleView(mod.key, !roleDraft.permissions?.[mod.key]?.view)"
                    class="px-2.5 py-1 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer disabled:cursor-default shrink-0"
                    :class="roleDraft.permissions?.[mod.key]?.view
                      ? 'bg-[var(--acc)] text-white border-[var(--acc)] shadow-2xs'
                      : (isDark ? 'bg-slate-900 border-slate-700 text-rose-400 hover:border-rose-500' : 'bg-white border-slate-300 text-rose-600 hover:border-rose-400')"
                  >
                    {{ roleDraft.permissions?.[mod.key]?.view ? '✓ Widoczny' : '✕ Wyłączony' }}
                  </button>

                  <span
                    class="text-xs font-black uppercase tracking-wider truncate"
                    :class="roleDraft.permissions?.[mod.key]?.view ? (isDark ? 'text-slate-100' : 'text-slate-800') : 'text-slate-400 line-through'"
                  >
                    {{ mod.label }}
                  </span>
                </div>

                <button
                  v-if="!isEditingLockedDev && roleDraft.permissions?.[mod.key]?.view"
                  type="button"
                  @click="toggleAllActionsInModule(mod)"
                  class="text-[10px] font-extrabold text-[var(--acc)] hover:underline cursor-pointer"
                >
                  {{ areAllModuleActionsOn(mod) ? 'Tylko sam wgląd' : 'Zaznacz wszystkie opcje' }}
                </button>
              </div>

              <div v-if="roleDraft.permissions?.[mod.key]?.view" class="flex flex-wrap gap-1.5 mt-3 pt-2.5 border-t" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
                <button
                  v-for="act in mod.actions.filter(a => a.key !== 'view')"
                  :key="act.key"
                  type="button"
                  :disabled="isEditingLockedDev"
                  @click="toggleModuleAction(mod.key, act.key)"
                  class="px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-all cursor-pointer disabled:cursor-default flex items-center gap-1.5 active:scale-95"
                  :class="roleDraft.permissions?.[mod.key]?.[act.key]
                    ? 'border-[var(--acc)] bg-[var(--acc-soft)] text-[var(--acc)] font-black'
                    : (isDark ? 'border-slate-800 bg-[#0b1120] text-slate-400 hover:border-slate-700' : 'border-slate-200 bg-slate-50 text-slate-500 hover:bg-white')"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="roleDraft.permissions?.[mod.key]?.[act.key] ? 'bg-[var(--acc)]' : 'bg-slate-400/50'"></span>
                  <span>{{ act.label }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Zapis roli -->
          <div v-if="!isEditingLockedDev" class="pt-3 border-t flex items-center justify-end gap-2.5" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
            <button
              v-if="isCreatingNewRole"
              type="button"
              @click="selectRoleForEdit(authStore.rolesList[1] || authStore.rolesList[0])"
              class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer"
              :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 bg-white text-slate-600'"
            >
              Anuluj
            </button>
            <button
              type="button"
              :disabled="isSavingRole || !roleDraft.label.trim()"
              @click="handleSaveRole"
              class="h-10 px-6 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider shadow-md cursor-pointer disabled:opacity-50 transition-all"
            >
              {{ isSavingRole ? 'Zapisywanie...' : (isCreatingNewRole ? 'Utwórz nową rolę' : 'Zapisz uprawnienia roli') }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- ZAKŁADKA B: KONTA UŻYTKOWNIKÓW (FILTR DZIAŁU, ROLA, PODGLĄD)        -->
    <!-- =================================================================== -->
    <div v-else class="space-y-4">
      <div
        class="p-3.5 rounded-2xl border flex flex-wrap items-center gap-2.5"
        :class="isDark ? 'bg-[#0b1120]/70 border-slate-800' : 'bg-slate-50 border-slate-200'"
      >
        <div class="flex-1 min-w-[200px] relative">
          <input
            v-model="userSearchQuery"
            type="search"
            placeholder="Szukaj po adresie e-mail, loginie, dziale lub roli..."
            class="w-full h-9 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
            :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100 placeholder:text-slate-500' : 'bg-white border-slate-200 text-slate-800'"
          />
        </div>

        <select
          v-model="userDeptFilter"
          class="h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
        >
          <option value="ALL">Wszystkie działy</option>
          <option v-for="d in authStore.departmentsList" :key="'udf_' + d.dept_key" :value="d.dept_key">
            Dział: {{ d.name }}
          </option>
        </select>

        <select
          v-model="userRoleFilter"
          class="h-9 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)] cursor-pointer"
          :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-700'"
        >
          <option value="ALL">Wszystkie role ({{ authStore.iamUsers.length }})</option>
          <option v-for="r in authStore.rolesList" :key="'flt_' + r.role_key" :value="r.role_key">
            {{ r.label }} ({{ countUsersWithRole(r.role_key) }})
          </option>
        </select>

        <button
          type="button"
          @click="openUserModal(null)"
          class="h-9 px-4 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-xs font-black uppercase tracking-wider cursor-pointer shadow-xs whitespace-nowrap"
        >
          + Dodaj użytkownika
        </button>
      </div>

      <!-- WIDOK KART NA TELEFONIE I TABLECIE (< 1280px: 2 kolumny na tablecie!) -->
      <div class="xl:hidden grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          v-for="u in filteredUsers"
          :key="'mu_' + u.id"
          class="p-3.5 rounded-2xl border space-y-3"
          :class="isDark ? 'bg-[#0b1120]/75 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="text-xs font-black truncate" :class="isDark ? 'text-white' : 'text-slate-900'">
                  {{ formatAccountName(u.email) }}
                </span>
                <span class="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-[var(--acc-soft)] text-[var(--acc)] border border-[var(--acc-border)]">
                  {{ getUserDeptName(u.role) }}
                </span>
              </div>
              <div class="text-[10.5px] font-mono text-slate-400 truncate">{{ u.email }}</div>
            </div>
            <span
              class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase border shrink-0"
              :class="u.status === 'SUSPENDED'
                ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/35'"
            >
              {{ u.status === 'SUSPENDED' ? 'Zawieszone' : 'Aktywne' }}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <select
              :value="u.role"
              :disabled="isOwnDevAccount(u.email)"
              @change="quickChangeUserRole(u, $event.target.value)"
              class="h-9 px-2.5 rounded-xl border text-xs font-black focus:outline-none focus:border-[var(--acc)] disabled:opacity-60"
              :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            >
              <optgroup v-for="grp in allDeptRoleGroups" :key="grp.dept.dept_key" :label="grp.dept.name">
                <option v-for="r in grp.roles" :key="r.role_key" :value="r.role_key">{{ r.label }}</option>
              </optgroup>
            </select>

            <button
              v-if="!isOwnDevAccount(u.email)"
              type="button"
              @click="triggerDiscordPreview({ role: u.role, panels: u.allowed_panels, targetEmail: u.email })"
              class="h-9 px-3 rounded-xl bg-[var(--acc)] hover:brightness-95 text-white text-[10.5px] font-black uppercase tracking-wider cursor-pointer"
            >
              👁 Podgląd konta
            </button>
          </div>

          <div class="flex items-center justify-between gap-2 pt-2 border-t text-[10.5px]" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <span class="text-slate-400 font-semibold">
              Hasło: <strong :class="u.hasPassword ? 'text-emerald-500' : 'text-amber-500'">{{ u.hasPassword ? 'Ustawione' : '1. logowanie' }}</strong>
            </span>
            <div class="flex items-center gap-1.5">
              <button type="button" @click="openUserModal(u)" class="px-2.5 py-1 rounded-lg border font-bold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-200' : 'border-slate-200 text-slate-700'">Edytuj</button>
              <button v-if="u.hasPassword" type="button" @click="promptResetPassword(u)" class="px-2.5 py-1 rounded-lg border font-bold text-amber-500 cursor-pointer" :class="isDark ? 'border-slate-700' : 'border-slate-200'">Reset hasła</button>
              <button v-if="!isOwnDevAccount(u.email)" type="button" @click="promptDeleteUser(u)" class="px-2 py-1 rounded-lg border font-bold text-rose-500 cursor-pointer" :class="isDark ? 'border-slate-700' : 'border-slate-200'">✕</button>
            </div>
          </div>
        </div>
      </div>

      <!-- TABELA UŻYTKOWNIKÓW NA SZEROKIM DESKTOPIE (>= 1280px) -->
      <div class="hidden xl:block rounded-2xl border overflow-hidden" :class="isDark ? 'border-slate-800' : 'border-slate-200'">
        <table class="w-full text-left border-collapse text-xs">
          <thead class="border-b text-[10px] font-black uppercase tracking-widest" :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'">
            <tr>
              <th class="py-3 px-4">Użytkownik / E-mail</th>
              <th class="py-3 px-3 w-40">Dział</th>
              <th class="py-3 px-3 w-60">Przypisana Rola</th>
              <th class="py-3 px-3 w-36">Zakres paneli</th>
              <th class="py-3 px-3 w-28">Status</th>
              <th class="py-3 px-3 w-36">Hasło / Logowanie</th>
              <th class="py-3 px-4 w-56 text-right">Akcje DEV</th>
            </tr>
          </thead>
          <tbody class="divide-y" :class="isDark ? 'divide-slate-800' : 'divide-slate-200'">
            <tr
              v-for="(u, idx) in filteredUsers"
              :key="u.id"
              class="transition-colors hover:bg-[var(--acc-soft)]"
              :class="isDark ? (idx % 2 === 0 ? 'bg-slate-900' : 'bg-slate-800/75') : (idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/90')"
            >
              <td class="py-3 px-4">
                <div class="font-extrabold" :class="isDark ? 'text-slate-100' : 'text-slate-800'">
                  {{ formatAccountName(u.email) }}
                </div>
                <div class="font-mono text-[10.5px] text-slate-400">{{ u.email }}</div>
              </td>

              <td class="py-3 px-3">
                <span class="px-2.5 py-1 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] text-[10px] font-black uppercase tracking-wider inline-block truncate max-w-[145px]">
                  {{ getUserDeptName(u.role) }}
                </span>
              </td>

              <td class="py-3 px-3">
                <select
                  :value="u.role"
                  :disabled="isOwnDevAccount(u.email)"
                  @change="quickChangeUserRole(u, $event.target.value)"
                  class="w-full h-8 px-2.5 rounded-xl border text-[11px] font-black focus:outline-none focus:border-[var(--acc)] cursor-pointer disabled:opacity-60"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
                >
                  <optgroup v-for="grp in allDeptRoleGroups" :key="grp.dept.dept_key" :label="grp.dept.name">
                    <option v-for="r in grp.roles" :key="r.role_key" :value="r.role_key">
                      {{ r.label }} ({{ r.role_key }})
                    </option>
                  </optgroup>
                </select>
              </td>

              <td class="py-3 px-3">
                <span
                  class="px-2 py-0.5 rounded-md border text-[10px] font-mono font-bold inline-block max-w-[135px] truncate"
                  :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'"
                  :title="u.allowed_panels || '@ROLE'"
                >
                  {{ formatPanelsBadge(u.allowed_panels) }}
                </span>
              </td>

              <td class="py-3 px-3">
                <button
                  type="button"
                  :disabled="isOwnDevAccount(u.email)"
                  @click="toggleUserStatus(u)"
                  class="px-2.5 py-1 rounded-lg border text-[9.5px] font-black uppercase tracking-wider cursor-pointer disabled:cursor-default"
                  :class="u.status === 'SUSPENDED'
                    ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                    : 'bg-emerald-500/15 text-emerald-500 border-emerald-500/35'"
                >
                  {{ u.status === 'SUSPENDED' ? 'Zawieszone' : 'Aktywne' }}
                </button>
              </td>

              <td class="py-3 px-3 text-[10.5px]">
                <div class="font-bold" :class="u.hasPassword ? 'text-emerald-500' : 'text-amber-500'">
                  {{ u.hasPassword ? '✓ Hasło aktywne' : '○ Czeka na hasło' }}
                </div>
                <div class="font-mono text-[9.5px] text-slate-400 truncate">
                  {{ u.last_login ? u.last_login.slice(0, 16).replace('T', ' ') : 'Brak logowania' }}
                </div>
              </td>

              <td class="py-3 px-4 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1.5 justify-end">
                  <button
                    v-if="!isOwnDevAccount(u.email)"
                    type="button"
                    @click="triggerDiscordPreview({ role: u.role, panels: u.allowed_panels, targetEmail: u.email })"
                    class="px-2.5 py-1.5 rounded-lg border border-[var(--acc-border)] bg-[var(--acc-soft)] text-[var(--acc)] hover:bg-[var(--acc)] hover:text-white text-[10px] font-black uppercase tracking-wider cursor-pointer transition-colors"
                    title="Podejrzyj aplikację z dokładnymi uprawnieniami i działem tego użytkownika"
                  >
                    👁 Podgląd
                  </button>
                  <button
                    type="button"
                    @click="openUserModal(u)"
                    class="px-2.5 py-1.5 rounded-lg border text-[10px] font-extrabold hover:border-[var(--acc)] hover:text-[var(--acc)] cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-900 border-slate-700 text-slate-200' : 'bg-white border-slate-200 text-slate-700'"
                  >
                    Edytuj
                  </button>
                  <button
                    v-if="u.hasPassword"
                    type="button"
                    @click="promptResetPassword(u)"
                    class="px-2 py-1.5 rounded-lg border text-[10px] font-extrabold text-amber-500 hover:bg-amber-500 hover:text-white cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                    title="Wyczyść hasło — wymusi ustawienie nowego hasła przy kolejnym logowaniu"
                  >
                    🔑
                  </button>
                  <button
                    v-if="!isOwnDevAccount(u.email)"
                    type="button"
                    @click="promptDeleteUser(u)"
                    class="px-2 py-1.5 rounded-lg border text-[10px] font-black text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer transition-colors"
                    :class="isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-200'"
                    title="Przenieś konto do kosza sys_trash"
                  >
                    ✕
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- MODAL TWORZENIA / EDYCJI DZIAŁU ORGANIZACJI                         -->
    <!-- =================================================================== -->
    <Teleport to="body">
      <div
        v-if="showDeptModal"
        @click.self="showDeptModal = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="handleSaveDepartment"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-md max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-center justify-between border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <h3 class="text-sm font-black uppercase tracking-wider">
              {{ deptForm.isEditing ? `Edycja działu (${deptForm.dept_key})` : 'Nowy dział w organizacji' }}
            </h3>
            <button type="button" @click="showDeptModal = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <div class="flex items-center gap-3">
            <input
              type="color"
              v-model="deptForm.color_hex"
              class="w-10 h-10 rounded-xl border-0 p-0.5 cursor-pointer bg-transparent shrink-0"
              title="Kolor wyróżniający dział"
            />
            <div class="flex-1">
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Nazwa działu *</label>
              <input
                v-model="deptForm.name"
                @input="onDeptNameInput"
                type="text"
                required
                placeholder="np. Dział Handlowy / Księgowość / Inwestycje"
                class="w-full h-10 px-3.5 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              />
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Kod systemowy działu</label>
            <input
              v-model="deptForm.dept_key"
              :disabled="deptForm.isEditing"
              type="text"
              required
              placeholder="np. HANDLOWY"
              class="w-full h-10 px-3.5 rounded-xl border font-mono text-xs font-black uppercase focus:outline-none focus:border-[var(--acc)] disabled:opacity-60"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            />
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Opis zakresu odpowiedzialności</label>
            <input
              v-model="deptForm.description"
              type="text"
              placeholder="Krótki opis zadań działu..."
              class="w-full h-10 px-3.5 rounded-xl border text-xs font-medium focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
            />
          </div>

          <label
            v-if="deptForm.dept_key !== 'SYSTEM' && deptForm.dept_key !== 'PORTAL_B2B'"
            class="p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer"
            :class="isDark ? 'bg-[#0b1120] border-slate-800' : 'bg-slate-50 border-slate-200'"
          >
            <div>
              <div class="text-xs font-extrabold">Odbiera zgłoszenia od Koordynatora Infolinii</div>
              <div class="text-[10.5px] text-slate-400">Pozwala przekierować zgłoszenie ZGL bezpośrednio na ten dział.</div>
            </div>
            <input
              type="checkbox"
              :checked="deptForm.is_ticket_target !== 'NIE'"
              @change="deptForm.is_ticket_target = $event.target.checked ? 'TAK' : 'NIE'"
              class="w-4 h-4 rounded accent-[var(--acc)] shrink-0"
            />
          </label>

          <div class="pt-3 border-t flex items-center justify-between gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button
              v-if="deptForm.isEditing && deptForm.dept_key !== 'SYSTEM' && deptForm.dept_key !== 'SERWIS'"
              type="button"
              @click="promptDeleteDepartment"
              class="h-10 px-3.5 rounded-xl border border-rose-500/35 bg-rose-500/10 hover:bg-rose-600 text-rose-500 hover:text-white text-xs font-black uppercase cursor-pointer transition-colors"
            >
              Usuń dział
            </button>
            <div class="flex items-center gap-2 ml-auto">
              <button type="button" @click="showDeptModal = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
              <button type="submit" :disabled="isSavingDept" class="h-10 px-6 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50">
                {{ isSavingDept ? 'Zapisywanie...' : 'Zapisz dział' }}
              </button>
            </div>
          </div>
        </form>
      </div>

      <!-- MODAL TWORZENIA / EDYCJI KONTA UŻYTKOWNIKA -->
      <div
        v-if="showUserEditModal"
        @click.self="showUserEditModal = false"
        class="fixed inset-0 z-[36500] bg-slate-950/65 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 font-sans animate-fadeIn"
      >
        <form
          @submit.prevent="handleSaveUserModal"
          class="rounded-t-3xl sm:rounded-3xl shadow-2xl border w-full max-w-lg max-h-[90dvh] overflow-y-auto p-5 sm:p-6 space-y-4"
          :class="isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'"
          style="padding-bottom: max(1.25rem, env(safe-area-inset-bottom, 0px));"
        >
          <div class="flex items-center justify-between border-b pb-3" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <h3 class="text-sm font-black uppercase tracking-wider">
              {{ userModalForm.id ? 'Edycja konta użytkownika' : 'Nowe konto w systemie' }}
            </h3>
            <button type="button" @click="showUserEditModal = false" class="w-8 h-8 rounded-xl border text-slate-400 font-black cursor-pointer" :class="isDark ? 'border-slate-700 bg-slate-800' : 'border-slate-200 bg-slate-50'">✕</button>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Adres E-mail / Login *</label>
            <input
              v-model="userModalForm.email"
              :disabled="isOwnDevAccount(userModalForm.email) && Boolean(userModalForm.id)"
              type="text"
              required
              placeholder="imie.nazwisko@ekoen.pl"
              class="w-full h-10 px-3.5 rounded-xl border text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Dział i Rola systemowa</label>
              <select
                v-model="userModalForm.role"
                :disabled="isOwnDevAccount(userModalForm.email) && Boolean(userModalForm.id)"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <optgroup v-for="grp in allDeptRoleGroups" :key="grp.dept.dept_key" :label="grp.dept.name">
                  <option v-for="r in grp.roles" :key="r.role_key" :value="r.role_key">
                    {{ r.label }}
                  </option>
                </optgroup>
              </select>
            </div>

            <div>
              <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">Status konta</label>
              <select
                v-model="userModalForm.status"
                :disabled="isOwnDevAccount(userModalForm.email) && Boolean(userModalForm.id)"
                class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
                :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
              >
                <option value="ACTIVE">ACTIVE (Aktywne)</option>
                <option value="SUSPENDED">SUSPENDED (Zawieszone)</option>
              </select>
            </div>
          </div>

          <div>
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1">
              {{ userModalForm.id ? 'Ustaw nowe hasło (zostaw puste bez zmian)' : 'Hasło początkowe (puste = użytkownik sam ustawi przy 1. logowaniu)' }}
            </label>
            <input
              v-model="userModalForm.new_password"
              type="text"
              minlength="4"
              placeholder="Opcjonalnie min. 4 znaki..."
              class="w-full h-10 px-3.5 rounded-xl border font-mono text-xs font-bold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            />
          </div>

          <div class="space-y-2">
            <label class="block text-[10px] font-black uppercase tracking-wider text-slate-400">Widoczne panele nawigacji</label>
            <select
              v-model="userModalForm.panelsMode"
              class="w-full h-10 px-3 rounded-xl border text-xs font-extrabold focus:outline-none focus:border-[var(--acc)]"
              :class="isDark ? 'bg-[#0b1120] border-slate-700 text-slate-100' : 'bg-slate-50 border-slate-200 text-slate-800'"
            >
              <option value="ROLE">Zgodnie z matrycą przypisanej roli (Zalecane)</option>
              <option value="ALL">Indywidualne nadpisanie: Pełny dostęp (@ALL)</option>
              <option value="CUSTOM">Indywidualna lista paneli dla tej osoby...</option>
            </select>

            <div v-if="userModalForm.panelsMode === 'CUSTOM'" class="grid grid-cols-2 gap-1.5 pt-1">
              <label
                v-for="m in SYSTEM_MODULES_SCHEMA"
                :key="'up_' + m.key"
                class="p-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 cursor-pointer"
                :class="isDark ? 'bg-[#0b1120] border-slate-800 text-slate-200' : 'bg-slate-50 border-slate-200 text-slate-700'"
              >
                <input type="checkbox" :value="m.key" v-model="userModalForm.customPanelsArr" class="rounded accent-[var(--acc)]" />
                <span class="truncate">{{ m.label }}</span>
              </label>
            </div>
          </div>

          <div class="pt-3 border-t flex justify-end gap-2" :class="isDark ? 'border-slate-800' : 'border-slate-100'">
            <button type="button" @click="showUserEditModal = false" class="h-10 px-4 rounded-xl border text-xs font-extrabold cursor-pointer" :class="isDark ? 'border-slate-700 text-slate-300' : 'border-slate-200 text-slate-600'">Anuluj</button>
            <button type="submit" :disabled="isSavingUser" class="h-10 px-6 rounded-xl bg-[var(--acc)] text-white text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50">
              {{ isSavingUser ? 'Zapisywanie...' : 'Zapisz konto' }}
            </button>
          </div>
        </form>
      </div>
    </Teleport>

    <ConfirmModal
      :show="iamConfirm.show"
      :message="iamConfirm.message"
      @cancel="iamConfirm.show = false"
      @confirm="executeIamConfirm"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  useAuthStore,
  SYSTEM_MODULES_SCHEMA,
  createPermissionsPreset
} from '../../stores/useAuthStore'
import { useModalIntelligence } from '../../composables/useModalIntelligence'
import { formatAccountName } from '../../composables/userFormat'
import ConfirmModal from '../../common/ConfirmModal.vue'

const emit = defineEmits(['notify'])

const authStore = useAuthStore()
const { isDark, activeAccentHex } = useModalIntelligence()

const activeSubTab = ref('roles')
const selectedDeptFilter = ref('ALL')
const isCreatingNewRole = ref(false)
const isSavingRole = ref(false)
const isSavingDept = ref(false)
const isSavingUser = ref(false)

const showDeptModal = ref(false)
const deptForm = ref({
  isEditing: false,
  dept_key: '',
  name: '',
  color_hex: '#58b347',
  description: '',
  is_ticket_target: 'TAK'
})

const userSearchQuery = ref('')
const userDeptFilter = ref('ALL')
const userRoleFilter = ref('ALL')
const showUserEditModal = ref(false)

const iamConfirm = ref({ show: false, message: '', onConfirm: null })
const executeIamConfirm = () => {
  if (iamConfirm.value.onConfirm) iamConfirm.value.onConfirm()
  iamConfirm.value.show = false
}

const getDeptName = (deptKey) =>
  authStore.departmentsMap[String(deptKey || '').toUpperCase()]?.name || deptKey || 'SERWIS'

const getUserDeptKey = (roleKey) =>
  authStore.rolesMap[String(roleKey || '').toUpperCase()]?.department_key || 'SERWIS'

const getUserDeptName = (roleKey) =>
  getDeptName(getUserDeptKey(roleKey))

const selectedDeptObj = computed(() =>
  selectedDeptFilter.value !== 'ALL' ? authStore.departmentsMap[selectedDeptFilter.value] || null : null
)

const countRolesInDept = (deptKey) =>
  authStore.rolesList.filter(r => String(r.department_key || 'SERWIS').toUpperCase() === deptKey).length

const allDeptRoleGroups = computed(() =>
  authStore.departmentsList.map(dept => ({
    dept,
    roles: authStore.rolesList.filter(r => String(r.department_key || 'SERWIS').toUpperCase() === dept.dept_key)
  }))
)

const visibleDeptRoleGroups = computed(() => {
  if (selectedDeptFilter.value === 'ALL') return allDeptRoleGroups.value
  return allDeptRoleGroups.value.filter(g => g.dept.dept_key === selectedDeptFilter.value)
})

const selectDepartmentFilter = (deptKey) => {
  selectedDeptFilter.value = deptKey
  const firstInDept = authStore.rolesList.find(r => String(r.department_key || 'SERWIS').toUpperCase() === deptKey)
  if (firstInDept) selectRoleForEdit(firstInDept)
}

// --- ZARZĄDZANIE DZIAŁAMI ---
const openDepartmentModal = (dept = null) => {
  if (!dept) {
    deptForm.value = {
      isEditing: false,
      dept_key: '',
      name: '',
      color_hex: activeAccentHex.value || '#58b347',
      description: '',
      is_ticket_target: 'TAK'
    }
  } else {
    deptForm.value = {
      isEditing: true,
      dept_key: dept.dept_key,
      name: dept.name,
      color_hex: dept.color_hex || '#58b347',
      description: dept.description || '',
      is_ticket_target: dept.is_ticket_target === 'NIE' ? 'NIE' : 'TAK'
    }
  }
  showDeptModal.value = true
}

const onDeptNameInput = () => {
  if (deptForm.value.isEditing) return
  deptForm.value.dept_key = String(deptForm.value.name || '')
    .replace(/[łŁ]/g, 'L')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20)
}

const handleSaveDepartment = async () => {
  if (!deptForm.value.name.trim()) return
  isSavingDept.value = true
  try {
    const saved = await authStore.saveDepartment(deptForm.value)
    showDeptModal.value = false
    if (saved?.dept_key) selectedDeptFilter.value = saved.dept_key
    emit('notify', `Zapisano dział „${deptForm.value.name}”!`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu działu.')
  } finally {
    isSavingDept.value = false
  }
}

const promptDeleteDepartment = () => {
  const key = deptForm.value.dept_key
  const name = deptForm.value.name
  showDeptModal.value = false
  iamConfirm.value = {
    show: true,
    message: `Usunąć dział „${name}” (${key})? Przypisane do niego role zostaną przeniesione do działu SERWIS.`,
    onConfirm: async () => {
      try {
        await authStore.deleteDepartment(key, 'SERWIS')
        selectedDeptFilter.value = 'ALL'
        emit('notify', `Usunięto dział ${name}.`)
      } catch (err) {
        emit('notify', err?.message || 'Błąd usuwania działu.')
      }
    }
  }
}

// --- ZARZĄDZANIE ROLAMI W DZIAŁACH ---
const ensureCompletePermissions = (rawPerms = {}) => {
  const base = createPermissionsPreset('CLIENT')
  SYSTEM_MODULES_SCHEMA.forEach(mod => {
    const incomingMod = rawPerms?.[mod.key] || {}
    mod.actions.forEach(act => {
      if (typeof incomingMod[act.key] === 'boolean') {
        base[mod.key][act.key] = incomingMod[act.key]
      }
    })
  })
  return base
}

const roleDraft = ref({
  role_key: 'KOORDYNATOR',
  label: 'Koordynator Infolinii',
  department_key: 'INFOLINIA',
  portal_type: 'INTERNAL',
  level: 3,
  color_hex: '#d97706',
  is_system: 'NIE',
  permissions: createPermissionsPreset('KOORDYNATOR')
})

const isEditingLockedDev = computed(() =>
  !isCreatingNewRole.value && roleDraft.value.role_key === 'DEV'
)

const lastSavedBadge = ref(false)
const isDraftDirty = ref(false)
let autoSaveTimer = null
let savedBadgeTimer = null

const clearPendingAutoSave = () => {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
    autoSaveTimer = null
  }
}

const scheduleAutoSaveRole = () => {
  if (isEditingLockedDev.value) return
  isDraftDirty.value = true
  if (isCreatingNewRole.value) return
  clearPendingAutoSave()
  autoSaveTimer = setTimeout(() => {
    handleSaveRole(true)
  }, 420)
}

const selectRoleForEdit = (r) => {
  if (!r) return
  clearPendingAutoSave()
  isCreatingNewRole.value = false
  isDraftDirty.value = false
  lastSavedBadge.value = false
  roleDraft.value = {
    role_key: r.role_key,
    label: r.label || r.role_key,
    department_key: r.department_key || 'SERWIS',
    portal_type: r.portal_type === 'CLIENT_PORTAL' ? 'CLIENT_PORTAL' : 'INTERNAL',
    level: r.level ?? 5,
    color_hex: r.color_hex || '#58b347',
    is_system: r.is_system || 'NIE',
    permissions: r.role_key === 'DEV'
      ? createPermissionsPreset('FULL')
      : ensureCompletePermissions(r.permissions)
  }
}

const handleSelectRoleCard = async (r) => {
  if (isDraftDirty.value && !isCreatingNewRole.value && !isEditingLockedDev.value) {
    clearPendingAutoSave()
    await handleSaveRole(true)
  }
  selectRoleForEdit(r)
}

const resolveDefaultTargetDeptForNewRole = () => {
  if (selectedDeptFilter.value !== 'ALL' && selectedDeptFilter.value !== 'SYSTEM') {
    return selectedDeptFilter.value
  }
  return 'INFOLINIA'
}

const startCreateNewRole = (basePerms = null, baseLabel = '', forceLevel = 4) => {
  clearPendingAutoSave()
  isDraftDirty.value = false
  const targetDept = resolveDefaultTargetDeptForNewRole()
  const deptColor = authStore.departmentsMap[targetDept]?.color_hex || activeAccentHex.value || '#58b347'
  isCreatingNewRole.value = true
  roleDraft.value = {
    role_key: '',
    label: baseLabel,
    department_key: targetDept,
    portal_type: targetDept === 'PORTAL_B2B' ? 'CLIENT_PORTAL' : 'INTERNAL',
    level: forceLevel,
    color_hex: deptColor,
    is_system: 'NIE',
    permissions: basePerms ? ensureCompletePermissions(basePerms) : createPermissionsPreset('EMPLOYEE')
  }
  if (baseLabel) onRoleLabelInput()
}

const startCreateDeptAdmin = () => {
  const targetDept = resolveDefaultTargetDeptForNewRole()
  const deptName = getDeptName(targetDept)
  const preset = targetDept === 'INFOLINIA' ? createPermissionsPreset('KOORDYNATOR') : createPermissionsPreset('DISPATCHER')
  startCreateNewRole(preset, `Admin — ${deptName}`, 1)
}

const cloneCurrentRole = () => {
  const copyPerms = JSON.parse(JSON.stringify(roleDraft.value.permissions || {}))
  clearPendingAutoSave()
  isCreatingNewRole.value = true
  isDraftDirty.value = false
  roleDraft.value = {
    ...roleDraft.value,
    role_key: '',
    label: `${roleDraft.value.label} (Kopia)`,
    is_system: 'NIE',
    permissions: ensureCompletePermissions(copyPerms)
  }
  onRoleLabelInput()
}

const onRoleDeptChange = () => {
  if (roleDraft.value.department_key === 'PORTAL_B2B') {
    roleDraft.value.portal_type = 'CLIENT_PORTAL'
  } else if (roleDraft.value.portal_type === 'CLIENT_PORTAL') {
    roleDraft.value.portal_type = 'INTERNAL'
  }
}

const onRoleLabelInput = () => {
  if (!isCreatingNewRole.value) return
  roleDraft.value.role_key = String(roleDraft.value.label || '')
    .replace(/[łŁ]/g, 'L')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 26)
}

const setAllPanelsVisibility = (turnOn) => {
  SYSTEM_MODULES_SCHEMA.forEach(mod => {
    if (!roleDraft.value.permissions[mod.key]) roleDraft.value.permissions[mod.key] = {}
    if (!turnOn) {
      mod.actions.forEach(act => { roleDraft.value.permissions[mod.key][act.key] = false })
    } else {
      roleDraft.value.permissions[mod.key].view = true
    }
  })
  scheduleAutoSaveRole()
}

const applyPresetToDraft = (presetId) => {
  roleDraft.value.permissions = createPermissionsPreset(presetId)
  scheduleAutoSaveRole()
}

const toggleModuleView = (modKey, checked) => {
  if (!roleDraft.value.permissions[modKey]) roleDraft.value.permissions[modKey] = {}
  roleDraft.value.permissions[modKey].view = checked
  if (!checked) {
    Object.keys(roleDraft.value.permissions[modKey]).forEach(k => {
      roleDraft.value.permissions[modKey][k] = false
    })
  }
  scheduleAutoSaveRole()
}

const toggleModuleAction = (modKey, actKey) => {
  if (!roleDraft.value.permissions[modKey]?.view) return
  const nextVal = !roleDraft.value.permissions[modKey][actKey]
  roleDraft.value.permissions[modKey][actKey] = nextVal
  scheduleAutoSaveRole()
}

const areAllModuleActionsOn = (mod) =>
  mod.actions.every(a => Boolean(roleDraft.value.permissions?.[mod.key]?.[a.key]))

const toggleAllActionsInModule = (mod) => {
  const turnOffExtras = areAllModuleActionsOn(mod)
  mod.actions.forEach(a => {
    roleDraft.value.permissions[mod.key][a.key] = a.key === 'view' ? true : !turnOffExtras
  })
  scheduleAutoSaveRole()
}

const handleSaveRole = async (silentAuto = false) => {
  if (!roleDraft.value.label.trim() || isEditingLockedDev.value) return
  clearPendingAutoSave()
  isSavingRole.value = true
  try {
    const saved = await authStore.saveRole({
      ...roleDraft.value,
      permissions: ensureCompletePermissions(roleDraft.value.permissions)
    })
    isDraftDirty.value = false
    if (isCreatingNewRole.value) {
      isCreatingNewRole.value = false
      if (saved) selectRoleForEdit(saved)
    }
    lastSavedBadge.value = true
    if (savedBadgeTimer) clearTimeout(savedBadgeTimer)
    savedBadgeTimer = setTimeout(() => { lastSavedBadge.value = false }, 2600)
    if (!silentAuto) {
      emit('notify', `Zapisano rolę „${roleDraft.value.label}” w dziale ${getDeptName(roleDraft.value.department_key)}!`)
    }
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu roli.')
  } finally {
    isSavingRole.value = false
  }
}

const promptDeleteRole = () => {
  const targetKey = roleDraft.value.role_key
  iamConfirm.value = {
    show: true,
    message: `Usunąć rolę „${roleDraft.value.label}” (${targetKey})? Konta przypisane do tej roli zostaną przełączone na EMPLOYEE.`,
    onConfirm: async () => {
      try {
        await authStore.deleteRole(targetKey, 'EMPLOYEE')
        selectRoleForEdit(authStore.rolesList[1] || authStore.rolesList[0])
        emit('notify', `Usunięto rolę ${targetKey} (zapisano kopię w Koszu).`)
      } catch (err) {
        emit('notify', err?.message || 'Nie udało się usunąć roli.')
      }
    }
  }
}

const triggerDiscordPreview = async (payload) => {
  if (isDraftDirty.value && !isCreatingNewRole.value && !isEditingLockedDev.value) {
    clearPendingAutoSave()
    await handleSaveRole(true)
  }
  authStore.startRolePreview(payload, 'settings')
  emit('notify', `Włączono podgląd widoku: ${payload.targetEmail || payload.role}`)
}

// --- ZARZĄDZANIE KONTAMI UŻYTKOWNIKÓW ---
const isOwnDevAccount = (email) =>
  String(email || '').trim().toLowerCase() === String(authStore.realUser?.email || '').trim().toLowerCase()

const countUsersWithRole = (roleKey) =>
  (authStore.iamUsers || []).filter(u => String(u.role || '').toUpperCase() === String(roleKey || '').toUpperCase()).length

const filteredUsers = computed(() => {
  const q = userSearchQuery.value.trim().toLowerCase()
  return (authStore.iamUsers || []).filter(u => {
    const uDept = getUserDeptKey(u.role)
    if (userDeptFilter.value !== 'ALL' && uDept !== userDeptFilter.value) return false
    if (userRoleFilter.value !== 'ALL' && String(u.role).toUpperCase() !== userRoleFilter.value) return false
    if (!q) return true
    const nice = formatAccountName(u.email).toLowerCase()
    const deptName = getDeptName(uDept).toLowerCase()
    return u.email.toLowerCase().includes(q) || nice.includes(q) || String(u.role).toLowerCase().includes(q) || deptName.includes(q)
  })
})

const formatPanelsBadge = (rawPanels) => {
  const clean = String(rawPanels || '').trim().toUpperCase()
  if (clean === '@ALL') return 'Nadpisanie: @ALL'
  if (clean.startsWith('@CUSTOM:')) return clean.slice(8).toLowerCase()
  return 'Wg matrycy roli'
}

const quickChangeUserRole = async (userRow, nextRole) => {
  try {
    await authStore.saveUserAccount({
      ...userRow,
      role: nextRole,
      allowed_panels: '@ROLE'
    })
    emit('notify', `Zmieniono rolę dla ${userRow.email} → ${nextRole} (${getUserDeptName(nextRole)})`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zmiany roli użytkownika.')
  }
}

const toggleUserStatus = async (userRow) => {
  const nextStatus = userRow.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
  try {
    await authStore.saveUserAccount({
      ...userRow,
      status: nextStatus
    })
    emit('notify', nextStatus === 'SUSPENDED' ? `Zawieszono konto ${userRow.email}` : `Odblokowano konto ${userRow.email}`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zmiany statusu konta.')
  }
}

const userModalForm = ref({
  id: '',
  email: '',
  role: 'CALL_CENTER',
  status: 'ACTIVE',
  new_password: '',
  panelsMode: 'ROLE',
  customPanelsArr: []
})

const openUserModal = (u = null) => {
  if (!u) {
    userModalForm.value = {
      id: '',
      email: '',
      role: 'CALL_CENTER',
      status: 'ACTIVE',
      new_password: '',
      panelsMode: 'ROLE',
      customPanelsArr: ['tickets', 'stations', 'clients', 'map']
    }
  } else {
    const rawP = String(u.allowed_panels || '').trim()
    let pMode = 'ROLE'
    let customArr = ['tickets', 'stations', 'clients', 'map']
    if (rawP.toUpperCase() === '@ALL') {
      pMode = 'ALL'
    } else if (rawP.toUpperCase().startsWith('@CUSTOM:')) {
      pMode = 'CUSTOM'
      customArr = rawP.slice(8).split(',').map(s => s.trim().toLowerCase()).filter(Boolean)
    }
    userModalForm.value = {
      id: u.id,
      email: u.email,
      role: u.role || 'EMPLOYEE',
      status: u.status || 'ACTIVE',
      new_password: '',
      panelsMode: pMode,
      customPanelsArr: customArr
    }
  }
  showUserEditModal.value = true
}

const handleSaveUserModal = async () => {
  const f = userModalForm.value
  if (!f.email.trim()) return
  isSavingUser.value = true
  try {
    const resolvedPanels = f.panelsMode === 'ALL'
      ? '@ALL'
      : (f.panelsMode === 'CUSTOM' ? `@CUSTOM:${f.customPanelsArr.join(',')}` : '@ROLE')

    await authStore.saveUserAccount({
      id: f.id,
      email: f.email.trim().toLowerCase(),
      role: f.role,
      status: f.status,
      new_password: f.new_password,
      allowed_panels: resolvedPanels
    })
    showUserEditModal.value = false
    emit('notify', `Zapisano konto ${f.email.trim().toLowerCase()}!`)
  } catch (err) {
    emit('notify', err?.message || 'Błąd zapisu konta.')
  } finally {
    isSavingUser.value = false
  }
}

const promptResetPassword = (u) => {
  iamConfirm.value = {
    show: true,
    message: `Wyczyścić obecne hasło dla „${u.email}”? Przy następnym logowaniu użytkownik wpisze sam login i ustawi nowe hasło.`,
    onConfirm: async () => {
      try {
        await authStore.resetUserPassword(u.id || u.email)
        emit('notify', `Zresetowano hasło dla ${u.email}!`)
      } catch (err) {
        emit('notify', err?.message || 'Błąd resetowania hasła.')
      }
    }
  }
}

const promptDeleteUser = (u) => {
  iamConfirm.value = {
    show: true,
    message: `Usunąć konto „${u.email}” (trafi do Kosza sys_trash z możliwością przywrócenia)?`,
    onConfirm: async () => {
      try {
        await authStore.deleteUserAccount(u.id || u.email)
        emit('notify', `Przeniesiono konto ${u.email} do Kosza.`)
      } catch (err) {
        emit('notify', err?.message || 'Błąd usuwania konta.')
      }
    }
  }
}

const handleFocusRoleEvent = (ev) => {
  const rKey = String(ev?.detail || '').toUpperCase()
  const found = authStore.rolesList.find(r => r.role_key === rKey)
  if (found) {
    activeSubTab.value = 'roles'
    selectRoleForEdit(found)
  }
}

onMounted(async () => {
  window.addEventListener('ekoen:open-iam-role', handleFocusRoleEvent)
  await authStore.fetchIamData(authStore.iamUsers.length > 0)

  let initialKey = 'KOORDYNATOR'
  try {
    const fromPreview = sessionStorage.getItem('ekoen_iam_focus_role')
    if (fromPreview) {
      initialKey = fromPreview.toUpperCase()
      sessionStorage.removeItem('ekoen_iam_focus_role')
    }
  } catch (_) {}

  const target = authStore.rolesList.find(r => r.role_key === initialKey) || authStore.rolesList[1] || authStore.rolesList[0]
  if (target) selectRoleForEdit(target)
})

onUnmounted(() => {
  window.removeEventListener('ekoen:open-iam-role', handleFocusRoleEvent)
})
</script>

<style scoped>
.no-scrollbar::-webkit-scrollbar { display: none; }
.no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
</style>