<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import GameButton from '@/game/components/GameButton/GameButton.vue';
import { effects } from '@/game/config';
import { useActions } from '@/game/useGame/useGame';
import type { EffectPanelProps } from '@/game/components/EffectPanel/types';
import type { Effect } from '@/game/types';

import '@/game/components/GameFrame/GameFrame.css';

defineOptions({ inheritAttrs: false });

const props = defineProps<EffectPanelProps>();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const { act, select } = useActions();
const clear = select.bind(null, []);
const automatic = select.bind(null, 'auto');
const search = new URLSearchParams(location.search);
const count = search.get('count') ?? '';
const requested = search.get('renderer') ?? 'auto';
const effectKeys = Object.keys(effects) as Array<Effect>;

const selected = computed(() => {
  if (props.state.automatic) {
    return 'auto';
  }

  return props.state.fx.size > 0 ? [...props.state.fx].join(',') : 'none';
});

const back = act.bind(null, 'back');

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());

function toggle(key: Effect): void {
  select(effectKeys.filter((item) => props.state.fx.has(item) !== (item === key)));
}
</script>

<template>
  <dialog
    id="panel"
    ref="dialog"
    v-bind="$attrs"
    class="GameDialog EffectPanel"
    aria-labelledby="panelTitle"
    @cancel.prevent="back"
  >
    <section class="GameDialog__sheet GameFrame">
      <header class="GameFrame__header">
        <h2 id="panelTitle">Эффекты</h2>

        <GameButton
          round
          action="back"
          label="Закрыть"
          icon="close"
        />
      </header>

      <div class="GameFrame__body EffectPanel__body">
        <div>
          <div class="EffectPanel__options">
            <label
              v-for="key in effectKeys"
              :key="key"
            >
              <input
                type="checkbox"
                :value="key"
                :checked="props.state.fx.has(key)"
                @change="() => toggle(key)"
              />
              {{ effects[key] }}
            </label>
          </div>

          <footer>
            <button
              type="button"
              @click="clear"
            >Выключить всё</button>

            <button
              type="button"
              :aria-pressed="props.state.automatic"
              @click="automatic"
            >Авто</button>
          </footer>
        </div>

        <form method="get">
          <input
            type="hidden"
            name="effect"
            :value="selected"
          />

          <input
            type="hidden"
            name="skip"
            value="1"
          />

          <label>Seed <input
            name="seed"
            inputmode="numeric"
            pattern="[0-9]+"
            required
            :value="props.state.seed"
          /></label>

          <label>Предметы <input
            name="count"
            type="number"
            min="5"
            max="200"
            placeholder="Авто"
            :value="count"
          /></label>

          <label>
            Рендерер
            <select
              name="renderer"
              :value="requested"
            >
              <option value="auto">Авто</option>

              <option value="canvas">Canvas</option>

              <option value="webgl">WebGL</option>
            </select>
          </label>

          <small>Сейчас используется {{ props.state.renderer }}</small>

          <button type="submit">Запустить заново</button>
        </form>
      </div>
    </section>
  </dialog>
</template>

<style scoped>
.EffectPanel__body {
  display: grid;
  padding: 10px clamp(8px, 3vw, 18px) var(--frame-edge);
  gap: 14px;
  font: 800 15px/1.3 Nunito, sans-serif;
  text-align: left;
}

.EffectPanel__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
}

.EffectPanel label, .EffectPanel footer {
  display: flex;
  align-items: center;
  min-height: 44px;
  gap: 7px;
}

.EffectPanel__options label {
  cursor: pointer;
}

.EffectPanel input[type="checkbox"] {
  flex: none;
  width: 18px;
  height: 18px;
  margin: 0;
  cursor: pointer;
}

@supports (accent-color: auto) {
  .EffectPanel input[type="checkbox"] {
    accent-color: var(--gold);
  }
}

.EffectPanel footer {
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 6px;
}

.EffectPanel__body button {
  min-height: 44px;
  padding: 0 15px;
  border: 1px solid #f0bbffa1;
  border-radius: 14px;
  background: linear-gradient(#794384, #542770);
}

.EffectPanel button[aria-pressed="true"], .EffectPanel [type="submit"] {
  color: #451750;
  background: linear-gradient(166deg, #ffddfe, #f9acfe 48%, #c88aef);
}

.EffectPanel form {
  display: grid;
  gap: 6px;
  border-top: 1px solid var(--fine);
  padding-top: 12px;
}

.EffectPanel form label {
  justify-content: space-between;
}

.EffectPanel form input, .EffectPanel select {
  min-width: 0;
  width: min(57%, 140px);
  padding: 8px;
  font: inherit;
  font-variant-numeric: tabular-nums;
  color: inherit;
  background: var(--sheet);
  border: 1px solid var(--control);
  border-radius: 9px;
}

.EffectPanel small {
  color: var(--muted);
  text-align: center;
}

@media (height <= 520px) and (width >= 580px) {
  .EffectPanel .GameDialog__sheet {
    width: min(640px, var(--available));
  }

  .EffectPanel__body {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
  }

  .EffectPanel form {
    border-top: 0;
    border-left: 1px solid var(--fine);
    padding: 0 0 0 15px;
  }
}
</style>
