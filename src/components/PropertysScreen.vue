<script setup>
/**
 * Tela "Propriedades": busca e gestão dos 1882 pontos e das propriedades
 * vendidas sobre eles.
 *
 * A lista mistura os dois — `Sold` distingue um ponto livre (editável: rótulo,
 * preço próprio, roubo, disponibilidade) de uma propriedade vendida (dono,
 * moradores, hipoteca, fechadura). Antes só o registro de venda era
 * administrável; o ponto vinha de um arquivo shared e não dava para tocar.
 *
 * A busca é resolvida no servidor e limitada: mandar 1882 registros para a NUI
 * e filtrar no navegador seria desperdício.
 */
import { ref, computed, onMounted, watch } from "vue";
import {
  admin,
  interiorByName,
  patchProperty,
  pushDialog,
  popDialog,
} from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import PanelHeader from "@components/PanelHeader.vue";
import AdminTabs from "@components/AdminTabs.vue";
import SearchInput from "@components/SearchInput.vue";
import Container from "@components/Container.vue";
import Dropdown from "@components/Dropdown.vue";
import Input from "@components/Input.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import Card from "@components/Card.vue";
import StatTile from "@components/StatTile.vue";
import Building from "@icons/Building.vue";
import Key from "@icons/Key.vue";
import Banknote from "@icons/Banknote.vue";
import Diamond from "@icons/Diamond.vue";
import Calendar from "@icons/Calendar.vue";
import Lock from "@icons/Lock.vue";
import LockOpen from "@icons/LockOpen.vue";
import PlayersLine from "@icons/PlayersLine.vue";
import MapPin from "@icons/MapPin.vue";
import Trash from "@icons/Trash.vue";
import RefreshCw from "@icons/RefreshCw.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import Box from "@icons/Box.vue";
import Plus from "@icons/Plus.vue";
import Edit from "@icons/Edit.vue";
import Warning from "@icons/Warning.vue";
import Door from "@icons/Door.vue";

const busy = ref(false);
const transferPassport = ref("");
const transferName = ref(null);
const taxDays = ref(30);

const confirmEvict = ref(false);
const confirmCredentials = ref(false);
const showTransfer = ref(false);
const showTax = ref(false);
const showResident = ref(false);
const showPoint = ref(false);

const residentPassport = ref("");
const residentRole = ref("Resident");
const pointForm = ref({ Label: "", PriceOverride: 0, GemstoneOverride: 0, Robbable: true, Enabled: true });

const FILTERS = [
  { key: "all", label: "Todas" },
  { key: "sold", label: "Vendidas" },
  { key: "free", label: "Livres" },
  { key: "overdue", label: "Hipoteca vencida" },
  { key: "garage", label: "Com garagem" },
  { key: "disabled", label: "Ponto desabilitado" },
];

const filterLabel = computed(
  () => FILTERS.find((item) => item.key === admin.filter)?.label ?? "Todas",
);

const selected = computed(() => admin.selected);

// Um interior desabilitado não pode ser atribuído: o servidor recusa, e oferecer
// o botão só produziria erro.
const interiorOptions = computed(() =>
  admin.interiors.filter((entry) => entry.Enabled && !entry.InvalidSpawn),
);

const isSold = computed(() => selected.value?.Sold === true);

const currency = new Intl.NumberFormat("pt-BR");

function money(value) {
  return currency.format(value ?? 0);
}

// Refs de topo são desembrulhadas no template, então os handlers precisam ser
// nomeados — passar o ref como argumento entregaria o valor, não a referência.
const DIALOGS = {
  evict: confirmEvict,
  credentials: confirmCredentials,
  transfer: showTransfer,
  tax: showTax,
  resident: showResident,
  point: showPoint,
};

