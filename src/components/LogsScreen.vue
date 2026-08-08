<script setup>
/**
 * Tela "Registros": auditoria de tudo que acontece com as propriedades
 * (`propertys_logs`).
 *
 * Diferente das outras telas, a lista NÃO vive no payload de abertura: a tabela
 * cresce indefinidamente, então é paginada no servidor (100 por vez) e carregada
 * sob demanda. Filtrar reinicia a paginação.
 */
import { ref, computed, onMounted } from "vue";
import { admin, setLogs } from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import PanelHeader from "@components/PanelHeader.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Empty from "@components/Empty.vue";
import Input from "@components/Input.vue";
import Dropdown from "@components/Dropdown.vue";
import Container from "@components/Container.vue";
import Calendar from "@icons/Calendar.vue";
import ChevronDown from "@icons/ChevronDown.vue";
import Search from "@icons/Search.vue";
import Spinner from "@icons/Spinner.vue";

// Rótulos em português para as ações gravadas pelo servidor. Uma ação nova cai
// no fallback com o nome cru — visível, não escondida.
const ACTIONS = {
  Buy: "Compra",
  Sell: "Venda",
  Enter: "Entrada",
  Exit: "Saída",
  Lock: "Trancou",
  Unlock: "Destrancou",
  Key: "Chave emitida",
  Credentials: "Chaves regeneradas",
  Garage: "Garagem",
  GarageRemove: "Garagem removida",
  MortgagePay: "Hipoteca paga",
  MortgageForeclose: "Hipoteca executada",
  ResidentGrant: "Morador adicionado",
  ResidentRevoke: "Morador removido",
  FurniturePlace: "Móvel posicionado",
  FurnitureStore: "Móvel recolhido",
  FurnitureMove: "Móvel movido",
  Breach: "Arrombamento",
  Loot: "Saque",
  InteriorSpawn: "Entrada capturada",
  InteriorExit: "Saída capturada",
  InteriorToggle: "Interior alternado",
  AdminTransfer: "Admin: transferiu",
  AdminEvict: "Admin: despejou",
  AdminCredentials: "Admin: regenerou chaves",
  AdminTax: "Admin: ajustou hipoteca",
  AdminInterior: "Admin: trocou interior",
  AdminLock: "Admin: fechadura",
  AdminKick: "Admin: expulsou",
  AdminGrant: "Admin: adicionou morador",
  AdminRevoke: "Admin: removeu morador",
  AdminPoint: "Admin: editou ponto",
  AdminResetRobbery: "Admin: liberou saque",
};

const FILTER_OPTIONS = [
  { value: "", label: "Todas as ações" },
  ...Object.entries(ACTIONS).map(([value, label]) => ({ value, label })),
];

function actionLabel(action) {
  return ACTIONS[action] ?? action;
}

/** Ações destrutivas ou administrativas merecem destaque na varredura visual. */
function actionTone(action) {
  if (String(action).startsWith("Admin"))
    return "bg-amber-400/10 text-amber-400";
  if (["Breach", "Loot", "MortgageForeclose", "Sell"].includes(action))
    return "bg-red-500/10 text-red-400";
  if (["Buy", "ResidentGrant", "LeaseStart"].includes(action))
    return "bg-emerald-400/10 text-emerald-400";
  return "bg-white/5 text-white/60";
}

