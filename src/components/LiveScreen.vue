<script setup>
/**
 * Tela "Ao Vivo": propriedades com alguém dentro agora. O snapshot chega por
 * broadcast a cada 3s e traz só as ocupadas — varrer as 1882 a cada tick não
 * faria sentido.
 */
import { ref } from "vue";
import {
  admin,
  selectedLive,
  pushDialog,
  popDialog,
} from "@stores/admin";
import { theme } from "@stores/theme";
import fetchNui from "@utils/fetchNui";
import { notify } from "@stores/notifications";
import PanelHeader from "@components/PanelHeader.vue";
import AdminTabs from "@components/AdminTabs.vue";
import Dialog from "@components/Dialog.vue";
import Empty from "@components/Empty.vue";
import StatTile from "@components/StatTile.vue";
import PlayersLine from "@icons/PlayersLine.vue";
import Door from "@icons/Door.vue";
import Box from "@icons/Box.vue";
import Lock from "@icons/Lock.vue";
import LockOpen from "@icons/LockOpen.vue";
import MapPin from "@icons/MapPin.vue";
import RefreshCw from "@icons/RefreshCw.vue";
import Trash from "@icons/Trash.vue";

const busy = ref(false);
const confirmKick = ref(false);

function openKick() {
  confirmKick.value = true;
  pushDialog();
}

function closeKick() {
  confirmKick.value = false;
  popDialog();
}

async function send(callback, payload) {
  if (busy.value || !selectedLive.value) return null;

  busy.value = true;
  try {
    const response = await fetchNui(callback, payload);

    notify({
      type: response?.Success ? "verde" : "vermelho",
      title: "Propriedades",
      text: response?.Message || "Não foi possível concluir a ação.",
    });

    return response;
  } finally {
    busy.value = false;
  }
}

async function kickAll() {
  closeKick();
  await send("Kick", { Name: selectedLive.value.Name });
}

async function kickOne(passport) {
  await send("Kick", { Name: selectedLive.value.Name, Passport: passport });
}

async function goTo() {
  await fetchNui("GoToProperty", { Name: selectedLive.value.Name });
}
</script>