function openDialog(name) {
  if (name === "transfer") {
    transferPassport.value = "";
    transferName.value = null;
  }
  if (name === "tax") taxDays.value = 30;
  if (name === "resident") {
    residentPassport.value = "";
    residentRole.value = "Resident";
  }
  if (name === "point") {
    // O formulário parte do estado atual do ponto: editar um campo não pode
    // zerar os outros no UPDATE.
    pointForm.value = {
      Label: selected.value?.Label ?? "",
      PriceOverride: selected.value?.PriceOverride ?? 0,
      GemstoneOverride: selected.value?.GemstoneOverride ?? 0,
      Robbable: selected.value?.Robbable !== false,
      Enabled: selected.value?.Enabled !== false,
    };
  }

  DIALOGS[name].value = true;
  pushDialog();
}

// Transferir é destrutivo (regenera o serial e invalida os cartões do dono
// anterior), então o passaporte digitado é resolvido em nome antes de confirmar.
let nameDebounce = null;
watch(transferPassport, (value) => {
  transferName.value = null;
  clearTimeout(nameDebounce);

  const passport = Number(value);
  if (!passport || passport <= 0) return;

  nameDebounce = setTimeout(async () => {
    const response = await fetchNui("PlayerName", { Passport: passport });
    if (Number(transferPassport.value) === passport) {
      transferName.value = response || false;
    }
  }, 300);
});

function closeDialog(name) {
  DIALOGS[name].value = false;
  popDialog();
}

let searchToken = 0;

async function search() {
  const token = ++searchToken;
  admin.searching = true;

  try {
    const response = await fetchNui("Search", {
      Term: admin.term,
      Filter: admin.filter,
    });

    // Respostas fora de ordem: só a busca mais recente pode escrever no store.
    if (token !== searchToken) return;

    admin.propertys = response?.Propertys ?? [];
    admin.limited = response?.Limited ?? false;
  } finally {
    if (token === searchToken) admin.searching = false;
  }
}

onMounted(() => {
  if (!admin.propertys.length) search();
});

// Digitar dispara busca; um debounce curto evita uma query por tecla.
let debounce = null;
watch(
  () => [admin.term, admin.filter],
  () => {
    clearTimeout(debounce);
    debounce = setTimeout(search, 250);
  },
);

async function open(name) {
  const response = await fetchNui("Property", { Name: name });
  if (response) admin.selected = response;
}

/** Todo callback de ação retorna { Success, Message, Property? }. */
async function send(callback, payload) {
  if (busy.value) return null;

  busy.value = true;
  try {
    const response = await fetchNui(callback, payload);

    if (response?.Property) patchProperty(response.Property);

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Propriedades",
      text: response?.Message || "Não foi possível concluir a ação.",
    });

    return response;
  } finally {
    busy.value = false;
  }
}

async function transfer() {
  const response = await send("Transfer", {
    Name: selected.value.Name,
    Passport: Number(transferPassport.value),
  });

  if (response?.Success) {
    closeDialog("transfer");
    open(selected.value.Name);
  }
}

async function applyTax() {
  const response = await send("Tax", {
    Name: selected.value.Name,
    Days: Number(taxDays.value),
  });

  if (response?.Success) closeDialog("tax");
}

async function evict() {
  const name = selected.value.Name;
  closeDialog("evict");

  // O ponto sobrevive ao despejo: `send` já aplica o payload devolvido, que
  // vem como ponto livre. Remover da lista esconderia um ponto que existe.
  await send("Evict", { Name: name });
}

async function credentials() {
  closeDialog("credentials");
  await send("Credentials", { Name: selected.value.Name });
}

async function setInterior(interior) {
  await send("SetInterior", { Name: selected.value.Name, Interior: interior });
}

async function toggleLock() {
  const response = await send("Lock", { Name: selected.value.Name });
  if (response?.Success) patchProperty({ ...selected.value, Locked: response.Locked });
}

async function goTo() {
  await fetchNui("GoToProperty", { Name: selected.value.Name });
}

async function grantResident() {
  const response = await send("Resident", {
    Name: selected.value.Name,
    Mode: "Grant",
    Passport: Number(residentPassport.value),
    Role: residentRole.value,
  });

  if (response?.Success) closeDialog("resident");
}

