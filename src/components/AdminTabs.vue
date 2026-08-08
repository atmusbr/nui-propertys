<script setup>
/**
 * Abas de navegação do painel, no canto direito do cabeçalho de cada tela.
 */
import { admin } from "@stores/admin";
import { theme } from "@stores/theme";
import Building from "@icons/Building.vue";
import PlayersLine from "@icons/PlayersLine.vue";
import Door from "@icons/Door.vue";
import Box from "@icons/Box.vue";
import Banknote from "@icons/Banknote.vue";
import Calendar from "@icons/Calendar.vue";

const TABS = [
  { key: "propertys", label: "Propriedades", icon: Building },
  { key: "live", label: "Ao Vivo", icon: PlayersLine },
  { key: "interiors", label: "Interiores", icon: Door },
  { key: "loot", label: "Loot", icon: Box },
  { key: "market", label: "Mercado", icon: Banknote },
  { key: "logs", label: "Registros", icon: Calendar },
];
</script>

<template>
  <nav class="flex items-center gap-2 shrink-0">
    <button
      v-for="tab in TABS"
      :key="tab.key"
      type="button"
      :class="[
        'flex items-center gap-2 py-2.5 px-4 rounded-md text-sm font-bold transition-colors',
        admin.screen === tab.key
          ? theme.grayscale
            ? 'bg-white text-from'
            : 'bg-main text-mainText'
          : 'text-white/50 bg-white/5 hover:bg-white/10 hover:text-white',
      ]"
      @click="admin.screen = tab.key"
    >
      <component :is="tab.icon" class="size-4 min-w-4" />
      <span>{{ tab.label }}</span>
    </button>
  </nav>
</template>