<template>
  <div class="size-full flex items-stretch gap-10">
    <div class="w-80 min-w-80 flex flex-col gap-5">
      <PanelHeader :icon="PlayersLine" />

      <div
        class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide -mr-2 pr-2"
      >
        <Empty
          v-if="!admin.live.length"
          text="Ninguém dentro de nenhuma propriedade."
        />

        <TransitionGroup v-else tag="div" name="list" class="space-y-2">
          <button
            v-for="entry in admin.live"
            :key="entry.Name"
            type="button"
            :class="[
              'w-full flex items-center gap-3 py-3.5 px-4 rounded-md text-left ring-1 transition',
              admin.selectedLiveName === entry.Name
                ? theme.grayscale
                  ? 'bg-white text-from ring-white'
                  : 'bg-main text-mainText ring-main'
                : 'bg-white/5 ring-white/10 hover:bg-white/10',
            ]"
            :disabled="admin.selectedLiveName === entry.Name"
            @click="admin.selectedLiveName = entry.Name"
          >
            <span class="min-w-0 flex-1 flex flex-col gap-1">
              <span class="font-semibold truncate leading-tight">
                {{ entry.Label || entry.Name }}
              </span>
              <span class="text-xs opacity-50 truncate leading-tight">
                {{ entry.PlayerCount }} dentro
                <span v-if="entry.Interior">· {{ entry.Interior }}</span>
              </span>
            </span>

            <span
              :class="[
                'shrink-0 text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded',
                admin.selectedLiveName === entry.Name
                  ? 'bg-black/10'
                  : entry.Locked
                    ? 'bg-amber-400/10 text-amber-400'
                    : 'bg-emerald-400/10 text-emerald-400',
              ]"
            >
              {{ entry.Locked ? "Trancada" : "Aberta" }}
            </span>
          </button>
        </TransitionGroup>
      </div>
    </div>

    <section class="flex-1 flex flex-col gap-5 overflow-hidden">
      <div class="flex items-start justify-between gap-4 shrink-0">
        <div v-if="selectedLive" class="space-y-1 min-w-0">
          <span
            :class="[
              'text-xs uppercase tracking-widest font-bold',
              theme.grayscale ? 'text-white/40' : 'text-main',
            ]"
          >
            PROPRIEDADE OCUPADA
          </span>
          <h2 class="text-2xl font-semibold truncate">
            {{ selectedLive.Label || selectedLive.Name }}
          </h2>
          <p class="text-white/40 text-sm truncate">
            {{ selectedLive.Interior || "Interior desconhecido" }}
            · {{ selectedLive.Sold ? "Vendida" : "Sem dono" }}
          </p>
        </div>
        <div v-else />

        <AdminTabs />
      </div>

      <Transition name="fade-fast" mode="out-in">
        <div v-if="!selectedLive" key="empty" class="flex-1">
          <Empty text="Nenhuma propriedade ocupada no momento." />
        </div>

        <div
          v-else
          :key="selectedLive.Name"
          class="flex-1 flex flex-col gap-5 overflow-hidden"
        >
          <div class="grid grid-cols-3 gap-3 shrink-0">
            <StatTile
              :icon="PlayersLine"
              label="Ocupação"
              tone="good"
              :value="
                selectedLive.PlayerCount +
                (selectedLive.PlayerCount === 1 ? ' ocupante' : ' ocupantes')
              "
            />
            <StatTile
              :icon="selectedLive.Locked ? Lock : LockOpen"
              label="Fechadura"
              :tone="selectedLive.Locked ? 'warn' : 'default'"
              :value="selectedLive.Locked ? 'Trancada' : 'Destrancada'"
            />
            <StatTile
              :icon="Box"
              label="Saque"
              :tone="selectedLive.RobbedObjects > 0 ? 'warn' : 'default'"
              :value="selectedLive.RobbedObjects + ' objeto(s)'"
            />
          </div>

          <p
            class="text-xs uppercase tracking-widest font-bold text-white/40 shrink-0"
          >
            Quem está dentro
          </p>

          <TransitionGroup
            tag="div"
            name="list"
            class="flex-1 overflow-hidden overflow-y-auto scrollbar-hide grid grid-cols-3 auto-rows-min gap-3 -mr-2 pr-2"
          >
            <div
              v-for="player in selectedLive.Players"
              :key="player.Passport"
              class="flex items-center gap-3 py-3 px-4 rounded-md ring-1 ring-white/5 bg-white/5"
            >
              <span
                :class="[
                  'size-8 min-w-8 rounded-full flex items-center justify-center ring-1',
                  theme.grayscale
                    ? 'text-white bg-white/10 ring-white/20'
                    : 'text-main bg-main/10 ring-main/20',
                ]"
              >
                <PlayersLine class="size-4" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold truncate leading-tight">
                  {{ player.Name }}
                </p>
                <p class="text-xs text-white/40 leading-tight mt-0.5">
                  #{{ player.Passport }}
                </p>
              </div>

              <button
                v-if="player.Online"
                type="button"
                class="size-8 min-w-8 rounded-md flex items-center justify-center ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
                @click="kickOne(player.Passport)"
              >
                <Door class="size-3.5" />
              </button>
              <span
                v-else
                class="shrink-0 text-[0.625rem] font-bold uppercase tracking-wider px-2 py-1 rounded bg-white/5 text-white/30"
              >
                Offline
              </span>
            </div>
          </TransitionGroup>

          <div class="flex items-center gap-2 shrink-0">
            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-red-500 bg-red-500/10 ring-red-500/20 hover:bg-red-500 hover:text-white"
              @click="openKick"
            >
              <Trash class="size-4 min-w-4" />
              <span>Expulsar todos</span>
            </button>

            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="send('Lock', { Name: selectedLive.Name })"
            >
              <component
                :is="selectedLive.Locked ? LockOpen : Lock"
                class="size-4 min-w-4"
              />
              <span>
                {{ selectedLive.Locked ? "Destrancar" : "Trancar" }}
              </span>
            </button>

            <button
              type="button"
              class="py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors text-white/50 bg-white/5 ring-white/10 hover:bg-white/10 hover:text-white/75"
              @click="send('ResetRobbery', { Name: selectedLive.Name })"
            >
              <RefreshCw class="size-4 min-w-4" />
              <span>Resetar roubo</span>
            </button>

            <button
              type="button"
              :class="[
                'ml-auto py-3 px-4 rounded-md flex items-center gap-2 text-sm font-bold ring-1 transition-colors',
                theme.grayscale
                  ? 'text-white bg-white/10 ring-white/20 hover:bg-white hover:text-from'
                  : 'text-main bg-main/10 ring-main/20 hover:bg-main hover:text-mainText',
              ]"
              @click="goTo"
            >
              <MapPin class="size-4 min-w-4" />
              <span>Ir até o local</span>
            </button>
          </div>
        </div>
      </Transition>
    </section>

    <Dialog
      :show="confirmKick"
      title="Expulsar todos"
      confirm-text="Expulsar"
      :icon="Door"
      @close="closeKick"
      @confirm="kickAll"
    >
      <p class="text-sm text-white/60 text-center">
        Os {{ selectedLive?.PlayerCount }} ocupantes de
        <b>{{ selectedLive?.Name }}</b> voltam para a rua, na porta da
        propriedade.
      </p>
    </Dialog>
  </div>
</template>
