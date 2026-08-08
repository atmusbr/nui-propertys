/**
 * Mock de ambiente NUI (FiveM) do painel de propriedades para rodar no navegador
 * durante o dev. Simula GetParentResourceName, o patch de window.fetch para os
 * callbacks do client.lua e os eventos {Action, Payload} do SendNUIMessage.
 *
 * Tema e fundo vêm do CDN real, para a cor herdada e o cenário atrás da NUI
 * baterem com o que se vê em jogo.
 */
import isBrowser from "@utils/isBrowser";

if (import.meta.env.DEV && isBrowser()) {
  const RESOURCE = "propertys";
  const THEME_URL = "https://cdn.atmus.dev.br/theme.json";
  const BACKGROUND_URL = "https://cdn.atmus.dev.br/background.jpg";
  const FAVICON_URL = "https://cdn.atmus.dev.br/favicon.png";

  const send = (Action, Payload) => window.postMessage({ Action, Payload }, "*");
  const clone = (value) => JSON.parse(JSON.stringify(value));

  const now = () => Math.floor(Date.now() / 1000);

  // ---------------------------------------------------------------------------
  // Estado simulado
  // ---------------------------------------------------------------------------
  const interiors = [
    {
      Id: 1,
      Name: "Jade",
      Label: "Jade",
      Type: "Shell",
      Category: "House",
      Ipl: "propertys_shells",
      Price: 1750000,
      Gemstone: 12000,
      NoRobbery: false,
      FurnitureLimit: 30,
      Enabled: true,
      Spawn: { x: -0.21, y: 322.95, z: -100.48, h: 90 },
      Exit: { x: -0.21, y: 322.95, z: -100.48 },
      FloorZ: -125.48,
      InUse: 12,
      InvalidSpawn: false,
    },
    {
      Id: 2,
      Name: "Onyx",
      Label: "Onyx",
      Type: "Shell",
      Category: "House",
      Ipl: "propertys_shells",
      Price: 4200000,
      Gemstone: 50000,
      NoRobbery: false,
      FurnitureLimit: 40,
      Enabled: true,
      Spawn: { x: -8.1, y: 151.22, z: -104.06, h: 0 },
      Exit: { x: -8.1, y: 151.22, z: -104.06 },
      FloorZ: -129.06,
      InUse: 3,
      InvalidSpawn: false,
    },
    {
      // Reproduz o caso real: sem entrada capturada, desabilitado pelo gate.
      Id: 3,
      Name: "Barraco",
      Label: "Barraco",
      Type: "Shell",
      Category: "Favela",
      Ipl: "propertys_shells",
      Price: 500000,
      Gemstone: 3000,
      NoRobbery: true,
      FurnitureLimit: 15,
      Enabled: false,
      Spawn: { x: 0, y: 0, z: 0, h: 0 },
      Exit: { x: 0, y: 0, z: 0 },
      FloorZ: -25,
      InUse: 0,
      InvalidSpawn: true,
    },
    {
      Id: 4,
      Name: "Grande",
      Label: "Galpão grande",
      Type: "Shell",
      Category: "Warehouse",
      Ipl: "propertys_shells",
      Price: 1750000,
      Gemstone: 25000,
      NoRobbery: true,
      FurnitureLimit: 60,
      Enabled: true,
      Spawn: { x: 14.93, y: 16.29, z: -100.76, h: 180 },
      Exit: { x: 14.93, y: 16.29, z: -100.76 },
      FloorZ: -125.76,
      InUse: 5,
      InvalidSpawn: false,
    },
    {
      Id: 5,
      Name: "Hotel",
      Label: "Hotel",
      Type: "Shell",
      Category: "Hotel",
      Ipl: "propertys_shells",
      Price: 0,
      Gemstone: 0,
      NoRobbery: true,
      FurnitureLimit: 0,
      Enabled: true,
      Spawn: { x: 1.1, y: 197.46, z: -100.58, h: 0 },
      Exit: { x: 1.1, y: 197.46, z: -100.58 },
      FloorZ: -125.58,
      InUse: 0,
      InvalidSpawn: false,
    },
  ];

  const propertys = [
    {
      Name: "Propertys0001",
      Label: "Cobertura da Vinewood",
      District: "Vinewood",
      Group: "House",
      Sold: true,
      Interior: "Jade",
      InteriorLabel: "Jade",
      Passport: 3311,
      Owner: "Felipe Medeiros",
      Serial: "A1B2C3D4E5",
      Tax: now() + 86400 * 12,
      TaxOverdue: false,
      TaxDaysLeft: 12,
      HasGarage: true,
      Coords: { x: 996.77, y: -729.57, z: 57.82 },
      Locked: true,
      Occupants: 2,
      RobbedObjects: 0,
      FurnitureCount: 14,
      Residents: [
        {
          Passport: 3311,
          Name: "Felipe Medeiros",
          Role: "Owner",
          IsOwner: true,
          Online: true,
        },
        {
          Passport: 5120,
          Name: "Marina Costa",
          Role: "Resident",
          IsOwner: false,
          Online: true,
        },
        {
          Passport: 8891,
          Name: "Rafael Dias",
          Role: "Guest",
          IsOwner: false,
          Online: false,
        },
      ],
    },
    {
      Name: "Trilho0119",
      Label: "Barraco do Trilho",
      District: "Favela do Trilho",
      Group: "Favela",
      Sold: true,
      Interior: "Barraco",
      InteriorLabel: "Barraco",
      Passport: 4102,
      Owner: "Ana Souza",
      Serial: "F6G7H8I9J0",
      Tax: now() - 86400 * 3,
      TaxOverdue: true,
      TaxDaysLeft: -3,
      HasGarage: false,
      Coords: { x: 2397.88, y: -495.17, z: 82.45 },
      Locked: false,
      Occupants: 0,
      RobbedObjects: 3,
      FurnitureCount: 2,
      Residents: [
        {
          Passport: 4102,
          Name: "Ana Souza",
          Role: "Owner",
          IsOwner: true,
          Online: false,
        },
      ],
    },
    {
      Name: "Warehouse0007",
      Label: "Galpão do Porto",
      District: "Porto",
      Group: "Warehouse",
      Sold: true,
      Interior: "Grande",
      InteriorLabel: "Galpão grande",
      Passport: 7788,
      Owner: "Carlos Lima",
      Serial: "K1L2M3N4O5",
      Tax: now() + 86400 * 27,
      TaxOverdue: false,
      TaxDaysLeft: 27,
      HasGarage: true,
      Coords: { x: 1170.0, y: -3200.0, z: 6.0 },
      Locked: true,
      Occupants: 0,
      RobbedObjects: 0,
      FurnitureCount: 31,
      Residents: [
        {
          Passport: 7788,
          Name: "Carlos Lima",
          Role: "Owner",
          IsOwner: true,
          Online: false,
        },
      ],
    },
    {
      // Ponto livre: a outra metade da tela, sem dono nem moradores.
      PointId: 44,
      Name: "Propertys0062",
      Label: "Casa da Grove",
      District: "Davis",
      Group: "House",
      Tier: null,
      Sold: false,
      Enabled: true,
      Robbable: true,
      PriceOverride: null,
      GemstoneOverride: null,
      Coords: { x: 126.4, y: -1885.2, z: 23.6 },
    },
    {
      PointId: 91,
      Name: "Barragem0233",
      Label: "Casebre da Barragem",
      District: "Favela da Barragem",
      Group: "Favela",
      Tier: null,
      Sold: false,
      Enabled: false,
      Robbable: false,
      PriceOverride: 350000,
      GemstoneOverride: null,
      Coords: { x: 1580.0, y: 2200.0, z: 60.0 },
    },
  ];

  const live = [
    {
      Name: "Propertys0001",
      Interior: "Jade",
      Locked: true,
      Sold: true,
      RobbedObjects: 2,
      PlayerCount: 2,
      Players: [
        { Passport: 3311, Name: "Felipe Medeiros", Source: 12, Online: true },
        { Passport: 4102, Name: "Ana Souza", Source: 27, Online: true },
      ],
    },
    {
      Name: "Hotel",
      Interior: "Hotel",
      Locked: false,
      Sold: false,
      RobbedObjects: 0,
      PlayerCount: 1,
      Players: [
        { Passport: 9001, Name: "Marina Costa", Source: null, Online: false },
      ],
    },
  ];

  const lootEntry = (Item, Chance, Min, Max) => ({
    Id: Math.floor(Math.random() * 100000),
    Item,
    Chance,
    Min,
    Max,
  });

  const loot = [
    {
      Container: "Other",
      Weight: null,
      Count: 4,
      Entries: [
        lootEntry("gunpowder", 100, 3, 5),
        lootEntry("dirtydollar", 100, 275, 375),
        lootEntry("platinum", 45, 50, 75),
        lootEntry("videocard", 2, 1, 1),
      ],
    },
    {
      Container: "prop_ld_int_safe_01",
      Weight: 100,
      Count: 3,
      Entries: [
        lootEntry("dollar", 225, 3225, 3775),
        lootEntry("silverchain", 75, 6, 8),
        lootEntry("goldenlion", 1, 1, 1),
      ],
    },
    {
      Container: "sf_prop_v_43_safe_s_gd_01a",
      Weight: 2500,
      Count: 2,
      Entries: [
        lootEntry("dollar", 225, 3225, 3775),
        lootEntry("goldenleopard", 2, 1, 1),
      ],
    },
  ];

  const market = {
    Enabled: { Market: true, Leases: true },
    Listings: [
      {
        Id: 1,
        Name: "Propertys0001",
        Label: "Cobertura da Vinewood",
        Kind: "Sale",
        Price: 2400000,
        Seller: 3311,
        SellerName: "Felipe Medeiros",
        Buyer: null,
        BuyerName: null,
        Status: "Open",
        CreatedAt: now() - 86400 * 2,
      },
      {
        Id: 2,
        Name: "Warehouse0007",
        Label: "Galpão do Porto",
        Kind: "Rent",
        Price: 180000,
        Seller: 7788,
        SellerName: "Carlos Lima",
        Buyer: null,
        BuyerName: null,
        Status: "Open",
        CreatedAt: now() - 86400 * 5,
      },
      {
        Id: 3,
        Name: "Trilho0119",
        Label: "Barraco do Trilho",
        Kind: "Sale",
        Price: 600000,
        Seller: 4102,
        SellerName: "Ana Souza",
        Buyer: 5120,
        BuyerName: "Marina Costa",
        Status: "Sold",
        CreatedAt: now() - 86400 * 20,
      },
    ],
    Leases: [
      {
        Id: 1,
        Name: "Propertys0001",
        Label: "Cobertura da Vinewood",
        Price: 120000,
        PeriodDays: 7,
        Deposit: 240000,
        Landlord: 3311,
        LandlordName: "Felipe Medeiros",
        Tenant: 5120,
        TenantName: "Marina Costa",
        Status: "Active",
        MissedPayments: 0,
        NextChargeAt: now() + 86400 * 4,
      },
      {
        Id: 2,
        Name: "Warehouse0007",
        Label: "Galpão do Porto",
        Price: 180000,
        PeriodDays: 14,
        Deposit: 0,
        Landlord: 7788,
        LandlordName: "Carlos Lima",
        Tenant: 8891,
        TenantName: "Rafael Dias",
        Status: "Overdue",
        MissedPayments: 2,
        NextChargeAt: now() - 86400,
      },
    ],
  };

  const logs = [
    {
      id: 1,
      Timestamp: now() - 120,
      Action: "Buy",
      PropertyName: "Propertys0001",
      Passport: 3311,
      PassportName: "Felipe Medeiros",
      Target: null,
      TargetName: null,
      Amount: 1750000,
      Detail: null,
    },
    {
      id: 2,
      Timestamp: now() - 900,
      Action: "AdminEvict",
      PropertyName: "Trilho0119",
      Passport: 1,
      PassportName: "Admin",
      Target: 4102,
      TargetName: "Ana Souza",
      Amount: null,
      Detail: null,
    },
    {
      id: 3,
      Timestamp: now() - 3600,
      Action: "Breach",
      PropertyName: "Trilho0119",
      Passport: 8891,
      PassportName: "Rafael Dias",
      Target: null,
      TargetName: null,
      Amount: null,
      Detail: '{"Tool":"lockpick"}',
    },
    {
      id: 4,
      Timestamp: now() - 7200,
      Action: "ResidentGrant",
      PropertyName: "Propertys0001",
      Passport: 3311,
      PassportName: "Felipe Medeiros",
      Target: 5120,
      TargetName: "Marina Costa",
      Amount: null,
      Detail: '{"Role":"Resident"}',
    },
    {
      id: 5,
      Timestamp: now() - 86400,
      Action: "LeaseCharge",
      PropertyName: "Propertys0001",
      Passport: 5120,
      PassportName: "Marina Costa",
      Target: 3311,
      TargetName: "Felipe Medeiros",
      Amount: 120000,
      Detail: null,
    },
  ];

  const stats = {
    Total: 1882,
    Enabled: 1297,
    Sold: 3,
    Overdue: 1,
    InsideNow: 2,
    DisabledInteriors: 1,
  };

  const findProperty = (name) => propertys.find((item) => item.Name === name);

  const adminPayload = () => ({
    Stats: clone(stats),
    Interiors: clone(interiors),
    Loot: clone(loot),
    Live: clone(live),
    Market: clone(market),
    Groups: ["House", "Favela", "Warehouse", "Hotel"],
    Roles: ["Resident", "Tenant", "Guest"],
    Districts: ["Davis", "Favela da Barragem", "Favela do Trilho", "Porto", "Vinewood"],
    Form: null,
  });

  // ---------------------------------------------------------------------------
  // Callbacks (espelham client/admin.lua)
  // ---------------------------------------------------------------------------
  const callbacks = {
    AdminClose: () => {
      send("AdminClose");
      return true;
    },

    Search: (body) => {
      const term = (body.Term || "").toLowerCase();
      const filter = body.Filter || "all";

      const result = propertys.filter((item) => {
        if (filter === "overdue" && !item.TaxOverdue) return false;
        if (filter === "garage" && !item.HasGarage) return false;
        if (!term) return true;

        return (
          item.Name.toLowerCase().includes(term) ||
          String(item.Passport).includes(term)
        );
      });

      return { Propertys: clone(result), Limited: false };
    },

    Property: (body) => clone(findProperty(body.Name) ?? null),

    Transfer: (body) => {
      const property = findProperty(body.Name);
      if (!property) return { Success: false, Message: "Não encontrada." };

      property.Passport = Number(body.Passport);
      property.Owner = "Jogador " + body.Passport;
      property.Serial = "NOVOSERIAL";

      return {
        Success: true,
        Message: "Propriedade transferida.",
        Property: clone(property),
      };
    },

    Evict: (body) => {
      const index = propertys.findIndex((item) => item.Name === body.Name);
      if (index === -1) return { Success: false, Message: "Não encontrada." };

      propertys.splice(index, 1);
      stats.Sold = propertys.length;

      return { Success: true, Message: "Propriedade removida." };
    },

    Credentials: (body) => {
      const property = findProperty(body.Name);
      if (!property) return { Success: false, Message: "Não encontrada." };

      property.Serial = "REGEN" + Math.floor(Math.random() * 100000);

      return {
        Success: true,
        Message: "Cartões regenerados.",
        Property: clone(property),
      };
    },

    Tax: (body) => {
      const property = findProperty(body.Name);
      if (!property) return { Success: false, Message: "Não encontrada." };

      property.Tax = now() + Number(body.Days) * 86400;
      property.TaxDaysLeft = Number(body.Days);
      property.TaxOverdue = false;

      return {
        Success: true,
        Message: `Hipoteca ajustada para ${body.Days} dia(s).`,
        Property: clone(property),
      };
    },

    SetInterior: (body) => {
      const property = findProperty(body.Name);
      if (!property) return { Success: false, Message: "Não encontrada." };

      property.Interior = body.Interior;

      return {
        Success: true,
        Message: `Interior alterado para ${body.Interior}.`,
        Property: clone(property),
      };
    },

    Lock: (body) => {
      const property = findProperty(body.Name);
      const entry = live.find((item) => item.Name === body.Name);
      const locked = !(property?.Locked ?? entry?.Locked);

      if (property) property.Locked = locked;
      if (entry) entry.Locked = locked;

      return {
        Success: true,
        Message: locked ? "Propriedade trancada." : "Propriedade destrancada.",
        Locked: locked,
      };
    },

    Kick: (body) => {
      const entry = live.find((item) => item.Name === body.Name);
      if (!entry) return { Success: true, Message: "0 jogador(es) removido(s)." };

      const before = entry.Players.length;
      entry.Players = body.Passport
        ? entry.Players.filter((player) => player.Passport !== body.Passport)
        : [];
      entry.PlayerCount = entry.Players.length;

      return {
        Success: true,
        Message: `${before - entry.Players.length} jogador(es) removido(s).`,
      };
    },

    ResetRobbery: (body) => {
      const entry = live.find((item) => item.Name === body.Name);
      if (entry) entry.RobbedObjects = 0;

      return { Success: true, Message: "Objetos podem ser roubados novamente." };
    },

    SaveInterior: (body) => {
      const index = interiors.findIndex((item) => item.Name === body.Name);
      const invalid = !body.Exit.x && !body.Exit.y && !body.Exit.z;

      if (invalid) {
        return { Success: false, Message: "A saída não pode ficar em 0,0,0." };
      }

      const entry = { ...body, InvalidExit: false };

      if (index === -1) interiors.push(entry);
      else interiors[index] = entry;

      send("InteriorsUpdated", clone(interiors));

      return { Success: true, Message: "Interior salvo.", Interiors: clone(interiors) };
    },

    DeleteInterior: (body) => {
      const inUse = propertys.some((item) => item.Interior === body.Name);
      if (inUse) {
        return { Success: false, Message: "Propriedades usam este interior." };
      }

      const index = interiors.findIndex((item) => item.Name === body.Name);
      if (index >= 0) interiors.splice(index, 1);

      send("InteriorsUpdated", clone(interiors));

      return { Success: true, Message: "Interior excluído.", Interiors: clone(interiors) };
    },

    Resident: (body) => {
      const target = propertys.find((item) => item.Name === body.Name);
      if (!target) return { Success: false, Message: "Não encontrada." };

      if (body.Mode === "Revoke") {
        target.Residents = target.Residents.filter(
          (item) => item.Passport !== body.Passport,
        );
        return {
          Success: true,
          Message: "Acesso removido.",
          Property: clone(target),
        };
      }

      target.Residents.push({
        Passport: body.Passport,
        Name: "Jogador " + body.Passport,
        Role: body.Role || "Resident",
        IsOwner: false,
        Online: false,
      });

      return {
        Success: true,
        Message: "Morador adicionado.",
        Property: clone(target),
      };
    },

    SavePoint: (body) => {
      const target = propertys.find((item) => item.Name === body.Name);
      if (target) Object.assign(target, body);
      return {
        Success: true,
        Message: "Ponto atualizado.",
        Property: clone(target),
      };
    },

    Market: (body) => {
      const list = body.Kind === "Lease" ? market.Leases : market.Listings;
      const row = list.find((item) => item.Id === body.Id);
      if (row) row.Status = body.Kind === "Lease" ? "Ended" : "Cancelled";
      return {
        Success: true,
        Message: "Registro encerrado.",
        Market: clone(market),
      };
    },

    Logs: (body) => {
      let result = logs;

      if (body?.Action) {
        result = result.filter((row) => row.Action === body.Action);
      }
      if (body?.Name) {
        result = result.filter((row) => row.PropertyName === body.Name);
      }
      if (body?.Passport) {
        const passport = Number(body.Passport);
        result = result.filter(
          (row) => row.Passport === passport || row.Target === passport,
        );
      }

      // A página seguinte vem vazia: o mock não tem volume para paginar.
      return { Logs: body?.Offset ? [] : clone(result) };
    },

    SaveLoot: (body) => {
      const entry = loot.find((item) => item.Container === body.Container);
      if (!entry) return { Success: false, Message: "Container inválido." };

      entry.Entries = body.Entries.map((item) => lootEntry(item.Item, item.Chance, item.Min, item.Max));
      entry.Count = entry.Entries.length;

      send("LootUpdated", clone(loot));

      return { Success: true, Message: "Loot salvo.", Loot: clone(loot) };
    },

    PlayerName: (body) => "Jogador " + body.Passport,

    GoToProperty: (body) => {
      console.log("[mock] GoToProperty", body);
      send("AdminClose");
      return true;
    },
  };

  if (typeof window.GetParentResourceName !== "function") {
    window.GetParentResourceName = () => RESOURCE;
  }

  const realFetch = window.fetch.bind(window);
  let themeCache = null;

  const getTheme = async () => {
    if (!themeCache) {
      try {
        const response = await realFetch(THEME_URL);
        themeCache = await response.json();
      } catch (error) {
        console.warn("[mock] Falha ao buscar o tema; usando defaults.", error);
        themeCache = { main: "#5865f2", mainText: "#ffffff" };
      }
    }
    return { ...themeCache };
  };

  callbacks.Theme = getTheme;

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : (input?.url ?? "");
    const match = /^https?:\/\/(?:propertys|vrp|nui-fallback)\/(.+)$/.exec(url);
    if (!match) return realFetch(input, init);

    let body = {};
    try {
      if (init?.body) body = JSON.parse(init.body);
    } catch {
      // Corpo não-JSON: mantém objeto vazio.
    }

    const handler = callbacks[match[1]];
    const data = handler ? await handler(body) : {};
    console.log(`[mock] ${match[1]}`, body, data);

    return new Response(JSON.stringify(data ?? {}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const applyAssets = () => {
    let icon = document.querySelector("link[rel~='icon']");
    if (!icon) {
      icon = document.createElement("link");
      icon.rel = "icon";
      document.head.appendChild(icon);
    }
    icon.href = FAVICON_URL;

    const style = document.body.style;
    style.backgroundImage = `url("${BACKGROUND_URL}")`;
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
  };
  if (document.body) applyAssets();
  else document.addEventListener("DOMContentLoaded", applyAssets);

  window.nui = {
    send,
    open: () => send("AdminOpen", adminPayload()),
    close: () => send("AdminClose"),
    live: () => send("LiveUpdate", clone(live)),
  };

  setTimeout(() => {
    send("AdminOpen", adminPayload());

    // Broadcast do snapshot no mesmo intervalo do server, para exercitar o
    // caminho ao vivo do painel.
    setInterval(() => send("LiveUpdate", clone(live)), 3000);

    console.log(
      [
        "%c[mock] propertys pronto. Helpers em window.nui:",
        "  nui.open()      // abre o painel",
        "  nui.close()     // fecha",
        "  nui.live()      // força um LiveUpdate",
      ].join("\n"),
      "font-weight:bold",
    );
  }, 50);
}
