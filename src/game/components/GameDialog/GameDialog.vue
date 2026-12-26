<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import GameButton from '@/game/components/GameButton/GameButton.vue';
import { titles } from '@/game/components/GameDialog/config';
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';
import GameSettings from '@/game/components/GameSettings/GameSettings.vue';
import SavedCount from '@/game/components/SavedCount/SavedCount.vue';
import { url } from '@/game/skin/skin';
import { useActions } from '@/game/useGame/useGame';
import type { GameDialogProps } from '@/game/components/GameDialog/types';

import '@/game/components/GameFrame/GameFrame.css';

defineOptions({ inheritAttrs: false });

const props = defineProps<GameDialogProps>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const { act } = useActions();
const screen = computed(() => props.state.screen);
const title = computed(() => titles[screen.value as keyof typeof titles]);
const sheetClass = computed(() => `GameDialog__sheet_${screen.value}`);
const closable = computed(() => screen.value === 'settings' || screen.value === 'portrait');

const back = act.bind(null, 'back');

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>

<template>
  <dialog
    ref="dialog"
    v-bind="$attrs"
    class="GameDialog"
    aria-labelledby="modalHeading"
    @cancel.prevent="back"
  >
    <section
      class="GameDialog__sheet GameFrame"
      :class="sheetClass"
    >
      <header class="GameFrame__header">
        <h2 id="modalHeading">{{ title }}</h2>

        <GameButton
          v-if="closable"
          round
          action="back"
          label="Закрыть"
          icon="close"
        />
      </header>

      <div class="GameDialog__body GameFrame__body">
        <template v-if="screen === 'confirm'">
          <p>Прогресс этой комнаты будет потерян.</p>

          <GameButton
            primary
            action="back"
            icon="back"
            label="Остаться"
          />

          <GameButton
            action="confirm"
            icon="home"
            label="Выйти"
          />
        </template>

        <GameSettings
          v-else-if="screen === 'settings'"
          :values="props.state.preferences"
        />

        <div
          v-else-if="screen === 'portrait'"
          class="GameDialog__cameo"
        >
          <img
            :src="url('humans', props.state.portrait)"
            alt="Спасённый персонаж"
          />
        </div>

        <template v-else-if="screen === 'victory' && props.state.level">
          <div class="GameDialog__cameo">
            <img
              :src="url('humans', props.state.level.human)"
              alt="Спасённый человек"
            />

            <GameIcon
              v-for="i in 3"
              :key="i"
              name="star"
              class="Spark"
            />
          </div>

          <p>{{ props.state.level.thanks }}</p>

          <SavedCount :count="props.state.saved" />

          <GameButton
            primary
            action="next"
            icon="next"
            label="Дальше"
          />

          <GameButton
            action="home"
            icon="home"
            label="В меню"
          />
        </template>

        <template v-else>
          <GameButton
            primary
            action="retry"
            icon="reset"
            label="Повторить"
          />

          <GameButton
            v-if="props.state.catalog.objects.length"
            action="back"
            icon="home"
            label="В меню"
          />
        </template>
      </div>

      <footer
        v-if="screen === 'settings'"
        class="GameDialog__footer"
      >
        <GameButton
          action="defaults"
          icon="reset"
          label="Сбросить"
        />
      </footer>
    </section>
  </dialog>
</template>

<style>
.App .GameDialog {
  position: fixed;
  inset: var(--top) var(--right) var(--bottom) var(--left);
  width: max-content;
  max-width: var(--available);
  max-height: none;
  margin: auto;
  padding: 0;
  border: 0;
  outline: 0;
  overflow: visible;
  pointer-events: auto;
  background: none;
  color: inherit;
  font: inherit;
}

.GameDialog::backdrop {
  background: #09071291;
  pointer-events: auto;
}

@supports (backdrop-filter: blur(4px)) {
  .GameDialog::backdrop {
    backdrop-filter: blur(4px);
  }
}

.GameDialog__sheet {
  width: min(394px, var(--available));
}

.GameDialog__body {
  display: grid;
  grid-auto-rows: max-content;
  justify-items: center;
  align-content: start;
  gap: 12px;
  padding: 20px calc(var(--gutter) - 8px) var(--frame-edge);
}

.GameDialog__body p {
  font-size: clamp(16px, 2.6dvh, 18px);
}

@supports (text-wrap: balance) {
  .GameDialog__body p {
    text-wrap: balance;
  }
}

.GameDialog__sheet_settings .GameDialog__body {
  padding-block: 0;
}

.GameDialog__footer {
  display: grid;
  flex: none;
  justify-items: center;
  padding: 14px 12px var(--frame-edge);
}

.GameDialog__footer .GameButton {
  width: 151px;
  min-height: 44px;
  font-size: 16px;
  border-color: #f0bbffa1;
  border-radius: 14px;
  background: linear-gradient(#794384, #542770);
  box-shadow: inset 0 2px 4px #ffffff1a, 0 3px 8px #00000011;
}

.GameDialog__footer .GameButton__icon {
  width: 17px;
  height: 17px;
  color: inherit;
}

.GameDialog__sheet_portrait {
  width: min(490px, var(--available));
}

.GameDialog__cameo {
  position: relative;
  width: 100%;
  height: clamp(100px, 24dvh, 200px);
  background: radial-gradient(ellipse closest-side, #eea8ff63, #c450ed24 70%, transparent);
}

.GameDialog__sheet_portrait .GameDialog__cameo {
  height: min(62dvh, 72vw, 390px);
}

.GameDialog__cameo img {
  height: 100%;
  width: 100%;
  object-fit: contain;
  filter: drop-shadow(0 7px 10px #24152b) drop-shadow(0 0 11px #efb9ff5c);
}

.GameDialog__cameo .Spark {
  color: var(--gold);
  fill: var(--cream);
}

.GameDialog__sheet .SavedCount {
  font-size: 16px;
}

@media (height <= 520px) {
  .GameDialog__body {
    padding-block: 12px 18px;
    gap: 9px;
  }

  .GameDialog__body .GameButton {
    min-height: 44px;
    font-size: 17px;
  }

  .GameDialog__footer {
    padding-block: 5px 12px;
  }
}

@media (width >= 500px) and (height <= 520px) {
  .GameDialog__sheet_settings,
  .GameDialog__sheet_victory {
    --gutter: clamp(15px, 4vw, 27px);

    width: min(640px, var(--available));
  }

  .GameDialog__sheet_victory .GameDialog__body {
    grid-template-columns: 35% minmax(0, 1fr);
    gap: 6px 20px;
    align-items: center;
  }

  .GameDialog__sheet_victory .GameDialog__cameo {
    grid-row: span 4;
    height: min(48dvh, 190px);
  }
}
</style>