function stamp(timestamp) {
  if (!timestamp) return "—";
  return new Date(timestamp * 1000).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** `Detail` é JSON livre: mostra o que houver sem quebrar se vier vazio. */
function detailOf(row) {
  if (!row.Detail) return "";

  try {
    const parsed =
      typeof row.Detail === "string" ? JSON.parse(row.Detail) : row.Detail;

    if (typeof parsed === "string") return parsed;
    if (!parsed || typeof parsed !== "object") return String(row.Detail);

    return Object.entries(parsed)
      .map(([key, value]) => `${key}: ${value}`)
      .join(" · ");
  } catch {
    return String(row.Detail);
  }
}

const currentActionLabel = computed(
  () =>
    FILTER_OPTIONS.find((item) => item.value === admin.logsFilter.Action)
      ?.label ?? "Todas as ações",
);

const hasFilter = computed(
  () =>
    !!admin.logsFilter.Action ||
    !!admin.logsFilter.Passport ||
    !!admin.logsFilter.Name,
);

async function load(append = false) {
  if (admin.logsLoading) return;

  admin.logsLoading = true;
  admin.logsOffset = append ? admin.logsOffset + 100 : 0;

  try {
    const response = await fetchNui("Logs", {
      Action: admin.logsFilter.Action || null,
      Passport: admin.logsFilter.Passport || null,
      Name: admin.logsFilter.Name || null,
      Limit: 100,
      Offset: admin.logsOffset,
    });

    setLogs(response?.Logs, append);
  } finally {
    admin.logsLoading = false;
  }
}

function clear() {
  admin.logsFilter = { Action: "", Passport: "", Name: "" };
  load();
}

// A tela é montada sob demanda (v-if nas abas), então isto roda a cada visita —
// que é o comportamento desejado: registros são dados vivos.
onMounted(() => load());
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-5">
      <PanelHeader :icon="Calendar" />

      <div class="space-y-3">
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
                Ação
              </label>
              <div class="flex items-center gap-2">
                <p class="flex-1 truncate">{{ currentActionLabel }}</p>
                <ChevronDown class="text-white/40 size-4 min-w-4" />
              </div>
            </Container>
          </template>
          <template #content="{ close }">
            <div
              class="bg-from ring-1 p-2 ring-white/5 rounded-lg mt-1 space-y-1 max-h-72 overflow-y-auto scrollbar-hide"
            >
              <button
                v-for="item in FILTER_OPTIONS"
                :key="item.value"
                type="button"
                class="w-full text-left rounded px-3 py-2 text-sm transition-colors hover:bg-white/10"
                @click="
                  admin.logsFilter.Action = item.value;
                  close();
                  load();
                "
              >
                {{ item.label }}
              </button>
            </div>
          </template>
        </Dropdown>

        <Input
          v-model="admin.logsFilter.Name"
          label="Propriedade"
          placeholder="Propertys0031"
          @keyup.enter="load()"
        />
        <Input
          v-model="admin.logsFilter.Passport"
          label="Passaporte"
          placeholder="1234"
          number
          @keyup.enter="load()"
        />
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          :class="[
            'flex-1 py-3 px-4 rounded-md flex items-center justify-center gap-2 text-sm font-bold transition',
            theme.grayscale
              ? 'bg-white text-from hover:bg-neutral-300'
              : 'bg-main text-mainText hover:bg-mainHover',
          ]"
          @click="load()"
        >
          <Search class="size-4 min-w-4" />
          <span>Buscar</span>
        </button>

        <button
          v-if="hasFilter"
          type="button"
          class="py-3 px-4 rounded-md text-sm font-bold text-white/50 bg-white/5 ring-1 ring-white/10 hover:bg-white/10 hover:text-white/75 transition-colors"
          @click="clear"
        >
          Limpar
        </button>
      </div>

      <div
        class="mt-auto flex items-start gap-2 py-3 px-4 rounded-md border border-dashed border-white/10 text-white/30 text-xs"
      >
        <span>
          Os registros são apagados automaticamente depois do prazo de retenção
          configurado.
        </span>
      </div>
    </div>

    <section class="flex-1 flex flex-col gap-5 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            AUDITORIA
          </span>
          <h2 class="text-2xl font-semibold truncate">Registros</h2>
          <p class="text-white/40 text-sm">
            {{ admin.logs.length }} evento(s) carregado(s), do mais recente para
            o mais antigo.
          </p>
        </div>

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div
          v-if="admin.logsLoading && !admin.logs.length"
          key="loading"
          class="flex-1 flex items-center justify-center"
        >
          <Spinner class="size-8 text-white/30" />
        </div>

        <div v-else-if="!admin.logs.length" key="empty" class="flex-1">
          <Empty text="Nenhum registro encontrado." />
        </div>

        <div
          v-else
          key="list"
          class="flex-1 flex flex-col gap-2 overflow-hidden"
        >
          <TransitionGroup
            tag="div"
            name="list"
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide space-y-2 -mr-2 pr-2"
          >
            <div
              v-for="row in admin.logs"
              :key="row.id"
              class="flex items-center gap-4 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <span
                class="w-28 min-w-28 text-xs text-white/40 font-mono shrink-0"
              >
                {{ stamp(row.Timestamp) }}
              </span>

              <span
                :class="[
                  'w-44 min-w-44 shrink-0 text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded text-center truncate',
                  actionTone(row.Action),
                ]"
              >
                {{ actionLabel(row.Action) }}
              </span>

              <span class="w-40 min-w-40 text-xs text-white/50 truncate shrink-0">
                {{ row.PropertyName || "—" }}
              </span>

              <span class="min-w-0 flex-1 text-xs text-white/40 truncate">
                <span v-if="row.PassportName">{{ row.PassportName }}</span>
                <span v-if="row.TargetName"> → {{ row.TargetName }}</span>
                <span v-if="row.Amount"> · R$ {{ row.Amount }}</span>
                <span v-if="detailOf(row)"> · {{ detailOf(row) }}</span>
              </span>
            </div>
          </TransitionGroup>

          <button
            v-if="!admin.logsEnded"
            type="button"
            class="shrink-0 py-3 px-4 rounded-md text-sm font-bold text-white/50 bg-white/5 ring-1 ring-white/10 hover:bg-white/10 hover:text-white/75 transition-colors"
            @click="load(true)"
          >
            {{ admin.logsLoading ? "Carregando" : "Carregar mais" }}
          </button>
        </div>
      </Transition>
    </section>
  </div>
</template>
