<script setup>
/**
 * Tela "Mercado": anúncios de venda entre jogadores (`propertys_listings`) e
 * contratos de aluguel (`propertys_leases`).
 *
 * O motor que cria e movimenta esses registros é a Fase 6 — enquanto as flags
 * `Config.MarketEnabled` / `Config.LeasesEnabled` estiverem desligadas as listas
 * vêm vazias, e a tela diz isso em vez de fingir que não há nada acontecendo.
 * Aqui só se lê e se encerra: criar é papel do jogador, não do painel.
 */
import { ref, computed } from "vue";
import { admin, setMarket, pushDialog, popDialog } from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import { formatNumber } from "@utils/formatNumber";
import PanelHeader from "@components/PanelHeader.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Empty from "@components/Empty.vue";
import StatTile from "@components/StatTile.vue";
import Dialog from "@components/Dialog.vue";
import Banknote from "@icons/Banknote.vue";
import Coins from "@icons/Coins.vue";
import Calendar from "@icons/Calendar.vue";
import Warning from "@icons/Warning.vue";
import Trash from "@icons/Trash.vue";

const busy = ref(false);
const confirming = ref(null);

const TABS = [
  { key: "listings", label: "Anúncios", icon: Banknote },
  { key: "leases", label: "Contratos", icon: Calendar },
];

const rows = computed(() =>
  admin.marketTab === "leases" ? admin.market.Leases : admin.market.Listings,
);

const isLeases = computed(() => admin.marketTab === "leases");

const openCount = computed(
  () => admin.market.Listings.filter((row) => row.Status === "Open").length,
);

const overdueCount = computed(
  () => admin.market.Leases.filter((row) => row.Status === "Overdue").length,
);

/** Só faz sentido encerrar o que ainda está de pé. */
function canClose(row) {
  return isLeases.value ? row.Status !== "Ended" : row.Status === "Open";
}

const STATUS = {
  Open: { label: "Aberto", chip: "bg-emerald-400/10 text-emerald-400" },
  Sold: { label: "Vendido", chip: "bg-white/5 text-white/40" },
  Cancelled: { label: "Cancelado", chip: "bg-white/5 text-white/40" },
  Active: { label: "Ativo", chip: "bg-emerald-400/10 text-emerald-400" },
  Overdue: { label: "Inadimplente", chip: "bg-amber-400/10 text-amber-400" },
  Ended: { label: "Encerrado", chip: "bg-white/5 text-white/40" },
};

function statusOf(status) {
  return STATUS[status] ?? { label: status ?? "?", chip: "bg-white/5 text-white/40" };
}

function date(timestamp) {
  if (!timestamp) return "—";
  return new Date(timestamp * 1000).toLocaleDateString("pt-BR");
}

function ask(row) {
  confirming.value = row;
  pushDialog();
}

function dismiss() {
  if (!confirming.value) return;
  confirming.value = null;
  popDialog();
}

