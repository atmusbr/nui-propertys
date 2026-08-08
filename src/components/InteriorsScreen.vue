<script setup>
/**
 * Tela "Interiores": catálogo de tipos de imóvel em `propertys_interiors`.
 *
 * O que mudou em relação ao painel antigo: `Favela`/`Warehouse` viraram uma
 * `Category` só, existe `Type` (Shell ou MLO com IPL próprio), e a coordenada
 * que importa é a ENTRADA (`Spawn`, com heading) — antes só havia a saída, e ela
 * fazia os dois papéis.
 *
 * As coordenadas não se digitam à mão: `/interiores` leva o admin para dentro do
 * shell e grava a posição dele. Aqui os campos são leitura do que foi capturado,
 * editáveis para ajuste fino.
 */
import { ref, computed, watch } from "vue";
import { admin, setInteriors, pushDialog, popDialog } from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import PanelHeader from "@components/PanelHeader.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Container from "@components/Container.vue";
import Input from "@components/Input.vue";
import Checkbox from "@components/Checkbox.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import Card from "@components/Card.vue";
import StatTile from "@components/StatTile.vue";
import Door from "@icons/Door.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Warning from "@icons/Warning.vue";
import Building from "@icons/Building.vue";

const busy = ref(false);
const form = ref(null);
const confirmDelete = ref(false);

const currency = new Intl.NumberFormat("pt-BR");

const TYPES = ["Shell", "MLO"];

const CATEGORY_LABELS = {
  House: "Residência",
  Favela: "Favela",
  Warehouse: "Galpão",
  Hotel: "Hotel",
};

function categoryLabel(category) {
  return CATEGORY_LABELS[category] ?? category;
}

// Interior sem entrada é o que trava uma categoria inteira: nenhum ponto dela
// aparece à venda enquanto isso não for capturado.
const invalidCount = computed(
  () => admin.interiors.filter((entry) => entry.InvalidSpawn).length,
);

const disabledCount = computed(
  () => admin.interiors.filter((entry) => !entry.Enabled).length,
);

function blank(coords) {
  return { x: coords?.x ?? 0, y: coords?.y ?? 0, z: coords?.z ?? 0 };
}

watch(
  () => admin.selectedInterior,
  (name) => {
    if (!name) return;

    const interior = admin.interiors.find((item) => item.Name === name);
    if (!interior) return;

    // Cópia profunda: o form é rascunho até o Salvar, não pode mutar o store.
    form.value = {
      Name: interior.Name,
      Label: interior.Label,
      Type: interior.Type || "Shell",
      Category: interior.Category || "House",
      Ipl: interior.Ipl || "",
      Price: interior.Price,
      Gemstone: interior.Gemstone,
      NoRobbery: interior.NoRobbery,
      FurnitureLimit: interior.FurnitureLimit ?? 30,
      Enabled: interior.Enabled,
      Spawn: { ...blank(interior.Spawn), h: interior.Spawn?.h ?? 0 },
      Exit: blank(interior.Exit),
      FloorZ: interior.FloorZ ?? 0,
      InUse: interior.InUse ?? 0,
      InvalidSpawn: interior.InvalidSpawn,
      IsNew: false,
    };
  },
);

function newInterior() {
  admin.selectedInterior = null;
  form.value = {
    Name: "",
    Label: "",
    Type: "Shell",
    Category: "House",
    Ipl: "propertys_shells",
    Price: 0,
    Gemstone: 0,
    NoRobbery: false,
    FurnitureLimit: 30,
    Enabled: true,
    Spawn: { x: 0, y: 0, z: 0, h: 0 },
    Exit: { x: 0, y: 0, z: 0 },
    FloorZ: 0,
    InUse: 0,
    InvalidSpawn: true,
    IsNew: true,
  };
}

function cancel() {
  admin.selectedInterior = null;
  form.value = null;
}

function openDelete() {
  confirmDelete.value = true;
  pushDialog();
}

function closeDelete() {
  confirmDelete.value = false;
  popDialog();
}

async function save() {
  if (busy.value || !form.value) return;

  busy.value = true;
  try {
    const response = await fetchNui("SaveInterior", {
      Name: form.value.Name,
      Label: form.value.Label || form.value.Name,
      Type: form.value.Type,
      Category: form.value.Category,
      Ipl: form.value.Ipl || null,
      Price: Number(form.value.Price),
      Gemstone: Number(form.value.Gemstone),
      NoRobbery: form.value.NoRobbery,
      FurnitureLimit: Number(form.value.FurnitureLimit),
      Enabled: form.value.Enabled,
      Spawn: {
        x: Number(form.value.Spawn.x),
        y: Number(form.value.Spawn.y),
        z: Number(form.value.Spawn.z),
        h: Number(form.value.Spawn.h),
      },
      Exit: {
        x: Number(form.value.Exit.x),
        y: Number(form.value.Exit.y),
        z: Number(form.value.Exit.z),
      },
      FloorZ: Number(form.value.FloorZ),
    });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Propriedades",
      text: response?.Message || "Não foi possível salvar o interior.",
    });

    if (response?.Success) {
      setInteriors(response.Interiors);
      if (response.Stats) admin.stats = response.Stats;
      admin.selectedInterior = form.value.Name;
    }
  } finally {
    busy.value = false;
  }
}

