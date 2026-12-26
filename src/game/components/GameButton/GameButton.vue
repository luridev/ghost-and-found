<script setup lang="ts">
import { computed } from 'vue';
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';
import { useActions } from '@/game/useGame/useGame';
import type { GameButtonProps } from '@/game/components/GameButton/types';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<GameButtonProps>(), { pressed: undefined });
const { act } = useActions();

const decorated = computed(() => props.action === 'play');

const buttonClass = computed(() => ({
  GameButton_decorated: decorated.value,
  GameButton_round: props.round,
  GameButton_primary: props.primary,
}));

function handleClick(event: MouseEvent): void {
  // Some touch browsers do not focus buttons before opening a dialog.
  if (event.currentTarget instanceof HTMLButtonElement) {
    event.currentTarget.focus({ preventScroll: true });
  }

  act(props.action);
}
</script>

<template>
  <button
    v-bind="{ ...$attrs, 'data-action': props.action }"
    type="button"
    class="GameButton"
    :class="buttonClass"
    :aria-label="props.label"
    :aria-haspopup="props.dialog ? 'dialog' : undefined"
    :aria-pressed="props.pressed"
    :disabled="props.disabled"
    :title="props.round ? props.label : undefined"
    @click="handleClick"
  >
    <GameIcon
      v-if="!decorated"
      class="GameButton__icon"
      :name="props.icon"
    />

    <span v-if="!props.round">{{ props.label }}</span>
  </button>
</template>

<style>
.GameButton {
  --size: 44px;

  position: relative;
  display: grid;
  place-items: center;
  grid-template-columns: 1fr max-content 1fr;
  flex: none;
  width: min(268px, 100%);
  min-height: 46px;
  color: #ffecff;
  font: 800 17px/1 Nunito, sans-serif;
  border-radius: 16px;
  box-shadow:
    inset 0 1px 1px #ffffff20,
    0 4px 8px #17052677,
    inset 0 -3px 4px #31075833;
  background: linear-gradient(170deg, #592978ef 0, #34144fef 76%);
  border: 1px solid #dc91fdb5;
  transition: filter .15s, transform .15s;
}

.GameButton span {
  grid-column: 2;
  grid-row: 1;
}

.GameButton__icon {
  grid-row: 1;
  grid-column: 1;
  width: 19px;
  height: 19px;
  max-width: 62%;
  color: #e1b5ff;
}

.GameButton_primary {
  min-height: 52px;
  border: 1px solid #ffdcff;
  background:
    radial-gradient(ellipse at 50% 140%, #fff9ff 6%, transparent 62%),
    linear-gradient(166deg, #ffddfe, #f9acfe 48%, #c88aef);
  box-shadow:
    0 3px #94499e,
    0 6px 15px #1c012d7a,
    0 0 14px #f665ff66,
    inset 0 0 0 3px #f8d2ff,
    inset 0 0 0 4px #ab60c586;
  color: #451750;
  border-radius: 20px;
  font: 700 clamp(18px, 4.8vw, 22px)/1 var(--heading);
}

.GameButton_primary .GameButton__icon {
  color: #783d91;
}

.GameButton_decorated::before,
.GameButton_decorated::after {
  content: "";
  grid-row: 1;
  width: 13px;
  height: 20px;
  background: #783d91;
  clip-path: polygon(50% 0, 65% 38%, 100% 50%, 65% 60%, 50% 100%, 35% 60%, 0 50%, 35% 38%);
}

.GameButton_decorated::after {
  grid-column: 3;
}

.GameButton_round {
  grid-template-columns: 1fr;
  width: var(--size);
  min-height: var(--size);
  height: var(--size);
  border-radius: 50%;
  background: var(--fine);
  color: var(--cream);
  box-shadow: none;
  border: 0;
}

.GameButton_round .GameButton__icon {
  width: 21px;
  height: 21px;
  color: inherit;
}

.GameButton:disabled {
  opacity: .6;
}
</style>
