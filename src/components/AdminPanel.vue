<script setup>
/**
 * Casca do painel administrativo de propriedades (Propriedades / Ao Vivo /
 * Interiores / Loot). Overlay full-viewport, mesmo padrão dos AdminPanel de
 * helicrash/garages/crafting/domination. Cada tela desenha seu próprio
 * cabeçalho e suas abas; o estado compartilhado vive em @stores/admin.
 */
import { onMounted } from "vue";
import registerTheme from "@utils/registerTheme";
import { theme } from "@stores/theme";
import { admin, setLive, setInteriors, setLoot, setMarket } from "@stores/admin";
import { useNuiEvent } from "@composables/useNuiEvent";
import { useKeyboard } from "@composables/useKeyboard";
import fetchNui from "@utils/fetchNui";
import Creative from "@icons/Creative.vue";
import PropertysScreen from "@components/PropertysScreen.vue";
import LiveScreen from "@components/LiveScreen.vue";
import InteriorsScreen from "@components/InteriorsScreen.vue";
import LootScreen from "@components/LootScreen.vue";
import MarketScreen from "@components/MarketScreen.vue";
import LogsScreen from "@components/LogsScreen.vue";

useNuiEvent("AdminOpen", (payload) => {
  admin.stats = payload?.Stats || admin.stats;
  admin.groups = payload?.Groups || admin.groups;
  admin.roles = payload?.Roles || admin.roles;
  admin.districts = payload?.Districts || admin.districts;
  admin.openDialogs = 0;

  setInteriors(payload?.Interiors);
  setLoot(payload?.Loot);
  setLive(payload?.Live);
  setMarket(payload?.Market);

  if (!admin.selectedLiveName && admin.live.length) {
    admin.selectedLiveName = admin.live[0].Name;
  }

  if (!admin.selectedContainer && admin.loot.length) {
    admin.selectedContainer = admin.loot[0].Container;
  }

  admin.isOpen = true;
});

useNuiEvent("AdminClose", () => {
  admin.isOpen = false;
});

useNuiEvent("LiveUpdate", (live) => setLive(live));
useNuiEvent("InteriorsUpdated", (interiors) => setInteriors(interiors));
useNuiEvent("LootUpdated", (loot) => setLoot(loot));
useNuiEvent("MarketUpdated", (market) => setMarket(market));

function close() {
  admin.isOpen = false;
  fetchNui("AdminClose", {});
}

useKeyboard("Escape", () => {
  // Não fecha o painel por cima de um dialog local — o dialog filho é fechado
  // pelo próprio X ou clique fora.
  if (admin.isOpen && admin.openDialogs === 0) close();
});

onMounted(() => {
  registerTheme({
    main: {
      rgb: true,
      fromTo: true,
      hover: true,
      grayscaleCheck: true,
      default: "#5865f2",
    },
    mainText: { rgb: true, default: "#ffffff" },
  });
});
</script>

<template>
  <div
    :class="[
      'absolute inset-0 size-full flex items-center justify-center',
      admin.isOpen ? 'pointer-events-auto' : 'pointer-events-none',
    ]"
  >
    <Transition name="fade">
      <div
        v-if="admin.isOpen"
        class="absolute z-0 top-0 left-0 size-full bg-default pointer-events-none"
      >
        <div class="opacity-50">
          <Creative
            :class="[
              'absolute -top-[25rem] -left-[17.5rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[34.5rem] -left-[30rem] w-[60rem] h-[60rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -top-[29.5rem] -left-[25rem] w-[50rem] h-[50rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -top-[17.5rem] -left-[15.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[14.5rem] -right-[12rem] w-[50rem] h-[50rem] opacity-5',
              theme.grayscale ? 'text-white' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[15rem] -right-[8.25rem] w-[46rem] h-[45rem] opacity-40',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
          <Creative
            :class="[
              'absolute -bottom-[12.5rem] -right-[5.75rem] w-[36rem] h-[35rem]',
              theme.grayscale ? 'text-white opacity-50' : 'text-main',
            ]"
          />
          <div
            :class="[
              'absolute -bottom-[20.5rem] -right-[17.5rem] w-[60rem] h-[60rem] opacity-20',
              theme.grayscale
                ? 'bg-shadow-circle-grayscale'
                : 'bg-shadow-circle',
            ]"
          />
        </div>
      </div>
    </Transition>

    <Transition name="zoom">
      <div
        v-if="admin.isOpen"
        class="relative w-[87rem] h-[51rem] rounded-2xl p-10 flex items-stretch gap-8 bg-from/90 ring-1 ring-white/10 overflow-hidden"
      >
        <!-- Sem Transition entre telas: a sidebar é parte da tela e animá-la
             faria a lista piscar a cada clique nas abas. Cada tela anima só o
             próprio conteúdo. -->
        <LogsScreen v-if="admin.screen === 'logs'" />
        <MarketScreen v-else-if="admin.screen === 'market'" />
        <LootScreen v-else-if="admin.screen === 'loot'" />
        <InteriorsScreen v-else-if="admin.screen === 'interiors'" />
        <LiveScreen v-else-if="admin.screen === 'live'" />
        <PropertysScreen v-else />
      </div>
    </Transition>
  </div>
</template>