async function remove() {
  closeDelete();
  if (busy.value || !form.value?.Name) return;

  busy.value = true;
  try {
    const response = await fetchNui("DeleteInterior", { Name: form.value.Name });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Propriedades",
      text: response?.Message || "Não foi possível excluir o interior.",
    });

    if (response?.Success) {
      setInteriors(response.Interiors);
      form.value = null;
    }
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-5">
      <PanelHeader :icon="Door" />

      <div
        class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide -mr-2 pr-2"
      >
        <Empty
          v-if="!admin.interiors.length"
          text="Nenhum interior cadastrado."
        />

        <TransitionGroup v-else tag="div" name="list" class="space-y-2">
          <button
            v-for="interior in admin.interiors"
            :key="interior.Name"
            type="button"
            :class="[
              'w-full flex items-center gap-3 py-3.5 px-4 rounded-md text-left ring-1 transition',
              admin.selectedInterior === interior.Name
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main text-mainText ring-main'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
              !interior.Enabled && admin.selectedInterior !== interior.Name
                ? 'opacity-60'
                : '',
            ]"
            :disabled="admin.selectedInterior === interior.Name"
            @click="admin.selectedInterior = interior.Name"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-1">
              <span class="font-semibold truncate leading-tight">
                {{ interior.Label || interior.Name }}
              </span>
              <span class="text-xs opacity-50 truncate leading-tight">
                {{ currency.format(interior.Price) }} ·
                {{ categoryLabel(interior.Category) }}
                <span v-if="interior.InUse"> · {{ interior.InUse }} em uso</span>
              </span>
            </span>

            <Warning
              v-if="interior.InvalidSpawn"
              v-tooltip="
                'Sem entrada capturada — use /interiores para gravar a coordenada'
              "
              class="size-4 min-w-4 text-red-500"
            />
            <span
              v-else-if="!interior.Enabled"
              class="shrink-0 text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded bg-white/5 text-white/30"
            >
              Off
            </span>
          </button>
        </TransitionGroup>
      </div>

      <button
        type="button"
        :class="[
          'w-full rounded-md flex items-center justify-center gap-2 transition-colors text-sm font-bold p-3',
          theme.grayscale
            ? 'bg-white text-from hover:bg-neutral-300'
            : 'bg-main text-mainText hover:bg-mainHover',
        ]"
        @click="newInterior"
      >
        <Plus class="size-4 min-w-4" />
        <span>Adicionar</span>
      </button>
    </div>

    <section class="flex-1 flex flex-col gap-5 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="form" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              form.InvalidSpawn
                ? 'text-red-500'
                : theme.grayscale
                  ? 'text-white/40'
                  : 'text-main',
            ]"
          >
            {{
              form.IsNew
                ? "NOVO INTERIOR"
                : form.InvalidSpawn
                  ? "SEM ENTRADA"
                  : "INTERIOR"
            }}
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ form.Label || form.Name || "Criar interior" }}
          </h2>
          <p class="text-white/40 text-sm">
            Capture as coordenadas em jogo com
            <b class="text-white/60">/interiores</b> — aqui elas ficam só para
            ajuste fino.
          </p>
        </div>
        <div v-else class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            CATÁLOGO
          </span>
          <h2 class="text-2xl font-semibold">Interiores</h2>
          <p class="text-white/40 text-sm">
            {{ admin.interiors.length }} cadastrado(s),
            {{ disabledCount }} desabilitado(s).
          </p>
        </div>

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!form" key="empty" class="flex-1 flex flex-col gap-4">
          <div
            v-if="invalidCount"
            class="flex items-center gap-3 py-3 px-5 rounded-md ring-1 ring-red-500/20 bg-red-500/10 shrink-0"
          >
            <Warning class="size-4 min-w-4 text-red-500" />
            <span class="text-sm text-red-500">
              {{ invalidCount }} interior(es) sem entrada capturada. Enquanto
              isso durar, os pontos da categoria deles não aparecem à venda — use
              <b>/interiores</b> em jogo para gravar.
            </span>
          </div>

          <div class="flex-1">
            <Empty text="Selecione um interior para editar ou crie um novo." />
          </div>
        </div>

        <div
          v-else
          :key="form.Name || 'novo'"
          class="flex-1 flex flex-col gap-5 overflow-hidden"
        >
          <div
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide flex flex-col gap-4 -mr-2 pr-2"
          >
            <Card title="Identificação" :icon="Door">
              <div class="grid grid-cols-2 gap-2">
                <Input
                  v-model="form.Name"
                  label="Nome interno"
                  :disabled="!form.IsNew"
                />
                <Input v-model="form.Label" label="Nome exibido" />
              </div>
              <div class="grid grid-cols-2 gap-2">
                <Input v-model="form.Price" label="Preço (R$)" number />
                <Input
                  v-model="form.Gemstone"
                  label="Avaliação (diamantes)"
                  number
                />
              </div>
            </Card>

            <Card title="Classificação" :icon="Building">
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="type in TYPES"
                  :key="type"
                  type="button"
                  :class="[
                    'py-3 px-4 rounded-md text-sm font-bold ring-1 transition-colors',
                    form.Type === type
                      ? theme.grayscale
                        ? 'text-white bg-white/10 ring-white/20'
                        : 'text-main bg-main/10 ring-main/20'
                      : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10',
                  ]"
                  @click="form.Type = type"
                >
                  {{ type === "Shell" ? "Shell (casco)" : "MLO (interior)" }}
                </button>
              </div>

              <div class="grid grid-cols-4 gap-2">
                <button
                  v-for="group in admin.groups"
                  :key="group"
                  type="button"
                  :class="[
                    'py-3 px-4 rounded-md text-sm font-bold ring-1 transition-colors',
                    form.Category === group
                      ? theme.grayscale
                        ? 'text-white bg-white/10 ring-white/20'
                        : 'text-main bg-main/10 ring-main/20'
                      : 'text-white/50 bg-white/5 ring-white/10 hover:bg-white/10',
                  ]"
                  @click="form.Category = group"
                >
                  {{ categoryLabel(group) }}
                </button>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <Input
                  v-model="form.Ipl"
                  label="IPL"
                  placeholder="propertys_shells"
                />
                <Input
                  v-model="form.FurnitureLimit"
                  label="Limite de móveis"
                  number
                />
              </div>

              <div class="flex items-center gap-8 pt-1">
                <Checkbox v-model="form.NoRobbery" label="Bloquear roubo" />
                <Checkbox v-model="form.Enabled" label="Habilitado" />
              </div>
            </Card>

            <Card title="Coordenadas" :icon="MapPin">
              <template #header>
                <span
                  v-if="form.InvalidSpawn"
                  class="text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded bg-red-500/10 text-red-500"
                >
                  Sem entrada
                </span>
              </template>

              <p class="text-xs text-white/30 -mt-1">
                Entrada — onde o jogador nasce ao entrar.
              </p>
              <div class="grid grid-cols-4 gap-2">
                <Input v-model="form.Spawn.x" label="X" number />
                <Input v-model="form.Spawn.y" label="Y" number />
                <Input v-model="form.Spawn.z" label="Z" number />
                <Input v-model="form.Spawn.h" label="Direção" number />
              </div>

              <p class="text-xs text-white/30 mt-2">
                Saída — onde aparece o aviso para sair, e o piso de segurança.
              </p>
              <div class="grid grid-cols-4 gap-2">
                <Input v-model="form.Exit.x" label="X" number />
                <Input v-model="form.Exit.y" label="Y" number />
                <Input v-model="form.Exit.z" label="Z" number />
                <Input v-model="form.FloorZ" label="Piso mínimo" number />
              </div>
              <p class="text-xs text-white/30">
                Abaixo do piso mínimo o jogador é considerado caído pelo chão e
                devolvido para a rua.
              </p>
            </Card>

            <div
              v-if="form.InUse"
              class="flex items-center gap-3 py-3.5 px-5 rounded-md ring-1 ring-amber-400/20 bg-amber-400/10"
            >
              <Building class="size-4 min-w-4 text-amber-400" />
              <span class="text-sm text-amber-400">
                {{ form.InUse }} propriedade(s) usam este interior. Mudar as
                coordenadas afeta todas elas.
              </span>
            </div>
          </div>

          <div class="flex items-center justify-between gap-2 shrink-0">
            <button
              v-if="!form.IsNew"
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
              @click="openDelete"
            >
              <Trash class="size-4 min-w-4" />
              <span>Excluir</span>
            </button>
            <div v-else />

            <div class="flex items-center gap-2">
              <button
                type="button"
                class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
                @click="cancel"
              >
                Cancelar
              </button>
              <button
                type="button"
                :class="[
                  'py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold transition',
                  theme.grayscale
                    ? 'bg-white text-from hover:bg-neutral-300'
                    : 'bg-main text-mainText hover:bg-mainHover',
                ]"
                @click="save"
              >
                {{ busy ? "Salvando" : "Salvar" }}
              </button>
            </div>
          </div>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="confirmDelete"
      title="Excluir interior"
      confirm-text="Excluir"
      :icon="Trash"
      :loading="busy"
      @close="closeDelete"
      @confirm="remove"
    >
      <p class="text-sm text-white/60 text-center">
        <b>{{ form?.Label || form?.Name }}</b> deixa de aparecer no menu de
        compra. Interiores em uso por alguma propriedade não podem ser excluídos.
      </p>
    </Dialog>
  </div>
</template>