async function confirm() {
  if (busy.value || !confirming.value) return;

  const row = confirming.value;
  busy.value = true;

  try {
    const response = await fetchNui("Market", {
      Id: row.Id,
      Kind: isLeases.value ? "Lease" : "Listing",
    });

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Propriedades",
      text: response?.Message || "Não foi possível encerrar.",
    });

    if (response?.Success) setMarket(response.Market);
  } finally {
    busy.value = false;
    dismiss();
  }
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-5">
      <PanelHeader :icon="Banknote" />

      <div class="space-y-2">
        <button
          v-for="tab in TABS"
          :key="tab.key"
          type="button"
          :class="[
            'w-full flex items-center gap-3 py-3 px-4 rounded-md text-left ring-1 transition',
            admin.marketTab === tab.key
              ? theme.grayscale
                ? 'bg-white text-from'
                : 'bg-main text-mainText'
              : 'bg-white/5 ring-white/10 hover:bg-white/10',
          ]"
          :disabled="admin.marketTab === tab.key"
          @click="admin.marketTab = tab.key"
        >
          <component :is="tab.icon" class="size-4 min-w-4" />
          <span class="min-w-0 flex-1 flex flex-col gap-0.5">
            <p class="truncate">{{ tab.label }}</p>
            <p class="text-xs opacity-50 truncate">
              {{
                tab.key === "leases"
                  ? admin.market.Leases.length + " contrato(s)"
                  : admin.market.Listings.length + " anúncio(s)"
              }}
            </p>
          </span>
        </button>
      </div>

      <div class="space-y-2">
        <StatTile
          :icon="Coins"
          label="Na vitrine"
          :tone="openCount ? 'good' : 'default'"
          :value="openCount + ' anúncio(s)'"
        />
        <StatTile
          :icon="Warning"
          label="Inadimplência"
          :tone="overdueCount ? 'bad' : 'default'"
          :value="overdueCount + ' em atraso'"
        />
      </div>

      <!-- Lista vazia com o motor desligado não é "nada acontecendo": é o
           recurso não existir ainda. -->
      <div
        v-if="!admin.market.Enabled.Market || !admin.market.Enabled.Leases"
        class="mt-auto flex items-start gap-2 py-3 px-4 rounded-md border border-dashed border-white/10 text-white/40 text-xs"
      >
        <Warning class="size-4 min-w-4 mt-0.5" />
        <span>
          {{
            !admin.market.Enabled.Market && !admin.market.Enabled.Leases
              ? "Mercado e aluguel estão desligados na config."
              : !admin.market.Enabled.Market
                ? "O mercado está desligado na config."
                : "O aluguel está desligado na config."
          }}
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
            MERCADO
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ isLeases ? "Contratos de aluguel" : "Anúncios de venda" }}
          </h2>
          <p class="text-white/40 text-sm">
            {{
              isLeases
                ? "Encerrar um contrato devolve a propriedade ao dono e remove o inquilino."
                : "Cancelar um anúncio o tira da vitrine sem afetar a propriedade."
            }}
          </p>
        </div>

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!rows.length" :key="admin.marketTab + '-empty'" class="flex-1">
          <Empty
            :text="
              isLeases ? 'Nenhum contrato registrado.' : 'Nenhum anúncio registrado.'
            "
          />
        </div>

        <div
          v-else
          :key="admin.marketTab"
          class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide -mr-2 pr-2"
        >
          <TransitionGroup tag="div" name="list" class="space-y-2">
          <div
            v-for="row in rows"
            :key="row.Id"
            class="flex items-center gap-4 py-3.5 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate font-semibold">
                {{ row.Label || row.Name || "Propriedade removida" }}
              </p>
              <p class="text-xs text-white/40 truncate">
                {{ row.Name }}
                <span v-if="isLeases">
                  · {{ row.LandlordName }} → {{ row.TenantName }}
                </span>
                <span v-else>
                  · {{ row.SellerName }}
                  <span v-if="row.BuyerName">→ {{ row.BuyerName }}</span>
                </span>
              </p>
            </div>

            <div class="w-32 min-w-32 text-right">
              <p class="text-sm font-mono">R$ {{ formatNumber(row.Price) }}</p>
              <p v-if="isLeases" class="text-xs text-white/40">
                a cada {{ row.PeriodDays }}d
              </p>
              <p v-else class="text-xs text-white/40">{{ row.Kind }}</p>
            </div>

            <div class="w-32 min-w-32 text-right">
              <span
                :class="[
                  'inline-block text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded',
                  statusOf(row.Status).chip,
                ]"
              >
                {{ statusOf(row.Status).label }}
              </span>
              <p class="text-xs text-white/40">
                <span v-if="isLeases">
                  {{
                    row.MissedPayments > 0
                      ? row.MissedPayments + " falha(s)"
                      : "Próx. " + date(row.NextChargeAt)
                  }}
                </span>
                <span v-else>{{ date(row.CreatedAt) }}</span>
              </p>
            </div>

            <button
              v-if="canClose(row)"
              type="button"
              class="p-2.5 rounded-md text-white/50 bg-white/5 ring-1 ring-white/10 hover:bg-red-500/20 hover:text-red-400 transition-colors"
              @click="ask(row)"
            >
              <Trash class="size-4 min-w-4" />
            </button>
            <div v-else class="size-9 min-w-9" />
          </div>
          </TransitionGroup>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="!!confirming"
      :title="isLeases ? 'Encerrar contrato' : 'Cancelar anúncio'"
      :confirm-text="isLeases ? 'Encerrar' : 'Cancelar anúncio'"
      :icon="Trash"
      :loading="busy"
      @close="dismiss"
      @confirm="confirm"
    >
      <p class="text-sm text-white/60 text-center">
        {{
          isLeases
            ? "O inquilino perde o acesso imediatamente e o depósito não é devolvido automaticamente."
            : "O anúncio sai da vitrine. A propriedade continua com o dono atual."
        }}
      </p>

      <p class="mt-3 text-xs text-white/40 text-center">
        {{ confirming?.Label || confirming?.Name }} · R$
        {{ formatNumber(confirming?.Price ?? 0) }}
      </p>
    </Dialog>
  </div>
</template>
