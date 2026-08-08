<script setup>
/**
 * Tela "Loot": tabelas de saque do roubo, migradas de shared/robbery.lua para
 * `propertys_loot`. Cada container é um modelo de cofre; "Other" é o loot dos
 * móveis comuns.
 *
 * Salvar reescreve a tabela do container inteiro num único callback — mesmo
 * espírito do painel de crafting com as receitas de um modo: menos superfície de
 * API, sem estado parcial.
 */
import { ref, computed, watch } from "vue";
import { admin, containerByName, setLoot } from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import PanelHeader from "@components/PanelHeader.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Input from "@components/Input.vue";
import Empty from "@components/Empty.vue";
import ActionButton from "@components/ActionButton.vue";
import Card from "@components/Card.vue";
import StatTile from "@components/StatTile.vue";
import Box from "@icons/Box.vue";
import Plus from "@icons/Plus.vue";
import Trash from "@icons/Trash.vue";
import Coins from "@icons/Coins.vue";

const busy = ref(false);
const entries = ref([]);

const current = computed(() => containerByName.value[admin.selectedContainer]);

// A chance não é 0-100: é um peso repassado cru ao MountContainer. Mostrar a
// probabilidade relativa evita a leitura errada de "45 = 45%".
const totalChance = computed(() =>
  entries.value.reduce((sum, entry) => sum + (Number(entry.Chance) || 0), 0),
);

function percent(chance) {
  if (!totalChance.value) return "0%";
  return ((Number(chance) / totalChance.value) * 100).toFixed(1) + "%";
}

function load() {
  entries.value = (current.value?.Entries ?? []).map((entry) => ({ ...entry }));
}

watch(() => admin.selectedContainer, load, { immediate: true });
watch(() => admin.loot, load);

function addEntry() {
  entries.value.push({ Item: "", Chance: 10, Min: 1, Max: 1 });
}

function removeEntry(index) {
  entries.value.splice(index, 1);
}

async function save() {
  if (busy.value || !admin.selectedContainer) return;

  busy.value = true;
  try {
    const response = await fetchNui("SaveLoot", {
      Container: admin.selectedContainer,
      Entries: entries.value.map((entry) => ({
        Item: entry.Item,
        Chance: Number(entry.Chance),
        Min: Number(entry.Min),
        Max: Number(entry.Max),
      })),
    });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Propriedades",
      text: response?.Message || "Não foi possível salvar o loot.",
    });

    if (response?.Success) setLoot(response.Loot);
  } finally {
    busy.value = false;
  }
}

function containerLabel(container) {
  return container === "Other" ? "Móveis comuns" : container;
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-5">
      <PanelHeader :icon="Box" />

      <div
        class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide -mr-2 pr-2"
      >
        <Empty v-if="!admin.loot.length" text="Nenhuma tabela de loot." />

        <TransitionGroup v-else tag="div" name="list" class="space-y-2">
          <button
            v-for="entry in admin.loot"
            :key="entry.Container"
            type="button"
            :class="[
              'w-full flex items-center gap-3 py-3.5 px-4 rounded-md text-left ring-1 transition',
              admin.selectedContainer === entry.Container
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main text-mainText ring-main'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="admin.selectedContainer === entry.Container"
            @click="admin.selectedContainer = entry.Container"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-1">
              <span class="font-semibold truncate leading-tight">
                {{ containerLabel(entry.Container) }}
              </span>
              <span class="text-xs opacity-50 truncate leading-tight">
                {{ entry.Count }} item(ns)
              </span>
            </span>
          </button>
        </TransitionGroup>
      </div>
    </div>

    <section class="flex-1 flex flex-col gap-5 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="current" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            TABELA DE LOOT
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ containerLabel(current.Container) }}
          </h2>
          <p class="text-white/40 text-sm">
            A chance é um peso relativo, não uma porcentagem — a coluna à direita
            mostra a probabilidade resultante.
          </p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!current" key="empty" class="flex-1">
          <Empty text="Selecione uma tabela de loot." />
        </div>

        <div
          v-else
          :key="current.Container"
          class="flex-1 flex flex-col gap-5 overflow-hidden"
        >
          <div class="grid grid-cols-2 gap-3 shrink-0">
            <StatTile
              :icon="Box"
              label="Itens na tabela"
              :tone="entries.length ? 'default' : 'warn'"
              :value="entries.length + ' item(ns)'"
            />
            <StatTile
              :icon="Coins"
              label="Soma dos pesos"
              :value="totalChance"
            />
          </div>

          <div
            v-if="!entries.length"
            class="flex items-center justify-center py-4 px-3 rounded-md border border-dashed border-white/10 text-white/30 text-xs text-center"
          >
            <span>Nenhum item nesta tabela — o roubo não devolveria nada.</span>
          </div>

          <TransitionGroup
            v-else
            tag="div"
            name="list"
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2 -mr-2 pr-2"
          >
            <div
              v-for="(entry, index) in entries"
              :key="index"
              class="flex items-end gap-2 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <div class="flex-1 min-w-0">
                <Input v-model="entry.Item" label="Item" compact />
              </div>
              <div class="w-24 min-w-24">
                <Input v-model="entry.Chance" label="Peso" number compact />
              </div>
              <div class="w-20 min-w-20">
                <Input v-model="entry.Min" label="Mín" number compact />
              </div>
              <div class="w-20 min-w-20">
                <Input v-model="entry.Max" label="Máx" number compact />
              </div>
              <span
                class="w-16 min-w-16 text-center text-xs text-white/40 font-mono pb-3"
              >
                {{ percent(entry.Chance) }}
              </span>
              <div class="pb-2">
                <ActionButton
                  type="destroy"
                  :icon="Trash"
                  tooltip="Remover item"
                  @click="removeEntry(index)"
                />
              </div>
            </div>
          </TransitionGroup>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="addEntry"
            >
              <Plus class="size-4 min-w-4" />
              <span>Adicionar item</span>
            </button>

            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="load"
            >
              Descartar alterações
            </button>

            <button
              type="button"
              :class="[
                'ml-auto py-3 px-8 rounded-md flex items-center gap-2 text-sm font-bold transition',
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
      </Transition>
    </section>
  </div>
</template>