async function revokeResident(passport) {
  await send("Resident", {
    Name: selected.value.Name,
    Mode: "Revoke",
    Passport: passport,
  });
}

async function savePoint() {
  const response = await send("SavePoint", {
    Name: selected.value.Name,
    ...pointForm.value,
    PriceOverride: Number(pointForm.value.PriceOverride) || 0,
    GemstoneOverride: Number(pointForm.value.GemstoneOverride) || 0,
  });

  if (response?.Success) closeDialog("point");
}

// A lista mistura ponto livre e propriedade vendida; sem um rótulo explícito o
// admin não distingue os dois de relance. Um ponto colorido sem legenda não
// resolvia isso.
function statusOf(property) {
  if (!property.Sold) {
    return property.Enabled === false
      ? { label: "Off", chip: "bg-white/5 text-white/30" }
      : { label: "Livre", chip: "bg-sky-400/10 text-sky-400" };
  }

  if (property.TaxOverdue) {
    return { label: "Vencida", chip: "bg-red-500/10 text-red-500" };
  }

  return { label: "Vendida", chip: "bg-emerald-400/10 text-emerald-400" };
}

const headline = computed(() => {
  const item = selected.value;
  if (!item) return { label: "", tone: "" };

  if (!item.Sold) {
    return item.Enabled === false
      ? { label: "PONTO DESABILITADO", tone: "text-white/40" }
      : { label: "PONTO À VENDA", tone: "text-sky-400" };
  }

  if (item.TaxOverdue) {
    return { label: "HIPOTECA VENCIDA", tone: "text-red-500" };
  }

  return {
    label: "PROPRIEDADE",
    tone: theme.grayscale ? "text-white/40" : "text-main",
  };
});

const ROLE_LABELS = {
  Owner: "Proprietário",
  Resident: "Morador",
  Tenant: "Inquilino",
  Guest: "Visitante",
};

