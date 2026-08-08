import { reactive } from "vue";
import { getItemDef } from "@stores/theme";

/**
 * Tooltip de item — singleton reativo simples (mesmo padrão de admin.js/theme.js
 * desse resource, sem Pinia). Equivalente ao `tooltip` de crafting/stores/settings.js
 * (que usa Pinia), só a parte de item/posição — sem fila/jogador/slots, que não
 * existem aqui.
 */
export const tooltip = reactive({
  display: false,
  position: { x: 0, y: 0 },
  item: null,
});

export function showTooltip(event, item) {
  const itemData = getItemDef(item.key);
  if (!itemData) return;

  tooltip.display = true;
  tooltip.position.x = event.clientX;
  tooltip.position.y = event.clientY;
  tooltip.item = { ...item, Data: itemData };
}

export function hideTooltip() {
  tooltip.display = false;
  tooltip.item = null;
}

export function updateTooltipPosition(event) {
  if (!tooltip.display) return;
  tooltip.position.x = event.clientX;
  tooltip.position.y = event.clientY;
}
