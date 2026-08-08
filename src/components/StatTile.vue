<script setup>
/**
 * Métrica da faixa superior das telas. Era um bloco de div+ícone+span repetido
 * literalmente em toda tela do painel, o que fazia cada uma divergir um pouco da
 * outra no espaçamento.
 *
 * `tone` existe para a métrica comunicar estado por si — hipoteca vencida em
 * vermelho, ponto no mundo em verde — em vez de tudo cinza com o mesmo peso.
 */
import { computed } from "vue";

const props = defineProps({
  icon: {},
  label: {},
  value: {},
  // 'default' | 'good' | 'warn' | 'bad'
  tone: { default: "default" },
});

const TONES = {
  default: { ring: "ring-white/5", bg: "bg-white/5", text: "text-white/70", icon: "text-white/50" },
  good: { ring: "ring-emerald-400/20", bg: "bg-emerald-400/10", text: "text-emerald-400", icon: "text-emerald-400" },
  warn: { ring: "ring-amber-400/20", bg: "bg-amber-400/10", text: "text-amber-400", icon: "text-amber-400" },
  bad: { ring: "ring-red-500/20", bg: "bg-red-500/10", text: "text-red-500", icon: "text-red-500" },
};

const tone = computed(() => TONES[props.tone] ?? TONES.default);
</script>

<template>
  <div
    :class="[
      'flex items-center gap-3 py-3.5 px-5 rounded-md ring-1 min-w-0',
      tone.ring,
      tone.bg,
    ]"
  >
    <component :is="icon" v-if="icon" :class="['size-4 min-w-4', tone.icon]" />
    <span class="min-w-0 flex flex-col">
      <span :class="['text-sm font-semibold truncate', tone.text]">
        {{ value }}
      </span>
      <span v-if="label" class="text-[0.6875rem] text-white/30 truncate">
        {{ label }}
      </span>
    </span>
  </div>
</template>