function roleLabel(role) {
  return ROLE_LABELS[role] ?? role;
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-5">
      <PanelHeader />

      <SearchInput
        v-model="admin.term"
        placeholder="Nome ou passaporte do dono..."
      />

      <Dropdown>
        <template #trigger="{ isOpen }">
          <Container
            :class="[
              'relative z-0 w-full pl-5 pr-5 pt-7 pb-3 transition cursor-pointer',
              isOpen ? (theme.grayscale ? '!ring-white' : '!ring-main') : '',
            ]"
          >
            <label
              class="absolute top-3 left-5 text-white/40 text-xs font-bold pointer-events-none"
            >
              Filtro
            </label>
            <div class="flex items-center gap-2">
              <p class="flex-1 truncate">{{ filterLabel }}</p>
              <ChevronDown class="text-white/40 size-4 min-w-4" />
            </div>
          </Container>
        </template>
        <template #content="{ close }">
          <div class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 space-y-1">
            <button
              v-for="item in FILTERS"
              :key="item.key"
              type="button"
              class="w-full text-left rounded px-3 py-2 text-sm transition-colors hover:bg-white/10"
              @click="
                admin.filter = item.key;
                close();
              "
            >
              {{ item.label }}
            </button>
          </div>
        </template>
      </Dropdown>

      <!-- O nome domina a linha; o resto é secundário. O estado virou pílula com
           legenda, em vez de um ponto colorido que não se explicava. -->
      <div
        class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide -mr-2 pr-2"
      >
        <Empty v-if="admin.searching" text="Buscando" />
        <Empty
          v-else-if="!admin.propertys.length"
          text="Nenhuma propriedade encontrada."
        />

        <TransitionGroup v-else tag="div" name="list" class="space-y-2">
          <button
            v-for="property in admin.propertys"
            :key="property.Name"
            type="button"
            :class="[
              'w-full flex items-center gap-3 py-3.5 px-4 rounded-md text-left ring-1 transition',
              selected?.Name === property.Name
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main text-mainText ring-main'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="selected?.Name === property.Name"
            @click="open(property.Name)"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-1">
              <span class="font-semibold truncate leading-tight">
                {{ property.Label || property.Name }}
              </span>
              <span class="text-xs opacity-50 truncate leading-tight">
                <template v-if="property.Sold">
                  {{ property.Owner }} · {{ property.Interior }}
                </template>
                <template v-else>
                  {{ property.District || property.Group }}
                </template>
              </span>
            </span>

            <span
              :class="[
                'shrink-0 text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded',
                selected?.Name === property.Name
                  ? 'bg-black/10'
                  : statusOf(property).chip,
              ]"
            >
              {{ statusOf(property).label }}
            </span>
          </button>
        </TransitionGroup>
      </div>

      <p v-if="admin.limited" class="text-xs text-white/30 text-center shrink-0">
        Mostrando os primeiros resultados. Refine a busca.
      </p>
    </div>

    <section class="flex-1 flex flex-col gap-5 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="selected" class="space-y-1 min-w-0">
          <span
            :class="['text-xs uppercase tracking-widest font-bold', headline.tone]"
          >
            {{ headline.label }}
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ selected.Label || selected.Name }}
          </h2>
          <p class="text-white/40 text-sm truncate">
            {{ selected.Name }}
            <span v-if="selected.Owner">· {{ selected.Owner }}</span>
            <span v-if="selected.Passport">· #{{ selected.Passport }}</span>
            <span v-if="selected.District">· {{ selected.District }}</span>
            <span v-else-if="selected.Group">· {{ selected.Group }}</span>
          </p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!selected" key="empty" class="flex-1">
          <Empty text="Selecione uma propriedade na lista para gerenciar." />
        </div>

        <div
          v-else
          :key="selected.Name"
          class="flex-1 flex flex-col gap-5 overflow-hidden"
        >
          <!-- Cada métrica carrega o próprio estado na cor, em vez de todas
               cinzas com o mesmo peso visual. -->
          <div v-if="isSold" class="grid grid-cols-4 gap-3 shrink-0">
            <StatTile
              :icon="Banknote"
              label="Valor do interior"
              :value="money(interiorByName[selected.Interior]?.Price)"
            />
            <StatTile
              :icon="Calendar"
              label="Hipoteca"
              :tone="selected.TaxOverdue ? 'bad' : 'default'"
              :value="
                selected.TaxOverdue
                  ? 'Vencida'
                  : selected.TaxDaysLeft + ' dia(s)'
              "
            />
            <StatTile
              :icon="PlayersLine"
              label="Dentro agora"
              :tone="selected.Occupants > 0 ? 'good' : 'default'"
              :value="selected.Occupants"
            />
            <StatTile
              :icon="Box"
              label="Decoração"
              :value="(selected.FurnitureCount ?? 0) + ' móvel(is)'"
            />
          </div>

          <div v-else class="grid grid-cols-3 gap-3 shrink-0">
            <StatTile
              :icon="Banknote"
              label="Preço"
              :value="
                selected.PriceOverride
                  ? money(selected.PriceOverride)
                  : 'Do interior'
              "
            />
            <StatTile
              :icon="Warning"
              label="Arrombamento"
              :tone="selected.Robbable ? 'warn' : 'default'"
              :value="selected.Robbable ? 'Permitido' : 'Bloqueado'"
            />
            <StatTile
              :icon="MapPin"
              label="Disponibilidade"
              :tone="selected.Enabled === false ? 'bad' : 'good'"
              :value="selected.Enabled === false ? 'Fora do mundo' : 'No mundo'"
            />
          </div>

          <div
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide flex flex-col gap-4 -mr-2 pr-2"
          >
            <Card v-if="isSold" title="Interior" :icon="Door">
              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="interior in interiorOptions"
                  :key="interior.Name"
                  type="button"
                  :class="[
                    'py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors',
                    selected.Interior === interior.Name
                      ? theme.grayscale
                        ? 'text-white bg-white/10 ring-white/20'
                        : 'text-main bg-main/10 ring-main/20'
                      : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75',
                  ]"
                  @click="setInterior(interior.Name)"
                >
                  <span class="truncate">
                    {{ interior.Label || interior.Name }}
                  </span>
                </button>
              </div>
            </Card>

            <Card v-if="isSold" title="Acesso" :icon="Key">
              <div class="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  :class="[
                    'py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors',
                    selected.Locked
                      ? 'text-amber-400 bg-amber-400/10 ring-amber-400/20'
                      : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75',
                  ]"
                  @click="toggleLock"
                >
                  <component
                    :is="selected.Locked ? Lock : LockOpen"
                    class="size-4 min-w-4"
                  />
                  <span class="truncate">
                    {{ selected.Locked ? "Trancada" : "Destrancada" }}
                  </span>
                </button>

                <button
                  type="button"
                  class="py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                  @click="openDialog('credentials')"
                >
                  <Key class="size-4 min-w-4" />
                  <span class="truncate">Regenerar chaves</span>
                </button>

                <button
                  type="button"
                  class="py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                  @click="openDialog('transfer')"
                >
                  <PlayersLine class="size-4 min-w-4" />
                  <span class="truncate">Transferir dono</span>
                </button>
              </div>
            </Card>

            <Card v-if="isSold" title="Moradores" :icon="PlayersLine">
              <template #header>
                <button
                  type="button"
                  class="py-1.5 px-3 rounded-md flex items-center gap-1.5 text-xs font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                  @click="openDialog('resident')"
                >
                  <Plus class="size-3.5 min-w-3.5" />
                  <span>Adicionar</span>
                </button>
              </template>

              <div
                v-if="!selected.Residents?.length"
                class="flex items-center justify-center py-4 px-3 rounded-md border border-dashed border-white/10 text-white/30 text-xs"
              >
                <span>Ninguém além do proprietário tem acesso.</span>
              </div>

              <TransitionGroup v-else tag="div" name="list" class="space-y-2">
                <div
                  v-for="resident in selected.Residents"
                  :key="resident.Passport"
                  class="flex items-center gap-3 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
                >
                  <span
                    :class="[
                      'size-8 min-w-8 rounded-full flex items-center justify-center ring-1',
                      resident.IsOwner
                        ? theme.grayscale
                          ? 'bg-white/10 text-white ring-white/20'
                          : 'bg-main/10 text-main ring-main/20'
                        : 'bg-white/5 text-white/40 ring-white/10',
                    ]"
                  >
                    <component
                      :is="resident.IsOwner ? Key : PlayersLine"
                      class="size-4"
                    />
                  </span>

                  <span class="min-w-0 flex-1">
                    <p class="text-sm truncate leading-tight">
                      {{ resident.Name }}
                    </p>
                    <p
                      class="text-xs text-white/40 truncate leading-tight mt-0.5"
                    >
                      {{ roleLabel(resident.Role) }} · #{{ resident.Passport }}
                    </p>
                  </span>

                  <span
                    :class="[
                      'shrink-0 text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded',
                      resident.Online
                        ? 'bg-emerald-400/10 text-emerald-400'
                        : 'bg-white/5 text-white/30',
                    ]"
                  >
                    {{ resident.Online ? "Online" : "Offline" }}
                  </span>

                  <!-- O dono não é revogável: tirar o acesso dele deixaria a
                       propriedade sem ninguém que possa entrar. -->
                  <button
                    v-if="!resident.IsOwner"
                    type="button"
                    class="p-2 rounded-md text-white/40 bg-white/5 ring-1 ring-white/10 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                    @click="revokeResident(resident.Passport)"
                  >
                    <Trash class="size-3.5 min-w-3.5" />
                  </button>
                  <div v-else class="size-8 min-w-8" />
                </div>
              </TransitionGroup>
            </Card>

            <Card v-if="isSold" title="Detalhes" :icon="Building">
              <div class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Serial</span>
                  <span class="font-mono">{{ selected.Serial }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Garagem</span>
                  <span>{{ selected.HasGarage ? "Sim" : "Não" }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Avaliação</span>
                  <span class="flex items-center gap-1.5">
                    <Diamond class="size-3.5 text-white/40" />
                    {{ money(interiorByName[selected.Interior]?.Gemstone) }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Objetos saqueados</span>
                  <span :class="selected.RobbedObjects ? 'text-amber-400' : ''">
                    {{ selected.RobbedObjects || 0 }}
                  </span>
                </div>
              </div>
            </Card>

            <!-- Ponto livre não tem dono nem moradores; o que há para mostrar é
                 a configuração do próprio ponto. -->
            <Card v-else title="Sobre o ponto" :icon="MapPin">
              <div class="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Distrito</span>
                  <span>{{ selected.District || "—" }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Categoria</span>
                  <span>{{ selected.Group || "—" }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Interior fixo</span>
                  <span>{{ selected.Tier || "Qualquer da categoria" }}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                  <span class="text-white/40">Diamantes</span>
                  <span class="flex items-center gap-1.5">
                    <Diamond class="size-3.5 text-white/40" />
                    {{
                      selected.GemstoneOverride
                        ? money(selected.GemstoneOverride)
                        : "Do interior"
                    }}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <template v-if="isSold">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
                @click="openDialog('evict')"
              >
                <Trash class="size-4 min-w-4" />
                <span>Despejar</span>
              </button>

              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="openDialog('tax')"
              >
                <Calendar class="size-4 min-w-4" />
                <span>Ajustar hipoteca</span>
              </button>

              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="send('ResetRobbery', { Name: selected.Name })"
              >
                <RefreshCw class="size-4 min-w-4" />
                <span>Resetar roubo</span>
              </button>
            </template>

            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="openDialog('point')"
            >
              <Edit class="size-4 min-w-4" />
              <span>Editar ponto</span>
            </button>

            <button
              type="button"
              :class="[
                'ml-auto py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                theme.grayscale
                  ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                  : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
              ]"
              @click="goTo"
            >
              <MapPin class="size-4 min-w-4" />
              <span>Ir até o local</span>
            </button>
          </div>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="confirmEvict"
      title="Despejar propriedade"
      confirm-text="Despejar"
      :icon="Trash"
      @close="closeDialog('evict')"
      @confirm="evict"
    >
      <p class="text-sm text-white/60 text-center">
        <b>{{ selected?.Name }}</b> será removida de
        <b>{{ selected?.Owner || "sem dono" }}</b> sem nenhum reembolso. Móveis,
        baús e armários são apagados e os veículos guardados voltam para a
        garagem pública. Não há como desfazer.
      </p>
    </Dialog>

    <Dialog
      :show="confirmCredentials"
      title="Regenerar chaves"
      confirm-text="Regenerar"
      :icon="Key"
      @close="closeDialog('credentials')"
      @confirm="credentials"
    >
      <p class="text-sm text-white/60 text-center">
        Todas as chaves físicas de <b>{{ selected?.Name }}</b> deixam de funcionar
        imediatamente, inclusive as que estiverem com terceiros. Os moradores
        cadastrados <b>não</b> são afetados — o acesso deles não vem da chave.
      </p>
    </Dialog>

    <Dialog
      :show="showTransfer"
      title="Transferir propriedade"
      confirm-text="Transferir"
      :icon="PlayersLine"
      :loading="busy"
      @close="closeDialog('transfer')"
      @confirm="transfer"
    >
      <div class="space-y-4">
        <Input
          v-model="transferPassport"
          label="Passaporte do novo dono"
          number
          placeholder="Ex.: 3311"
        />

        <p
          v-if="transferName"
          class="text-sm text-center text-emerald-400 font-semibold"
        >
          {{ transferName }}
        </p>
        <p
          v-else-if="transferName === false"
          class="text-sm text-center text-red-500 font-semibold"
        >
          Passaporte não encontrado.
        </p>

        <p class="text-sm text-white/60 text-center">
          O serial é regenerado junto, então as chaves do dono anterior param de
          funcionar. Os moradores atuais são removidos.
        </p>
      </div>
    </Dialog>

    <Dialog
      :show="showTax"
      title="Ajustar hipoteca"
      confirm-text="Aplicar"
      :icon="Calendar"
      :loading="busy"
      @close="closeDialog('tax')"
      @confirm="applyTax"
    >
      <div class="space-y-4">
        <Input
          v-model="taxDays"
          label="Dias a partir de agora"
          number
          :number-min="0"
          :number-max="3650"
        />
        <p class="text-sm text-white/60 text-center">
          O vencimento passa a contar a partir de agora, não do vencimento
          anterior. Com a hipoteca vencida há mais de 15 dias, a propriedade é
          removida automaticamente no próximo restart.
        </p>
      </div>
    </Dialog>

    <Dialog
      :show="showResident"
      title="Adicionar morador"
      confirm-text="Conceder"
      :icon="PlayersLine"
      :loading="busy"
      :confirm-disabled="!Number(residentPassport)"
      @close="closeDialog('resident')"
      @confirm="grantResident"
    >
      <div class="space-y-4">
        <Input v-model="residentPassport" label="Passaporte" number />

        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="role in admin.roles"
            :key="role"
            type="button"
            :class="[
              'py-3 px-4 rounded-md text-sm font-bold ring-1 transition-colors',
              residentRole === role
                ? theme.grayscale
                  ? 'text-white bg-white/10 ring-white/20'
                  : 'text-main bg-main/10 ring-main/20'
                : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            @click="residentRole = role"
          >
            {{ roleLabel(role) }}
          </button>
        </div>

        <p class="text-sm text-white/60 text-center">
          O papel define as permissões iniciais. Morador decora e usa tudo;
          inquilino usa mas não decora; visitante apenas entra.
        </p>
      </div>
    </Dialog>

    <Dialog
      :show="showPoint"
      title="Editar ponto"
      confirm-text="Salvar"
      :icon="Edit"
      :loading="busy"
      @close="closeDialog('point')"
      @confirm="savePoint"
    >
      <div class="space-y-4">
        <Input v-model="pointForm.Label" label="Rótulo" />

        <div class="grid grid-cols-2 gap-3">
          <Input
            v-model="pointForm.PriceOverride"
            label="Preço próprio (0 = do interior)"
            number
          />
          <Input
            v-model="pointForm.GemstoneOverride"
            label="Diamantes (0 = do interior)"
            number
          />
        </div>

        <div class="grid grid-cols-2 gap-2">
          <button
            type="button"
            :class="[
              'py-3 px-4 rounded-md text-sm font-bold ring-1 transition-colors',
              pointForm.Robbable
                ? 'text-amber-400 bg-amber-400/10 ring-amber-400/20'
                : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            @click="pointForm.Robbable = !pointForm.Robbable"
          >
            {{ pointForm.Robbable ? "Roubo permitido" : "Roubo bloqueado" }}
          </button>

          <button
            type="button"
            :class="[
              'py-3 px-4 rounded-md text-sm font-bold ring-1 transition-colors',
              pointForm.Enabled
                ? 'text-emerald-400 bg-emerald-400/10 ring-emerald-400/20'
                : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            @click="pointForm.Enabled = !pointForm.Enabled"
          >
            {{ pointForm.Enabled ? "No mundo" : "Fora do mundo" }}
          </button>
        </div>

        <p class="text-sm text-white/60 text-center">
          Desabilitar tira a porta do mundo sem apagar nada. Quem já comprou
          continua dono e continua entrando.
        </p>
      </div>
    </Dialog>
  </div>
</template>
