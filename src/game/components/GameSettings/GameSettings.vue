<script setup lang="ts">
import { computed } from 'vue';
import GameIcon from '@/game/components/GameIcon/GameIcon.vue';
import { controls } from '@/game/components/GameSettings/config';
import { useActions } from '@/game/useGame/useGame';
import type { GameSettingsProps } from '@/game/components/GameSettings/types';
import type { Preferences } from '@/game/types';

defineOptions({ inheritAttrs: false });

const props = defineProps<GameSettingsProps>();
const { change } = useActions();

const settings = computed(() => controls.map((control) => {
  const { key, label, range } = control;
  const checked = props.values[key];

  if (range === undefined) {
    return { key, label, checked, range };
  }

  const value = Math.round(props.values[range.key] * 100);
  const fill = (value - range.min) * 100 / (100 - range.min);

  return {
    key,
    label,
    checked,
    range: { ...range, value, percent: `${value}%`, style: { '--fill': `${fill}%` } },
  };
}));

function handleInput(event: Event, key: keyof Preferences): void {
  const input = event.target as HTMLInputElement;

  change({ [key]: input.type === 'range' ? input.valueAsNumber / 100 : input.checked });
}
</script>

<template>
  <div
    v-bind="$attrs"
    class="GameSettings"
  >
    <div
      v-for="control in settings"
      :key="control.key"
      class="GameSettings__group"
    >
      <label class="GameSettings__row">
        <GameIcon :name="control.key" />

        <span>{{ control.label }}</span>

        <input
          type="checkbox"
          role="switch"
          :checked="control.checked"
          v-bind="{ 'data-action': control.key }"
          @change="(event) => handleInput(event, control.key)"
        />
      </label>

      <label
        v-if="control.range"
        class="GameSettings__slider"
      >
        <span>{{ control.range.label }}</span>

        <span
          class="GameSettings__value"
          aria-hidden="true"
        >{{ control.range.percent }}</span>

        <input
          type="range"
          :aria-label="control.range.label"
          v-bind="{ 'data-action': control.range.key }"
          :min="control.range.min"
          max="100"
          :value="control.range.value"
          :aria-valuetext="control.range.percent"
          :style="control.range.style"
          @input="(event) => handleInput(event, control.range.key)"
        />
      </label>
    </div>

    <small class="GameSettings__note">Система ограничивает анимации и вспышки.</small>
  </div>
</template>

<style>
.GameSettings {
  --thumb: 22px;
  --track: 6px;
  --handle: radial-gradient(#ffeaff 20%, #ffcffa 40%, #bd6ce7 61%);

  display: grid;
  width: 100%;
  text-align: left;
}

.GameSettings__group {
  padding-block: clamp(7px, 1.8dvh, 14px);
}

.GameSettings__group + .GameSettings__group {
  border-top: 1px solid var(--fine);
}

.GameSettings__group:last-of-type {
  padding-bottom: 0;
}

.GameSettings label {
  display: grid;
  align-items: center;
  cursor: pointer;
}

.GameSettings__row {
  grid-template-columns: auto minmax(0, 1fr) auto;
  min-height: 44px;
  gap: 10px;
  font-size: clamp(14.5px, 4.4vw, 17px);
}

.GameSettings__row svg {
  color: var(--gold);
  width: 20px;
  height: 20px;
}

.GameSettings input {
  margin: 0;
  border: 0;
  cursor: pointer;
  appearance: none;
  touch-action: manipulation;
}

.GameSettings input[type="checkbox"] {
  display: grid;
  align-items: center;
  padding: 3px;
  width: 48px;
  height: 28px;
  border-radius: 99px;
  background: var(--control);
  box-shadow: inset 0 1px 3px #00000011;
}

.GameSettings input[type="checkbox"]::before {
  content: "";
  width: 22px;
  height: 22px;
  background: var(--cream);
  border-radius: 50%;
  box-shadow: inset 0 0 0 2px #ffffff, 0 1px 4px #180022a3;
  transition: transform .15s;
}

.GameSettings input[type="checkbox"]:checked {
  background: linear-gradient(to right, #af5ac8, #db83e3);
}

.GameSettings input[type="checkbox"]:checked::before {
  transform: translateX(20px);
}

.GameSettings__slider {
  grid-template-columns: 1fr auto;
  gap: 0 4px;
  min-height: 65px;
  margin-top: 3px;
  font-size: 14px;
  color: var(--muted);
}

.GameSettings__value {
  color: var(--gold);
  font-variant-numeric: tabular-nums;
}

.GameSettings input[type="range"] {
  grid-column: 1/-1;
  width: 100%;
  min-width: 0;
  height: 40px;
  padding: 0;
  background: none;
}

.GameSettings input[type="range"]::-webkit-slider-runnable-track {
  height: var(--track);
  border-radius: var(--track);
  background: linear-gradient(to right, var(--gold) var(--fill), var(--control) var(--fill));
}

.GameSettings input[type="range"]::-moz-range-track {
  height: var(--track);
  border-radius: var(--track);
  background: var(--control);
}

.GameSettings input[type="range"]::-moz-range-progress {
  height: var(--track);
  border-radius: var(--track);
  background: var(--gold);
}

.GameSettings input[type="range"]::-webkit-slider-thumb {
  appearance: none;
  width: var(--thumb);
  height: var(--thumb);
  margin-top: calc((var(--track) - var(--thumb)) / 2);
  border-radius: 50%;
  border: 1px solid #fddeff;
  background: var(--handle);
  box-shadow: 0 1px 4px #0f141f55;
}

.GameSettings input[type="range"]::-moz-range-thumb {
  box-sizing: border-box;
  width: var(--thumb);
  height: var(--thumb);
  border-radius: 50%;
  border: 1px solid #fddeff;
  background: var(--handle);
  box-shadow: 0 1px 4px #0f141f55;
}

.GameSettings__note {
  display: none;
  grid-column: 1/-1;
  font-size: 13px;
  text-align: center;
  color: var(--gold);
  padding-block: 4px;
}

@media (width <= 342px) {
  .GameSettings__row {
    gap: 7px;
  }

  .GameSettings__row svg {
    width: 16px;
  }
}

@media (width <= 292px) {
  .GameSettings__row {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .GameSettings__row svg {
    display: none;
  }
}

@media (height <= 520px) {
  .GameSettings__group {
    padding-block: 4px;
  }

  .GameSettings__slider {
    min-height: 60px;
  }
}

@media (width >= 500px) and (height <= 520px) {
  .GameSettings {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: clamp(15px, 5vw, 36px);
  }

  .GameSettings__group:nth-child(2) {
    border-top: 0;
  }

  .GameSettings__group:last-of-type {
    grid-column: 1/-1;
    padding-block: 2px;
  }

  .GameSettings__slider {
    min-height: 0;
    margin-top: 0;
  }

  .GameSettings__row {
    font-size: 16px;
    gap: 7px;
  }

  .GameSettings input[type="range"] {
    height: 36px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .GameSettings__note {
    display: block;
  }
}
</style>
