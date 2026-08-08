<script setup>
/**
 * Cabeçalho da sidebar — ícone em badge + "PROPRIEDADES / PAINEL ADMINISTRATIVO".
 * Extraído porque as quatro telas repetem exatamente o mesmo bloco.
 */
import { theme } from "@stores/theme";
import Building from "@icons/Building.vue";

defineProps({ icon: { default: null } });
</script>

<template>
  <div class="flex items-center gap-3 min-w-0">
    <div
      :class="[
        'size-11 min-w-11 rounded-lg flex items-center justify-center ring-1',
        theme.grayscale
          ? 'bg-white/10 text-white ring-white/20'
          : 'bg-main/10 text-main ring-main/20',
      ]"
    >
      <component :is="icon || Building" class="size-5" />
    </div>
    <div class="min-w-0">
      <h1 class="text-lg font-bold leading-4">PROPRIEDADES</h1>
      <span class="text-xs text-white/40 font-bold leading-4">
        PAINEL ADMINISTRATIVO
      </span>
    </div>
  </div>
</template>
