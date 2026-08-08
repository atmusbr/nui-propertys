import { reactive, computed } from "vue";

/**
 * Estado do painel administrativo de propriedades. Singleton `reactive()` — mesmo
 * padrão de theme.js/notifications.js e dos demais painéis do projeto, sem Pinia.
 *
 * Diferença relevante em relação aos outros painéis: são 1882 pontos de
 * propriedade e centenas de registros vendidos, então a lista **não** é mantida
 * inteira aqui. `propertys` guarda só o resultado da busca corrente, que é
 * resolvida no servidor (callback `Search`).
 */
export const admin = reactive({
  isOpen: false,

  // 'propertys' | 'live' | 'interiors' | 'loot' | 'market' | 'logs'
  screen: "propertys",

  stats: {
    Total: 0,
    Enabled: 0,
    Sold: 0,
    Overdue: 0,
    InsideNow: 0,
    DisabledInteriors: 0,
  },

  // Resultado da busca corrente (limitado no servidor). A lista mistura pontos
  // livres e propriedades vendidas — `Sold` distingue os dois.
  propertys: [],
  searching: false,
  limited: false,
  term: "",
  // 'all' | 'sold' | 'free' | 'overdue' | 'garage' | 'disabled'
  filter: "all",

  // Propriedade (ou ponto) aberto no detalhe.
  selected: null,

  // Snapshot ao vivo: só as propriedades com alguém dentro.
  live: [],
  selectedLiveName: null,

  interiors: [],
  selectedInterior: null,

  loot: [],
  selectedContainer: null,

  // Anúncios e contratos. O motor que os movimenta é a Fase 6; aqui é leitura
  // mais encerramento.
  market: { Enabled: { Market: false, Leases: false }, Listings: [], Leases: [] },
  marketTab: "listings", // 'listings' | 'leases'

  // Auditoria: paginada no servidor, nunca inteira em memória.
  logs: [],
  logsFilter: { Action: "", Passport: "", Name: "" },
  logsOffset: 0,
  logsLoading: false,
  logsEnded: false,

  groups: ["House", "Favela", "Warehouse", "Hotel"],
  roles: ["Resident", "Tenant", "Guest"],
  districts: [],

  // Contador, não booleano: um dialog pode abrir por cima de outro, e o Escape do
  // painel só pode fechá-lo quando não há nenhum dialog filho aberto.
  openDialogs: 0,
});

export const interiorByName = computed(() =>
  Object.fromEntries(admin.interiors.map((entry) => [entry.Name, entry])),
);

export const liveByName = computed(() =>
  Object.fromEntries(admin.live.map((entry) => [entry.Name, entry])),
);

export const selectedLive = computed(
  () => liveByName.value[admin.selectedLiveName] ?? null,
);

export const containerByName = computed(() =>
  Object.fromEntries(admin.loot.map((entry) => [entry.Container, entry])),
);

export function setLive(entries) {
  admin.live = Array.isArray(entries) ? entries : [];

  // A propriedade selecionada pode ter esvaziado — some do snapshot.
  if (admin.selectedLiveName && !liveByName.value[admin.selectedLiveName]) {
    admin.selectedLiveName = admin.live[0]?.Name ?? null;
  }
}

/** Aplica o retorno de uma ação sobre a propriedade aberta e sobre a lista de busca. */
export function patchProperty(property) {
  if (!property?.Name) return;

  if (admin.selected?.Name === property.Name) {
    admin.selected = { ...admin.selected, ...property };
  }

  const index = admin.propertys.findIndex((item) => item.Name === property.Name);
  if (index >= 0) {
    admin.propertys[index] = { ...admin.propertys[index], ...property };
  }
}

/** Remove uma propriedade despejada da busca e do detalhe. */
export function removePropertyLocal(name) {
  admin.propertys = admin.propertys.filter((item) => item.Name !== name);

  if (admin.selected?.Name === name) {
    admin.selected = null;
  }
}

export function setInteriors(entries) {
  admin.interiors = Array.isArray(entries) ? entries : [];

  if (
    admin.selectedInterior &&
    !admin.interiors.some((item) => item.Name === admin.selectedInterior)
  ) {
    admin.selectedInterior = null;
  }
}

export function setLoot(entries) {
  admin.loot = Array.isArray(entries) ? entries : [];

  if (
    admin.selectedContainer &&
    !admin.loot.some((item) => item.Container === admin.selectedContainer)
  ) {
    admin.selectedContainer = admin.loot[0]?.Container ?? null;
  }
}

export function setMarket(payload) {
  if (!payload) return;

  admin.market = {
    Enabled: payload.Enabled ?? { Market: false, Leases: false },
    Listings: Array.isArray(payload.Listings) ? payload.Listings : [],
    Leases: Array.isArray(payload.Leases) ? payload.Leases : [],
  };
}

/** Substitui a página de logs (reset) ou acrescenta à lista (scroll). */
export function setLogs(entries, append = false) {
  const list = Array.isArray(entries) ? entries : [];

  admin.logs = append ? [...admin.logs, ...list] : list;
  // Página incompleta significa fim: não adianta pedir a próxima.
  admin.logsEnded = list.length < 100;
}

export function pushDialog() {
  admin.openDialogs += 1;
}

export function popDialog() {
  admin.openDialogs = Math.max(0, admin.openDialogs - 1);
}
